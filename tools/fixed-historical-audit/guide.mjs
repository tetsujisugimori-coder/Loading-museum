import { createServer } from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const [rootArg, out, label] = process.argv.slice(2);
assert.ok(["apple","mac"].includes(label));
const pw = await import(pathToFileURL(process.env.PW_MODULE));
const root = resolve(rootArg);
const base = "/Loading-museum/";
const types = {".html":"text/html; charset=utf-8",".js":"text/javascript",".mjs":"text/javascript",".css":"text/css",".svg":"image/svg+xml",".png":"image/png",".woff2":"font/woff2",".json":"application/json",".txt":"text/plain"};
const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url,"http://127.0.0.1").pathname);
    if (!path.startsWith(base)) throw new Error("wrong base");
    const file = resolve(root, path.slice(base.length)+(path.endsWith("/")?"index.html":""));
    if (!file.startsWith(root+sep)) throw new Error("outside static root");
    const bytes = await readFile(file);
    res.writeHead(200, {"Content-Type":types[extname(file)]??"application/octet-stream"}); res.end(bytes);
  } catch { res.writeHead(404);res.end("Not found"); }
});
await new Promise(ok=>server.listen(0,"127.0.0.1",ok));
const origin = "http://127.0.0.1:"+server.address().port;
const results=[];
async function check(page, width, reduced, row) {
  await page.goto(origin+base);
  const roomId = label === "apple" ? "apple-early-era-room" : "macintosh-birth-room";
  const toggle = page.locator("#"+roomId+"-toggle");
  const panel = page.locator("#"+roomId+"-panel");
  await toggle.press("Enter");
  await page.waitForFunction(id => document.querySelector("#"+id+"-toggle")?.getAttribute("aria-expanded")==="true",roomId);
  assert.equal(await panel.getAttribute("aria-hidden"),"false");
  row.checks.push("keyboard-opens-room");
  if (label==="apple") {
    const guide = panel.locator(".appleBeginnerGuide");
    const chapters = guide.locator(".appleTourGuide select");
    await chapters.selectOption("apple-two-basic");
    assert.equal(await guide.getByRole("link",{name:"この章を読む"}).getAttribute("href"),"#apple-tour-apple-two-basic");
    assert.equal(await guide.getByRole("link",{name:"詳しい解説へ"}).getAttribute("href"),"#apple-two-basic-details");
    await guide.getByRole("link",{name:"詳しい解説へ"}).press("Enter");
    await page.waitForFunction(()=>document.querySelector("#apple-two-basic-details")?.open===true);
    row.checks.push("chapter-direct-link-and-detail-synchronized");
    await guide.getByRole("button",{name:"初心者向け入門ツアーをリセット"}).press("Enter");
    assert.equal(await chapters.inputValue(),reduced?"media-comparison":"apple-one-setup");
    if (!reduced) {
      await guide.getByRole("button",{name:"初心者向け入門ツアーを再生"}).press("Enter");
      await guide.getByRole("button",{name:"初心者向け入門ツアーを一時停止"}).press("Enter");
      const paused = await chapters.inputValue();
      await guide.getByRole("button",{name:"初心者向け入門ツアーを再開"}).waitFor();
      assert.equal(paused,"apple-one-setup");
    }
    row.checks.push(reduced?"reduced-motion-static-final":"play-pause-reset");
    await guide.locator(".appleTourGuide").scrollIntoViewIfNeeded();
    assert.ok(await guide.locator(".appleTourGuide").evaluate(el=>el.getBoundingClientRect().right <= window.innerWidth+2));
  } else {
    const win=panel.locator("#window-controls");
    const guide=win.locator(".macWindowGuide");
    await win.getByRole("button",{name:"Calculatorを前面へ"}).press("Enter");
    assert.equal(await win.locator('.macFinderWindow[aria-label="Calculator"]').getAttribute("data-front"),"true");
    await page.waitForFunction(()=>document.querySelector(".macWindowGuide")?.innerText.includes("前面: Calculator"));
    assert.match(await guide.innerText(),/前面: Calculator/);
    await win.getByRole("button",{name:"前面の窓を右へ移動"}).press("Enter");
    await page.waitForFunction(()=>document.querySelector(".macWindowGuide")?.innerText.includes("Calculatorの位置 (102, 72)"));
    assert.match(await guide.innerText(),/Calculatorの位置 \(102, 72\)/);
    row.checks.push("window-front-and-geometry-guide-synchronized");
    const calc=win.locator('.macFinderWindow[aria-label="Calculator"] .macFinderTitle b');
    await calc.scrollIntoViewIfNeeded();
    const box=await calc.boundingBox();
    assert.ok(box?.width);
    const x=box.x+box.width/2,y=box.y+box.height/2;
    await page.mouse.move(x,y); await page.mouse.down(); await page.mouse.move(x+14,y+8,{steps:3});
    await win.locator(".macWindowPreview").waitFor();
    await page.keyboard.press("Escape"); await page.mouse.up();
    assert.equal(await win.locator(".macWindowPreview").count(),0);
    assert.match(await guide.innerText(),/取り消しました/);
    assert.match(await guide.innerText(),/Calculatorの位置 \(102, 72\)/);
    await win.getByRole("button",{name:"窓を初期状態に戻す"}).press("Enter");
    assert.match(await guide.innerText(),/前面: Read Me/);
    row.checks.push("escape-discard-geometry-and-reset");
    if(reduced){
      await panel.getByRole("button",{name:"電源を入れる",exact:true}).first().press("Enter");
      await panel.getByRole("button",{name:/ディスク.*挿入/}).first().waitFor();
      row.checks.push("reduced-motion-boot-direct-to-disk");
    }
    await guide.scrollIntoViewIfNeeded();
    assert.ok(await guide.evaluate(el=>el.getBoundingClientRect().right <= window.innerWidth+2));
  }
  row.checks.push("guide-within-viewport");
  await page.screenshot({path:resolve(out,`${label}-${row.browser}-${width}-${reduced?"reduce":"normal"}.png`)});
  await panel.getByRole("button",{name:"展示室を閉じる",exact:true}).press("Enter");
  await page.waitForFunction(id => document.activeElement?.id===id+"-toggle" && document.querySelector("#"+id+"-toggle")?.getAttribute("aria-expanded")==="false",roomId);
  row.checks.push("close-restores-focus");
}
try {
  for (const engine of ["chromium","webkit"]) {
    let browser;
    try { browser=await pw[engine].launch(process.env["LM_"+engine.toUpperCase()] ? {executablePath:process.env["LM_"+engine.toUpperCase()],...(engine==="chromium"?{args:["--no-sandbox"]}:{})}:{}); }
    catch(error){results.push({browser:engine,pass:false,error:String(error)});continue;}
    try {
      for (const width of [390,1280]) for (const reduced of [false,true]) {
        const page=await browser.newPage({viewport:{width,height:860},reducedMotion:reduced?"reduce":"no-preference"});
        page.setDefaultTimeout(8000);
        await page.route("**/*",r=>r.request().url().startsWith(origin+"/")?r.continue():r.abort());
        const row={browser:engine,width,reduced,checks:[],pass:false};
        try{ await check(page,width,reduced,row);row.pass=true; } catch(error){row.error=String(error);}
        results.push(row);
        await page.close();
      }
    } finally {await browser.close();}
  }
} finally {
  await writeFile(resolve(out,"guide-results.json"), JSON.stringify(results,null,2));
  console.log(JSON.stringify(results));
  server.close();
}
if(results.length!==8 || results.some(r=>!r.pass)) process.exitCode=1;
