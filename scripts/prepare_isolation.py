#!/usr/bin/env python3
"""Byg agentimage og en afgrænset modelgateway. Ingen credentials i buildcontext."""
import json
import os
from pathlib import Path
import subprocess

ROOT=Path(__file__).resolve().parents[1]
IMAGE="factory-codex:0.174.0-alpha.17"
INTERNAL="factory-agents-internal"
EGRESS="factory-model-egress"


def run(args):
    return subprocess.check_output(args,text=True,stderr=subprocess.STDOUT).strip()


def main():
    subprocess.run(["docker","build","-t",IMAGE,str(ROOT/"runner/container")],check=True)
    for name,args in [(INTERNAL,["--internal","--subnet","10.253.26.0/24"]),(EGRESS,[])]:
        check=subprocess.run(["docker","network","inspect",name],capture_output=True,text=True)
        if check.returncode:
            run(["docker","network","create",*args,name])
        elif name==INTERNAL and not json.loads(check.stdout)[0].get("Internal"):
            raise SystemExit("Eksisterende netværk er ikke internt; intet ændret.")
    auth=Path.home()/".codex/auth.json"
    if not auth.is_file():
        raise SystemExit("Filbaseret Codex-model-login mangler. Ingen credentials oprettet eller eksporteret.")
    existing=subprocess.run(["docker","container","inspect","factory-model-gateway"],capture_output=True,text=True)
    if existing.returncode==0:
        data=json.loads(existing.stdout)[0]
        if data.get("Config",{}).get("Labels",{}).get("factory.project")!="ai-agenter-factory-2026":
            raise SystemExit("Navnet bruges af en anden container; intet stoppet.")
        run(["docker","rm","-f","factory-model-gateway"])
    run(["docker","create","--name","factory-model-gateway","--label","factory.project=ai-agenter-factory-2026",
         "--network",INTERNAL,"--ip","10.253.26.2","--read-only","--cap-drop=ALL","--security-opt=no-new-privileges",
         "--pids-limit","64","--memory","128m","--user",f"{os.getuid()}:{os.getgid()}",
         "--tmpfs","/tmp:rw,noexec,nosuid,size=32m","--mount",f"type=bind,source={auth},target=/run/model-auth/auth.json,readonly",
         "-e","FACTORY_MODEL_AUTH=/run/model-auth/auth.json","--entrypoint","python3",IMAGE,"/opt/factory/model_gateway.py"])
    run(["docker","network","connect",EGRESS,"factory-model-gateway"])
    run(["docker","start","factory-model-gateway"])
    print("Agentimage og modelgateway er klar. Agentnetværket er internt; model-login findes kun i gatewayen.")


if __name__=="__main__":main()
