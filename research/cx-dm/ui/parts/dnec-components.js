(() => {
  "use strict";
  const root = document.getElementById("d6-components");
  if (!root) return;

  const get = (id) => root.querySelector(`#d6-${id}`);
  const setOptions = (select, labels) => {
    select.replaceChildren(...labels.map((label, index) => new Option(label, String(index))));
  };
  function renderFacts(list, pairs) {
    list.replaceChildren(...pairs.map(([name, value]) => {
      const row = document.createElement("div");
      const term = document.createElement("dt");
      const description = document.createElement("dd");
      term.textContent = name;
      description.textContent = value;
      row.append(term, description);
      return row;
    }));
  }

  const selectionMode = get("selection-mode");
  const selectAll = get("select-all");
  const list = get("selection-list");
  const selected = new Map();
  const today = () => new Map([
    ["A", { generation: 1, present: true }],
    ["B", { generation: 1, present: true }],
    ["C", { generation: 2, present: true, reason: "閲覧のみに許可された対象" }],
    ["D", { generation: 1, present: false }],
  ]);
  let catalog = today();
  const oldSelection = new Map([["A", 0], ["C", 1]]);
  const rows = new Map();

  for (const id of catalog.keys()) {
    const label = document.createElement("label");
    label.className = "d6-choice";
    const input = document.createElement("input");
    const text = document.createElement("span");
    label.append(input, text);
    list.append(label);
    rows.set(id, { label, input, text });

    input.addEventListener("change", () => {
      if (selectionMode.value === "single") selected.clear();
      if (input.checked) selected.set(id, catalog.get(id).generation);
      else selected.delete(id);
      renderSelection();
    });
  }

  function usableIds() {
    return [...catalog].filter(([, item]) => item.present && !item.reason).map(([id]) => id);
  }

  function selectionDifferences() {
    return [...selected].flatMap(([id, generation]) => {
      const current = catalog.get(id);
      const notes = [];
      if (!current?.present) notes.push("現在は消失");
      if (current?.present && generation !== current.generation) notes.push(`現在は世代 ${current.generation}`);
      if (current?.present && current.reason) notes.push(current.reason);
      return notes.length ? [`試験票${id}（選択時は世代 ${generation}） → ${notes.join("、")}`] : [];
    });
  }

  function renderSelection() {
    const single = selectionMode.value === "single";
    const eligible = usableIds();
    const currentSelected = eligible.filter((id) => selected.has(id)).length;
    const differences = selectionDifferences();
    for (const [id, { label, input, text }] of rows) {
      const item = catalog.get(id);
      const inputType = single ? "radio" : "checkbox";
      if (input.type !== inputType) input.type = inputType;
      input.name = single ? "d6-selection-rows" : `d6-selection-${id}`;
      label.hidden = !item.present;
      input.disabled = Boolean(item.reason);
      input.checked = selected.has(id);
      text.textContent = `試験票${id} · 世代 ${item.generation}${item.reason ? `（選択不可：${item.reason}）` : ""}`;
    }
    selectAll.checked = eligible.length > 0 && currentSelected === eligible.length;
    selectAll.indeterminate = currentSelected > 0 && currentSelected < eligible.length;
    selectAll.disabled = single || eligible.length === 0;
    get("all-reason").hidden = !single;
    get("selection-clear").disabled = selected.size === 0;
    get("selection-confirm").disabled = selected.size === 0 || differences.length > 0;
    get("selection-add").disabled = catalog.get("D").present;
    get("selection-version").disabled = !catalog.get("A").present;
    get("selection-remove").disabled = !catalog.get("A").present;
    get("selection-status").textContent = differences.length
      ? `${selected.size} 件を選択。確定 HOLD。差のある対象を確認して選び直してください。`
      : `${selected.size} 件を選択。${selected.size ? "確定時に世代を再照合します。" : "対象を選ぶと確定できます。"}`;
    get("selection-diff").replaceChildren(...differences.map((difference) => {
      const row = document.createElement("li");
      row.textContent = difference;
      return row;
    }));
  }

  selectionMode.addEventListener("change", () => {
    if (selectionMode.value === "single" && selected.size > 1) {
      const first = selected.entries().next().value;
      selected.clear();
      selected.set(...first);
    }
    renderSelection();
  });
  selectAll.addEventListener("change", () => {
    selected.clear();
    if (selectAll.checked) {
      for (const id of usableIds()) selected.set(id, catalog.get(id).generation);
    }
    renderSelection();
  });
  const selectionActions = {
    clear: () => selected.clear(),
    restore: () => {
      selected.clear();
      selectionMode.value = "multiple";
      for (const [id, generation] of oldSelection) selected.set(id, generation);
    },
    confirm: () => {
      if (selected.size && !selectionDifferences().length) {
        const receipt = [...selected].map(([id, generation]) => `試験票${id}・世代 ${generation}`);
        get("selection-receipt").textContent = `確定記録 ${receipt.join("、")}`;
      }
    },
    add: () => { catalog.get("D").present = true; },
    version: () => { catalog.get("A").generation += 1; },
    remove: () => { catalog.get("A").present = false; },
    block: () => {
      const item = catalog.get("B");
      item.reason = item.reason ? undefined : "確定権限が取り消された対象";
    },
    reset: () => {
      selected.clear();
      catalog = today();
      selectionMode.value = "multiple";
      get("selection-receipt").textContent = "確定記録なし";
    },
  };
  for (const [action, update] of Object.entries(selectionActions)) {
    get(`selection-${action}`).addEventListener("click", () => {
      update();
      renderSelection();
    });
  }
  renderSelection();

  const complete = {
    rate: 100, actor: "合成ワーカー A／試行 1", outcome: "正常完了", artifact: "成果物を生成済み",
    identity: "PASS（生成時の版と現在の版が一致）", storage: "保存照合 PASS", review: "独立審査 PASS",
    available: "利用可能", accepted: "正式受入 PASS", clock: "21:00:00 JST（教材内の現在観測）",
    communication: "接続中", lifecycle: "完了", step: 2,
  };
  const running = {
    ...complete, rate: 65, outcome: "実行中", artifact: "一部のみ生成", identity: "未照合", storage: "未保存",
    review: "NOT_TESTED", available: "保留", accepted: "HOLD", lifecycle: "実行中", step: 0,
  };
  const progressCases = [
    ["100%・正常完了", complete],
    ["100%・成果物照合FAIL", { ...complete, identity: "FAIL（版の照合に失敗）", storage: "HOLD", review: "HOLD", available: "利用停止", accepted: "HOLD", step: 1 }],
    ["100%・保存HOLD", { ...complete, storage: "HOLD（保存先で未読戻し）", available: "確認用のみ", accepted: "HOLD", step: 2 }],
    ["100%・正式受入HOLD", { ...complete, accepted: "HOLD（承認待ち）" }],
    ["65%・正常実行中", running],
    ["65%・通信途絶", { ...running, outcome: "現在の結果 UNKNOWN", clock: "20:59:20 JST（40秒前の最終観測）", communication: "通信途絶", lifecycle: "現在の運転状態 UNKNOWN" }],
    ["65%・停止確認済み", { ...running, outcome: "完了前に停止", lifecycle: "停止通知を確認済み" }],
    ["総量不明", { ...running, rate: null, artifact: "25件を処理済み、総数 UNKNOWN" }],
    ["古い観測結果", { ...complete, outcome: "前回は正常完了", identity: "前回 PASS・最新 UNKNOWN", clock: "20:30:00 JST（30分前の観測）", available: "最新性未確認", accepted: "前の版のみ PASS", communication: "接続中・更新待ち" }],
    ["再試行・部分成功", { ...running, rate: 100, actor: "合成ワーカー B／試行 2", outcome: "部分成功（10件中8件）", artifact: "8件を生成", identity: "生成済みの8件を照合", storage: "8件の暫定退避", available: "照合済み8件のみ", lifecycle: "再試行終了", step: 2 }],
    ["完了後に成果物が変更", { ...complete, artifact: "完了時の世代 1 → 現在は世代 2", identity: "FAIL（確定後に世代が変化）", storage: "世代1のみ保存済み", review: "世代1のみ PASS", available: "現行版の利用を保留", accepted: "世代2は HOLD", step: 1 }],
  ];
  const progressAxes = [
    ["処理進捗率", "rate"], ["処理主体", "actor"], ["処理結果", "outcome"], ["成果物の生成", "artifact"],
    ["同一性・照合", "identity"], ["保存", "storage"], ["独立審査", "review"], ["利用可能性", "available"],
    ["正式受入", "accepted"], ["最終観測・鮮度", "clock"], ["通信", "communication"], ["停止・中断・再開", "lifecycle"],
  ];
  const progressCase = get("progress-case");
  const progressView = get("progress-view");
  setOptions(progressCase, progressCases.map(([label]) => label));

  function renderProgress() {
    const [, state] = progressCases[Number(progressCase.value)];
    const view = progressView.value;
    const rate = state.rate === null ? "総量不明" : `${state.rate}%`;
    const progress = get("progress-rate");
    if (state.rate === null) progress.removeAttribute("value");
    else progress.value = state.rate;
    get("progress-status").textContent = view === "bar"
      ? `処理率 ${rate}`
      : `処理率 ${rate} · ${state.outcome} · ${state.available} · ${state.communication}`;
    get("progress-bar").hidden = !["overview", "bar"].includes(view);
    get("progress-steps").hidden = view !== "steps";
    get("progress-list").hidden = view !== "list";
    get("progress-detail").hidden = view !== "overview";
    for (const [index, item] of [...get("progress-steps").children].entries()) {
      if (index === state.step) item.setAttribute("aria-current", "step");
      else item.removeAttribute("aria-current");
    }
    const values = progressAxes.map(([label, key]) => [label, key === "rate" ? rate : state[key]]);
    renderFacts(get("progress-axes"), values);
    renderFacts(get("progress-list"), values);
    get("progress-limits").textContent = {
      overview: "概要には判断に必要な情報を表示します。全項目は詳細から確認できます。",
      bar: "バーで読み取れるのは処理率です。表示方式を切り替えると他の項目も読めます。",
      steps: "処理がどの段階にあるかを示します。照合・保全・受入の結果は状態一覧で読めます。",
      list: "処理率・結果・状態・来歴を並べて比較します。",
    }[view];
  }
  progressCase.addEventListener("change", renderProgress);
  progressView.addEventListener("change", renderProgress);
  renderProgress();

  const storageLayers = ["完全性", "整合性", "原子性", "永続性", "最新性", "復旧可能性"];
  const unknown = "UNKNOWN";
  const untested = "NOT_TESTED";
  const storageCases = [
    ["編集中", "下書き世代2を編集中。永続先の観測は行っていません。"],
    ["保存要求済み", "世代2の保存を要求。受付番号が発行されました。"],
    ["書込み中", "世代2へ書込み中。コミットはまだ観測されていません。"],
    ["書込み完了", "ストレージがコミットを返しました。別読取りでの確認を待っています。", [unknown, unknown, "コミット応答あり"]],
    ["読戻し照合済み", "独立した読取り操作で世代2の内容・索引を照合しました。", ["PASS", "PASS", "コミット応答あり"]],
    ["永続性確認", "隔離した再起動モデルで世代2の読戻しを確認しました。", ["PASS", "PASS", "コミット応答あり", "再起動の合成対照 PASS"]],
    ["最新性確認", "当初の確認版、確定直前の現行版、読戻した世代が一致しました。", ["PASS", "PASS", "コミット応答あり", "再起動の合成対照 PASS", "世代2 PASS"]],
    ["復旧可能性確認", "復元コピーを別領域で照合しました。", ["PASS", "PASS", "故障対照 PASS", "再起動の合成対照 PASS", "世代2 PASS", "隔離復元の合成対照 PASS"]],
    ["暫定退避", "原物コピーを期限つきで退避しました。長期保全は審査待ちです。", ["退避コピー PASS", "PASS", untested, "長期保持 HOLD", "元の現行世代 UNKNOWN", "復元未試験"]],
    ["正式長期保全", "認定先から別担当が直接再取得し、全バイト・保持条件・復元経路を確認した想定例です。", ["PASS", "PASS", untested, "認定された保持条件 PASS", "受領票の対象版 PASS", "独立復元 PASS"]],
    ["保存競合", "別タブで世代3を確定。古い世代2の保存は保留し、双方の候補を保持します。", ["候補を別保管", "確定 HOLD", "古い上書きを拒否", unknown, "FAIL（比較時と確定時が不一致）", "双方の候補が存在"]],
    ["巻き戻り疑い", "世代3の保存表示に対し、再読込みは世代2を返しました。", ["世代2の完全性のみ PASS", "世代の照合 FAIL", untested, "世代3の永続性 UNKNOWN", "FAIL（旧世代2）", "復元元の確認待ち"]],
    ["保存状態不明", "応答・再取得の観測が得られず、世代と保存状態はUNKNOWNです。", [unknown, unknown, unknown, unknown, unknown, unknown]],
  ];
  const storageCase = get("storage-case");
  const storageNext = get("storage-next");
  setOptions(storageCase, storageCases.map(([label]) => label));

  function renderStorage() {
    const [label, detail, outcomes = []] = storageCases[Number(storageCase.value)];
    get("storage-status").textContent = `${label} · ${detail}`;
    renderFacts(get("storage-layers"), storageLayers.map((layer, index) => [layer, outcomes[index] ?? untested]));
    storageNext.textContent = Number(storageCase.value) < 7 ? "正常な保存を一段進める" : "正常な保存を最初から試す";
  }
  storageCase.addEventListener("change", renderStorage);
  storageNext.addEventListener("click", () => {
    const index = Number(storageCase.value);
    storageCase.value = String(index < 7 ? index + 1 : 0);
    renderStorage();
  });
  renderStorage();
})();
