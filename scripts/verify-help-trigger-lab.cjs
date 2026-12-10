const { chromium, webkit }=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {readFileSync}=require('node:fs'), {createServer}=require('node:http'), path=require('node:path'), assert=require('node:assert/strict');
const root=path.resolve('public/research');
const output=process.env.SCREENSHOT_OUTPUT||'.';
const types={'.mjs':'text/javascript','.html':'text/html; charset=UTF-8','.json':'application/json'};
const known=new Set(['/assistant-triggers/index.html','/assistant-triggers/view.mjs','/assistant-triggers/trigger.mjs','/common-help/index.html','/common-help/ai-reference.json']);
const server=createServer((req,res)=>{const p=req.url?.split('?')[0];if(!known.has(p)){res.writeHead(404).end();return;}res.setHeader('content-type',types[path.extname(p)]);res.end(readFileSync(root+p));});
(async()=>{
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
for (const [name,type,executablePath] of [['chromium',chromium,process.env.CHROMIUM_EXECUTABLE],['webkit',webkit,process.env.WEBKIT_EXECUTABLE]]) {
 const b=await type.launch({executablePath,headless:true,...(name==='chromium'?{args:['--no-sandbox']}:{} )});
 try {
 for(const width of [390,1280]){
  const page=await b.newPage({viewport:{width,height:930}}), errors=[], external=[];
  page.on('pageerror',error=>errors.push(String(error)));page.on('request',r=>{if(!r.url().startsWith(base))external.push(r.url());});
  await page.goto(base+'/assistant-triggers/index.html');
  await page.locator('#events input[value=error]').check();
  await page.locator('#send').click();
  assert.match(await page.locator('#log li').first().textContent(),/呼び出しのみ/);
  await page.locator('input[value=gentle]').check();
  await page.locator('#events input[value=stuck]').check();
  await page.locator('#send').click();
  assert.match(await page.locator('#log li').first().textContent(),/自動案内： エラー/);
  await page.locator('#send').press('Enter');
  assert.match(await page.locator('#log li').first().textContent(),/間隔の制限/);
  await page.locator('input[value=reject]').check();
  await page.locator('#send').click();
  assert.match(await page.locator('#log li').first().textContent(),/介入拒否/);
  await page.locator('input[value=reject]').uncheck();
  await page.locator('input[value=request]').check();
  await page.locator('#send').click();
  assert.match(await page.locator('#log li').first().textContent(),/明示呼び出し/);
  const over=()=>page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);assert.equal(await over(),false);
  await page.screenshot({path:output+'/assistant-'+name+'-'+width+'.png',fullPage:true});
  await page.goto(base+'/common-help/index.html'); assert.equal(await page.locator('article').count(),3);
  await page.locator('a[href="#loading-museum.spring-folders.timed-navigation"]').click();
  assert.match(page.url(),/#loading-museum.spring-folders.timed-navigation$/);
  await page.locator('summary').click();
  assert.equal(await page.locator('details').evaluate(el=>el.open),true);
  assert.equal(await over(),false);
  const res=await page.request.get(base+'/common-help/ai-reference.json');assert.equal((await res.json()).length,3);
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  await page.screenshot({path:output+'/help-'+name+'-'+width+'.png'});
  await page.close();
  console.log(name,width,'AJ+AG PASS');
 }
 } finally {await b.close();}
}
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
