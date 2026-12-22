"""Bounded, credential-free musicdl adapters for open music catalogs."""
import re
import tempfile
import time
from concurrent.futures import ThreadPoolExecutor
from contextlib import contextmanager
from pathlib import PurePosixPath
from urllib.error import HTTPError
from urllib.parse import parse_qs, unquote, urlencode, urljoin, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

from bs4 import BeautifulSoup
from musicdl.modules.sources import OpenGameArtMusicClient, WikimediaCommonsMusicClient
from requests import Response
from rich.progress import Progress

MAX_AUDIO = 160 * 1024 * 1024
USER_AGENT = 'LUMEN-Stage/1.1 (https://github.com/zawsstt/LUMEN-Stage)'
FORMATS = ('flac', 'wav', 'opus', 'ogg', 'm4a', 'mp3')
COMMONS = 'commons.wikimedia.org'
UPLOADS = 'upload.wikimedia.org'
OGA = 'opengameart.org'
FEATURED = (143923478, 145898195, 155172006, 146213403, 166673777, 155171743,
            143878374, 155171666, 147911794, 155171643)
LICENSES = re.compile(r'(?:CC0|Public domain|CC BY(?:-SA)? [1-4]\.0|CC BY(?:-SA)? 2\.5)', re.I)


def plain(value):
    value = str(value or '')[:4096]
    if '<' in value:
        value = BeautifulSoup(value, 'html.parser').get_text(' ', strip=True)
    return ' '.join(value.split())[:160]


def allowed(url, audio=False):
    """Only official catalog endpoints or their original file directories."""
    if not isinstance(url, str) or len(url) > 2048 or any(ord(c) < 32 for c in url):
        return False
    try:
        u = urlsplit(url)
    except ValueError:
        return False
    path = unquote(u.path)
    if (u.scheme != 'https' or u.fragment or '\\' in path or '%' in path or
            any(ord(c) < 32 for c in path) or '..' in path.split('/')):
        return False
    if audio:
        if extension(url) not in FORMATS:
            return False
        if u.netloc == UPLOADS:
            return bool(re.fullmatch(r'/wikipedia/commons/[a-f0-9]/[a-f0-9]{2}/[^/]+', path))
        return (u.netloc == OGA and path.startswith('/sites/default/files/')
                and '/styles/' not in path and '/audio_preview/' not in path and not u.query)
    if u.netloc == COMMONS:
        return path in ('/w/api.php', '/w/rest.php/v1/search/page')
    return u.netloc == OGA and (path == '/art-search-advanced' or path.startswith('/content/'))


def extension(url):
    ext = PurePosixPath(unquote(urlsplit(url).path)).suffix.lower().lstrip('.')
    return 'ogg' if ext == 'oga' else ext


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


@contextmanager
def upstream(url, deadline, *, audio=False):
    """Do not propagate cookies, authorization, referers, or arbitrary request headers."""
    opener = build_opener(NoRedirect)
    for _ in range(3):
        if not allowed(url, audio):
            raise ValueError('Unexpected upstream URL')
        remaining = deadline - time.monotonic()
        if remaining <= 0:
            raise TimeoutError
        try:
            response = opener.open(Request(url, headers={'User-Agent': USER_AGENT}),
                                   timeout=min(remaining, 8))
        except HTTPError as exc:
            exc.close()
            if exc.code not in (301, 302, 303, 307, 308) or not exc.headers.get('Location'):
                raise
            url = urljoin(url, exc.headers['Location'])
            continue
        with response:
            size = int(response.headers.get('Content-Length', 0))
            if (response.status != 200 or size < 0 or size > (MAX_AUDIO if audio else 2**21)
                    or response.headers.get('Content-Encoding', 'identity').lower() != 'identity'):
                raise ValueError('Invalid response size or status')
            yield response
            return
    raise ValueError('Too many redirects')


class Quiet:
    failed = False

    def info(self, *args, **kwargs):
        pass

    warning = debug = info

    def error(self, *args, **kwargs):
        self.failed = True


class PublicSource:
    """Keep the upstream search engine and parsers, constrain their I/O."""
    def _initsession(self):
        self.audio_link_tester = self

    def _constructuniqueworkdir(self, **kwargs):
        return self.work_dir

    def _savetopkl(self, *args, **kwargs):
        pass  # Search history never needs to survive the request.

    def get(self, url, **kwargs):
        with upstream(url, self.deadline) as response:
            body = response.read(2**21 + 1)
            if len(body) > 2**21:
                raise ValueError('Metadata too large')
        result = Response()
        result.status_code, result.encoding, result._content = 200, 'utf-8', body
        return result

    def test(self, url, **kwargs):
        # Upstream normally probes every audio link. Defer network inspection
        # until playback so searching alone cannot fetch any unchosen music.
        if not allowed(url, audio=True):
            raise ValueError('Unsupported file')
        return dict(ok=True, download_url=url, ext=extension(url), file_size_bytes=0, file_size='')

    def lookup(self, query):
        self.deadline = time.monotonic() + 12
        with Progress(disable=True) as progress:
            songs = self.search(query, num_threadings=1, main_process_context=progress)
        if self.logger_handle.failed and not songs:
            raise OSError('Search provider unavailable')
        return [track for song in songs if (track := self.describe(song))]


