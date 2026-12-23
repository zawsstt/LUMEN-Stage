"""Launcher for the unpacked LUMEN guest release. Python standard library only."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parent
if ROOT.name == 'launcher' and ROOT.parent.name == 'gateway':
    ROOT = ROOT.parents[1]  # Also runnable from the source checkout after build:pages.


def install(root):
    """Only pass installation-related settings, never media account credentials."""
    node = shutil.which('node')
    if not node:
        raise RuntimeError('Install Node.js 24+ and reopen this launcher.')
    env = {key: os.environ[key] for key in (
        'PATH', 'HOME', 'USERPROFILE', 'SystemRoot', 'WINDIR', 'ComSpec', 'PATHEXT',
        'APPDATA', 'LOCALAPPDATA', 'TEMP', 'TMP', 'TMPDIR', 'LANG', 'LC_ALL',
        'HTTPS_PROXY', 'https_proxy', 'HTTP_PROXY', 'http_proxy', 'NO_PROXY', 'no_proxy',
        'SSL_CERT_FILE', 'NODE_EXTRA_CA_CERTS') if key in os.environ}
    env['NPM_CONFIG_USERCONFIG'] = os.devnull
    version = subprocess.run([node, '--version'], cwd=root, env=env, timeout=10, check=True,
                             capture_output=True, text=True).stdout.strip()
    major = re.fullmatch(r'v(\d+)\.\d+\.\d+', version)
    if not major or int(major[1]) < 24:
        raise RuntimeError('Node.js 24+ is required. Please update Node.js.')
    folder = root / 'gateway' / 'guest'
    modules = folder / 'node_modules'
    manifest, lock = (folder / 'package.json').read_bytes(), (folder / 'package-lock.json').read_bytes()
    expected = json.loads(manifest)['dependencies']
    receipt = modules / '.lumen-installed'
    signature = hashlib.sha256(manifest + lock + major[1].encode()).hexdigest()

    def complete():
        return all((modules / name / 'package.json').is_file() for name in expected)

    if receipt.is_file() and receipt.read_text(encoding='ascii') == signature and complete():
        return
    npm = shutil.which('npm.cmd' if os.name == 'nt' else 'npm')
    if not npm:
        raise RuntimeError('Install npm with Node.js 24+ and reopen this launcher.')
    print('Installing locked guest dependencies. Internet access is required for the first run.', flush=True)
    subprocess.run([npm, 'ci', '--prefix', 'gateway/guest', '--ignore-scripts', '--no-fund', '--no-audit'],
                   cwd=root, env=env, check=True)
    if not complete():
        raise RuntimeError('The guest dependencies were not installed completely. Please try again.')
    receipt.write_text(signature, encoding='ascii')


def main():
    parser = argparse.ArgumentParser(description='Start LUMEN locally with guest search.')
    parser.add_argument('--port', type=int, default=8787, help='Local port (0 chooses an available one)')
    parser.add_argument('--no-open', action='store_true', help='Print the URL without launching a browser')
    args = parser.parse_args()
    if sys.version_info < (3, 10):
        parser.error('Install Python 3.10 or newer.')
    if not 0 <= args.port <= 65535:
        parser.error('Use a port between 0 and 65535.')
    pages = ROOT / 'dist-pages'
    if not (pages / 'index.html').is_file() or not (pages / 'assets').is_dir():
        parser.error('Extract the entire guest ZIP, keeping all folders together.')
    try:
        install(ROOT)
        sys.path.insert(0, str(ROOT / 'gateway'))
        import server
        server.main(['--guest-only', '--root', str(pages), '--port', str(args.port)],
                    open_browser=not args.no_open)
    except RuntimeError as exc:
        parser.error(str(exc))
    except subprocess.SubprocessError:
        parser.error('Check Node.js, npm and internet access, then try again.')
    except OSError:
        parser.error('Use a writable folder and a free local port. Try --port 0.')
    except KeyboardInterrupt:
        pass


if __name__ == '__main__':
    main()
