const issue = $input.first().json;
const selected = $('Vælg godkendt opgave').first().json;
const states = ['Ideas', 'Refining', 'Ready for approval', 'Approved', 'Building', 'Waiting for you', 'Stuck', 'Your QA', 'Done'];
const labels = (issue.labels || []).map(label => label.name);
const active = labels.filter(label => states.includes(label));
if (issue.number !== selected.number || issue.user?.login !== 'zaka23-cyber' || issue.state !== 'open' || issue.pull_request || active.length !== 1 || active[0] !== 'Approved') throw new Error('Opgaven er ikke længere godkendt til start');
return [{json: {number: issue.number, labels: [...labels.filter(label => !states.includes(label)), 'Building']}}];
