#!/usr/bin/env python3
"""Start den eksisterende n8n-container uden at genskabe eller nulstille den."""

import json
import subprocess
import time
import urllib.error
import urllib.request


def main():
    result = subprocess.run(
        ["docker", "inspect", "n8n", "--format", "{{json .State}}"],
        capture_output=True, text=True,
    )
    if result.returncode:
        raise SystemExit("Containeren n8n blev ikke fundet. Kontroller Docker og den eksisterende installation.")
    if not json.loads(result.stdout)["Running"]:
        subprocess.run(["docker", "start", "n8n"], check=True)
    for _ in range(30):
        try:
            with urllib.request.urlopen("http://localhost:5678/healthz/readiness", timeout=2) as response:
                if response.status == 200:
                    print("n8n er klar: http://localhost:5678")
                    return
        except (urllib.error.URLError, TimeoutError):
            pass
        time.sleep(1)
    raise SystemExit("n8n svarede ikke inden fristen. Kontroller containerens log lokalt.")


if __name__ == "__main__":
    main()
