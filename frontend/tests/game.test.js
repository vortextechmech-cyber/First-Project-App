import test from "node:test";
import assert from "node:assert/strict";
import { calculateSummary, createQuestion } from "../js/game.js";

test("division questions always have whole-number answers", () => {
  for (const difficulty of ["easy", "medium", "hard"]) {
    for (let index = 0; index < 100; index += 1) {
      const question = createQuestion("division", difficulty);
      assert.equal(question.left % question.right, 0);
      assert.equal(question.left / question.right, question.answer);
    }
  }
});

test("easy subtraction never produces a negative answer", () => {
  for (let index = 0; index < 200; index += 1) {
    const question = createQuestion("subtraction", "easy");
    assert.ok(question.answer >= 0);
    assert.ok(question.left >= question.right);
  }
});

test("mixed mode generates valid questions from all four operations", () => {
  const values = [0.01, 0.30, 0.60, 0.90];
  const modes = new Set(values.map((value) =>
    createQuestion("mixed", "easy", () => value).mode
  ));
  assert.deepEqual(modes, new Set(["addition", "subtraction", "multiplication", "division"]));
});

test("summary calculates score, accuracy, and mean response time", () => {
  assert.deepEqual(calculateSummary(3, 4, [1000, 2000, 3000, 4000]), {
    score: 300,
    accuracy: 75,
    averageResponseTimeMs: 2500
  });
});

test("summary handles a round with no submitted answers", () => {
  assert.deepEqual(calculateSummary(0, 0, []), {
    score: 0,
    accuracy: 0,
    averageResponseTimeMs: 0
  });
});

test("summary rejects impossible answer counts", () => {
  assert.throws(() => calculateSummary(2, 1, [500]), RangeError);
});
