import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,extname,sep} from 'node:path';
import {createRequire} from 'node:module';
import {works,useCategories} from '../components/catalog.mjs';
const require=createRequire(import.meta.url),pw=require(process.env.AW_PLAYWRIGHT_MODULE||'playwright');
const browserName=process.env.AW_BROWSER||'chromium';
assert(['chromium','webkit'].includes(browserName));const root=fileURLToPath(new URL('../',import.meta.url));
const types={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg'};
const server=createServer(async(req,res)=>{try{const path=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!path.startsWith(root.endsWith(sep)?root:root+sep)){res.writeHead(403).end();return}const bytes=await readFile(path);res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream'}).end(bytes)}catch{res.writeHead(404).end()}});
await new Promise((ok,fail)=>{server.on('error',fail);server.listen(0,'127.0.0.1',ok)});
const url='http://127.0.0.1:'+server.address().port+'/example.html';
const output=process.env.AW_OUTPUT||'work/animation-workshop';await mkdir(output,{recursive:true});
const result={browser:browserName,viewports:[],errors:[],playEvidence:[],status:'FAIL'};let browser;
try{
 browser=await pw[browserName].launch();
 for(const viewport of [{width:1280,height:900},{width:375,height:800}]){
  const context=await browser.newContext({viewport,reducedMotion:'reduce'}),page=await context.newPage();
  page.on('pageerror',e=>result.errors.push(String(e.message)));
  const $=s=>page.locator(s),read=()=>page.evaluate(()=>({key:document.querySelector('#pick').value,name:document.querySelector('#selectedName').textContent,mode:document.querySelector('#mode').value,parameter:document.querySelector('#param').value,speed:document.querySelector('#speed').value,favorite:document.querySelector('#favorite').getAttribute('aria-pressed'),playing:document.querySelector('#play').getAttribute('aria-pressed'),count:document.querySelector('#count').textContent,status:document.querySelector('#saveStatus').textContent}));
  const ready=async(p=page)=>p.waitForFunction(()=>document.querySelectorAll('#pick option').length===32);
  await page.goto(url);await ready();let r=await read();assert.equal(r.key,'caustics');assert.equal(r.playing,'false');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const renders={};for(const w of works){await $('#pick').selectOption(w.key);r=await read();assert.equal(r.name,w.name);assert.equal(r.key,w.key);
   const info=await page.locator('canvas').evaluate(c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let nonuniform=false;for(let i=4;i<d.length;i+=4){if(d[i]!==d[0]||d[i+1]!==d[1]||d[i+2]!==d[2]||d[i+3]!==d[3]){nonuniform=true;break}}return {nonuniform}});
   assert(info.nonuniform,w.key+' blank/solid frame');renders[w.key]=await $('#state').innerText();}
  const counts={};for(const c of useCategories){await $('#category').selectOption(c.id);const expected=works.filter(w=>w.use_categories.includes(c.id)).map(w=>w.key);assert.deepEqual(await $('#pick option').evaluateAll(o=>o.map(x=>x.value)),expected);counts[c.id]=expected.length}
  await $('#category').selectOption('all');await $('#pick').selectOption('spring');await $('#mode').selectOption('panel');await $('#extra').press('End');await $('#param').press('Home');await $('#favorite').click();await $('#pick').selectOption('slice');await $('#mode').selectOption('2');await $('#param').press('End');await $('#speed').press('End');await $('#favorite').click();
  await $('#favoritesOnly').check();assert.deepEqual(await $('#pick option').evaluateAll(o=>o.map(x=>x.value)),['spring','slice']);await $('#save').click();assert.equal((await read()).status,'設定を保存しました');
  await page.reload();await ready();r=await read();assert.deepEqual([r.key,r.mode,r.parameter,r.speed,r.favorite,r.playing],['slice','2','100','200','true','false']);
  await $('#pick').selectOption('spring');r=await read();assert.equal(r.mode,'panel');assert.equal(r.parameter,'0');assert.equal(await $('#extra').inputValue(),'100');
  await $('#favoritesOnly').check();await $('#favorite').click();await $('#favorite').click();assert.equal((await read()).count,'0 / 32件');assert(await $('#pick').isDisabled());assert(await $('#emptyNotice').isVisible());
  await $('#restore').click();r=await read();assert.equal(r.key,'slice');assert.equal(r.favorite,'true');assert.equal(r.count,'32 / 32件');
  const second=await context.newPage();await second.goto(url);await ready(second);await second.locator('#pick').selectOption('beam');await second.locator('#save').click();assert.equal(await second.locator('#saveStatus').innerText(),'設定を保存しました');
  await $('#speed').press('Home');await $('#save').click();assert.match((await read()).status,/保存できません/);await $('#restore').click();assert.equal((await read()).key,'beam');await second.close();await page.bringToFront();
  await $('#pick').selectOption('slice');await $('#mode').selectOption('2');await $('#param').press('Home');await $('#step').click();assert.match(await $('#state').innerText(),/2 \/ 17 層/);
  await $('#pick').selectOption('caustics');
  // No repeated click: record delivered pointer/click events and wait for the
  // observable state after exactly one input. A lost input must still fail.
  const playEvidence={viewport,events:[],observed:[]};result.playEvidence.push(playEvidence);
  await page.exposeFunction('recordPlayEvent',data=>playEvidence.events.push(data));
  await page.evaluate(()=>{const button=document.querySelector('#play');for(const type of ['pointerdown','pointerup','click'])button.addEventListener(type,e=>window.recordPlayEvent({type:e.type,pressed:button.getAttribute('aria-pressed'),trusted:e.isTrusted}));});
  for(const expected of ['true','false']){await $('#play').click();try{await page.waitForFunction(v=>document.querySelector('#play').getAttribute('aria-pressed')===v,expected,{timeout:3000});}finally{playEvidence.observed.push({expected,actual:(await read()).playing});}}
  assert.deepEqual(playEvidence.observed.map(o=>o.actual),['true','false']);
  result.viewports.push({viewport,works:Object.keys(renders).length,renderers:renders,categoryCounts:counts,persistence:'PASS',emptyFavorites:'PASS',staleWrite:'PASS',step:'PASS'});
  await context.close();
 }
 const ctx=await browser.newContext(),page=await ctx.newPage();await page.addInitScript(()=>{Storage.prototype.setItem=function(){throw new Error('Restricted storage')}});
 await page.goto(url);await page.waitForFunction(()=>document.querySelectorAll('#pick option').length===32);await page.locator('#save').click();assert.match(await page.locator('#saveStatus').innerText(),/保存できません/);await ctx.close();result.storageFailure='PASS';
 assert.deepEqual(result.errors,[]);result.status='PASS';
}finally{await browser?.close();server.close();await writeFile(resolve(output,'browser-'+browserName+'.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result))}
