import { calculateSummary, createQuestion } from "./game.js";
import {
  getDisplayName,
  getSession,
  fetchRounds,
  fetchLeaderboard,
  saveRound,
  signInWithEmail,
  signOut,
  signUpWithEmail,
  subscribeToAuth
} from "./auth.js?v=stage5b";
import {
  buildWeeklyProgress,
  calculateStreak,
  summarizeProgress
} from "./progress.js";

const elements = {
  start: document.querySelector("#start-button"),
  playAgain: document.querySelector("#play-again-button"),
  changeDrill: document.querySelector("#change-drill-button"),
  end: document.querySelector("#end-button"),
  answerForm: document.querySelector("#answer-form"),
  answerInput: document.querySelector("#answer-input"),
  question: document.querySelector("#question"),
  questionNumber: document.querySelector("#question-number"),
  timer: document.querySelector("#timer-value"),
  roundLabel: document.querySelector("#round-label"),
  feedback: document.querySelector("#feedback"),
  readyState: document.querySelector("#ready-state"),
  activeState: document.querySelector("#active-state"),
  summaryState: document.querySelector("#summary-state"),
  summaryScore: document.querySelector("#summary-score"),
  summaryAccuracy: document.querySelector("#summary-accuracy"),
  summarySpeed: document.querySelector("#summary-speed"),
  summaryCaption: document.querySelector("#summary-caption"),
  summarySaveStatus: document.querySelector("#summary-save-status"),
  summarySignIn: document.querySelector("#summary-sign-in"),
  progressPanel: document.querySelector("#progress-panel"),
  progressStatus: document.querySelector("#progress-status"),
  streakValue: document.querySelector("#streak-value"),
  progressRounds: document.querySelector("#progress-rounds"),
  progressScore: document.querySelector("#progress-score"),
  progressAccuracy: document.querySelector("#progress-accuracy"),
  weeklyBars: document.querySelector("#weekly-bars"),
  refreshProgress: document.querySelector("#refresh-progress"),
  leaderboardMode: document.querySelector("#leaderboard-mode"),
  leaderboardDifficulty: document.querySelector("#leaderboard-difficulty"),
  leaderboardStatus: document.querySelector("#leaderboard-status"),
  leaderboardRows: document.querySelector("#leaderboard-rows"),
  refreshLeaderboard: document.querySelector("#refresh-leaderboard")
};

const authElements = {
  profileButton: document.querySelector("#profile-button"),
  profileAvatar: document.querySelector("#profile-avatar"),
  profileName: document.querySelector("#profile-name"),
  dialog: document.querySelector("#auth-dialog"),
  close: document.querySelector("#auth-close"),
  signInTab: document.querySelector("#sign-in-tab"),
  signUpTab: document.querySelector("#sign-up-tab"),
  title: document.querySelector("#auth-title"),
  subtitle: document.querySelector("#auth-subtitle"),
  form: document.querySelector("#auth-form"),
  displayNameField: document.querySelector("#display-name-field"),
  displayNameInput: document.querySelector("#display-name-input"),
  email: document.querySelector("#auth-email"),
  password: document.querySelector("#auth-password"),
  feedback: document.querySelector("#auth-feedback"),
  submit: document.querySelector("#auth-submit")
};

let settings = { mode: "mixed", difficulty: "easy", duration: 60 };
let round = null;
let timerId = null;
let questionId = null;
let authMode = "sign-in";
let currentSession = null;

function renderSession(session) {
  currentSession = session;
  elements.progressPanel.hidden = !session?.user;
  if (session?.user) {
    const displayName = getDisplayName(session);
    authElements.profileName.textContent = displayName;
    authElements.profileAvatar.textContent = displayName.charAt(0).toUpperCase();
    authElements.profileButton.setAttribute("aria-label", `${displayName} account menu`);
  } else {
    authElements.profileName.textContent = "Guest";
    authElements.profileAvatar.textContent = "G";
    authElements.profileButton.setAttribute("aria-label", "Open sign in");
  }
  if (session?.user) {
    loadProgress().catch((error) => {
      elements.progressStatus.textContent = error.message || "Could not load progress.";
    });
  }
}

