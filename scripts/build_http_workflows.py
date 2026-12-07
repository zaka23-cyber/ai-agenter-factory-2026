#!/usr/bin/env python3
"""Byg Basic B-varianter til start og indsamling. Importér efter gennemgang."""
import json
from pathlib import Path
import uuid

ROOT = Path(__file__).resolve().parents[1]
GH = "https://api.github.com/repos/zaka23-cyber/ai-agenter-factory-2026"
HTTP = "http://host.docker.internal:8765"
nodes, connections = [], {}


def add(name, kind, params, pos, version=1, **extra):
    nodes.append(dict(id=str(uuid.uuid5(uuid.NAMESPACE_URL, 'factory-http-' + name)), name=name, type='n8n-nodes-base.' + kind,
                      typeVersion=version, parameters=params, position=pos, **extra))


def code(name, js, pos):
    add(name, 'code', {'jsCode':js}, pos, 2)


def request(name, url, pos, method='GET', body=None, runner=False, full=False, never=False):
    params = {'url':url, 'method':method, 'authentication':'genericCredentialType' if runner else 'predefinedCredentialType',
              'options':{'timeout':15000, 'redirect':{'redirect':{'followRedirects':False}}}}
    if runner:
        params['genericAuthType'] = 'httpHeaderAuth'
        cred = {'httpHeaderAuth':{'id':'FactoryRunnerHTTP2026','name':'Factory - lokal HTTP-runner'}}
    else:
        params['nodeCredentialType'] = 'githubApi'
        cred = {'githubApi':{'id':'FactoryGithub2026','name':'Factory - GitHub eksamensrepo'}}
    if full or never:
        params['options']['response'] = {'response':{'fullResponse':True,'neverError':never}}
    if body is not None:
        params.update(sendBody=True,specifyBody='json',jsonBody=body)
    add(name,'httpRequest',params,pos,4.2,credentials=cred)


def iff(name, expr, pos):
    add(name,'if',{'conditions':{'options':{'caseSensitive':True,'leftValue':'','typeValidation':'strict','version':2},
        'conditions':[{'id':str(uuid.uuid4()),'leftValue':expr,'rightValue':True,'operator':{'type':'boolean','operation':'true','singleValue':True}}],
        'combinator':'and'},'options':{}},pos,2.2)


def link(source, target, output=0):
    outputs = connections.setdefault(source,{'main':[]})['main']
    while len(outputs) <= output: outputs.append([])
    outputs[output].append({'node':target,'type':'main','index':0})


def triggers(targets):
    add('Start manuelt','manualTrigger',{},[0,0])
    add('Hvert minut','scheduleTrigger',{'rule':{'interval':[{'field':'minutes','minutesInterval':1}]}},[0,180],1.2)
    for source in ('Start manuelt','Hvert minut'):
        for target in targets: link(source,target)


def write(filename, workflow_id, name):
    workflow = dict(id=workflow_id,name=name,active=False,nodes=nodes,connections=connections,
                    settings={'executionOrder':'v1','executionTimeout':90},pinData={},tags=[])
    (ROOT / 'workflows' / filename).write_text(json.dumps(workflow,ensure_ascii=False,indent=2)+'\n')


triggers(['Læs køen'])
request('Læs køen',GH+'/issues?state=open&per_page=100&sort=created&direction=asc',[240,80])
code('Vælg godkendt opgave',(ROOT/'workflow-code/pick-approved.js').read_text(),[460,80])
request('Reserver runner',HTTP+'/jobs',[680,80],'POST',"={{ JSON.stringify({issue_number:$json.number}) }}",runner=True,full=True,never=True)
code('Reservation accepteret',"const r=$input.first().json; if(r.statusCode===409)return []; if(r.statusCode!==202 || !r.body?.job_id)throw new Error('Runner kunne ikke reserveres'); return [{json:r.body}];",[900,80])
request('Læs opgaven igen',"={{ '"+GH+"/issues/' + $json.number }}",[1120,80])
code('Kontroller godkendelse',(ROOT/'workflow-code/guard-start.js').read_text(),[1340,80])
request('Sæt Building',"={{ '"+GH+"/issues/' + $json.number }}",[1560,80],'PATCH',"={{ JSON.stringify({labels:$json.labels}) }}")
request('Start i baggrunden',"={{ '"+HTTP+"/jobs/' + $('Reservation accepteret').first().json.job_id + '/start' }}",[1780,80],'POST','{}',runner=True)
chain=['Læs køen','Vælg godkendt opgave','Reserver runner','Reservation accepteret','Læs opgaven igen','Kontroller godkendelse','Sæt Building','Start i baggrunden']
for a,b in zip(chain,chain[1:]):link(a,b)
write('02-http-start.json','Factory2026Start02','Factory 02 - HTTP-start af godkendt opgave')

