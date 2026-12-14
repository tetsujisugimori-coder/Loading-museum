"""Serve only one static file from this distribution; no directory listing, no mutation."""
from argparse import ArgumentParser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from ipaddress import IPv4Address, IPv4Network
from pathlib import Path

private = [IPv4Network(x) for x in ('10.0.0.0/8','172.16.0.0/12','192.168.0.0/16')]
p=ArgumentParser()
p.add_argument('--bind', default='127.0.0.1')
p.add_argument('--port', type=int, default=8784)
p.add_argument('--private-lan', action='store_true')
p.add_argument('--prompt', action='store_true')
a=p.parse_args()
raw=input("Windows private IPv4 address (blank = cancel): ").strip() if a.prompt else a.bind
if not raw:
    raise SystemExit(0)
try:
    ip=IPv4Address(raw)
except ValueError:
    p.error("Invalid IPv4 address.")
if not ip.is_loopback and (not a.private_lan or not any(ip in n for n in private)):
    p.error('Use loopback or a trusted RFC1918 interface with --private-lan. No public binding.')
if not 1024 <= a.port <= 65535:
    p.error('Port must be 1024–65535.')
f=Path(__file__).with_name('AI-Control-Window-v3.html')
data=f.read_bytes()
class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path not in ('/','/AI-Control-Window-v3.html'):
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header('Content-Type','text/html; charset=utf-8')
        self.send_header('Content-Length',str(len(data)))
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Cache-Control','no-store')
        self.end_headers()
        self.wfile.write(data)
    def log_message(self, *_):
        pass # do not retain peer addresses
with ThreadingHTTPServer((str(ip),a.port),Handler) as server:
    print('http://'+str(ip)+':'+str(a.port)+'/ — Ctrl+C stops the server.',flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
