import json,sys,os,hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright
B=Path(os.getenv("LM_BROWSER_ROOT","/workspace/scratch/e622c1e9421e/yama-work/run-browser"))
html,out=sys.argv[1:3]; rows=[]
static=Path(html).with_name("Loading-FT-GG-Static.html")
with sync_playwright() as pw:
 for engine in ['chromium','webkit']:
  exe=B/'chromium' if engine=='chromium' else B/'webkit-2336/pw_run.sh'
  with getattr(pw,engine).launch(executable_path=str(exe),headless=True) as browser:
   for width in [390,1280]:
    c=browser.new_context(viewport={'width':width,'height':850},reduced_motion='reduce')
    p=c.new_page();errors=[];external=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route("http**",lambda r:(external.append(r.request.url),r.abort()))
    p.goto(Path(html).as_uri(),wait_until='domcontentloaded')
    def check(name,fn):
     try:
      res=fn()
      a={'pass':bool(res)} if isinstance(res,bool) else res
     except Exception as e:a={'pass':False,'error':repr(e)}
     rows.append(dict(name=name,engine=engine,version=browser.version,width=width,**a))
    def l(a):return p.locator(a)
    def txt(a):return l(a).inner_text(timeout=3000)
    def clk(a):l(a).click(timeout=3000)
    def val(a):return l(a).input_value(timeout=3000)
    def select(a,v):l(a).select_option(v,timeout=3000)
    check('bootstrap and mobile dimensions',lambda:'自動送信なし' in txt('#boot') and p.evaluate("document.documentElement.scrollWidth<=innerWidth"))
    check('footing existing original kit is explicitly distinguished',lambda:l('#old-kit').get_attribute('href')=='physical-kit/web/FT-GG-Devices.html' and '実機共通入口' in txt('#old-kit'))
    def report():
     clk('#record')
     z=json.loads(val('#physical-json'));return z
    def sheet():
     select('#target','mac-candidate')
     z=report(); return z['formalPass'] is False and z['automaticUpload'] is False and len(z['rows'])==6 and {(x['test'],x['trial']) for x in z['rows']}=={(x,i) for x in ['DN01','DN02'] for i in (1,2,3)} and all(x['operatorStatus']=='NOT_TESTED' for x in z['rows'])
    check('6+6 frozen Mac trial contract and no automatic pass',sheet)
    def ineligible():
     l('#checklist select').first.select_option('MATCH');clk('#record');return not val('#physical-json') and 'バージョン' in txt('#sheet-status')
    check('observation requires environment and cannot auto certify',ineligible)
    def validd():
     choices=l('#device option').evaluate_all("(e)=>e.map(x=>[x.value,x.textContent])")
     k=next(x for x,t in choices if x=='cloud')
     select('#device',k);l('#device-info').fill('engine only; not physical');l('#checklist select').first.select_option('MATCH')
     z=report();return z['environment']==k and z['formalPass'] is False and z['scope']=='manual-observation-only' and sum(x['operatorStatus']=='MATCH' for x in z['rows'])==1
    check('reported match in engine run stays manual and nonformal',validd)
    def isolated():
     select('#target','apple-prior');z=report();return len(z['rows'])==3 and all(x['operatorStatus']=='NOT_TESTED' for x in z['rows']) and z['target']=='apple-prior'
    check('version change does not leak prior rows',isolated)
    def faded():
     select('#readiness-case','parent-fade');select('#readiness-policy','gated')
     return l('#sample-layer').evaluate("e=>getComputedStyle(e).opacity==='0'") and l('#readiness-action').is_disabled() and '準備成立：いいえ' in txt('#states')
    check('ancestor fade does not become readiness',faded)
    def compare():
     select('#readiness-policy','unchecked')
     x=l('#readiness-action').bounding_box(timeout=3000);l('#readiness-action').scroll_into_view_if_needed();x=l('#readiness-action').bounding_box(timeout=3000)
     p.mouse.click(x['x']+x['width']/2,x['y']+x['height']/2)
     return '失敗対照' in txt('#readiness-answer') and '処理未完了' in txt('#outcome')
    check('unchecked ancestor fade delivers actual browser click, not success',compare)
    def progress():
     clk('#readiness-reset');clk('#progress-visual');clk('#verify-result')
     return txt('#pct')=='100%' and '処理未完了' in txt('#outcome') and '結果未確認' in txt('#outcome') and '完了していない' in txt('#readiness-answer')
    check('100% visual only is not processing or result verification',progress)
    def state():
     clk('#settle');clk('#readiness-action');clk('#progress-actual')
     before=txt('#outcome');clk('#verify-result');return '処理完了' in before and '結果未確認' in before and '結果確認済み（合成）' in txt('#outcome')
    check('apply actual start/complete/verify separately',state)
    check('IIE and EAM transfer documented without execution',lambda:'Execution Trust Lab' in txt('#transfer') and ('HOLD' in txt('#transfer') or '正式' in txt('#transfer')))
    # Keyboard-only history contrast if integrated.
    if l('#history-spring').count():
     def hist():
      l('#spring-carry').press('Enter'); old=txt('#spring-status')
      f=l('#spring-folders button').first;f.press('Enter'); opened=txt('#spring-status')
      l('#spring-commit').press('Enter');done=txt('#spring-status')
      return '移動していません' in old and '移動していません' in opened and '配置確定' in done
     check('spring history keyboard opens without commit; commit once',hist)
     def escape():
      clk('#spring-reset');l('#spring-carry').press('Enter');l('#spring-folders button').first.press('Enter');p.keyboard.press('Escape')
      return '取り消し' in txt('#spring-status') and l('#spring-commit').is_disabled() and p.evaluate("document.activeElement.id==='spring-carry'")
     check('historical Escape clears path and restores focus',escape)
    check('no script error or HTTP requests',lambda:not errors and not external)
    c.close()
    if static.exists():
     with browser.new_context(java_script_enabled=False,viewport={'width':width,'height':850}) as z:
      page=z.new_page();page.goto(static.as_uri(),wait_until='domcontentloaded');text=page.locator('body').inner_text(timeout=3000)
      check('static JS-off labels both series and no physical claim',lambda:('Apple' in text and 'Macintosh' in text and 'HOLD' in text and ('未試験' in text or '未実施' in text)))
path=Path(html)
Path(out).write_text(json.dumps({'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'static_sha256':hashlib.sha256(static.read_bytes()).hexdigest() if static.exists() else None,'total':len(rows),'passed':sum(x['pass'] for x in rows),'records':rows},ensure_ascii=False,indent=2))
print(out,sum(x['pass'] for x in rows),len(rows))
