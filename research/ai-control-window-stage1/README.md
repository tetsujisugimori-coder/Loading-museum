# AI Control Window 基礎開発第1次｜研究用・正式受入外

**起動**: `AI-Control-Window.html` をブラウザーで直接開く。WindowsではZIPを展開し `START-CHECK.cmd`。サーバー、npm、追加インストール不要。別構造ホストを単独で起動するなら `Host-B-Workbench.html`。ZIPと単体版の機能差は、ZIPに別ホスト入口・ソース・試験記録が付く点のみ。

**まず試す:** 「文書・表」でレンズを細罫線に置き B（均一）と C（中央明瞭）を比較 → 「内容を更新」でレンズ内も更新することを確認 → 「UI設定」→「ヘルプ」→「削除（模擬）」を選ぶ。説明が出ても削除回数は増えない。「通常操作」か Esc で終了。携帯幅は「小窓へ」で説明へ移動。JavaScriptが実行されないプレビューでは操作不可。iPhone実機は試験票に従う。

## 工程 A–L
- **A**: [Loading #108](https://github.com/tetsujisugimori-coder/Loading-museum/issues/108)、[#109](https://github.com/tetsujisugimori-coder/Loading-museum/issues/109)、[#124](https://github.com/tetsujisugimori-coder/Loading-museum/issues/124)、[#125](https://github.com/tetsujisugimori-coder/Loading-museum/issues/125)、[#126](https://github.com/tetsujisugimori-coder/Loading-museum/issues/126)、[Visual #15](https://github.com/tetsujisugimori-coder/visual-presentation-lab/issues/15)・[Apple観察Draft #16](https://github.com/tetsujisugimori-coder/visual-presentation-lab/pull/16)、[IUM #140](https://github.com/tetsujisugimori-coder/intelligence-ui-museum/issues/140)。現行ModernLensは固定の合成Canvas。pan-zoomは基準点保持の参考。既存ファイルを変更しない。
- **B–D**: 共通レンズを許可済み表示に組み込み、同じ文字・画像・表・SVG上でA装飾/B均一/Cハイブリッド/D自由設定を比較。以下の設計契約。
- **E–F**: 各ホストの登録IDと画面の要素の対応で捕捉。照準・範囲・模擬分析の成功／失敗／時間切れ／取消／対象消失。ヘルプ3段階は元の操作から分離。安全契約は対象ホストの協力前提で、外部サイトに対するブロック機能ではない。
- **G–H**: オリジナル4テーマ、位置3種・幅・背景不透明度・時間・演出なし、収納・表示、設定の保存と検査後復元。模擬アダプターのみ、実AIや実行APIは無効。
- **I**: ホストA 4場面、ホストBは別DOM構成・固有の照明応答・別登録ID。同じ部品を2入口で使う。既存本番アプリへの導入なし。
- **J–K**: 実ブラウザー・独立試験ログを参照。iPhone／Windows物理実機、任意サイト／汎用ピクセル読み込み、GPU・プロセス実測は別判定。正式保全は受渡し確認と別。
- **L**: Loading Museum研究ディレクトリ。比較Draftはmainから切り出した固定比較先専用（未マージ、CI対象外）。Issueの読戻し記録は納品報告に記載。Design Libraryには[候補票](design-library-candidates.md)のみ。既存台帳の正式登録は行っていない。

## 光学方式
[CSS Transforms](https://www.w3.org/TR/css-transforms-1/)＋[CSS Masking](https://www.w3.org/TR/css-masking-1/) を採用。live DOMを受け取った小さな範囲だけ安全な表示複製にし、基準点の周囲でクリップした面を重ねる。中央のscaleは指定倍率と同じ、外周は最大係数1.42、中間は最大1.17。歪みゼロは均一1面、非ゼロは3面。これは実際の文字・図の位置と拡大率を変える区分近似で、ただのレンズ枠ではない。連続した屈折ではないため継ぎ目が出る。元の内容や保存データは書き換えず、観測中だけ入力制御・フォーカス属性を付け、終了時に復元する。内容更新を監視して複製を作り直す。
- CSS: テキストと表の構造をそのまま扱える。継ぎ目・対象範囲・複製コストが制約。
- SVGのフィルター／マスク: 管理下の画像には適する。任意ライブDOMの完全な画素取得はしない。参照SVGやブラウザーごとの差は未検証。
- Canvas／WebGL: 管理されたラスタの電算的な変形には適するが、任意の DOM、別オリジンiframe、動画、独自コンポーネントの読み取りを保証できない。既存ModernLensは合成Canvas例としてそのまま。
- 許可済みソースのみ、ボタンを複製してもクリックできない。要素のID、操作属性、フォーカス先を複製面に渡さない。入力・Canvas・iframe・動画・参照SVG等を見つけると表示停止。現行ホスト以外のCSS継承・拡縮・埋込みはその都度確認。

## 組込み契約
1. `hosts.js` は見本。既存アプリは opt-in された表示コンテナに `data-lens-source`、読取対象に一意の `data-acw-id`。内容・HTML・テキストを任意サイトから採取しない。
2. `ACWLens.mount(surface)` で表示源を接続し、`show/hide/update/move/freeze/refresh/destroy` をホストが呼ぶ。位置の単位はコンテナ内を基準とする表示CSS座標。完成したソースを指定し、表示後の変化はMutationObserver/ResizeObserverで追う。
3. `ACWScout.mount({host:surface,panel,registry})`。別DOMのパネルに明示登録情報だけを出す。registryは名称、種類、目的、操作法、条件、注意、現状態（または読取関数）、関連、版、根拠。HELP/SCOUT中は [HTML inert](https://html.spec.whatwg.org/multipage/interaction.html#the-inert-attribute) と専用透明面で元の入力を無効化。通常操作へ戻ると元の inert 状態を復元する。対象のDOM個体が入れ替わったときは同じIDでも古い結果を出さない。押下時と確定時の対象個体が違う場合も捕捉しない（Design Library DS-0002）。
4. `mockContract` は登録説明を返せるだけで、通信・操作はない。`actionContract.execute=false`。将来は明示の同意と操作結果の照合を設計してから。今回は実接続しない。
5. `app.js` はモード、プリセット、テーマ、隔離設定を管理。保存成功は読戻し比較後のみ。破損や利用不可なら設定JSONによる受け渡し。設定にはホスト本文や分析データを保存しない。
6. 再生成は `python -B build.py`。独立ホストBも同ファイルから生成。既存Loading本体のビルドと回帰は別。

## 保全と受入
中央 v0.5.0 と案件条件を維持。試験の受渡し保存は正式長期保全・EAM登録でない。既存認定への新規保存なし。コピーのサイズ・SHA-256、ZIP CRC・manifest、独立再取得を別判定。承認範囲は隔離開発・研究Draft・共有のみ。main・製品資料・公開・実AI・実操作は変更しない。
