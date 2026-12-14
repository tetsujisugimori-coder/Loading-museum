"""Explicit, private IPv4, synthetic one-page lab. No file serving, write route, or telemetry."""
from http.server import HTTPServer, BaseHTTPRequestHandler
from pathlib import Path
from ipaddress import IPv4Address, IPv4Network
import sys
page=(Path(__file__).resolve().parent/'AI-Control-Window-v2.html').read_bytes()
nets=[IPv4Network(x) for x in ('10.0.0.0/8','172.16.0.0/12','192.168.0.0/16')]
class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args): pass
    def do_GET(self):
        if self.path not in ('/','/AI-Control-Window-v2.html'):
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header('Content-Type','text/html; charset=utf-8')
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Content-Security-Policy',"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'")
        self.send_header('Content-Length',str(len(page)))
        self.end_headers()
        self.wfile.write(page)
if __name__=='__main__':
    smoke=sys.argv[1:]==['--loopback-smoke']
    ip=IPv4Address('127.0.0.1' if smoke else input('Trusted HOME Wi-Fi only. Enter Windows PC private IPv4 (or close): ').strip())
    if not (smoke or any(ip in n for n in nets)):
        raise SystemExit('Refused: only a private address or the loopback smoke test is allowed.')
    with HTTPServer((str(ip),8872),Handler) as server:
        print(f'Open Safari: http://{ip}:8872/  |  Ctrl+C to stop',flush=True)
        try: server.serve_forever()
        except KeyboardInterrupt: print('Stopped')
