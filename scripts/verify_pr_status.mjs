import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const workflow = JSON.parse(readFileSync(new URL('../workflows/03-pr-status.json', import.meta.url)));
const logic = readFileSync(new URL('../workflow-code/pr-status.js', import.meta.url), 'utf8');
const author = 'zaka23-cyber';
const repo = { full_name: author + '/ai-agenter-factory-2026' };
const issue = { number: 3, state: 'open', user: { login: author }, labels: [
  { name: 'Building' }, { name: 'Flagged' }, { name: 'bug' },
] };
const pr = { number: 8, state: 'open', merged_at: null, user: { login: author },
  head: { ref: 'issue-3', repo }, base: { ref: 'main', repo } };
const merged = { ...pr, state: 'closed', merged_at: '2026-12-07T08:00:00Z' };

const node = name => workflow.nodes.find(entry => entry.name === name);

function run(name, issues, prs) {
  const code = node(name).parameters.jsCode;
  assert.ok(code.startsWith(logic));
  const select = name => {
    assert.equal(name, 'Læs pull requests');
    return { first: () => ({ json: { body: prs } }) };
  };
  return new Function('$', '$input', code)(select, {
    first: () => ({ json: { body: issues } }),
    all: () => issues.map(json => ({ json })),
  }).map(item => item.json);
}

const candidates = (issues, prs) => run('Find statusskift', issues, prs);
const updates = (issues, prs) => run('Kontroller før skrivning', issues, prs);
const expected = status => [{ number: 3, labels: ['Flagged', 'bug', status] }];

test('Åben PR flytter Building til Your QA og bevarer andre labels', () => {
  assert.deepEqual(candidates([issue], [pr]), [{ number: 3 }]);
  assert.deepEqual(updates([issue], [pr]), expected('Your QA'));
});

test('Åben PR bevarer Approved, blandede statusser og eksisterende Your QA', () => {
  for (const names of [['Approved'], ['Building', 'Approved'], ['Your QA'], []]) {
    const changed = { ...issue, labels: names.map(name => ({ name })) };
    assert.deepEqual(updates([changed], [pr]), []);
  }
});

test('Merged PR vinder over en åben PR til samme issue', () => {
  for (const prs of [[pr, merged], [merged, pr]]) {
    assert.deepEqual(updates([issue], prs), expected('Done'));
  }
});

test('Lukket issue giver Done uden PR og genopdateres ikke', () => {
  const closed = { ...issue, state: 'closed' };
  assert.deepEqual(candidates([closed], []), [{ number: 3 }]);
  assert.deepEqual(updates([closed], []), expected('Done'));
  assert.deepEqual(updates([{ ...closed, labels: [{ name: 'Done' }] }], []), []);
});

test('Lukket PR uden merge ændrer ingen status', () => {
  assert.deepEqual(candidates([issue], [{ ...pr, state: 'closed' }]), []);
});

test('Afviser fremmede issues og PR-objekter fra issue-listen', () => {
  const foreign = { ...issue, user: { login: 'other' }, state: 'closed' };
  const pull = { ...issue, pull_request: {}, state: 'closed' };
  assert.deepEqual(candidates([foreign, pull], [merged]), []);
});

test('Afviser PR med forkert forfatter, repository, målbranch eller kildebranch', () => {
  const fork = { full_name: 'other/fork' };
  for (const invalid of [
    { ...pr, user: { login: 'other' } },
    { ...pr, head: { ...pr.head, repo: fork } },
    { ...pr, head: { ...pr.head, repo: null } },
    { ...pr, base: { ...pr.base, repo: fork } },
    { ...pr, base: { ...pr.base, ref: 'dev' } },
    ...['issue-03', 'issue-3-extra', 'issue-3\n', 'ISSUE-3', 'issue-4']
      .map(ref => ({ ...pr, head: { ...pr.head, ref } })),
  ]) {
    assert.deepEqual(candidates([issue], [invalid]), []);
  }
});

test('Genlæsning bruger aktuelle labels for hvert issue i samme kørsel', () => {
  const second = { ...issue, number: 4, state: 'closed', labels: [{ name: 'ny-label' }] };
  const changed = { ...issue, labels: [{ name: 'Approved' }] };
  assert.deepEqual(updates([changed, second], [pr]), [
    { number: 4, labels: ['ny-label', 'Done'] },
  ]);
});

test('Lister begrænses til de første 100 resultater', () => {
  const ignoredPR = { ...pr, state: 'closed' };
  const ignoredIssue = { ...issue, user: { login: 'other' } };
  assert.deepEqual(candidates([issue], [...Array(100).fill(ignoredPR), pr]), []);
  assert.deepEqual(candidates([...Array(100).fill(ignoredIssue), issue], [pr]), []);
});

test('Upubliceret workflow bruger native triggers, afgrænsede læsninger og ét PATCH-trin', () => {
  assert.equal(workflow.active, false);
  assert.equal(node('Start manuelt').type, 'n8n-nodes-base.manualTrigger');
  assert.equal(node('Hvert andet minut').parameters.rule.interval[0].minutesInterval, 2);
  assert.equal(node('Læs pull requests').credentials, undefined);
  const links = [
    ['Start manuelt', 'Læs pull requests'], ['Hvert andet minut', 'Læs pull requests'],
    ['Læs pull requests', 'Læs issues'], ['Læs issues', 'Find statusskift'],
    ['Find statusskift', 'Læs opgaven igen'], ['Læs opgaven igen', 'Kontroller før skrivning'],
    ['Kontroller før skrivning', 'Opdater statuslabel'],
  ];
  for (const [source, target] of links) {
    assert.equal(workflow.connections[source].main[0][0].node, target);
  }
  for (const name of ['Læs pull requests', 'Læs issues']) {
    assert.match(node(name).parameters.url, /\?state=all&per_page=100$/);
    assert.equal(node(name).parameters.options.response.response.fullResponse, true);
  }
  for (const name of ['Læs issues', 'Læs opgaven igen', 'Opdater statuslabel']) {
    assert.equal(node(name).credentials.githubApi.id, 'FactoryGithub2026');
  }
  assert.deepEqual(workflow.nodes.filter(entry => entry.parameters.method === 'PATCH')
    .map(entry => entry.name), ['Opdater statuslabel']);
  assert.equal(node('Opdater statuslabel').parameters.jsonBody, '={{ JSON.stringify({labels: $json.labels}) }}');
});
