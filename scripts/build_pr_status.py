#!/usr/bin/env python3
"""Byg det upublicerede n8n-workflow til PR-sporing."""

import json
from pathlib import Path
import uuid

ROOT = Path(__file__).resolve().parents[1]
NAMESPACE = uuid.UUID("6548fd2b-6e4d-4847-b6ab-331d177f5808")
BASE = "https://api.github.com/repos/zaka23-cyber/ai-agenter-factory-2026"
nodes = []
connections = {}
logic = (ROOT / "workflow-code/pr-status.js").read_text()
labels = json.loads((ROOT / "config/labels.json").read_text())
status_names = [label["name"] for label in labels if label["name"] != "Flagged"]


def node(name, kind, parameters, position, version=1, **extra):
    nodes.append({
        "id": str(uuid.uuid5(NAMESPACE, name)), "name": name,
        "type": "n8n-nodes-base." + kind, "typeVersion": version,
        "parameters": parameters, "position": position, **extra,
    })


def connect(source, target):
    connections[source] = {"main": [[{"node": target, "type": "main", "index": 0}]]}


def http(name, url, position, *, authenticated=True, full=False, method="GET"):
    parameters = {
        "url": url, "method": method, "sendHeaders": True,
        "headerParameters": {"parameters": [{"name": "Accept", "value": "application/vnd.github+json"}]},
        "options": {"timeout": 15000},
    }
    extra = {}
    if authenticated:
        parameters.update(authentication="predefinedCredentialType", nodeCredentialType="githubApi")
        extra["credentials"] = {
            "githubApi": {"id": "FactoryGithub2026", "name": "Factory - GitHub eksamensrepo"},
        }
    if full:
        parameters["options"]["response"] = {"response": {"fullResponse": True, "responseFormat": "json"}}
    if method == "PATCH":
        parameters.update(sendBody=True, specifyBody="json", jsonBody="={{ JSON.stringify({labels: $json.labels}) }}")
    node(name, "httpRequest", parameters, position, 4.2, **extra)


def code(name, steps, position):
    source = logic + f"\nconst statusNames = {json.dumps(status_names)};\n" + steps
    node(name, "code", {"jsCode": source}, position, 2)


issue_url = "={{ '" + BASE + "/issues/' + $json.number }}"
node("Start manuelt", "manualTrigger", {}, [0, 0])
node("Hvert andet minut", "scheduleTrigger",
     {"rule": {"interval": [{"field": "minutes", "minutesInterval": 2}]}}, [0, 200], 1.2)
http("Læs pull requests", BASE + "/pulls?state=all&per_page=100", [240, 100],
     authenticated=False, full=True)
http("Læs issues", BASE + "/issues?state=all&per_page=100", [480, 100], full=True)
code("Find statusskift", """const statuses = pullRequestStatuses($('Læs pull requests').first().json.body);
return $input.first().json.body.slice(0, 100)
  .filter(issue => statusUpdate(issue, statuses.get(issue.number), statusNames))
  .map(issue => ({ json: { number: issue.number } }));
""", [720, 100])
http("Læs opgaven igen", issue_url, [960, 100])
code("Kontroller før skrivning", """const statuses = pullRequestStatuses($('Læs pull requests').first().json.body);
return $input.all().flatMap(({ json: issue }) => {
  const update = statusUpdate(issue, statuses.get(issue.number), statusNames);
  return update ? [{ json: update }] : [];
});
""", [1200, 100])
http("Opdater statuslabel", issue_url, [1440, 100], method="PATCH")
connect("Start manuelt", "Læs pull requests")
connect("Hvert andet minut", "Læs pull requests")
for source, target in zip(nodes[2:], nodes[3:]):
    connect(source["name"], target["name"])

workflow = {
    "id": "Factory2026PR03", "name": "Factory 03 - PR-sporing", "active": False,
    "nodes": nodes, "connections": connections,
    "settings": {"executionOrder": "v1", "executionTimeout": 90},
    "pinData": {}, "tags": [],
}
target = ROOT / "workflows/03-pr-status.json"
target.write_text(json.dumps(workflow, indent=2, ensure_ascii=False) + "\n")
print(f"Bygget {target.name} med {len(nodes)} noder. Workflowet er upubliceret.")
