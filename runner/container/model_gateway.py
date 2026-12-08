"""Fast modelendpoint; agenten får hverken modeltoken eller GitHub-token."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import urllib.error
import urllib.request

UPSTREAM = "https://chatgpt.com/backend-api/codex/responses"


def load_auth():
    value = json.loads(Path(os.environ["FACTORY_MODEL_AUTH"]).read_text())
    tokens = value.get("tokens", {})
    if not tokens.get("access_token") or not tokens.get("account_id"):
        raise ValueError("Eksisterende Codex-model-login mangler.")
    return tokens["access_token"], tokens["account_id"]


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def reply(self, status, value):
        body = json.dumps(value).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/health":
            self.reply(200, {"service":"factory-model-gateway"})
        elif self.path == "/v1/models":
            self.reply(200, {"object":"list","data":[{"id":"gpt-6.2-sol","object":"model"}]})
        else:
            self.reply(404, {"error":"Kun modelkald er understøttet."})

    def do_CONNECT(self):
        self.reply(403, {"error":"Ingen generel proxyadgang."})

    def do_POST(self):
        if self.path != "/v1/responses":
            self.reply(404, {"error":"Kun det faste responses-endpoint er tilladt."})
            return
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 8_000_000:
                self.reply(413, {"error":"For stort modelinput."})
                return
            data = json.loads(self.rfile.read(size))
            if data.get("model") != "gpt-6.2-sol":
                self.reply(400, {"error":"Kun fabrikkens aftalte model er tilladt."})
                return
            data["store"] = False
            token, account = load_auth()
            headers = {"Authorization":"Bearer " + token,"ChatGPT-Account-Id":account,
                       "Content-Type":"application/json","Accept":"text/event-stream",
                       "Accept-Encoding":"identity","originator":"codex_cli_rs"}
            request = urllib.request.Request(UPSTREAM, data=json.dumps(data).encode(), headers=headers)
            with urllib.request.urlopen(request, timeout=180) as upstream:
                self.send_response(upstream.status)
                self.send_header("Content-Type", upstream.headers.get("Content-Type", "text/event-stream"))
                self.send_header("Cache-Control", "no-store")
                self.send_header("Connection", "close")
                self.end_headers()
                self.close_connection = True
                while True:
                    line = upstream.readline()
                    if not line:
                        break
                    self.wfile.write(line)
                    self.wfile.flush()
        except urllib.error.HTTPError as error:
            self.reply(error.code, {"error":"Modeltjenesten afviste kaldet. Kontroller Codex-login og adgang."})
        except (BrokenPipeError, ConnectionResetError):
            pass
        except Exception:
            self.reply(503, {"error":"Modelgatewayen kunne ikke gennemføre kaldet."})


if __name__ == "__main__":
    load_auth()  # Start ikke med manglende login. Udskriv aldrig tokens.
    ThreadingHTTPServer(("0.0.0.0",8766),Handler).serve_forever()
