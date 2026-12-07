import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
function run(file, values, selected) {
  return new Function('$input', '$', readFileSync(path.join(root, 'workflow-code', file),'utf8'))(
    {all:()=>values.map(json=>({json})), first:()=>({json:values[0]})},
    ()=>({first:()=>({json:selected})}));
}
const approved={number:3,state:'open',user:{login:'zaka23-cyber'},labels:[{name:'Approved'},{name:'enhancement'}]};
assert.equal(run('pick-approved.js',[{...approved,number:8},approved])[0].json.number,3);
assert.equal(run('pick-approved.js',[approved,{...approved,number:4,labels:[{name:'Building'}]}]).length,0);
assert.equal(run('pick-approved.js',[{...approved,user:{login:'outsider'}},{...approved,pull_request:{}}]).length,0);
assert.equal(run('pick-approved.js',[{...approved,labels:[{name:'Approved'},{name:'Ready for approval'}]}]).length,0);
assert.deepEqual(run('guard-start.js',[approved],approved)[0].json.labels,['enhancement','Building']);
assert.throws(()=>run('guard-start.js',[{...approved,labels:[{name:'Your QA'}]}],approved),/ikke længere godkendt/);
assert.throws(()=>run('guard-start.js',[{...approved,state:'closed'}],approved),/ikke længere godkendt/);
console.log('7 startkontroller bestået: rækkefølge, én Building, ejerfilter, modstridende status, labels og frisk godkendelse.');
