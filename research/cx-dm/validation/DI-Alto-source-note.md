# DI｜Xerox AltoのBitBltを先行適用する解説票

この解説票はLoading Museumの固定Alto展示 A03を参照する。展示の絵・操作順・結果を歴史機の挙動と断定しない。

| 視点 | 解説 |
|---|---|
| 何を体験するか | 同じ初期状態に戻し、転送元の長方形を転送先へ送る。Replace、Paint、Invertで変化した画素の数が違う。 |
| 時代・場所 | 1970年代、米国のXerox PARCで使われたAlto。1979年のPARC技術報告はBitBltをAltoのマイクロコードによる主要操作として説明する。 |
| 解決した問題 | ビットマップの窓を移動・スクロールすると、多数のビットを処理する必要がある。通常の命令だけで効率良く扱うのが難しかった。 |
| 内部の仕組み | 元・先をそれぞれビットマップ内の長方形として指定し、各位置の元ビット s と先ビット d から新しい先の値を求める。Replaceは s、Paintは d OR s、Invertは d XOR s。XORは元ビットが1のところだけ先を反転し、元が0ならそのまま。先の状態も結果に影響する。 |
| 当時の制約 | 表示はビットマップを使い、幅・開始位置・行間隔を理解する必要があった。史料には文字描画・窓の移動・保存領域からの描き戻しもあるが、特定のUIの全描画経路を一つの説明にはまとめない。 |
| 現代との関係 | 長方形のピクセルを移す・合成するという発想は現在の描画にも通じる。現代のブラウザー・GPUの描画経路がAltoと同一だという意味ではない。 |
| 根拠・体験との差 | A03の変化数1,895／1,224／1,318、現在の試験用キャンバス、枠、操作ボタン、やり直しは当展示の固定版に限った仕様。エミュレーターや史料由来の歴史機測定ではない。 |

## 史料
- [Xerox PARC, *Alto: A Personal Computer*, CSL-79-11, §3.3, 印刷p.20](https://www.bitsavers.org/pdf/xerox/parc/techReports/CSL-79-11_Alto_A_Personal_Computer.pdf#page=23)。当時側の技術報告。元・先の矩形、論理演算、文字や窓への用途を確認。
- [Xerox, *Alto Hardware Manual*, Aug. 1976, BitBlt](https://bitsavers.org/pdf/xerox/alto/Alto_Hardware_Manual_Aug76.pdf#page=26)。矩形の項目と命令の詳細。ソース型と消去の記法を省略・混同しないため、体験票の例はReplace／OR／XORの3種に限定。
- [Xerox Smalltalk-80の1981年ソース印刷、BitBltクラス](https://archive.computerhistory.org/resources/access/text/2024/06/102739403-05-0001-acc.pdf#page=87)。時期・文脈を分け、Smalltalk側から矩形の合成を扱う資料として参照。1976年版の動作に無条件では遡及しない。
- [固定Alto #101](https://github.com/tetsujisugimori-coder/Loading-museum/pull/101) HEAD `7ce881c5e129a50b94df08c6ec35e229cb23122a` / tree `128f3ddb95b61a4408951b0993ed2e6c3057bc29`。A03の観測条件と表示値はこの版に対する試験契約。

## 3モードの表示順
1. 体験：初期状態に戻す → 方式を一つ選ぶ → 転送 → 変化を見る。
2. 技術：転送元ビット、転送先ビット、演算後ビットの順に1点を追う。
3. 比較：同じ初期状態で3方式を比較。数値は教材版の値として表示し、史料にリンク。
