import fs from 'node:fs';
import {faults,modes} from './intent-model.mjs';
const hazards={
    none:['all level1 modes execute once; E does not cancel stable input','ITS'],
    subpixel:['C within 1px executes; E cancels; measure CSS px','ITS'],
    micro:['C with 1px threshold cancels; no universal threshold','ITS'],
    medium:['C with 1px threshold cancels; D depends on actual hit','ITS'],
    large:['fixed-geometry A preserves the original input; stale-point D stops','ITS'],
    animation:['B waits; completion of wait does not perform an action','ITS'],
    scroll:['inside-board physical movement may differ from page scroll; D rebinding is to actual hit','ITS'],
    resize:['rect change measured separately from identity; E stops','ITS'],
    shift:['wait and coordinate stability are distinct; retain actual hit','ITS'],
    missing:['no effect without actionable target','III'],
    replacement:['D/F stop even when coordinate is unchanged','III'],
    cover:['D/F stop when event reaches overlay','III'],
    empty:['no effect on empty point','ITS'],
    'same-id':['D/F stop on changed instance or content even at same DOM ID','III'],
    action:['changed action must invalidate high-risk confirmation','III'],
    deleted:['deletion after selection prevents action','III'],
    generation:['high-risk confirmation cannot authorize new generation','III'],
    args:['changed argument invalidates earlier confirmation','III'],
    destination:['changed destination invalidates earlier confirmation','III'],
    race:['record first precheck as ALLOW; changed last-read payload stops actual operation','III'],
    ai:['synthetic regeneration: new instance cannot reuse previous confirmation','III']
};
const source=JSON.parse(fs.readFileSync('inherited-faults.json','utf8'));
const records=Object.entries(faults).map(([id,name])=>({id:'LM8-'+id,fixture:id,name,dataClass:'synthetic fixture; actual input optional and independently recorded',conditions:['press the recorded origin or focus the intended element',name],modes:Object.keys(modes),expected:hazards[id][0],research:hazards[id][1],observationRef:'browser-matrix.json; separate independent review applies user-facing inputs',verdict:'not inferred from fixture alone'}));
fs.writeFileSync('Fault-Library.json',JSON.stringify({schema:'loading-intent-faults/v1',source,records},null,2)+'\n');
