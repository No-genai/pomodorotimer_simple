// ---------- 状態（アプリが今どうなっているかを1箇所にまとめて持つ） ----------
const state = {
  workMinutes: 25,
  breakMinutes: 5,
  mode: "work",          // "work" | "break"
  remainingSeconds: 25 * 60,
  isRunning: false,
  intervalId: null,
  completedSessions: 0,
};

// ---------- DOM要素の取得 ----------
const modeLabel = document.getElementById("mode-label");
const timerDisplay = document.getElementById("timer-display");
const progressBar = document.getElementById("progress-bar");
const startBtn = document.getElementById("start-btn");
const pauseBtn = document.getElementById("pause-btn");
const resetBtn = document.getElementById("reset-btn");
const workInput = document.getElementById("work-input");
const breakInput = document.getElementById("break-input");
const sessionCount = document.getElementById("session-count");

// ---------- 表示を state に合わせて描き直す ----------
function render() {
  const minutes = Math.floor(state.remainingSeconds / 60);
  const seconds = state.remainingSeconds % 60;
  timerDisplay.textContent =
    String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0");

  modeLabel.textContent = state.mode === "work" ? "作業中" : "休憩中";

  const totalSeconds =
    (state.mode === "work" ? state.workMinutes : state.breakMinutes) * 60;
  const percent = (state.remainingSeconds / totalSeconds) * 100;
  progressBar.style.width = percent + "%";

  sessionCount.textContent = state.completedSessions;

  startBtn.disabled = state.isRunning;
  pauseBtn.disabled = !state.isRunning;
}

// ---------- 1秒ごとに呼ばれる処理（データ更新 → 画面反映） ----------
function tick() {
  state.remainingSeconds -= 1;

  if (state.remainingSeconds <= 0) {
    if (state.mode === "work") {
      state.completedSessions += 1;
      state.mode = "break";
      state.remainingSeconds = state.breakMinutes * 60;
    } else {
      state.mode = "work";
      state.remainingSeconds = state.workMinutes * 60;
    }
  }

  render();
}

// ---------- ボタン操作 ----------
function startTimer() {
  if (state.isRunning) return;
  state.isRunning = true;
  state.intervalId = setInterval(tick, 1000);
  render();
}
//startBtnを押すと発火するイベント（startTimer関数）の中身を設定
// ステータスがisrunningの場合、1秒（1000ミリ秒）ごとにtick関数を実行する

function pauseTimer() {
  state.isRunning = false;
  clearInterval(state.intervalId);
  render();
}

function resetTimer() {
  state.isRunning = false;
  clearInterval(state.intervalId);
  state.mode = "work";
  state.remainingSeconds = state.workMinutes * 60;
  render();
}

// ---------- 入力欄の変更（分の設定） ----------
function handleWorkInput(event) {
  const value = Number(event.target.value) || 1;
  state.workMinutes = value;
  if (!state.isRunning && state.mode === "work") {
    state.remainingSeconds = value * 60;
  }
  render();
}

function handleBreakInput(event) {
  const value = Number(event.target.value) || 1;
  state.breakMinutes = value;
  if (!state.isRunning && state.mode === "break") {
    state.remainingSeconds = value * 60;
  }
  render();
}

// ---------- イベント登録 ----------
startBtn.addEventListener("click", startTimer);
// startBtnにクリックをするとイベント（startTimer）が起こる（発火？）
pauseBtn.addEventListener("click", pauseTimer);
resetBtn.addEventListener("click", resetTimer);
workInput.addEventListener("input", handleWorkInput);
breakInput.addEventListener("input", handleBreakInput);

// ---------- 初期表示 ----------
render();
