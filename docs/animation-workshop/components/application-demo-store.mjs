import {works} from './catalog.mjs';
export const KEY='loading-museum.animation-workshop.assignments.v1';
export const slots=Object.freeze([
 {id:'loading',label:'読み込み・待機',hint:'新しいノートを開くまで',category:'waiting',duration:2600},
 {id:'transition',label:'画面切替',hint:'一覧から詳細画面へ',category:'transition',duration:1500},
 {id:'sync',label:'データ同期',hint:'転送中の進捗表示',category:'status',duration:3200},
 {id:'success',label:'保存完了',hint:'操作完了の通知',category:'status',duration:2000},
 {id:'background',label:'背景・空間演出',hint:'アプリの背面で再生',category:'background',duration:null},
].map(Object.freeze));
const known=new Set(works.map(w=>w.key));
export const presets=Object.freeze({
 water:Object.freeze({loading:'liquid',transition:'iris',sync:'beam',success:'film',background:'caustics'}),
 retro:Object.freeze({loading:'spring',transition:'origami',sync:'splitflap',success:'flipdot',background:'crt'}),
 geometry:Object.freeze({loading:'morph',transition:'dissolve',sync:'beam',success:'fourier',background:'voronoi'}),
});
export function defaults(){return {version:1,assignments:{...presets.water},reduceMotion:false}}
export function normalize(value){
 if(!value||typeof value!=='object'||value.version!==1)throw new TypeError('Unsupported assignments version');
 const result=defaults();
 for(const s of slots){const key=value.assignments?.[s.id];if(known.has(key))result.assignments[s.id]=key}
 result.reduceMotion=value.reduceMotion===true;
 return result;
}
export function readAssignments(storage){
 let raw=null;
 try{raw=storage.getItem(KEY);return raw===null?{status:'empty',raw,value:defaults()}:{status:'ok',raw,value:normalize(JSON.parse(raw))}}
 catch{return {status:'unreadable',raw,value:defaults()}}
}
export function writeAssignments(storage,value,expected){
 try{
  if(storage.getItem(KEY)!==expected)return {status:'conflict'};
  const v=normalize(value),raw=JSON.stringify(v);
  storage.setItem(KEY,raw);
  if(storage.getItem(KEY)!==raw)return {status:'conflict'};
  return {status:'saved',raw,value:v};
 }catch{return {status:'unavailable'}}
}
export function optionGroups(slot,favorites=[]){
 const favorite=new Set(favorites),fav=works.filter(w=>favorite.has(w.key));
 const recommended=works.filter(w=>!favorite.has(w.key)&&w.use_categories.includes(slot.category));
 const other=works.filter(w=>!favorite.has(w.key)&&!w.use_categories.includes(slot.category));
 return [{label:'お気に入り',works:fav},{label:'おすすめ',works:recommended},{label:'その他の作品',works:other}].filter(g=>g.works.length);
}
