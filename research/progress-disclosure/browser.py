from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys
here=Path(__file__).resolve().parent
rows=[]
with sync_playwright() as pw:
  for engine, exe in zip(('chromium','webkit'),sys.argv[1:]):
    b=getattr(pw,engine).launch(executable_path=exe)
    for w in (1280,390):
      ctx=b.new_context(viewport=dict(width=w,height=850), reduced_motion='reduce' if w==390 else 'no-preference')
      page=ctx.new_page();errs=[]
      page.on('pageerror',lambda e:errs.append(str(e)))
      page.route('http*://**/*',lambda route:route.abort())
      page.goto((here/'index.html').as_uri())
      def test(name, ok):
        rows.append(dict(engine=engine,width=w,test=name,ok=bool(ok)))
        assert ok,rows[-1]
      def loc(key): return page.locator('#'+key)
      def click(key): loc(key).click()
      def copy(): return loc('smart-state').inner_text()
      def disclose(): return [loc('count').is_visible(),loc('smart-busy').is_visible(),loc('simple-busy').is_visible()]
      def count(): return loc('count').get_attribute('aria-valuetext')
      test('starts clean, no horizontal overflow',disclose()==[False,False,False] and page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
      click('step')
      test('unknown total is not a percent/count',disclose()==[False,True,True] and '総数はまだ不明' in copy())
      test('reduced motion cue',loc('smart-busy').evaluate("e=>getComputedStyle(e,'::after').animationName") == ('none' if w==390 else 'slide'))
      if engine=='chromium' and w==390: page.screenshot(path=str(here/'progress-mobile.png'),full_page=True)
      click('step');click('step');click('step')
      test('disclosed count with simple view still working',disclose()==[True,False,True] and count()=='4件中2件' and loc('simple-state').inner_text()=='作業中…')
      if engine=='chromium' and w==1280: page.screenshot(path=str(here/'progress-pc.png'),full_page=True)
      click('step');click('step')
      test('done count and no working signal',disclose()==[True,False,False] and count()=='4件中4件' and '完了' in copy())
      loc('scenario').select_option('fail');click('retry');click('step');click('step');click('step');click('step')
      test('failure is terminal, never success',disclose()==[False,False,False] and '失敗' in copy() and loc('step').is_disabled())
      click('retry')
      test('retry returns to unknown without old count',disclose()==[False,True,True] and count()=='4件中0件')
      click('cancel')
      test('cancel is explicit and keyboard focus moves to retry',disclose()==[False,False,False] and '中止しました' in copy() and loc('retry').evaluate('e=>e===document.activeElement'))
      test('no page errors',not errs)
      ctx.close()
    b.close()
(here/'progress-browser.json').write_text(json.dumps(rows,indent=2,ensure_ascii=False)+'\n')
print(f'{sum(r["ok"] for r in rows)}/{len(rows)}')
