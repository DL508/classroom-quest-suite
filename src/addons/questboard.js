/**
 * questboard.js — the unified QuestBoard add-on.
 *
 * QuestBoard is the motivation + progression layer that wraps Classroom's
 * own workflow. It attaches to the same item types Classroom already
 * supports for add-ons (assignments, quiz assignments, questions, materials,
 * announcements) and turns ordinary classroom events into XP, badges,
 * levels, quests, and mastery — without replacing a single grade.
 *
 * Routes served here:
 *   GET  /                       student dashboard (also the studentView URI)
 *   GET  /builder                teacher console (drag-drop quests, rules, flags)
 *   GET  /api/student            one student's progression profile
 *   POST /api/event              record a gameable event → award XP/badges
 *   GET  /api/quests             quest chains for a course
 *   POST /api/quests             create / replace quest chains (builder saves here)
 *   GET  /api/rules              XP + badge + auto-award rules for a course
 *   POST /api/rules              update rules
 *   POST /api/auto-award         sync Classroom grades → XP + mastery (bulk)
 *   GET  /api/class              class + group progress + intervention flags
 *   GET  /api/teamgoals          cooperative class goals
 *   POST /api/teamgoals          create / update a team goal
 *   POST /api/attach             create the add-on attachment during setup
 */
const express = require('express');
const path = require('path');
const store = require('../store');
const cls = require('../classroom');
const prog = require('../progression');
const { requireAuth } = require('../auth');

const router = express.Router();

// ── keys ──────────────────────────────────────────────────────────────────
const kProfile = (c, u) => `qb:profile:${c}:${u}`;
const kRules = (c) => `qb:rules:${c}`;
const kQuests = (c) => `qb:quests:${c}`;
const kGoals = (c) => `qb:teamgoals:${c}`;

const rulesFor = (courseId) => store.get(kRules(courseId)) || prog.DEFAULT_RULES;
const profileFor = (courseId, userId, name) =>
  store.get(kProfile(courseId, userId)) || prog.newProfile(userId, name);

// ── pages ───────────────────────────────────────────────────────────────
router.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, '..', '..', 'views', 'student.html'));
});
router.get('/builder', (_req, res) => {
  res.sendFile(path.join(__dirname, '..', '..', 'views', 'builder.html'));
});

