"""Loopback-only, same-origin LUMEN server. No accounts, arbitrary URLs or file uploads."""
import argparse
import http.client
import json
import mimetypes
import os
import re
import secrets
import shutil
import tempfile
import threading
import time
from collections import OrderedDict, deque
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlsplit

from personal import Library

BASE = '/api/musicdl/'
PERSONAL = b'<meta name="lumen-personal" content="navidrome">'
MARKER = b'<meta name="lumen-musicdl" content="/api/musicdl/">'
MIME = {'flac': 'audio/flac', 'wav': 'audio/wav', 'mp3': 'audio/mpeg',
        'm4a': 'audio/mp4', 'ogg': 'audio/ogg', 'opus': 'audio/ogg'}


class Tickets:
    def __init__(self, limit=512, lifetime=900):
        self.items = OrderedDict()
        self.limit = limit
        self.lifetime = lifetime
        self.lock = threading.Lock()

    def issue(self, file):
        with self.lock:
            token = secrets.token_urlsafe(24)
            self.items[token] = (time.monotonic() + self.lifetime, file)
            if len(self.items) > self.limit:
                self.items.popitem(last=False)
        public = {k: file[k] for k in ('size', 'format', 'bits', 'rate') if k in file}
        return {**public, 'url': BASE + 'audio/' + token}

    def resolve(self, token):
        with self.lock:
            expiry, file = self.items.get(token, (0, None))
            if expiry > time.monotonic():
                return file
            self.items.pop(token, None)
            return None


class Budget:
    """A rolling one-minute request budget shared by all local tabs."""
    def __init__(self, limit):
        self.limit, self.starts = limit, deque()
        self.lock = threading.Lock()

    def take(self):
        with self.lock:
            now = time.monotonic()
            while self.starts and now - self.starts[0] >= 60:
                self.starts.popleft()
            if len(self.starts) >= self.limit:
                return False
            self.starts.append(now)
            return True


class LocalServer(ThreadingHTTPServer):
    daemon_threads = True

    def __init__(self, root, port, personal=None):
        self.personal = personal
        self.root = root.resolve()
        self.tickets = Tickets()
        self.searches, self.downloads = Budget(24), Budget(12)
        self.api_slots = threading.BoundedSemaphore(4)
        self.connections = threading.BoundedSemaphore(24)
        super().__init__(('127.0.0.1', port), Handler)

    def process_request(self, request, address):
        if not self.connections.acquire(blocking=False):
            self.shutdown_request(request)
            return
        try:
            request.settimeout(15)
            super().process_request(request, address)
        except Exception:
            self.connections.release()
            raise

    def process_request_thread(self, request, address):
        try:
            super().process_request_thread(request, address)
        finally:
            self.connections.release()

    def handle_error(self, request, client_address):
        # Never log the request path, query, audio token or exception text.
        print('A local LUMEN request failed.', flush=True)


def audio_signature(kind, block):
    if kind == 'wav':
        return block.startswith((b'RIFF', b'RF64')) and block[8:12] == b'WAVE'
    if kind == 'flac':
        return block.startswith(b'fLaC')
    if kind in ('ogg', 'opus'):
        return block.startswith(b'OggS')
    if kind == 'm4a':
        return block[4:8] == b'ftyp'
    return kind == 'mp3' and (block.startswith(b'ID3') or
                              len(block) > 1 and block[0] == 255 and block[1] & 224 == 224)


