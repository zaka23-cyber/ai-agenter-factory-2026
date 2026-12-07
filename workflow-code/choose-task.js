const candidates = $('Udvælg kandidater').all();
const responses = $input.all();
const prefix = '<!-- factory-refinement:v1 input=';
function fingerprint(text) {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index++) hash = Math.imul(hash ^ text.charCodeAt(index), 16777619) >>> 0;
  return hash.toString(16).padStart(8, '0') + '-' + text.length;
}
if (responses.length !== candidates.length) throw new Error('Kommentarsvar matcher ikke antallet af kandidater');
for (let index = 0; index < candidates.length; index++) {
  const { issue, config } = candidates[index].json;
  const response = responses[index].json;
  const comments = response.body;
  if (!Array.isArray(comments) || response.statusCode !== 200) throw new Error('Uventet svar fra GitHubs kommentar-API');
  const own = comments.filter(comment => comment.user?.login === config.allowed_author);
  const human = own.filter(comment => !String(comment.body || '').startsWith(prefix));
  if (String(issue.body || '').length > 10000 || human.length > 10 || human.some(comment => String(comment.body || '').length > 2000)) throw new Error('Opgaven er for stor til denne prototype; forkort eller opdel den før præcisering');
  const input = {
    context_revision: config.context_revision || 'refinement-v2',
    title: issue.title,
    body: String(issue.body || ''),
    comments: human.map(comment => ({ id: comment.id, body: String(comment.body || '') })),
  };
  if (JSON.stringify(input).length > 20000) throw new Error('For meget samlet input; opdel opgaven');
  const key = fingerprint(JSON.stringify(input));
  const marker = `${prefix}${key} -->`;
  const existing = own.find(comment => String(comment.body || '').startsWith(marker));
  const state = issue.labels.map(label => label.name).find(name => ['Ideas', 'Refining', 'Ready for approval'].includes(name));
  if (existing && state === 'Ready for approval') continue;
  if (!existing && state === 'Refining') continue;
  return [{ json: { issue, config, input, input_key: key, marker, action: existing ? 'repair' : 'refine', prior_comment_url: existing?.html_url || null } }];
}
return [];
