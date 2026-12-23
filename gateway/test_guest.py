"""Offline guest protocol, isolation and distribution checks. No SDKs needed."""
import http.client
import io
import json
import os
from pathlib import Path
import runpy
import shutil
import subprocess
import tempfile
import threading
import unittest
from unittest.mock import Mock, patch
from urllib.parse import urlencode
from zipfile import ZipFile

import guest_music as music
import server
from launcher import start

ROOT = Path(__file__).resolve().parents[1]
ADDRESS = 'https://m1.music.126.net/demo.flac?test=private-marker'
MEDIA = dict(provider='netease', url=ADDRESS, format='flac', size=32000)
ROW = dict(id='netease:123', title='合成测试', artist='LUMEN', duration=60,
           files=[MEDIA], page='https://example.org/', extra='private-marker')
VALID = dict(reason='ok', count=1, tracks=[ROW])
FILMS = ('film/LUMEN-Mobile.mp4', 'film/LUMEN-LED-Master.mp4')
POSTERS = ('film/launch.jpg', 'film/dragon-led.jpg')


def offline_guest():
    with patch('shutil.which', return_value='node'), patch.object(Path, 'is_file', return_value=True):
        return music.Guest()


def worker(result):
    return subprocess.CompletedProcess([], 0, json.dumps(result).encode())


