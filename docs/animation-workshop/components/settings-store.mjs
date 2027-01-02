// Host-side preference data only. Transient animation time/drag state are never persisted.
import {works,useCategories} from './catalog.mjs';
export const STORAGE_KEY='loading-museum.animation-workshop.settings.v1';
export const VERSION=1;
const byKey=new Map(works.map(w=>[w.key,w]));
const keys=new Set(byKey.keys());
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const number=(x,min,max,fallback)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max?x:fallback;
export function defaultsFor(key){
 const w=byKey.get(key);if(!w)throw new RangeError('Unknown work '+key);
 return {param:w.default_param,mode:w.default_mode,extra:w.extra?.default??null,speed:100};
}
export function normalizeWork(key,value){
 const w=byKey.get(key);const d=defaultsFor(key);const v=object(value)?value:{};
 return {param:number(v.param,0,1,d.param),mode:w.modes.some(m=>m.value===v.mode)?v.mode:d.mode,
  extra:w.extra?number(v.extra,0,1,d.extra):null,speed:number(v.speed,25,200,d.speed)};
}
export function freshSettings(){return {version:VERSION,selected:'caustics',favorites:[],works:{}}}
export function normalizeSettings(value){
 if(!object(value)||value.version!==VERSION)throw new TypeError('Unsupported settings version');
 const s=freshSettings();
 if(keys.has(value.selected))s.selected=value.selected;
 if(Array.isArray(value.favorites))s.favorites=[...new Set(value.favorites.filter(k=>keys.has(k)))];
 if(object(value.works))for(const key of keys)if(Object.hasOwn(value.works,key))s.works[key]=normalizeWork(key,value.works[key]);
 return s;
}
export function selectWorks(category='all',favoritesOnly=false,favorites=[]){
 if(category!=='all'&&!useCategories.some(c=>c.id===category))throw new RangeError('Unknown category');
 const set=new Set(favorites);
 return works.filter(w=>(category==='all'||w.use_categories.includes(category))&&(!favoritesOnly||set.has(w.key)));
}
// The raw token detects already-observed stale writes; localStorage has no atomic cross-tab CAS.
export function readSettings(storage){
 try{
  const raw=storage.getItem(STORAGE_KEY);
  if(raw===null)return {status:'empty',raw:null,value:freshSettings()};
  return {status:'ok',raw,value:normalizeSettings(JSON.parse(raw))};
 }catch{return {status:'unreadable',raw:null,value:freshSettings()}}
}
export function writeSettings(storage,value,expected){
 try{
  const current=storage.getItem(STORAGE_KEY);
  if(current!==expected)return {status:'conflict'};
  const normalized=normalizeSettings(value),raw=JSON.stringify(normalized);
  storage.setItem(STORAGE_KEY,raw);
  if(storage.getItem(STORAGE_KEY)!==raw)return {status:'conflict'};
  return {status:'saved',raw,value:normalized};
 }catch{return {status:'unavailable'}}
}
