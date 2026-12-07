#!/usr/bin/env python3
"""Byg det gennemgåelige n8n-workflow fra prompt og JavaScript-kilder."""

import argparse
import json
from pathlib import Path
import uuid

ROOT = Path(__file__).resolve().parents[1]
NAMESPACE = uuid.UUID("342d99be-6887-4e02-98e8-bd55892cae88")
nodes = []
connections = {}
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--write-to-github", action="store_true", help="Aktiver skrivegrenen efter credential og prøve er klar")
parser.add_argument("--enable-schedule", action="store_true", help="Aktiver polling-triggeren efter en bestået skriveprøve")
args = parser.parse_args()
if args.enable_schedule and not args.write_to_github:
    parser.error("Polling kræver --write-to-github; forhåndsvisning må ikke køre gentagne AI-kald automatisk.")


def node(name, kind, parameters, position, version=1, **extra):
    nodes.append({"id": str(uuid.uuid5(NAMESPACE, name)), "name": name,
                  "type": kind, "typeVersion": version, "parameters": parameters,
                  "position": position, **extra})


def connect(source, target, output=0, kind="main"):
    outputs = connections.setdefault(source, {}).setdefault(kind, [])
    while len(outputs) <= output:
        outputs.append([])
    outputs[output].append({"node": target, "type": kind, "index": 0})


def code(name, filename, position):
    node(name, "n8n-nodes-base.code", {"jsCode": (ROOT / "workflow-code" / filename).read_text()}, position, 2)


def branch(name, expression, position):
    node(name, "n8n-nodes-base.if", {"conditions": {
        "options": {"caseSensitive": True, "leftValue": "", "typeValidation": "strict", "version": 2},
        "conditions": [{"id": str(uuid.uuid5(NAMESPACE, name + "-condition")), "leftValue": expression,
                        "rightValue": "", "operator": {"type": "boolean", "operation": "true", "singleValue": True}}],
        "combinator": "and"}, "options": {}}, position, 2.2)


def http(name, url, position, method="GET", body=None, full=False):
    parameters = {"url": url, "method": method, "sendHeaders": True,
                  "headerParameters": {"parameters": [{"name": "Accept", "value": "application/vnd.github+json"}]},
                  "options": {"timeout": 15000}}
    extra = {}
    if full:
        parameters["options"]["response"] = {"response": {"fullResponse": True, "responseFormat": "json"}}
    if args.write_to_github or method != "GET":
        parameters.update({"authentication": "predefinedCredentialType", "nodeCredentialType": "githubApi"})
        extra["credentials"] = {"githubApi": {"id": "FactoryGithub2026", "name": "Factory - GitHub eksamensrepo"}}
    if method != "GET":
        parameters.update({"sendBody": True, "specifyBody": "json", "jsonBody": body})
    node(name, "n8n-nodes-base.httpRequest", parameters, position, 4.2, **extra)


base = "https://api.github.com/repos/zaka23-cyber/ai-agenter-factory-2026"
issue_url = "={{ '" + base + "/issues/' + $('Vælg én opgave').first().json.issue.number }}"
node("Start manuelt", "n8n-nodes-base.manualTrigger", {}, [0, 0])
node("Hvert andet minut", "n8n-nodes-base.scheduleTrigger", {"rule": {"interval": [{"field": "minutes", "minutesInterval": 2}]}}, [0, 200], 1.2, disabled=not args.enable_schedule)
node("Konfiguration", "n8n-nodes-base.set", {"assignments": {"assignments": [
    {"id": "write", "name": "write_to_github", "value": args.write_to_github, "type": "boolean"},
    {"id": "author", "name": "allowed_author", "value": "zaka23-cyber", "type": "string"},
    {"id": "repo", "name": "repository", "value": "zaka23-cyber/ai-agenter-factory-2026", "type": "string"},
    {"id": "revision", "name": "context_revision", "value": "refinement-v2", "type": "string"},
]}, "options": {}}, [240, 100], 3.4)
http("Læs åbne issues", base + "/issues?state=open&sort=created&direction=asc&per_page=100", [480, 100])
code("Udvælg kandidater", "candidates.js", [720, 100])
http("Læs kommentarer", "={{ '" + base + "/issues/' + $json.issue.number + '/comments?per_page=100' }}", [960, 100], full=True)
code("Vælg én opgave", "choose-task.js", [1200, 100])
branch("Skal AI køre?", "={{ $json.action === 'refine' }}", [1440, 100])
branch("Skriv før AI?", "={{ $('Konfiguration').first().json.write_to_github }}", [1680, -20])
http("Kontroller før start", issue_url, [1920, -220])
code("Kontroller overtagelse", "guard-claim.js", [2160, -220])
http("Sæt Refining", issue_url, [2400, -220], "PATCH", "={{ JSON.stringify({labels: $json.refining_labels}) }}")
code("Forbered AI-input", "prepare-prompt.js", [2640, -20])
node("AI præciserer opgaven", "@n8n/n8n-nodes-langchain.chainLlm", {
    "promptType": "define", "text": "={{ $json.task_context }}", "hasOutputParser": False,
    "messages": {"messageValues": [{"type": "SystemMessagePromptTemplate", "message": (ROOT / "prompts/refinement.md").read_text()}]},
    "batching": {"batchSize": 1}}, [2880, -20], 1.9)
