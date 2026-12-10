# Macintosh #104 — Z/AA 狭幅のドラッグ開始と点線プレビュー

対象は旧 `9716db190532b0cf437d5ee2bfa54c3ca6ce972c` / tree `abc5183e3b9b7aa20677fbff51904bdb574f7e70` と、その単一の局所CSS修正。旧正式 [Run 48236119348](https://github.com/tetsujisugimori-coder/Loading-museum/actions/runs/48236119348) の 7/8 と原物には手を加えない。

## Z：何がずれたか

旧版の正式試験器（`ebd221f39861006dfa447a1c12bf6affa0fcd35e`、`tools/fixed-historical-audit/guide.mjs`）をローカル静的exportへ向け、WPE WebKitの幅390・通常モーションで点線が出ず待機が失敗することを再現。390・動き軽減および1280の両モーションは成功した。操作は、キーボードで部屋を開き、計算機を前面化し右へ一段移動し、そのタイトル文字領域の中央を押して動かす、という旧正式条件のまま。

詳細計測を入れた不成功試行では、Playwrightが取得したタイトル上端の推定値は422.17 CSS px、予定押下位置は(232.73, 429.67)。イベント時の実測タイトル上端は279.45 CSS px（約143 px差）。`pointermove` 配送先はタイトル文字のままだったが、その時のDOMヒットテストと続く `pointerdown` の配送先はいずれも外側の `.macWindowLesson`。タイトル受信なし、キャプチャなし、点線なし。押下時の `scrollY=11434`。DPR、viewport、DOM経路、対象・祖先の矩形とCSSも同じ試行で記録した。座標補正は加えていない。

- 旧DOMで、Macintoshパネルの `grid-template-rows` 補間だけを取り除く着手前比較（フェード・表示切替は残す）は未計測モード3/3成功。旧版の未計測再試行は同条件で2/3不成功（1成功）。`overflow-anchor:none` 単独、対象記事の `content-visibility:visible` 単独では不成功。全記事の `content-visibility` を無効化した比較と、内側のクリップを解除した比較でも成功したが、影響範囲が広いので採用しなかった。
- 読取り用計測も結果を変え得る。詳細スタイル計測を差し込んだ旧版でも通った試行が一つあるため、その成功は修正の証拠にしない。修正の判定は無計測の旧版/新版を同じ正式試験器で対照する。
- 再現可能な近因は「部屋の展開・スクロール時にドラッグ対象の画面上の位置が変わり、押下がタイトルに届かない」。WebKit内部のヒットテスト、遠隔入力配送、スクロール・レイアウト同期の責任割合は未確定。物理iPhone Safariでの再現、ネイティブタッチの取消配送、座標変換の一般的不具合は未立証。

## AA：局所修正と対照

Macintoshのパネルだけ、開閉でグリッド高さを補間しない。開くと幾何が即座に確定し、通常モーションの不透明度によるフェードは維持する。他室の開閉・Macのドラッグ開始/確定/取消のコードは変更していない。WebKit特例、試験器の押下位置補正、待機延長は未導入。

固定exportをローカルで配信し、同じ旧正式試験器をRED/GREENへ使う。追加試験は `scripts/verify-macintosh-window-browser.mjs`。Node 24 / Linux、Chromium・WPE WebKitを使う。環境変数 `PW_MODULE` はPlaywrightの `index.mjs`、`LM_CHROMIUM` と `LM_WEBKIT` は任意の実行ファイル指定。別シェルで `node scripts/serve-static-export.mjs out` を開始し、表示されたURLと出力先を渡す。

追加試験はタイトル移動・拡大・前後関係・開閉・未確定時の点線の可視性と破線CSS・Escapeで確定矩形不変・キーボード・狭幅/動き軽減・携帯幅の代替タップを確認する。`pointercancel` と `pagehide` は試験器による合成イベントであり、ネイティブSafari配送や物理iPhoneの合格ではない。変更はGitHub Actions起動・審査・保全・公開の根拠とは別。


### 実測（Work Cloud、Z/AA実装担当）

- Debian 13.7、Node 24.22.3、Next 16.2.6、Playwright 1.56.1（既存ローカルランナー）、Chromium 141.0.7390.0、WPE WebKit 26.0表示（Playwright build 2336）。旧正式CIの Playwright 1.62.1 / Nobleとは異なる。
- 同じ旧正式試験器のローカル実行：旧7/8（WPE 390通常のみFAIL）、新版8/8。追加試験：両ブラウザー・375/390/414/1280 px・通常/軽減 全16条件、合計144チェック。Chromiumでの旧版幅境界375/390/414/1280も通常/軽減で8/8だった。
- 方法の独立性：旧正式試験器の成功判定はタイトル座標の読出しではなく、押下と移動後にユーザーが見る点線が現れ、取消後に確定位置が変わらないこと。追加試験もプレビュー・確定窓・説明表示を別々に観測。制作担当によるローカル確認であり、別担当の独立審査、正式CI、長期保全、物理iPhone試験は別判定。
- Macintosh状態Node 5/5、Macintosh選択および歴史展示Vitest 7/7、追加試験器ESLintは警告・エラーなし。
