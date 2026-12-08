const issues = $('Ventende opgaver').all();
const responses = $input.all();
if (issues.length !== responses.length) throw new Error('Kommentarsvar matcher ikke opgaverne');
const out = [];
for (let index = 0; index < issues.length; index++) {
  const issue = issues[index].json;
  const response = responses[index].json;
  if (response.statusCode !== 200 || !Array.isArray(response.body)) throw new Error('Ugyldigt kommentarsvar');
  if (response.body.length >= 100) throw new Error('Kommentargrænsen er nået; gennemgå opgaven manuelt');
  const own = response.body.filter(c => c.user?.login === 'zaka23-cyber');
  const question = own.filter(c => /^<!-- factory-runner:v1 job=[0-9a-f-]{36} status=question -->/.test(String(c.body || ''))).at(-1);
  if (!question) continue;
  const answer = own.find(c => c.id > question.id && String(c.body || '').trim() && !String(c.body || '').startsWith('<!-- factory-'));
  if (answer) out.push({json:{number:issue.number,question_id:question.id,answer_id:answer.id}});
}
return out;
