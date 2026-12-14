(function(g){'use strict';
const b={zoom:2,size:200,shape:'circle',distortion:0,core:46,contrast:0,speed:100,rim:48,reflection:18,shadow:26,tint:'neutral',opacity:100};
const rows=[
['uniform','均一拡大','幾何拡大',{}],['hybrid','中央明瞭','外周の区分近似',{distortion:28,core:68}],['fisheye','魚眼風','外周の区分近似',{distortion:86,core:30}],['compress','周辺圧縮','外周の区分近似',{distortion:-55,core:50}],['circle','円形','幾何拡大',{}],['oval','楕円形','幾何拡大',{shape:'ellipse',size:265}],['rect','矩形','幾何拡大',{shape:'rect',rim:30}],['band','帯状','幾何拡大',{shape:'band',size:320}],['color','色調補正','着色のみ',{tint:'warm',reflection:5}],['contrast','コントラスト強調','表示フィルターのみ',{contrast:45,tint:'mono',reflection:0}],['focus','注目領域強調','表示装飾',{shadow:80,rim:88,reflection:8}],['scouter','スカウター型','表示装飾',{shape:'rect',tint:'cool',rim:95,reflection:12}]];
const modes=Object.freeze(Object.fromEntries(rows.map(([id,label,kind,o])=>[id,Object.freeze({id,label,kind,settings:Object.freeze({...b,...o})})])));
function mount(source,opts){const raw=g.ACWLens.mount(source,opts);let id='uniform';const select=k=>{if(!Object.hasOwn(modes,k))throw new TypeError('Unknown lens preset');id=k;raw.update(modes[id].settings);return modes[id];};select(id);return Object.freeze({select,set:raw.update,move:raw.move,show:raw.show,hide:raw.hide,lock:raw.freeze,refresh:raw.refresh,state:()=>({...raw.getState(),mode:id,kind:modes[id].kind}),destroy:raw.destroy});}
g.ACWStudio=Object.freeze({modes,mount});
})(globalThis);
