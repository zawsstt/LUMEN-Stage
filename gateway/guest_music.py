"""Optional guest-only SDK workers. No sessions, arbitrary media URLs or login state."""
import json
import os
import re
import shutil
import subprocess
import tempfile
import threading
import time
from collections import OrderedDict
from contextlib import contextmanager
from pathlib import Path
from urllib.parse import parse_qsl, unquote, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

AGENT = 'LUMEN-Stage/1.3 (https://github.com/zawsstt/LUMEN-Stage)'
LIMIT = 160 * 1024 * 1024
BRIDGE = Path(__file__).resolve().parent / 'guest'
HOSTS = {'netease': r'm[0-9a-z-]+\.music\.126\.net', 'qq': r'[a-z0-9-]+\.stream\.qqmusic\.qq\.com',
         'kugou': r'[a-z0-9-]+\.kugou\.com'}
PAGES = {'netease': 'https://music.163.com/song?id=', 'qq': 'https://y.qq.com/n/ryqq/songDetail/',
         'kugou': 'https://www.kugou.com/song/#album_audio_id='}
LABELS = {'netease': '网易云音乐', 'qq': 'QQ 音乐', 'kugou': '酷狗音乐'}


def valid_media(file):
    if not isinstance(file, dict):
        return False
    provider, url, kind = (file.get(k) for k in ('provider', 'url', 'format'))
    size = file.get('size')
    if (not isinstance(provider, str) or provider not in HOSTS or not isinstance(url, str)
            or len(url) > 4096 or not url.isascii() or not url.isprintable()
            or ' ' in url or '\\' in url or '#' in url or kind not in ('mp3', 'flac', 'm4a', 'ogg')
            or not isinstance(size, int) or not 32000 <= size <= LIMIT):
        return False
    try:
        u = urlsplit(url)
        path = unquote(u.path, errors='strict')
        args = parse_qsl(u.query, keep_blank_values=True, max_num_fields=64)
    except ValueError:
        return False
    if (u.scheme != 'https' or not re.fullmatch(HOSTS[provider], u.netloc)
            or not u.path.lower().endswith('.' + kind) or not path.isprintable()
            or re.search(r'[%\\?#]|trial|preview|/try|free[_-]?part|snippet|teaser|clip', path, re.I)
            or re.search(r'%2f', u.path, re.I) or '..' in path.split('/')):
        return False
    return not any(re.fullmatch(r'(?:is[_-]?)?(?:trial|try|preview|clip|free[_-]?part)', k, re.I)
                   and v.lower() not in ('0', 'false') for k, v in args)


def describe(provider, row):
    if (provider not in HOSTS or not isinstance(row, dict) or not isinstance(row.get('id'), str)
            or not isinstance(row.get('files'), list) or not isinstance(row.get('duration'), (int, float))):
        raise ValueError('Invalid recording')
    identity = row['id'].removeprefix(provider + ':')
    if row['id'] != provider + ':' + identity or not re.fullmatch(
            r'[a-zA-Z0-9]{6,32}' if provider == 'qq' else r'[0-9]{1,16}', identity):
        raise ValueError('Invalid recording')
    if identity == 'undefined' or (provider != 'qq' and not int(identity)):
        raise ValueError('Invalid recording')
    duration = row['duration']
    if not 45 <= duration <= 900 or not all(isinstance(row.get(k), str) and row[k].isprintable()
            and row[k].strip() and len(row[k]) <= 300 for k in ('title', 'artist')):
        raise ValueError('Invalid recording')
    files = []
    for raw in row['files'][:3]:
        if valid_media(raw) and raw['provider'] == provider:
            files.append({k: raw[k] for k in ('provider', 'url', 'size', 'format')})
    if not files:
        raise ValueError('No direct files')
    return dict(id=row['id'], artist=row['artist'], title=row['title'], duration=duration,
                page=PAGES[provider] + identity, source=LABELS[provider], license='免登录下载',
                guest=provider, files=files)


