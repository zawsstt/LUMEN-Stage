"""Offline gateway regression tests. Use the isolated musicdl environment."""
import http.client
import io
import json
import os
import tempfile
import threading
import unittest
from contextlib import contextmanager
from pathlib import Path
from unittest.mock import patch
from urllib.error import HTTPError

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


if __name__ == '__main__':
    unittest.main()