node("Claude Sonnet 4.6", "@n8n/n8n-nodes-langchain.lmChatAnthropic", {
    "model": {"__rl": True, "value": "claude-sonnet-4-6", "mode": "id"},
    "options": {"maxTokensToSample": 2200, "temperature": 0, "thinkingMode": "disabled"}},
    [2880, 220], 1.5, credentials={"anthropicApi": {"id": "79hjHlreEw7exHmg", "name": "Anthropic account"}})
code("Valider AI-forslag", "validate-spec.js", [3120, -20])
branch("Skriv til GitHub?", "={{ $('Konfiguration').first().json.write_to_github }}", [3360, -20])
node("Forhåndsvisning", "n8n-nodes-base.code", {"jsCode": "return [{json: {...$input.first().json, preview_only: true, github_writes_performed: false, note: 'AI-forslag; ingen labels eller kommentarer er ændret.'}}];"}, [3600, 180], 2)
http("Læs opgaven igen", issue_url, [3600, -220])
code("Kontroller opgaven", "guard-issue.js", [3840, -220])
branch("Ny kommentar?", "={{ $json.action === 'refine' }}", [4080, -220])
http("Skriv AI-forslag", "={{ '" + base + "/issues/' + $json.issue.number + '/comments' }}", [4320, -340], "POST", "={{ JSON.stringify({body: $json.comment_body}) }}")
http("Læs før statusskift", issue_url, [4560, -220])
code("Bevar brugerens valg", "final-guard.js", [4800, -220])
http("Sæt Ready for approval", issue_url, [5040, -220], "PATCH", "={{ JSON.stringify({labels: $json.ready_labels}) }}")
node("Afsluttet", "n8n-nodes-base.code", {"jsCode": "const task = $('Bevar brugerens valg').first().json; return [{json: {issue_number: task.issue.number, issue_url: task.issue.html_url, state: 'Ready for approval', action: task.action, input_key: task.input_key, approved_by_ai: false, completed_at: new Date().toISOString()}}];"}, [5280, -220], 2)
node("Sådan bruges workflowet", "n8n-nodes-base.stickyNote", {"content": f"## Factory 01: AI-præcisering\nSkrivning: {args.write_to_github}. Tidsplan aktiveret: {args.enable_schedule}. Workflowet importeres upubliceret.\n\n1. Manuel prøve: læs issue → Claude → valideret specifikation.\n2. Indsæt GitHub-token i den separate credential.\n3. Gennemgå prompt og prøve; byg og importer skriveversionen.\n4. Test kommentar og labels; aktiver derefter tidsplan og Publish.\n\nKun brugeren sætter Approved. Kodeagent og runner startes ikke her.", "height": 310, "width": 690}, [0, -440])
for source, target in [
    ("Start manuelt", "Konfiguration"), ("Hvert andet minut", "Konfiguration"), ("Konfiguration", "Læs åbne issues"),
    ("Læs åbne issues", "Udvælg kandidater"), ("Udvælg kandidater", "Læs kommentarer"),
    ("Læs kommentarer", "Vælg én opgave"), ("Vælg én opgave", "Skal AI køre?"),
    ("Skal AI køre?", "Skriv før AI?"), ("Skriv før AI?", "Kontroller før start"),
    ("Kontroller før start", "Kontroller overtagelse"), ("Kontroller overtagelse", "Sæt Refining"),
    ("Sæt Refining", "Forbered AI-input"), ("Forbered AI-input", "AI præciserer opgaven"),
    ("AI præciserer opgaven", "Valider AI-forslag"), ("Valider AI-forslag", "Skriv til GitHub?"),
    ("Skriv til GitHub?", "Læs opgaven igen"), ("Læs opgaven igen", "Kontroller opgaven"),
    ("Kontroller opgaven", "Ny kommentar?"), ("Ny kommentar?", "Skriv AI-forslag"),
    ("Skriv AI-forslag", "Læs før statusskift"), ("Læs før statusskift", "Bevar brugerens valg"),
    ("Bevar brugerens valg", "Sæt Ready for approval"), ("Sæt Ready for approval", "Afsluttet"),
]:
    connect(source, target)
connect("Claude Sonnet 4.6", "AI præciserer opgaven", kind="ai_languageModel")
connect("Skriv før AI?", "Forbered AI-input", output=1)
connect("Skriv til GitHub?", "Forhåndsvisning", output=1)
connect("Ny kommentar?", "Læs før statusskift", output=1)
branch("Reparer kun i skrivemodus?", "={{ $('Konfiguration').first().json.write_to_github }}", [1680, 460])
connect("Skal AI køre?", "Reparer kun i skrivemodus?", output=1)
connect("Reparer kun i skrivemodus?", "Læs opgaven igen")
node("Eksisterende forslag", "n8n-nodes-base.code", {"jsCode": "return [{json: {...$input.first().json, preview_only: true, github_writes_performed: false, note: 'Der findes allerede et AI-forslag til dette input; kun status ville blive repareret.'}}];"}, [1920, 580], 2)
connect("Reparer kun i skrivemodus?", "Eksisterende forslag", output=1)
workflow = {"id": "Factory2026Refine01", "name": "Factory 01 - AI præcisering", "active": False,
            "nodes": nodes, "connections": connections, "settings": {"executionOrder": "v1", "executionTimeout": 110},
            "pinData": {}, "tags": []}
target = ROOT / "workflows/01-ai-praecisering.json"
target.write_text(json.dumps(workflow, indent=2, ensure_ascii=False) + "\n")
print(f"Bygget {target.name}: {len(nodes)} noder; write_to_github={args.write_to_github}, polling={args.enable_schedule}, upubliceret.")
