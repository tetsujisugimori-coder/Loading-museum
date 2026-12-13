from pathlib import Path
from html import escape
import sys

base=Path(__file__).resolve().parent
parts=base/"parts"
rooms=(
 ("exhibits","展示確認室",("history",)),
 ("workshop","UI部品工房",("selection","progress","storage")),
 ("faults","故障実験室",("tests",)),
 ("testroom","共通試験室",("iphone",)),
 ("evidenceroom","証拠確認室",("evidence",)),
 ("acceptance","受入審査室",()),
 ("liaison","研究連携室",()),
)
intro={
 "exhibits":"四つの固定展示と技術史の所蔵資料を照合します。本HTMLに実展示一式は入っていません。",
 "workshop":"選んだ物・処理の進み具合・保存状態を、別々の実験で確認します。",
 "faults":"指定の12条件を切り替え、同じ操作の正常対照と比較します。先行の記録照合も別に試せます。",
 "testroom":"クラウド試験は実機操作の代わりにしません。",
 "evidenceroom":"原証拠、取得の経路、正式保全の認定は別々に確認します。",
 "acceptance":"展示の受入は、部品研究の進捗と別に判断します。",
 "liaison":"共有する候補と、まだ採用・共有していないものを区別します。",
}
more={
 "faults":"""<section aria-labelledby="cx-fault-title"><h3 id="cx-fault-title">12条件を一つずつ操作する</h3><p>ここは追加の合成教材です。先行の記録照合24件とは別で、実通信・原証拠・実保存先は変えません。</p><label for="cx-fault">故障条件</label><select id="cx-fault"></select> <button id="cx-fault-mode" type="button" aria-pressed="true">同条件の正常対照へ</button><p id="cx-fault-answer" role="status"></p><dl class="lm-facts" id="cx-fault-state"></dl></section>""",
 "testroom":"""<label for="cx-target">試験対象</label><select id="cx-target"><option value="alto">#101 Alto / BitBLT</option><option value="bbs">#102 BBS / ANSI</option><option value="apple">#103 Apple I / II</option><option value="mac">#104 Macintosh</option></select><div id="cx-test" role="status"></div><p>この画面に登録された観察項目は比較用です。正式な記録は対象の固定版・試行番号・実機を識別できる試験票へ。</p>""",
 "acceptance":"""<p>対象を選んで、完成判断が引き継がれない条件を確かめます。</p><label for="cx-review">展示候補</label><select id="cx-review"><option value="alto">#101 Alto / BitBLT</option><option value="bbs">#102 BBS / ANSI</option><option value="apple">#103 Apple I / II</option><option value="mac">#104 Macintosh</option></select><div id="cx-gate" role="status"></div><p>合成ラボの結果は独立。マージ、Draft解除、公開を行う機能はありません。</p>""",
 "liaison":"""<ul><li>Intelligence UI Museum：選択ID、表示状態と判定の分離。</li><li>Storage Reliability Lab：保存表示、書込み、読戻し、復旧可能性の分離。</li><li>Execution Trust Lab：表示、照合対象、実行対象の一致。</li><li>git-preservation-gate：対象固定版、試行番号、原証拠と受入の対応。</li></ul><p>ここには研究テーマだけを掲載しています。実際の共有記録や採用状態を表すものではありません。</p>""",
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
html=f"""<!DOCTYPE html><html lang="ja" data-lm-mode="standalone" data-storage-mode="synthetic"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none';script-src 'unsafe-inline';style-src 'unsafe-inline';connect-src 'none';base-uri 'none';form-action 'none'"><title>Loading Museum 統合確認室 CX〜DM</title><style>{css}</style></head><body><a class="lm-skip" href="#lm-main">内容へ移動</a><header class="lm-mast"><div class="lm-mast-inner"><p class="lm-wordmark">Loading Museum / CX〜DM</p><h1>統合確認室</h1><p>7室の単体確認版。部品工房と故障実験室は合成データ専用です。正式判定や既存展示・台帳を変更しません。</p></div></header><div class="lm-layout"><nav class="lm-nav" aria-label="確認室"><ul>{links}</ul></nav><main id="lm-main" class="lm-main" tabindex="-1"><noscript><p>操作にはJavaScriptが必要です。</p></noscript>{sections}</main></div><footer class="lm-footer"><p>Loading Museum · CX〜DM 研究用・オフライン閲覧版（外部資料リンクは選んだ時だけ開きます）</p></footer><script>{js}</script></body></html>"""
target=Path(sys.argv[1]) if len(sys.argv)>1 else base/"Loading-Museum-CX-DM-Review.html"
target.write_text(html,encoding="utf-8")

