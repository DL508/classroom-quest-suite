/**
 * engine.js — shared progression primitives for the subject add-ons.
 *
 * The original QuestBoard engine (progression.js) hardcodes its own badge
 * set. Story Quest Studio, Math Level-Up Engine, and Character & Crew each
 * need their OWN badges and event logic, but they all share the same level
 * curve and the same "earn XP → maybe level up → maybe earn a badge →
 * celebrate" shape. This module factors that shared shape out so each
 * add-on only has to declare its badges and how its events map to XP.
 *
 * A badge catalog entry: { id, name, emoji, family, desc, test(profile,event) }
 * A profile: { userId, name, xp, badges:[{id,at}], mastery:{}, streak:{},
 *              stats:{}, history:[], meta:{}, ... }
 */
const { costToClear, levelForXp, titleForLevel } = require('./progression');

function newProfile(userId, name, extra = {}) {
  return {
    userId,
    name: name || 'Student',
    xp: 0,
    badges: [],
    mastery: {},
    streak: {},
    stats: {},
    history: [],
    meta: {},
    ...extra,
  };
}

function startAwards() {
  return { xp: 0, badges: [], levelUp: false, newLevel: null, messages: [] };
}

/** Add XP + a friendly note, record it in history. */
function grantXp(profile, amount, note, awards, at) {
  const n = Math.round(amount || 0);
  if (n > 0) {
    profile.xp += n;
    awards.xp += n;
    profile.history.unshift({ at, xp: n, note });
    if (note) awards.messages.push(note);
  }
}

/** Increment a stat counter. */
function bump(profile, key, by = 1) {
  profile.stats[key] = (profile.stats[key] || 0) + by;
  return profile.stats[key];
}

function safeTest(fn, p, e) {
  try {
    return !!fn(p, e);
  } catch {
    return false;
  }
}

/** Grant any newly-earned badges from a catalog. One-time, never revoked. */
function checkBadges(profile, event, catalog, awards, at) {
  const owned = new Set(profile.badges.map((b) => b.id));
  for (const b of catalog) {
    if (!owned.has(b.id) && safeTest(b.test, profile, event)) {
      profile.badges.push({ id: b.id, at });
      awards.badges.push({ id: b.id, name: b.name, emoji: b.emoji, desc: b.desc, family: b.family });
    }
  }
}

/** Detect level-up vs a captured pre-award level, and cap history. */
function finalize(profile, beforeLevel, awards) {
  const after = levelForXp(profile.xp).level;
  if (after > beforeLevel) {
    awards.levelUp = true;
    awards.newLevel = after;
    awards.messages.push(`Level up! You reached level ${after} (${titleForLevel(after)}).`);
  }
  if (profile.history.length > 50) profile.history.length = 50;
  return awards;
}

/** Strip predicate fns so a catalog is safe to send to the browser. */
function publicCatalog(catalog) {
  return catalog.map(({ id, name, emoji, family, desc }) => ({ id, name, emoji, family, desc }));
}

function badgeById(catalog, id) {
  const b = catalog.find((x) => x.id === id);
  return b ? { id: b.id, name: b.name, emoji: b.emoji, family: b.family, desc: b.desc } : { id };
}

/**
 * Daily-streak helper shared by Math (practice streaks) and Character & Crew
 * (habit streaks). Advances the streak if the last check was yesterday,
 * keeps it if it was today, resets to 1 otherwise. Uses local calendar days.
 */
function touchStreak(profile, key = 'days', now = Date.now(), graceDays = 1) {
  profile.streak = profile.streak || {};
  const meta = profile.meta || (profile.meta = {});
  const lastKey = `streakLast_${key}`;
  const dayMs = 86400000;
  const today = Math.floor(now / dayMs);
  const last = meta[lastKey];
  if (last === today) {
    // already counted today; no change
  } else if (last === today - 1 || last === today - 1 - graceDays) {
    // Consecutive day, OR within the grace window (default: one missed day is
    // forgiven). Streak forgiveness keeps a missed day from feeling like a
    // punishment — important for students with ADHD/executive-function
    // differences, for whom an all-or-nothing streak is demotivating.
    profile.streak[key] = (profile.streak[key] || 0) + 1;
    if (last === today - 1 - graceDays) meta[`streakGrace_${key}`] = (meta[`streakGrace_${key}`] || 0) + 1;
  } else {
    profile.streak[key] = 1;
  }
  meta[lastKey] = today;
  return profile.streak[key];
}

module.exports = {
  costToClear,
  levelForXp,
  titleForLevel,
  newProfile,
  startAwards,
  grantXp,
  bump,
  checkBadges,
  finalize,
  publicCatalog,
  badgeById,
  touchStreak,
};
