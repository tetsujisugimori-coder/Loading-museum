import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,extname,sep} from 'node:path';
import {createRequire} from 'node:module';
import {slots} from '../components/application-demo-store.mjs';
import {works} from '../components/catalog.mjs';
const require=createRequire(import.meta.url),pw=require(process.env.AW_PLAYWRIGHT_MODULE||'playwright'),browserName=process.env.AW_BROWSER||'chromium';
assert(['chromium','webkit'].includes(browserName));
const root=fileURLToPath(new URL('../',import.meta.url)),types={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.png':'image/png'};
const server=createServer(async(req,res)=>{try{const path=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!path.startsWith(root.endsWith(sep)?root:root+sep)){res.writeHead(403).end();return}res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream'}).end(await readFile(path))}catch{res.writeHead(404).end()}});
await new Promise((ok,fail)=>{server.on('error',fail);server.listen(0,'127.0.0.1',ok)});
const url='http://127.0.0.1:'+server.address().port+'/application-demo.html',output=process.env.AW_OUTPUT||'work/animation-workshop';
await mkdir(output,{recursive:true});const result={browser:browserName,viewports:[],errors:[],status:'FAIL'};let browser;
try{
 browser=await pw[browserName].launch();
 for(const viewport of [{width:1280,height:900},{width:375,height:800}]){
  const context=await browser.newContext({viewport,reducedMotion:'reduce'}),page=await context.newPage(),$=s=>page.locator(s);
  page.on('pageerror',e=>result.errors.push(String(e.message)));
  const ready=()=>page.waitForFunction(()=>document.querySelectorAll('#slots select').length===5);
  await page.goto(url);await ready();
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  for(const s of slots)assert.deepEqual(new Set(await $('#assign-'+s.id+' option').evaluateAll(a=>a.map(o=>o.value))),new Set(works.map(w=>w.key)));
  const waitForEvent=async(id,work,trigger)=>{
   await $(trigger).click();
   await page.waitForFunction(([id,k])=>document.querySelector('#app').dataset.event===id&&document.querySelector('#eventPanel').dataset.work===k,[id,work],{timeout:3000});
   assert(await page.evaluate(()=>document.querySelector('#appContent').inert));
   const frame=await $('#eventCanvas').evaluate(c=>{const p=c.getContext('2d').getImageData(0,0,c.width,c.height).data;for(let i=4;i<p.length;i+=4)if(p[i]!==p[0]||p[i+1]!==p[1]||p[i+2]!==p[2]||p[i+3]!==p[3])return true;return false});
   assert(frame,'blank effect '+work);
   await page.waitForFunction(()=>document.querySelector('#app').dataset.event==='idle',{},{timeout:10000});
   assert(!(await page.evaluate(()=>document.querySelector('#appContent').inert)));
  };
  await waitForEvent('loading','liquid','#load');assert(await $('#extraNote').isVisible());
  await waitForEvent('transition','iris','#openDetail');assert(await $('#detailView').isVisible());
  await waitForEvent('success','film','#saveNote');assert.match(await $('#appStatus').innerText(),/完了/);
  await $('#assign-sync').selectOption('splitflap');await waitForEvent('sync','splitflap','#sync');
  await $('#background').click();assert.equal(await $('#backgroundCanvas').getAttribute('data-work'),'caustics');assert(await $('#backgroundCanvas').isVisible());
  assert.equal(await $('#app').getAttribute('data-motion'),'reduced');
  await $('#stop').click();assert(!(await $('#backgroundCanvas').isVisible()));
  await $('#assign-loading').selectOption('flipdot');await $('#assign-background').selectOption('voronoi');await $('#reduceMotion').check();await $('#saveAssignments').click();assert.equal(await $('#storageStatus').innerText(),'割り当てを保存しました');
  await page.reload();await ready();assert.equal(await $('#assign-loading').inputValue(),'flipdot');assert.equal(await $('#assign-sync').inputValue(),'splitflap');assert.equal(await $('#assign-background').inputValue(),'voronoi');assert(await $('#reduceMotion').isChecked());assert.equal(await $('#app').getAttribute('data-event'),'idle');assert(!(await $('#backgroundCanvas').isVisible()));
  await $('[data-preset=retro]').click();assert.equal(await $('#assign-success').inputValue(),'flipdot');await $('#restoreAssignments').click();assert.equal(await $('#assign-success').inputValue(),'film');
  await $('[data-test=loading]').click();await $('#stop').click();assert.equal(await $('#app').getAttribute('data-event'),'idle');assert(!(await $('#eventPanel').isVisible()));assert(!(await page.evaluate(()=>document.querySelector('#appContent').inert)));
  result.viewports.push({viewport,optionCount:160,events:['loading','transition','sync','success','background'],nonblank:true,reducedMotion:true,restore:true,cancel:true});
  await context.close();
 }
 assert.deepEqual(result.errors,[]);result.status='PASS';
}finally{await browser?.close();server.close();await writeFile(resolve(output,'application-demo-'+browserName+'.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result))}
