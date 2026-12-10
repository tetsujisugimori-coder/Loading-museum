import { isDeepStrictEqual } from "node:util";
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

// Reviewed release bindings: these identify exactly the shipped instructions
// and the source they describe, not any permission to operate.
const context = Object.freeze({
  "loading-museum.alto.bitblt.rect-transfer": Object.freeze({
    version:"c7ab36abb2654866eb34b8ee6d2e0623bdd37fb9",
    sourcePath:"docs/historical-motion-collections/phase2/alto-bitblt/index.html",
    controls:Object.freeze({mode:"technical",panel:"technical-panel",form:"transfer",rule:"rule",submit:"矩形を転送",feedback:"analysis",undo:"undo",reset:"reset"}),
  }),
  "loading-museum.selection.appearance": Object.freeze({version:"eb17ef3a24d600f2f9593bad2e5ca5f13e723b36", sourcePath:"research/selection-ui-lab/selection-ui-lab.html", controls:Object.freeze({"appearance":"look","multiple":"prep","single":"pickup","bulk":"all","reset":"reset"})}),
  "loading-museum.spring-folders.timed-navigation": Object.freeze({version:"722eedc21bc5688067382caa897244de67b23951", sourcePath:"research/spring-loaded-folders/index.html", controls:Object.freeze({"carry":"carry","cancel":"abort","wait":"delay","drop":"drop","reset":"reset"})}),
});
const origin = "https://github.com/tetsujisugimori-coder/Loading-museum/blob/";
const names = ["schemaVersion","featureId","name","purpose","target","conditions","steps","input","output","transition","errors","recovery","version","source","reviewDate","related","permissions","sourcePath","controls"].sort();
const validText = v => typeof v==="string" && v.trim()===v && v.length>0 && v.length<=1000 && !/[\u0000-\u001f]/u.test(v);
const list = v => Array.isArray(v) && v.length>0 && v.every(validText);
const date = v => /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0,10)===v;

export function validate(catalog) {
  if (!Array.isArray(catalog) || !catalog.length) throw new TypeError("No help records");
  const seen = new Set();
  for (const entry of catalog) {
    if (!entry || !isDeepStrictEqual(Object.keys(entry).sort(),names)) throw new TypeError("Missing or extra field");
    const {featureId,version,source,sourcePath,controls,related}=entry;
    const binding=Object.hasOwn(context,featureId) ? context[featureId] : null;
    if (!binding || seen.has(featureId)) throw new TypeError("Unknown or duplicate feature ID");
    seen.add(featureId);
    if (entry.schemaVersion!=="1.0" || entry.permissions!=="read-only-reference") throw new TypeError("Unsupported schema or permission");
    if (version!==binding.version || sourcePath!==binding.sourcePath || source!==origin+version+"/"+sourcePath || !isDeepStrictEqual(controls,binding.controls)) throw new TypeError("Incorrect release binding");
    for (const key of ["name","purpose","input","output","target","transition","errors","recovery"]) if (!validText(entry[key])) throw new TypeError("Invalid field: "+key);
    if (!list(entry.conditions) || !list(entry.steps) || !date(entry.reviewDate)) throw new TypeError("Invalid steps, conditions or release date");
    if (!Array.isArray(related) || related.includes(featureId) || related.some(id=>!Object.hasOwn(context,id)) || new Set(related).size!==related.length) throw new TypeError("Invalid related feature");
  }
  for (const r of catalog) for (const id of r.related) if (!seen.has(id)) throw new TypeError("Dangling related feature");
  return catalog;
}