class Protocol(unittest.TestCase):
    def test_addresses_are_provider_specific_and_complete(self):
        for provider, host in [('netease', 'm7.music.126.net'), ('qq', 'test.stream.qqmusic.qq.com'),
                               ('kugou', 'media.kugou.com')]:
            file = dict(MEDIA, provider=provider, url=f'https://{host}/a.flac?trial=false')
            self.assertTrue(music.valid_media(file))
            self.assertFalse(music.valid_media(dict(file, provider='qq' if provider != 'qq' else 'kugou')))
        for bad in [None, {}, dict(MEDIA, size=0), dict(MEDIA, size=music.LIMIT + 1),
                    dict(MEDIA, format='mp3'), dict(MEDIA, provider='other')]:
            self.assertFalse(music.valid_media(bad))
        for target in ('http://m1.music.126.net/a.flac', 'https://example.org/a.flac', ADDRESS + '#fragment',
                       ADDRESS + '&isPreview=1', ADDRESS.replace('demo', 'free-part'),
                       ADDRESS.replace('demo', '%70review'), ADDRESS.replace('demo', 'folder%2Fa'),
                       ADDRESS.replace('126.net', '126.net.example.org')):
            self.assertFalse(music.valid_media(dict(MEDIA, url=target)))

    def test_identity_and_bounds(self):
        song = music.describe('netease', ROW)
        self.assertEqual(song['page'], 'https://music.163.com/song?id=123')
        self.assertNotIn('extra', song)
        for bad in [dict(id='qq:abc123'), dict(id='netease:0'), dict(title=''), dict(artist='\n'),
                    dict(duration=44), dict(duration=901), dict(files=[]), dict(files=[dict(MEDIA, provider='qq')])]:
            with self.assertRaises(ValueError):
                music.describe('netease', {**ROW, **bad})

    def test_guest_subprocess_gets_only_its_own_input(self):
        guest = offline_guest()
        query = '仅限此请求'
        scratch = []

        def invoke(command, **opts):
            self.assertEqual(command, ['node', str(music.BRIDGE / 'worker.mjs')])
            self.assertEqual(json.loads(opts['input']), {'provider': 'netease', 'query': query})
            self.assertEqual(opts['stderr'], subprocess.DEVNULL)
            env = opts['env']
            self.assertTrue(set(hidden).isdisjoint(env))
            location = Path(opts['cwd'])
            self.assertTrue(location.is_dir())
            for key in ('TEMP', 'TMP', 'TMPDIR', 'HOME', 'USERPROFILE'):
                self.assertEqual(env[key], str(location))
            scratch.append(location)
            return worker(VALID)

        hidden = {name: 'test' for name in ('NODE_OPTIONS', 'COOKIE', 'LUMEN_NAVIDROME_API_KEY', 'GITHUB_TOKEN')}
        with patch.dict(os.environ, hidden), patch('subprocess.run', side_effect=invoke):
            self.assertEqual(guest.search('netease', query)['reason'], 'ok')
        self.assertFalse(scratch[0].exists())

    def test_worker_bad_output_and_restricted_results(self):
        guest = offline_guest()
        responses = [worker(dict(VALID, tracks=[])), worker(dict(VALID, reason='unexpected')),
                     worker(dict(VALID, count='not a number')), worker(dict(VALID, tracks=[{}])),
                     subprocess.CompletedProcess([], 0, b'not JSON'),
                     subprocess.CompletedProcess([], 0, bytes(256 * 1024 + 1)),
                     subprocess.TimeoutExpired('node', 32)]
        for result in responses:
            with patch('subprocess.run', side_effect=[result]):
                self.assertEqual(guest.search('netease', 'example'), dict(reason='unavailable', count=0, tracks=[]))
        with patch('subprocess.run', return_value=worker(dict(VALID, reason='restricted'))):
            self.assertEqual(guest.search('netease', 'example')['tracks'], [])

    def test_cache_is_scoped_and_verification_pauses_one_provider(self):
        guest = offline_guest()
        challenge = dict(reason='verification', count=0, tracks=[])
        with patch.object(guest, '_invoke', side_effect=[VALID, challenge, VALID]) as run:
            with patch('time.monotonic', return_value=10):
                guest.search('netease', 'Song')
                guest.search('netease', 'song')
                self.assertEqual(run.call_count, 1)
                self.assertEqual(guest.search('qq', 'song'), challenge)
                self.assertEqual(guest.search('qq', 'other'), challenge)
                self.assertEqual(run.call_count, 2)
            with patch('time.monotonic', return_value=700):
                guest.search('netease', 'Song')
                self.assertEqual(run.call_count, 3)

    @unittest.skipUnless(shutil.which('node'), 'Guest adapter requires Node.js')
    def test_netease_download_failures_and_cooldown(self):
        # Run the real adapter with a local SDK stub, then pass each result
        # through the same Python validation and caching as a worker reply.
        script = """
            import { search } from './gateway/guest/providers.mjs'
            const songs = [1, 2, 3].map(id => ({id, name:'Test', ar:[{name:'LUMEN'}], dt:60000, fee:0}))
            const file = id => ({id, code:200, time:60000, fee:0, type:'flac', size:32000,
              url:'https://m1.music.126.net/' + id + '.flac'})
            const cases = {}
            for (const mode of ['denied', 'offline', 'server', 'partial', 'verify', 'rate', 'mixed']) {
              const calls = []
              const result = await search('netease', 'Test', {
                search: async () => ({body:{code:200, result:{songs}}}),
                song_url: async () => ({body:{data:songs.map(s => file(s.id))}}),
                song_download_url_v1: async ({id}) => {
                  calls.push(id)
                  if (mode === 'offline' || (mode === 'partial' && id === 1) ||
                      (mode === 'mixed' && id === 1)) throw new Error('offline')
                  if (mode === 'verify' && id === 1) throw {status:400, body:{code:20028}}
                  if (mode === 'rate' && id === 1) throw {response:{status:429}}
                  if (mode === 'mixed' && id === 2) throw {status:403}
                  if (mode === 'server') return {body:{code:502}}
                  if (mode === 'denied') return {body:{data:{...file(id), downloadable:false}}}
                  return {body:{data:file(id)}}
                }
              })
              cases[mode] = {calls, result}
            }
            console.log(JSON.stringify(cases))
        """
        proc = subprocess.run(['node', '--input-type=module', '-e', script], cwd=ROOT,
                              stdout=subprocess.PIPE, check=True, timeout=8)
        cases = json.loads(proc.stdout)
        for mode, reason, ids in [('denied', 'restricted', []), ('offline', 'unavailable', []),
                                  ('server', 'unavailable', []), ('partial', 'unavailable', [2, 3]),
                                  ('verify', 'verification', [2]), ('rate', 'verification', [2]),
                                  ('mixed', 'verification', [])]:
            case = cases[mode]
            guest = offline_guest()
            with self.subTest(mode=mode), patch('subprocess.run', return_value=worker(case['result'])) as run:
                result = guest.search('netease', 'Test')
                self.assertEqual(result['reason'], reason)
                self.assertEqual(result['count'], 3)
                self.assertEqual([track['id'] for track in result['tracks']], [f'netease:{i}' for i in ids])
                if reason == 'verification':
                    self.assertEqual(case['calls'], [1, 2])
                    self.assertEqual(guest.search('netease', 'other'), dict(reason=reason, count=0, tracks=[]))
                else:
                    guest.search('netease', 'Test')
                self.assertEqual(run.call_count, 2 if reason == 'unavailable' else 1)

    def test_partial_or_transformed_media_rejected(self):
        for status, header in [(206, {}), (200, {'Content-Length': '500'}),
                               (200, {'Content-Encoding': 'gzip'}), (200, {'Content-Range': 'bytes 0-9/300'})]:
            with patch('guest_music.build_opener') as build:
                response = build.return_value.open.return_value.__enter__.return_value
                response.status, response.headers = status, header
                with self.assertRaises(ValueError), music.download(MEDIA):
                    self.fail('Incomplete audio accepted')
                self.assertIs(build.call_args.args[0], music.NoRedirect)