async function loadProgress() {
  if (!currentSession?.user) {
    return;
  }
  elements.progressStatus.textContent = "Loading your progress…";
  const { data: rounds, error } = await fetchRounds();
  if (error) {
    throw error;
  }

  const summary = summarizeProgress(rounds);
  const weekly = buildWeeklyProgress(rounds);
  const streak = calculateStreak(rounds);
  elements.streakValue.textContent = String(streak);
  elements.progressRounds.textContent = String(summary.roundsPlayed);
  elements.progressScore.textContent = String(summary.totalScore);
  elements.progressAccuracy.textContent = `${summary.accuracy}%`;
  elements.progressStatus.textContent = rounds.length >= 500
    ? "Showing your most recent 500 rounds."
    : "";
  elements.weeklyBars.replaceChildren();

  const maxRounds = Math.max(1, ...weekly.map((day) => day.rounds));
  for (const day of weekly) {
    const column = document.createElement("div");
    column.className = "week-day";
    column.setAttribute("aria-label", `${day.label}: ${day.rounds} rounds, ${day.score} points`);

    const count = document.createElement("span");
    count.className = "week-day-count";
    count.textContent = String(day.rounds);

    const track = document.createElement("div");
    track.className = "week-bar-track";
    const bar = document.createElement("div");
    bar.className = day.rounds ? "week-bar active" : "week-bar";
    bar.style.height = `${day.rounds ? Math.max(8, (day.rounds / maxRounds) * 100) : 3}%`;
    track.append(bar);

    const label = document.createElement("span");
    label.className = "week-day-label";
    label.textContent = day.label;
    column.append(count, track, label);
    elements.weeklyBars.append(column);
  }
}

async function loadLeaderboard() {
  elements.leaderboardStatus.textContent = "Loading leaderboard…";
  elements.leaderboardRows.replaceChildren();

  const { data: rows, error } = await fetchLeaderboard(
    elements.leaderboardMode.value,
    elements.leaderboardDifficulty.value
  );
  if (error) {
    throw error;
  }

  if (!rows.length) {
    elements.leaderboardStatus.textContent = "No scores yet for this drill. Be the first!";
    return;
  }

  elements.leaderboardStatus.textContent = `Top ${rows.length} players for this drill.`;
  for (const entry of rows) {
    const row = document.createElement("tr");
    const rank = document.createElement("th");
    rank.scope = "row";
    rank.textContent = String(entry.rank);

    const name = document.createElement("td");
    name.textContent = entry.display_name;

    const score = document.createElement("td");
    score.textContent = String(entry.score);

    const responseTime = document.createElement("td");
    responseTime.textContent = `${(entry.average_response_ms / 1000).toFixed(1)}s`;

    row.append(rank, name, score, responseTime);
    elements.leaderboardRows.append(row);
  }
}

function setAuthMode(mode) {
  authMode = mode;
  const signingUp = mode === "sign-up";
  authElements.signInTab.classList.toggle("selected", !signingUp);
  authElements.signUpTab.classList.toggle("selected", signingUp);
  authElements.signInTab.setAttribute("aria-selected", String(!signingUp));
  authElements.signUpTab.setAttribute("aria-selected", String(signingUp));
  authElements.displayNameField.hidden = !signingUp;
  authElements.title.textContent = signingUp ? "Create your account" : "Welcome back";
  authElements.subtitle.textContent = signingUp
    ? "Choose a display name for the leaderboard later."
    : "Sign in to keep your QuickQuotient progress.";
  authElements.submit.textContent = signingUp ? "Create account" : "Sign in";
  authElements.password.autocomplete = signingUp ? "new-password" : "current-password";
  authElements.feedback.textContent = "";
  authElements.feedback.className = "auth-feedback";
}