class Handler(BaseHTTPRequestHandler):
    started = False

    def log_message(self, *args):
        pass

    def begin(self, code, mime, length=None, location=None):
        self.started = True
        self.send_response(code)
        self.send_header('Content-Type', mime)
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Referrer-Policy', 'no-referrer')
        self.send_header('Cross-Origin-Resource-Policy', 'same-origin')
        self.send_header('X-Frame-Options', 'DENY')
        if location is not None:
            self.send_header('Location', location)
        if length is not None:
            self.send_header('Content-Length', str(length))
        self.end_headers()

    def answer(self, code, obj):
        if self.started:
            self.close_connection = True
            return
        body = json.dumps(obj, ensure_ascii=False).encode()
        self.begin(code, 'application/json; charset=utf-8', len(body))
        self.wfile.write(body)

    def do_GET(self):
        host = self.headers.get('Host', '')
        expected = {f'{h}:{self.server.server_port}' for h in ('127.0.0.1', 'localhost')}
        if (host not in expected or self.headers.get('Origin', 'http://' + host) != 'http://' + host
                or self.headers.get('Sec-Fetch-Site', 'none') not in ('same-origin', 'none')):
            return self.answer(403, {'error': 'same-origin only'})
        try:
            url = urlsplit(self.path)
            if url.scheme or url.netloc or len(self.path) > 2048:
                return self.answer(400, {'error': 'bad request'})
            if not url.path.startswith(BASE):
                return self.serve_file(url.path)
            if not self.server.api_slots.acquire(blocking=False):
                return self.answer(429, {'error': 'busy'})
            try:
                if url.path == BASE + 'library' and not url.query and self.server.personal:
                    return self.begin(303, 'text/plain', 0, location=self.server.personal.home)
                if url.path == BASE + 'search':
                    return self.search(url.query)
                match = re.fullmatch(BASE + r'audio/([a-zA-Z0-9_-]{32})', url.path)
                if match and not url.query:
                    return self.audio(match[1])
                return self.answer(404, {'error': 'unknown endpoint'})
            finally:
                self.server.api_slots.release()
        except (OSError, ValueError, http.client.HTTPException):
            self.answer(502, {'error': 'upstream unavailable'})

    def serve_file(self, raw):
        path = unquote(raw)
        if path.endswith('/'):
            path += 'index.html'
        # Expose only the built application, never the repository, dotfiles or directory listings.
        if not re.fullmatch(r'/(?:desk/)?(?:index\.html|sw\.js|[\w.-]+\.(?:svg|avif|glb|md|txt)|'
                            r'assets/[\w.-]+\.(?:js|css|woff2))|/film/(?:index\.html|launch\.jpg|LUMEN-Mobile\.mp4)', path):
            return self.answer(404, {'error': 'not found'})
        target = (self.server.root / path[1:]).resolve()
        if not target.is_relative_to(self.server.root) or not target.is_file():
            return self.answer(404, {'error': 'not found'})
        if path in ('/index.html', '/desk/index.html'):
            markers = MARKER + (PERSONAL if self.server.personal else b'')
            body = target.read_bytes().replace(b'<head>', b'<head>' + markers, 1)
            self.begin(200, 'text/html; charset=utf-8', len(body))
            self.wfile.write(body)
            return
        mime = mimetypes.guess_type(target.name)[0] or 'application/octet-stream'
        with target.open('rb') as stream:
            self.begin(200, mime, target.stat().st_size)
            while block := stream.read(65536):
                self.wfile.write(block)

    def search(self, query):
        from catalog import search
        params = parse_qs(query, keep_blank_values=True)
        term = params.get('q', [''])[0].strip()
        source = params.pop('source', None)
        if (source not in (None, ['personal']) or set(params) != {'q'} or not term or len(term) > 100
                or len(params['q']) != 1 or not term.isprintable()):
            return self.answer(400, {'error': 'bad query'})
        if source and not self.server.personal:
            return self.answer(404, {'error': 'no personal library'})
        if not self.server.searches.take():
            return self.answer(429, {'error': 'too many searches'})
        # Never retry a private query against the public catalogs.
        tracks = self.server.personal.search(term) if source else search(term)
        for track in tracks:
            track['files'] = [self.server.tickets.issue(f) for f in track['files']]
        self.answer(200, {'tracks': tracks})

    def audio(self, token):
        from catalog import MAX_AUDIO, upstream
        file = self.server.tickets.resolve(token)
        if not file:
            return self.answer(410, {'error': 'search again'})
        if not self.server.downloads.take():
            return self.answer(429, {'error': 'too many downloads'})
        deadline = time.monotonic() + 150
        request = (self.server.personal.download(file['song_id']) if 'song_id' in file
                   else upstream(file['url'], deadline, audio=True))
        with request as source:
            length = int(source.headers.get('Content-Length', 0))
            if file['size'] and length and file['size'] != length:
                return self.answer(502, {'error': 'source changed'})
            length = length or file['size']
            block = source.read(65536)
            if not audio_signature(file['format'], block):
                return self.answer(502, {'error': 'invalid audio'})
            def transfer(output):
                total = 0
                chunk = block
                while chunk:
                    total += len(chunk)
                    if total > (length or MAX_AUDIO) or time.monotonic() > deadline:
                        raise ValueError('Audio limit reached')
                    output.write(chunk)
                    chunk = source.read(65536)
                return total

            if length:
                self.begin(200, MIME[file['format']], length)
                transfer(self.wfile)
            else:
                # With no expected size the browser cannot distinguish truncation
                # from success. Verify the complete bounded body before replying.
                with tempfile.SpooledTemporaryFile(max_size=2**20) as scratch:
                    size = transfer(scratch)
                    scratch.seek(0)
                    self.begin(200, MIME[file['format']], size)
                    shutil.copyfileobj(scratch, self.wfile)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--root', type=Path, default=Path(__file__).resolve().parents[1] / 'dist')
    parser.add_argument('--port', type=int, default=8787)
    parser.add_argument('--export', type=Path, help='write featured Commons metadata instead of serving')
    args = parser.parse_args()
    with tempfile.TemporaryDirectory() as scratch:
        os.environ['XDG_STATE_HOME'] = scratch
        # The optional library key is for this process only, never child tools.
        config = {k: os.environ.pop(k, '') for k in ('LUMEN_NAVIDROME_URL', 'LUMEN_NAVIDROME_API_KEY')}
        from catalog import MAX_AUDIO, search
        if args.export:
            tracks = search('music', featured=True)
            if not tracks:
                parser.error('No catalog data returned')
            args.export.write_text(json.dumps({'tracks': tracks}, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
            return
        if not (args.root / 'index.html').is_file() or not (args.root / 'assets').is_dir():
            parser.error('Build LUMEN first (npm run build or npm run build:pages)')
        try:
            personal = Library.configured(config, MAX_AUDIO)
        except ValueError:
            parser.error('Check LUMEN_NAVIDROME_URL and LUMEN_NAVIDROME_API_KEY')
        with LocalServer(args.root, args.port, personal) as server:
            print(f'LUMEN + musicdl · http://127.0.0.1:{server.server_port}/', flush=True)
            try:
                server.serve_forever()
            except KeyboardInterrupt:
                pass


if __name__ == '__main__':
    main()