nodes,connections=[],{}
triggers(['Hent resultater','Læs ventende issues'])
request('Hent resultater',HTTP+'/results',[240,0],runner=True)
code('Afsluttede jobs',"return ($input.first().json.jobs || []).map(json=>({json}));",[460,0])
request('Læs resultatets opgave',"={{ '"+GH+"/issues/' + $json.number }}",[680,0])
request('Læs resultatets kommentarer',"={{ '"+GH+"/issues/' + $json.number + '/comments?per_page=100' }}",[900,0],full=True)
code('Planlæg resultat',(ROOT/'workflow-code/runner-result.js').read_text(),[1120,0])
iff('Spring resultat over?',"={{ $json.skip }}",[1340,0])
iff('Er resultatet done?',"={{ $json.status === 'done' }}",[1560,100])
request('Opret eller find PR',"={{ '"+HTTP+"/jobs/' + $json.job_id + '/pull-request' }}",[1780,0],'POST','{}',runner=True)
iff('Ny resultatkommentar?',"={{ $json.comment_needed }}",[1780,200])
request('Skriv resultatkommentar',"={{ '"+GH+"/issues/' + $json.number + '/comments' }}",[2000,180],'POST',"={{ JSON.stringify({body:$json.comment_body}) }}")
request('Læs før resultatstatus',"={{ '"+GH+"/issues/' + $('Planlæg resultat').first().json.number }}",[2220,0])
code('Bevar menneskets beslutning',(ROOT/'workflow-code/runner-final-guard.js').read_text(),[2440,0])
iff('Skriv resultatstatus?',"={{ $json.write }}",[2660,0])
request('Sæt resultatstatus',"={{ '"+GH+"/issues/' + $json.number }}",[2880,0],'PATCH',"={{ JSON.stringify({labels:$json.labels}) }}")
request('Kvitter resultat',"={{ '"+HTTP+"/jobs/' + $('Planlæg resultat').first().json.job_id + '/ack' }}",[3100,0],'POST','{}',runner=True)
chain=['Hent resultater','Afsluttede jobs','Læs resultatets opgave','Læs resultatets kommentarer','Planlæg resultat','Spring resultat over?']
for a,b in zip(chain,chain[1:]):link(a,b)
link('Spring resultat over?','Kvitter resultat',0)
link('Spring resultat over?','Er resultatet done?',1)
link('Er resultatet done?','Opret eller find PR',0)
link('Er resultatet done?','Ny resultatkommentar?',1)
link('Opret eller find PR','Læs før resultatstatus')
link('Ny resultatkommentar?','Skriv resultatkommentar',0)
link('Ny resultatkommentar?','Læs før resultatstatus',1)
link('Skriv resultatkommentar','Læs før resultatstatus')
link('Læs før resultatstatus','Bevar menneskets beslutning')
link('Bevar menneskets beslutning','Skriv resultatstatus?')
link('Skriv resultatstatus?','Sæt resultatstatus',0)
link('Skriv resultatstatus?','Kvitter resultat',1)
link('Sæt resultatstatus','Kvitter resultat')

request('Læs ventende issues',GH+'/issues?state=open&labels=Waiting%20for%20you&per_page=100',[240,600])
code('Ventende opgaver',"return $input.all().flatMap(i=>Array.isArray(i.json)?i.json:[i.json]).filter(i=>!i.pull_request && i.user?.login==='zaka23-cyber' && i.labels.filter(l=>['Ideas','Refining','Ready for approval','Approved','Building','Waiting for you','Stuck','Your QA','Done'].includes(l.name)).map(l=>l.name).join()==='Waiting for you').map(json=>({json}));",[460,600])
request('Læs spørgsmål og svar',"={{ '"+GH+"/issues/' + $json.number + '/comments?per_page=100' }}",[680,600],full=True)
code('Find ejerens svar',(ROOT/'workflow-code/runner-answer.js').read_text(),[900,600])
request('Genlæs ventende opgave',"={{ '"+GH+"/issues/' + $json.number }}",[1120,600])
code('Kontroller genkø',"const states=['Ideas','Refining','Ready for approval','Approved','Building','Waiting for you','Stuck','Your QA','Done']; return $input.all().filter(({json:i})=>i.state==='open' && !i.pull_request && i.user?.login==='zaka23-cyber' && i.labels.filter(l=>states.includes(l.name)).map(l=>l.name).join()==='Waiting for you').map(({json:i})=>({json:{number:i.number,labels:[...i.labels.map(l=>l.name).filter(l=>!states.includes(l)),'Approved']}}));",[1340,600])
request('Genkø efter ejerens svar',"={{ '"+GH+"/issues/' + $json.number }}",[1560,600],'PATCH',"={{ JSON.stringify({labels:$json.labels}) }}")
chain=['Læs ventende issues','Ventende opgaver','Læs spørgsmål og svar','Find ejerens svar','Genlæs ventende opgave','Kontroller genkø','Genkø efter ejerens svar']
for a,b in zip(chain,chain[1:]):link(a,b)
write('04-runner-results.json','Factory2026Results04','Factory 04 - Runnerresultater og svar')
print('Bygget 02-http-start.json og 04-runner-results.json; begge importeres upubliceret.')