class GuestHttp(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        temp = tempfile.TemporaryDirectory()
        cls.addClassCleanup(temp.cleanup)
        root = Path(temp.name)
        (root / 'desk').mkdir()
        (root / 'assets').mkdir()
        (root / 'film').mkdir()
        for name in FILMS:
            (root / name).write_bytes(name.encode() + bytes(range(256)) * 300)
        for name in POSTERS:
            (root / name).write_bytes(b'poster')
        (root / 'film' / 'private.mp4').write_bytes(b'unpublished')
        (root / 'assets' / 'cranes-Ab8_rk-6.webp').write_bytes(b'RIFF\xffWEBP')
        for html in ('index.html', 'desk/index.html'):
            (root / html).write_text('<html><head></head></html>')
        (root / 'private.txt').write_text('unpublished')
        cls.http = server.LocalServer(root, 0, guest=offline_guest(), public=False)
        thread = threading.Thread(target=cls.http.serve_forever, daemon=True)
        thread.start()
        cls.addClassCleanup(thread.join)
        cls.addClassCleanup(cls.http.server_close)
        cls.addClassCleanup(cls.http.shutdown)

    def response(self, path, **headers):
        conn = http.client.HTTPConnection('127.0.0.1', self.http.server_port, timeout=4)
        try:
            conn.request('GET', path, headers=headers)
            r = conn.getresponse()
            self.assertEqual(r.getheader('Cache-Control'), 'no-store')
            self.assertIsNone(r.getheader('Set-Cookie'))
            return r.status, r.read(), r.headers
        finally:
            conn.close()

    def get(self, path, **headers):
        return self.response(path, **headers)[:2]

    def test_film_probe_seek_suffix_and_full_playback(self):
        for name in FILMS:
            data = (self.http.root / name).read_bytes()
            size = len(data)
            for spec, start, stop in ((None, 0, size), ('0-1', 0, 2), ('1-65537', 1, 65538),
                                      ('65536-', 65536, size), ('-16', size - 16, size),
                                      ('-999999', 0, size), (f'{size-1}-{size+9}', size - 1, size)):
                with self.subTest(name=name, spec=spec):
                    request = {'Range': 'bytes=' + spec} if spec else {}
                    status, body, headers = self.response('/' + name, **request)
                    self.assertEqual(status, 206 if spec else 200)
                    self.assertEqual(headers['Content-Type'], 'video/mp4')
                    self.assertEqual(headers['Accept-Ranges'], 'bytes')
                    self.assertEqual(headers['Content-Range'], f'bytes {start}-{stop-1}/{size}' if spec else None)
                    self.assertEqual(int(headers['Content-Length']), stop - start)
                    self.assertEqual(body, data[start:stop])

    def test_film_range_rejections_and_scope(self):
        name = FILMS[1]
        size = (self.http.root / name).stat().st_size
        for spec in (f'{size}-', '4-2', '-0', '-', '0-1,5-9', 'x-1', '9' * 5000 + '-'):
            with self.subTest(spec=spec[:20]):
                status, body, headers = self.response('/' + name, Range='bytes=' + spec)
                self.assertEqual((status, body), (416, b''))
                self.assertEqual(headers['Content-Range'], f'bytes */{size}')
                self.assertEqual(headers['Content-Length'], '0')
                self.assertEqual(headers['Accept-Ranges'], 'bytes')
        self.assertEqual(self.get('/' + name, Range='bytes=0-1', Origin='https://example.org')[0], 403)
        self.assertEqual(self.get('/film/private.mp4', Range='bytes=0-1')[0], 404)
        for poster in POSTERS:
            status, body, headers = self.response('/' + poster, Range='bytes=0-1')
            self.assertEqual((status, body, headers['Content-Type']), (200, b'poster', 'image/jpeg'))
            self.assertIsNone(headers['Accept-Ranges'])
            self.assertIsNone(headers['Content-Range'])

    def test_film_disconnect_closes_without_an_error_response(self):
        handler = object.__new__(server.Handler)
        handler.server = self.http
        handler.path = '/' + FILMS[0]
        handler.request_version = 'HTTP/1.1'
        handler.requestline = 'GET ' + handler.path + ' HTTP/1.1'
        handler.headers = http.client.HTTPMessage()
        handler.headers['Host'] = f'127.0.0.1:{self.http.server_port}'
        handler.headers['Range'] = 'bytes=0-1'
        handler.close_connection = False
        handler.wfile = Mock()
        handler.wfile.write.side_effect = [None, BrokenPipeError()]
        with patch.object(handler, 'answer') as error:
            handler.do_GET()
            error.assert_not_called()
        self.assertTrue(handler.close_connection)
        self.assertEqual(handler.wfile.write.call_count, 2)
        self.assertIn(b' 206 ', handler.wfile.write.call_args_list[0].args[0])

    def test_plate_is_available_only_as_a_hashed_webp_asset(self):
        conn = http.client.HTTPConnection('127.0.0.1', self.http.server_port, timeout=4)
        try:
            conn.request('GET', '/assets/cranes-Ab8_rk-6.webp')
            response = conn.getresponse()
            self.assertEqual((response.status, response.getheader('Content-Type')), (200, 'image/webp'))
            self.assertEqual(response.read(), b'RIFF\xffWEBP')
        finally:
            conn.close()
        self.assertEqual(self.get('/assets/cranes.webp')[0], 404)

    def test_guest_only_excludes_other_services_and_credentials(self):
        self.assertEqual(self.http.server_address[0], '127.0.0.1')
        for path in ('/', '/desk/'):
            status, body = self.get(path)
            self.assertEqual(status, 200)
            self.assertIn(server.GUEST, body)
            self.assertNotIn(server.PERSONAL, body)
            self.assertNotIn(server.MARKER, body)
        for path in ('/api/musicdl/library', '/api/musicdl/search?q=music', '/api/musicdl/search?source=personal&q=music',
                     '/gateway/guest/worker.mjs', '/private.txt'):
            self.assertEqual(self.get(path)[0], 404)
        with patch.object(self.http.guest, 'search') as search:
            for headers in ({'Origin': 'https://example.org'}, {'Host': 'example.org'}, {'Sec-Fetch-Site': 'cross-site'}):
                self.assertEqual(self.get('/api/musicdl/guest?q=song&provider=qq', **headers)[0], 403)
            for query in ('q=a', 'provider=qq', 'provider=qq&q=', 'provider=test&q=abc', 'provider=qq&q=a&q=b',
                          'provider=qq&q=abc&url=x', 'provider=qq&q=' + 'x'*101, 'provider=qq&q=%0Ax%0Ay'):
                self.assertEqual(self.get('/api/musicdl/guest?' + query)[0], 400)
            search.assert_not_called()

    def test_cached_search_has_fresh_opaque_tickets_and_no_media_prefetch(self):
        path = '/api/musicdl/guest?' + urlencode({'provider': 'netease', 'q': '合成测试'})
        tokens = []
        with patch('subprocess.run', return_value=worker(VALID)) as process, patch('guest_music.download') as download:
            for _ in range(2):
                status, body = self.get(path, Cookie='private-marker')
                self.assertEqual(status, 200)
                self.assertNotIn(b'private-marker', body)
                self.assertNotIn(b'126.net', body)
                file, = json.loads(body)['tracks'][0]['files']
                self.assertEqual(set(file), {'format', 'size', 'url'})
                self.assertRegex(file['url'], r'^/api/musicdl/audio/[a-zA-Z0-9_-]{32}$')
                tokens.append(file['url'])
            process.assert_called_once()
            download.assert_not_called()
            self.assertNotEqual(*tokens)
            self.assertEqual(self.get(tokens[0] + '?x=y')[0], 404)
            sample = io.BytesIO(b'fLaC' + bytes(MEDIA['size'] - 4))
            sample.headers = {'Content-Length': str(MEDIA['size'])}
            download.return_value = sample
            status, body, headers = self.response(tokens[0], Range='bytes=0-1')
            self.assertEqual((status, len(body)), (200, MEDIA['size']))
            self.assertIsNone(headers['Accept-Ranges'])
            self.assertIsNone(headers['Content-Range'])
            for prefix, expected in ((b'fLaC', 200), (b'ID3!', 502)):
                sample = io.BytesIO(prefix + bytes(MEDIA['size']-len(prefix)))
                sample.headers = {'Content-Length': str(MEDIA['size'])}
                download.return_value = sample
                self.assertEqual(self.get(tokens[0])[0], expected)
                download.assert_called_with(MEDIA)
            self.assertEqual(self.get('/api/musicdl/audio/' + 'z'*32)[0], 410)


class Distribution(unittest.TestCase):
    def test_first_run_installs_once_and_uses_only_locked_dependencies(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            folder = root / 'gateway' / 'guest'
            folder.mkdir(parents=True)
            (folder / 'package.json').write_text('{"dependencies":{"demo":"1.0.0"}}')
            (folder / 'package-lock.json').write_text('{}')
            stub = folder / 'node_modules' / 'demo' / 'package.json'
            stub.parent.mkdir(parents=True)
            stub.touch()
            with patch('shutil.which', side_effect=lambda s: s), patch('subprocess.run', return_value=Mock(stdout='v24.0.0')) as run:
                for _ in range(2):
                    start.install(root)
                (folder / 'package-lock.json').write_text('{"lockfileVersion":3}')
                start.install(root)
            installs = [call for call in run.call_args_list if 'ci' in call.args[0]]
            self.assertEqual(len(installs), 2)
            self.assertEqual(installs[0].args[0][1:], ['ci', '--prefix', 'gateway/guest', '--ignore-scripts', '--no-fund', '--no-audit'])

    def test_zip_uses_explicit_file_lists_and_only_reachable_assets(self):
        pack = runpy.run_path(str(ROOT / 'dev' / 'guest-zip.py'))
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)

            def put(name, body='hello'):
                path = root / name
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text(body)

            put('package.json', '{"version":"1.2.3"}')
            for name in ('LICENSE', 'THIRD_PARTY_NOTICES.md'):
                put(name)
            for name in pack['LAUNCHERS']:
                put('gateway/launcher/' + name)
            for name in pack['GUEST']:
                put('gateway/' + name)
            for name in ('sw.js', 'film/index.html', *POSTERS, *FILMS):
                put('dist-pages/' + name)
            for base in ('dist-pages/', 'dist-pages/desk/'):
                for name in pack['STATIC']:
                    put(base + name)
                put(base + 'index.html', '<script src="./assets/main-12345678.js"></script>')
                put(base + 'assets/main-12345678.js', 'import("./worker-1234abcd.js")')
                put(base + 'assets/worker-1234abcd.js', 'const plate="./cranes-Ab8_rk-6.webp"')
                (root / base / 'assets/cranes-Ab8_rk-6.webp').write_bytes(b'RIFF\xffWEBP')
            hidden = ('gateway/guest/node_modules/demo/index.js', 'gateway/.env', 'gateway/guest/cache.json',
                      'dist-pages/film/private.mp4', 'dist-pages/film/unpublished.jpg',
                      'dist-pages/assets/unused-abcdefgh.webp', 'dist-pages/assets/private-12345678.js', 'dist-pages/private.txt', 'dist-pages/.env')
            for name in hidden:
                put(name, 'unpublished')
            out = pack['build'](root)
            self.assertEqual(out.name, 'LUMEN-Stage-v1.2.3-guest.zip')
            with ZipFile(out) as z:
                self.assertTrue(all(n.startswith(out.stem+'/') for n in z.namelist()))
                names = {n.split('/', 1)[1] for n in z.namelist()}
                self.assertTrue(names.isdisjoint(hidden))
                self.assertEqual({n for n in names if n.startswith('dist-pages/film/')},
                                 {'dist-pages/' + n for n in ('film/index.html', *POSTERS, *FILMS)})
                self.assertIn('dist-pages/desk/assets/worker-1234abcd.js', names)
                self.assertIn('dist-pages/desk/assets/cranes-Ab8_rk-6.webp', names)
                self.assertIn('dist-pages/assets/cranes-Ab8_rk-6.webp', names)
                self.assertTrue(z.getinfo(out.stem+'/macOS.command').external_attr >> 16 & 0o111)


if __name__ == '__main__':
    unittest.main()
