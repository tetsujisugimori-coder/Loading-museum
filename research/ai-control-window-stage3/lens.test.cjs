const t=require('node:test'),a=require('node:assert/strict'), L=require('./lens3.js');
t('versioned roundtrip',()=>a.deepEqual(L.parse(JSON.stringify(L.standard)),L.standard));
t('uniform factor',()=>a.deepEqual(L.compose({...L.standard,distort:0},20,10).gains,[2,2,2]));
t('center and edge ordering',()=>{const r=L.compose(L.standard,10,20);a.equal(r.gains[0],2);a.ok(r.gains[2]<r.gains[1]);a.equal(r.outer[0],10*r.gains[2])});
t('filter placement and swap',()=>{const x={...L.standard,brightness:.7,contrast:1.6,order:['contrast','geometry','brightness','tint']};const j=L.compose(x,0,0);a.equal(j.before,'contrast(1.6)');a.match(j.after,/brightness\(0\.7\)/);});
for(const [key,val] of [['version','v2'],['size',10],['center',Infinity],['outer',-1],['distort',2],['shape','random'],['order',['geometry','brightness','contrast','contrast']],['showInfo',0],['motion','false']]) t('invalid '+key,()=>a.throws(()=>L.parse({...L.standard,[key]:val})));
