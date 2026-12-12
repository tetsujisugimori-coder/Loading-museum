// These frozen expectations are reviewed from the test contract, mathematical
// invariants or protocol boundaries. This module never imports exhibit code.
export const observationRevision = 'owner-observation-v1';

const cards = [
  ['bbs', 'B01', 'c10bf2ee46ec794d84e570918f3027e8b9893e4f', '85e1f1492a6ad9d2a4eccb0ed0ef1667e02bc668',
    '受信段階を切り替える欄・端末の表示面・すぐ横の説明を順に見る。',
    '制御文字列の途中では命令を確定できません。絵を受信している段階では表示面の変化と説明の変化を別々に確認します。',
    ['制御命令の途中では絵がまだ増えない', '絵を受信している段階では画面と説明の両方が変わる'],
    '例：命令途中で絵が増える、または絵だけ変わって説明が受信前のままなら不一致。'],
  ['apple', 'P01', 'd4c991da206aba05436f9fa42560c408da1e7dd8', 'a30cafe8b23a8d3950dfde30e616d2f331d8e537',
    '「読む章」の選択名、要点、章本文・展示・詳しい解説への3つの導線を見比べる。',
    '操作と案内の対応表を、人が画面の3箇所で確認します。リンクがあるだけでは一致になりません。',
    ['選んだ章と要点が今回の見本に一致する', '章本文・展示・詳しい解説の移動先が今回の章に合う'],
    '例：Apple IIのBASICを選んだのにApple IのMonitorの要点や展示へ案内されるなら不一致。',
    ['Apple Iの構成：基板・電源・キーボード・表示機器', 'Apple Iでの入力：Monitorでアドレスを指定', 'Apple IとApple II：Apple II側の起動と入力', 'Apple IIのBASIC：行番号・LIST・RUN', 'カセット保存：音へ変換・録音・読み戻し', 'Disk IIへの変化：カセットとディスクの比較']],
  ['mac', 'M03', '9716db190532b0cf437d5ee2bfa54c3ca6ce972c', 'abc5183e3b9b7aa20677fbff51904bdb574f7e70',
    '閉じる前の前面の窓名、その窓の左上、閉じたあとの画面と「前面」の案内。',
    '窓が二つ開いた状態を出発点とし、前面だけを閉じたら残った一つが前面です。',
    ['Calculatorだけが消える', '残ったRead Meが画面にあり、前面の案内もRead Meになる'],
    '例：Calculatorが消えても案内がCalculatorのまま、または二つとも消えたなら不一致。'],
  ['mac-fixed', 'MFR03', '35b295138f977bdb40b4cd5d6c493c560afb431d', '6b9b8f147829d1bf27b2706f41642b017f6bf201',
    '閉じる前の前面の窓名、その窓の左上、閉じたあとの画面と「前面」の案内。',
    '窓が二つ開いた状態を出発点とし、前面だけを閉じたら残った一つが前面です。',
    ['Calculatorだけが消える', '残ったRead Meが画面にあり、前面の案内もRead Meになる'],
    '例：Calculatorが消えても案内がCalculatorのまま、または二つとも消えたなら不一致。'],
  ['mac-fixed', 'MF01', '35b295138f977bdb40b4cd5d6c493c560afb431d', '6b9b8f147829d1bf27b2706f41642b017f6bf201',
    '指を置いたタイトルバー、ドラッグ中の点線、離した後の窓と説明を見る。',
    '高さの変化中は見た目の位置と入力の配送先がずれる可能性があります。原因はこの観察だけでは特定できません。',
    ['操作した窓の点線が動き、別の操作は発生しない', '離した後は操作した窓が移動し、説明もその結果に合う'],
    '例：別の窓やボタンが反応する、点線が現れない、確定後の窓と説明が一致しない場合は不一致。'],
  ['math-022', 'M0222', 'c16e7294278a7e68099bc7242a909839cf286920', '76886c776ef0aadfd785a71c57ebcba696ac50c7',
    '図のP0・P3と、割合t、作図の段の説明を見比べる。',
    '3次ベジェ曲線の独立な性質：B(0)=P0、B(1)=P3。途中の見た目が似ていても端点と違えば不一致。',
    ['t=0の作図点はP0、t=1の作図点はP3に重なる', '中央付近で段を変えると、作図と説明が選んだ段にそろう'],
    '例：t=1なのに作図点がP0に残る、または段名だけ変わって作図・説明が古いなら不一致。'],
  ['math-023', 'M0231', '5e5825e4ed5750812de3a210cd9ce3307b4b457c', '48fb6a95e266b731b5d1d70f8e9c2d7f04b02fba',
    '3条件ごとに、反転像の図とその下の「反転像」の分類を照合する。',
    '単位円での反転では、原点を通る円だけが直線になります。原点が円の内か外かだけでは直線になりません。',
    ['原点が外→円周上→内の順で図が円→直線→円になる', '3条件すべてで下の分類も図と一致する'],
    '例：原点が円周上でも曲線のまま、または直線の図を「円」と説明したら不一致。']
];

export function observationCard(target, item) {
  const row = cards.find(([id, code, head, tree]) => id === target.id && code === item && head === target.head && tree === target.tree);
  return row ? { where: row[4], why: row[5], checks: [...row[6]], red: row[7], trials: row[8]?.slice() ?? [] } : null;
}

export function observationGrade({ visit, initial, checks, answers }) {
  if (!visit || initial !== true || !Array.isArray(checks) || checks.length === 0 ||
      !Array.isArray(answers) || answers.length !== checks.length ||
      answers.some(answer => !['match', 'mismatch', 'unseen'].includes(answer))) return 'UNKNOWN';
  if (answers.includes('mismatch')) return 'FAIL';
  return answers.every(answer => answer === 'match') ? 'PASS' : 'UNKNOWN';
}
