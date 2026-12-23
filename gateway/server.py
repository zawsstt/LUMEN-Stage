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
import guest_music

BASE = '/api/musicdl/'
GUEST = b'<meta name="lumen-guest" content="v1">'
PERSONAL = b'<meta name="lumen-personal" content="navidrome">'
MARKER = b'<meta name="lumen-musicdl" content="/api/musicdl/">'
FILMS = ('/film/LUMEN-Mobile.mp4', '/film/LUMEN-LED-Master.mp4')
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

    def __init__(self, root, port, personal=None, guest=None, public=True):
        self.guest, self.public = guest, public
        self.guest_searches = Budget(54)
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


def film_range(value, size):
    """Convert an inclusive HTTP byte range to a bounded, half-open file slice."""
    match = re.fullmatch(r'bytes=([0-9]{0,20})-([0-9]{0,20})', value.strip(), re.IGNORECASE)
    if not match:
        return None
    first, last = match.groups()
    if first:
        start = int(first)
        stop = min(size, int(last) + 1) if last else size
    else:
        start = max(0, size - int(last or 0))
        stop = size
    return (start, stop) if start < stop else None


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def begin(self, code, mime, length=None, location=None, *, content_range=None):
        self.started = True
        self.send_response(code)
        self.send_header('Content-Type', mime)
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Referrer-Policy', 'no-referrer')
        self.send_header('Cross-Origin-Resource-Policy', 'same-origin')
        self.send_header('X-Frame-Options', 'DENY')
        if mime == 'video/mp4':
            self.send_header('Accept-Ranges', 'bytes')
        if content_range is not None:
            self.send_header('Content-Range', content_range)
        if location is not None:
            self.send_header('Location', location)
        if length is not None:
            self.send_header('Content-Length', str(length))
        self.end_headers()

    def answer(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode()
        self.begin(code, 'application/json; charset=utf-8', len(body))
        self.wfile.write(body)

    def do_GET(self):
        self.started = False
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
                if url.path == BASE + 'guest' and self.server.guest:
                    return self.guest_search(url.query)
                if url.path == BASE + 'search' and self.server.public:
                    return self.search(url.query)
                match = re.fullmatch(BASE + r'audio/([a-zA-Z0-9_-]{32})', url.path)
                if match and not url.query:
                    return self.audio(match[1])
                return self.answer(404, {'error': 'unknown endpoint'})
            finally:
                self.server.api_slots.release()
        except (OSError, ValueError, http.client.HTTPException):
            # Seeking can close a previous stream mid-write. Never append a
            # second HTTP response to bytes already sent on that connection.
            if self.started:
                self.close_connection = True
                return
            self.answer(502, {'error': 'upstream unavailable'})

    def serve_file(self, raw):
        path = unquote(raw)
        if path.endswith('/'):
            path += 'index.html'
        # Expose only the built application, never the repository, dotfiles or directory listings.
        if path not in FILMS and not re.fullmatch(
                r'/(?:desk/)?(?:index\.html|sw\.js|(?:lumen|lotus)\.svg|rig\.glb|'
                r'(?:standby|cover-[0-7])\.avif|Barlow-OFL\.md|NOTICES\.md|LICENSE\.txt|'
                r'assets/[a-zA-Z0-9][\w.-]*-[\w-]{8}\.(?:js|css|woff2|webp))|'
                r'/film/(?:index\.html|launch\.jpg|dragon-led\.jpg)', path):
            return self.answer(404, {'error': 'not found'})
        target = (self.server.root / path[1:]).resolve()
        if not target.is_relative_to(self.server.root) or not target.is_file():
            return self.answer(404, {'error': 'not found'})
        if path in ('/index.html', '/desk/index.html'):
            markers = (MARKER if self.server.public else b'') + (PERSONAL if self.server.personal else b'')
            if self.server.guest:
                markers += GUEST
            body = target.read_bytes().replace(b'<head>', b'<head>' + markers, 1)
            self.begin(200, 'text/html; charset=utf-8', len(body))
            self.wfile.write(body)
            return
        mime = {'.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2',
                '.webp': 'image/webp', '.avif': 'image/avif', '.svg': 'image/svg+xml'}.get(target.suffix)
        mime = mime or mimetypes.guess_type(target.name)[0] or 'application/octet-stream'
        with target.open('rb') as stream:
            if path in FILMS:
                return self.serve_film(stream)
            self.begin(200, mime, target.stat().st_size)
            while block := stream.read(65536):
                self.wfile.write(block)

    def serve_film(self, stream):
        # Safari first probes bytes 0-1, then seeks with open-ended requests.
        size = os.fstat(stream.fileno()).st_size
        ranges = self.headers.get_all('Range', [])
        remaining = size
        if ranges:
            span = film_range(ranges[0], size) if len(ranges) == 1 else None
            if not span:
                return self.begin(416, 'video/mp4', 0, content_range=f'bytes */{size}')
            start, stop = span
            stream.seek(start)
            remaining = stop - start
            self.begin(206, 'video/mp4', remaining, content_range=f'bytes {start}-{stop - 1}/{size}')
        else:
            self.begin(200, 'video/mp4', size)
        while remaining:
            block = stream.read(min(65536, remaining))
            if not block:
                self.close_connection = True
                return
            self.wfile.write(block)
            remaining -= len(block)

    def guest_search(self, query):
        params = parse_qs(query, keep_blank_values=True)
        if set(params) != {'q', 'provider'} or any(len(v) != 1 for v in params.values()):
            return self.answer(400, {'error': 'bad query'})
        q, source = params['q'][0].strip(), params['provider'][0]
        if source not in guest_music.HOSTS or not 1 <= len(q) <= 100 or not q.isprintable():
            return self.answer(400, {'error': 'bad query'})
        if not self.server.guest_searches.take():
            return self.answer(429, {'error': 'too many searches'})
        result = self.server.guest.search(source, q)
        # The in-memory cache contains private CDN URLs. Rebuild a public
        # object with fresh local tickets on every request, including cache hits.
        tracks = [{**s, 'files': [self.server.tickets.issue(f) for f in s['files']]}
                  for s in result['tracks']]
        self.answer(200, dict(tracks=tracks, reason=result['reason'], count=result['count']))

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
        MAX_AUDIO = guest_music.LIMIT
        file = self.server.tickets.resolve(token)
        if not file:
            return self.answer(410, {'error': 'search again'})
        if not self.server.downloads.take():
            return self.answer(429, {'error': 'too many downloads'})
        deadline = time.monotonic() + 150
        if 'provider' in file:
            request = guest_music.download(file)
        elif 'song_id' in file:
            request = self.server.personal.download(file['song_id'])
        else:
            from catalog import upstream
            request = upstream(file['url'], deadline, audio=True)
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


def main(argv=None, *, open_browser=False):
    parser = argparse.ArgumentParser()
    parser.add_argument('--root', type=Path, default=Path(__file__).resolve().parents[1] / 'dist')
    parser.add_argument('--port', type=int, default=8787)
    parser.add_argument('--export', type=Path, help='write featured Commons metadata instead of serving')
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--guest', action='store_true', help='enable anonymous guest music alongside musicdl')
    mode.add_argument('--guest-only', action='store_true', help='guest music without Python dependencies')
    args = parser.parse_args(argv)
    if args.export and args.guest_only:
        parser.error('Export needs musicdl')
    with tempfile.TemporaryDirectory() as scratch:
        os.environ['XDG_STATE_HOME'] = scratch
        # The optional library key is for this process only, never child tools.
        config = {k: os.environ.pop(k, '') for k in ('LUMEN_NAVIDROME_URL', 'LUMEN_NAVIDROME_API_KEY')}
        guest = None
        if args.guest or args.guest_only:
            try:
                guest = guest_music.Guest()
            except ValueError:
                parser.error('Install Node.js 24 and run npm ci --prefix gateway/guest --ignore-scripts')
        if not args.guest_only:
            from catalog import search
        if args.export:
            tracks = search('music', featured=True)
            if not tracks:
                parser.error('No catalog data returned')
            args.export.write_text(json.dumps({'tracks': tracks}, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
            return
        if not (args.root / 'index.html').is_file() or not (args.root / 'assets').is_dir():
            parser.error('Build LUMEN first (npm run build or npm run build:pages)')
        try:
            personal = None if args.guest_only else Library.configured(config, guest_music.LIMIT)
        except ValueError:
            parser.error('Check LUMEN_NAVIDROME_URL and LUMEN_NAVIDROME_API_KEY')
        with LocalServer(args.root, args.port, personal, guest, not args.guest_only) as server:
            address = f'http://127.0.0.1:{server.server_port}/'
            if args.guest or args.guest_only:
                address += '#library=online'
            print('LUMEN - ' + address, flush=True)
            if open_browser:
                import webbrowser
                threading.Thread(target=webbrowser.open, args=(address,), daemon=True).start()
            try:
                server.serve_forever()
            except KeyboardInterrupt:
                pass


if __name__ == '__main__':
    main()
