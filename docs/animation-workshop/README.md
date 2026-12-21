# アニメーション部品工房 — 第1期（独立試作）

2026-12-21 JST／第4便までの32作品を、アプリやWebの設定画面などから再利用できる部品として固定する。既存の本館展示・ルーティング・298作品台帳・公開設定には組み込まない。本PRはDraft、正式受入・マージ・公開は未承認。

## 構成

| 場所 | 役割 |
|---|---|
| `site/index.html`・`site/previous.html` | 第8版（32作品・50台帳）の独立鑑賞用原版。長い埋込画像だけを同じ画像バイトの外部ファイルに置換。描画・UIコードは原版。 |
| `registry.json` | 50件の恒久ID、採用と制作状態、別名、原理、用途、画像（構想図／実描画の区分）、関連展示、32作品の操作仕様。 |
| `components/index.mjs` | 32作品を共通のインターフェイスから選択して利用するESモジュール。 |
| `components/{legacy,wave2,wave3,wave4}.mjs` | 原版から描画モデルだけを抽出。UIイベント・再生ループ・グローバル変数を分離。 |
| `components/catalog.mjs` | registry.json の works と一致する、外部fetch不要の操作仕様。 |
| `example.html` | 独立した設定画面の最小例。32作品をプルダウンで切り替える。 |
| `source-manifest.json` | Sites第8版の元コミット、31原ファイルSHA-256、埋込画像の復元対応。 |
| `test/smoke.mjs` | 原版復元、台帳、Canvas描画、モード、断面・状態分離の試験。 |

32作品＝31制作済み系統＋粒子分解・再構成（AW-002派生）。AW-041の横12、縦17、縦13層は同一部品のモード。50台帳＝制作済み31、未着手16、既存展示3。部品名が異なっても同じ表現原理なら原則新規IDを付けない。

## アプリへの組込み

HTTPで配信するESモジュール（ブラウザ標準、実行時外部依存なし）。例：

```js
import { catalog, createComponent } from './components/index.mjs';
const canvas = document.querySelector('canvas'); // width=480, height=260
const ctx = canvas.getContext('2d');
const effect = createComponent('caustics');
effect.setParam(0.65);
effect.draw(ctx, 0);        // 現状態を描く
effect.step(ctx);           // 手動送り
effect.action();            // 作品固有の動作
effect.draw(ctx, 0.016);    // ホスト側の再生ループから時間差（秒）を渡す
effect.reset();
effect.dispose();           // 交換・画面破棄時に必ず呼ぶ
```

- `catalog`：キー、部品ID、表示名、初期値、モード、代表展示へのリンク。詳細検索・画像は `registry.json`。
- 描画論理座標 480×260。呼出側でCanvasのtransformを設定し、CSSサイズとDPRに合わせる。描画APIはCanvas 2Dを受け取る。光学3作品は内部WebGLを試み、未対応時はCanvas 2D簡易模型へ切替。
- `setParam(0..1)`、`setMode(value)`（catalogの定義に従う）、`setExtra(0..1)`（対応する作品のみ）、`action()`、`pointer(x,y)`、`startDrag/drag/endDrag`（対応時true）、`inspect()`、`reset()`、`dispose()`。
- `draw(ctx,dt)` の dt は0〜1秒。長時間経過を分割し、非表示中は呼ばない。速度はホストがdtを調整。停止中に操作結果を描くにはdraw(ctx,0)またはstep。断面のstepは順次表示専用で1層進む。
- 状態はインスタンス単位。部品のコードは設定パネルやページの更新に依存しない。古い展示用scriptをモジュールと同時に直接読み込む必要はない。新しいホスト側で停止・画面外抑制・動き軽減・Canvasライフサイクルを実装する。
- Node等の試験では `createComponent(key,{createCanvas:(w,h)=>...})`。createCanvasが返した内部Canvasだけを部品が所有する。外部のCanvasはdisposeで消去しない。WebGL資源は対応拡張がある場合に開放する。

## 鑑賞・確認

ディレクトリで `python3 -m http.server 8080` を実行し、`/site/index.html` と `/example.html` を開く。ESモジュール版の設定例はHTTP経由で利用（file://はブラウザーによって制限）。

Node 22以降を推奨。Canvas試験はホストに @napi-rs/canvas が必要（本館package.json・lockfileを変更しない）。

```sh
node test/smoke.mjs
# 既存ホストのCanvasモジュールを明示する場合：
AW_CANVAS_MODULE=/absolute/path/to/@napi-rs/canvas node test/smoke.mjs
```

## 来歴・制限

- 原版は2026-12-20のSites第8版、source commit 19834b40e6cf59861c29b59d2a64939431ef1dae。Siteの認証・ホスティング設定、資格情報、所有者限定URLはGitHubへ移植しない。原コードと図版の出典・近似モデル注記は保存。
- 原版31ファイルは埋込画像の復元を含むSHA-256照合で確認。生成版のモデルの差分はJSモジュール化、Canvas生成注入、深度面キャッシュのインスタンス分離、WebGL資源の終了時解放。旧UIの動作そのものは別途保持。
- 画像は原版の自作図版。既存展示の構想図を実描画に読み替えない。権利・配布ライセンスは所有者の指定待ち。歴史的UIは史料に基づく完全エミュレーションではない。物理・光学は説明用近似。
- 原版との描画ピクセル完全同一性・ブラウザーWebGL、モバイルSafari、実機の長時間負荷、全館との重複照合、正式CI、独立受入、正式保全は未完了。今回の試験はローカルCanvasの限定技術確認。
