// keystroke.js - Global keystroke tracking for points economy.
//
// Uses uiohook-napi to capture OS-level keydown events even when the app
// is not focused. (ref: DL-004)
//
// Permissions required:
//   macOS: Accessibility API must be granted by the user on first launch.
//   Linux: X11 display server required; Wayland is not supported. (ref: R-002)
//
// If uiohook-napi fails to load (ABI mismatch, missing build tools), the module
// degrades gracefully: start() and stop() become no-ops and no points are
// awarded for keystrokes. (ref: R-001)
let uiohook;
try {
  uiohook = require("uiohook-napi");
} catch (err) {
  console.error("uiohook-napi unavailable, keystroke tracking disabled:", err.message);
}

let keystrokeCallback = null;
function setKeystrokeCallback(cb) { keystrokeCallback = cb; }

const { addPoints, recordKeystrokeSession, getKeystrokePointsToday } = require("./database");
const { calculateKeystrokePoints } = require("./points");

let keystrokesThisHour = 0;
let keystrokesToday = 0;
let trackedHour = new Date().getHours();
let trackedDay = new Date().toDateString();
let flushTimer = null;

// Returns the current hour (0-23) for hourly bucket tracking.
function getCurrentHour() {
  return new Date().getHours();
}

// Returns the current day string (e.g., "Mon Mar 24 2026") for daily reset.
function getCurrentDay() {
  return new Date().toDateString();
}

// Awards points for keystrokes accumulated since the last flush call.
// Resets hourly/daily counters when the clock has advanced.
// Daily cap of 200 pts is enforced in calculateKeystrokePoints. (ref: DL-005)
// Called by the 60-second interval and on each keydown when the hour changes.
function flush() {
  const nowHour = getCurrentHour();
  const nowDay = getCurrentDay();

  const pendingKeystrokes = keystrokesThisHour;

  if (nowDay !== trackedDay) {
    keystrokesToday = 0;
    trackedDay = nowDay;
    keystrokesThisHour = 0;
    trackedHour = nowHour;
  } else if (nowHour !== trackedHour) {
    keystrokesThisHour = 0;
    trackedHour = nowHour;
  }

  if (pendingKeystrokes === 0) {
    return;
  }

  const pts = calculateKeystrokePoints(pendingKeystrokes, keystrokesToday);
  if (pts > 0) {
    addPoints(pts, "keystrokes");
    keystrokesToday += pts;
    recordKeystrokeSession(new Date().toISOString().slice(0, 13), pendingKeystrokes, pts);
  }
  keystrokesThisHour = 0;
}

// Attaches the keydown listener and starts the 60-second flush interval.
// No-op if uiohook-napi did not load successfully. (ref: R-001)
// Hour boundary is checked on every keydown to ensure timely counter resets
// without requiring the interval to fire at the exact turn of the hour.
function start() {
  if (!uiohook) return;

  const todayDateStr = new Date().toISOString().slice(0, 10);
  keystrokesToday = getKeystrokePointsToday(todayDateStr);

  uiohook.uIOhook.on("keydown", () => {
    const nowHour = getCurrentHour();
    if (nowHour !== trackedHour) flush();
    keystrokesThisHour += 1;
    if (keystrokeCallback) keystrokeCallback();
  });

  uiohook.uIOhook.start();
  flushTimer = setInterval(flush, 60 * 1000);
}

// Clears the flush interval and stops the uiohook listener.
function stop() {
  flush();
  if (flushTimer) {
    clearInterval(flushTimer);
    flushTimer = null;
  }
  if (uiohook) {
    uiohook.uIOhook.stop();
  }
}

module.exports = { start, stop, setKeystrokeCallback };
