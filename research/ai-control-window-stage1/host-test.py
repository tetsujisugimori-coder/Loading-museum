"""Separate host contract, Chromium and WPE; doesn't test composed tool."""
import os,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
d=Path(__file__).parent
html='<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0;padding:8px}'+(d/'hosts.css').read_text()+'</style><div id="a"></div><div id="b"></div><script>'+(d/'hosts.js').read_text()+'</script><script>const a=ACWHosts.mount(document.getElementById("a")),b=ACWHosts.mount(document.getElementById("b"),"workbench"); let changes=0; a.root.addEventListener("acw:hostchange",()=>changes++);</script>'
with tempfile.TemporaryDirectory() as temp, sync_playwright() as p:
    file=Path(temp,'host-test.html');file.write_text(html,encoding='utf-8')
    engines=[('chromium',os.getenv('ACW_CHROMIUM')),('webkit',os.getenv('ACW_WEBKIT'))]
    for family,binary in engines:
        if not binary:continue
        browser=getattr(p,family).launch(executable_path=binary)
        for width in (320,390,1280):
            page=browser.new_page(viewport={'width':width,'height':950});req=[]
            page.on('request',lambda r:req.append(r.url) if r.url.startswith('http') else None)
            page.goto(file.as_uri())
            assert page.eval_on_selector('body','el=>el.scrollWidth<=innerWidth')
            assert page.locator('#a [data-acw-id=note-table]').is_visible()
            assert page.evaluate('Boolean(a.registry["note-body"].how)')
            page.locator('#a [data-acw-scene=archive]').click()
            assert page.evaluate('a.surface===a.root.querySelector("[data-lens-source]")')
            page.locator("#a img").wait_for()
            page.wait_for_function("document.querySelector('#a img').complete")
            assert page.eval_on_selector('#a img','im=>im.complete&&im.naturalWidth===480')
            assert page.evaluate('a.lookup("note-body")===null')
            page.locator('#a [data-acw-host-action=mutate]').click()
            assert '2' in page.locator('#a [data-acw-live=note]').inner_text()
            page.locator('#a [data-acw-scene=math]').click()
            assert page.locator('#a svg').is_visible()
            page.locator('#a [data-acw-scene=settings]').click()
            page.locator('#a [data-acw-id=settings-save]').click()
            assert page.locator('#a [data-acw-counter=save]').inner_text()=='1'
            assert page.locator('#b [data-acw-counter=save]').inner_text()=='0'
            page.locator('#a [data-acw-id=settings-delete]').click()
            assert page.locator('#a [data-acw-counter=delete]').inner_text()=='1'
            page.locator('#b [data-acw-id=work-toggle]').click()
            assert '点灯' in page.locator('#b article').inner_text()
            assert page.evaluate('b.setScene("math")===false && changes===6')
            assert not req
            print(f'{family} {browser.version} {width}px 14/14 no network')
            page.close()
        browser.close()
