# GY/GZ Apple高速再開・フォーカス比較
2026-12-17 JST。CloudのChromium/WPE、実機・Safariではない。候補HEAD d6f4d2b043878433e4c2e756fca328a88522f3d1、tree 7c3bbe9a0ade19a61c0f47a429be6e7f765f1765 を新規git取得して直接照合。固定V10との差は AppleEarlyEraExhibitRoom.tsx の useLayoutEffect と初回の同期的な可視性判定のみ。固定ソースを無変更で扱った。

前回の独立原報告（今回分に加算しない）では、候補によってopacity 1かつ非inertまで到達しても、動き軽減後の最初のTabがAppleへ着地したのはChromium 8/8、WPE 0/8（8/8 Macintosh側）。

今回の合成対照：Chromium／WPE × 390px × 動き軽減あり／なし × 4方式 × 各4反復、64トレース。同じ DOM で動作順や条件だけを変更。
- inertが残る：両エンジンでAppleをスキップ。各8/8。
- 表示と入力準備の原子的切替：両エンジンで第一TabがApple。各8/8。
- 直接フォーカス：再開直後Appleへ移ったが、その次のTabはMacintosh。各8/8。再開時フォーカスとその次の探索先を別判定する。
- tabindex=-1：非inertで可視でも第一TabはAppleをスキップ。各8/8。意図した文書順を変えずに診断対照として扱う。
初回に再利用ページでdocumentへの書き直しが初期化を壊す事象を分離し、独立ページ化した。合成モデルではエンジン固有差を再現しておらず、製品の根因・候補採用はUNKNOWN/HOLD。

固定候補の製品ビルドによる新規検査：Next 16.2.6の独立ビルド、loopback、Enter開→閉→再開→状態採取→ネイティブTab。390/1280px、各4反復、動き軽減。16/16のTab直前で opacity 1、inert=false、data-input-ready=true。Chromium Apple 2/8、Macintosh 6/8（Apple到達は両件とも390px）。WPE Apple 0/8、Macintosh 8/8。旧Chromium 8/8はこの新しい計測手順では再現しなかった。タイミング条件の違う系列として扱い、計測スナップショットが挙動に影響し得る。前回値と合算しない。focus/blur/focusin/focusoutとキー・表示イベントをProduct-Focus-Traces.jsonに保持。既存受入HOLD。Macintosh物理12試行や公式CIの代替ではない。
