/**
 * mathlevelup.js — Math Level-Up Engine (Math, grades 6-8).
 *
 * Turns standards into a skill tree. Students climb levels by mastering
 * skills, earn XP for correct work / persistence / improvement, build daily
 * practice streaks, and face a "boss level" checkpoint at the end of each
 * unit. Teachers assign a path per student — support / core / advanced —
 * and a recovery path opens for anyone who misses a boss, all without
 * changing the core Classroom grading workflow.
 *
 * Store keys:
 *   mlu:tree:<courseId>                skill tree (strands → clusters → boss)
 *   mlu:profile:<courseId>:<userId>    XP / mastery / streak / path / recovery
 *   mlu:paths:<courseId>               per-student path assignments
 */
const express = require('express');
const path = require('path');
const store = require('../store');
const cls = require('../classroom');
const eng = require('../engine');
const { requireAuth } = require('../auth');

const router = express.Router();

const kTree = (c) => `mlu:tree:${c}`;
const kProfile = (c, u) => `mlu:profile:${c}:${u}`;
const kPaths = (c) => `mlu:paths:${c}`;

const XP = { correct: 10, persistence: 8, improvement: 15, boss_win: 40, mastery: 30 };
const MASTERY_THRESHOLD = 80;

const BADGES = [
  { id: 'first_correct', name: 'First Points', emoji: '✅', family: 'academic',
    desc: 'Answer your first problem correctly.', test: (p) => (p.stats.correct || 0) >= 1 },
  { id: 'cluster_1', name: 'Skill Unlocked', emoji: '🔓', family: 'academic',
    desc: 'Master your first skill cluster.', test: (p) => masteredCount(p) >= 1 },
  { id: 'cluster_5', name: 'Tree Climber', emoji: '🌳', family: 'academic',
    desc: 'Master five skill clusters.', test: (p) => masteredCount(p) >= 5 },
  { id: 'streak_3', name: 'Warmed Up', emoji: '🔥', family: 'behavior',
    desc: 'Practice three days in a row.', test: (p) => (p.streak.days || 0) >= 3 },
  { id: 'streak_7', name: 'Unstoppable', emoji: '⚡', family: 'behavior',
    desc: 'A seven-day practice streak.', test: (p) => (p.streak.days || 0) >= 7 },
  { id: 'boss_slayer', name: 'Boss Slayer', emoji: '👾', family: 'behavior',
    desc: 'Beat a unit boss level.', test: (p) => (p.stats.boss_win || 0) >= 1 },
  { id: 'persistent', name: 'Persistent', emoji: '💪', family: 'behavior',
    desc: 'Keep trying after a wrong answer five times.', test: (p) => (p.stats.persistence || 0) >= 5 },
  { id: 'comeback', name: 'Comeback Kid', emoji: '📈', family: 'behavior',
    desc: 'Master a skill after taking the recovery path.', test: (p) => (p.stats.recovered || 0) >= 1 },
];

function masteredCount(p) {
  return Object.values(p.mastery || {}).filter((m) => (m.pct || 0) >= MASTERY_THRESHOLD).length;
}

const treeFor = (c) => store.get(kTree(c)) || { strands: [] };
const profileFor = (c, u, n) => store.get(kProfile(c, u)) || eng.newProfile(u, n, { recovery: [] });
const pathsFor = (c) => store.get(kPaths(c)) || {};

router.get('/', (_req, res) => res.sendFile(path.join(__dirname, '..', '..', 'views', 'mathlevelup.html')));

