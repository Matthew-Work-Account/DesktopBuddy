// database.js - SQLite persistence layer for DesktopBuddy.
// Manages feeds, points ledger, keystroke sessions, and active pet/hat
// state in a single database at app.getPath('userData')/desktopbuddy.db.
// Tables are created via CREATE TABLE IF NOT EXISTS for zero-migration
// schema init. (ref: DL-006)
const Database = require("better-sqlite3");
const { app } = require("electron");
const path = require("path");

let db;

function getDb() {
  if (!db) {
    const dbPath = path.join(app.getPath("userData"), "desktopbuddy.db");
    db = new Database(dbPath);
    db.exec(`
      CREATE TABLE IF NOT EXISTS feeds (
        id INTEGER PRIMARY KEY,
        fed_date TEXT UNIQUE,
        created_at TEXT
      )
    `);
    db.exec(`
      CREATE TABLE IF NOT EXISTS points (
        id INTEGER PRIMARY KEY,
        amount INTEGER NOT NULL,
        source TEXT NOT NULL,
        timestamp TEXT NOT NULL
      )
    `);
    db.exec(`
      CREATE TABLE IF NOT EXISTS unlocked_pets (
        id INTEGER PRIMARY KEY,
        pet_id TEXT UNIQUE NOT NULL,
        unlocked_at TEXT NOT NULL
      )
    `);
    db.exec(`
      CREATE TABLE IF NOT EXISTS unlocked_hats (
        id INTEGER PRIMARY KEY,
        hat_id TEXT UNIQUE NOT NULL,
        unlocked_at TEXT NOT NULL
      )
    `);
    db.exec(`
      CREATE TABLE IF NOT EXISTS active_pet (
        pet_id TEXT NOT NULL UNIQUE
      )
    `);
    db.exec(`
      CREATE TABLE IF NOT EXISTS active_hat (
        hat_id TEXT NOT NULL UNIQUE
      )
    `);
    db.exec(`
      CREATE TABLE IF NOT EXISTS keystroke_sessions (
        id INTEGER PRIMARY KEY,
        hour_date TEXT NOT NULL UNIQUE,
        keystrokes INTEGER NOT NULL,
        points_earned INTEGER NOT NULL
      )
    `);
    db.exec("INSERT OR IGNORE INTO unlocked_pets (pet_id, unlocked_at) VALUES ('cat', datetime('now'))");
    db.exec("INSERT OR IGNORE INTO active_pet (pet_id) SELECT 'cat' WHERE NOT EXISTS (SELECT 1 FROM active_pet)");
    db.exec("INSERT OR IGNORE INTO active_hat (hat_id) SELECT 'none' WHERE NOT EXISTS (SELECT 1 FROM active_hat)");
  }
  return db;
}

function recordFeed(date) {
  const stmt = getDb().prepare(
    "INSERT OR IGNORE INTO feeds (fed_date, created_at) VALUES (?, ?)"
  );
  return stmt.run(date, new Date().toISOString());
}

function getFeedDates() {
  const rows = getDb()
    .prepare("SELECT fed_date FROM feeds ORDER BY fed_date DESC")
    .all();
  return rows.map((r) => r.fed_date);
}

// Returns the total point balance by summing all rows in the points ledger.
// Negative rows represent spends.
function getPoints() {
  const row = getDb()
    .prepare("SELECT COALESCE(SUM(amount), 0) AS total FROM points")
    .get();
  return row.total;
}

// Inserts a signed point transaction into the ledger.
// Use negative amount to deduct points (e.g., purchases).
// source identifies the origin: "feed", "keystrokes", or "spend".
function addPoints(amount, source) {
  getDb()
    .prepare("INSERT INTO points (amount, source, timestamp) VALUES (?, ?, ?)")
    .run(amount, source, new Date().toISOString());
}

// Returns array of pet_id strings the user has unlocked.
function getUnlockedPets() {
  return getDb()
    .prepare("SELECT pet_id FROM unlocked_pets")
    .all()
    .map((r) => r.pet_id);
}

// Returns array of hat_id strings the user has unlocked.
function getUnlockedHats() {
  return getDb()
    .prepare("SELECT hat_id FROM unlocked_hats")
    .all()
    .map((r) => r.hat_id);
}

