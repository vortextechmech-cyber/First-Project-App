const MODES = new Set([
  "mixed",
  "addition",
  "subtraction",
  "multiplication",
  "division"
]);
const DIFFICULTIES = new Set(["easy", "medium", "hard"]);

export function validateRoundSubmission(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new RangeError("Round summary must be an object.");
  }

  const {
    mode,
    difficulty,
    duration_seconds: duration,
    score,
    correct_count: correct,
    attempted_count: attempted,
    average_response_ms: averageResponse
  } = input;

  if (
    !MODES.has(mode) ||
    !DIFFICULTIES.has(difficulty) ||
    ![30, 60, 90].includes(duration) ||
    !Number.isInteger(score) || score < 0 ||
    !Number.isInteger(correct) || correct < 0 ||
    !Number.isInteger(attempted) || attempted < correct ||
    attempted > Math.min(600, duration * 2) ||
    score !== correct * 100 ||
    !Number.isInteger(averageResponse) ||
    averageResponse < 0 || averageResponse > 90000
  ) {
    throw new RangeError("Round summary failed validation.");
  }

  return {
    mode,
    difficulty,
    duration_seconds: duration,
    score,
    correct_count: correct,
    attempted_count: attempted,
    average_response_ms: averageResponse
  };
}
