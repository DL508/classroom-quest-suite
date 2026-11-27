/**
 * storyquest.js — Story Quest Studio (ELA, grades 6-8).
 *
 * Turns an ELA unit into a narrative campaign: a "story arc" of chapters,
 * each holding reading / writing / discussion tasks. Students earn "plot
 * points" (XP) for completion and revision, unlock the next chapter by
 * reaching mastery on the current one, and collect badges for ELA subskills
 * (reading stamina, vocabulary, author's craft, comprehension, evidence).
 * Book groups get optional cooperative team quests.
 *
 * Store keys:
 *   sqs:arc:<courseId>                 the story arc (chapters + tasks + side quests)
 *   sqs:profile:<courseId>:<userId>    per-student plot points / badges / chapter progress
 *   sqs:groups:<courseId>              book groups + team-quest progress
 */
const express = require('express');
const path = require('path');
const store = require('../store');
const cls = require('../classroom');
const eng = require('../engine');
const { requireAuth } = require('../auth');

const router = express.Router();

const kArc = (c) => `sqs:arc:${c}`;
const kProfile = (c, u) => `sqs:profile:${c}:${u}`;
const kGroups = (c) => `sqs:groups:${c}`;

// Plot-point values per event. Teachers can override via /api/arc.settings.
const XP = { task: 20, revision: 25, evidence: 15, comprehension: 15, vocab: 10, craft: 20, team_quest: 20 };
const MASTERY_THRESHOLD = 80; // % of a chapter's tasks completed to unlock the next

// ELA subskill badges (academic) + progression badges (behavior).
const BADGES = [
  { id: 'chapter_one', name: 'Chapter One', emoji: '📖', family: 'academic',
    desc: 'Finish your first chapter task.', test: (p) => (p.stats.task || 0) >= 1 },
  { id: 'marathon_reader', name: 'Marathon Reader', emoji: '🏃', family: 'academic',
    desc: 'Complete five reading tasks.', test: (p) => (p.stats.reading || 0) >= 5 },
  { id: 'word_collector', name: 'Word Collector', emoji: '🔤', family: 'academic',
    desc: 'Earn five vocabulary points.', test: (p) => (p.stats.vocab || 0) >= 5 },
  { id: 'close_reader', name: 'Close Reader', emoji: '🔍', family: 'academic',
    desc: 'Show comprehension three times.', test: (p) => (p.stats.comprehension || 0) >= 3 },
  { id: 'evidence_ace', name: 'Evidence Ace', emoji: '🧾', family: 'academic',
    desc: 'Cite text evidence three times.', test: (p) => (p.stats.evidence || 0) >= 3 },
  { id: 'wordsmith', name: 'Wordsmith', emoji: '✍️', family: 'academic',
    desc: 'Earn author\'s-craft points three times.', test: (p) => (p.stats.craft || 0) >= 3 },
  { id: 'reviser', name: 'The Reviser', emoji: '🔁', family: 'behavior',
    desc: 'Improve your work through three revisions.', test: (p) => (p.stats.revision || 0) >= 3 },
  { id: 'book_club', name: 'Book Club', emoji: '👥', family: 'behavior',
    desc: 'Contribute to a book-group team quest.', test: (p) => (p.stats.team_quest || 0) >= 1 },
  { id: 'story_finisher', name: 'Story Finisher', emoji: '🏆', family: 'behavior',
    desc: 'Complete every chapter in the arc.', test: (p) => !!p.meta.arcComplete },
];

const arcFor = (c) => store.get(kArc(c)) || { title: '', chapters: [], settings: { xp: XP, masteryThreshold: MASTERY_THRESHOLD } };
const profileFor = (c, u, n) => store.get(kProfile(c, u)) || eng.newProfile(u, n, { chaptersDone: [] });

// ── pages ───────────────────────────────────────────────────────────────
router.get('/', (_req, res) => res.sendFile(path.join(__dirname, '..', '..', 'views', 'storyquest.html')));

