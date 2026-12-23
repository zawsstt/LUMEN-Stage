"""Package only reviewed guest files and the static app's reachable Vite assets."""
import json
import os
import re
from pathlib import Path
from tempfile import NamedTemporaryFile
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
ASSET = re.compile(r'[a-zA-Z0-9][a-zA-Z0-9_.-]*-[a-zA-Z0-9_-]{8}\.(?:js|css|woff2|webp)\b')
STATIC = ('index.html', 'LICENSE.txt', 'NOTICES.md', 'Barlow-OFL.md', 'lotus.svg', 'lumen.svg',
          'rig.glb', 'standby.avif', *(f'cover-{n}.avif' for n in range(8)))
GUEST = ('server.py', 'guest_music.py', 'personal.py', 'guest/package.json',
         'guest/package-lock.json', 'guest/worker.mjs', 'guest/providers.mjs')
LAUNCHERS = ('README.md', 'start.py', 'macOS.command', 'Windows.cmd')


def read(root, name):
    path = root / name
    if path.resolve() != path or not path.is_file():
        raise ValueError(f'Missing or linked build input: {name}')
    return path.read_bytes()


def static_files(root, prefix):
    for name in STATIC:
        path = prefix + name
        yield path, read(root, path)
    # Do not copy an entire working directory. Discover hashed Vite modules,
    # workers, plates, fonts and CSS only when referenced by the app's entry points.
    pending = [read(root, prefix + 'index.html')]
    seen = set()
    while pending:
        for name in ASSET.findall(pending.pop().decode('utf-8')):
            if name in seen:
                continue
            seen.add(name)
            path = prefix + 'assets/' + name
            body = read(root, path)
            yield path, body
            if name.endswith(('.js', '.css')):
                pending.append(body)
    if not any(name.endswith('.js') for name in seen):
        raise ValueError(f'No compiled JS in {prefix}')


def files(root):
    for name in ('LICENSE', 'THIRD_PARTY_NOTICES.md'):
        yield name, read(root, name)
    for name in LAUNCHERS:
        data = read(root, 'gateway/launcher/' + name)
        if name == 'Windows.cmd':
            data = data.replace(b'\r\n', b'\n').replace(b'\n', b'\r\n')
        yield name, data
    for name in GUEST:
        yield 'gateway/' + name, read(root, 'gateway/' + name)
    for name in ('sw.js', 'film/index.html', 'film/launch.jpg', 'film/dragon-led.jpg',
                 'film/LUMEN-Mobile.mp4', 'film/LUMEN-LED-Master.mp4'):
        yield 'dist-pages/' + name, read(root, 'dist-pages/' + name)
    yield from static_files(root, 'dist-pages/')
    yield from static_files(root, 'dist-pages/desk/')


def build(root=ROOT):
    root = root.resolve()
    version = json.loads(read(root, 'package.json'))['version']
    if not re.fullmatch(r'\d+\.\d+\.\d+', version):
        raise ValueError('Expected a numeric release version')
    name = 'LUMEN-Stage-v' + version + '-guest'
    directory = root / 'packages'
    if directory.is_symlink():
        raise ValueError('Unexpected linked output directory')
    directory.mkdir(exist_ok=True)
    output = directory / (name + '.zip')
    with NamedTemporaryFile(dir=directory, delete=False) as file:
        tmp = Path(file.name)
    try:
        with ZipFile(tmp, 'w', ZIP_DEFLATED) as package:
            for relative, data in files(root):
                info = ZipInfo(name + '/' + relative)
                info.create_system = 3
                info.external_attr = (0o100755 if relative == 'macOS.command' else 0o100644) << 16
                package.writestr(info, data, compress_type=ZIP_DEFLATED)
        with ZipFile(tmp) as package:
            if package.testzip() is not None:
                raise ValueError('Corrupt guest ZIP')
        os.replace(tmp, output)
    finally:
        tmp.unlink(missing_ok=True)
    return output


if __name__ == '__main__':
    print(build().relative_to(ROOT))
