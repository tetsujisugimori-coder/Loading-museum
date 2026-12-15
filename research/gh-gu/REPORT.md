# Loading Museum 第11次 GH–GU
2026-12-16 JST｜研究・既存展示受入準備｜総合 **PARTIAL**。正式受入・正式CI・新規長期保全は **HOLD**、実機入力は **NOT_TESTED**。

## A系列｜完成優先
第10次 [報告](https://github.com/tetsujisugimori-coder/Loading-museum/issues/107#issuecomment-7732218229)・[独立追補](https://github.com/tetsujisugimori-coder/Loading-museum/issues/107#issuecomment-7732234420) を読み戻し、GitHubから新規に取得したA `1065917baedecbd23e8bdb73333100c9c8381f66` / tree `999e760ca1ff7127b401bea5450ead1f949dfc00`、B `544dd72c8ba792b5ba1544dd1770f0413e63f5ae` / tree `0c9683be269df8c8d3c7caf5ea258ea6e87d21c5` を照合。main `c7ab36abb2654866eb34b8ee6d2e0623bdd37fb9` / tree `1f8538086da8bfd57437d420ed1d5eb4d9155d85` の分類台帳は13室・298固有展示・BBS12作。現公開サイトの巡回とは別。

| 工程 | 判定 | 内容 |
|---|---|---|
| GH | PARTIAL／正式HOLD | ギャラリアの隔離原物を読み戻し。証拠照合と正式保管を区別。下記参照。 |
| GI | PARTIAL／受入HOLD | Apple完成候補の同期準備判定を修正したが WPEの高速再開時にネイティブTabが説明リンクに到達しない。独立の即時試行は旧Chromium 6/8→新8/8、旧WPE 2/8→新0/8。新WPEの8件はすべて表示・準備済み・非inertにも関わらずMacintoshへ。別条件の独立確認は旧27/32・新26/32。採用せず、根因UNKNOWN。第10次34/40、36/40、WPE11/12を本件と混在させない。 |
| GJ | NOT_TESTED | #121/#123の12試行契約。ギャラリア接続・Edgeの存在のみ確認。Windows手動操作、iPhone Safariとも未実施。 |
| GK | PARTIAL | 既存展示4便と#121/#123の固定版・依存を照合。すべてDraft・正式受入/統合/公開HOLD。 |
| GL | PASS（Cloud試作） | 版・環境・結果を区別する実機共通観察票。JSONの出力と、適用前確認つき復元。試験者による判断で、合格を自動表示しない。 |
| GM | PASS（分類案） | open PR 29、open Issue 42を直接照合。処分は未実施、#88 Stage C HOLD。別紙の案を参照。 |

### GH 原物・証拠保全
[LM-ER44-20261214](https://github.com/tetsujisugimori-coder/git-preservation-gate/issues/46#issuecomment-7698777881) の同じ依頼を継続。新規依頼や既存正式保全の複製は行わない。
- 旧同梱目録は `originalZipOccurrences=44`、`distinctOriginalZipSources=43`。内訳は37 attempt一括ログ、6 Artifact、同一原物を別公式経路で得た1件。Run 48236119348 attempt 1と通常の一括取得は48,526 Bで全バイト一致。旧正式保全の31メンバー版（111,152 B）は別来歴。
- 別担当がギャラリアで原物読取り。個別と旧合本の内部ZIPは44/44バイト一致、旧目録とのSHA-256 44/44一致、各原ZIPの内部CRC累計393/393。合本は11,748,011 B / SHA-256 `ce1686be07a9f1580a89c542efd2d118d95d7b1ec33b3893fa8e134d3580a747` / CRC50/50。合本は複数原物の容器で、GitHubが配布した単一原ZIPではない。
- MacのRun 49111451601追補原ログは37,100 B / SHA-256 `e150a4c74dd95c6a59478d4dc12f47114e298bf97cd9ccb46c312914bf0347d2` / CRC15/15。44への帰属を認定せず別票。
- Artifact 16621463605（#104関連、2,420,672 B / CRC34）は6件に含まれる。原票上のGitHub期限12/19 23:35 JST。既保全2点 16253040410/16252995024 の配布期限12/16 14:31 JST。配布期限は保全コピーの保持期限と別。全ログの個別配布期限はUNKNOWN。
- [GPG-CI-LOG-ACQUISITION v1.0.0](https://github.com/tetsujisugimori-coder/git-preservation-gate/blob/2142ba7f5b03d105547d63f206b7d885c83cc3ff/docs/operations/EAM-25-Acquisition-Standard.md) を今回の審査に適用し、旧取得に遡って適合認定しない。認定Drive #001の既存3点は維持。#002は非共有かつ読取り可能、個別の対象・機密性・Artifactsの適用契約、追加時の実効容量、受領票、別担当の認定先直接再取得を未充足として停止。原ログ本体は外部へ送っていない。添付ZIPは研究資料のみ。
- 新規正式保全0/43点（旧案件表示 0/44取得記録）。EAMは候補整理まで、現用登録は行っていない。別担当のローカル再読取りは認定保存先からの独立再取得ではない。

### GK 既存展示受入
| PR | 現HEAD / tree | 既存CIと受入範囲 |
|---|---|---|
| #101 Alto/BitBLT | `7ce881c5e129a50b94df08c6ec35e229cb23122a` / `128f3ddb95b61a4408951b0993ed2e6c3057bc29` | 固定HEADに16成功。正式受入HOLD |
| #102 BBS ANSI | `c10bf2ee46ec794d84e570918f3027e8b9893e4f` / `85e1f1492a6ad9d2a4eccb0ed0ef1667e02bc668` | 固定HEADに16成功。正式受入HOLD |
| #103 Apple | `d4c991da206aba05436f9fa42560c408da1e7dd8` / `a30cafe8b23a8d3950dfde30e616d2f331d8e537` | 別ハーネス成功歴。今回の候補の正式CI・実機HOLD |
| #104 Macintosh | `35b295138f977bdb40b4cd5d6c493c560afb431d` / `6b9b8f147829d1bf27b2706f41642b017f6bf201` | 別ハーネス成功あり。旧版失敗も維持。正式受入HOLD |
| #121 BBS監査 | `3be6d1a20aca20005ce82bf1e8345a1b479ff9cb` / `955b166a07561885fa495fc0c7c5d6ada0cc107c` | #104をbase。旧版比較に固定。正式受入HOLD |
| #123 Macintosh修正 | `b9ce5f5462594a45d1e9ff7784ebed22bbc84ace` / `0532e6d1d9cd20a80355edec9857b256a6237cf0` | #121をbase、別ハーネス限定成果。12実機試行NOT_TESTED |
#101→#102は技術的依存で両者のGitHub上baseはmain。後続は#103→#102、#104→#103、#121→#104、#123→#121。GitHub HEADのRunなしと従来の固定チェックアウト試験なしは別。B系列の未完はここに加えない。

## B系列｜研究展示
| 工程 | 判定 | 内容 |
|---|---|---|
| GN | PARTIAL | 独自点群。Canvas/SVG/CSS方式、運動・密度や演出状態の比較。人による美的評価・端末性能は未認定。 |
| GO | PARTIAL | 発光工房。色・周期などを調整、装飾と処理の状態を分離。実サービスの素材・画面は複製せず。 |
| GP | PARTIAL | スプリング式フォルダー。意図しない移動を抑え、放しただけでは確定しない。1997年資料の原理と、現代の安全ガードを別に表示。 |
| GQ | PARTIAL | Alto、Apple、Macintosh、BBS、Flash、スプリング式フォルダーの根拠・解説案。全館導入ではない。 |
| GR | PARTIAL | UI Readinessと模擬失敗・取消・遅着、操作の見た目と実機能を分ける対照。GUICASEは既存記録のみを参照。ChatGPT原因はUNKNOWN。 |
| GS | PARTIAL | 共通ヘルプを人間向け文と読取用データに展開。実AI・実操作には接続していない。 |
| GT | PARTIAL（研究共有） | 横断共有は既存先のみ。ETLのIIE、VPLの汎用スカウターはLoadingで再開発しない。 |
| GU | PARTIAL／正式HOLD | 別担当Cloud Chromium 141 / WPE 26.5、幅320/1280。B 52/52、GL 16/16、静的版12/12。GL初回14/16で見切れを発見し修正。B初回でポインター後のEnter抑止を発見し修正。Appleの独立別条件の結果はGI参照。BのWPEはオフラインのコンテンツ注入検査で、実機のfile://を保証しない。 |

歴史資料：[Apple Directions 1997年10月号](https://www.savagetaylor.com/wp-content/uploads/documents/Apple_Directions/Apple_Directions_1997/Apple_Directions_10-97.pdf#page=2)。ホバー待機秒数、ドラッグ解除の細部・版差は未確認。実験で選んだ配置とキーボード代替は現代的設計。GUICASE：[Loading #107](https://github.com/tetsujisugimori-coder/Loading-museum/issues/107#issuecomment-7739909557)。録画は再公開していない。#44：mainの Next 16.2.6 / Vitest 3.2.4 / Tinypool 1.1.1。静的Pagesと開発サーバーを別扱いにする。展示とは別に保守更新・固定依存・既存展示の回帰を検証する。参照：[Next告知](https://github.com/advisories/GHSA-p293-qw3h-jr36)・[Vitest告知](https://github.com/advisories/GHSA-5xrq-8626-4rwp)・[Tinypool告知](https://github.com/advisories/GHSA-85c8-ppgw-ccpr)。依存ファイル変更、攻撃再現、露出に関する全面的PASS認定なし。

## 受入・再開
1. Windows EdgeとiPhone Safariで同じ版・幅条件からMacintosh12試行。Appleは通常と動き軽減／高速再開を別記。CloudやChatGPT内の表示を実機結果と混ぜない。
2. 認定先の実効容量・対象分類・保持／ACLを確認し、43点から適格なものを順次受領票へ。既存認定3点の重複保全はしない。現用EAMへの確定登録は別に適用条件を確認。
3. 起動ゲートは最新実効予算・停止設定・容量・保存先・元ZIP回収経路。今回正式CI、main向け起票、無断マージ、公開、Stage Cは行わない。A/Bの恒久記録は [管理 #107](https://github.com/tetsujisugimori-coder/Loading-museum/issues/107)。
4. 展示の次の制作は、点群と発光が処理状況を誤読させないか、短い比較課題で観察。数を増やすことは目標にしない。

担当：主担当 八兵衛（Cloud固定・GL・提出）、製品候補担当（Cloud）、展示担当（Cloud）、独立審査（同じCloud・別担当。別アカウント／障害領域ではない）、保全照合（ギャラリア、読取専用）、GitHub/中央規約の独立読取り。時刻・版はそれぞれの原票を参照。
