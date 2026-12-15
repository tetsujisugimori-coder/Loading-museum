import json,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
B=Path('/workspace/scratch/e622c1e9421e/yama-work/run-browser')
src,output=sys.argv[1:3]
rows=[]
with sync_playwright() as pw:
 for kind in ('chromium','webkit'):
  exe=B/'chromium' if kind=='chromium' else B/'webkit-2336/pw_run.sh'
  with getattr(pw,kind).launch(executable_path=str(exe),headless=True) as b:
   for width in [390,1280]:
    p=b.new_page(viewport={'width':width,'height':850})
    p.goto(Path(src).as_uri());p.locator('#history-spring').scroll_into_view_if_needed()
    def l(s):return p.locator(s)
    def text(s):return l(s).inner_text()
    def pos(s):
     l(s).scroll_into_view_if_needed()
     z=l(s).bounding_box(); return (z['x']+z['width']/2,z['y']+z['height']/2)
    def run(name,fn):
     try: x=fn(); r={'pass':bool(x)}
     except Exception as e:r={'pass':False,'error':repr(e)}
     rows.append({'name':name,'engine':kind,'version':b.version,'width':width,**r})
    def drag():
     l('#spring-reset').click();l('#spring-mode').select_option('timed')
     x,y=pos('#spring-carry');p.mouse.move(x,y);p.mouse.down()
     p.mouse.move(x+20,y,steps=3)
     p.mouse.move(*pos('[data-spring-folder=studio]'),steps=4)
     p.wait_for_timeout(740)
     first='開きました' in text('#spring-status') and '移動していません' in text('#spring-status')
     p.mouse.move(*pos('#spring-commit'),steps=4);p.mouse.up()
     return first and '配置確定' in text('#spring-status')
    def leave():
     l('#spring-reset').click();l('#spring-mode').select_option('timed')
     x,y=pos('#spring-carry');p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+20,y,steps=3)
     p.mouse.move(*pos('[data-spring-folder=studio]'),steps=3);p.wait_for_timeout(100)
     p.mouse.move(*pos('#spring-status'),steps=3);p.mouse.up();p.wait_for_timeout(730)
     return '取り消し' in text('#spring-status') and '資料庫'==text('#spring-path').strip() and l('#spring-commit').is_disabled()
    run('actual mouse hover opens but does not commit until explicit drop',drag)
    run('pointer departure and release cancel late timer',leave)
    p.close()
Path(output).write_text(json.dumps({'total':len(rows),'passed':sum(x['pass'] for x in rows),'records':rows},ensure_ascii=False,indent=2));print(output,sum(x['pass'] for x in rows),len(rows))
