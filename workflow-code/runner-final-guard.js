const issue = $input.first().json;
const task = $('Planlæg resultat').first().json;
const states = ['Ideas','Refining','Ready for approval','Approved','Building','Waiting for you','Stuck','Your QA','Done'];
const labels = (issue.labels || []).map(l => l.name);
const active = labels.filter(l => states.includes(l));
if (issue.number !== task.number || issue.user?.login !== 'zaka23-cyber' || issue.pull_request) throw new Error('Opgaven er ændret');
// En menneskelig beslutning mellem læsningerne bevares. Jobbet kvitteres stadig.
return [{json:{...task,write:issue.state === 'open' && active.length === 1 && active[0] === 'Building',
  labels:[...new Set([...labels.filter(l => !states.includes(l)),task.target,...(task.flagged?['Flagged']:[])])]}}];
