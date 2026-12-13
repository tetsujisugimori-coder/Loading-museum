const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),{pathToFileURL}=require('node:url');
const base=process.cwd(),PW=base+'/yama-work/repo/node_modules/playwright', {chromium,webkit}=require(PW);
const artifact=__dirname+'/Loading-Museum-CX-DM-Review.html',bts=fs.readFileSync(artifact);
const server=http.createServer((q,r)=>{if(q.url!=='/'){r.writeHead(404);return r.end()}r.setHeader('Content-Type','text/html; charset=utf-8');r.end(bts)});
const rows=[],widths=[320,375,390,430,768,1280], rooms=[['exhibits','展示確認室'],['workshop','UI部品工房'],['faults','故障実験室'],['testroom','共通試験室'],['evidenceroom','証拠確認室'],['acceptance','受入審査室'],['liaison','研究連携室']];
(async()=>{
await new Promise(r=>server.listen(0,'127.0.0.1',r));const host='http://127.0.0.1:'+server.address().port;
for(const [name,client,rel] of [['Chromium',chromium,'chromium'],['WPE',webkit,'webkit-2336/pw_run.sh']]){
const browser=await client.launch({headless:true,executablePath:base+'/yama-work/run-browser/'+rel});
await Promise.all(widths.map(async width=>{
const page=await browser.newPage({viewport:{width,height:880},offline:name==='Chromium'}), out={name,width,version:browser.version(),checks:[],failures:[]};rows.push(out);page.setDefaultTimeout(3500);
let external=0;const errors=[];page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(host+'/'))external++});page.on('pageerror',e=>errors.push(e.message));
const test=async(label,fn)=>{try{await fn();out.checks.push(label)}catch(e){out.failures.push({label,error:e.message})}};
const nav=id=>page.locator('[data-lm-room="'+id+'"]').click();
const text=s=>page.locator(s).textContent();
const noOverflow=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
try{
await page.goto(name==='Chromium'?pathToFileURL(artifact).href:host);
for(const [id,label] of rooms)await test('room '+id,async()=>{await nav(id);assert.equal((await text('#'+id+' > h2')).trim(),label);assert.equal(await page.locator('.lm-main > section:visible').count(),1);assert.equal(await noOverflow(),true)});
await test('exhibit sources',async()=>{await nav('exhibits');await page.locator('#history summary').click();assert.equal(await page.locator('#history a[href*="computerhistory.org"]:visible').count(),2)});
await test('stable IDs through filter, sorting, confirmation',async()=>{await nav('workshop');await page.locator('[data-item-id="ev-ci"]').check();await page.selectOption('[data-selection-control="sort"]','descending');await page.selectOption('[data-selection-control="filter"]','test');await page.locator('[data-selection-action="apply"]').click();const s=await page.evaluate(()=>loadingMuseumSelection.snapshot());assert.ok(s.selectedIds.includes('ev-ci'));assert.ok(s.actionIds.includes('ev-ci'));assert.ok(!s.visibleIds.includes('ev-ci'));assert.equal(await noOverflow(),true)});
await test('100% processed and verification fails independently',async()=>{await page.selectOption('[data-pg-setting="scenario"]','verification-fail');await page.locator('[data-pg-action="start"]').click();await page.waitForFunction(()=>loadingMuseumProgress.snapshot().phase==='mismatch',null,{timeout:10000});assert.equal((await text('[data-pg-percent-text]')).trim(),'100%');assert.match(await text('[data-pg-verification]'),/不一致/);assert.match(await text('[data-pg-saved]'),/未実施/);assert.equal(await noOverflow(),true)});
await test('unknown total never displays percentage',async()=>{await page.selectOption('[data-pg-setting="mode"]','unknown');await page.selectOption('[data-pg-setting="scenario"]','normal');await page.locator('[data-pg-action="start"]').click();await page.waitForFunction(()=>loadingMuseumProgress.snapshot().phase==='success',null,{timeout:12000});assert.equal(await page.locator('[data-progress-percent]').isVisible(),false);assert.match(await text('[data-progress-count]'),/不明/)});
await test('synthetic save and readback are distinct',async()=>{assert.match(await text('#storage [data-storage-mode]'),/合成/);await page.locator('#storage-draft').fill('実験メモ');await page.locator('[data-storage-action="save"]').click();await page.waitForFunction(()=>document.querySelector('[data-storage-status]').dataset.state==='written');await page.locator('[data-storage-action="verify"]').click();await page.waitForFunction(()=>document.querySelector('[data-storage-status]').dataset.state==='verified');assert.equal(await noOverflow(),true)});
await test('12 normal/fault pairs',async()=>{await nav('faults');await page.locator('[data-tests-fixtures]').click();assert.equal(await page.locator('[data-tests-rows] tr').count(),12);assert.match(await text('[data-tests-fixture-status]'),/24\/24.*PASS/);assert.equal(await noOverflow(),true)});
await test('specified fault scenario controls',async()=>{await nav('faults');const q=page.locator('#cx-fault'),ans=()=>text('#cx-fault-answer');const expected={lost:/対象消失/,wrong:/ID不一致/,stop:/一時停止/,timeout:/期限超過/,post100:/100%.*FAIL/,offline:/通信切断.*UNKNOWN/,conflict:/隔離/,late:/旧試行/,missing:/証拠なし/,hash:/不一致/,restore:/復元FAIL/,unknown:/最新世代UNKNOWN/};assert.equal(await q.locator('option').count(),12);for(const [id,matcher] of Object.entries(expected)){await q.selectOption(id);assert.match(await ans(),matcher);if(id==='offline')assert.match(await text('#cx-fault-state'),/オフライン／未観測/);await page.locator('#cx-fault-mode').click();assert.match(await ans(),/合成対照一致・正式受入ではない/);assert.equal(await noOverflow(),true);}});
await test('device and acceptance distinct',async()=>{await nav('testroom');await page.selectOption('#cx-target','mac');assert.match(await text('#cx-test'),/NOT_TESTED/);await nav('acceptance');await page.selectOption('#cx-review','mac');assert.match(await text('#cx-gate'),/旧版/);assert.match(await text('#cx-gate'),/正式受入を判定しません/)});
await test('runtime and external quiet',async()=>{assert.equal(external,0);assert.deepEqual(errors,[])});
}catch(e){out.failures.push({label:'open',error:e.message})}
out.status=out.failures.length?'FAIL':'PASS';await page.close();
}));await browser.close();}
fs.writeFileSync(__dirname+'/browser-results.json',JSON.stringify({runUTC:new Date().toISOString(),node:process.version,playwright:require(PW+'/package.json').version,rows},null,2));
console.log(JSON.stringify(rows.map(({name,width,status,checks,failures})=>({name,width,status,n:checks.length,failures})),null,2));
server.close();if(rows.some(x=>x.status!=='PASS'))process.exitCode=1;
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
