# 光学演出研究：方式と採用判定
[VPL #15](https://github.com/tetsujisugimori-coder/visual-presentation-lab/issues/15) の既存共同研究、[既存Design Library #8](https://github.com/tetsujisugimori-coder/visual-presentation-lab/pull/8)、Apple観察は [#16](https://github.com/tetsujisugimori-coder/visual-presentation-lab/pull/16) 暫定APR-001。観察元の実装推定を確定しない。制作結果は別候補。

| 方式 | 表現／座標と文字 | 追従・負荷・保守 | 判定と互換性の範囲 |
| --- | --- | --- | --- |
| CSS Transform＋clip | 指定scaleで幾何拡大。中央と外周倍率を変える区分近似。継ぎ目あり | 同意済み部分のDOM複製、1/3面。追従と数値座標を実測。入力を鏡像へ渡さない | 採用、Chromium/WPEで実測。Safari実機は未知 |
| CSS Filter | コントラスト・グレースケール。カラーは倍率と別 | 専用複製面に適用、元DOM変更なし | 装飾採用、GPU個別性能未測定 |
| CSS Backdrop Filter | 背後画面に効果、望む領域の再サンプリングとは別 | 再描画コスト・透過・親積層と描画差があり得る | 本体非採用。仕様調査、Safari実測なし |
| SVG Filter | Displacement等による画素変形。複合テキストの明瞭性・連続性は調整が必要 | SVG自己所有画素に適する、任意DOM非保証 | 比較案。実装・性能未検証 |
| SVG座標変換 | viewBox/transformのベクトル座標、文字を扱える | 合成SVGをDOM複製して拡大。任意外部参照は扱わない | 参加SVGのみ採用 |
| Canvas 2D | 元画素が既知ならリサンプル・ラスタ近似。任意DOMを直接読み込む機能ではない | 合成Canvasを対照表示、現在のレンズはその画素を拡大しない | 連続変形は未実装。テキスト代替が要る |
| WebGL | 画素入力からシェーダー座標変形を作れる。高解像度や更新頻度は実測が要る | 画像入力・シェーダー・コンテキスト喪失対策 | 採用見送り・比較設計 |
| WebGPU | 所有テクスチャの画像処理の候補。実効アダプター・OS差は別 | ヘッドレス環境や携帯GPUの条件未知 | 実行適格性未確認、性能・実機未検証 |

一次仕様：[CSS Transforms](https://www.w3.org/TR/css-transforms-1/)、[Filter Effects](https://www.w3.org/TR/filter-effects-1/)、[HTML Canvas](https://html.spec.whatwg.org/multipage/canvas.html)、[WebGPU](https://www.w3.org/TR/webgpu/)。描画レイヤー/rAF/JSヒープは measure.log。中央可読域%と倍率を分離。フォーカスとサンプル模型の説明はレンズに依存させない。文字拡大やVoiceOverの物理環境は未試験。