class Commons(PublicSource, WikimediaCommonsMusicClient):
    ids = None

    def _constructsearchurls(self, keyword, rule=None, request_overrides=None):
        # Commons can throttle generator=search. Use the same musicdl search
        # expression with the REST search endpoint and resolve the IDs in bulk.
        params = parse_qs(urlsplit(super()._constructsearchurls(keyword)[0]).query)
        ids = self.ids
        if not ids:
            query = urlencode({'q': params['gsrsearch'][0], 'limit': self.search_size_per_page})
            pages = self.get(f'https://{COMMONS}/w/rest.php/v1/search/page?{query}').json()['pages']
            ids = [int(p['id']) for p in pages if p.get('key', '').startswith('File:')]
        if not ids:
            return []
        params = {k: v[0] for k, v in params.items() if not k.startswith('gsr') and k != 'generator'}
        params['pageids'] = '|'.join(map(str, ids))
        return [f'https://{COMMONS}/w/api.php?' + urlencode(params)]

    def describe(self, song):
        data = song.raw_data['search']['imageinfo'][0]
        meta = data.get('extmetadata', {})
        license_name = plain(meta.get('LicenseShortName', {}).get('value'))
        page = data.get('descriptionurl', '')
        duration, size = float(data.get('duration') or 0), int(data.get('size') or 0)
        if (not LICENSES.fullmatch(license_name) or not page.startswith('https://commons.wikimedia.org/wiki/File:')
                or not 15 <= duration <= 900 or not 0 < size <= MAX_AUDIO):
            return None
        title = plain(meta.get('ObjectName', {}).get('value')) or plain(song.song_name)
        artist = plain((meta.get('Artist') or meta.get('Author') or {}).get('value'))
        if not artist and license_name.upper().startswith('CC BY'):
            return None
        artist = artist or 'Wikimedia Commons'
        # Drop Wikimedia analytics parameters. This is the original, not a transcode.
        url = urlsplit(song.download_url)._replace(query='').geturl()
        return dict(id='commons:' + song.identifier, title=title, artist=artist, source='Wikimedia Commons',
                    license=license_name, page=page, duration=round(duration, 3),
                    files=[dict(url=url, format=song.ext, size=size)])


class GameArt(PublicSource, OpenGameArtMusicClient):
    def get(self, url, **kwargs):
        result = super().get(url, **kwargs)
        if urlsplit(url).path.startswith('/content/'):
            # Only include files the submitter attached, never files from comments or previews.
            doc = BeautifulSoup(result.text, 'html.parser')
            fields = doc.select('.field-name-author-submitter, .field-name-field-art-licenses, .field-name-field-art-files')
            result._content = ''.join(map(str, fields)).encode()
        return result

    def describe(self, song):
        info = song.raw_data['download']
        license_name = next((s for item in info['licenses']
                             if LICENSES.fullmatch(s := plain(item).replace('CC-', 'CC ', 1))), '')
        if not license_name or not plain(info.get('artist')):
            return None
        # An upload may contain multiple songs. Only compare encodings with
        # the same stem as the recording selected by OpenGameArtMusicClient.
        def stem(url):
            return PurePosixPath(unquote(urlsplit(url).path)).stem.casefold()
        files = [dict(url=f['url'], format=extension(f['url']), size=0) for f in info['files']
                 if allowed(f['url'], audio=True) and stem(f['url']) == stem(song.download_url)]
        if not files:
            return None
        files.sort(key=lambda f: FORMATS.index(f['format']))
        return dict(id='oga:' + song.identifier, title=plain(info['song_name']), artist=plain(info['artist']),
                    source='OpenGameArt', license=license_name, page=song.raw_data['search']['page_url'],
                    duration=0, files=files)


def search(query, featured=False):
    with tempfile.TemporaryDirectory() as scratch:
        def find(source):
            count = 16 if source is Commons else 4
            client = source(work_dir=scratch, logger_handle=Quiet(), disable_print=True,
                            max_retries=1, search_size_per_source=count, search_size_per_page=count)
            if featured:
                client.ids = FEATURED
            return client.lookup(query)
        if featured:
            tracks = {t['id']: t for t in find(Commons)}
            return [tracks['commons:' + str(i)] for i in FEATURED if 'commons:' + str(i) in tracks]
        results, failures = [], 0
        with ThreadPoolExecutor(max_workers=2) as pool:
            jobs = [pool.submit(find, client) for client in (Commons, GameArt)]
            for task in jobs:
                try:
                    results.extend(task.result())
                except (ValueError, OSError, KeyError):
                    failures += 1
        if failures == len(jobs):
            raise OSError('Search providers unavailable')
        return sorted(results, key=lambda t: FORMATS.index(t['files'][0]['format']))
