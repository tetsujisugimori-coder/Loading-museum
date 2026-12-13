# Loading Museum CX〜DM：共通UI研究と統合確認室
第4次 Draft #119 の上に、再利用できる表示モジュール、7室、合成の12故障対照を追加する。既存展示の完成候補は #101→#102→#103→#104 の別系列。どちらも main や GitHub Pages を変更しない。

- `ui/Loading-Museum-CX-DM-Review.html` は単体、外部通信不要。Selectionの固定ID、処理100%と判定FAILの両立、保存成功と独立読戻しの違いを操作できる。
- `ui/parts` と `python ui/build.py` で再生成。固定出典は `ui/source-reference.json`、試験は `validation`。
- 合成デモと実ブラウザーの隔離IndexedDB検査を分離。保存結果は既存製品や物理媒体の永続性保証ではない。Windows実機・iPhone Safari・家庭内LAN・VoiceOverは未試験。
- 本人用保全台帳、限定リンク、原証拠を本ツリーに収録しない。
- 展示受入、研究技術確認、正式CI、原証拠の長期保全、公開はそれぞれ別に判定する。