function setSelected(buttons, selectedButton) {
  buttons.forEach((button) => {
    const selected = button === selectedButton;
    button.classList.toggle("selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
}

document.querySelectorAll(".mode-option").forEach((button) => {
  button.addEventListener("click", () => {
    settings.mode = button.dataset.mode;
    setSelected(document.querySelectorAll(".mode-option"), button);
  });
});

document.querySelectorAll(".difficulty-option").forEach((button) => {
  button.addEventListener("click", () => {
    settings.difficulty = button.dataset.difficulty;
    setSelected(document.querySelectorAll(".difficulty-option"), button);
  });
});

document.querySelectorAll(".duration-option").forEach((button) => {
  button.addEventListener("click", () => {
    settings.duration = Number(button.dataset.duration);
    setSelected(document.querySelectorAll(".duration-option"), button);
    elements.timer.textContent = formatTime(settings.duration);
  });
});

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
}

function showState(state) {
  elements.readyState.hidden = state !== "ready";
  elements.activeState.hidden = state !== "active";
  elements.summaryState.hidden = state !== "summary";
}

function nextQuestion() {
  round.question = createQuestion(settings.mode, settings.difficulty);
  round.questionStartedAt = performance.now();
  elements.question.textContent = `${round.question.left} ${round.question.operator} ${round.question.right}`;
  elements.questionNumber.textContent = String(round.attempts + 1);
  elements.answerInput.value = "";
  elements.answerInput.disabled = false;
  elements.feedback.textContent = "Type an answer and press Enter";
  elements.feedback.className = "feedback";
  elements.answerInput.focus();
}

function startRound() {
  window.clearInterval(timerId);
  window.clearTimeout(questionId);
  round = {
    secondsRemaining: settings.duration,
    mode: settings.mode,
    difficulty: settings.difficulty,
    duration: settings.duration,
    correct: 0,
    attempts: 0,
    responseTimes: [],
    question: null,
    questionStartedAt: 0
  };
  elements.timer.textContent = formatTime(settings.duration);
  elements.roundLabel.textContent = `${settings.mode.toUpperCase()} · ${settings.difficulty.toUpperCase()}`;
  showState("active");
  nextQuestion();

  timerId = window.setInterval(() => {
    round.secondsRemaining -= 1;
    elements.timer.textContent = formatTime(round.secondsRemaining);
    if (round.secondsRemaining <= 0) {
      finishRound();
    }
  }, 1000);
}

function submitAnswer(event) {
  event.preventDefault();
  if (!round || elements.answerInput.disabled) {
    return;
  }

  const rawAnswer = elements.answerInput.value.trim();
  if (!/^-?\d+$/.test(rawAnswer)) {
    elements.feedback.textContent = "Enter a whole number to continue";
    elements.feedback.className = "feedback incorrect";
    return;
  }

  const answer = Number(rawAnswer);
  const isCorrect = answer === round.question.answer;
  round.attempts += 1;
  round.responseTimes.push(performance.now() - round.questionStartedAt);
  if (isCorrect) {
    round.correct += 1;
    elements.feedback.textContent = "That's right! Nice one.";
    elements.feedback.className = "feedback correct";
  } else {
    elements.feedback.textContent = `Not quite — the answer is ${round.question.answer}.`;
    elements.feedback.className = "feedback incorrect";
  }
  elements.answerInput.disabled = true;
  questionId = window.setTimeout(nextQuestion, 650);
}

function finishRound() {
  if (!round) {
    return;
  }
  window.clearInterval(timerId);
  window.clearTimeout(questionId);
  elements.answerInput.disabled = true;
  const summary = calculateSummary(round.correct, round.attempts, round.responseTimes);
  elements.summaryScore.textContent = String(summary.score);
  elements.summaryAccuracy.textContent = `${summary.accuracy}%`;
  elements.summarySpeed.textContent = `${(summary.averageResponseTimeMs / 1000).toFixed(1)}s`;
  elements.summaryCaption.textContent = round.attempts === 0
    ? "A fresh start is always here when you are."
    : `You got ${round.correct} of ${round.attempts} questions right.`;
  showState("summary");
  elements.roundLabel.textContent = "YOUR ROUND";
  elements.timer.textContent = formatTime(0);

  elements.summarySignIn.hidden = Boolean(currentSession?.user);
  if (!currentSession?.user) {
    elements.summarySaveStatus.textContent = "Guest rounds are not saved.";
    elements.summarySaveStatus.className = "summary-save-status";
    return;
  }
  if (round.attempts === 0) {
    elements.summarySaveStatus.textContent = "Answer at least one question to save a score.";
    elements.summarySaveStatus.className = "summary-save-status";
    return;
  }

  elements.summarySaveStatus.textContent = "Saving your score…";
  elements.summarySaveStatus.className = "summary-save-status";
  saveRound({
    mode: round.mode,
    difficulty: round.difficulty,
    duration_seconds: round.duration,
    score: summary.score,
    correct_count: round.correct,
    attempted_count: round.attempts,
    average_response_ms: Math.round(summary.averageResponseTimeMs)
  }).then(({ error }) => {
    if (error) {
      throw error;
    }
    elements.summarySaveStatus.textContent = "Score saved to your progress.";
    elements.summarySaveStatus.className = "summary-save-status success";
    return loadProgress();
  }).catch((error) => {
    elements.summarySaveStatus.textContent =
      `Could not save score: ${error.message || "please try again."}`;
    elements.summarySaveStatus.className = "summary-save-status error";
  });
}

document.querySelectorAll(".number-pad button").forEach((button) => {
  button.addEventListener("click", () => {
    if (elements.answerInput.disabled) {
      return;
    }
    const key = button.dataset.key;
    if (key === "backspace") {
      elements.answerInput.value = elements.answerInput.value.slice(0, -1);
    } else if (key === "minus") {
      elements.answerInput.value = elements.answerInput.value.startsWith("-")
        ? elements.answerInput.value.slice(1)
        : `-${elements.answerInput.value}`;
    } else {
      elements.answerInput.value += key;
    }
    elements.answerInput.focus();
  });
});

elements.start.addEventListener("click", startRound);
elements.playAgain.addEventListener("click", startRound);
elements.changeDrill.addEventListener("click", () => {
  round = null;
  elements.timer.textContent = formatTime(settings.duration);
  elements.roundLabel.textContent = "READY WHEN YOU ARE";
  showState("ready");
});
elements.end.addEventListener("click", finishRound);
elements.answerForm.addEventListener("submit", submitAnswer);

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && round && !elements.activeState.hidden) {
    finishRound();
  }
});

