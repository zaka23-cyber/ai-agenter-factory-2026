const repository = 'zaka23-cyber/ai-agenter-factory-2026';
const author = 'zaka23-cyber';

function pullRequestStatuses(pullRequests) {
  const statuses = new Map();
  for (const pr of pullRequests.slice(0, 100)) {
    if (pr.user?.login !== author || pr.head?.repo?.full_name !== repository ||
        pr.base?.repo?.full_name !== repository || pr.base?.ref !== 'main') continue;

    const branch = /^issue-([1-9][0-9]*)$/.exec(pr.head.ref);
    if (!branch || branch[0] !== pr.head.ref) continue;

    const issueNumber = Number(branch[1]);
    if (pr.merged_at) {
      statuses.set(issueNumber, 'Done');
    } else if (pr.state === 'open' && !statuses.has(issueNumber)) {
      statuses.set(issueNumber, 'Your QA');
    }
  }
  return statuses;
}

function statusUpdate(issue, prStatus, statusNames) {
  if (issue.pull_request || issue.user?.login !== author ||
      !Number.isSafeInteger(issue.number) || issue.number < 1 ||
      !['open', 'closed'].includes(issue.state)) return null;

  const labels = issue.labels.map(label => label.name);
  const statuses = labels.filter(label => statusNames.includes(label));
  let nextStatus = null;
  if (issue.state === 'closed' || prStatus === 'Done') {
    nextStatus = 'Done';
  } else if (prStatus === 'Your QA' && statuses.length === 1 && statuses[0] === 'Building') {
    nextStatus = 'Your QA';
  }
  if (!nextStatus || (statuses.length === 1 && statuses[0] === nextStatus)) return null;

  return {
    number: issue.number,
    labels: [...labels.filter(label => !statusNames.includes(label)), nextStatus],
  };
}