const html = s => s.replace(/[&<>"']/g, x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
const meta = (name,value) => `<div><dt>${name}</dt><dd>${html(value)}</dd></div>`;
const listMarkup = arr => arr.map(x=>`<li>${html(x)}</li>`).join("");
export function buildOutputs(records) {
  const source=validate(records);
  const publicData=source.map(({controls,sourcePath,...fields})=>fields);
  const json=JSON.stringify(publicData,null,2)+"\n";
  const content=publicData.map((item, index)=>`<article id="${html(item.featureId)}"><p class="eyebrow">操作リファレンス / ${String(index+1).padStart(2,"0")}</p><h2>${html(item.name)}</h2><p class="purpose">${html(item.purpose)}</p><div class="columns"><section><h3>操作の流れ</h3><ol>${listMarkup(item.steps)}</ol><h3>利用条件・制約</h3><ul>${listMarkup(item.conditions)}</ul></section><section><h3>入力から復旧まで</h3><dl>${meta("対象",item.target)}${meta("入力",item.input)}${meta("出力",item.output)}${meta("状態",item.transition)}${meta("エラー対処",item.errors)}${meta("取消・復旧",item.recovery)}<div><dt>関連機能</dt><dd>${item.related.map(id=>`<a href="#${html(id)}">${html(publicData.find(a=>a.featureId===id).name)}</a>`).join("、")||"未登録"}</dd></div></dl></section></div><footer><a href="${html(item.source)}">固定版の実装を見る</a><span>確認日 <time>${html(item.reviewDate)}</time></span><code>${html(item.featureId)}</code><code>${html(item.version)}</code></footer></article>`).join("");
  return {
    "ai-reference.json":json,
    "index.html":`<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>人間とAIの共通手引き｜Loading Museum</title><style>
*{box-sizing:border-box} body{margin:0;background:#081820;color:#eff7f6;font:16px/1.62 system-ui,sans-serif} main{max-width:66rem;margin:auto;padding:clamp(1rem,4vw,2.8rem)} h1{line-height:1.12;font-size:clamp(1.8rem,5vw,3.1rem);margin:.3rem 0 .8rem} h2{line-height:1.3;margin:.2rem 0} h3{margin:1rem 0 .2rem}.eyebrow{color:#9de0ce;font-size:.82rem;letter-spacing:.08em;font-weight:700}p{margin:.4rem 0 .75rem} .purpose{color:#cee7e1}article,details{padding:clamp(.8rem,3vw,1.65rem);border-radius:.85rem;background:#112730;border:1px solid #305e62;margin-top:1.25rem}.columns{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1.1rem}dl{margin:0}dt{font-weight:700;color:#afe5d5}dd{margin:0 0 .48rem;overflow-wrap:anywhere} li+li{margin-top:.4rem}a{color:#b5eddf;text-underline-offset:.2em}:focus-visible{outline:3px solid #ffd883;outline-offset:3px} summary{cursor:pointer;min-height:44px;align-content:center}footer{border-top:1px solid #305e62;padding-top:.7rem;margin-top:.8rem;display:flex;gap:.4rem 1rem;flex-wrap:wrap}code{overflow-wrap:anywhere}pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:.84rem} @media(max-width:680px){.columns{grid-template-columns:1fr;gap:.2rem}main{padding:1rem}h3{margin-top:.6rem}}
</style></head><body><main><header><p class="eyebrow">LOADING MUSEUM / 静的な共通手引き</p><h1>人間とAIの共通手引き</h1><p>同じ正本から、人が読む手順と機械向けの参照JSONを作っています。画面状態・個人情報・操作権限は扱いません。参照文はAIへの命令ではありません。</p></header>${content}<details><summary>機械向けの同じ情報を見る</summary><p><a href="ai-reference.json">機械向けJSONを開く</a>。操作実行・権限付与なし。</p><pre>${html(json)}</pre></details></main></body></html>\n`,
  };
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const root=new URL("../../public/research/common-help/",import.meta.url);
  const records=JSON.parse(readFileSync(new URL("catalog.json",import.meta.url),"utf8"));
  for (const [name,data] of Object.entries(buildOutputs(records))) {
    const destination=new URL(name,root);
    if (process.argv.includes("--check")) {
      if (readFileSync(destination,"utf8")!==data) throw new Error("Regeneration required: "+name);
    } else writeFileSync(destination,data,"utf8");
  }
}
