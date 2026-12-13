(() => {
  "use strict";

  const root = document.getElementById("selection");
  if (!root || root.hasAttribute("data-selection-ready")) return;

  const items = [
    { id: "ex-mac", label: "Macintoshのウィンドウ", group: "exhibit" },
    { id: "ts-cancel", label: "操作取消の試験", group: "test" },
    { id: "ev-ci", label: "正式CIの記録", group: "evidence" },
    { id: "ex-apple", label: "Apple端末の操作", group: "exhibit" },
    { id: "ev-local", label: "ローカル試験の記録", group: "evidence" },
    { id: "ts-touch", label: "タッチ操作の試験", group: "test" },
    { id: "ex-alto", label: "Altoの矩形転送", group: "exhibit" }
  ];
  const byId = new Map(items.map(item => [item.id, item]));
  const controls = Object.fromEntries(
    [...root.querySelectorAll("[data-selection-control]")].map(el => [el.dataset.selectionControl, el])
  );
  const buttons = Object.fromEntries(
    [...root.querySelectorAll("[data-selection-action]")].map(el => [el.dataset.selectionAction, el])
  );
  const list = root.querySelector("[data-selection-list]");
  const count = root.querySelector("[data-selection-count]");
  const applied = root.querySelector("[data-selection-applied]");
  const empty = root.querySelector("[data-selection-empty]");
  const rangeControls = root.querySelector("[data-selection-range]");
  const rows = new Map();

  let selected = new Set();
  let visible = items.map(item => item.id);
  let lastApplied = [];
  let mode = controls.mode.value;
  let anchor = null;
  let undo = null;

  for (const item of items) {
    const row = document.createElement("li");
    row.className = "selection-item";
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "checkbox";
    input.dataset.itemId = item.id;
    input.value = item.id;
    const text = document.createElement("span");
    text.append(document.createTextNode(item.label));
    const id = document.createElement("small");
    id.textContent = item.id;
    text.append(id);
    label.append(input, text);
    row.append(label);
    rows.set(item.id, { row, input });
  }

  function canonicalIds(ids) {
    return items.filter(item => ids.has(item.id)).map(item => item.id);
  }

  function showIds(selector, ids) {
    root.querySelector(selector).textContent = ids.join("、") || "—";
  }

  function renderSelection() {
    controls.mode.value = mode;
    const single = mode === "single";
    for (const [id, { input }] of rows) {
      const type = single ? "radio" : "checkbox";
      if (input.type !== type) {
        input.type = type;
        input.name = single ? "loading-museum-selection-single" : "";
      }
      input.checked = selected.has(id);
    }

    const checkedInView = [...list.querySelectorAll("input[data-item-id]:checked")]
      .map(input => input.dataset.itemId);
    const hiddenIds = canonicalIds(selected).filter(id => !visible.includes(id));
    const message = `選択 ${selected.size}件（表示中 ${checkedInView.length}件、非表示 ${hiddenIds.length}件）`;
    if (count.textContent !== message) count.textContent = message;
    showIds("[data-selection-visible]", checkedInView);
    showIds("[data-selection-internal]", canonicalIds(selected));
    showIds("[data-selection-hidden]", hiddenIds);
    buttons["all-visible"].disabled = single || visible.length === 0;
    buttons.all.disabled = single;
    buttons["invert-visible"].disabled = single || visible.length === 0;
    buttons.clear.disabled = selected.size === 0;
    buttons.undo.disabled = undo === null;
    buttons.apply.disabled = selected.size === 0;
    rangeControls.disabled = single || visible.length === 0;
  }

  function update(next, nextAnchor = anchor, nextMode = mode) {
    const changed = nextMode !== mode || next.size !== selected.size ||
      [...next].some(id => !selected.has(id));
    if (changed) undo = { selected, anchor, mode };
    selected = next;
    anchor = nextAnchor;
    mode = nextMode;
    renderSelection();
  }

  function updateRangeOption(control, fallback) {
    const previous = control.value;
    const options = visible.map(id => new Option(byId.get(id).label, id));
    control.replaceChildren(...options);
    control.value = visible.includes(previous) ? previous : fallback;
  }

  function updateView() {
    const filter = controls.filter.value;
    const sort = controls.sort.value;
    visible = items.filter(item => filter === "all" || item.group === filter).map(item => item.id);
    if (sort === "ascending") visible.sort();
    if (sort === "descending") visible.sort().reverse();
    list.replaceChildren(...visible.map(id => rows.get(id).row));
    empty.hidden = visible.length !== 0;
    updateRangeOption(controls.start, visible[0] ?? "");
    updateRangeOption(controls.end, visible.at(-1) ?? "");
    renderSelection();
  }

  function addRange(first, last) {
    const from = visible.indexOf(first);
    const to = visible.indexOf(last);
    if (from < 0 || to < 0) return;
    const interval = visible.slice(Math.min(from, to), Math.max(from, to) + 1);
    update(new Set([...selected, ...interval]), first);
  }

  list.addEventListener("click", event => {
    const input = event.target.closest("input[data-item-id]");
    if (!input) return;
    const id = input.dataset.itemId;
    if (mode === "single") {
      update(new Set([id]), id);
    } else if (event.shiftKey && visible.includes(anchor)) {
      addRange(anchor, id);
    } else {
      const next = new Set(selected);
      if (input.checked) next.add(id);
      else next.delete(id);
      update(next, id);
    }
  });

  list.addEventListener("change", event => {
    const id = event.target.dataset.itemId;
    if (mode === "single" && id && event.target.checked && !selected.has(id)) {
      update(new Set([id]), id);
    }
  });

  list.addEventListener("keydown", event => {
    const id = event.target.dataset.itemId;
    if (mode === "multiple" && id && event.key === " " && event.shiftKey && visible.includes(anchor)) {
      event.preventDefault();
      addRange(anchor, id);
    }
  });

  controls.mode.addEventListener("change", () => {
    const nextMode = controls.mode.value;
    const kept = selected.has(anchor) ? anchor : canonicalIds(selected)[0];
    const next = nextMode === "single" && kept ? new Set([kept]) : new Set(selected);
    update(next, kept ?? null, nextMode);
  });
  controls.filter.addEventListener("change", updateView);
  controls.sort.addEventListener("change", updateView);

  buttons["all-visible"].addEventListener("click", () => update(new Set([...selected, ...visible])));
  buttons.all.addEventListener("click", () => update(new Set(byId.keys())));
  buttons["invert-visible"].addEventListener("click", () => {
    const next = new Set(selected);
    for (const id of visible) {
      if (next.has(id)) next.delete(id);
      else next.add(id);
    }
    update(next);
  });
  buttons.clear.addEventListener("click", () => update(new Set(), null));
  buttons.range.addEventListener("click", () => addRange(controls.start.value, controls.end.value));
  buttons.undo.addEventListener("click", () => {
    if (!undo) return;
    ({ selected, anchor, mode } = undo);
    undo = null;
    renderSelection();
  });
  buttons.apply.addEventListener("click", () => {
    lastApplied = canonicalIds(selected);
    applied.textContent = `最後に確認処理へ渡した ${lastApplied.length}件（${lastApplied.join("、")}）`;
  });

  window.loadingMuseumSelection = Object.freeze({
    snapshot: () => ({
      mode,
      selectedIds: canonicalIds(selected),
      visibleIds: [...visible],
      actionIds: [...lastApplied]
    })
  });
  updateView();
  root.setAttribute("data-selection-ready", "");
})();

