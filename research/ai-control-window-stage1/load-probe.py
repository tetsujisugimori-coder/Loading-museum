from pathlib import Path
from playwright.sync_api import sync_playwright
import sys, hashlib, json
f=Path(sys.argv[1]).resolve()
print('INPUT',hashlib.sha256(f.read_bytes()).hexdigest())
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=sys.argv[2])
 for preset in 'BCB':
  c=b.new_context(viewport={'width':1280,'height':900})
  page=c.new_page(); page.goto(f.as_uri()); page.locator(f'[data-optics={preset}]').click()
  src=page.locator('[data-lens-source]').first;src.scroll_into_view_if_needed()
  dev=c.new_cdp_session(page);dev.send('Performance.enable')
  def read():
   return {m['name']:m['value'] for m in dev.send('Performance.getMetrics')['metrics']}
  a=read()
  stats=page.evaluate("""async()=>{
    const src=document.querySelector("[data-lens-source][data-acw-surface]"),r=src.getBoundingClientRect();
    const dt=[];let prev=performance.now(), maxLayers=0;
    for(let i=0;i<90;i++) {await new Promise(requestAnimationFrame);const n=performance.now();dt.push(n-prev);prev=n;
      const l=document.querySelectorAll("[data-acw-region]"); maxLayers=Math.max(maxLayers,l.length);
      src.dispatchEvent(new PointerEvent('pointermove',{clientX:r.left+r.width*(0.3+(i%20)/50),clientY:r.top+Math.min(r.height/2,130),pointerType:'mouse',bubbles:true}));
    }
    const s=dt.slice(5).sort((a,b)=>a-b);return {samples:s.length,p50ms:s[Math.floor(s.length*.5)],p95ms:s[Math.floor(s.length*.95)],maxLayers};
  }""")
  z=read()
  print(json.dumps({'browser':b.version,'preset':preset,'viewport':'1280x900','method':'rAF synthetic host pointer motion (85 intervals), headless cloud, not GPU memory or iPhone',**stats,'initialUsedJSHeap':a.get('JSHeapUsedSize'),'finalUsedJSHeap':z.get('JSHeapUsedSize'),'initialDOMNodes':a.get('Nodes'),'finalDOMNodes':z.get('Nodes')}))
  c.close()
 b.close()
