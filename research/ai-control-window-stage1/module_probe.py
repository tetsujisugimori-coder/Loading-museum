import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
import hashlib,sys
d=Path(__file__).resolve().parent
paths=('hosts.js','hosts.css','lens.js','scout.js','scout.css')
parts={x:(d/x).read_text() for x in paths}
print({x:hashlib.sha256((d/x).read_bytes()).hexdigest() for x in parts})
html='''<!doctype html><meta charset="utf-8"><style>body {display:grid; grid-template-columns:minmax(0,65%) minmax(0,35%);width:calc(100% - 16px); margin:8px}'''+parts['hosts.css']+parts['scout.css']+'''</style><div id="source"></div><div id="panel"></div>'''+''.join('<script>'+parts[x]+'</script>' for x in ('hosts.js','lens.js','scout.js'))+'''<script>const model=ACWHosts.mount(source,'museum'), lens=ACWLens.mount(model.surface), scout=ACWScout.mount({host:model.surface,panel,registry:model.registry});</script>'''
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path=sys.argv[1])
 page=br.new_page()
 page.set_content(html)
 for key,element in [('document','table'),('archive','img'),('math','svg'),('settings','button')]:
  page.evaluate("(key)=>{model.setScene(key);lens.update({distortion:0,zoom:2});lens.show();const r=model.surface.getBoundingClientRect();lens.move(r.left+r.width/2,r.top+r.height/3);}",key)
  page.wait_for_function("(element)=>document.querySelector('[data-acw-lens=ready] [data-acw-region=uniform] '+element)",arg=element)
  info=page.evaluate("(element)=>{const r=document.querySelector('[data-acw-lens] [data-acw-region=uniform]'),n=r.querySelector(element);return [n.tagName, new DOMMatrix(getComputedStyle(r.firstElementChild).transform).a, n.width ?? null, n.naturalWidth ?? null]}",element)
  assert info[1]==2, info
  print('fixture actual mirror',key,info)
 page.evaluate("lens.hide();scout.setMode('scout');scout.pick('settings-save');document.querySelector('#panel button').click();model.setScene('settings')")
 page.wait_for_function("document.querySelector('.acw-scout-status').textContent.includes('消失')")
 page.wait_for_timeout(420)
 assert '完了' not in page.locator('.acw-scout-status').text_content()
 print('fixture same ID replacement rejected pending result')
 br.close()
