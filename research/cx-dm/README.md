# Loading Museum CX〜DM：共通UI研究と統合確認室

## DN〜ECの研究施設

- `ui/Loading-Museum-DN-EC.html` で、先行の合成教材を継承した7室をオフラインで操作できる。第6次Selection、12軸Progress、6層の保存確認、11の故障比較、アシスタントの介入条件を `ui/parts` で編集する。
- `python ui/build.py` で現行の単体HTMLを再生成する。`Loading-Museum-CX-DM-Review.html` は先行版の記録として参照できる。
- 正式受入や保全判定は管理Issue #107の固定版・原試験票で確認する。研究版の操作、実ブラウザーの隔離試験、物理実機、正式CIは各結果の範囲を参照する。
- WindowsとiPhoneの準備パッケージは `ui/pack-portal.py` で組み立てる。組み立てには作業フォルダー下の `alto`、`bbs`、`apple`、`old`、`fixed` の固定ソース、Node/npmの依存、ポータル版のJSON、iPhone試験票が必要。展開後の起動手順は `ui/windows/README-ja.md` を参照する。

## CX〜DMの先行記録

第4次 Draft #119 の上に、再利用できる表示モジュール、7室、合成の12故障対照を追加する。既存展示の完成候補は #101→#102→#103→#104 の別系列。どちらも main や GitHub Pages を変更しない。

- `ui/Loading-Museum-CX-DM-Review.html` は単体、外部通信不要。Selectionの固定ID、処理100%と判定FAILの両立、保存成功と独立読戻しの違いを操作できる。
- 当時の作成手順と部品は #122 の先行固定版で再取得できる。出典は `ui/source-reference.json`、当時の試験は `validation`。
- 合成デモと実ブラウザーの隔離IndexedDB検査を分離。保存結果は既存製品や物理媒体の永続性保証ではない。Windows実機・iPhone Safari・家庭内LAN・VoiceOverは未試験。
- 本人用保全台帳、限定リンク、原証拠を本ツリーに収録しない。
- 展示受入、研究技術確認、正式CI、原証拠の長期保全、公開はそれぞれ別に判定する。
