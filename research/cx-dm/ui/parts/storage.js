(() => {
  "use strict";

  const root = document.getElementById("storage");
  if (!root || root.storageSnapshot) return;

  const dbName = "LoadingMuseum-CH-CW-storage-lab-v1";
  const storeName = "experiment";
  const docId = "sample-draft";
  const initialText = "保存と再取得の違いを確かめるための実験用原稿";
  const http = location.protocol === "http:" || location.protocol === "https:";
  const storageMode = new URLSearchParams(location.search).get("storageMode");
  const live = http && storageMode !== "synthetic" && document.documentElement.dataset.storageMode !== "synthetic";
  const subtle = globalThis.crypto?.subtle;
  const labels = {
    unsaved: "未保存", editing: "編集中", queued: "保存待機", writing: "保存処理中",
    written: "書込み完了", verified: "再取得照合済み", failed: "保存失敗",
    conflict: "競合検出", recoverable: "復元可能（この実験領域）",
    restoring: "復元中", unknown: "状態不明"
  };
  const messages = {
    abort: "書込み途中で中断しました。候補は確定していません。",
    quota: "容量不足を注入しました。編集欄の内容を維持しています。",
    write: "書込み失敗を注入しました。編集欄の内容を維持しています。",
    conflict: "基点と保存版が違います。未保存の編集を維持しています。",
    unavailable: "保存先にアクセスできません。現在の保存版は確認できません。",
    readback: "再取得失敗を注入しました。書込み結果と照合結果は別に記録します。",
    hash: "復元候補の照合に失敗しました。編集欄には反映していません。",
    invalid: "保存版とスナップショットの内容または版の整合を確認できません。",
    empty: "照合できる保存版がありません。まず原稿を保存してください。"
  };

  const select = (name) => root.querySelector(`[data-storage-${name}]`);
  const draft = root.querySelector("#storage-draft");
  const faultSelect = select("fault");
  const buttons = [...root.querySelectorAll("[data-storage-action]")];
  const state = {
    mode: live ? "indexeddb" : "memory",
    phase: "unknown", detail: "", busy: false, dirty: false, editVersion: 0,
    base: null, observed: null, committed: null, verified: null, restored: null,
    verification: "NOT_TESTED", operation: null, operationId: 0, operationBase: null,
    operationEditVersion: null, events: []
  };
  let memory = { head: null, snapshot: null };

  function fail(code) {
    return Object.assign(new Error(code), { storageCode: code });
  }

  const SHA256_CONSTANTS = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ]);

  // FIPS 180-4 SHA-256 for bounded UTF-8 records and LAN HTTP without WebCrypto.
  // The synchronous path also keeps corruption checks inside the IndexedDB transaction.
  function sha256(bytes) {
    const size = Math.ceil((bytes.length + 9) / 64) * 64;
    const padded = new Uint8Array(size);
    padded.set(bytes);
    padded[bytes.length] = 0x80;
    const view = new DataView(padded.buffer);
    view.setUint32(size - 4, bytes.length * 8);
    const hash = new Uint32Array([
      0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
    ]);
    const schedule = new Uint32Array(64);
    const rotate = (number, bits) => (number >>> bits) | (number << (32 - bits));

    for (let offset = 0; offset < size; offset += 64) {
      for (let index = 0; index < 16; index++) {
        schedule[index] = view.getUint32(offset + index * 4);
      }
      for (let index = 16; index < 64; index++) {
        const first = schedule[index - 15];
        const second = schedule[index - 2];
        const sigma0 = rotate(first, 7) ^ rotate(first, 18) ^ (first >>> 3);
        const sigma1 = rotate(second, 17) ^ rotate(second, 19) ^ (second >>> 10);
        schedule[index] = schedule[index - 16] + sigma0 + schedule[index - 7] + sigma1;
      }
      let [a, b, c, d, e, f, g, h] = hash;
      for (let index = 0; index < 64; index++) {
        const sum1 = rotate(e, 6) ^ rotate(e, 11) ^ rotate(e, 25);
        const choose = (e & f) ^ (~e & g);
        const first = h + sum1 + choose + SHA256_CONSTANTS[index] + schedule[index];
        const sum0 = rotate(a, 2) ^ rotate(a, 13) ^ rotate(a, 22);
        const majority = (a & b) ^ (a & c) ^ (b & c);
        [a, b, c, d, e, f, g, h] = [(first + sum0 + majority) | 0, a, b, c, (d + first) | 0, e, f, g];
      }
      [a, b, c, d, e, f, g, h].forEach((word, index) => { hash[index] += word; });
    }
    return Array.from(hash, (word) => word.toString(16).padStart(8, "0")).join("");
  }

  const encoder = new TextEncoder();
  function recordBytes({ id, revision, parent, text, savedAt }) {
    return encoder.encode(JSON.stringify([id, revision, parent, text, savedAt]));
  }

  function version(record) {
    return record && { revision: record.revision, digest: record.digest, savedAt: record.savedAt };
  }

  function matches(first, second) {
    if (!first || !second) return !first && !second;
    return first.revision === second.revision && first.digest === second.digest;
  }

  function valid(record) {
    return record?.id === docId
      && Number.isSafeInteger(record.revision) && record.revision > 0
      && typeof record.text === "string" && record.text.length <= 4096
      && typeof record.savedAt === "string" && Number.isFinite(Date.parse(record.savedAt))
      && (record.revision === 1 ? record.parent === null : /^[a-f0-9]{64}$/.test(record.parent))
      && record.digest === sha256(recordBytes(record));
  }

  function validPair({ head, snapshot }) {
    if (!head && !snapshot) return true;
    return valid(head) && valid(snapshot) && matches(head, snapshot) && head.text === snapshot.text;
  }

  async function makeRecord(base, text) {
    const record = {
      id: docId, revision: (base?.revision ?? 0) + 1, parent: base?.digest ?? null,
      text, savedAt: new Date().toISOString()
    };
    const bytes = recordBytes(record);
    if (subtle) {
      record.digest = Array.from(new Uint8Array(await subtle.digest("SHA-256", bytes)),
        (byte) => byte.toString(16).padStart(2, "0")).join("");
    } else {
      record.digest = sha256(bytes);
    }
    return record;
  }

  function openDatabase() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(dbName, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(storeName);
      request.onerror = () => reject(fail("unavailable"));
      let blocked = false;
      request.onblocked = () => {
        blocked = true;
        reject(fail("unavailable"));
      };
      request.onsuccess = () => {
        const database = request.result;
        database.onversionchange = () => database.close();
        if (blocked) database.close();
        else resolve(database);
      };
    });
  }

  async function transact(mode, callback) {
    const database = await openDatabase();
    try {
      return await new Promise((resolve, reject) => {
        const transaction = database.transaction(storeName, mode);
        const store = transaction.objectStore(storeName);
        const head = store.get("head");
        const snapshot = store.get("snapshot");
        let response;
        let reason;

        function abort(code) {
          reason = code;
          transaction.abort();
        }

        transaction.oncomplete = () => resolve(response);
        transaction.onabort = () => {
          const fallback = mode === "readonly" ? "unavailable" : "write-actual";
          reject(fail(reason ?? (transaction.error?.name === "QuotaExceededError" ? "quota-actual" : fallback)));
        };

        snapshot.onsuccess = () => {
          const pair = { head: head.result ?? null, snapshot: snapshot.result ?? null };
          try {
            response = callback(pair, store, abort);
          } catch (error) {
            abort(error.storageCode ?? "write-actual");
          }
        };
      });
    } finally {
      database.close();
    }
  }

  function verifyCandidate(pair, expected, candidate, fault) {
    if (!validPair(pair)) throw fail("invalid");
    if (!matches(pair.head, expected)) throw fail("conflict");
    if (!valid(candidate)
        || candidate.parent !== (pair.head?.digest ?? null)
        || candidate.revision !== (pair.head?.revision ?? 0) + 1) throw fail("invalid");
    if (fault === "quota" || fault === "write") throw fail(fault);
  }

  async function write(expected, candidate, fault) {
    if (!live) {
      verifyCandidate(memory, expected, candidate, fault);
      if (fault === "abort") throw fail("abort");
      memory = { head: candidate, snapshot: { ...candidate } };
      return candidate;
    }
    return transact("readwrite", (pair, store, abort) => {
      verifyCandidate(pair, expected, candidate, fault);
      const first = store.put(candidate, "head");
      if (fault === "abort") {
        first.onsuccess = () => abort("abort");
      } else {
        store.put(candidate, "snapshot");
      }
      return candidate;
    });
  }

  async function read(fault) {
    if (fault === "readback") throw fail("readback");
    if (!live) return memory;
    return transact("readonly", (pair) => pair);
  }

  const names = ["完全性", "整合性", "原子性", "永続性", "最新性", "復旧可能性"];
  const layerNodes = names.map((name) => {
    const item = document.createElement("li");
    select("layers").append(item);
    return [name, item];
  });

  function snapshot() {
    return {
      mode: state.mode, documentId: docId, phase: state.phase, operation: state.operation,
      operationId: state.operationId, operationBase: state.operationBase,
      operationEditVersion: state.operationEditVersion,
      editVersion: state.editVersion, dirty: state.dirty,
      expectations: { base: state.base, draftLength: draft.value.length },
      observed: state.observed, committed: state.committed, verified: state.verified,
      verification: state.verification, restored: state.restored,
      events: state.events.slice()
    };
  }
  root.storageSnapshot = () => JSON.parse(JSON.stringify(snapshot()));

  function render() {
    const status = select("status");
    status.dataset.state = state.phase;
    status.textContent = labels[state.phase];
    select("message").textContent = state.detail;
    select("base").textContent = state.base ? `版 ${state.base.revision}` : "未保存";
    select("revision").textContent = state.observed ? `版 ${state.observed.revision}` : "—";
    select("time").textContent = state.observed?.savedAt ?? "—";
    const verification = {
      MATCH: `版 ${state.verified?.revision} SHA-256 一致`,
      FAIL: "不一致または照合失敗", UNKNOWN: "現在版は不明",
      NOT_TESTED: "未確認"
    };
    select("verification").textContent = verification[state.verification];
    const evidence = [
      state.verification === "MATCH" ? "再取得した版のSHA-256を照合" : "現在版の再取得照合は未確認",
      state.verification === "MATCH" ? "本文・版・スナップショットの組を照合" : "現在版の構成は未確認",
      live ? "同じトランザクションで条件比較と2レコード書込み" : "合成の一括更新",
      "端末再起動・物理障害後の残存は未測定",
      "書込み時の基点を比較。外部の最新性は未測定",
      state.restored ? `版 ${state.restored.revision} を同じ領域から編集欄へ復元` : "編集欄への試行復元は未確認"
    ];
    layerNodes.forEach(([name, node], index) => { node.textContent = `${name}　${evidence[index]}`; });
    select("observation").textContent = JSON.stringify(snapshot(), null, 2);
    buttons.forEach((button) => { button.disabled = state.busy; });
    draft.readOnly = state.busy;
    faultSelect.disabled = state.busy;
  }

  function show(phase, detail = "", note = {}) {
    state.phase = phase;
    state.detail = detail;
    state.events.push({
      phase, operation: state.operation, operationId: state.operationId,
      editVersion: state.operationEditVersion, at: new Date().toISOString(), ...note
    });
    state.events = state.events.slice(-12);
    render();
  }

  function clearVerification() {
    state.verified = null;
    state.verification = "NOT_TESTED";
  }

  function updateDraft(text) {
    draft.value = text;
    state.editVersion += 1;
  }

  async function load() {
    const pair = await read();
    if (!validPair(pair)) throw fail("invalid");
    state.base = version(pair.head);
    state.observed = state.base;
    clearVerification();
    updateDraft(pair.head?.text ?? initialText);
    state.dirty = false;
    show(pair.head ? "written" : "unsaved",
      pair.head ? "以前に確定した版を読み込みました。必要に応じて照合してください。" : "");
  }

  async function commit(text, fault) {
    const base = state.base;
    const candidate = await makeRecord(base, text);
    const expected = fault === "stale" && base
      ? { revision: base.revision - 1, digest: null }
      : base;
    if (fault === "stale" && !base) throw fail("empty");
    const record = await write(expected, candidate, fault);
    state.base = version(record);
    state.observed = state.base;
    state.committed = state.base;
    state.dirty = false;
    show("written", "保存先が書込み完了を返しました。再取得照合は未確認です。", { revision: record.revision });
  }

  async function verify(fault) {
    const pair = await read(fault === "readback" ? fault : "none");
    if (!validPair(pair)) throw fail("invalid");
    if (!pair.head) throw fail("empty");
    state.observed = version(pair.head);
    if (!matches(pair.head, state.base)) throw fail("conflict");
    state.verified = version(pair.head);
    state.verification = "MATCH";
    const detail = state.dirty
      ? "保存版を照合しました。編集欄には未保存の変更があります。"
      : "開き直した保存先から読み取った版をSHA-256で照合しました。";
    show(state.dirty ? "editing" : "verified", detail, { revision: pair.head.revision });
  }

  async function restore(fault) {
    const pair = await read();
    if (!pair.snapshot) throw fail("empty");
    // Damage only a temporary object, leaving the persisted records untouched.
    const candidate = fault === "hash" ? { ...pair.snapshot, text: pair.snapshot.text + "!" } : pair.snapshot;
    if (!valid(candidate) || !validPair(pair) || !matches(candidate, pair.head)) throw fail("hash");
    state.observed = version(pair.head);
    state.base = state.observed;
    state.restored = version(candidate);
    state.verified = version(pair.head);
    state.verification = "MATCH";
    updateDraft(candidate.text);
    state.dirty = false;
    show("recoverable", "照合できたスナップショットを編集欄へ復元しました。保存先は書き換えていません。", {
      revision: candidate.revision
    });
  }

  async function compete() {
    // Both candidates share one base. Live writes open two independent IDB connections.
    const base = state.base;
    const edit = draft.value.slice(0, 4092);
    const candidates = await Promise.all([makeRecord(base, edit + " A"), makeRecord(base, edit + " B")]);
    const results = await Promise.allSettled(candidates.map((record) => write(base, record, "none")));
    const outcomes = results.map((result) => result.status === "fulfilled" ? "committed" : result.reason.storageCode);
    const winner = results.find((result) => result.status === "fulfilled")?.value;
    if (!winner || !outcomes.includes("conflict") || outcomes.filter((result) => result === "committed").length !== 1) {
      if (outcomes.every((result) => result === "conflict")) throw fail("conflict");
      throw fail("write-actual");
    }
    const pair = await read();
    if (!validPair(pair) || !matches(winner, pair.head)) throw fail("conflict");
    state.observed = version(pair.head);
    state.committed = version(winner);
    state.verified = state.observed;
    state.verification = "MATCH";
    show("conflict", `片方を版 ${winner.revision} として確定し、同じ基点のもう片方は拒否しました。編集欄の基点は維持しています。`, {
      outcomes, winningRevision: winner.revision
    });
  }

  function showError(error, action) {
    const code = error.storageCode ?? "unavailable";
    const phase = {
      conflict: "conflict", abort: "failed", quota: "failed", "quota-actual": "failed",
      write: "failed", "write-actual": "failed", hash: "failed", invalid: "unknown",
      readback: "unknown", unavailable: "unknown", empty: "unknown"
    }[code] ?? "unknown";
    const actualError = {
      "quota-actual": "ブラウザーが容量不足を報告しました。",
      "write-actual": "ブラウザーの書込みが確定しませんでした。"
    };
    state.verification = code === "hash" ? "FAIL" : "UNKNOWN";
    state.verified = null;
    show(phase, messages[code] ?? actualError[code] ?? messages.unavailable, { error: code, action });
  }

  async function run(action) {
    if (state.busy) return;
    if (state.dirty && ["restore", "reload"].includes(action)
        && !globalThis.confirm("編集中の内容を保存版で置き換えますか？")) return;
    state.busy = true;
    state.operation = action;
    state.operationId += 1;
    state.operationBase = state.base;
    state.operationEditVersion = state.editVersion;
    const fault = faultSelect.value;
    try {
      if (action === "save" || action === "compete") {
        clearVerification();
        show("queued", "書込みを準備しています。");
        // An event-loop turn lets an assistive technology or renderer observe the queue.
        await new Promise((resolve) => setTimeout(resolve, 0));
        show("writing", "基点を照合し、結果をまとめて確定します。");
        if (action === "save") await commit(draft.value, fault);
        else await compete();
      } else if (action === "verify") {
        render();
        await verify(fault);
      } else if (action === "restore") {
        state.restored = null;
        show("restoring", "スナップショットを取り出し、内容と版を照合します。");
        await restore(fault);
      } else {
        render();
        await load();
      }
    } catch (error) {
      showError(error, action);
    } finally {
      state.busy = false;
      render();
    }
  }

  select("mode").textContent = live
    ? `実動作版 · このURLの実験用 IndexedDB · ${subtle ? "WebCrypto" : "ローカル計算"}で SHA-256`
    : "教材版 · この画面内の合成データ · 閉じると消えます";
  buttons.forEach((button) => {
    button.addEventListener("click", () => { void run(button.dataset.storageAction); });
  });
  draft.addEventListener("input", () => {
    if (state.busy) return;
    state.editVersion += 1;
    state.dirty = true;
    state.operation = "edit";
    state.operationId += 1;
    state.operationBase = state.base;
    state.operationEditVersion = state.editVersion;
    show("editing", "編集内容は未保存です。");
  });
  void run("init");
})();