authElements.profileButton.addEventListener("click", async () => {
  if (authElements.profileName.textContent !== "Guest") {
    if (!window.confirm("Sign out of QuickQuotient?")) {
      return;
    }
    const { error } = await signOut();
    if (error) {
      window.alert(error.message);
      return;
    }
    await renderSession(null);
    return;
  }
  setAuthMode("sign-in");
  authElements.dialog.showModal();
});

authElements.close.addEventListener("click", () => authElements.dialog.close());
authElements.signInTab.addEventListener("click", () => setAuthMode("sign-in"));
authElements.signUpTab.addEventListener("click", () => setAuthMode("sign-up"));
elements.summarySignIn.addEventListener("click", () => {
  setAuthMode("sign-in");
  authElements.dialog.showModal();
});
elements.refreshProgress.addEventListener("click", () => {
  loadProgress().catch((error) => {
    elements.progressStatus.textContent = error.message || "Could not load progress.";
  });
});
elements.refreshLeaderboard.addEventListener("click", () => {
  loadLeaderboard().catch((error) => {
    elements.leaderboardStatus.textContent =
      `Could not load leaderboard: ${error.message || "please try again."}`;
  });
});
elements.leaderboardMode.addEventListener("change", () => {
  elements.refreshLeaderboard.click();
});
elements.leaderboardDifficulty.addEventListener("change", () => {
  elements.refreshLeaderboard.click();
});

authElements.form.addEventListener("submit", async (event) => {
  event.preventDefault();
  authElements.submit.disabled = true;
  authElements.feedback.className = "auth-feedback";

  try {
    const email = authElements.email.value;
    const password = authElements.password.value;
    if (authMode === "sign-up") {
      const { data, error } = await signUpWithEmail(
        email,
        password,
        authElements.displayNameInput.value
      );
      if (error) {
        throw error;
      }
      if (data.session) {
        renderSession(data.session);
        authElements.dialog.close();
      } else {
        authElements.feedback.textContent =
          "Account created. Check your email, then sign in.";
        authElements.feedback.className = "auth-feedback success";
      }
    } else {
      const { data, error } = await signInWithEmail(email, password);
      if (error) {
        throw error;
      }
      renderSession(data.session);
      authElements.dialog.close();
    }
  } catch (error) {
    authElements.feedback.textContent = error.message || "Authentication failed.";
  } finally {
    authElements.submit.disabled = false;
  }
});

getSession()
  .then(({ data, error }) => {
    if (error) {
      throw error;
    }
    renderSession(data.session);
  })
  .catch((error) => {
    console.error("Could not restore the sign-in session:", error);
    renderSession(null);
  });

subscribeToAuth((session) => renderSession(session))
  .catch((error) => console.error("Could not subscribe to sign-in changes:", error));

loadLeaderboard().catch((error) => {
  elements.leaderboardStatus.textContent =
    `Could not load leaderboard: ${error.message || "please try again."}`;
});
