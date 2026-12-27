# serve.py : 점검용으로 dist 를 띄운다. 다른 점검 프로그램이 BASE 를 가져다 쓴다.
# 배포본과 같은 조건에서 보려고 vercel.json 의 머리글(보안 정책)을 똑같이 붙인다
import functools
import http.server
import json
import socketserver
import threading

with open("vercel.json", encoding="utf-8") as f:
    RULES = json.load(f)["headers"]
COMMON = [(h["key"], h["value"]) for rule in RULES if rule["source"] == "/(.*)" for h in rule["headers"]]


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".mjs": "text/javascript",
        ".woff2": "font/woff2",
        ".json": "application/json",
    }

    def end_headers(self):
        for name, value in COMMON:
            self.send_header(name, value)
        super().end_headers()

    def log_message(self, *args):
        pass


class Server(socketserver.ThreadingTCPServer):
    daemon_threads = True
    allow_reuse_address = True


server = Server(("127.0.0.1", 0), functools.partial(Handler, directory="dist"))
threading.Thread(target=server.serve_forever, daemon=True).start()
BASE = f"http://127.0.0.1:{server.server_address[1]}"