class Guest:
    def __init__(self):
        self.node = shutil.which('node')
        if not self.node or not all((BRIDGE / 'node_modules' / name / 'package.json').is_file()
                                    for name in ('NeteaseCloudMusicApi', 'qqmusic-api-enhanced', 'kugoumusicapi')):
            raise ValueError('Install guest dependencies')
        self.cache = OrderedDict()
        self.cooldown = {}
        self.lock = threading.Lock()

    def search(self, provider, query):
        key = (provider, query.casefold())
        with self.lock:
            now = time.monotonic()
            while self.cache and next(iter(self.cache.values()))[0] <= now:
                self.cache.popitem(last=False)
            if key in self.cache:
                return self.cache[key][1]
            if now < self.cooldown.get(provider, 0):
                return dict(tracks=[], count=0, reason='verification')
        result = self._invoke(provider, query)
        with self.lock:
            # When a service asks for verification, do not keep retrying it.
            if result['reason'] == 'verification':
                self.cooldown[provider] = time.monotonic() + 600
            if result['reason'] not in ('unavailable', 'verification'):
                self.cache[key] = (time.monotonic() + 120, result)
                self.cache.move_to_end(key)
                if len(self.cache) > 48:
                    self.cache.popitem(last=False)
        return result

    def _invoke(self, provider, query):
        if provider not in HOSTS:
            raise ValueError('Unknown source')
        # Explicit allowlist. No inherited account/session variables, user
        # home, primed SDK temp files, Node preloads or repository .env files.
        env = {k: os.environ[k] for k in ('PATH', 'SystemRoot', 'WINDIR', 'HTTPS_PROXY', 'https_proxy',
               'HTTP_PROXY', 'http_proxy', 'NO_PROXY', 'no_proxy', 'SSL_CERT_FILE') if k in os.environ}
        try:
            with tempfile.TemporaryDirectory() as scratch:
                env.update(TMPDIR=scratch, TMP=scratch, TEMP=scratch, HOME=scratch, USERPROFILE=scratch,
                           NODE_USE_SYSTEM_CA='1', NODE_USE_ENV_PROXY='1', DOTENV_CONFIG_QUIET='true')
                request = json.dumps(dict(provider=provider, query=query)).encode()
                proc = subprocess.run([self.node, str(BRIDGE / 'worker.mjs')], cwd=scratch, env=env,
                                      input=request, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                                      timeout=32, check=True)
                if len(proc.stdout) > 256 * 1024:
                    raise ValueError('Oversized response')
                result = json.loads(proc.stdout)
            reason = result['reason']
            if (reason not in ('empty', 'ok', 'verification', 'restricted', 'unavailable')
                    or not isinstance(result['tracks'], list) or type(result['count']) is not int):
                raise ValueError('Unexpected response')
            tracks = []
            if reason not in ('empty', 'restricted'):
                for row in result['tracks'][:6]:
                    try:
                        tracks.append(describe(provider, row))
                    except ValueError:
                        continue
            if reason == 'ok' and not tracks:
                raise ValueError('No valid guest recordings')
            return dict(tracks=tracks, reason=reason, count=min(500, max(0, result['count'])))
        except (ValueError, KeyError, TypeError, AttributeError, RecursionError, OSError, subprocess.SubprocessError):
            return dict(tracks=[], count=0, reason='unavailable')


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


@contextmanager
def download(file):
    if not valid_media(file):
        raise ValueError('Unexpected guest address')
    request = Request(file['url'], headers={'User-Agent': AGENT, 'Accept-Encoding': 'identity'})
    with build_opener(NoRedirect).open(request, timeout=16) as response:
        if (response.status != 200 or response.headers.get('Content-Range') or
                response.headers.get('Content-Encoding', 'identity').lower() != 'identity' or
                int(response.headers.get('Content-Length', file['size'])) != file['size']):
            raise ValueError('Incomplete media')
        yield response
