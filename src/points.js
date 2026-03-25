// points.js - Point calculation and spending logic for the points economy.
//
// Keystroke formula (DL-005): floor(5 * log2(1 + keystrokes/50))
//   50 keys/hr -> ~5 pts | 500 keys/hr -> ~17 pts | 5000 keys/hr -> ~33 pts
// Feed formula (DL-007): base(10) * min(streak, 20)
// Daily keystroke cap: 200 pts prevents macro abuse while being generous
// for normal typing (~6-8 hrs active work).
const { getPoints: dbGetPoints, addPoints: dbAddPoints } = require("./database");

// Returns points awarded for a single feeding event.
// Multiplier caps at 20 to prevent runaway inflation from long streaks. (ref: DL-007)
function calculateFeedPoints(streakCount) {
  const base = 10;
  const multiplier = Math.min(streakCount, 20);
  return base * multiplier;
}

// Returns points to award for keystrokes accumulated this hour.
// Returns 0 when the 200-pt daily soft cap is reached.
// Logarithmic curve: generous at low counts, plateaus at high counts
// to resist macro farming. (ref: DL-005)
function calculateKeystrokePoints(keystrokesThisHour, keystrokesToday) {
  if (keystrokesToday >= 200) {
    return 0;
  }
  return Math.floor(5 * Math.log2(1 + keystrokesThisHour / 50));
}

function getTotalPoints() {
  return dbGetPoints();
}

// Deducts amount from balance if sufficient funds exist.
// Returns { success, balance } on success or { success: false, error, balance } on failure.
function spendPoints(amount) {
  const balance = dbGetPoints();
  if (balance < amount) {
    return { success: false, error: "insufficient_points", balance };
  }
  dbAddPoints(-amount, "spend");
  return { success: true, balance: balance - amount };
}

module.exports = {
  calculateFeedPoints,
  calculateKeystrokePoints,
  spendPoints,
  getTotalPoints,
};
