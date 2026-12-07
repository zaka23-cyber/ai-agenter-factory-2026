const config = $('Konfiguration').first().json;
const states = ['Ideas', 'Refining', 'Ready for approval', 'Approved', 'Building', 'Waiting for you', 'Stuck', 'Your QA', 'Done'];
const issues = $input.all().flatMap(item => Array.isArray(item.json) ? item.json : [item.json]);
return issues.filter(issue => {
  if (issue.pull_request || issue.state !== 'open' || issue.user?.login !== config.allowed_author) return false;
  const active = (issue.labels || []).map(label => label.name).filter(name => states.includes(name));
  return active.length === 1 && ['Ideas', 'Refining', 'Ready for approval'].includes(active[0]) && issue.comments <= 100;
}).slice(0, 20).map(issue => ({ json: { issue, config } }));
