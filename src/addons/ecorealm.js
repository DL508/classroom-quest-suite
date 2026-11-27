/**
 * EcoRealm — cooperative world-building, one world per class period.
 *
 * No individual leaderboard anywhere. Resources drop only from collective
 * wins (class-wide on-time streaks, revision waves, peer help logged by
 * the teacher), and students vote on how to spend them. Grades 6–8 tuning:
 * fast feedback loops, visible votes, zero public shaming surface.
 */
const express = require('express');
const path = require('path');
const store = require('../store');
const cls = require('../classroom');
const { requireAuth } = require('../auth');

const router = express.Router();
const key = (courseId) => `ecorealm:${courseId}`;

const UPGRADES = [
  { id: 'greenhouse', label: 'Greenhouse', cost: { water: 6, solar: 4 }, tier: 1 },
  { id: 'windmill', label: 'Windmill', cost: { solar: 8 }, tier: 1 },
  { id: 'bridge', label: 'River Bridge', cost: { timber: 10 }, tier: 1 },
  { id: 'observatory', label: 'Observatory', cost: { solar: 12, timber: 6 }, tier: 2 },
  { id: 'reef', label: 'Coral Nursery', cost: { water: 14, solar: 6 }, tier: 2 },
  { id: 'festival', label: 'Harvest Festival', cost: { water: 8, solar: 8, timber: 8 }, tier: 3 },
];

function world(courseId) {
  return (
    store.get(key(courseId)) || {
      resources: { water: 0, solar: 0, timber: 0 },
      built: [],
      activeVote: null, // { options:[upgradeId], votes:{userId:optionId}, closesAt }
      log: [],
      lastSweepAt: 0,
    }
  );
}

router.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', '..', 'views', 'ecorealm.html'));
});

/** World state for the iframe. Teachers also get the award panel + vote controls. */
router.get('/api/state', requireAuth, async (req, res) => {
  try {
    const { courseId, itemId } = req.query;
    const ctx = await cls.getAddOnContext(req.googleAuth, courseId, itemId);
    const w = world(courseId);
    res.json({
      role: ctx.teacherContext ? 'teacher' : 'student',
      world: w,
      upgrades: UPGRADES,
      myVote: w.activeVote?.votes?.[req.userId] || null,
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

/**
 * Resource sweep (teacher-triggered, or run nightly via Cloud Scheduler →
 * POST /ecorealm/api/sweep). Scans submissions: if 100% of the class turned
 * in the most recent assignment on time, the realm earns a resource drop.
 */
router.post('/api/sweep', requireAuth, express.json(), async (req, res) => {
  try {
    const { courseId } = req.body;
    const w = world(courseId);
    const works = (await cls.listCourseWork(req.googleAuth, courseId)).slice(0, 5);
    let drops = 0;

    for (const cw of works) {
      const subs = await cls.listSubmissions(req.googleAuth, courseId, cw.id);
      if (!subs.length) continue;
      const allIn = subs.every((s) => ['TURNED_IN', 'RETURNED'].includes(s.state));
      const anyLate = subs.some((s) => s.late);
      const sweepMark = `swept:${cw.id}`;
      if (allIn && !anyLate && !w.log.some((l) => l.mark === sweepMark)) {
        w.resources.water += 3;
        w.resources.solar += 2;
        w.log.unshift({ mark: sweepMark, at: Date.now(), text: `Whole class turned in “${cw.title}” on time · +3 water +2 solar` });
        drops++;
      }
    }
    w.lastSweepAt = Date.now();
    store.set(key(courseId), w);
    res.json({ ok: true, drops, resources: w.resources });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

/** Teacher awards resources for community behaviors (peer help, revision waves). */
router.post('/api/award', requireAuth, express.json(), async (req, res) => {
  const { courseId, itemId, resource, amount, reason } = req.body;
  const ctx = await cls.getAddOnContext(req.googleAuth, courseId, itemId);
  if (!ctx.teacherContext) return res.status(403).json({ error: 'Teachers only' });
  const w = world(courseId);
  w.resources[resource] = (w.resources[resource] || 0) + Number(amount);
  w.log.unshift({ at: Date.now(), text: `${reason} · +${amount} ${resource}` });
  store.set(key(courseId), w);
  res.json({ ok: true, world: w });
});

/** Teacher opens a build vote between 2–3 affordable upgrades. */
router.post('/api/open-vote', requireAuth, express.json(), async (req, res) => {
  const { courseId, itemId, options, minutes } = req.body;
  const ctx = await cls.getAddOnContext(req.googleAuth, courseId, itemId);
  if (!ctx.teacherContext) return res.status(403).json({ error: 'Teachers only' });
  const w = world(courseId);
  w.activeVote = { options, votes: {}, closesAt: Date.now() + (minutes || 60) * 60000 };
  store.set(key(courseId), w);
  res.json({ ok: true });
});

/** Student casts/changes a vote. Tallies are shown, voter names are not. */
router.post('/api/vote', requireAuth, express.json(), async (req, res) => {
  const { courseId, optionId } = req.body;
  const w = world(courseId);
  if (!w.activeVote || Date.now() > w.activeVote.closesAt) {
    return res.status(400).json({ error: 'No vote is open' });
  }
  w.activeVote.votes[req.userId] = optionId;
  store.set(key(courseId), w);
  res.json({ ok: true });
});

/** Close the vote: winning upgrade is built if the realm can afford it. */
router.post('/api/close-vote', requireAuth, express.json(), async (req, res) => {
  const { courseId, itemId } = req.body;
  const ctx = await cls.getAddOnContext(req.googleAuth, courseId, itemId);
  if (!ctx.teacherContext) return res.status(403).json({ error: 'Teachers only' });
  const w = world(courseId);
  if (!w.activeVote) return res.status(400).json({ error: 'No vote open' });

  const tally = {};
  Object.values(w.activeVote.votes).forEach((o) => (tally[o] = (tally[o] || 0) + 1));
  const winnerId = Object.entries(tally).sort((a, b) => b[1] - a[1])[0]?.[0];
  const upgrade = UPGRADES.find((u) => u.id === winnerId);

  if (upgrade) {
    const affordable = Object.entries(upgrade.cost).every(([r, c]) => (w.resources[r] || 0) >= c);
    if (affordable) {
      Object.entries(upgrade.cost).forEach(([r, c]) => (w.resources[r] -= c));
      w.built.push({ id: upgrade.id, at: Date.now() });
      w.log.unshift({ at: Date.now(), text: `The class built the ${upgrade.label}! 🎉` });
    }
  }
  w.activeVote = null;
  store.set(key(courseId), w);
  res.json({ ok: true, world: w });
});

module.exports = router;
