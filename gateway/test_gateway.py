"""Offline gateway regression tests. Use the isolated musicdl environment."""
import http.client
import io
import json
import os
import secrets
import tempfile
import threading
import unittest
from contextlib import contextmanager
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from unittest.mock import patch
from urllib.error import HTTPError
from urllib.parse import parse_qs, urlencode, urlsplit

import server
from export_routes import routes


def setUpModule():
    global catalog
    scratch = tempfile.TemporaryDirectory()
    unittest.addModuleCleanup(scratch.cleanup)
    os.environ['XDG_STATE_HOME'] = scratch.name
    import catalog


class SourceChecks(unittest.TestCase):
    def test_templates(self):
        result = routes()
        self.assertEqual(result['version'], '2.14.2')
        self.assertIn('limit=50', result['audius'])
        self.assertIn('gsrlimit=16', result['commons'])

    def test_audio_boundaries(self):
        self.assertTrue(catalog.allowed('https://upload.wikimedia.org/wikipedia/commons/1/1a/a.flac', True))
        self.assertTrue(catalog.allowed('https://opengameart.org/sites/default/files/a.mp3', True))
        for url in ('http://opengameart.org/sites/default/files/a.mp3',
                    'https://opengameart.org/sites/default/files/%2e%2e/a.mp3',
                    'https://opengameart.org/sites/default/files/audio_preview/a.mp3',
                    'https://opengameart.org/sites/default/files/archive.zip',
                    'https://commons.wikimedia.org/w/api.php'):
            self.assertFalse(catalog.allowed(url, True))

    def test_redirect_rejected(self):
        url = 'https://opengameart.org/sites/default/files/a.mp3'
        with patch('catalog.build_opener') as opener:
            fetch = opener.return_value.open
            fetch.side_effect = HTTPError(url, 302, '', {'Location': 'https://example.org/sample.mp3'}, None)
            with self.assertRaises(ValueError), catalog.upstream(url, float('inf'), audio=True):
                self.fail()
            self.assertEqual(fetch.call_count, 1)

    def test_actual_musicdl_parser(self):
        # Exercise the real library without fetching metadata or any audio.
        page = {'pageid': 1234, 'title': 'File:Demo.flac', 'imageinfo': [{
            'url': 'https://upload.wikimedia.org/wikipedia/commons/1/1a/Demo.flac',
            'descriptionurl': 'https://commons.wikimedia.org/wiki/File:Demo.flac',
            'size': 1234, 'mime': 'audio/flac', 'duration': 40,
            'extmetadata': {'Artist': {'value': '<b>Demo</b>'}, 'LicenseShortName': {'value': 'CC0'}}
        }]}
        def supplier(*args, **kwargs):
            response = catalog.Response()
            response.status_code = 200
            response._content = json.dumps({'query': {'pages': [page]}}).encode()
            return response
        with tempfile.TemporaryDirectory() as path, patch.object(catalog.Commons, 'get', supplier):
            client = catalog.Commons(work_dir=path, logger_handle=catalog.Quiet())
            client.ids = [1234]
            record, = client.lookup('demo')
            self.assertEqual(record['artist'], 'Demo')
            self.assertEqual(record['files'][0]['format'], 'flac')
            page['imageinfo'][0]['extmetadata']['LicenseShortName']['value'] = 'restricted'
            self.assertFalse(client.lookup('demo'))
            self.assertFalse(list(Path(path).rglob('*')))

    def test_freshness_and_rate(self):
        t = server.Tickets(lifetime=-1)
        key = t.issue({'url': 'hidden'})['url'].split('/')[-1]
        self.assertIsNone(t.resolve(key))
        b = server.Budget(1)
        self.assertTrue(b.take())
        self.assertFalse(b.take())


