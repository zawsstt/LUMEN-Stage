"""Generate the two public search templates used by static builds. No audio requests."""
import json
import os
import tempfile
from importlib.metadata import version
from urllib.parse import parse_qs, urlsplit


def routes():
    with tempfile.TemporaryDirectory() as scratch:
        os.environ['XDG_STATE_HOME'] = scratch
        from musicdl.modules.sources import AudiusMusicClient, WikimediaCommonsMusicClient

        def template(client, size, endpoint, params):
            source = client(work_dir=scratch, search_size_per_page=size, search_size_per_source=size)
            url, = source._constructsearchurls('LUMEN_QUERY')
            parsed = urlsplit(url)
            if (parsed._replace(query='').geturl() != endpoint or set(parse_qs(parsed.query)) != params
                    or url.count('LUMEN_QUERY') != 1):
                raise ValueError('Unexpected search route, review the upstream version')
            return url

        return {
            'version': version('musicdl'),
            'audius': template(AudiusMusicClient, 50, 'https://api.audius.co/v1/tracks/search',
                               {'query', 'offset', 'limit', 'app_name'}),
            'commons': template(WikimediaCommonsMusicClient, 16, 'https://commons.wikimedia.org/w/api.php',
                                {'action', 'generator', 'gsrsearch', 'gsrnamespace', 'gsrlimit', 'gsroffset',
                                 'prop', 'iiprop', 'iiurlwidth', 'format', 'formatversion', 'origin'}),
        }


if __name__ == '__main__':
    print(json.dumps(routes(), indent=2))
