import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import vm from 'node:vm';
const [sourceRoot,targetCommit='9b21d0f4dbd4411535be2c214c40d92dcd68b878']=process.argv.slice(2);
if (!sourceRoot) throw Error('usage: node collect-baseline-faults.mjs <fixed-base-directory>');
const dir='research/cx-dm/ui/parts/';
const sourceUrl=path=>'https://github.com/tetsujisugimori-coder/Loading-museum/blob/'+targetCommit+'/'+path;
function extract(file, declaration, next){
 const path=dir+file, src=readFileSync(resolve(sourceRoot,path),'utf8');
 const head=src.indexOf(declaration), tail=src.indexOf(next,head);
 if(head<0||tail<0)throw Error('fixed format mismatch '+path);
 return {rows:vm.runInNewContext('('+src.slice(head+declaration.length,tail).trim().replace(/;$/,'')+')',Object.create(null),{timeout:300}), reference:sourceUrl(path)};
}
const a=extract('phase-fault.js','const choices=','\nconst base=');
const b=extract('dnec-faults.js','const scenarios =','\n  const select ');
if(a.rows.length!==12||b.rows.length!==11)throw Error('baseline size mismatch');
const result={
 schema:'loading-baseline-fault-index/1',indexOnly:true,executedInStage8:false,
 note:'合成の既存23対照を変更なしで索引。Stage8実入力の再実行件数に加えない。索引IDは原証拠IDではない。',
 baseline:targetCommit,
 rows:[...a.rows.map(([id,label,fixture])=>({indexId:'CX-'+id,label,fixture,source:a.reference})),...b.rows.map(([label,condition,normal,misleading,internal,check,recovery,remaining],i)=>({indexId:'DN-'+String(i+1).padStart(2,'0'),label,condition,normal,misleading,internal,check,recovery,remaining,source:b.reference}))]
};
console.log(JSON.stringify(result,null,2));
