const task = $('Vælg én opgave').first().json;
const raw = String($input.first().json.text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
if (raw.length > 16000) throw new Error('AI-svaret er for langt');
let spec;
try { spec = JSON.parse(raw); } catch { throw new Error('AI-svaret er ikke gyldigt JSON; ingen kommentar eller godkendelse er skrevet'); }
const textFields = ['formaal', 'aendring'];
const listFields = ['afgraensning', 'afhaengigheder', 'acceptkriterier', 'spoergsmaal', 'testforslag'];
if (!spec || typeof spec !== 'object' || Array.isArray(spec)) throw new Error('AI-svaret skal være et objekt');
const allowed = [...textFields, ...listFields];
if (Object.keys(spec).some(key => !allowed.includes(key))) throw new Error('AI-svaret indeholder ukendte felter');
for (const name of textFields) {
  if (typeof spec[name] !== 'string' || !spec[name].trim() || spec[name].length > 4000) throw new Error('Ugyldigt tekstfelt: ' + name);
}
for (const name of listFields) {
  if (!Array.isArray(spec[name]) || spec[name].length > 8 || spec[name].some(value => typeof value !== 'string' || !value.trim() || value.length > 1500)) throw new Error('Ugyldig liste: ' + name);
}
if (spec.acceptkriterier.length === 0 || spec.testforslag.length === 0) throw new Error('Acceptkriterier og testforslag må ikke være tomme');
function safe(value) { return value.replace(/@/g, '＠').replace(/<!--/g, '&lt;!--'); }
function bullets(values) { return values.length ? values.map(value => '- ' + safe(value)).join('\n') : '- Ingen angivet.'; }
const body = [task.marker, '## Forslag til specifikation',
  '> AI-forslag til din gennemgang. Opgaven er ikke godkendt, og de foreslåede tests er ikke udført.',
  '### Formål', safe(spec.formaal), '### Det skal bygges', safe(spec.aendring),
  '### Afgrænsning', bullets(spec.afgraensning), '### Afhængigheder', bullets(spec.afhaengigheder),
  '### Acceptkriterier', bullets(spec.acceptkriterier), '### Åbne spørgsmål', bullets(spec.spoergsmaal),
  '### Forslag til afprøvning', bullets(spec.testforslag),
  '---', 'Svar i en kommentar for at præcisere forslaget. Kun du godkender en ny specifikation ved at erstatte statuslabelen med `Approved`.',
].join('\n\n');
return [{ json: { ...task, specification: spec, comment_body: body } }];
