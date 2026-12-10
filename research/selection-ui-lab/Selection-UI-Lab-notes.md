# Selection UI Lab / R・V

- 発行状態：開発候補。実験画面をそのまま開ける単独HTML。展開やPythonは不要です。ネットワーク要求、外部素材、保存・送信なし。
- F由来：本人Libraryの `Loading-Museum-FGH.html`（12,752 B、SHA-256 `67a1bd6d0bfa049349608713d3de7e0585be5ddb4a70546615c6acbcb9f3d59f`）。複数選択の準備と排他選択の受取り、標準型・発展型・実験型、アニメーションよりアクセシビリティを優先する方針を継承。旧作は書換えず、G/Hとは分離しています。
- R：同じDOMと選択値を使って四角・丸をCSSで切替えます。見た目は状態を持ちません。キーボードの矢印による排他選択、Spaceによるネイティブ操作、表示と状態の一致を確認しています。
- V：一括操作の未選択・部分選択・全選択を実装しました。一部→一括ボタンで全件、全件→一括ボタンで解除。「一部」だけを復帰する別履歴は作りません。一括欄には提出名を付けず、送信する値は項目本体から得ます。この設計はフィルターや行選択にも再利用できます。Fには全選択・部分状態がありません。全公開台帳との重複判断は別途必要。新規展示数として加算していません。
- 参考：[W3C WAI APG Checkbox Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/checkbox/)、[Radio Group Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/radio/)。APGの比較対象は操作パターンであり、画面デザインではありません。
- 試験：Work Cloud Linux、Playwright、Chromium/WPE WebKit各PC幅1280/携帯幅390。独立期待値はHTML FormDataの具体的な列とネイティブの checked/indeterminate。故障対照で項目名を意図的に壊して検出し、その後元に戻します。モバイルはタッチエミュレーション。物理iPhone、VoiceOver、実ユーザーの誤認率、正式CI・公開は未検証。
- 再実行：PythonのPlaywrightを使い `python test-selection.py --chromium PATH --webkit PATH`。Chromiumだけの場合は `--webkit` を省略できます。試験の成果物を既存配信に取り込んでいません。

## 重複の確認（固定main `c7ab36abb2654866eb34b8ee6d2e0623bdd37fb9` / tree `1f8538086da8bfd57437d420ed1d5eb4d9155d85`）

- Phase 5-A の Multi-Select Chips は検索・上限・個別解除、Editable Data Table は行選択と編集、Tree View は階層操作。Phase 4-A の Search Suggestions は候補からの決定、Sliding Tabs は移動と帯の追従。今回の「同一状態の表示比較」や「未・部分・全の一括状態」は、それらの主題ではありません。
- DOM11 のまとめて選択は `querySelectorAll` による偶数表示の教材であり、利用者が選択する一括欄ではありません。mainの `app` と `public` を `indeterminate / 部分選択 / 一括選択 / 全件選択` 等で検索し、一致なし。語句検索と近接候補の照合であり、未公開ブランチも含めた全件レビューは未実施。
- 最終自己確認：Chromium PC13・携帯13、WPE WebKit PC12・携帯13、計51/51。故障対照4/4検出。Chromium PCに強制色を適用するとOSの入力表示に戻ることを1件確認。2ブラウザーの携帯幅は実タップ入力をエミュレーションで1件ずつ確認。

## Z〜AL / AE 横並び比較

比較欄の3案は入力欄を複製せず、同じ checked 状態を読むだけ。選択ルールの表示を見本だけで隠せます。案を切り替えるときの操作学習と、同時に見たときの形の手がかりを別々に観察できます。標準型を汎用フォームの採用候補とし、発展型は完了が中心のリスト、実験型は形の慣習を確認する教材に限定します。実利用者の誤操作率やVoiceOverの読み上げは未計測です。
