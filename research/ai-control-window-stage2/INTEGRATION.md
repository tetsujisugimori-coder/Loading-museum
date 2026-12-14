# 組込み手順・境界
- hosts.js: 同意済み合成ホストの安定した surface、明示登録IDを用意。Canvasと画像表示を区別し、別オリジン・プログラム実行領域は対象外。
- lens.js / studio.js: opt-in の data-lens-source に mount し、show/hide/select/set/lock/refresh/destroy。テーマ演出とscaleの違いを計測可能。CSS変形とミラーのみ。
- scout.js / scout2.js: 捕捉時の元操作が発火しない選択面と、別パネルの出典付き読取モデル。data-acw-hostと安定IDをvalidate。登録情報は人間向け表示と機械読取り共通。実行許可は別契約。要素欠損・重複・版不一致は停止。未取得はUNKNOWN。
- action.js: create のhost・read・mutate・permitsは明示の同意済み合成アダプターだけ。データ本体をUI文言から読み解かず、許可表は表示と分離。読取結果は限定したJSON状態。プレビューは固定状態と期待状態の差分記録。実行副作用は合成状態のみ。
- window2.js: 複数パネルと独立した表示状態、デスクトップのドラッグ・矢印と携帯での下部パネル。元の作業への復帰を優先。全画面API、OSのPiPとは別。
- presets: acw-lens-preset@2、preset/lens/windows。旧版や上限外を拒否。ユーザーは1〜20件保存、再読込み／読戻し、永続保証なし。ヘルプv1は help.schema.json と help.sample.json、実行時の規則は scout2.js。

Design Library提出候補：既存Draft #8 DS-0002の延長「効果は動くが操作対象は動かない」。Apple観察APR-001／独自のLens Studio／合成の許可対象入替／ブラウザー実測を別ラベルで扱う。採番・正本更新は未承認。新規台帳は作成しない。
