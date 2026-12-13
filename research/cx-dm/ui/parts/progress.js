(() => {
  "use strict";
  const room = document.querySelector("#progress");
  if (!room) return;

  const phases = {
    idle: "待機中", running: "処理中", waiting: "応答を待っています",
    paused: "一時停止中", verifying: "結果を照合中", success: "処理と結果照合が完了",
    failed: "処理に失敗", mismatch: "結果の照合に失敗", cancelled: "取り消しました"
  };
  const verificationLabels = {pending: "未実施", checking: "照合中", passed: "一致", failed: "不一致"};
  const count = 30;
  let timer = null;
  let generation = 0;
  let resumePhase = "running";
  let phaseBeforeWait = "running";
  let items = [];
  let expectedChecksum = null;
  let state = initialState("known");
  const controls = Object.fromEntries(
    Array.from(room.querySelectorAll("[data-pg-setting]"), node => [node.dataset.pgSetting, node])
  );
  const buttons = Object.fromEntries(
    Array.from(room.querySelectorAll("[data-pg-action]"), node => [node.dataset.pgAction, node])
  );
  const display = selector => room.querySelector(selector);
  const phaseLine = display("[data-progress-phase]");

  function initialState(mode) {
    return {phase: "idle", completed: 0, total: mode === "known" ? count : null, mode,
      verification: "pending", saved: false, attempt: generation, checksum: 0};
  }

  function schedule(ms, callback) {
    const token = generation;
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (token === generation) callback();
    }, ms);
  }

  function recordValue(index) {
    return ((index * 71) % 103) + 1;
  }

  function start(scenario = controls.scenario.value) {
    clearTimeout(timer);
    generation += 1;
    state = initialState(controls.mode.value);
    state.phase = "running";
    state.scenario = scenario;
    items = [];
    expectedChecksum = Array.from({length: count}, (_, i) => recordValue(i))
      .reduce((sum, value) => sum + value, 0);
    render();
    schedule(90, advance);
  }

  function advance() {
    if (state.phase === "waiting") state.phase = phaseBeforeWait;
    if (state.phase !== "running") return;
    const index = items.length;
    if (index === 8 && state.scenario === "fail") {
      state.phase = "failed";
      render();
      return;
    }
    items.push(recordValue(index));
    state.completed = items.length;
    state.checksum += items.at(-1);

    if (state.completed === count) {
      if (state.mode === "known") state.total = count;
      state.phase = "verifying";
      state.verification = "checking";
      render();
      schedule(650, verify);
      return;
    }
    if (state.completed === 10 && state.scenario === "wait") {
      phaseBeforeWait = state.phase;
      state.phase = "waiting";
      render();
      schedule(4300, advance);
      return;
    }
    render();
    schedule(85, advance);
  }

  function verify() {
    if (state.phase !== "verifying") return;
    const observed = state.scenario === "verification-fail" ? state.checksum + 1 : state.checksum;
    const matches = items.length === count && observed === expectedChecksum;
    state.phase = matches ? "success" : "mismatch";
    state.verification = matches ? "passed" : "failed";
    render();
  }

  function pause() {
    if (!["running", "waiting", "verifying"].includes(state.phase)) return;
    clearTimeout(timer);
    resumePhase = state.phase;
    state.phase = "paused";
    render();
  }

  function resume() {
    if (state.phase !== "paused") return;
    state.phase = resumePhase;
    render();
    if (resumePhase === "verifying") schedule(650, verify);
    else schedule(resumePhase === "waiting" ? 4300 : 85, advance);
  }

  function cancel() {
    if (!["running", "waiting", "verifying", "paused"].includes(state.phase)) return;
    clearTimeout(timer);
    generation += 1;
    state.phase = "cancelled";
    state.verification = "pending";
    render();
  }

  function render() {
    const {phase, total, completed, mode, verification} = state;
    const active = ["running", "waiting", "verifying"].includes(phase);
    const lock = active || phase === "paused";
    if (phaseLine.textContent !== phases[phase]) phaseLine.textContent = phases[phase];
    display("[data-progress-count]").textContent =
      total === null ? `処理済み ${completed}件（全件数不明）` : `処理済み ${completed} / ${total}件`;
    display("[data-progress-basis]").textContent = (mode === "unknown" && total === null)
      ? "全件数は未取得。パーセンテージは表示しません。"
      : "割合の基準は実際に処理した件数です。";
    const visual = controls.visual.value;
    const percent = display("[data-progress-percent]");
    percent.hidden = total === null || visual !== "bar";
    const bar = percent.querySelector("progress");
    if (total !== null) {
      bar.max = total;
      bar.value = completed;
      display("[data-pg-percent-text]").textContent = `${Math.floor(completed * 100 / total)}%`;
    } else {
      bar.removeAttribute("value");
      display("[data-pg-percent-text]").textContent = "";
    }
    display("[data-pg-unknown-bar]").hidden = total !== null || visual !== "bar" || !active;
    display("[data-pg-spinner]").hidden = visual !== "spinner" || !active;
    display("[data-pg-dots]").hidden = visual !== "dots" || !active;
    display("[data-pg-steps]").hidden = !["steps", "multi"].includes(visual);
    const activeStep = ["verifying", "mismatch"].includes(phase) ? "verify"
      : phase === "success" ? "result" : "run";
    for (const step of room.querySelectorAll("[data-pg-step]")) {
      if (phase !== "idle" && activeStep === step.dataset.pgStep) step.setAttribute("aria-current", "step");
      else step.removeAttribute("aria-current");
    }
    room.dataset.pgVisual = visual;
    display("[data-pg-verification]").textContent = verificationLabels[verification];
    display("[data-pg-saved]").textContent = "未実施";
    display("[data-pg-result]").textContent = verification === "passed"
      ? `${completed}件の検査値を照合（合計 ${state.checksum}）` : "確定結果なし";
    display("[data-pg-inspector]").textContent = JSON.stringify(state, null, 2);
    buttons.start.disabled = lock;
    buttons.pause.disabled = !active;
    buttons.resume.disabled = phase !== "paused";
    buttons.cancel.disabled = !lock;
    buttons.retry.disabled = !["failed", "mismatch", "cancelled"].includes(phase);
    controls.mode.disabled = lock;
    controls.scenario.disabled = lock;
  }

  buttons.start.addEventListener("click", () => start());
  buttons.pause.addEventListener("click", pause);
  buttons.resume.addEventListener("click", resume);
  buttons.cancel.addEventListener("click", cancel);
  buttons.retry.addEventListener("click", () => start());
  controls.visual.addEventListener("change", render);
  controls.mode.addEventListener("change", () => {
    state = initialState(controls.mode.value);
    render();
  });
  window.addEventListener("pagehide", cancel);
  window.loadingMuseumProgress = Object.freeze({snapshot: () => ({...state})});
  window.addEventListener("lm:navigate", event => {
    if (event.detail.id !== "workshop") cancel();
  });
  render();
})();