class HttpChecks(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.folder = tempfile.TemporaryDirectory()
        root = Path(cls.folder.name)
        (root / 'desk').mkdir()
        for path in ('index.html', 'desk/index.html'):
            (root / path).write_text('<head></head>')
        (root / 'secret.ini').write_text('excluded')
        cls.http = server.LocalServer(root, 0)
        cls.worker = threading.Thread(target=cls.http.serve_forever, daemon=True)
        cls.worker.start()

    @classmethod
    def tearDownClass(cls):
        cls.http.shutdown()
        cls.http.server_close()
        cls.worker.join()
        cls.folder.cleanup()

    def get(self, path, headers=None):
        c = http.client.HTTPConnection('127.0.0.1', self.http.server_port, timeout=3)
        try:
            c.request('GET', path, headers=headers or {})
            response = c.getresponse()
            self.assertIsNone(response.getheader('Access-Control-Allow-Origin'))
            return response.status, response.read()
        finally:
            c.close()

    def test_frontend_discovery(self):
        for path in ('/', '/index.html', '/desk/', '/desk/index.html'):
            status, data = self.get(path)
            self.assertEqual(status, 200)
            self.assertIn(server.MARKER, data)
            self.assertNotIn(server.PERSONAL, data)
        with patch('catalog.search') as public:
            self.assertEqual(self.get('/api/musicdl/search?source=personal&q=test')[0], 404)
            self.assertEqual(self.get('/api/musicdl/library')[0], 404)
            public.assert_not_called()

    def test_static_boundaries(self):
        for path in ('/secret.ini', '/../secret.ini', '/%2e%2e/index.html', '/.git/config', '/assets/'):
            self.assertEqual(self.get(path)[0], 404)
        for headers in ({'Origin': 'https://example.org'}, {'Host': 'example.org'}, {'Sec-Fetch-Site': 'cross-site'}):
            self.assertEqual(self.get('/', headers)[0], 403)

    def test_query_and_ticket(self):
        for query in ('q=', 'q=x&q=y', 'q=x&url=y', 'q=' + 'x' * 101):
            self.assertEqual(self.get('/api/musicdl/search?' + query)[0], 400)
        self.assertEqual(self.get('/api/musicdl/audio/' + 'a' * 32)[0], 410)
        self.assertEqual(self.get('/api/musicdl/audio/https://example.org/track.mp3')[0], 404)
        file = {'url': 'https://opengameart.org/sites/default/files/a.flac', 'size': 12, 'format': 'flac'}
        with patch('catalog.search', return_value=[{'files': [file]}]):
            status, body = self.get('/api/musicdl/search?q=demo')
        self.assertEqual(status, 200)
        self.assertNotIn(b'https:', body)
        path = json.loads(body)['tracks'][0]['files'][0]['url']
        self.assertRegex(path, r'^/api/musicdl/audio/[A-Za-z0-9_-]{32}$')

        @contextmanager
        def source(*args, **kwargs):
            f = io.BytesIO(data)
            f.headers = {'Content-Length': str(len(data))}
            yield f

        with patch('catalog.upstream', source):
            data = b'fLaC' + bytes(8)
            self.assertEqual(self.get(path), (200, data))
            data = b'<html></html>'
            self.assertEqual(self.get(path)[0], 502)
            data = b'ID3' + bytes(9)
            self.assertEqual(self.get(path)[0], 502)


class PersonalChecks(unittest.TestCase):
    """A separate loopback fixture exercises the real HTTP client and ticket path."""
    @classmethod
    def setUpClass(cls):
        cls.key = secrets.token_urlsafe(24)
        cls.calls = []
        cls.sample = b'fLaC' + bytes(48)

        class Source(BaseHTTPRequestHandler):
            def log_message(self, *args):
                pass

            def do_GET(self):
                request = urlsplit(self.path)
                query = parse_qs(request.query)
                valid = query.pop('apiKey', None) == [cls.key]
                cls.calls.append((request.path, query))
                if not valid:
                    return self.send_error(401)
                if request.path.endswith('/download'):
                    body = cls.sample
                elif query.get('query') == ['redirect']:
                    self.send_response(302)
                    self.send_header('Location', '/unexpected')
                    self.end_headers()
                    return
                else:
                    row = dict(id='private-path/name+demo&other', artist='LUMEN', title='星光',
                               duration=23, size=len(cls.sample), suffix='flac', bitDepth=16,
                               samplingRate=44100, path='hidden-folder/demo.flac')
                    result = dict(status='ok', searchResult3={'song': [row]})
                    if query.get('query') == ['denied']:
                        result = dict(status='failed', error=dict(code=44, message=cls.key))
                    body = json.dumps({'subsonic-response': result}).encode()
                self.send_response(200)
                self.send_header('Content-Length', str(len(body)))
                self.end_headers()
                self.wfile.write(body)

        cls.folder = tempfile.TemporaryDirectory()
        cls.addClassCleanup(cls.folder.cleanup)
        root = Path(cls.folder.name)
        (root / 'index.html').write_text('<head></head>')
        upstream = ThreadingHTTPServer(('127.0.0.1', 0), Source)
        cls.home = f'http://127.0.0.1:{upstream.server_port}/collection/'
        cls.library = server.Library(cls.home, cls.key, catalog.MAX_AUDIO)
        cls.http = server.LocalServer(root, 0, cls.library)
        for httpd in (upstream, cls.http):
            worker = threading.Thread(target=httpd.serve_forever, daemon=True)
            worker.start()
            cls.addClassCleanup(worker.join)
            cls.addClassCleanup(httpd.server_close)
            cls.addClassCleanup(httpd.shutdown)

    def setUp(self):
        self.calls.clear()

    def get(self, path):
        c = http.client.HTTPConnection('127.0.0.1', self.http.server_port, timeout=3)
        try:
            c.request('GET', path)
            response = c.getresponse()
            data = response.read()
            self.assertNotIn(self.key, str(response.getheaders()))
            self.assertNotIn(self.key.encode(), data)
            return response.status, data, response.getheader('Location')
        finally:
            c.close()

    def test_config(self):
        self.assertIsNone(server.Library.configured({}, catalog.MAX_AUDIO))
        for name in ('LUMEN_NAVIDROME_URL', 'LUMEN_NAVIDROME_API_KEY'):
            with self.assertRaises(ValueError):
                server.Library.configured({name: self.home}, catalog.MAX_AUDIO)
        for origin in ('http://localhost:4533', 'http://[::1]:4533', 'https://example.org/audio'):
            self.assertEqual(server.Library(origin, self.key, 99).home, origin + '/')
        for bad in ('http://example.org', 'file:///music', 'https://example.org/?token=abc',
                    'https://example.org/../path', self.home + '#x', self.home + '%2e', self.home + '\n'):
            with self.assertRaises(ValueError):
                server.Library(bad, self.key, 99)

    def test_media_filters(self):
        row = dict(id='f', suffix='flac', title='Test', size=9, duration=20)
        for change in (dict(duration=901), dict(duration='NaN'), dict(size=catalog.MAX_AUDIO + 1),
                       dict(size=-1), dict(suffix='zip'), dict(isDir=True), dict(isVideo=True),
                       dict(type='podcast'), dict(mediaType='album'), dict(id=''), dict(title=[])):
            self.assertIsNone(self.library._describe({**row, **change}))

    def test_explicit_source_only(self):
        with patch('catalog.search', return_value=[]) as public:
            self.assertEqual(self.get('/api/musicdl/search?q=public')[0], 200)
            public.assert_called_once_with('public')
            for extra in ('source=other', 'source=', 'source=personal&source=personal', 'source=personal&url=x'):
                self.assertEqual(self.get('/api/musicdl/search?q=test&' + extra)[0], 400)
            self.assertEqual(self.calls, [])

    def test_private_query_and_ticket(self):
        self.assertIn(server.PERSONAL, self.get('/')[1])
        self.assertEqual(self.get('/api/musicdl/library'), (303, b'', self.home))
        self.assertEqual(self.get('/api/musicdl/library?next=x')[0], 404)
        query = '星光 + & music'
        with patch('catalog.search') as public:
            status, body, _ = self.get('/api/musicdl/search?' + urlencode(dict(q=query, source='personal')))
            self.assertEqual(status, 200)
            public.assert_not_called()
        self.assertEqual(len(self.calls), 1)
        path, params = self.calls[0]
        self.assertEqual(path, '/collection/rest/search3')
        self.assertEqual(params['query'], [query])
        self.assertFalse({'u', 's', 't', 'p'} & params.keys())
        for private in (b'hidden-folder', b'private-path', b'song_id', self.home.encode()):
            self.assertNotIn(private, body)
        track, = json.loads(body)['tracks']
        self.assertEqual((track['title'], track['source'], track['page']), ('星光', 'Navidrome', '/api/musicdl/library'))
        file, = track['files']
        self.assertEqual((file['format'], file['bits'], file['rate']), ('flac', 16, 44100))
        self.assertRegex(file['url'], r'^/api/musicdl/audio/[a-zA-Z0-9_-]{32}$')
        self.assertEqual(self.get(file['url']), (200, self.sample, None))
        self.assertEqual(self.calls[1][0], '/collection/rest/download')
        self.assertEqual(self.calls[1][1]['id'], ['private-path/name+demo&other'])

    def test_no_redirect_or_public_fallback(self):
        with patch('catalog.search') as public:
            for term in ('redirect', 'denied'):
                self.assertEqual(self.get('/api/musicdl/search?source=personal&q=' + term)[0], 502)
            self.assertEqual(len(self.calls), 2)
            public.assert_not_called()


if __name__ == '__main__':
    unittest.main()
