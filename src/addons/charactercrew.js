/**
 * charactercrew.js — Character & Crew (Advisory / SEL, grades 6-8).
 *
 * A non-academic gamification layer for advisory: students join a "crew"
 * (house team), build habit streaks, complete reflections and goal check-ins,
 * and advance cooperative class missions. Badges reward SEL growth —
 * empathy, leadership, organization, consistency, kindness — never grades.
 *
 * Privacy is a first-class design constraint here: reflections and sensitive
 * notes are returned ONLY to the owning student (and are available to the
 * teacher view), never in any class-facing or crew-facing payload. There are
 * no public rankings of individuals — only crew totals and each student's own
 * private view.
 *
 * Store keys:
 *   cc:config:<courseId>               weekly goals, habits, missions, crews
 *   cc:profile:<courseId>:<userId>     points / badges / habit streaks / reflections
 */
const express = require('express');
const path = require('path');
const store = require('../store');
const cls = require('../classroom');
const eng = require('../engine');
const { requireAuth } = require('../auth');

const router = express.Router();

const kConfig = (c) => `cc:config:${c}`;
const kProfile = (c, u) => `cc:profile:${c}:${u}`;

// Points (deliberately called points, not grades) per engagement type.
const PTS = { habit: 5, reflection: 10, attendance: 5, teamwork: 10, goal_checkin: 10, kindness: 15, leadership: 15 };

// SEL badges — all "behavior" family; there is no academic family here.
const BADGES = [
  { id: 'consistency', name: 'Consistency', emoji: '📅', family: 'habits',
    desc: 'Keep a five-day habit streak.', test: (p) => (p.streak.habit || 0) >= 5 },
  { id: 'reflective', name: 'Reflective', emoji: '💭', family: 'habits',
    desc: 'Complete three reflections.', test: (p) => (p.stats.reflection || 0) >= 3 },
  { id: 'present', name: 'Present & Ready', emoji: '🙋', family: 'habits',
    desc: 'Ten attendance check-ins.', test: (p) => (p.stats.attendance || 0) >= 10 },
  { id: 'goal_getter', name: 'Goal Getter', emoji: '🎯', family: 'habits',
    desc: 'Three goal check-ins.', test: (p) => (p.stats.goal_checkin || 0) >= 3 },
  { id: 'team_player', name: 'Team Player', emoji: '🤝', family: 'character',
    desc: 'Contribute to three class missions.', test: (p) => (p.stats.teamwork || 0) >= 3 },
  { id: 'kindness', name: 'Kindness', emoji: '💛', family: 'character',
    desc: 'Recognized for a kind act.', test: (p) => (p.stats.kindness || 0) >= 1 },
  { id: 'leadership', name: 'Leadership', emoji: '⭐', family: 'character',
    desc: 'Recognized for showing leadership.', test: (p) => (p.stats.leadership || 0) >= 1 },
  { id: 'organization', name: 'Organized', emoji: '🗂️', family: 'character',
    desc: 'Earn organization points three times.', test: (p) => (p.stats.organization || 0) >= 3 },
  { id: 'empathy', name: 'Empathy', emoji: '🫶', family: 'character',
    desc: 'Earn empathy recognition.', test: (p) => (p.stats.empathy || 0) >= 1 },
];

const defaultConfig = () => ({
  weeklyGoal: '', habits: [], missions: [], crews: [],
});
const configFor = (c) => store.get(kConfig(c)) || defaultConfig();
const profileFor = (c, u, n) => store.get(kProfile(c, u)) || eng.newProfile(u, n, { crewId: null, reflections: [] });

// SEL-appropriate level titles (advisory is about growth, not academic rank).
// Kept in sync with the titles in views/charactercrew.html.
const SEL_TITLES = [[1, 'Newcomer'], [3, 'Contributor'], [5, 'Teammate'], [8, 'Role Model'], [12, 'Leader'], [16, 'Mentor'], [20, 'Legend']];
function selLevel(xp) {
  const lv = eng.levelForXp(xp);
  let title = SEL_TITLES[0][1];
  for (const [min, name] of SEL_TITLES) if (lv.level >= min) title = name;
  return { ...lv, title };
}

router.get('/', (_req, res) => res.sendFile(path.join(__dirname, '..', '..', 'views', 'charactercrew.html')));

