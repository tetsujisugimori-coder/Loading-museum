from playwright.sync_api import sync_playwright
import sys,json,pathlib,hashlib
html=pathlib.Path(__file__).with_name('AI-Control-Window-v2.html'); root=pathlib.Path(sys.argv[2]) if len(sys.argv)>2 else html.parent
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=sys.argv[1]); c=b.new_context(viewport={'width':1280,'height':920}); page=c.new_page();page.goto(html.as_uri());session=c.new_cdp_session(page);session.send('Performance.enable')
 print('Fixed SHA256',hashlib.sha256(html.read_bytes()).hexdigest(),b.version)
 for mode in ['uniform','fisheye','uniform']:
  page.locator('#lens-preset').select_option(mode);src=page.locator('#host-root [data-lens-source]');src.scroll_into_view_if_needed();page.wait_for_timeout(80)
  data=page.evaluate("""async()=>{const e=document.querySelector('#host-root [data-lens-source]'),r=e.getBoundingClientRect();let prev=performance.now(),times=[];for(let i=0;i<90;i++){await new Promise(requestAnimationFrame);const a=performance.now();times.push(a-prev);prev=a;e.dispatchEvent(new PointerEvent('pointermove',{clientX:r.left+r.width*(.34+(i%14)/80),clientY:r.top+80,pointerType:'mouse',bubbles:true}));}const t=times.slice(5).sort((a,b)=>a-b);return {layers:document.querySelectorAll('[data-acw-region]').length,N:t.length,p50ms:t[Math.floor(t.length*.5)],p95ms:t[Math.floor(t.length*.95)]};}""")
  metrics={n['name']:n['value'] for n in session.send('Performance.getMetrics')['metrics']}
  print(json.dumps(dict(mode=mode,jsHeap=metrics.get('JSHeapUsedSize'),**data)),flush=True)
 page.close()
 for w in [390,1280]:
  t=b.new_page(viewport={'width':w,'height':950});t.goto(html.as_uri());t.wait_for_timeout(100)
  t.screenshot(path=str(root/f'Lens-v2-{w}.png'));t.close()
 b.close()
