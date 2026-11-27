/**
 * progression.js — QuestBoard progression engine.
 *
 * This is the cross-cutting layer that sits on TOP of Classroom's own
 * grading + feedback flow. It never replaces a grade; it reads gradeable
 * events (completion, on-time submission, revision, peer feedback, mastery)
 * and turns them into XP, levels, badges, and mastery progress.
 *
 * Everything here is deliberately pure and store-agnostic: the router passes
 * in a student profile + an event, and gets back an updated profile plus an
 * "awards" object describing what to celebrate on screen. Persistence lives
 * in store.js; Classroom I/O lives in classroom.js.
 *
 * Design principles (K-12, grades 6-8):
 *   • Reward effort and improvement, not speed or rank. No leaderboards.
 *   • Progress is shown in small, reachable steps.
 *   • Mastery is private to the student; team goals are shared by the class.
 */

// ─────────────────────────────────────────────────────────────────────────
// Level curve. Each level costs a little more than the last, so early wins
// come fast (keeps struggling students on the board) and later levels feel
// earned. Cost to go from `level` → `level+1`:
// ─────────────────────────────────────────────────────────────────────────
const BASE = 100;
const STEP = 50;

function costToClear(level) {
  return BASE + STEP * (level - 1);
}

/** Resolve total XP into a level + progress-into-level. */
function levelForXp(totalXp) {
  let level = 1;
  let remaining = Math.max(0, Math.floor(totalXp || 0));
  while (remaining >= costToClear(level)) {
    remaining -= costToClear(level);
    level += 1;
  }
  const need = costToClear(level);
  return {
    level,
    into: remaining,
    need,
    pct: Math.round((remaining / need) * 100),
    title: titleForLevel(level),
  };
}

const TITLES = [
  [1, 'Recruit'],
  [3, 'Explorer'],
  [5, 'Adventurer'],
  [8, 'Pathfinder'],
  [12, 'Champion'],
  [16, 'Master'],
  [20, 'Legend'],
];
function titleForLevel(level) {
  let title = TITLES[0][1];
  for (const [min, name] of TITLES) if (level >= min) title = name;
  return title;
}

// ─────────────────────────────────────────────────────────────────────────
// Default XP rules. Teachers tune these in the builder; these are the
// defaults a new class starts with. Amounts are intentionally modest so a
// single quiz can't dwarf a week of steady effort.
// ─────────────────────────────────────────────────────────────────────────
const DEFAULT_RULES = {
  completion: { enabled: true, xp: 20, label: 'Finish an activity' },
  on_time: { enabled: true, xp: 10, label: 'Turn it in on time' },
  revision: { enabled: true, xp: 25, label: 'Revise and improve your work' },
  peer_feedback: { enabled: true, xp: 15, label: 'Give a classmate helpful feedback' },
  mastery: { enabled: true, xp: 40, label: 'Reach mastery on a skill' },
  battle_win: { enabled: true, xp: 35, label: 'Beat a Squad-Lock boss' },
  team_contribution: { enabled: true, xp: 10, label: 'Push a class goal forward' },

  // Auto-award: how QuestBoard reads Classroom grades / rubric scores.
  autoAward: {
    fromGrades: true, // grade posted → completion (+ on_time if applicable)
    masteryThreshold: 80, // % of maxPoints that counts as "mastery"
    growthBonusXp: 15, // extra XP when a revision raises the score notably
    growthDeltaPct: 15, // "notably" = +15 percentage points or more
  },
};

// ─────────────────────────────────────────────────────────────────────────
// Badge catalog. Two families: academic (what you learned) and behavior
// (how you worked). Each badge has a `test(profile, event)` predicate that
// runs after an event is applied. Badges are one-time and never revoked.
// ─────────────────────────────────────────────────────────────────────────
const BADGES = [
  // — Academic —
  { id: 'first_steps', name: 'First Steps', emoji: '🌱', family: 'academic',
    desc: 'Complete your first activity.',
    test: (p) => p.stats.completions >= 1 },
  { id: 'mastery_1', name: 'Skill Unlocked', emoji: '🔑', family: 'academic',
    desc: 'Reach mastery on your first skill.',
    test: (p) => p.stats.masteryHits >= 1 },
  { id: 'mastery_5', name: 'Skill Collector', emoji: '📚', family: 'academic',
    desc: 'Reach mastery on five skills.',
    test: (p) => p.stats.masteryHits >= 5 },
  { id: 'comeback', name: 'Comeback', emoji: '📈', family: 'academic',
    desc: 'Raise a score by improving your work.',
    test: (p) => p.stats.growthWins >= 1 },
  { id: 'explorer', name: 'Explorer', emoji: '🧭', family: 'academic',
    desc: 'Try a mastery path you have never used before.',
    test: (p) => (p.stats.pathsTried || 0) >= 2 },

  // — Behavior —
  { id: 'on_a_roll', name: 'On a Roll', emoji: '🔥', family: 'behavior',
    desc: 'Turn work in on time three times in a row.',
    test: (p) => p.streak.onTime >= 3 },
  { id: 'reliable', name: 'Reliable', emoji: '⏰', family: 'behavior',
    desc: 'A five-in-a-row on-time streak.',
    test: (p) => p.streak.onTime >= 5 },
  { id: 'helping_hand', name: 'Helping Hand', emoji: '🤝', family: 'behavior',
    desc: 'Give a classmate helpful feedback.',
    test: (p) => p.stats.peerHelp >= 1 },
  { id: 'team_player', name: 'Team Player', emoji: '🛡️', family: 'behavior',
    desc: 'Help complete a class team goal.',
    test: (p) => p.stats.teamContribs >= 3 },
  { id: 'boss_slayer', name: 'Boss Slayer', emoji: '⚔️', family: 'behavior',
    desc: 'Defeat a Squad-Lock boss with your squad.',
    test: (p) => p.stats.battlesWon >= 1 },
  { id: 'perfect_landing', name: 'Perfect Landing', emoji: '💎', family: 'behavior',
    desc: 'Win a boss battle without losing any HP.',
    test: (p, e) => e && e.type === 'battle_win' && e.fullHp === true },
  { id: 'level_5', name: 'Rising Star', emoji: '⭐', family: 'behavior',
    desc: 'Reach level 5.',
    test: (p) => levelForXp(p.xp).level >= 5 },
];