// ── student skill tree + progress ───────────────────────────────────────
router.get('/api/student', requireAuth, (req, res) => {
  try {
    const { courseId } = req.query;
    const userId = req.session.userId;
    const tree = treeFor(courseId);
    const p = profileFor(courseId, userId);
    const myPath = pathsFor(courseId)[userId] || 'core';

    // Resolve each cluster's state for this student: mastered / open / locked.
    // A cluster opens when the previous cluster in its strand is mastered.
    const strands = (tree.strands || []).map((st) => {
      let prevMastered = true;
      const clusters = (st.clusters || []).map((cl) => {
        const m = p.mastery[cl.standard];
        const mastered = m && m.pct >= MASTERY_THRESHOLD;
        const state = mastered ? 'mastered' : prevMastered ? 'open' : 'locked';
        const needsRecovery = (p.recovery || []).includes(cl.standard);
        prevMastered = !!mastered;
        return { id: cl.id, standard: cl.standard, label: cl.label, boss: !!cl.boss,
          state, pct: m ? m.pct : 0, needsRecovery };
      });
      return { id: st.id, name: st.name, clusters };
    });

    res.json({
      view: 'student', myPath,
      strands,
      profile: {
        name: p.name, xp: p.xp, level: eng.levelForXp(p.xp),
        streak: p.streak, mastery: p.mastery, stats: p.stats,
        badges: p.badges.map((b) => ({ ...eng.badgeById(BADGES, b.id), at: b.at })),
        history: p.history.slice(0, 8),
      },
      badgeCatalog: eng.publicCatalog(BADGES),
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ── record an event ─────────────────────────────────────────────────────
router.post('/api/event', requireAuth, express.json(), (req, res) => {
  try {
    const { courseId, type, standard, standardLabel, pct } = req.body;
    const userId = req.session.userId;
    const at = Date.now();
    const p = profileFor(courseId, userId, req.body.name);
    const before = eng.levelForXp(p.xp).level;
    const awards = eng.startAwards();

    const notes = { correct: 'Correct — nice!', persistence: 'Kept at it — that counts',
      improvement: 'You improved!', boss_win: 'Boss defeated!', mastery: 'Skill mastered!' };

    if (XP[type] != null) { eng.bump(p, type); eng.grantXp(p, XP[type], notes[type], awards, at); }

    // Daily practice streak on any practice event.
    if (['correct', 'persistence', 'improvement'].includes(type)) {
      const d = eng.touchStreak(p, 'days', at);
      if (d === 3 || d === 7) awards.messages.push(`${d}-day streak!`);
    }

    // Mastery on a standard (from a boss win or a mastery check).
    if ((type === 'mastery' || type === 'boss_win') && standard) {
      const prev = p.mastery[standard]?.pct || 0;
      const newPct = Math.max(prev, Math.round(pct ?? 100));
      p.mastery[standard] = { pct: newPct, at, label: standardLabel || standard };
      if (newPct >= MASTERY_THRESHOLD && prev < MASTERY_THRESHOLD) {
        // Did they get here via the recovery path? Credit the comeback.
        if ((p.recovery || []).includes(standard)) {
          eng.bump(p, 'recovered');
          p.recovery = p.recovery.filter((s) => s !== standard);
        }
      }
    }

    // Missing a boss opens a recovery path for that standard.
    if (type === 'boss_fail' && standard) {
      p.recovery = p.recovery || [];
      if (!p.recovery.includes(standard)) p.recovery.push(standard);
      awards.messages.push('No worries — a recovery path just opened to help you level up.');
    }

    eng.checkBadges(p, req.body, BADGES, awards, at);
    eng.finalize(p, before, awards);
    store.set(kProfile(courseId, userId), p);
    res.json({ ok: true, awards, xp: p.xp, level: eng.levelForXp(p.xp), streak: p.streak });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ── skill-tree builder (teacher) ────────────────────────────────────────
router.get('/api/tree', requireAuth, (req, res) => res.json(treeFor(req.query.courseId)));
router.post('/api/tree', requireAuth, express.json(), (req, res) => {
  const { courseId, tree } = req.body;
  if (!tree || !Array.isArray(tree.strands)) return res.status(400).json({ error: 'tree.strands must be an array' });
  store.set(kTree(courseId), { strands: tree.strands });
  res.json({ ok: true, strands: tree.strands.length });
});

// ── path assignment: support / core / advanced ──────────────────────────
router.get('/api/paths', requireAuth, (req, res) => res.json(pathsFor(req.query.courseId)));
router.post('/api/paths', requireAuth, express.json(), (req, res) => {
  const { courseId, paths } = req.body; // { userId: 'support'|'core'|'advanced' }
  store.set(kPaths(courseId), paths || {});
  res.json({ ok: true });
});

// ── growth by standard/strand + flags (teacher) ─────────────────────────
router.get('/api/class', requireAuth, async (req, res) => {
  try {
    const { courseId } = req.query;
    const roster = await cls.listStudents(req.googleAuth, courseId);
    const paths = pathsFor(courseId);
    const rows = roster.map((s) => {
      const p = profileFor(courseId, s.userId, s.name);
      const lvl = eng.levelForXp(p.xp);
      return { userId: s.userId, name: s.name, xp: p.xp, level: lvl.level, title: lvl.title,
        mastered: masteredCount(p), streak: p.streak.days || 0, path: paths[s.userId] || 'core',
        needsRecovery: (p.recovery || []).length, lastActive: p.history[0]?.at || null };
    });
    const flags = [];
    rows.forEach((r) => {
      if (r.needsRecovery > 0)
        flags.push({ kind: 'recovery', student: r.name, text: `${r.name} has ${r.needsRecovery} skill(s) on the recovery path.` });
      if (r.lastActive && Date.now() - r.lastActive > 5 * 86400000)
        flags.push({ kind: 'streak_broken', student: r.name, text: `${r.name}'s practice streak lapsed — a quick warm-up could restart it.` });
      if (r.xp > 40 && r.mastered === 0)
        flags.push({ kind: 'no_mastery', student: r.name, text: `${r.name} is practicing but hasn't mastered a cluster — consider the support path.` });
    });
    // Growth by strand (mastered clusters per strand across the class).
    const tree = treeFor(courseId);
    const byStrand = (tree.strands || []).map((st) => {
      let mastered = 0, total = 0;
      (st.clusters || []).forEach((cl) => {
        total += roster.length;
        roster.forEach((s) => {
          const p = profileFor(courseId, s.userId, s.name);
          if ((p.mastery[cl.standard]?.pct || 0) >= MASTERY_THRESHOLD) mastered += 1;
        });
      });
      return { strand: st.name, mastered, total, pct: total ? Math.round((mastered / total) * 100) : 0 };
    });
    res.json({ rosterCount: roster.length, classXp: rows.reduce((a, r) => a + r.xp, 0), rows, flags, byStrand });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/api/attach', requireAuth, express.json(), async (req, res) => {
  try {
    const { courseId, itemId, addOnToken, title, maxPoints } = req.body;
    const attachment = await cls.createAttachment(req.googleAuth, {
      courseId, itemId, addOnToken, title: title || 'Math Level-Up Engine', path: 'mathlevelup', maxPoints });
    res.json({ ok: true, attachment });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
module.exports.BADGES = BADGES;
