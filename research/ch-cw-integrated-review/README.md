# Loading Museum CH–CW

統合確認室の研究用ソース。既存配信に組み込む前に、単体版と実動作版で試せます。Selection、Progress、保存状態、共通故障対照は `parts/` にあります。歴史展示の固定ソースは共通ポータルの catalog から取得します。

- 単体版: `python3 build.py standalone integrated-review.html`
- 実動作版: リポジトリーのルートから `docs/iphone-test-portal/README.md` の手順に従い、`node tools/iphone-portal/build.mjs` で共通試験ポータルを生成します。生成した `dist`、`tools/iphone-portal/serve.py` と `tools/iphone-portal/windows/` の起動CMDを同じ一時ディレクトリーに置きます。`python3 pack.py そのディレクトリー runtime Loading-Museum-CH-CW-Windows.zip` を実行すると、二つの実動作サーバーとアセットを同梱できます。Windowsでは展開後に同梱の案内を参照してください。
- 所有者限定版を再生成する場合、`build.py` と `pack.py` の `--owner-portal` へ既存の所有者限定URLを渡せます。指定がなければ案内だけを表示します。
- 正常・故障対照: 故障実験室で合成対照と実画面照合を実行できます。`browser-smoke.cjs` はPlaywrightを使い、単体版、実動作版と出力JSONの3引数を受け取ります。
- 実機: 固定版から開始し、旧版の確定済み試行と分離します。原票は所有者指定の保存先に保存します。
- 先行Selectionの復元: #119の1コミット目はBR〜CG bundleの最終treeと同一です。元コミットの識別子はPR本文を参照してください。

公開・正式受入の状態、実機試験の判定、保全の適用範囲はGitHubの関連IssueとPRを確認してください。
