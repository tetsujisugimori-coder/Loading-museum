# Loading Museum ED〜EQ：EF〜EL 独立読戻し

2026-12-14 20:25 JST、別担当。Dot Cloud（Linux 6.18.64）、GitHub Connector、Playwright／Chromium 141.0.7390.0 と WPE WebKit 26.5。別物理機、別認証またはiPhone試験ではない。

|PR|HEAD|tree|Base／役割|
|---|---|---|---|
|101|7ce881c5e129a50b94df08c6ec35e229cb23122a|128f3ddb95b61a4408951b0993ed2e6c3057bc29|main／Alto|
|102|c10bf2ee46ec794d84e570918f3027e8b9893e4f|85e1f1492a6ad9d2a4eccb0ed0ef1667e02bc668|main／#101修正版を含む BBS・ANSI|
|103|d4c991da206aba05436f9fa42560c408da1e7dd8|a30cafe8b23a8d3950dfde30e616d2f331d8e537|#102／Apple|
|104|35b295138f977bdb40b4cd5d6c493c560afb431d|旧PR本文のtreeは以前HEADの値につき未転用|#103／Macintoshガイド|
|121|3be6d1a20aca20005ce82bf1e8345a1b479ff9cb|955b166a07561885fa495fc0c7c5d6ada0cc107c|#104／監査例外の局所追補|
|123|b9ce5f5462594a45d1e9ff7784ebed22bbc84ace|0532e6d1d9cd20a80355edec9857b256a6237cf0|#121／Macintosh先頭3展示の配置修正|
|122|fda47fbf0f4f64e1898bff5648b014ecfccdc9c8|92a5dd9f7562d0d120102e850d6d4260b5890b33|別系列・研究専用|

全7件は開いたDraft、未マージ。GitHubのmergeable=trueは受入・統合後回帰を意味しない。論理順は #101→#102→#103→#104→#121→#123。ただし #102 は #101 の修正版を含む main 基準。#101/#102 を独立差分と仮定せず、採用時の実diffで重複除去。#122を製品ゲートに含めない。新しい統合コミットは作成していない。13室・298固有展示・BBS12件は前工程の監査値であり、今回全数再検査はしていない。

## 正式CIの対応
[Run 49111451601](https://github.com/tetsujisugimori-coder/Loading-museum/actions/runs/49111451601) attempt 1、push、ci/dnec-macintosh-20261213、ハーネスHEAD 420dc7efbd9a76c04a743c46382145f3ded8348c、verify-macintosh-dnec.yml、job 151071940638 成功。GitHub Connectorの展開済みジョブログから実checkoutとtree検査、旧WebKit 10/48・修正48/48、追加Chromium/WebKit16/16を確認。ジョブログ本文は原ZIPの代わりではない。GitHub Run成果物APIは0件（原ログZIPとは別）。原ログZIP37,100 Bの過去取得は[#107 DN〜EC](https://github.com/tetsujisugimori-coder/Loading-museum/issues/107#issuecomment-7672733622)を参照し、ここでは新規取得なし。Chrome初回ロードタイムアウト1件とApple即時可視判定の失敗は別残件。再試行成功は元の失敗を取り消さない。WebKit本体の原因未確定。

## #122限定確認
GitHubから固定HTMLを再取得し、Git blob e74139a4298f2c23e2daabb1d672b725380c7db3 を照合。Chromium／WPE WebKitで各320/375/1280 px。6条件の全てで12軸、6層、11進捗対照と追加故障11件を表示。全進捗選択のprogrammatic changeイベントを確認。横はみ出し・JS例外なし。Chromiumはoffline context。WPEはoffline flagとfile://併用が内部エラーだったためローカルfile://の通常コンテキストのみ、オフライン代替の成立とはしない。Windows実機・iPhone・正式CI未実施。試験表はPR122-browser-readback.txt。#123の新規実ブラウザー比較は未実施、既存正式CIを再利用。

## DN試験入口
#122の research/cx-dm/ui/pack-portal.py の契約 dnec-mac-first-v1 を参照。#121修正前と#123修正候補の各版でDN01・DN02を各3回、合計12。試行ごとに開き直す。DN01: 前面窓のタイトル中央を斜めに動かす。離す前に点線、離した後に窓移動。DN02: 「ウィンドウ操作」へスクロール、前面窓左上を一度タップ。前面窓が消え残る窓が前面。再試行は別、別要素への誤配信はFAIL。DN03は補足で12に含めない。既存Windows ZIPの START-LOADING-MUSEUM-LAN.cmd を利用する場合、Python3.10+、家庭内同一Wi-Fi・PCのRFC1918 IPv4、port 8765、配信内容のSHA manifestを起動時確認。--preparation は物理試験用のバイト確認で、ブラウザーの受入票まで要求しない。試験後Ctrl+C。物理試験・正式保全が未成立のため正式受入／マージ／公開HOLD。
