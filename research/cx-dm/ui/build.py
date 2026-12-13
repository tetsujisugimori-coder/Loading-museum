from pathlib import Path
import sys

base=Path(__file__).resolve().parent
parts=base/"parts"
rooms=(
 ("exhibits","歴史展示室",("history","dnec-history")),
 ("workshop","UI部品工房",("dnec-components","selection","progress","storage")),
 ("motion","モーション研究室",("dnec-motion",)),
 ("faults","故障実験室",("dnec-faults","tests")),
 ("testroom","互換性試験室",("iphone",)),
 ("evidenceroom","証拠閲覧室",("evidence",)),
 ("acceptance","統合管理室",()),
)
intro={
 "exhibits":"四つの固定展示と技術史の所蔵資料を照合します。本HTMLに実展示一式は入っていません。",
 "workshop":"選択・処理進捗・保存の状態が一致しない実例を、合成データで試せます。",
 "motion":"描画直後の入力と、操作する対象が安定したときの入力を比較します。",
 "faults":"同じ条件で正常・異常・改善を切り替えます。各状態は合成教材です。",
 "testroom":"クラウド試験は実機操作の代わりにしません。",
 "evidenceroom":"原証拠、取得の経路、正式保全の認定は別々に確認します。",
 "acceptance":"展示の受入は、部品研究の進捗と別に判断します。",
}
more={
 "faults":"""<section aria-labelledby="cx-fault-title"><h3 id="cx-fault-title">12条件を一つずつ操作する</h3><p>ここは追加の合成教材です。先行の記録照合24件とは別で、実通信・原証拠・実保存先は変えません。</p><label for="cx-fault">故障条件</label><select id="cx-fault"></select> <button id="cx-fault-mode" type="button" aria-pressed="true">同条件の正常対照へ</button><p id="cx-fault-answer" role="status"></p><dl class="lm-facts" id="cx-fault-state"></dl></section>""",
 "testroom":"""<label for="cx-target">試験対象</label><select id="cx-target"><option value="alto">#101 Alto / BitBLT</option><option value="bbs">#102 BBS / ANSI</option><option value="apple">#103 Apple I / II</option><option value="mac">#104 Macintosh</option></select><div id="cx-test" role="status"></div><p>この画面に登録された観察項目は比較用です。正式な記録は対象の固定版・試行番号・実機を識別できる試験票へ。</p>""",
 "acceptance":"""<p>展示の限定完成・正式受入はHOLDです。PC実ブラウザー、物理iPhone、正式CI、独立審査、原証拠を個別に確認します。</p><label for="cx-review">展示候補</label><select id="cx-review"><option value="alto">#101 Alto / BitBLT</option><option value="bbs">#102 BBS / ANSI</option><option value="apple">#103 Apple I / II</option><option value="mac">#104 Macintosh</option></select><div id="cx-gate" role="status"></div><h3>共同研究</h3><ul><li>Intelligent UI Museum：対話内のUI選択とユーザー承認。</li><li>Execution Trust Lab：実行主体、対象同一性と観測鮮度。</li><li>Storage Reliability Lab：保存競合、巻き戻り、復旧。</li><li>git-preservation-gate：原証拠と保全。</li><li>WebKit Compatibility Lab：描画、座標とイベント受付。</li></ul>""",
}
used=[x for _,_,names in rooms for x in names]
def fetch(name,ext):
 p=parts/f"{name}.{ext}"
 return p.read_text(encoding="utf-8") if p.exists() else ""
links="".join(f'<li><a data-lm-room="{rid}" href="#{rid}">{label}</a></li>' for rid,label,_ in rooms)
sections="".join(f'<section id="{rid}" aria-labelledby="{rid}-title"><h2 id="{rid}-title">{label}</h2><p>{intro[rid]}</p>{"".join(fetch(x,"html") for x in ns)}{more.get(rid,"")}</section>' for rid,label,ns in rooms)
css="\n".join(fetch(x,"css") for x in ["shell",*used]) + """\n:root{color-scheme:light} section>section{min-width:0;margin-block:1.3rem;padding:.85rem 0;border-top:1px solid #becbd1} .lm-main{min-width:0;overflow-wrap:anywhere} .lm-main pre{max-width:100%;overflow:auto} .lm-main select{max-width:100%} button,select{min-height:44px} .lm-main details{margin-block:1rem} .lm-main .tests-table-frame{overflow:auto;max-width:100%}"""
js="\n".join(fetch(x,"js") for x in [*used,"cx","phase-fault","shell"])
assert "</script" not in js.lower() and "</style" not in css.lower()
html=f"""<!DOCTYPE html><html lang="ja" data-lm-mode="standalone" data-storage-mode="synthetic"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none';script-src 'unsafe-inline';style-src 'unsafe-inline';connect-src 'none';base-uri 'none';form-action 'none'"><title>Loading Museum 統合確認室 DN〜EC</title><style>{css}</style></head><body><a class="lm-skip" href="#lm-main">内容へ移動</a><header class="lm-mast"><div class="lm-mast-inner"><p class="lm-wordmark">Loading Museum / DN〜EC</p><h1>統合確認室</h1><p>歴史展示を起点に、工房で部品を操作し、研究室で故障・互換性・証拠を調べる7室です。</p></div></header><div class="lm-layout"><nav class="lm-nav" aria-label="研究施設"><ul>{links}</ul></nav><main id="lm-main" class="lm-main" tabindex="-1"><noscript><p>操作にはJavaScriptが必要です。</p></noscript>{sections}</main></div><footer class="lm-footer"><p>Loading Museum · DN〜EC オフライン研究版</p></footer><script>{js}</script></body></html>"""
target=Path(sys.argv[1]) if len(sys.argv)>1 else base/"Loading-Museum-DN-EC.html"
target.write_text(html,encoding="utf-8")

