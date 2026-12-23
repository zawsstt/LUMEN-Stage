"""A single operator-configured OpenSubsonic library. Never forward player credentials."""
import hashlib
import http.client
import ipaddress
import json
import re
from contextlib import contextmanager
from urllib.parse import quote, urlencode, urlsplit


def text(value):
    if not isinstance(value, str):
        return ''
    return ' '.join(value.split())[:160]


def home(url):
    """Allow HTTPS and loopback HTTP, with an optional simple deployment prefix."""
    if (not url.isascii() or not url.isprintable() or len(url) > 1024
            or any(c in url for c in (' ', '@', '#', '?', '%', '\\'))):
        raise ValueError('Invalid library address')
    parsed = urlsplit(url)
    host = parsed.hostname
    if (not host or parsed.scheme not in ('https', 'http') or parsed.port == 0
            or not re.fullmatch(r'[A-Za-z0-9.:\[\]-]+', parsed.netloc)
            or not re.fullmatch(r'(?:/[a-zA-Z0-9_~.-]+)*/?', parsed.path)
            or any(part in ('.', '..') for part in parsed.path.split('/'))):
        raise ValueError('Invalid library address')
    try:
        address = ipaddress.ip_address(host)
        loopback = address.is_loopback
        authority = f'[{host}]' if address.version == 6 else host
    except ValueError:
        loopback = host == 'localhost'
        authority = host
    if parsed.port:
        authority += f':{parsed.port}'
    if parsed.netloc.lower() != authority or (parsed.scheme == 'http' and not loopback):
        raise ValueError('Use HTTPS or loopback HTTP')
    return parsed._replace(netloc=authority, path=parsed.path.rstrip('/') + '/')


class Library:
    def __init__(self, url, key, max_audio):
        self.origin = home(url)
        self.home = self.origin.geturl()
        if not key or not key.isprintable() or len(quote(key, safe='')) >= 2048:
            raise ValueError('Invalid player key')
        self._key = key
        self.max_audio = max_audio

    @classmethod
    def configured(cls, env, max_audio):
        url = env.get('LUMEN_NAVIDROME_URL', '')
        key = env.get('LUMEN_NAVIDROME_API_KEY', '')
        return cls(url, key, max_audio) if url or key else None

    @contextmanager
    def _get(self, method, limit, **args):
        # A direct connection avoids environment proxies and automatic redirects.
        # OpenSubsonic API-key authentication requires the query parameter alone.
        connect = http.client.HTTPSConnection if self.origin.scheme == 'https' else http.client.HTTPConnection
        connection = connect(self.origin.hostname, self.origin.port, timeout=10)
        query = urlencode(dict(v='1.16.1', c='LUMEN', f='json', apiKey=self._key, **args))
        try:
            connection.request('GET', self.origin.path + 'rest/' + method + '?' + query)
            with connection.getresponse() as response:
                size = int(response.getheader('Content-Length', '0'))
                if (response.status != 200 or not 0 <= size <= limit
                        or response.getheader('Content-Encoding', 'identity').lower() != 'identity'):
                    raise ValueError('Library request rejected')
                yield response
        finally:
            connection.close()

    def download(self, identifier):
        return self._get('download', self.max_audio, id=identifier)

    def search(self, term):
        limit = 2 * 1024 * 1024
        with self._get('search3', limit, query=term, artistCount=0, albumCount=0, songCount=50) as response:
            body = response.read(limit + 1)
        if len(body) > limit:
            raise ValueError('Library response too large')
        data = json.loads(body)
        result = data.get('subsonic-response') if isinstance(data, dict) else None
        if not isinstance(result, dict) or result.get('status') != 'ok':
            raise ValueError('Library search rejected')
        table = result.get('searchResult3') or {}
        rows = table.get('song', []) if isinstance(table, dict) else None
        if not isinstance(rows, list):
            raise ValueError('Unexpected library response')
        tracks = {}
        for row in rows[:50]:
            item = self._describe(row)
            if item:
                tracks[item['id']] = item
        return list(tracks.values())

    def _describe(self, row):
        if (not isinstance(row, dict) or row.get('isVideo') or row.get('isDir')
                or row.get('mediaType', 'song') != 'song' or row.get('type', 'music') != 'music'):
            return None
        identifier, title = row.get('id'), text(row.get('title'))
        suffix = text(row.get('suffix')).lower()
        if suffix == 'oga':
            suffix = 'ogg'
        if (not isinstance(identifier, str) or not identifier or len(identifier) > 512 or not identifier.isprintable()
                or not title or suffix not in ('flac', 'wav', 'mp3', 'm4a', 'ogg', 'opus')):
            return None
        try:
            duration, size = float(row.get('duration', 0)), int(row.get('size', 0))
        except (TypeError, ValueError, OverflowError):
            return None
        if not 0 <= duration <= 900 or not 0 <= size <= self.max_audio:
            return None
        # Some compatible servers encode paths in IDs. Only a stable digest is
        # visible to the UI, and the original identifier stays in the ticket.
        handle = hashlib.sha256(identifier.encode()).hexdigest()[:32]
        file = dict(song_id=identifier, format=suffix, size=size)
        for key, label, low, high in (('bitDepth', 'bits', 8, 64), ('samplingRate', 'rate', 8000, 768000)):
            value = row.get(key)
            if isinstance(value, int) and low <= value <= high:
                file[label] = value
        return dict(id='personal:' + handle, title=title, artist=text(row.get('artist')) or '未知艺人',
                    license='个人曲库', page='/api/musicdl/library', source='Navidrome',
                    duration=duration, files=[file])
