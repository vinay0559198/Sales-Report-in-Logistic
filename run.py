#!/usr/bin/env python3
"""Serve the two sales pages on loopback. No other local files are accessible."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread, Event
from urllib.parse import urlsplit
from urllib.request import urlopen
import sys
import webbrowser

ROOT = Path(__file__).resolve().parent
PAGES = {8764: ('dashboard.html', b'local-sales-review'),
         8765: ('dashboard.html', b'local-sales-studio')}


class Reports(BaseHTTPRequestHandler):
    def do_GET(self):
        port = self.server.server_port
        if self.headers.get('Host') not in (f'localhost:{port}', f'127.0.0.1:{port}'):
            self.send_error(403)
            return
        name, health = PAGES[port]
        path = urlsplit(self.path).path
        if path == '/':
            data, mime = (ROOT / name).read_bytes(), 'text/html'
        elif path == '/health':
            data, mime = health, 'text/plain'
        else:
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header('Content-Type', mime + '; charset=utf-8')
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Referrer-Policy', 'no-referrer')
        self.send_header('Content-Security-Policy',
                         "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; "
                         "connect-src http://localhost:5678; img-src data:; base-uri 'none'; "
                         "frame-ancestors 'none'; form-action 'none'")
        self.end_headers()
        if self.command != 'HEAD':
            self.wfile.write(data)

    do_HEAD = do_GET

    def log_message(self, *args):
        pass


def running(url, marker):
    try:
        with urlopen(url + 'health', timeout=2) as response:
            return response.read(40) == marker
    except OSError:
        return False


def main():
    servers = []
    print('Sales Report in Logistic', flush=True)
    for port, (name, marker) in PAGES.items():
        if not (ROOT / name).is_file():
            sys.exit(f'Keep {name} next to this launcher.')
        url = f'http://localhost:{port}/'
        try:
            server = ThreadingHTTPServer(('127.0.0.1', port), Reports)
        except OSError:
            if not running(url, marker):
                sys.exit(f'Port {port} is in use. Close the other service or open dashboard.html directly.')
        else:
            servers.append(server)
            Thread(target=server.serve_forever, daemon=True).start()
        print(('Sales review' if port == 8764 else 'Sales forecast') + '  ' + url, flush=True)
    if '--serve' not in sys.argv:
        webbrowser.open('http://localhost:8764/')
    if servers:
        print('Keep this window open. Press Control-C to stop.', flush=True)
        try:
            Event().wait()
        except KeyboardInterrupt:
            for server in servers:
                server.shutdown()
                server.server_close()


if __name__ == '__main__':
    main()