// Records a pet as unlocked. No-op if already owned (INSERT OR IGNORE).
function unlockPet(petId) {
  getDb()
    .prepare("INSERT OR IGNORE INTO unlocked_pets (pet_id, unlocked_at) VALUES (?, ?)")
    .run(petId, new Date().toISOString());
}

// Records a hat as unlocked. No-op if already owned (INSERT OR IGNORE).
function unlockHat(hatId) {
  getDb()
    .prepare("INSERT OR IGNORE INTO unlocked_hats (hat_id, unlocked_at) VALUES (?, ?)")
    .run(hatId, new Date().toISOString());
}

// Returns the active pet_id, defaulting to "cat" if no row exists.
function getActivePet() {
  const row = getDb().prepare("SELECT pet_id FROM active_pet LIMIT 1").get();
  return row ? row.pet_id : "cat";
}

// Returns the active hat_id, defaulting to "none" if no row exists.
function getActiveHat() {
  const row = getDb().prepare("SELECT hat_id FROM active_hat LIMIT 1").get();
  return row ? row.hat_id : "none";
}

// Replaces the active pet atomically via a transaction.
// active_pet holds at most one row; DELETE + INSERT keeps it that way.
function setActivePet(petId) {
  const swap = getDb().transaction((id) => {
    getDb().prepare("DELETE FROM active_pet").run();
    getDb().prepare("INSERT INTO active_pet (pet_id) VALUES (?)").run(id);
  });
  swap(petId);
}

// Replaces the active hat atomically via a transaction.
function setActiveHat(hatId) {
  const swap = getDb().transaction((id) => {
    getDb().prepare("DELETE FROM active_hat").run();
    getDb().prepare("INSERT INTO active_hat (hat_id) VALUES (?)").run(id);
  });
  swap(hatId);
}

// Records a completed keystroke session for an hourly bucket.
// hour_date is an ISO timestamp identifying the hour, keystrokes is the raw
// count, and points_earned is the value awarded after the daily-cap calculation.
function recordKeystrokeSession(hourDate, keystrokes, pointsEarned) {
  getDb()
    .prepare(
      "INSERT OR REPLACE INTO keystroke_sessions (hour_date, keystrokes, points_earned) VALUES (?, ?, ?)"
    )
    .run(hourDate, keystrokes, pointsEarned);
}

// Returns the total keystroke points earned today by summing all sessions
// whose hour_date starts with dateStr (format: "YYYY-MM-DD").
function getKeystrokePointsToday(dateStr) {
  const row = getDb()
    .prepare("SELECT COALESCE(SUM(points_earned), 0) AS total FROM keystroke_sessions WHERE hour_date LIKE ?")
    .get(dateStr + '%');
  return row.total;
}

// Resets all progress: clears feeds, points, keystroke sessions, unlocked pets/hats
// (except the default cat), and resets active pet/hat to defaults.
function resetProgress() {
  const database = getDb();
  const reset = database.transaction(() => {
    database.prepare("DELETE FROM feeds").run();
    database.prepare("DELETE FROM points").run();
    database.prepare("DELETE FROM keystroke_sessions").run();
    database.prepare("DELETE FROM unlocked_pets WHERE pet_id != 'cat'").run();
    database.prepare("DELETE FROM unlocked_hats").run();
    database.prepare("DELETE FROM active_pet").run();
    database.prepare("INSERT INTO active_pet (pet_id) VALUES ('cat')").run();
    database.prepare("DELETE FROM active_hat").run();
    database.prepare("INSERT INTO active_hat (hat_id) VALUES ('none')").run();
  });
  reset();
}

// Closes the database connection and clears the module-level handle.
// Called in app before-quit to flush any pending WAL writes.
function closeDb() {
  if (db) {
    db.close();
    db = null;
  }
}

module.exports = {
  getDb,
  recordFeed,
  getFeedDates,
  getPoints,
  addPoints,
  getUnlockedPets,
  getUnlockedHats,
  unlockPet,
  unlockHat,
  getActivePet,
  getActiveHat,
  setActivePet,
  setActiveHat,
  recordKeystrokeSession,
  getKeystrokePointsToday,
  resetProgress,
  closeDb,
};
