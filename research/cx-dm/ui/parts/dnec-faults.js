(() => {
  const scenarios = [
    ['選択対象の消失', '確認後に対象を削除', 'Aを選択', 'Aが表示に残る', 'AのIDが存在しない', '確定時にIDを再取得', '確定を保留し対象を選び直す', '他の装置への削除反映遅延'],
    ['古い選択の復元', '版1を版3の画面に復元', '現在版の選択を復元', 'Aが選ばれたように見える', '保存版1、現在版3', 'IDと版を比較', '差分を表示し選び直す', '旧形式に版がない場合'],
    ['100%後の失敗', 'すべて処理した後で検証が失敗', '処理100%、照合一致', '100%の表示だけが残る', '成果物照合FAIL', '成果物の照合を別に観測', '100%と照合FAILを併記', '生成側と観測者の照合契約'],
    ['中断・停止・再開', '65%で停止要求', '65%で実行中', '停止済みの表示が先に出る', '停止要求だけが記録された', '実行主体の停止確認', '確認までHOLD、再開は別試行', '外部処理が停止不能の場合'],
    ['通信途絶と鮮度低下', '65%の取得後に通信途絶', '65%、観測時刻は現在', '65%のまま進行中と見える', '最終観測が古い', '通信と最終観測時刻を検査', '最終観測値と古さを併記', '復帰後の時計差'],
    ['表示と保存データの不一致', '成功表示後に旧データを読戻す', '書込み結果と読戻しが一致', '保存完了と表示', '要求世代と読戻し世代が違う', '内容と世代を照合', '保存表示を保留し編集内容を維持', '再起動後に同じ版を取れるか'],
    ['複数タブの保存競合', '両タブが版4を基点に別々に編集', '版4の後に版5を読み込む', '双方が保存完了と見える', '後着書込みが先行版の変更を消す', '確定時に基点を読戻す', '競合した編集を両方残す', '調停方法と競合解決の権限'],
    ['描画直後の操作失敗', '描画の後で先行要素が縮む', 'タイトルと入力位置が一致', '見えていた位置でドラッグが始まらない', '押下位置のヒット対象が別要素', '座標とイベント受領を同時に観測', '操作対象の先行レイアウトを確定', '物理Safariでの発生条件'],
    ['確認対象と確定対象の不一致', '確認後に同じ表示名の別IDへ置換', '確認IDと実行IDが同じ', '同じ名前に見える', 'Aを確認、Bが確定候補', '確定直前にIDと世代を照合', '差分を出して再確認', '世代のない外部対象の扱い'],
    ['旧世代への巻き戻り', '最新観測が版8、読戻しが版6', '版8を再取得', '保存済みと表示', '内容は有効だが版6', '最後に確認した世代と比較', '巻き戻り疑いを出して追記を停止', 'どちらが最新かの独立照合'],
    ['誤ったアシスタント介入', '過去の失敗通知を現在の試行に適用', '現在の試行IDに照合して助言', '正常に作業中でも提案が割り込む', '試行IDと観測鮮度が不一致', '試行ID・観測時刻・拒否設定を照合', '介入を保留して作業を継続', '本人にとって助言が必要か']
  ];
  const select = document.querySelector('#dnec-fault-case');
  const modes = document.querySelector('#dnec-fault-mode');
  const result = document.querySelector('#dnec-fault-result');
  const detail = document.querySelector('#dnec-fault-detail');
  for (const [index, scenario] of scenarios.entries()) select.add(new Option(scenario[0], index));
  function render() {
    const [, condition, normal, misleading, internal, check, recovery, remaining] = scenarios[Number(select.value)];
    const mode = Number(modes.querySelector(':checked').value);
    const observed = [normal, misleading, recovery][mode];
    const state = ['対照の基準状態', internal, `検出済み。${internal}`][mode];
    result.textContent = `${['正常', '異常', '改善'][mode]}対照　${observed}`;
    detail.replaceChildren(...[['発生条件', condition], ['見える状態', observed], ['内部状態', state], ['検出方法', check], ['回復方法', recovery], ['未解決事項', remaining]].flatMap(([label, value]) => {
      const term = document.createElement('dt');
      const description = document.createElement('dd');
      term.textContent = label;
      description.textContent = value;
      return [term, description];
    }));
  }
  select.addEventListener('change', render);
  modes.addEventListener('change', render);
  render();

  const interventions = [
    ['呼び出し', '提案可能。利用者が呼び出した範囲の手順を案内します。'],
    ['操作失敗', '提案可能。現在の試行で確認した失敗だけを示します。'],
    ['操作停滞', '任意の案内。経過時間と停滞の観測を表示し、編集を続けられます。'],
    ['保存競合', '提案可能。編集を保持したまま、比較する版を表示します。'],
    ['通信途絶', '提案可能。最終観測時刻を表示して再接続操作を案内します。'],
    ['古い失敗通知', 'HOLD。古い試行への対処を現行の作業に適用しません。'],
    ['状態不明', 'HOLD。対象・状態の確認後に再評価できます。'],
    ['利用者が介入を拒否', '拒否を保持。新しい助言を出さず、利用者は操作を続けられます。']
  ];
  const assistant = document.querySelector('#dnec-assist-case');
  const advice = document.querySelector('#dnec-assist-state');
  const dismiss = document.querySelector('#dnec-assist-dismiss');
  const deny = document.querySelector('#dnec-assist-deny');
  for (const [index, item] of interventions.entries()) assistant.add(new Option(item[0], index));
  document.querySelector('#dnec-assist-observe').addEventListener('click', () => {
    const choice = deny.checked ? 7 : Number(assistant.value);
    advice.textContent = interventions[choice][1];
    dismiss.disabled = choice >= 5;
  });
  deny.addEventListener('change', () => {
    if (!deny.checked) return;
    advice.textContent = interventions[7][1];
    dismiss.disabled = true;
  });
  dismiss.addEventListener('click', () => {
    advice.textContent = '提案を閉じました。操作状態は維持されています。';
    dismiss.disabled = true;
    document.querySelector('#dnec-assist-observe').focus();
  });
})();
