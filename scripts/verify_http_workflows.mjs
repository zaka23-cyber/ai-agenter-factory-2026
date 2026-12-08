import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const root=new URL('../',import.meta.url);
function js(file,values,named={}) {
  return new Function('$input','$',readFileSync(new URL('workflow-code/'+file,root),'utf8'))(
    {first:()=>({json:values[0]}),all:()=>values.map(json=>({json}))},
    name=>({first:()=>({json:named[name][0]}),all:()=>named[name].map(json=>({json}))}));
}
const issue={number:7,state:'open',user:{login:'zaka23-cyber'},labels:[{name:'Building'},{name:'enhancement'}]};
const job={job_id:'00000000-0000-0000-0000-000000000001',number:7,result:{status:'question',summary:'Spørgsmål',questions:['Farve?']}};
const named={'Afsluttede jobs':[job],'Læs resultatets opgave':[issue]};
const plan=js('runner-result.js',[{statusCode:200,body:[]}],named)[0].json;
assert.equal(plan.target,'Waiting for you');assert.deepEqual(plan.labels,['enhancement','Waiting for you']);
assert.equal(plan.skip,false);assert.equal(plan.comment_needed,true);
const flaggedJob={...job,result:{...job.result,verification:{flagged_files:['app/game.test.mjs']}}};
const flagged=js('runner-result.js',[{statusCode:200,body:[]}],{...named,'Afsluttede jobs':[flaggedJob]})[0].json;
assert.equal(flagged.flagged,true);
assert(js('runner-final-guard.js',[issue],{'Planlæg resultat':[flagged]})[0].json.labels.includes('Flagged'));
assert.equal(js('runner-result.js',[{statusCode:200,body:[{user:issue.user,body:plan.comment_body}]}],named)[0].json.comment_needed,false);
assert.equal(js('runner-result.js',[{statusCode:200,body:[]}],{...named,'Læs resultatets opgave':[{...issue,labels:[{name:'Approved'}]}]})[0].json.skip,true);
assert.equal(js('runner-final-guard.js',[{...issue,labels:[{name:'Done'}]}],{'Planlæg resultat':[plan]})[0].json.write,false);
const question={id:100,user:issue.user,body:plan.comment_body};
const answer={id:102,user:issue.user,body:'Blå'};
const inputs={'Ventende opgaver':[issue]};
assert.equal(js('runner-answer.js',[{statusCode:200,body:[question]}],inputs).length,0);
assert.equal(js('runner-answer.js',[{statusCode:200,body:[question,{...answer,user:{login:'other'}}]}],inputs).length,0);
assert.equal(js('runner-answer.js',[{statusCode:200,body:[question,{...answer,body:'<!-- factory-refinement:v1 -->'}]}],inputs).length,0);
assert.equal(js('runner-answer.js',[{statusCode:200,body:[question,answer]}],inputs)[0].json.number,7);
assert.equal(js('runner-answer.js',[{statusCode:200,body:[question,answer,{...question,id:103}]}],inputs).length,0);
assert.throws(()=>js('runner-answer.js',[{statusCode:200,body:Array(100).fill(answer)}],inputs),/Kommentargrænsen/);
for(const name of ['02-http-start.json','04-runner-results.json']) {
  const workflow=JSON.parse(readFileSync(new URL('workflows/'+name,root),'utf8'));
  assert.equal(workflow.active,false);
  const names=new Set(workflow.nodes.map(n=>n.name));
  for(const [from,ports] of Object.entries(workflow.connections)) {
    assert(names.has(from));for(const target of ports.main.flat())assert(names.has(target.node));
  }
  for(const node of workflow.nodes.filter(n=>n.type.endsWith('.httpRequest'))) {
    const url=node.parameters.url;
    assert(url.includes('api.github.com/repos/zaka23-cyber/ai-agenter-factory-2026') || url.includes('host.docker.internal:8765'));
    assert(!JSON.stringify(node).includes('Bearer '));
    assert(!url.includes('/merge'));
  }
}
console.log('12 resultat- og svarkontroller bestået; to workflowgrafer og HTTP-destinationer kontrolleret.');
