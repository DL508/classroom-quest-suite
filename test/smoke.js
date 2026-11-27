/**
 * Smoke test — runs in CI with no network and no running server.
 * Loads every module and checks the core progression logic.
 * Exit non-zero on any failure.
 */
const assert = require('assert');
let pass = 0;
const ok = (name, cond) => { assert.ok(cond, name); console.log('  ✓ ' + name); pass++; };

// 1) every module loads
const mods = [
  'src/engine', 'src/progression', 'src/classroom', 'src/auth', 'src/store', 'src/dashboard',
  'src/addons/questboard', 'src/addons/questmap', 'src/addons/ecorealm', 'src/addons/squadlock',
  'src/addons/storyquest', 'src/addons/mathlevelup', 'src/addons/charactercrew',
];
for (const m of mods) { require('../' + m); ok('loads ' + m, true); }

// 2) progression/engine math
const eng = require('../src/engine');
const DAY = 86400000, t = 1.7e12;
let p = eng.newProfile('u', 'n');
eng.touchStreak(p, 'days', t); eng.touchStreak(p, 'days', t + DAY); eng.touchStreak(p, 'days', t + 3 * DAY);
ok('streak forgives one missed day (==3)', p.streak.days === 3);
let p2 = eng.newProfile('u2', 'n');
eng.touchStreak(p2, 'days', t); eng.touchStreak(p2, 'days', t + 6 * DAY);
ok('streak resets after two missed days (==1)', p2.streak.days === 1);
const lv = eng.levelForXp(780);
ok('levelForXp returns a positive level', lv.level >= 1 && typeof lv.title === 'string');

// 3) each subject add-on exposes its badge catalog
for (const a of ['storyquest', 'mathlevelup', 'charactercrew']) {
  const mod = require('../src/addons/' + a);
  ok(a + ' exposes BADGES', Array.isArray(mod.BADGES) && mod.BADGES.length > 0);
}

console.log(`\nSmoke test passed: ${pass} checks.`);
