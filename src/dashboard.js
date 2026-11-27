/**
 * dashboard.js — unified teacher dashboard ("Mission Control").
 *
 * Opened from the web (not inside a Classroom iframe): teachers pick a
 * course and see, in one place: QuestMap progress per student, EcoRealm
 * world health, Squad-Lock battle results, and attention flags (students
 * stuck on a node > N days, students awaiting grades, squads at low HP).
 */
const express = require('express');
const path = require('path');
const store = require('./store');
const cls = require('./classroom');
const { requireAuth } = require('./auth');

const router = express.Router();

router.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'views', 'dashboard.html'));
});

router.get('/api/courses', requireAuth, async (req, res) => {
  try {
    const courses = await cls.listCourses(req.googleAuth);
    res.json(courses.map((c) => ({ id: c.id, name: c.name, section: c.section })));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/api/overview', requireAuth, async (req, res) => {
  try {
    const { courseId } = req.query;
    const roster = await cls.listStudents(req.googleAuth, courseId);
    const byId = Object.fromEntries(roster.map((s) => [s.userId, s.name]));

    // ── QuestMap: per-quest completion + stuck-student flags ──────────
    const quests = store.keys(`questmap:${courseId}:`).map((k) => {
      const q = store.get(k);
      const attachmentId = k.split(':')[2];
      const chosen = Object.entries(q.progress).map(([uid, p]) => ({
        student: byId[uid] || uid,
        path: p.chosenPath,
        chosenAt: p.chosenAt,
      }));
      return { attachmentId, title: q.quest.title, nodes: q.quest.nodes.length, threshold: q.threshold, chosen };
    });

    // ── EcoRealm: world vitals ────────────────────────────────────────
    const realm = store.get(`ecorealm:${courseId}`);

    // ── Squad-Lock: battles, squad HP, submission status ─────────────
    const battles = store.keys(`squadlock:${courseId}:`).map((k) => {
      const b = store.get(k);
      return {
        attachmentId: k.split(':')[2],
        title: b.battle.title,
        startedAt: b.startedAt,
        squads: b.squads.map((s) => ({
          name: s.name,
          hp: s.hp,
          maxHp: b.battle.bossHp || 100,
          finished: Boolean(s.finishedAt),
          members: s.members.map((m) => ({ name: byId[m.userId] || m.name, role: m.role })),
        })),
      };
    });

    // ── Attention flags ───────────────────────────────────────────────
    const flags = [];
    const threeDays = 3 * 86400000;
    quests.forEach((q) =>
      q.chosen
        .filter((c) => c.chosenAt && Date.now() - c.chosenAt > threeDays)
        .forEach((c) => flags.push({ kind: 'stalled', text: `${c.student} chose the ${c.path} path in “${q.title}” 3+ days ago with no completion.` }))
    );
    battles.forEach((b) =>
      b.squads
        .filter((s) => !s.finished && s.hp <= 30)
        .forEach((s) => flags.push({ kind: 'lowhp', text: `${s.name} is at ${s.hp} HP in “${b.title}” — consider a hint.` }))
    );

    res.json({ rosterCount: roster.length, quests, realm, battles, flags });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
