const owner = 'zaka23-cyber';
const states = ['Ideas', 'Refining', 'Ready for approval', 'Approved', 'Building', 'Waiting for you', 'Stuck', 'Your QA', 'Done'];
const issues = $input.all().flatMap(item => Array.isArray(item.json) ? item.json : [item.json]).filter(issue => issue.state === 'open' && !issue.pull_request && issue.user?.login === owner);
if (issues.some(issue => issue.labels.some(label => label.name === 'Building'))) return [];
const task = issues.filter(issue => {
  const active = issue.labels.map(label => label.name).filter(label => states.includes(label));
  return active.length === 1 && active[0] === 'Approved';
}).sort((a, b) => a.number - b.number)[0];
return task ? [{ json: task }] : [];
