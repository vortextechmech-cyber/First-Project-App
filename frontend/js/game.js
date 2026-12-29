const OPERATIONS = ["addition", "subtraction", "multiplication", "division"];

const LEVELS = {
  easy: {
    addition: [0, 20],
    subtraction: [0, 20],
    multiplication: [0, 10],
    division: { divisor: [1, 10], quotient: [1, 10] }
  },
  medium: {
    addition: [10, 99],
    subtraction: [10, 99],
    multiplication: [2, 20],
    division: { divisor: [2, 12], quotient: [2, 20] }
  },
  hard: {
    addition: [100, 999],
    subtraction: [100, 999],
    multiplication: [12, 99],
    division: { divisor: [2, 20], quotient: [12, 99] }
  }
};

const SYMBOLS = {
  addition: "+",
  subtraction: "−",
  multiplication: "×",
  division: "÷"
};

function randomInteger(minimum, maximum, random) {
  return Math.floor(random() * (maximum - minimum + 1)) + minimum;
}

export function createQuestion(mode, difficulty, random = Math.random) {
  const level = LEVELS[difficulty];
  if (!level) {
    throw new RangeError(`Unknown difficulty: ${difficulty}`);
  }
  if (mode !== "mixed" && !OPERATIONS.includes(mode)) {
    throw new RangeError(`Unknown mode: ${mode}`);
  }

  const operation = mode === "mixed"
    ? OPERATIONS[randomInteger(0, OPERATIONS.length - 1, random)]
    : mode;

  if (operation === "division") {
    const divisor = randomInteger(...level.division.divisor, random);
    const answer = randomInteger(...level.division.quotient, random);
    return {
      left: divisor * answer,
      operator: SYMBOLS[operation],
      right: divisor,
      answer,
      mode: operation
    };
  }

  const [minimum, maximum] = level[operation];
  let left = randomInteger(minimum, maximum, random);
  let right = randomInteger(minimum, maximum, random);

  if (operation === "subtraction" && difficulty === "easy" && right > left) {
    [left, right] = [right, left];
  }

  const answers = {
    addition: left + right,
    subtraction: left - right,
    multiplication: left * right
  };

  return {
    left,
    operator: SYMBOLS[operation],
    right,
    answer: answers[operation],
    mode: operation
  };
}

export function calculateSummary(correctCount, attemptedCount, responseTimesMs) {
  if (!Number.isInteger(correctCount) || !Number.isInteger(attemptedCount) ||
      correctCount < 0 || attemptedCount < correctCount) {
    throw new RangeError("Answer counts must be non-negative integers with correct <= attempted.");
  }
  if (!Array.isArray(responseTimesMs) ||
      responseTimesMs.some((time) => !Number.isFinite(time) || time < 0)) {
    throw new RangeError("Response times must be an array of non-negative numbers.");
  }

  const totalTime = responseTimesMs.reduce((sum, time) => sum + time, 0);
  return {
    score: correctCount * 100,
    accuracy: attemptedCount === 0 ? 0 : Math.round((correctCount / attemptedCount) * 100),
    averageResponseTimeMs: responseTimesMs.length === 0 ? 0 : totalTime / responseTimesMs.length
  };
}