// ── student profile ───────────────────────────────────────────────────────
router.get('/api/student', requireAuth, async (req, res) => {
  try {
    const { courseId } = req.query;
    const userId = req.session.userId;
    const profile = profileFor(courseId, userId);
    const level = prog.levelForXp(profile.xp);
    const quests = store.get(kQuests(courseId)) || [];
    const goals = store.get(kGoals(courseId)) || [];

    // Next unlocks: first not-yet-earned badge per family, plus the next
    // locked quest node the student can see coming.
    const owned = new Set(profile.badges.map((b) => b.id));
    const nextBadges = prog.badgeCatalog().filter((b) => !owned.has(b.id)).slice(0, 3);

    res.json({
      view: 'student',
      profile: {
        name: profile.name,
        xp: profile.xp,
        level,
        avatar: profile.avatar,
        badges: profile.badges.map((b) => ({ ...prog.badgeById(b.id), at: b.at })),
        mastery: profile.mastery, // private to this student
        streak: profile.streak,
        stats: profile.stats,
        history: profile.history.slice(0, 8),
      },
      quests,
      goals,
      nextBadges,
      badgeCatalog: prog.badgeCatalog(),
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ── record a gameable event → award ─────────────────────────────────────
router.post('/api/event', requireAuth, express.json(), async (req, res) => {
  try {
    const { courseId } = req.body;
    const userId = req.session.userId;
    const name = req.body.name;

    // Avatar / theme customization is state, not a gameable event — persist it directly.
    if (req.body.type === 'avatar') {
      const p = profileFor(courseId, userId, name);
      p.avatar = { ...p.avatar, ...(req.body.avatar || {}) };
      store.set(kProfile(courseId, userId), p);
      return res.json({ ok: true, avatar: p.avatar });
    }

    const rules = rulesFor(courseId);
    const before = profileFor(courseId, userId, name);
    const { profile, awards } = prog.applyEvent(before, { ...req.body, userId, name }, rules);
    store.set(kProfile(courseId, userId), profile);

    // Team-goal contribution ripples into shared class progress.
    if (req.body.type === 'team_contribution') bumpTeamGoals(courseId, req.body.goalId, 1);

    res.json({ ok: true, awards, xp: profile.xp, level: prog.levelForXp(profile.xp) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ── coursework list (populates the auto-award picker) ───────────────────
router.get('/api/coursework', requireAuth, async (req, res) => {
  try {
    const cw = await cls.listCourseWork(req.googleAuth, req.query.courseId);
    res.json(cw.map((c) => ({ id: c.id, title: c.title, maxPoints: c.maxPoints ?? null })));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ── quest chains (builder) ──────────────────────────────────────────────
router.get('/api/quests', requireAuth, (req, res) => {
  res.json(store.get(kQuests(req.query.courseId)) || []);
});
router.post('/api/quests', requireAuth, express.json(), (req, res) => {
  const { courseId, quests } = req.body;
  if (!Array.isArray(quests)) return res.status(400).json({ error: 'quests must be an array' });
  // Normalize: each quest = { id, title, itemType, nodes:[{id,title,activity,xp,locked}] }
  store.set(kQuests(courseId), quests);
  res.json({ ok: true, count: quests.length });
});

// ── rules (XP amounts, badge toggles, auto-award) ───────────────────────
router.get('/api/rules', requireAuth, (req, res) => {
  res.json(rulesFor(req.query.courseId));
});
router.post('/api/rules', requireAuth, express.json(), (req, res) => {
  const { courseId, rules } = req.body;
  store.set(kRules(courseId), { ...prog.DEFAULT_RULES, ...rules });
  res.json({ ok: true });
});

// ── auto-award: read Classroom grades → XP + mastery for the whole class ──
// This is the "reduce teacher work" feature: instead of tapping every award
// by hand, QuestBoard walks graded submissions and awards on the rules.
router.post('/api/auto-award', requireAuth, express.json(), async (req, res) => {
  try {
    const { courseId, courseWorkId, standard, standardLabel, maxPoints } = req.body;
    const rules = rulesFor(courseId);
    const roster = await cls.listStudents(req.googleAuth, courseId);
    const nameById = Object.fromEntries(roster.map((s) => [s.userId, s.name]));
    const subs = await cls.listSubmissions(req.googleAuth, courseId, courseWorkId, '-');

    let awarded = 0;
    const summary = [];
    for (const sub of subs) {
      const uid = sub.userId;
      if (!uid) continue;
      const graded = sub.assignedGrade ?? sub.draftGrade;
      if (graded == null) continue;
      const pct = maxPoints ? Math.round((graded / maxPoints) * 100) : graded;
      const onTime = sub.late !== true; // absent/false = on time; only true means late

      let profile = profileFor(courseId, uid, nameById[uid]);
      // completion (+ on-time) from the grade being present
      if (rules.autoAward?.fromGrades) {
        ({ profile } = prog.applyEvent(profile, { type: 'completion', onTime, userId: uid, name: nameById[uid] }, rules));
      }
      // mastery from the score, if a standard was tagged on this coursework
      if (standard) {
        ({ profile } = prog.applyEvent(
          profile,
          { type: 'mastery', standard, standardLabel, masteryPct: pct, userId: uid, name: nameById[uid] },
          rules
        ));
      }
      store.set(kProfile(courseId, uid), profile);
      awarded += 1;
      summary.push({ student: nameById[uid] || uid, pct, onTime, xp: profile.xp });
    }
    res.json({ ok: true, awarded, summary });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ── class + group progress + intervention flags ─────────────────────────
router.get('/api/class', requireAuth, async (req, res) => {
  try {
    const { courseId } = req.query;
    const roster = await cls.listStudents(req.googleAuth, courseId);
    const rules = rulesFor(courseId);
    const rows = roster.map((s) => {
      const p = profileFor(courseId, s.userId, s.name);
      const lvl = prog.levelForXp(p.xp);
      const masteryCount = Object.values(p.mastery).filter(
        (m) => m.pct >= (rules.autoAward?.masteryThreshold ?? 80)
      ).length;
      const lastActive = p.history[0]?.at || null;
      return {
        userId: s.userId, name: s.name, xp: p.xp, level: lvl.level, title: lvl.title,
        badges: p.badges.length, mastery: masteryCount, streak: p.streak.onTime, lastActive,
      };
    });

    // Class rollups (no ranking exposed to students — teacher-only view).
    const classXp = rows.reduce((a, r) => a + r.xp, 0);
    const avgLevel = rows.length ? (rows.reduce((a, r) => a + r.level, 0) / rows.length) : 0;

    // Intervention flags: quiet for 5+ days, or zero mastery after activity started.
    const flags = [];
    const fiveDays = 5 * 86400000;
    rows.forEach((r) => {
      if (r.lastActive && Date.now() - r.lastActive > fiveDays)
        flags.push({ kind: 'quiet', student: r.name, text: `${r.name} has not earned XP in 5+ days.` });
      if (r.xp > 0 && r.mastery === 0)
        flags.push({ kind: 'no_mastery', student: r.name, text: `${r.name} is active but hasn't reached mastery on any skill yet.` });
      if (r.streak === 0 && r.xp > 40)
        flags.push({ kind: 'streak_broken', student: r.name, text: `${r.name}'s on-time streak reset — a quick check-in could help.` });
    });

    const goals = store.get(kGoals(courseId)) || [];
    res.json({ rosterCount: roster.length, classXp, avgLevel: Math.round(avgLevel * 10) / 10, rows, flags, goals });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ── cooperative team goals ──────────────────────────────────────────────
router.get('/api/teamgoals', requireAuth, (req, res) => {
  res.json(store.get(kGoals(req.query.courseId)) || []);
});
router.post('/api/teamgoals', requireAuth, express.json(), (req, res) => {
  const { courseId, goal } = req.body;
  const goals = store.get(kGoals(courseId)) || [];
  const idx = goals.findIndex((g) => g.id === goal.id);
  if (idx >= 0) goals[idx] = { ...goals[idx], ...goal };
  else goals.push({ id: goal.id || `g_${Date.now()}`, progress: 0, ...goal });
  store.set(kGoals(courseId), goals);
  res.json({ ok: true, goals });
});

function bumpTeamGoals(courseId, goalId, by) {
  const goals = store.get(kGoals(courseId)) || [];
  const g = goals.find((x) => x.id === goalId) || goals.find((x) => !x.done);
  if (!g) return;
  g.progress = Math.min(g.target, (g.progress || 0) + by);
  if (g.progress >= g.target) g.done = true;
  store.set(kGoals(courseId), goals);
}

// ── attachment setup (teacher attaches QuestBoard to an item) ───────────
router.post('/api/attach', requireAuth, express.json(), async (req, res) => {
  try {
    const { courseId, itemId, addOnToken, title, maxPoints } = req.body;
    const attachment = await cls.createAttachment(req.googleAuth, {
      courseId, itemId, addOnToken,
      title: title || 'QuestBoard',
      path: 'questboard',
      maxPoints, // pass a value on graded items to enable XP-linked passback
    });
    res.json({ ok: true, attachment });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
