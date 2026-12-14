# iPhone Safari 確認票 (第2次)
**物理実機 NOT_TESTED。** 添付HTMLプレビュー、Safari、WPE WebKit、Playwright WebKitを区別。共通票は [IUM #120](https://github.com/tetsujisugimori-coder/intelligence-ui-museum/issues/120)、[#122](https://github.com/tetsujisugimori-coder/intelligence-ui-museum/issues/122)、[Loading #107](https://github.com/tetsujisugimori-coder/Loading-museum/issues/107) を参照。

添付プレビューに「操作部分が起動していません」が残る場合は右上×でチャットへ戻る。Windows単独なら展開後 START-CHECK.cmd。Safari試験は、信頼できる家庭内Wi-Fi上のWindows PCで START-SAFARI-TEST.cmd（Python 3、pyランチャー）を開き、Windows PCの家庭内Wi-FiのプライベートIPv4を指定。表示されたアドレスをiPhone Safariの新しいタブで開き、終了後はそのタブを閉じ、サーバーをCtrl+Cで停止。Firewall、証明書、ルーター等を変更せず、通らなければBLOCKED。公衆Wi-Fi／トンネル／インターネット／実データに使わない。固定合成HTMLの読取のみ。家庭LAN・Safari実機、信頼済みHTTPSは未試験。

| # | 操作 | 期待・記録 |
|---|---|---|
| 01 | プレビューとSafariを個別に開く | 開き方、iOS/Safari版、起動状態 |
| 02 | 見本の中央を指で移動 | 拡大位置、端・セーフエリアの見切れ |
| 03 | 長押し→ドラッグ、ピンチ、縦横切替 | ズームとの干渉・画面の固着 |
| 04 | 見本内と外で縦スクロール | 見本の外は通常スクロール。内側の競合を記録 |
| 05 | ヘルプでUI設定の削除（模擬） | 説明だけ、回数0。通常で明示クリックは+1 |
| 06 | 模擬提案→承認→同ID入替→実行 | 停止。古い承認を再利用できない |
| 07 | 小窓を浮動・拡大、通常操作へ | 操作対象を遮り続けず復帰できる |
| 08 | 設定保存、再読込み、JSON不正値 | 一致、または保存不可を明示 |
| 09 | 文字拡大、動き軽減、VoiceOver | 実操作と案内を個別評価 |
