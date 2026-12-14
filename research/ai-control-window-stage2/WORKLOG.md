# 実行・担当・利用範囲
2026-12-14 JST・Dot Cloud Linux 6.18.64。八兵衛が受入条件・実装統合・ブラウザー試験・GitHub/納品担当。Windowsギャラリアは接続一覧でoffline、実機は利用しなかった。
- 第1次監査担当：GitHub連携でPR #127の固定SHA、所有者のレビュー、Design Library、中央保全適用と関連Issueを読取り。
- 光学担当：CSS拡大・クリップの中心域調整とプリセット、非採用光学方式を設計。読取り作業域からコード案を八兵衛へ。統合後の実試験は八兵衛。
- スカウター担当：共通ヘルプの検証器・読み取り専用実装とNode DOMスタブ12確認。読取り作業域のため素材を委任で引渡し。
- ホスト担当：8場面への拡張案・Safariチェック票。読取り環境。実際の埋込みと二端末を同一視しない。
- 独立技術審査担当：同一クラウドの独立Node 24でアクション契約。対象と操作の不一致のREDを再現し修正後15/15。同担当は読取り専用制約により実ブラウザー起動未成立。統合Chromium／WPEの原票は親担当。
- 実行版：Git 2.56.1、Node 24.24.0、Python 3.12.16、Chromium 141.0.7390.0、WPE WebKit 26.5、Playwright Python 1.62.0。固定SHA・時刻は個別原票。Stage 1 から本番コード/依存/workflow変更なし。

再開：付属の差分bundleには第1次固定コミット 1c928bfac6e5051e8d944bfe91940c079523259f が前提。公開GitHubから固定版を取得し、bundle verify → fetch → Git fsck --full --strict → 固定HEAD/treeを受領票と照合。HTML単体にGit不要。python -B build2.py で再生成、check.py <chromium|webkit> <対応バイナリのパス>。measure.pyはChromiumの短い合成負荷参考。合成HTMLをfileで開く。serve-test.py --loopback-smoke はローカルのHTTP検査。物理試験は iPhone-Test.md。CIが必要になった場合は原物取得・容量・認定先付きの許可を先に照合。
