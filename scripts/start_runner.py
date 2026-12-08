#!/usr/bin/env python3
"""Start den lokale HTTP-runner i baggrunden; nøglen bliver kun på maskinen."""
import argparse
import json
import os
from pathlib import Path
import secrets
import subprocess
import sys
import time
import urllib.request

ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-ref", default="main")
    args = parser.parse_args()
    isolated = json.loads((ROOT / 'config/factory.json').read_text()).get('isolate_agent', False)
    expected_mode = 'isolated' if isolated else 'host'
    if isolated:
        probe = subprocess.run(['docker', 'container', 'inspect', 'factory-model-gateway'], capture_output=True, text=True)
        if probe.returncode:
            raise SystemExit('Modelgatewayen mangler. Kør python3 scripts/prepare_isolation.py først.')
        gateway = json.loads(probe.stdout)[0]
        if gateway.get('Config', {}).get('Labels', {}).get('factory.project') != 'ai-agenter-factory-2026':
            raise SystemExit('Gatewaynavnet tilhører en anden container; intet ændret.')
        if not gateway.get('State', {}).get('Running'):
            subprocess.run(['docker', 'start', 'factory-model-gateway'], check=True, capture_output=True)
    os.umask(0o077)
    # Alle worktrees skal bruge samme nøgle, kø og serverlås, også efter genstart.
    common = Path(subprocess.check_output(["git", "rev-parse", "--path-format=absolute", "--git-common-dir"], cwd=ROOT, text=True).strip())
    state = common.parent / ".local/runner"
    state.mkdir(parents=True, exist_ok=True, mode=0o700)
    try:
        with urllib.request.urlopen("http://127.0.0.1:8765/health", timeout=2) as response:
            existing = json.load(response)
            if existing.get("service") == "factory-basic-b":
                if existing.get('mode') != expected_mode or existing.get('base_ref') != args.base_ref:
                    raise SystemExit('Runneren bruger en anden opsætning. Stop den ledige tjeneste før genstart; se /health og runner/README.md.')
                print("HTTP-runneren kører allerede på 127.0.0.1:8765.")
                return
    except OSError:
        pass
    tokenfile = state / "http-token"
    if not tokenfile.exists():
        with open(tokenfile, "x", opener=lambda p, flags: os.open(p, flags, 0o600)) as stream:
            stream.write(secrets.token_urlsafe(32))
    with (state / "server.log").open("a") as log:
        process = subprocess.Popen([sys.executable, str(ROOT / "runner/server.py"), "--repo-root", str(ROOT),
                                    "--state-dir", str(state), "--base-ref", args.base_ref],
                                   cwd=ROOT, stdin=subprocess.DEVNULL, stdout=log, stderr=log, start_new_session=True)
    (state / "server.pid").write_text(str(process.pid))
    for _ in range(40):
        try:
            with urllib.request.urlopen("http://127.0.0.1:8765/health", timeout=1) as response:
                if json.load(response).get("service") == "factory-basic-b":
                    print("HTTP-runner klar på 127.0.0.1:8765. Privat tilstand i hovedcheckouts .local/runner/")
                    return
        except OSError:
            if process.poll() is not None:
                break
            time.sleep(0.25)
    raise SystemExit("Runneren startede ikke. Se .local/runner/server.log.")


if __name__ == "__main__":
    main()
