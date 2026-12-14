# Interaction Integrity Engine 0.1.0 — FM／FN／FO

2026-12-14 JST / Dot Cloud / 第9次。DOM・通信・本番データ・保存基盤から独立した **1 JavaScriptレルムの隔離試作**。意図とは「明示された選択と確認」であり、内心・権限・実世界の結果の証明ではない。

## 責任分担
- **UI Readiness** は表示・ヒット・入力の観測。DOMノードの存在は表示完了と同義ではない。
- **ITS** は位置とヒットの観測。実装へは論理IDとインスタンスIDを別々に渡す。
- **III / IIE** は選んだ論理対象・世代・内容・操作・引数・送り先の固定と実行時照合。値を後から利用者に読み替えさせない。
- **Execution Trust** は受領した結果を評価する。実行要求、合成処理、結果受領、および業務上の効果を別判定にする。

## 値・API
Target: {id, instance, generation, content}。文字列は空でなく、最大1024文字。generation は0以上の安全な整数。id は論理ID、instance は同じ論理名でも作り直した場合に変える識別子。content はこの試作では正規化済みの内容識別値（ハッシュ検証やアプリからの取得はアダプターの責任）。

createIIE({initial, ttlMs, now})：初期対象に重複不可。時刻は0以上の整数ミリ秒・非逆行、ttlMs は1～300000。時計不明／逆行はHOLD、期限と同時刻でEXPIRED。既定はDate.now、既定TTLは10000ms。

| メソッド | 入力 | 結果・制約 |
|---|---|---|
| target | id | 対象のコピーまたはnull。原本の参照は返さない |
| register | {targetId,action,args,destination,rect?} | READYとintentのコピー。引数は有限JSON互換値（深さ・各配列／辞書・文字数制限）。rectは位置の測定メタデータ（有限なCSS座標と正寸法）。位置だけでは許可しない |
| intent | 操作ID | 選択・確認・再照合・実行時刻、対象・引数・宛先、重要度、状態のコピー |
| confirm | 操作ID | 3～4のみ明示確認。1～2は追加確認不要。同じ対象以外に確認を持ち越さない |
| prepare | 操作ID, {hitId,hitInstance,ready} | 同一性、論理値、準備、確認、時刻を照合。ALLOWに伴う実体トークンは1回のみ。hitがないと許可しない。readyは隔離アダプターの申告であり、実視認の証明ではない |
| execute | 同一レルムから受領した許可実体、任意の{args,destination} | 提案を指定した場合は固定値と一致しなければ許可を失効させ取消。提案から引数・宛先を採用しない。許可消費、固定対象比較、世代条件付き更新の順に行う。外部副作用は生じない |
| cancel | 操作ID | 準備済み許可を含め失効。再確認には新しくregisterから |
| acceptResult | executeから直接受領した同一の結果票実体 | VERIFIEDは照合時に合成結果と現状態が同じこと。対象の後続更新ならSTALE、二度目ならDUPLICATE。シリアライズから復元した結果票はUNKNOWN |
| replace / remove | 合成対象スナップショット / ID | テスト用状態変更。replace は同一IDで記録済み最大世代を必ず超える。現用アプリへの更新口ではない |
| audit | なし | {seq,t,id,status,phase,reason,...}の順序付きコピー。外部監査保全や署名ではない |

### 重要度の仮固定
VIEW=1、SELECT=2、SAVE/OVERWRITE/SEND=3、DELETE/PUBLISH=4。未知の操作種別や呼出側の重要度上書きを拒否。1/2は同一性・準備・期限を見つつ追認不要、3/4は明示確認を加える。実装の3と4はいずれも一回許可・実行直前CAS・結果確認を通す。4の追加確認画面／運用権限／確認疲れの実利用者評価は行っていない。実際の重要度分類には復元・機密・外部範囲が別途必要。純粋な閲覧・選択の対象更新はアプリに結線しない。

## 状態図と失敗
READY →（高重要度は確認記録）→ PREPARED（ALLOW）→ EXECUTED → 結果観測（VERIFIED / STALE）。待機中や確認待ちはHOLD（自動再実行しない）。相違／取消はCANCELLED、新規選択が必要。EXPIREDは終端。未発行／消費済み／取消後の許可はREPLAY、結果票の二度目はDUPLICATE。不正な構造・不要なフィールド・不明な重要度はINVALID。時刻・不明な観測はHOLD。結果票未着は実行完了の証明ではない。

## FO：どこまで原子的か
- 実行直前の再読取 **だけ** は再読取後に割込み可能な基盤では保護にならない。固定意図、許可失効、同一レルム内の一回性、世代条件付きを組み合わせる。
- JavaScript 合成台帳では、最後の比較から更新までDOM／入出力／非同期停止／実行コールバックなし。JSの同一レルムの同期処理内でのみ成立。別タブ対照は同じ合成台帳を意図的に更新したもので、別レルムを実運用で排他したとは言わない。ページ再読込み後の許可復元はない。保持時間外や時計の逆行では停止。
- 別実験: 一時SQLite3.53.1のWAL/FULL・BEGIN IMMEDIATE、permit主キーと世代付きUPDATEを同一トランザクションにした最小対照。別2プロセスで同じ許可、別許可・同じ世代、コミット前に合成子プロセスを終了し復旧後に再試行、3/3。これは隔離ローカルDBであり、JSエンジンへの組込みでもEAM／ブラウザー共有保存の保証でもない。電源断、端末間ネットワーク、共有FS、外部API、副作用と通知をまたぐ原子性はNOT_TESTED。
- 製品で使用するなら、実際の書込み側の世代条件と操作IDの一意登録を同じトランザクションに含め、認証権限と結果票の持続性を別設計。外部送信などは要件不明のまま高重要度の操作を接続しない。
- ページ内のJavaScript全体を信頼する研究試作であり、敵対スクリプト、権限境界、レルムをまたぐ操作を対象としない。

## API例（合成）
固定初期値に {id:'A',instance:'node-A',generation:1,content:'fixture-v1'} を登録し、register({targetId:'A',action:'SAVE',args:{value:5},destination:'fixture'}) → confirm(intent.id) → prepare(intent.id,{hitId:'A',hitInstance:'node-A',ready:true}) → execute(token) → acceptResult(receipt)。prepareの後に別instance、世代更新、削除等を入れたなら execute は取消。実外部保存との接点はない。

## 再現と記録
Node v24.24.0: node engine-probe.mjs で作者31/31（平常5件／異常26件）。Python3で python3 sqlite-cas-probe.py で3/3。原票と対象SHAは JSON ファイル。別担当の初版不具合（結果票の入れ子だけが可変）を残し、改訂では深い階層まで固定。その別担当の再検査結果は独立報告に追記。固有の処理時刻と待ち時間を製品UXへ一般化しない。
