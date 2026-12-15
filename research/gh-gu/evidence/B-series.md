# 第11次 B系列 GN〜GS（隔離展示候補）

実装担当：八兵衛のB系列担当サブエージェント。委任元：八兵衛（統括）。Work Cloud (Linux 6.18.64, Node 24.24.0)。実行日時：2026-12-15 15:27〜15:31 UTC（12月16日 00:27〜00:31 JST）。実行識別子：各JSONLのUTC・対象ファイルのSHA-256・engine・widthの組。正規Codex Cloud Taskは起動していない。既存A系列の正式完成・公開とは分離。

## 操作入口

`Loading-GH-GU.html`。外部接続は参照リンクを明示操作するときのみ。Windows・iPhone Safari・VoiceOver実機は未試験。Cloud WPEのfile://で初回輸送エラーが出たため、WPEでの機能確認はHTMLをブラウザー文書に渡して実施し、Windowsのローカル起動と同一視しない。

| 工程 | 限定実装と再開点 |
|---|---|
| GN：点群 | 16〜256点をCanvasで描画し、波、円環、拡散、二方向軌道を切り替える。色・速度・振幅・密度を調整し、なめらか／直線の補間を選ぶ。受付など4種類の合成入力から隊形を選ぶが、実処理観測ではない。停止時は静止隊形を再描画できる。CSS/SVGとの性能の実測比較は未実施。 |
| GO：光 | CSSのグラデーション／輪郭／パルス／レイヤーを、入力・通知など5用途の見本に適用。色・輝度・ぼかし・透明度・周期を調整できる。「実処理なし」ラベルは樣式変更から独立。Siri製品の動作や内部状態に関する実証は行わない。 |
| GP：フォルダー | 旧の停止ポインター誤配置に対し、開く領域と置く領域を分離。階層更新で配置権を落とし、現行階層で配置枠に入る実移動を観測したときだけ解放を受け付ける。release時の現在座標だけで判定しない。すでに配置枠の内側にある場合は、いったん枠外を観測してから入り直す。600msの待ち、明示取消・タップ／キーボード代替は現代の展示設計。 |
| GQ：歴史解説 | Alto／BitBLT、BBS ANSI、Apple I／II、Macintosh、Flash、スプリング式フォルダーを、見るべき点・補助表現・旧資料に結びつけた折り畳み棚。操作に連動した段階教材の実証はフォルダーのみ。既存6系列を一律改変せず、作品そのものや各展示の原典の個票追加は後続。 |
| GR：Readiness | 文章先行、UI先行、同時、段階、失敗、取消後遅着。要求／受付／初文字／有用情報／UI表示／入力準備／完了／照合を独立表示。模擬結果の照合は同一ブラウザー内の見本で、独立通信・実AI・正式な実行証明ではない。取消後の世代違いは結果を更新しない。 |
| GS：ヘルプ | 3機能×3段階を同じJSデータから文章／模擬AI用JSONとして表示。機能ID、研究版、根拠、権限なしを明示。検索・仕様正本との自動同期、実AI、Neo カイル君連携は未実施。 |

## 一次・二次資料と観測の境界

- Apple発行 **Apple Directions**, Vol. 5 No. 6（June 1997）, p.3 [Apple刊行物の保存コピー](https://www.savagetaylor.com/wp-content/uploads/documents/Apple_Directions/Apple_Directions_1997/Apple_Directions_06-97.pdf#page=3) を読み戻した。Mac OS 8でドラッグ一回のまま深い階層まで置ける仕組みを紹介。製品の発案初出、版ごとの開く時間や閉じ方はこの箇所からは確定しない。Appleの [2002年7月発表](https://www.apple.com/newsroom/2002/07/17Apple-Introduces-Jaguar-the-Next-Major-Release-of-Mac-OS-X/) は Finder への復帰を述べるが、1997年版と同じとはしない。
- [1997年同時代の解説書、図3-14](https://vintageapple.org/macbooks/pdf/Mac_OS8_Book_1997.pdf#page=93) は補足資料、[Apple発表転載](https://macsonly.com/article/1997/mac-os-8-notes) は発表の複製。画像・原文を展示に転載していない。
- [#90 固定 #114 追補](https://github.com/tetsujisugimori-coder/Loading-museum/issues/90#issuecomment-7541404677)、[#107 FT〜GG](https://github.com/tetsujisugimori-coder/Loading-museum/issues/107#issuecomment-7732218229)。当時の試験合格を今回の証拠へ流用しない。
- [#118 Gemini観測](https://github.com/tetsujisugimori-coder/Loading-museum/issues/118)、[#120 Siri研究](https://github.com/tetsujisugimori-coder/Loading-museum/issues/120)。着想と評価項目のみ再利用し、ゲーム画面等の素材、録画、実サービスは導入していない。
- [#107 GUICASE-20261216-001615](https://github.com/tetsujisugimori-coder/Loading-museum/issues/107#issuecomment-7739909557) は静止図のドラッグに続く添付オーバーレイ表示の観測記録。元のマーカーは静止、ホスト側内部経路・サーバー保存・送信は未確認。展示の静止図と実コントロールは見た目・操作を区別し、添付の副作用を発生させない。生成型承認は本文代替の合成見本のみ。
- [#109 共通ヘルプ](https://github.com/tetsujisugimori-coder/Loading-museum/issues/109) の安定機能ID、版、根拠、情報と権限の分離を採用。標準形式の正式制定やAI接続ではない。IIE・専門研究の正本は変更しない。

## 試験・修正

実装担当スモーク：Chromium 141.0.7390.0／WPE WebKit 26.5、320／1280px、動き軽減、オフライン文書セット、各4項目で16/16。内容：停止状態で隊形違い／静止の維持、CSS発光の切替と状態「なし」の不変、UIが見えても入力未準備、JSONヘルプに権限なし。機能スモークであり性能・実機・人の審査・正式CIではない。生の観測は `studio-smoke.jsonl`、再現コードは `studio-smoke.py`。

独立初回のキーボード対照で、ポインター操作後300msのクリック抑止が Enter まで抑えていた。初回ソース SHA-256 `9f0577e8e809e098d9c1802604c3fb98696e79b9335a9b65b7570d6a08f55828`。修正：クリック抑止をポインター由来の詳細付きクリックに限定し、リセットで抑止の時刻を消去。修正版 SHA-256 `c01d675997d20e4064f1157ab9b6bc82941cf0d04ef24ab1255f71ce3ddfe0b0`。独立再計測は独立担当の原票を参照。正式受入・原証拠認定はこの記録で変更しない。
