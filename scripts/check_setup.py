#!/usr/bin/env python3
"""Kontroller det faktiske fundament; start ingen opgaver og vis ingen tokens."""

import json
from pathlib import Path
import subprocess
import sys
import urllib.error
import urllib.request


ROOT = Path(__file__).resolve().parents[1]


def gh_json(*args):
    result = subprocess.run(["gh", *args], capture_output=True, text=True)
    if result.returncode:
        raise RuntimeError("GitHub-kontrollen fejlede. Kontroller login og repository-adgang med gh.")
    return json.loads(result.stdout)


def main():
    config = json.loads((ROOT / "config/factory.json").read_text())
    labels = json.loads((ROOT / "config/labels.json").read_text())
    full_name = f"{config['owner']}/{config['repository']}"
    try:
        with urllib.request.urlopen("http://localhost:5678/healthz/readiness", timeout=5) as response:
            if response.status != 200:
                raise RuntimeError("n8n er ikke klar.")
        print("OK: n8n er klar på http://localhost:5678")
        user = gh_json("api", "user")
        if user["login"] != config["allowed_issue_author"]:
            raise RuntimeError("Den aktive GitHub-konto er ikke projektets konfigurerede bruger.")
        print(f"OK: GitHub-login er {user['login']}")
        repo = gh_json("api", f"repos/{full_name}")
        if repo["private"] or not repo["has_issues"] or repo["default_branch"] != "main":
            raise RuntimeError("Repository skal være offentligt, have issues og bruge main.")
        print(f"OK: offentligt repository med issues og main: {full_name}")
        actual = gh_json("api", f"repos/{full_name}/labels?per_page=100")
        actual_names = {item["name"] for item in actual}
        missing = [item["name"] for item in labels if item["name"] not in actual_names]
        if missing:
            raise RuntimeError("Manglende labels: " + ", ".join(missing))
        print(f"OK: alle {len(labels)} projektlabels findes")
        print("Dette kontrollerer opsætningen. Det er ikke en gennemført fabriksopgave.")
    except (RuntimeError, urllib.error.URLError, TimeoutError, FileNotFoundError) as error:
        print(f"FEJL: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
