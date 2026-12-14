// Node contract exercise using a minimal DOM fixture. NOT a browser rendering test.
const fs=require('node:fs'), vm=require('node:vm'), path=require('node:path');
class N {
 constructor(tag) {this.tagName=tag;this.attributes={};this.children=[];this.events={};this.dataset={};this.text='';this.isConnected=true;}
 get textContent(){return this.text+this.children.map(x=>x.textContent).join('');}
 set textContent(value){this.text=String(value);this.children=[];}
 append(child){this.children.push(child);}
 replaceChildren(){this.children=[];this.text='';}
 addEventListener(key,fn){(this.events[key]??=[]).push(fn);}
 setAttribute(key,val){this.attributes[key]=String(val);}
 getAttribute(key){return this.attributes[key]??null;}
 dispatchEvent(e){for(const fn of this.events[e.type]??[])fn(e);}
 click(){this.dispatchEvent({type:'click'});}
}
const fixture=new N('body');
for (const id of ['console','formula','geometry','result']) {
 const node=new N(id==='result'?'pre':'main');node.setAttribute('id',id);fixture.append(node);
}
function criterion(n,s) {
 const id=s.match(/#([\w-]+)/)?.[1], cl=s.match(/\.([\w-]+)/)?.[1], t=s.match(/^([\w-]+)/)?.[1];
 const attrs=[...s.matchAll(/\[([\w-]+)(?:=([^\]]+))?\]/g)];
 return (!id||n.attributes.id===id)&&(!cl||String(n.className??n.attributes.class??'').split(' ').includes(cl))&&
 (!t||n.tagName===t)&&attrs.every(([,k,v])=>k in n.attributes&&(v===undefined||n.attributes[k]===v));
}
function children(n) {return n.children.flatMap(c=>[c,...children(c)]);}
function querySelectorAll(q){return q.trim().split(/\s+/).reduce((nodes,token)=>nodes.flatMap(n=>children(n).filter(ch=>criterion(ch,token))),[fixture]);}
const document={createElement:t=>new N(t),createElementNS:(_,t)=>new N(t),querySelectorAll,querySelector:q=>querySelectorAll(q)[0]};
const script=(name)=>fs.readFileSync(path.join(__dirname,name),'utf8');
const context=vm.createContext({document,console,Event,Date});
vm.runInContext(script('hosts.js'),context,{filename:'hosts.js'});
vm.runInContext(script('host-test.html').match(/<script>([\s\S]+)<\/script>/)[1],context,{filename:'host-tests'});
const result=document.querySelector('#result').textContent;
console.log('Node DOM fixture; browser rendering is not measured. Node '+process.version+'; '+new Date().toISOString());
console.log(result);
if(!result.startsWith('PASS 14/14'))process.exitCode=1;
