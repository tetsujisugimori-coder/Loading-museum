# U | 待つと、ひらく。 / Spring-loaded Folders

## 使う
`index.html` をブラウザーで開く（サーバー不要。index.html と state.js を同じフォルダーに置く）。Windows PCでは「展示原稿.txt を持つ」を左押ししたまま「制作室」で待機し、次に「草稿」で待機する。開いただけでは移動しないので、下の「草稿に置く」で離して確定する。対象外で離すと取り消し。タップ・キーボードでは「持つ」を選び、フォルダーを順に選択して明示的に置く。Escで取消、Backspaceまたはパンくずで階層を戻す。動き軽減は時間条件を変えず、目印の時間アニメーションだけを停止する。すべて合成データで、実ファイルへのアクセスはない。

## 史料から確かめた範囲
- [Apple Computer, Inc., Apple Directions, June 1997, p. 3](https://www.savagetaylor.com/wp-content/uploads/documents/Apple_Directions/Apple_Directions_1997/Apple_Directions_06-97.pdf#page=3)：Mac OS 8 の Finder で、単一ドラッグで深い階層にドロップする機能として説明した同時代の開発者向け一次資料。
- [同誌 October 1997, p. 2](https://www.savagetaylor.com/wp-content/uploads/documents/Apple_Directions/Apple_Directions_1997/Apple_Directions_10-97.pdf#page=2)：ファイルを重ねた場所でフォルダーが開くことを説明。
- [Apple Mac Help: Change Pointer Control settings for accessibility](https://support.apple.com/en-bn/guide/mac-help/unac899/mac)：現代macOSにもフォルダーに重ねて待つ操作と待機設定がある。
- Appleの1997年6月資料があっても、試作を含む絶対的な初出、初期製品での既定秒数、原機の取消・復帰・ウインドウ挙動の全仕様までは証明しない。秒数（300/650/1100 ms）、画面構成、操作の選択肢は現代Web用。実機エミュレーションと称さない。

## 試験
- `node --test state.test.cjs`：取消・再開・対象変更が起きても制御済みタイマーの世代と所有階層を照合。故障対照ではクリアが効かない外部タイマーを用い、古いコールバックを強制的に呼ぶ。正常開閉、対象切替、取消・再開、親復帰、待機秒数変更、直接ドロップを合計7件。
- `python browser.py`：PlaywrightとChromiumが必要。任意の実行ファイルは `SPRING_CHROMIUM=/path/to/chromium`。WebKitは `SPRING_WPE=/path/to/launcher`。Chromium/WPEともに、二階層移動と確定、Esc取消、キー操作、対象外ドロップ、390pxタップ・横溢れなしの各5件。クロスブラウザー減速対照で、WPEの取消後に発生したクリックで原稿保持が再開する再現を観測し、古いポインター操作由来のクリックだけを抑止して同じ試験で修正確認。
- 画面は該当ブラウザー自動操作の実キャプチャ。物理iPhone、VoiceOver、正式CI、正式受入は未実施。既存展・ID・URLは変更なし。Loading MuseumのIssue #90向けの独立試作。

## Z〜AL / AF 操作比較

「待って開く」は既存ドラッグと3種類の展示用時間を維持。「選んで開く」は持つ→開く→置くの明示操作を同じ階層・ファイルで比較し、待機は使いません。設定変更時に持ち運び中なら取消します。「待機バーの動き」OFFは進行中の目印を静止させ、待機時間・結果は変えません。OSの動き軽減を優先します。待機型は深い階層への連続移動、明示型は誤って階層を開きたくない用途に向きますが、利用者比較試験は未実施です。
