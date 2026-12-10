import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {execFileSync} from "node:child_process";
import {buildOutputs,validate} from "./build.mjs";

const original=JSON.parse(readFileSync(new URL("./catalog.json",import.meta.url),"utf8"));
for (const [description,damage] of [
  ["unknown ID", a=>a[0].featureId="loading-museum.missing"],
  ["older release", a=>a[0].version="3".repeat(40)],
  ["missing live control", a=>a[0].controls.undo="delete"],
  ["required recovery omitted", a=>delete a[0].recovery],
  ["unregistered relation",a=>a[0].related.push("loading-museum.missing")],
  ["self-reference",a=>a[0].related.push(a[0].featureId)],
  ["duplicate ID",a=>a.push(a[0])],
  ["request for execution",a=>a[0].permissions="execute"],
  ["extra privilege field",a=>a[0].capability=["storage-write"]],
  ["foreign or mutable source URL",a=>a[0].source="https://example.test/main/index.html"],
  ["wrong review date",a=>a[0].reviewDate="2026-02-31"],
  ["empty user procedure",a=>a[0].steps[0]=""],
]) {
  test(description,()=>{const a=structuredClone(original);damage(a);assert.throws(()=>validate(a),TypeError);});
}
test("two projections are generated and contain no active controls or tool declaration",()=>{
  const generated=buildOutputs(original);
  for(const [name,data] of Object.entries(generated)){
    assert.equal(data,readFileSync(new URL("../../public/research/common-help/"+name,import.meta.url),"utf8"));
  }
  const [json]=JSON.parse(generated["ai-reference.json"]);
  assert.equal(json.permissions,"read-only-reference");
  assert.ok(!("controls" in json));
  assert.doesNotMatch(generated["index.html"],/<(?:script|iframe|form|button)\b/i);
});

test("rendered prose cannot produce executable DOM",()=>{
  const a=structuredClone(original);
  a[0].purpose='<img src=x onerror="alert(1)">';
  const {["index.html"]: html}=buildOutputs(a);
  assert.doesNotMatch(html,/<img/);
  assert.match(html,/&lt;img/);
});

test("pinned product has the reviewed control names, defaults and order",()=>{
  const [item]=original;
  const html=execFileSync("git",["show",item.version+":"+item.sourcePath],{encoding:"utf8"});
  assert.match(html,/<button type="button" id="technical" aria-pressed="false">技術解説<\/button>/);
  assert.match(html,/<section id="technical-panel" hidden/);
  assert.match(html,/<select name="rule">[\s\S]*?<option value="replace">Replace（置き換え）<\/option>[\s\S]*?<option value="or">Paint（OR）<\/option>[\s\S]*?<option value="xor">Invert（XOR）<\/option>/);
  assert.match(html,/<button class="primary" type="submit">矩形を転送<\/button>/);
  assert.match(html,/<button type="button" id="undo" disabled>取り消す<\/button>/);
  assert.match(html,/<button type="button" id="reset">初期画面に戻す<\/button>/);
  assert.match(item.steps[0],/技術解説/);
  assert.match(item.steps[2],/合成ルール.*Replace.*Paint.*Invert/);
  assert.match(item.steps[3],/矩形を転送/);
  assert.match(item.recovery,/取り消す.*初期画面に戻す/);
  assert.ok(!item.steps.some(step=>/(自動|権限|実行許可)/u.test(step)));
});

function pinned(item){
 return execFileSync("git",["show",item.version+":"+item.sourcePath],{encoding:"utf8"});
}
test("Selection source has three views on distinct native selection groups",()=>{
 const item=original.find(r=>r.featureId.endsWith("selection.appearance")); const html=pinned(item);
 for(const value of ["standard","round","experiment"]) assert.match(html,new RegExp('type="radio" name="look" value="'+value+'"'));
 assert.match(html,/type="checkbox" name="prep"/); assert.match(html,/type="radio" name="pickup"/);
 assert.match(html,/type="checkbox" id="all"/); assert.match(html,/id="reset" type="button">選択を初期化/);
 assert.match(item.recovery,/選択を初期化/);
});
test("Spring source exposes carry and drop separately with nonhistorical delay and cancellation",()=>{
 const item=original.find(r=>r.featureId.endsWith("spring-folders.timed-navigation")); const html=pinned(item);
 assert.match(html,/id="carry"[^>]*type="button"/); assert.match(html,/id="drop" type="button" disabled/);
 assert.match(html,/for="delay">待機時間を比較（展示用）/); assert.match(html,/id="abort" type="button" disabled>取り消す/);
 assert.match(html,/e.key==='Escape'/); assert.match(item.recovery,/Escape/);
});
test("both projections retain existing ID and link two frozen comparison features without active capability",()=>{
 const outputs=buildOutputs(original); const rows=JSON.parse(outputs["ai-reference.json"]);
 assert.equal(rows.length,3);
 for(const record of rows) {
  assert.match(outputs["index.html"],new RegExp('id="'+record.featureId+'"'));
  assert.equal(record.permissions,"read-only-reference");
  assert.equal(record.controls,undefined);
 }
 assert.match(outputs["index.html"],/href="#loading-museum.selection.appearance"/);
 assert.match(outputs["index.html"],/href="#loading-museum.spring-folders.timed-navigation"/);
});
