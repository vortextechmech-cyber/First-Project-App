import test from "node:test";
import assert from "node:assert/strict";
import {
  buildWeeklyProgress,
  calculateStreak,
  summarizeProgress
} from "../js/progress.js";
import { validateRoundSubmission } from "../../supabase/functions/_shared/round-validation.js";

const today = new Date("2026-12-29T12:00:00.000Z");
const roundOn = (day, values = {}) => ({
  completed_at: `2026-12-${String(day).padStart(2, "0")}T10:00:00.000Z`,
  score: 100,
  correct_count: 1,
  attempted_count: 2,
  ...values
});

test("streak counts consecutive UTC practice days including today", () => {
  assert.equal(calculateStreak([roundOn(29), roundOn(28), roundOn(27)], today), 3);
});

test("streak remains active through yesterday but resets after a missed day", () => {
  assert.equal(calculateStreak([roundOn(28), roundOn(27)], today), 2);
  assert.equal(calculateStreak([roundOn(27), roundOn(25)], today), 0);
});

test("weekly chart aggregates rounds and scores by UTC day", () => {
  const week = buildWeeklyProgress([roundOn(29), roundOn(29, { score: 200 })], today);
  assert.equal(week.length, 7);
  assert.deepEqual(week[6], {
    date: "2026-12-29",
    label: "Tue",
    rounds: 2,
    score: 300
  });
});

test("progress summary aggregates score and accuracy", () => {
  assert.deepEqual(summarizeProgress([
    roundOn(29, { score: 200, correct_count: 2, attempted_count: 3 }),
    roundOn(28, { score: 100, correct_count: 1, attempted_count: 1 })
  ]), {
    roundsPlayed: 2,
    totalScore: 300,
    accuracy: 75
  });
});

test("server validation accepts a consistent bounded score summary", () => {
  assert.deepEqual(validateRoundSubmission({
    mode: "division",
    difficulty: "medium",
    duration_seconds: 60,
    score: 200,
    correct_count: 2,
    attempted_count: 3,
    average_response_ms: 1250
  }), {
    mode: "division",
    difficulty: "medium",
    duration_seconds: 60,
    score: 200,
    correct_count: 2,
    attempted_count: 3,
    average_response_ms: 1250
  });
});

test("server validation rejects inconsistent, excessive, or malformed score summaries", () => {
  const valid = {
    mode: "division",
    difficulty: "medium",
    duration_seconds: 60,
    score: 200,
    correct_count: 2,
    attempted_count: 3,
    average_response_ms: 1250
  };
  assert.throws(() => validateRoundSubmission({ ...valid, score: 999 }), RangeError);
  assert.throws(() => validateRoundSubmission({ ...valid, attempted_count: 121 }), RangeError);
  assert.throws(() => validateRoundSubmission({ ...valid, mode: "hacked" }), RangeError);
  assert.throws(() => validateRoundSubmission(null), RangeError);
});
