const task = $('Kontroller opgaven').first().json;
const issue = $input.first().json;
const stateNames = ['Ideas', 'Refining', 'Ready for approval', 'Approved', 'Building', 'Waiting for you', 'Stuck', 'Your QA', 'Done'];
const labels = (issue.labels || []).map(label => label.name);
const states = labels.filter(label => stateNames.includes(label));
if (issue.number !== task.issue.number || issue.user?.login !== task.config.allowed_author || issue.state !== 'open' || issue.pull_request || states.length !== 1 || !['Ideas', 'Refining', 'Ready for approval'].includes(states[0])) throw new Error('Status er ændret; brugerens valg bliver ikke overskrevet');
const expectedComments = task.issue.comments + (task.action === 'refine' ? 1 : 0);
if (issue.title !== task.issue.title || String(issue.body || '') !== String(task.issue.body || '') || issue.comments !== expectedComments) throw new Error('Nyt input under kørslen; gennemgå kommentaren før genkø');
return [{ json: { ...task, ready_labels: [...labels.filter(label => !stateNames.includes(label)), 'Ready for approval'] } }];
