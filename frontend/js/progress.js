function utcDateKey(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new RangeError("Round dates must be valid dates.");
  }
  return date.toISOString().slice(0, 10);
}

export function calculateStreak(rounds, now = new Date()) {
  if (!Array.isArray(rounds)) {
    throw new TypeError("Rounds must be an array.");
  }

  const practicedDays = new Set(rounds.map((round) => utcDateKey(round.completed_at)));
  const today = new Date(utcDateKey(now));
  const todayKey = utcDateKey(today);
  if (!practicedDays.has(todayKey)) {
    today.setUTCDate(today.getUTCDate() - 1);
  }

  let streak = 0;
  while (practicedDays.has(utcDateKey(today))) {
    streak += 1;
    today.setUTCDate(today.getUTCDate() - 1);
  }
  return streak;
}

export function buildWeeklyProgress(rounds, now = new Date()) {
  if (!Array.isArray(rounds)) {
    throw new TypeError("Rounds must be an array.");
  }

  const today = new Date(utcDateKey(now));
  return Array.from({ length: 7 }, (_unused, index) => {
    const date = new Date(today);
    date.setUTCDate(date.getUTCDate() - (6 - index));
    const key = utcDateKey(date);
    const dailyRounds = rounds.filter((round) => utcDateKey(round.completed_at) === key);
    return {
      date: key,
      label: new Intl.DateTimeFormat("en", { weekday: "short", timeZone: "UTC" }).format(date),
      rounds: dailyRounds.length,
      score: dailyRounds.reduce((total, round) => total + round.score, 0)
    };
  });
}

export function summarizeProgress(rounds) {
  if (!Array.isArray(rounds)) {
    throw new TypeError("Rounds must be an array.");
  }
  const attempted = rounds.reduce((total, round) => total + round.attempted_count, 0);
  const correct = rounds.reduce((total, round) => total + round.correct_count, 0);
  return {
    roundsPlayed: rounds.length,
    totalScore: rounds.reduce((total, round) => total + round.score, 0),
    accuracy: attempted === 0 ? 0 : Math.round((correct / attempted) * 100)
  };
}