// ─────────────────────────────────────────────────────────────────────────
// Profile factory + event application.
// ─────────────────────────────────────────────────────────────────────────
function newProfile(userId, name) {
  return {
    userId,
    name: name || 'Student',
    xp: 0,
    badges: [], // [{ id, at }]
    mastery: {}, // { [standard]: { pct, at, label } }
    streak: { onTime: 0 },
    stats: {
      completions: 0, revisions: 0, peerHelp: 0, masteryHits: 0,
      growthWins: 0, battlesWon: 0, teamContribs: 0, pathsTried: 0,
    },
    history: [], // recent events, newest first (capped)
    avatar: { theme: 'nebula', sprite: '🦊' },
  };
}

/**
 * Apply one event to a profile. Returns { profile, awards }.
 * `event` = { type, standard?, standardLabel?, masteryPct?, onTime?,
 *             deltaPct?, fullHp?, note?, at? }
 */
function applyEvent(profile, event, rules = DEFAULT_RULES) {
  const p = profile || newProfile(event.userId, event.name);
  const at = event.at || Date.now();
  const beforeLevel = levelForXp(p.xp).level;
  const awards = { xp: 0, badges: [], levelUp: false, newLevel: null, messages: [] };

  const rule = rules[event.type];
  const grant = (amount, note) => {
    if (amount > 0) {
      p.xp += amount;
      awards.xp += amount;
      p.history.unshift({ at, type: event.type, xp: amount, note });
      awards.messages.push(note);
    }
  };

  switch (event.type) {
    case 'completion':
      p.stats.completions += 1;
      if (rule?.enabled) grant(rule.xp, 'Activity complete');
      if (event.onTime) {
        p.streak.onTime += 1;
        if (rules.on_time?.enabled) grant(rules.on_time.xp, 'On-time bonus');
      } else if (event.onTime === false) {
        p.streak.onTime = 0;
      }
      break;

    case 'revision':
      p.stats.revisions += 1;
      if (rule?.enabled) grant(rule.xp, 'Revision submitted');
      if ((event.deltaPct || 0) >= (rules.autoAward?.growthDeltaPct ?? 15)) {
        p.stats.growthWins += 1;
        grant(rules.autoAward?.growthBonusXp ?? 15, 'Growth bonus — you improved!');
      }
      break;

    case 'peer_feedback':
      p.stats.peerHelp += 1;
      if (rule?.enabled) grant(rule.xp, 'Thanks for helping a classmate');
      break;

    case 'mastery': {
      const pct = Math.round(event.masteryPct ?? 0);
      const threshold = rules.autoAward?.masteryThreshold ?? 80;
      if (event.standard) {
        const prev = p.mastery[event.standard]?.pct ?? 0;
        p.mastery[event.standard] = { pct, at, label: event.standardLabel || event.standard };
        if (pct >= threshold && prev < threshold) {
          p.stats.masteryHits += 1;
          if (rule?.enabled) grant(rule.xp, `Mastery reached: ${event.standardLabel || event.standard}`);
        }
      }
      break;
    }

    case 'battle_win':
      p.stats.battlesWon += 1;
      if (rule?.enabled) grant(rule.xp, event.fullHp ? 'Flawless boss victory!' : 'Boss defeated');
      break;

    case 'team_contribution':
      p.stats.teamContribs += 1;
      if (rule?.enabled) grant(rule.xp, 'You pushed a class goal forward');
      break;

    case 'path_tried':
      p.stats.pathsTried = (p.stats.pathsTried || 0) + 1;
      break;

    default:
      break;
  }

  // Newly-earned badges.
  const owned = new Set(p.badges.map((b) => b.id));
  for (const b of BADGES) {
    if (!owned.has(b.id) && b.test(p, event)) {
      p.badges.push({ id: b.id, at });
      awards.badges.push({ id: b.id, name: b.name, emoji: b.emoji, desc: b.desc, family: b.family });
    }
  }

  // Level-up?
  const afterLevel = levelForXp(p.xp).level;
  if (afterLevel > beforeLevel) {
    awards.levelUp = true;
    awards.newLevel = afterLevel;
    awards.messages.push(`Level up! You reached level ${afterLevel} (${titleForLevel(afterLevel)}).`);
  }

  // Cap history so profiles stay small.
  if (p.history.length > 40) p.history.length = 40;

  return { profile: p, awards };
}

/** Public-facing catalog for the UI (no predicate functions). */
function badgeCatalog() {
  return BADGES.map(({ id, name, emoji, family, desc }) => ({ id, name, emoji, family, desc }));
}

function badgeById(id) {
  const b = BADGES.find((x) => x.id === id);
  return b ? { id: b.id, name: b.name, emoji: b.emoji, family: b.family, desc: b.desc } : null;
}

module.exports = {
  DEFAULT_RULES,
  costToClear,
  levelForXp,
  titleForLevel,
  newProfile,
  applyEvent,
  badgeCatalog,
  badgeById,
};
