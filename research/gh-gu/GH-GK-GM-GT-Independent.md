# GH / GK / GM / GT — 第11次・独立確認
2026-12-16 JST。取得・確認担当：独立監査（Work Cloud）。GitHub・Driveの認可済み連携（読取り）、Cloud ChromeでGoogle Oneを参照、Git 2.56.1・Node 24.24.0で隔離させた対象版の登録実データを再計算。Windows実機・本人用の原ZIPの別担当取得や、EAM現用台帳の更新は本担当では行わない。連携先の非公開ID・資格・実効権限の実値・原ファイルは収録しない。

## GH 原証拠・規約適合
- [依頼 LM-ER44-20261214](https://github.com/tetsujisugimori-coder/git-preservation-gate/issues/46#issuecomment-7698777881)・[前回状態](https://github.com/tetsujisugimori-coder/git-preservation-gate/issues/46#issuecomment-7732202455)を直接読戻し。依頼記録は正式受領票ではない。
- 親担当のギャラリア検査は取得経路44記録、SHA-256 44/44、distinct原物43（既報の一括ログ37＋Artifact 6、追加の経路記録は同一バイトのログを別経路から取得したもの）。これは親担当からの結果伝達であり、この担当が44原物を受け取って再検証した意味ではない。独立保存先から直接再取得も別工程。
- GPG v0.5.0と [GPG-CI-LOG-ACQUISITION v1.0.0](https://github.com/tetsujisugimori-coder/git-preservation-gate/blob/2142ba7f5b03d105547d63f206b7d885c83cc3ff/docs/operations/EAM-25-Acquisition-Standard.md) の現main blob一致。[#74の発効記録](https://github.com/tetsujisugimori-coder/git-preservation-gate/issues/31#issuecomment-7694393479)は2026-12-14 18:48:14 JST。発効日以前に取得した原ZIPは、元来歴を保持したまま現在の保存適格性を審査する。発効後の取得標準を過去の実施に遡及PASSとしない。
- [認定 #002](https://github.com/tetsujisugimori-coder/git-preservation-gate/blob/main/docs/operations/es-drive-long-retention-002-20261213.md) は [#64](https://github.com/tetsujisugimori-coder/git-preservation-gate/pull/64) の統合（2026-12-13 07:15:48 JST）から2027-12-31 23:59:59 JSTまで。指定の非共有・所有者管理領域、分類確定済み非機密一般CI、認可の新規保存・直接取得・復元のみ。最新の接続で同名領域一意、親から直接読み戻しで非共有メタデータ、現資格で一覧可。明示 permission 一覧は返らず、独立資格アクセスやこの案件の新規保存権限の実試行は未施行。規約上、変更や異常がない条件で登録済みの共通確認を再利用可。既存状態変更は行わない。全46直下項目を最終ページまで名前照合し、LM-ER44の新規証拠・受領票を識別できなかった（ダイジェスト検索／他フォルダーの不存在証明ではない）。
- 認定 #001 は Run 48236119348 の既存3点専用。Driveから現在の3ファイルの存在、各既報サイズ（1,147,201／769,248／111,152 B）、非共有メタデータを確認。2027-12-31まで保持する既存認定を維持。本担当はバイト再取得なし。既存の別担当再取得CRC60/60は既報。Artifact 16253040410／16252995024 のGitHub側失効予定はそれぞれ12月16日14:31:06／14:31:07 JST。旧のLibrary由来31メンバー原ログと、その後GitHubから取得した4メンバー版は別。同一Runだけで上書きしない。
- #104特設 Run 48985816927 Artifact 16621463605 は GitHub公式メタデータ 2420672 B、SHA-256 352ade95c92bac142730816d720d5b052fa180823b7bc2cb703f6316b33d1da1、2026-12-19 23:35:07 JST失効予定（照会時点未失効）。44記録の内外は親担当の原票で照合する。Mac Run 49111451601 attempt 1 は [当時の記録](https://github.com/tetsujisugimori-coder/Loading-museum/issues/107#issuecomment-7672733622) で 37,100 B、SHA-256 e150a4c74dd95c6a59478d4dc12f47114e298bf97cd9ccb46c312914bf0347d2、別担当再取得・CRC一致。今回のArtifact一覧は空で、一括ログZIPの期限・現在取得可否とは別。
- 最新の共用容量：Drive連携非提供、Google Oneのクラウドブラウザーは未認証のサインイン画面まで。認定票は追加計画時の容量観測を要求（Google Oneの70/85/95%と中央管理方針、丸め・追加予定量、保持を適用）。過去容量で現在PASSとしない。Owner操作が必要なら当該画面で使用量と上限を読み、公開側は実値・個人情報を載せず足否だけ記録する。
- 一括Run・attemptログZIP、ジョブの原ログ、Artifact ZIP、本文、実checkout記録は別型。ログ37件は各Run/attempt・実checkout HEAD/tree（ハーネスHEADと分離）・出所・サイズ/ハッシュ/CRC・期限・分類を個票として確定すれば #002 候補。Artifact6件は配布原ZIPの公式経路、各内部コンテンツ・機密性・実ユーザー画像や個人情報・権利・適用契約を別審査。ZIPがテスト出力であるという名前だけではGENERAL_CI確定不可。画像や失敗本文の断片は公開報告へ転記しない。最終状態は **新規正式保全HOLD／本担当でEAM正式受領0**。残る必須条件は個票照合、容量、認可経路、認定適合、保存後の独立直接再取得と照合、受領票・復元参照。未認定のローカル一時退避は不変に保持する。
- GitHubの正規ZIP配布期限が過ぎても、真正性が確認済みの旧退避バイトを別物へ取り替えない。期限不明を推定で埋めず、提供者保持期限と認定保存後の運用保持を分離。

## GK 既存四便の受入
全対象は GitHub直接読戻しで open・Draft。#101と#102は現在のPRベースはmain、展示適用上の論理順序として#101→#102。Git親を直列と断定しない。#103のベース#102、#104のベース#103、#121のベース#104、#123のベース#121。実機合格・原証拠・最終受入・統合・公開を別判定。

|PR|担当／役割|固定HEAD|tree|既存CI・独立・保全|
|---|---|---|---|---|
|#101|Alto／BitBLT|7ce881c5e129a50b94df08c6ec35e229cb23122a|128f3ddb95b61a4408951b0993ed2e6c3057bc29|現commitで16 successを直接再取得、69/69ジョブ・対象操作12/12は既報。実機原票と個票保全の受入は未成立|
|#102|BBS ANSI|c10bf2ee46ec794d84e570918f3027e8b9893e4f|85e1f1492a6ad9d2a4eccb0ed0ef1667e02bc668|現commitで16 successを直接再取得、69/69・対象操作12/12は既報。同上|
|#103|Apple I／II|d4c991da206aba05436f9fa42560c408da1e7dd8|a30cafe8b23a8d3950dfde30e616d2f331d8e537|特設ハーネスの対象固定checkout評価8/8は既報、Run48236119348当時のApple Artifact保存。初回表示・第10次Aのフォーカス残件、物理iPhone別|
|#104|Macintosh|35b295138f977bdb40b4cd5d6c493c560afb431d|6b9b8f147829d1bf27b2706f41642b017f6bf201|特設Run48985816927成功、主要8/8＋追加16/16は既報。初回ハーネス失敗保持・物理入力別|
|#121|BBS監査|3be6d1a20aca20005ce82bf1e8345a1b479ff9cb|955b166a07561885fa495fc0c5d6ada0cc107c|固定された2つの説明データだけを許容、対照8/8は既報。監査単体の採用は正式保全と分離|
|#123|Macintosh限定修正|b9ce5f5462594a45d1e9ff7784ebed22bbc84ace|0532e6d1d9cd20a80355edec9857b256a6237cf0|別ハーネスRun49111451601 attempt 1成功、Linux WebKit旧10/48→候補48/48・追加16/16、Windows実ブラウザー既報と今回の物理マウス/iPhone試験は別|

#103/#104/#121/#123の現PR HEADに直接紐づくRunはconnector結果0。別固定ハーネスのCIの存在・実checkout評価は「CI未実施」に読み替えない。根拠：[合成・CI・Drive既報](https://github.com/tetsujisugimori-coder/Loading-museum/issues/107#issuecomment-7653423340)、[DN〜ECの原記録](https://github.com/tetsujisugimori-coder/Loading-museum/issues/107#issuecomment-7672733622)。

最新main c7ab36abb2654866eb34b8ee6d2e0623bdd37fb9 ／ 1f8538086da8bfd57437d420ed1d5eb4d9155d85 と第10次A 1065917baedecbd23e8bdb73333100c9c8381f66 ／ 999e760ca1ff7127b401bea5450ead1f949dfc00 の登録源をNode VMでcommitごとに読込み。どちらも13室・298固有展示・BBS12作品、298 ID/URL/分類/順序が一致。実データ源の回帰であり全展示の全操作を指さない。初回TypeScript package依存エラーのためNode標準の型消去を用いた再実行で成功。

## GM 分類棚卸し
GitHub専用検索結果で open PR 29／open Issue 42、先行母数と一致。全71件の分類・処置案を添付JSONに保持。#88 Stage C HOLD維持、閉鎖・一括マージ・削除なし。#132は技術移管済みでも削除対象にしない。過去研究および後継の紐付けは提案。

## GT #44 依存関係・防御的見直し
mainと第10次Aのlockfile差分なし。固定実値 Next 16.2.6、Vitest 3.2.4、間接Tinypool 1.1.1。公開サイト用の設定は静的export。固定mainのアプリから `next/og`・ImageResponse の参照を検索し該当なし。現在のGoogle/GitHubの到達可能性や第三者利用経路の不在を保証しない。Nextの [公式情報](https://github.com/vercel/next.js/security/advisories/GHSA-vcvr-r3jv-pc5j) は対象機能を使うアプリへの注意として別件に分類。Tinypoolは [アドバイザリ1](https://github.com/advisories/GHSA-5gmw-xhrv-c9v3) と [アドバイザリ2](https://github.com/advisories/GHSA-85c8-ppgw-ccpr) の対象版で、開発・試験側にある。互換性が確認できる別PRで、公式に修正済みの安定系への更新、推移依存解決、固定テストの回帰を実施候補。開発時の未確認露出を製品本番の再現と記さず、攻撃再現・依存置換は行わない。展示の研究差分には混ぜない。

