/**
 * store.js — minimal persistence layer.
 *
 * Ships as a JSON file store so the suite runs anywhere with zero setup.
 * For production, replace the four exported functions with Firestore or
 * Cloud SQL calls — the rest of the codebase only talks to this interface.
 *
 * Keyspace convention:
 *   tokens:<userId>                     → OAuth refresh/access tokens
 *   questmap:<courseId>:<attachmentId>  → quest graph + per-student progress
 *   ecorealm:<courseId>                 → world state (one world per course)
 *   squadlock:<courseId>:<attachmentId> → battle definition + squads + answers
 */
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'data.json');
let cache = null;

function load() {
  if (cache) return cache;
  try {
    cache = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  } catch {
    cache = {};
  }
  return cache;
}

let writeTimer = null;
function persist() {
  clearTimeout(writeTimer);
  writeTimer = setTimeout(() => {
    fs.writeFileSync(DB_PATH, JSON.stringify(cache, null, 2));
  }, 100);
}

module.exports = {
  get(key) {
    return load()[key] ?? null;
  },
  set(key, value) {
    load()[key] = value;
    persist();
    return value;
  },
  delete(key) {
    delete load()[key];
    persist();
  },
  keys(prefix = '') {
    return Object.keys(load()).filter((k) => k.startsWith(prefix));
  },
};