// ── student profile + arc map ───────────────────────────────────────────
router.get('/api/student', requireAuth, (req, res) => {
  try {
    const { courseId } = req.query;
    const userId = req.session.userId;
    const arc = arcFor(courseId);
    const p = profileFor(courseId, userId);
    const done = new Set(p.chaptersDone || []);
    // Compute chapter states: done / active / locked (unlock when prior is done).
    let unlocked = true;
    const chapters = (arc.chapters || []).map((ch) => {
      const state = done.has(ch.id) ? 'done' : unlocked ? 'active' : 'locked';
      if (!done.has(ch.id)) unlocked = false; // only the first not-done chapter is active
      return { id: ch.id, title: ch.title, state, tasks: ch.tasks || [], sideQuests: ch.sideQuests || [] };
    });
    res.json({
      view: 'student',
      arcTitle: arc.title,
      chapters,
      profile: {
        name: p.name, xp: p.xp, level: eng.levelForXp(p.xp),
        badges: p.badges.map((b) => ({ ...eng.badgeById(BADGES, b.id), at: b.at })),
        stats: p.stats, history: p.history.slice(0, 8),
      },
      badgeCatalog: eng.publicCatalog(BADGES),
      groups: store.get(kGroups(courseId)) || [],
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ── record an event (plot points + badges) ──────────────────────────────
router.post('/api/event', requireAuth, express.json(), (req, res) => {
  try {
    const { courseId, type, subtype, chapterId } = req.body;
    const userId = req.session.userId;
    const arc = arcFor(courseId);
    const settings = arc.settings || { xp: XP, masteryThreshold: MASTERY_THRESHOLD };
    const at = Date.now();
    const p = profileFor(courseId, userId, req.body.name);
    const before = eng.levelForXp(p.xp).level;
    const awards = eng.startAwards();

    const noteFor = { task: 'Chapter task complete', revision: 'Plot points for revising!',
      evidence: 'Evidence cited', comprehension: 'Comprehension shown', vocab: 'Vocabulary point',
      craft: "Author's craft point", team_quest: 'Book-group quest advanced' };

    if (XP[type] != null) {
      eng.bump(p, type);
      if (type === 'task' && subtype === 'reading') eng.bump(p, 'reading');
      eng.grantXp(p, (settings.xp && settings.xp[type]) ?? XP[type], noteFor[type] || 'Plot points', awards, at);
    }

    // Chapter completion: mark done + check arc completion.
    if (type === 'chapter_complete' && chapterId) {
      if (!p.chaptersDone.includes(chapterId)) p.chaptersDone.push(chapterId);
      const total = (arc.chapters || []).length;
      if (total && p.chaptersDone.length >= total) p.meta.arcComplete = true;
      awards.messages.push('Chapter complete — next chapter unlocked!');
    }

    // Team quest also ripples to the group's shared progress.
    if (type === 'team_quest' && req.body.groupId) bumpGroup(courseId, req.body.groupId);

    eng.checkBadges(p, req.body, BADGES, awards, at);
    eng.finalize(p, before, awards);
    store.set(kProfile(courseId, userId), p);
    res.json({ ok: true, awards, xp: p.xp, level: eng.levelForXp(p.xp) });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ── story-arc builder (teacher) ─────────────────────────────────────────
router.get('/api/arc', requireAuth, (req, res) => res.json(arcFor(req.query.courseId)));
router.post('/api/arc', requireAuth, express.json(), (req, res) => {
  const { courseId, arc } = req.body;
  if (!arc || !Array.isArray(arc.chapters)) return res.status(400).json({ error: 'arc.chapters must be an array' });
  store.set(kArc(courseId), { title: arc.title || '', chapters: arc.chapters,
    settings: arc.settings || { xp: XP, masteryThreshold: MASTERY_THRESHOLD } });
  res.json({ ok: true, chapters: arc.chapters.length });
});

// ── book groups / team quests ───────────────────────────────────────────
router.get('/api/groups', requireAuth, (req, res) => res.json(store.get(kGroups(req.query.courseId)) || []));
router.post('/api/groups', requireAuth, express.json(), (req, res) => {
  store.set(kGroups(req.body.courseId), req.body.groups || []);
  res.json({ ok: true });
});
function bumpGroup(courseId, groupId, by = 1) {
  const groups = store.get(kGroups(courseId)) || [];
  const g = groups.find((x) => x.id === groupId);
  if (!g) return;
  g.progress = Math.min(g.target || 100, (g.progress || 0) + by);
  store.set(kGroups(courseId), groups);
}

// ── class progress + intervention flags (teacher) ───────────────────────
router.get('/api/class', requireAuth, async (req, res) => {
  try {
    const { courseId } = req.query;
    const roster = await cls.listStudents(req.googleAuth, courseId);
    const arc = arcFor(courseId);
    const totalCh = (arc.chapters || []).length;
    const rows = roster.map((s) => {
      const p = profileFor(courseId, s.userId, s.name);
      const lvl = eng.levelForXp(p.xp);
      return { userId: s.userId, name: s.name, xp: p.xp, level: lvl.level, title: lvl.title,
        chapters: (p.chaptersDone || []).length, totalChapters: totalCh, revisions: p.stats.revision || 0,
        badges: p.badges.length, lastActive: p.history[0]?.at || null };
    });
    const flags = [];
    const sevenDays = 7 * 86400000;
    rows.forEach((r) => {
      if (r.lastActive && Date.now() - r.lastActive > sevenDays)
        flags.push({ kind: 'quiet', student: r.name, text: `${r.name} hasn't earned plot points in a week.` });
      if (r.xp > 0 && r.revisions === 0)
        flags.push({ kind: 'no_revision', student: r.name, text: `${r.name} hasn't revised any work yet — a revision nudge could help.` });
    });
    res.json({ rosterCount: roster.length, classXp: rows.reduce((a, r) => a + r.xp, 0), rows, flags,
      groups: store.get(kGroups(courseId)) || [] });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ── attachment setup ────────────────────────────────────────────────────
router.post('/api/attach', requireAuth, express.json(), async (req, res) => {
  try {
    const { courseId, itemId, addOnToken, title, maxPoints } = req.body;
    const attachment = await cls.createAttachment(req.googleAuth, {
      courseId, itemId, addOnToken, title: title || 'Story Quest Studio', path: 'storyquest', maxPoints });
    res.json({ ok: true, attachment });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
module.exports.BADGES = BADGES;
