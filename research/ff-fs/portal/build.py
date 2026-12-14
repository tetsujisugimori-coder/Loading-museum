"""Build owner-openable offline Loading Museum Stage9 display, no package dependencies.

Optional --summary supplies the actual FL data JSON. --notes may provide optional
{exhibit: [...plain text paragraphs...], gates: [...plain text paragraphs...]}.
"""
from pathlib import Path
from html import escape
import argparse, json, re
p=Path(__file__).resolve().parent
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--engine',type=Path,default=p.parent/'engine'/'iie.mjs')
parser.add_argument('--summary',type=Path,default=p.parent/'quant'/'Loading-FL-summary.json')
parser.add_argument('--notes',type=Path,default=p/'notes.json')
args=parser.parse_args()
engine=args.engine.read_text()
if '</script' in engine.lower():
    raise ValueError('Unexpected script tag in engine code')
engine=re.sub(r'^export\s+(?=(?:const|let|function|class)\s)', '',engine,flags=re.M)
if re.search(r'^(export|import)\s',engine,re.M):
    raise ValueError('Inline copy must be free of static imports and exports')
data=json.loads(args.summary.read_text()) if args.summary.exists() else {}
notes=json.loads(args.notes.read_text()) if args.notes.exists() else {}
def paragraphs(items):
    return ''.join(f'<p>{escape(str(item))}</p>' for item in items)
def metrics():
    orig='<p class="minor">第8次のChromium実マウス6方式×13条件＝78試行を保持。A/B/Cは各2件、D/E/Fは各0件の意図不一致。第9次の集計と分母・ケースを混ぜません。</p>'
    source=data.get('combinedByMode',[])
    if not source:
        return '<p>第9次の集計はこの版に未添付です。未計測扱いとせず、別の原票との照合が必要です。</p>'+orig
    header='<p class="minor">固定した第8次ワークショップ、携帯幅390px、許容1px。ChromiumとWPE、実ブラウザーの信頼属性付き入力。504試行の合成標本。iPhoneや第9次IIEの性能試験ではありません。</p>'
    table='<table class="trial-table"><thead><tr><th scope="col">方式</th><th scope="col">正常成立</th><th scope="col">異常防止</th><th scope="col">不要取消</th><th scope="col">完了p95</th></tr></thead><tbody>'
    bars=''
    truth=data.get('combinedByMode',[])
    for row in truth:
        a=escape(str(row['mode']))
        normal=row['success_normal']; nn=row['n_normal']; ng=row['n_guard']; blocked=row['blocked_guard']; cancel=row['unnecessary_cancel_normal']; p95=row.get('matched_completion_ms',{}).get('p95')
        v='—' if p95 is None else f'{p95:.1f}ms'
        table+=f'<tr><th scope="row">{a}</th><td>{normal}/{nn}</td><td>{blocked}/{ng}</td><td>{cancel}/{nn}</td><td>{v}</td></tr>'
        w=0 if nn<=0 else min(100,max(0,normal/nn*100))
        bars+=f'<div class="metric"><strong>{a} 正常成立</strong><div>{normal}/{nn}<div class="bar" aria-hidden="true"><span style="width:{w:.1f}%"></span></div></div></div>'
    ab=next(x for x in truth if x['mode']=='D')
    fb=next(x for x in truth if x['mode']=='F')
    compare=f"<p>D/Fとも異常防止 {fb['blocked_guard']}/{fb['n_guard']}、正常成立 {fb['success_normal']}/{fb['n_normal']}。初回入力から正しい完了までのp95はD {ab['matched_completion_ms']['p95']:.1f}ms、F {fb['matched_completion_ms']['p95']:.1f}ms。この差にはFの待機・再入力対照が含まれ、特定装置の性能差や一般的なFの欠点を示しません。</p>"
    return header+table+'</tbody></table>'+bars+compare+orig
def render(file):
    case=(p/file).read_text()
    for mark,value in {'__EXHIBIT__':paragraphs(notes.get('exhibit',[
        '第8次固定：Appleの開室16/16、説明項目の展開96/96。一方、開室直後のopacity 0は11/16。原因確定ではありません。',
        'Chrome旧95/96の初回タイムアウトは保持。再試行成功で初回失敗を消しません。']
    )), '__GATES__':paragraphs(notes.get('gates',[
        '原証拠44件は引継ぎ依頼 LM-ER44-20261214 を継続。旧正式保全の3件と新規分は別です。',
        '物理iPhone・Windows実起動・家庭内LANは実測原票がなければ未試験。正式受入・本番適用・マージ・公開と、研究の合格は別です。']
    )), '__METRIC__':metrics(), '__ENGINE__':engine,
      '__DATA__':json.dumps({k:data[k] for k in ['perEngineMode'] if k in data},ensure_ascii=False).replace('<','\\u003c'),
      '__PORTAL__':(p/'portal.js').read_text()}.items():
        case=case.replace(mark,value)
    return case
(p/'Loading-FF-FS.html').write_text(render('portal-template.html'))
(p/'Loading-FF-FS-Static.html').write_text(render('static-template.html'))
