(() => {
  const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const isText = value => typeof value === 'string' && value.trim().length > 0;
  const isIdList = value => Array.isArray(value) && value.every(isText) && new Set(value).size === value.length;
  const validDigest = (value, length) => typeof value === 'string' &&
    value.length === length && /^[0-9a-f]+$/.test(value);

  function sameIds(left, right) {
    if (!isIdList(left) || !isIdList(right) || left.length !== right.length) return false;
    const rightIds = new Set(right);
    return left.every(item => rightIds.has(item));
  }

  function progressMatches(percent, progress) {
    const { completed, total } = progress;
    if (!Number.isSafeInteger(completed) || completed < 0) return false;
    if (total === null) return percent === null;
    if (!Number.isSafeInteger(total) || total < 1 || completed > total) return false;
    const expected = Math.floor(completed * 100 / total);
    return percent === expected;
  }

  function verify(record, expected) {
    if (!isRecord(record) || !isRecord(expected)) return ['missing'];
    const { target, display, internal, operation, save } = record;
    if (![target, display, internal, operation, save].every(isRecord) || !isRecord(internal.progress)) {
      return ['missing'];
    }

    const detected = [];
    if (
      !['exhibitId', 'testId', 'trialId', 'device', 'os', 'browser', 'step', 'actual', 'evidenceRef', 'preservationState']
        .every(key => isText(record[key])) ||
      !['PASS', 'FAIL', 'NOT_TESTED'].includes(record.result)
    ) {
      detected.push('missing');
    }
    if (display.status !== internal.status) detected.push('display');
    const visibleSelection = isIdList(internal.selectionIds) && isIdList(internal.visibleIds)
      ? internal.selectionIds.filter(item => internal.visibleIds.includes(item)) : null;
    if (!sameIds(display.selectedIds, visibleSelection) || !sameIds(internal.actionIds, expected.actionIds)) {
      detected.push('selection');
    }
    if (!progressMatches(display.percent, internal.progress)) detected.push('progress');
    if (display.saved !== (save.write === 'committed')) detected.push('saved');
    if (record.trialId !== expected.trialId || record.testId !== expected.testId) detected.push('trial');
    if (
      !validDigest(target.head, 40) || !validDigest(target.tree, 40) ||
      !validDigest(target.artifactSha256, 64) ||
      target.head !== expected.target?.head || target.tree !== expected.target?.tree ||
      target.artifactSha256 !== expected.target?.artifactSha256
    ) {
      detected.push('version');
    }
    if (operation.cancelled !== expected.cancelled || (operation.cancelled && operation.effectApplied)) {
      detected.push('cancel');
    }
    if (
      operation.activeGeneration !== expected.generation ||
      (operation.effectApplied && operation.effectGeneration !== operation.activeGeneration)
    ) {
      detected.push('stale');
    }
    if (
      !Number.isSafeInteger(save.baseRevision) || !Number.isSafeInteger(save.observedRevision) ||
      (save.baseRevision !== save.observedRevision && save.write !== 'conflict')
    ) {
      detected.push('conflict');
    }
    if (record.result !== expected.result) detected.push("result");
    return detected;
  }

  const target = { head: '1'.repeat(40), tree: '2'.repeat(40), artifactSha256: '3'.repeat(64) };
  const expectation = {
    result: 'PASS', testId: 'SYN-CU-01', trialId: 'SYN-CU-01-02', target,
    actionIds: ['ITEM-A'], cancelled: true, generation: 2,
  };

  function trial() {
    return {
      ...expectation,
      target: { ...target },
      exhibitId: 'SYN-CU', device: '合成端末', os: '合成OS', browser: '合成ブラウザー',
      step: '実行対象を切り替えてから状態を観測',
      actual: '合成対照からの記録', result: 'PASS',
      evidenceRef: 'SYN-CU-01-02', preservationState: '合成対照',
      display: { status: 'cancelled', selectedIds: ['ITEM-A'], percent: 75, saved: false },
      internal: {
        status: 'cancelled', visibleIds: ['ITEM-A', 'ITEM-B'], selectionIds: ['ITEM-A'],
        actionIds: ['ITEM-A'], progress: { completed: 3, total: 4 },
      },
      operation: { cancelled: true, effectApplied: false, activeGeneration: 2, effectGeneration: null },
      save: { baseRevision: 1, observedRevision: 2, write: 'conflict' },
    };
  }

  const fixtures = [
    { id: 'display', name: '表示と内部状態の食い違い', fault: record => { record.display.status = 'complete'; } },
    { id: 'selection', name: '選択対象の取り違え', fault: record => { record.internal.actionIds = ['ITEM-B']; } },
    { id: 'progress', name: '進捗100%の誤表示', fault: record => { record.display.percent = 100; } },
    { id: 'progress', name: '件数未確定時の割合表示', fault: record => { record.internal.progress.total = null; },
      normal: record => { record.internal.progress.total = null; record.display.percent = null; } },
    { id: 'saved', name: '保存済みの誤表示', fault: record => { record.display.saved = true; } },
    { id: 'trial', name: '古い試行結果の混入', fault: record => { record.trialId = 'SYN-CU-01-01'; } },
    { id: 'version', name: '固定版の不一致', fault: record => { record.target.artifactSha256 = '4'.repeat(64); } },
    { id: 'cancel', name: '取消後の処理反映', fault: record => {
      record.operation.effectApplied = true;
      record.operation.effectGeneration = record.operation.activeGeneration;
    } },
    { id: 'stale', name: '画面切替後の古い処理の反映', cancelled: false,
      fault: record => { record.operation.effectGeneration = 1; } },
    { id: 'missing', name: '試験票の欠損', fault: record => { delete record.evidenceRef; } },
    { id: 'result', name: '同じ条件・証拠に異なる判定を割り当てる', fault: record => { record.result = 'FAIL'; } },
    { id: 'conflict', name: '保存競合の見落とし', fault: record => { record.save.write = 'discarded'; } },
  ];

  function runFixtures() {
    return fixtures.map(fixture => {
      const normal = trial();
      const faulty = trial();
      const expected = { ...expectation, cancelled: fixture.cancelled ?? expectation.cancelled };
      for (const record of [normal, faulty]) {
        record.operation.cancelled = expected.cancelled;
        if (!expected.cancelled) {
          record.operation.effectApplied = true;
          record.operation.effectGeneration = record.operation.activeGeneration;
        }
      }
      fixture.normal?.(normal);
      fixture.fault(faulty);
      const normalDetected = verify(normal, expected);
      const faultDetected = verify(faulty, expected);
      return {
        id: fixture.id, name: fixture.name,
        normalPassed: normalDetected.length === 0,
        faultPassed: faultDetected.length === 1 && faultDetected[0] === fixture.id,
        normalDetected, faultDetected,
      };
    });
  }

  function liveSelection() {
    const snapshot = globalThis.loadingMuseumSelection?.snapshot();
    if (!snapshot) return null;
    const visible = [...document.querySelectorAll('#selection [data-selection-list] input[data-item-id]')];
    const ids = visible.map(item => item.dataset.itemId);
    const checked = visible.filter(item => item.checked).map(item => item.dataset.itemId);
    const selected = snapshot.selectedIds.filter(id => snapshot.visibleIds.includes(id));
    const count = document.querySelector('#selection [data-selection-count]')?.textContent;
    const applied = document.querySelector('#selection [data-selection-applied]')?.textContent;
    const expectedCount = `選択 ${snapshot.selectedIds.length}件（表示中 ${selected.length}件、非表示 ${snapshot.selectedIds.length - selected.length}件）`;
    const expectedApplied = snapshot.actionIds.length
      ? `最後に確認処理へ渡した ${snapshot.actionIds.length}件（${snapshot.actionIds.join('、')}）`
      : '確認処理はまだ実行されていません。';
    return count === expectedCount && applied === expectedApplied &&
      sameIds(ids, snapshot.visibleIds) && sameIds(checked, selected);
  }

  function liveProgress() {
    const snapshot = globalThis.loadingMuseumProgress?.snapshot();
    const root = document.querySelector('#progress');
    const meter = root?.querySelector('[data-progress-percent]');
    const count = root?.querySelector('[data-progress-count]');
    const visual = root?.querySelector('[data-pg-setting="visual"]');
    if (!snapshot || !meter || !count || !visual) return null;
    const expectedCount = snapshot.total === null
      ? `処理済み ${snapshot.completed}件（全件数不明）`
      : `処理済み ${snapshot.completed} / ${snapshot.total}件`;
    if (count.textContent !== expectedCount) return false;
    const expectedHidden = snapshot.total === null || visual.value !== 'bar';
    if (meter.hidden !== expectedHidden) return false;
    if (meter.hidden) return true;
    const progress = meter.querySelector('progress');
    const percentText = meter.querySelector('[data-pg-percent-text]')?.textContent;
    if (!progress?.hasAttribute('value') || !/^\d+%$/.test(percentText)) return false;
    return progress.value === snapshot.completed && progress.max === snapshot.total &&
      progressMatches(Number(percentText.slice(0, -1)), snapshot);
  }

  function liveStorage() {
    const storage = document.querySelector('#storage');
    const snapshot = storage?.storageSnapshot?.();
    const shown = storage?.querySelector('[data-storage-status]');
    if (!snapshot || !shown) return null;
    const labels = {
      unsaved: '未保存', editing: '編集中', queued: '保存待機', writing: '保存処理中',
      written: '書込み完了', verified: '再取得照合済み', failed: '保存失敗',
      conflict: '競合検出', recoverable: '復元可能（この実験領域）',
      restoring: '復元中', unknown: '状態不明',
    };
    return shown.dataset.state === snapshot.phase && shown.textContent === labels[snapshot.phase];
  }

  globalThis.loadingMuseumFaultChecks = Object.freeze({ sameIds, progressMatches, verify, runFixtures });

  const room = typeof document === 'undefined' ? null : document.getElementById('tests');
  if (!room) return;
  room.querySelector('[data-tests-fixtures]').addEventListener('click', () => {
    const results = runFixtures();
    const tbody = room.querySelector('[data-tests-rows]');
    tbody.replaceChildren();
    let passed = 0;
    for (const result of results) {
      const row = tbody.insertRow();
      row.insertCell().textContent = result.name;
      const normal = row.insertCell();
      const faulty = row.insertCell();
      normal.dataset.testsState = result.normalPassed ? 'PASS' : 'FAIL';
      faulty.dataset.testsState = result.faultPassed ? 'PASS' : 'FAIL';
      normal.textContent = result.normalPassed ? 'PASS（受理）' : 'FAIL（誤検出）';
      faulty.textContent = result.faultPassed ? 'PASS（検出）' : 'FAIL（見落とし・誤検出）';
      passed += Number(result.normalPassed) + Number(result.faultPassed);
    }
    room.querySelector('[data-tests-fixture-status]').textContent =
      `${passed}/${results.length * 2}件 ${passed === results.length * 2 ? 'PASS' : 'FAIL'}`;
  });
  room.querySelector('[data-tests-live]').addEventListener('click', () => {
    const list = room.querySelector('[data-tests-live-results]');
    list.replaceChildren();
    for (const [label, check] of [
      ['Selectionの画面と選択ID', liveSelection],
      ['Progressの割合と処理件数', liveProgress],
      ['保存状態の表示と内部状態', liveStorage],
    ]) {
      const item = document.createElement('li');
      try {
        const passed = check();
        item.textContent = `${label}　${passed === null ? 'NOT_TESTED' : passed ? 'PASS' : 'FAIL'}`;
      } catch {
        item.textContent = `${label}　UNKNOWN（観測値を取得できませんでした）`;
      }
      list.append(item);
    }
  });
})();

