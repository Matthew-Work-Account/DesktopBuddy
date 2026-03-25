// Weekday-contiguous feeding streak calculator. Weekends are neutral: they
// neither break a streak nor count toward one. A streak is the number of
// consecutive weekday calendar days on which the pet was fed, looking back
// from the most recent relevant weekday.

function isWeekday(date) {
  const day = date.getDay();
  return day >= 1 && day <= 5;
}

function toDateString(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function prevDay(date) {
  const d = new Date(date);
  d.setDate(d.getDate() - 1);
  return d;
}

function lastWeekday(date) {
  let d = new Date(date);
  while (!isWeekday(d)) {
    d = prevDay(d);
  }
  return d;
}

function calculateStreak(feedDates) {
  const fedSet = new Set(feedDates);
  let streak = 0;
  const today = new Date();
  const todayStr = toDateString(today);

  let current;
  if (isWeekday(today) && !fedSet.has(todayStr)) {
    // Today is a weekday but not yet fed: look back from yesterday's weekday
    current = lastWeekday(prevDay(today));
  } else {
    // Either today is fed, or it's a weekend: start from the most recent weekday
    current = lastWeekday(today);
  }

  while (true) {
    const dateStr = toDateString(current);
    if (!fedSet.has(dateStr)) {
      break;
    }
    streak += 1;
    current = lastWeekday(prevDay(current));
  }

  return streak;
}

function getStreakInfo(feedDates) {
  const today = new Date();
  const todayStr = toDateString(today);
  const fedSet = new Set(feedDates);

  return {
    currentStreak: calculateStreak(feedDates),
    canFeedToday: isWeekday(today),
    fedToday: fedSet.has(todayStr),
  };
}

module.exports = { isWeekday, toDateString, calculateStreak, getStreakInfo };
