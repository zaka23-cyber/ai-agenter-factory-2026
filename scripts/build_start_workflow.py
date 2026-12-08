#!/usr/bin/env python3
"""Basic A: n8n reserverer en godkendt opgave; operatøren starter Codex manuelt."""
import json
from pathlib import Path
import uuid

ROOT = Path(__file__).resolve().parents[1]
base = "https://api.github.com/repos/zaka23-cyber/ai-agenter-factory-2026/issues"
credential = {"githubApi": {"id": "FactoryGithub2026", "name": "Factory - GitHub eksamensrepo"}}
nodes = []
def add(name, kind, parameters, position, version=1, **extra):
    nodes.append({"id": str(uuid.uuid5(uuid.NAMESPACE_URL, "factory-start-" + name)), "name": name,
                  "type": kind, "typeVersion": version, "parameters": parameters, "position": position, **extra})
def request(name, url, position, method="GET", body=None):
    p = {"url": url, "method": method, "authentication": "predefinedCredentialType", "nodeCredentialType": "githubApi", "options": {"timeout": 15000}}
    if body is not None: p.update({"sendBody": True, "specifyBody": "json", "jsonBody": body})
    add(name, "n8n-nodes-base.httpRequest", p, position, 4.2, credentials=credential)
add("Start manuelt", "n8n-nodes-base.manualTrigger", {}, [0, 0])
add("Hvert andet minut", "n8n-nodes-base.scheduleTrigger", {"rule": {"interval": [{"field": "minutes", "minutesInterval": 2}]}}, [0, 180], 1.2)
request("Læs køen", base + "?state=open&per_page=100&sort=created&direction=asc", [240, 80])
add("Vælg godkendt opgave", "n8n-nodes-base.code", {"jsCode": (ROOT / "workflow-code/pick-approved.js").read_text()}, [480, 80], 2)
request("Læs opgaven igen", "={{ '" + base + "/' + $json.number }}", [720, 80])
add("Kontroller godkendelse", "n8n-nodes-base.code", {"jsCode": (ROOT / "workflow-code/guard-start.js").read_text()}, [960, 80], 2)
request("Sæt Building", "={{ '" + base + "/' + $json.number }}", [1200, 80], "PATCH", "={{ JSON.stringify({labels: $json.labels}) }}")
add("Klar til manuel Codex-start", "n8n-nodes-base.code", {"jsCode": "return [{json:{issue_number:$json.number,issue_url:$json.html_url,state:'Building',next_step:'Start Codex manuelt på issue-'+$json.number+'. Ingen kodeagent er startet af dette workflow.'}}];"}, [1440, 80], 2)
add("Basic A", "n8n-nodes-base.stickyNote", {"content": "## Start af en opgave\nKun ejerens Approved-opgaver kan vælges. En Building-opgave spærrer køen.\n\nn8n sætter Building. Codex startes manuelt bagefter; automatisk agentstart hører til Basic B.\n\nKør ikke manuel start samtidig med tidsplanen. Dette er en prototype med én kørsel ad gangen, ikke en atomisk kølås.", "height": 240, "width": 650}, [200, -240])
names = ["Læs køen", "Vælg godkendt opgave", "Læs opgaven igen", "Kontroller godkendelse", "Sæt Building", "Klar til manuel Codex-start"]
connections = {"Start manuelt": {"main": [[{"node": names[0], "type": "main", "index": 0}]]}, "Hvert andet minut": {"main": [[{"node": names[0], "type": "main", "index": 0}]]}}
for source, target in zip(names, names[1:]): connections[source] = {"main": [[{"node": target, "type": "main", "index": 0}]]}
workflow = {"id": "Factory2026Start02", "name": "Factory 02 - Start godkendt opgave", "active": False, "nodes": nodes, "connections": connections, "settings": {"executionOrder": "v1", "executionTimeout": 45}, "pinData": {}, "tags": []}
(ROOT / "workflows/02-start-task.json").write_text(json.dumps(workflow, indent=2, ensure_ascii=False) + "\n")
print("Bygget 02-start-task.json; importeres upubliceret.")