// ── student view (private) ──────────────────────────────────────────────
router.get('/api/student', requireAuth, (req, res) => {
  try {
    const { courseId } = req.query;
    const userId = req.session.userId;
    const cfg = configFor(courseId);
    const p = profileFor(courseId, userId);
    const crew = (cfg.crews || []).find((cr) => cr.id === p.crewId) || null;
    res.json({
      view: 'student',
      weeklyGoal: cfg.weeklyGoal,
      habits: cfg.habits || [],
      missions: cfg.missions || [],
      crew: crew ? { id: crew.id, name: crew.name, color: crew.color, points: crew.points || 0 } : null,
      crewStandings: (cfg.crews || []).map((cr) => ({ name: cr.name, color: cr.color, points: cr.points || 0 })),
      profile: {
        name: p.name, xp: p.xp, level: selLevel(p.xp),
        streak: p.streak, stats: p.stats,
        badges: p.badges.map((b) => ({ ...eng.badgeById(BADGES, b.id), at: b.at })),
        reflections: p.reflections || [], // PRIVATE: only ever in the owner's own payload
        history: p.history.slice(0, 8),
      },
      badgeCatalog: eng.publicCatalog(BADGES),
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ── record an engagement event ──────────────────────────────────────────
router.post('/api/event', requireAuth, express.json(), (req, res) => {
  try {
    const { courseId, type, text, missionId } = req.body;
    const userId = req.session.userId;
    const at = Date.now();
    const p = profileFor(courseId, userId, req.body.name);
    const before = eng.levelForXp(p.xp).level;
    const awards = eng.startAwards();

    const notes = { habit: 'Habit logged', reflection: 'Reflection saved', attendance: 'Checked in',
      teamwork: 'Mission advanced', goal_checkin: 'Goal check-in done', kindness: 'Kindness recognized 💛',
      leadership: 'Leadership recognized ⭐', organization: 'Organized!', empathy: 'Empathy recognized' };

    if (PTS[type] != null || ['organization', 'empathy'].includes(type)) {
      eng.bump(p, type);
      eng.grantXp(p, PTS[type] ?? 10, notes[type] || 'Points earned', awards, at);
    }

    if (type === 'habit') {
      const d = eng.touchStreak(p, 'habit', at);
      if (d === 5) awards.messages.push('Five-day habit streak!');
    }
    if (type === 'reflection' && text) {
      p.reflections = p.reflections || [];
      p.reflections.unshift({ at, text: String(text).slice(0, 2000) }); // private
      if (p.reflections.length > 30) p.reflections.length = 30;
    }
    // Teamwork advances the crew's shared total AND a class mission.
    if (type === 'teamwork') {
      if (p.crewId) bumpCrew(courseId, p.crewId, PTS.teamwork);
      if (missionId) bumpMission(courseId, missionId);
    }

    eng.checkBadges(p, req.body, BADGES, awards, at);
    eng.finalize(p, before, awards);
    store.set(kProfile(courseId, userId), p);
    res.json({ ok: true, awards, xp: p.xp, level: selLevel(p.xp), streak: p.streak });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ── config: weekly goal, habits, missions, crews (teacher) ──────────────
router.get('/api/config', requireAuth, (req, res) => res.json(configFor(req.query.courseId)));
router.post('/api/config', requireAuth, express.json(), (req, res) => {
  const { courseId, config } = req.body;
  store.set(kConfig(courseId), { ...defaultConfig(), ...config });
  res.json({ ok: true });
});

// ── crew assignment (teacher) ───────────────────────────────────────────
router.post('/api/crew', requireAuth, express.json(), (req, res) => {
  const { courseId, userId, crewId } = req.body;
  const p = profileFor(courseId, userId);
  p.crewId = crewId;
  store.set(kProfile(courseId, userId), p);
  res.json({ ok: true });
});

function bumpCrew(courseId, crewId, by) {
  const cfg = configFor(courseId);
  const crew = (cfg.crews || []).find((c) => c.id === crewId);
  if (!crew) return;
  crew.points = (crew.points || 0) + by;
  store.set(kConfig(courseId), cfg);
}
function bumpMission(courseId, missionId, by = 1) {
  const cfg = configFor(courseId);
  const m = (cfg.missions || []).find((x) => x.id === missionId);
  if (!m) return;
  m.progress = Math.min(m.target || 100, (m.progress || 0) + by);
  if (m.progress >= (m.target || 100)) m.done = true;
  store.set(kConfig(courseId), cfg);
}

// ── class view (teacher): participation, NO public shame ────────────────
// Returns per-student engagement counts (for the teacher's eyes) but never
// exposes reflection text; crew standings are aggregate only.
router.get('/api/class', requireAuth, async (req, res) => {
  try {
    const { courseId } = req.query;
    const roster = await cls.listStudents(req.googleAuth, courseId);
    const cfg = configFor(courseId);
    const crewName = Object.fromEntries((cfg.crews || []).map((c) => [c.id, c.name]));
    const rows = roster.map((s) => {
      const p = profileFor(courseId, s.userId, s.name);
      return { userId: s.userId, name: s.name, points: p.xp, crew: crewName[p.crewId] || '—',
        habitStreak: p.streak.habit || 0, reflections: (p.reflections || []).length,
        attendance: p.stats.attendance || 0, badges: p.badges.length,
        lastActive: p.history[0]?.at || null };
      // note: reflection TEXT deliberately omitted
    });
    const flags = [];
    rows.forEach((r) => {
      if (r.lastActive && Date.now() - r.lastActive > 7 * 86400000)
        flags.push({ kind: 'quiet', student: r.name, text: `${r.name} hasn't checked in this week — worth a personal hello.` });
      if (r.reflections === 0 && r.points > 0)
        flags.push({ kind: 'no_reflection', student: r.name, text: `${r.name} is participating but hasn't done a reflection yet.` });
    });
    res.json({
      rosterCount: roster.length,
      weeklyGoal: cfg.weeklyGoal,
      crewStandings: (cfg.crews || []).map((c) => ({ name: c.name, color: c.color, points: c.points || 0 })),
      missions: cfg.missions || [],
      rows, flags,
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/api/attach', requireAuth, express.json(), async (req, res) => {
  try {
    const { courseId, itemId, addOnToken, title } = req.body;
    // SEL is content-type by default (ungraded); no maxPoints → no passback.
    const attachment = await cls.createAttachment(req.googleAuth, {
      courseId, itemId, addOnToken, title: title || 'Character & Crew', path: 'charactercrew' });
    res.json({ ok: true, attachment });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
module.exports.BADGES = BADGES;
