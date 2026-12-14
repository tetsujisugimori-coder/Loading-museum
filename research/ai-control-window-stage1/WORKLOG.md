# 作業・再開・判定の記録
2026-12-14 JST、Dot Cloud Linux 6.18.64。実行：八兵衛、委任された別担当5系統。別指示のあった環境も含め、Galleria/Windows/iPhoneは今回の開発・試験に使用していない。

| JST | 担当 | 環境・ツールと役割 |
| --- | --- | --- |
| 11:16–11:19 | 資産・規約調査担当 | GitHub連携・Git object、Loading基点、#108/109/124/125/126、VPL #15/#16、IUM #140、CI起動条件を確認 |
| 11:17–11:19 | 光学とスカウター各担当 | Dot Cloudの読取専用作業域からJS案を引渡し。八兵衛が書込可能な作業域で組込み・縛りを確認 |
| 11:17–11:19 | 研究ホスト担当 | 別作業域、Git 2.56.1、Node 24.24.0、Python 3.12.16。合成ホストA/B、iPhone試験票、Chromium/WPEの84確認 |
| 11:17–11:22 | 八兵衛 | 統合、小窓・設定UI、試験と配布。Python 3.12.16、Node 24.24.0、Git 2.56.1。主画面および別入口は同じソースから生成 |
| 11:19–11:22 | 独立審査 | 実装未関与。別作業域、Playwright 1.62.0・Chromium 141.0.7390.0・WPE WebKit 26.5・同一クラウド。別物理機の独立性は未検証 |
| 11:21– | 八兵衛 | Loading基点のローカル回帰、GitHub隔離レビュー、Libraryへの受渡し、別担当による直接再取得 |

基点 HEAD `c7ab36abb2654866eb34b8ee6d2e0623bdd37fb9` / tree `1f8538086da8bfd57437d420ed1d5eb4d9155d85`。既存商品ツリー、ワークフロー、依存関係、権限は変更しない。最終HEAD/treeと配布SHAは外部受領票、GitHub提出記録、再開用bundleで照合。第三者素材なし。本番公開なし。

## 再実行
- `python -B build.py` → 主HTML/ホストBを再生成、SHAを比較。
- `python -B review.py AI-Control-Window.html --engine chromium --binary <chromium>`、WebKitも同様（同じファイルを実ブラウザーでテスト）。`ACW_ENGINE=webkit ACW_BROWSER=<webkit-launcher> python -B extra-check.py`。
- `python -B module_probe.py <chromium>`、`python -B load-probe.py AI-Control-Window.html <chromium>`。後者は合成ポインターによる診断であって負荷保証ではない。
- 本体は `npm ci` と `npm test`、研究のみなら不要。Draftの比較先はmainではない。mainに向けた正式CIはArtifact/cache、新規原ログ、認可済み保全先の照合後に別工程とする。
- 配布bundleを別作業域で clone → `git fsck --full --strict` → HEAD/tree再確認。失敗ログを削除・成功ログで置換しない。
