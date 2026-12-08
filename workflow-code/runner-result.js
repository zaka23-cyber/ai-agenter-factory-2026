const job = $('Afsluttede jobs').first().json;
const issue = $('Læs resultatets opgave').first().json;
const response = $input.first().json;
if (response.statusCode !== 200 || !Array.isArray(response.body)) throw new Error('Kommentarsvar er ugyldigt');
if (response.body.length >= 100) throw new Error('Kommentargrænsen er nået; gennemgå resultatet manuelt');
const states = ['Ideas','Refining','Ready for approval','Approved','Building','Waiting for you','Stuck','Your QA','Done'];
const labels = (issue.labels || []).map(l => l.name);
const active = labels.filter(l => states.includes(l));
if (issue.number !== job.number || issue.user?.login !== 'zaka23-cyber' || issue.pull_request) throw new Error('Resultat tilhører ikke en tilladt opgave');
const result = job.result;
const flagged = Boolean(result.verification?.flagged_files?.length);
const target = {done:'Your QA',question:'Waiting for you',stuck:'Stuck'}[result.status];
if (!target) throw new Error('Ukendt agentstatus');
const marker = `<!-- factory-runner:v1 job=${job.job_id} status=${result.status} -->`;
const skip = issue.state !== 'open' || active.length !== 1 || active[0] !== 'Building';
const comment = [marker, result.status === 'question' ? '## Kodeagenten har et spørgsmål' : '## Kodeagenten stoppede', result.summary,
  ...(result.verification ? ['Runnerens kontroller:',...(result.tests || []).map(t => '- ' + t)] : []),
  ...(result.questions || []).map(q => '- ' + q),
  result.status === 'question' ? 'Svar i en ny kommentar. Det genkøer denne allerede godkendte opgave.' : 'Gennemgå årsagen. Sæt selv Approved for at prøve igen, eller luk opgaven.'].join('\n\n');
return [{json:{job_id:job.job_id,number:job.number,status:result.status,target,skip,flagged,
  comment_needed:!response.body.some(c => c.user?.login === 'zaka23-cyber' && String(c.body || '').startsWith(marker)),
  comment_body:comment, labels:[...new Set([...labels.filter(l => !states.includes(l)),target,...(flagged?['Flagged']:[])])]}}];
