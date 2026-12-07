const task = $('Vælg én opgave').first().json;
const issue = $input.first().json;
const stateNames = ['Ideas', 'Refining', 'Ready for approval', 'Approved', 'Building', 'Waiting for you', 'Stuck', 'Your QA', 'Done'];
const labels = (issue.labels || []).map(label => label.name);
const states = labels.filter(label => stateNames.includes(label));
if (issue.number !== task.issue.number || issue.user?.login !== task.config.allowed_author || issue.state !== 'open' || issue.pull_request || states.length !== 1 || !['Ideas', 'Ready for approval'].includes(states[0])) throw new Error('Opgaven kan ikke overtages; respekter brugerens aktuelle status');
if (issue.title !== task.issue.title || String(issue.body || '') !== String(task.issue.body || '') || issue.comments !== task.issue.comments) throw new Error('Input er ændret før start; vent på næste polling');
return [{ json: { ...task, refining_labels: [...labels.filter(label => !stateNames.includes(label)), 'Refining'] } }];
