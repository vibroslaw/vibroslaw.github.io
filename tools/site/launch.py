#!/usr/bin/env python3
"""Validate the exact static delivery, pack a fresh ZIP or read public HTTPS pages.
No branch operations, uploads, API credentials or deployment requests.
"""
from __future__ import annotations
import argparse
import hashlib
import json
from pathlib import Path
import runpy
import sys
import zipfile
from urllib.error import HTTPError
from urllib.request import build_opener, HTTPRedirectHandler, Request

ROOT = Path(__file__).resolve().parents[2]
SOURCE = runpy.run_path(str(ROOT / "tools/build-site.py"))
DOMAIN = SOURCE['DOMAIN']
ENTRY = [
    '/', '/pl/', '/music/pl/', '/music/', '/swiaty/', '/worlds/', '/szukaj/', '/search/',
    '/niepodlegla/pl/', '/utwory/polsko-trwaj/', '/tracks/polsko-trwaj/',
    '/albumy/rap-ort/', '/rap-ort/pl/', '/sluchowiska/', '/education/', '/edukacja/',
    '/for-institutions/pl/', '/contact/pl/', '/contact/', '/sitemap.xml', '/robots.txt',
    '/vh/music.json', '/vh/portal-s.webp', '/vh/projector.js', '/albumy/niepodlegla/',
    '/archiwum/', '/archive/', '/pracownia/', '/classroom/',
    '/pracownia/witold-pilecki/', '/classroom/ignacy-jan-paderewski/',
    '/vh-release-12-missing/'
]


def sha(data):
    return hashlib.sha256(data).hexdigest()


def inventory(root):
    return {path.relative_to(root).as_posix():sha(path.read_bytes())
            for path in sorted(root.rglob('*')) if path.is_file()}


def check_zip(archive, manifest):
    with zipfile.ZipFile(archive) as z:
        if len(z.namelist()) != len(manifest) or set(z.namelist()) != set(manifest):
            raise ValueError("Unexpected names in archive")
        for info in z.infolist():
            if info.external_attr >> 28 != 8 or sha(z.read(info)) != manifest[info.filename]:
                raise ValueError("Unexpected type or bytes in " + info.filename)


def pack(out, root, manifest):
    dest = out.resolve()
    if out.exists() or out.is_symlink() or ROOT in dest.parents or root in dest.parents:
        raise ValueError("Choose a new sibling archive outside the repository and site")
    with zipfile.ZipFile(dest, 'x') as z:
        for name in sorted(manifest):
            item = zipfile.ZipInfo(name, (2026,12,19,0,0,0))
            item.external_attr = 0o100644 << 16
            z.writestr(item, (root/name).read_bytes(), compress_type=zipfile.ZIP_DEFLATED, compresslevel=5)
    check_zip(dest, manifest)
    with dest.open('rb') as handle:
        digest = hashlib.sha256()
        for chunk in iter(lambda: handle.read(1024*1024), b''):
            digest.update(chunk)
    print('SHA256', digest.hexdigest(), dest.name)


class SameUrl(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def probe(manifest, origin=DOMAIN, opener=None):
    """Only a fixed set of public site URLs. Never follow an off-site redirect."""
    client = opener or build_opener(SameUrl())
    failed = []
    for path in ENTRY:
        missing = path == ENTRY[-1]
        filename = '404.html' if missing else path.lstrip('/') + ('index.html' if path.endswith('/') else '')
        try:
            try:
                response = client.open(Request(origin+path, headers={'Accept-Encoding':'identity',
                                       'Cache-Control':'no-cache'}), timeout=15)
            except HTTPError as error:
                response = error
            with response:
                code = response.getcode()
                match = (code == (404 if missing else 200) and response.geturl() == origin+path
                         and sha(response.read(4*1024*1024)) == manifest[filename])
            print('OK' if match else 'CHECK', code, path, flush=True)
            if not match:
                failed.append(path)
        except OSError as error:
            print('CHECK', path, type(error).__name__, flush=True)
            failed.append(path)
    if failed:
        raise ValueError(f'{len(failed)} URLs differ from the candidate or could not be verified')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('site', type=Path)
    options = parser.add_mutually_exclusive_group()
    options.add_argument('--pack', type=Path)
    options.add_argument('--check-zip', type=Path)
    options.add_argument('--live', action='store_true', help='Compare the live domain with this release after promotion')
    args = parser.parse_args()
    SOURCE['build'](argparse.Namespace(verify=args.site))
    root = args.site.resolve()
    manifest = inventory(root)
    if args.pack:
        pack(args.pack,root,manifest)
    if args.check_zip:
        check_zip(args.check_zip,manifest)
    if args.live:
        probe(manifest)
    print('Verified',len(manifest),'files. No changes made to the host.')


if __name__ == '__main__':
    try:
        main()
    except (OSError, ValueError, zipfile.BadZipFile, SOURCE['Blocked']) as error:
        sys.exit('STOP: '+str(error))
