/**
 * Squad-Lock — synchronous boss battles with technologically enforced roles.
 *
 * The server is the source of truth for asymmetry: each student's account
 * only ever receives the payload for their assigned role, so screen-sharing
 * aside, the Decoder literally cannot see the Architect's workspace. Squads
 * of 3 are auto-formed from the live Classroom roster. The Scribe's final
 * submission is graded once and passed back for the whole squad.
 *
 * Roles (grades 6–8 framing):
 *   decoder   → sees only the source text / raw data
 *   architect → sees only the arrangement workspace
 *   scribe    → sees only the final answer box (submits to Classroom)
 */
const express = require('express');
const path = require('path');
const store = require('../store');
const cls = require('../classroom');
const { requireAuth } = require('../auth');

const router = express.Router();
const key = (c, a) => `squadlock:${c}:${a}`;
const ROLES = ['decoder', 'architect', 'scribe'];

router.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', '..', 'views', 'squadlock.html'));
});

/** Setup: teacher defines the boss; server forms squads from the roster. */
router.post('/api/setup', requireAuth, express.json(), async (req, res) => {
  try {
    const { courseId, itemId, addOnToken, battle } = req.body;
    // battle = { title, bossHp, maxPoints, decoderPayload, architectPieces:[..], answerKeyHint, timerMinutes }  (timerMinutes: 0 = untimed, for extended-time accommodations)
    const roster = await cls.listStudents(req.googleAuth, courseId);

    // Shuffle then chunk into squads of 3 (last squad may be 2 — scribe doubles as decoder).
    const shuffled = roster.sort(() => Math.random() - 0.5);
    const squads = [];
    for (let i = 0; i < shuffled.length; i += 3) {
      const members = shuffled.slice(i, i + 3);
      squads.push({
        id: `squad-${squads.length + 1}`,
        name: `Squad ${squads.length + 1}`,
        members: members.map((m, idx) => ({ ...m, role: ROLES[idx] || 'decoder' })),
        hp: battle.bossHp || 100,
        pieces: [],           // architect's arranged pieces
        answer: null,         // scribe's submitted answer
        submissionId: null,
        finishedAt: null,
      });
    }

    const attachment = await cls.createAttachment(req.googleAuth, {
      courseId,
      itemId,
      addOnToken,
      title: `Boss Battle: ${battle.title}`,
      path: 'squadlock',
      maxPoints: battle.maxPoints || 100,
    });

    store.set(key(courseId, attachment.id), { battle, squads, startedAt: null });
    res.json({ ok: true, attachmentId: attachment.id, squadCount: squads.length });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

/** Teacher starts the battle clock for everyone at once. */
router.post('/api/start', requireAuth, express.json(), async (req, res) => {
  const { courseId, itemId, attachmentId } = req.body;
  const ctx = await cls.getAddOnContext(req.googleAuth, courseId, itemId);
  if (!ctx.teacherContext) return res.status(403).json({ error: 'Teachers only' });
  const data = store.get(key(courseId, attachmentId));
  data.startedAt = Date.now();
  store.set(key(courseId, attachmentId), data);
  res.json({ ok: true });
});

/**
 * Role-scoped state. THE core mechanic: the response is filtered server-side
 * so each account only receives its role's slice of the battle.
 */
router.get('/api/state', requireAuth, async (req, res) => {
  try {
    const { courseId, itemId, attachmentId } = req.query;
    const ctx = await cls.getAddOnContext(req.googleAuth, courseId, itemId);
    const data = store.get(key(courseId, attachmentId));
    if (!data) return res.status(404).json({ error: 'Battle not found' });

    if (ctx.teacherContext) {
      return res.json({ role: 'teacher', battle: data.battle, squads: data.squads, startedAt: data.startedAt });
    }

    const gUserId = ctx.studentContext?.userId || req.userId;
    const squad = data.squads.find((s) => s.members.some((m) => m.userId === gUserId));
    if (!squad) return res.json({ role: 'unassigned' });
    const me = squad.members.find((m) => m.userId === gUserId);

    const base = {
      role: me.role,
      squadName: squad.name,
      teammates: squad.members.map((m) => ({ name: m.name, role: m.role })),
      hp: squad.hp,
      startedAt: data.startedAt,
      timerMinutes: data.battle.timerMinutes,
      finished: Boolean(squad.finishedAt),
      title: data.battle.title,
    };

    // Asymmetric payloads — this is where interdependence is enforced.
    if (me.role === 'decoder') {
      return res.json({ ...base, payload: { source: data.battle.decoderPayload } });
    }
    if (me.role === 'architect') {
      return res.json({ ...base, payload: { pieces: data.battle.architectPieces, arranged: squad.pieces } });
    }
    // scribe
    return res.json({ ...base, payload: { hint: data.battle.answerKeyHint, answer: squad.answer } });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

/** Architect arranges pieces; wrong locks cost the squad HP (boss "attacks"). */
router.post('/api/arrange', requireAuth, express.json(), async (req, res) => {
  const { courseId, attachmentId, pieces, valid } = req.body;
  const data = store.get(key(courseId, attachmentId));
  const squad = data.squads.find((s) => s.members.some((m) => m.userId === req.userId));
  if (!squad) return res.status(403).json({ error: 'Not in a squad' });
  squad.pieces = pieces;
  if (valid === false) squad.hp = Math.max(0, squad.hp - 10);
  store.set(key(courseId, attachmentId), data);
  res.json({ ok: true, hp: squad.hp });
});

/** Scribe submits the final answer → grade passback for the whole squad. */
router.post('/api/submit', requireAuth, express.json(), async (req, res) => {
  try {
    const { courseId, itemId, attachmentId, answer, submissionId } = req.body;
    const data = store.get(key(courseId, attachmentId));
    const squad = data.squads.find((s) => s.members.some((m) => m.userId === req.userId));
    const me = squad?.members.find((m) => m.userId === req.userId);
    if (!me || me.role !== 'scribe') return res.status(403).json({ error: 'Only the Scribe can submit' });

    squad.answer = answer;
    squad.finishedAt = Date.now();
    squad.submissionId = submissionId;
    store.set(key(courseId, attachmentId), data);

    // Auto-grade proportional to remaining HP; teacher can override in gradebook.
    const points = Math.round((squad.hp / (data.battle.bossHp || 100)) * (data.battle.maxPoints || 100));
    if (submissionId) {
      await cls.passBackGrade(req.googleAuth, { courseId, itemId, attachmentId, submissionId, points });
    }
    res.json({ ok: true, points });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
