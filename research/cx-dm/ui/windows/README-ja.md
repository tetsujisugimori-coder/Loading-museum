# Loading Museum DN〜EC Windows確認用

- 研究室のみを見る場合は `web/research.html` を直接開く。
- Windowsの共通試験は `START-LOADING-MUSEUM.cmd` を起動し、表示されたURLを開く。Python 3.10以降を使用する。
- iPhoneで確認する場合はPCとiPhoneを家庭内の同じWi-Fiにつなぐ。`START-LOADING-MUSEUM-LAN.cmd` を起動し、`ipconfig` で調べたPCの家庭内IPv4を入力する。表示されたURLをSafariで開く。
- ポータルで対象と試行を選び、「展示を開く」で操作する。Safariの戻る操作から結果を記録し、JSONを出力する。未実施の試行は `NOT_TESTED` のままにする。
- 試験後はサーバーのウィンドウで Ctrl+C を押す。

配信対象はこのZIP内の静的な研究・展示データ。起動時に展示ごとのファイルを SHA-256 照合する。物理実機、正式CI、正式受入の結果は各試験票で扱う。
