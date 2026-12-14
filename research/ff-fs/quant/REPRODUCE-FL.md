# FL試験を再実行する
試験環境：Node 24.24.0、Python 3.12.16、Playwright 1.56.1、Chromium 141.0.7390.0、WPE WebKit 26.0。物理iPhone SafariやWindowsの結果ではない。

納品物の実測原票を上書きしないよう新しいフォルダに FL-run.cjs、FL-report.py、Loading-ER-FE.html を複製。Playwrightのモジュールと対応するブラウザーを別途用意します。モジュールが通常のnode解決経路にないなら PLAYWRIGHT_MODULE、実行ファイルが自動検出されないなら CHROMIUM_PATH、WPE_PATH に各環境の絶対パスを指定します。値はマシンごとに異なり、パッケージには同梱していません。
    
    PLAYWRIGHT_MODULE=/path/to/playwright \
    CHROMIUM_PATH=/path/to/chromium \
    WPE_PATH=/path/to/minibrowser-wpe/MiniBrowser \
    node FL-run.cjs
    python3 FL-report.py

固定ソースSHAの不一致は起動拒否。失敗・欠測を除外せず原票に書き、期待件数未達では集計処理を停止。タイミングはブラウザー実装や実行環境によって変わるため、別環境で採った値を既存の実測に追記して混ぜない。旧SHA-256の固定版と区間計測用ソースも混ぜない。
