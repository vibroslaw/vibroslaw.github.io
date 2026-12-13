#!/usr/bin/env python3
"""Prepare a reviewed static-site directory. Standard library only, no deployment."""
from __future__ import annotations

import argparse
import hashlib
import os
import re
import sys
import tempfile
from pathlib import Path

POLICY = "tools/release-files.tsv"
CONTROL = {POLICY, "tools/prepare-release.py", "tools/test-release.py", "tools/RELEASE.md"}
EXTENSIONS = {".html", ".css", ".js", ".json", ".svg", ".webp", ".png", ".jpg",
              ".ico", ".txt", ".ttf", ".xml", ".md", ".zip"}
ARCHIVES = {f"public/assets/events/rap-ort/{key}/downloads/memory-pack.zip"
            for key in ("oswiecim20260525", "syd2026")}
EXCLUDED = re.compile(r"(^|[/_.-])(private|restricted|unlisted|festival|runway|embargo|"
                      r"draft|dossier|masters?|contracts?|backups?|secrets?)(?=$|[/_.-])", re.I)
NEEDED = {"CNAME", "index.html", "pl/index.html", "robots.txt", "sitemap.xml", "favicon.ico",
          "assets/js/navigation.js", "assets/js/document-studio.js",
          "public/assets/vendor/licenses/pdf-lib-LICENSE.md",
          "public/assets/vendor/licenses/pdf-lib-fontkit-LICENSE.md"}
NEEDED.update("public/assets/fonts/print/" + family + "/OFL.txt" for family in
              ("cinzel", "courier-prime", "eb-garamond", "ibm-plex-mono", "ibm-plex-sans", "source-serif-4"))


class Blocked(ValueError):
    """An unreviewed change must not be packaged."""


def digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def public_name(name: str) -> bool:
    path = Path(name)
    if name.startswith(("tools/", "docs/")) or any(x.startswith(".") for x in path.parts):
        return False
    if EXCLUDED.search(name) or (path.suffix.lower() not in EXTENSIONS and name != "CNAME"):
        return False
    if path.suffix.lower() == ".md" and "/vendor/licenses/" not in name:
        return False
    if path.suffix.lower() == ".zip" and name not in ARCHIVES:
        return False
    return True


def read_policy(root: Path) -> dict[str, tuple[str, str]]:
    records = {}
    distinct = set()
    for n, line in enumerate((root / POLICY).read_text(encoding="utf-8").splitlines(), 1):
        if line.startswith("#"):
            continue
        parts = line.split("\t")
        if len(parts) != 3:
            raise Blocked(f"Bad policy row {n}")
        role, sha, name = parts
        if (role not in {"carry", "source", "reviewed"} or not re.fullmatch("[0-9a-f]{64}", sha)
                or not re.fullmatch("[A-Za-z0-9./_-]+", name)
                or any(x in {"", ".", ".."} for x in name.split("/"))
                or name.casefold() in distinct or name in CONTROL or name.startswith(".git/")):
            raise Blocked(f"Invalid or duplicate policy row {n}")
        if role != "source" and not public_name(name):
            raise Blocked(f"Forbidden public file at policy row {n}")
        if name in ARCHIVES and role != "source":
            # No new package can inherit approval from the old compatibility URLs.
            if sha != "4e1d8b2b2b20320041e3c5a9dc680c5d5e92434060972eb14d52f7f946568a11":
                raise Blocked("A replacement event ZIP needs a separate contents review")
        distinct.add(name.casefold())
        records[name] = role, sha
    if not NEEDED <= {p for p, (r, _) in records.items() if r != "source"}:
        raise Blocked("Required page, configuration, script or license missing from output policy")
    return records


def inventory(root: Path, checkout: bool) -> set[str]:
    found = set()
    def walk_error(error):
        raise error
    for folder, dirs, files in os.walk(root, onerror=walk_error):
        if checkout and Path(folder) == root:
            # A worktree can have a .git file instead of a directory.
            for names in (dirs, files):
                if ".git" in names:
                    names.remove(".git")
        for name in dirs + files:
            path = Path(folder) / name
            if path.is_symlink():
                raise Blocked("Symbolic links are not part of this static release")
        for name in files:
            path = Path(folder) / name
            if not path.is_file():
                raise Blocked("Non-regular file")
            found.add(path.relative_to(root).as_posix())
    return found


def compare_names(actual: set[str], expected: set[str]) -> None:
    if actual != expected:
        # Do not echo private paths or file contents in public CI logs.
        raise Blocked(f"Tree mismatch: {len(actual - expected)} unlisted, {len(expected - actual)} missing")


def verify_output(dest: Path, expected: dict[str, str]) -> None:
    if dest.is_symlink() or not dest.is_dir():
        raise Blocked("Invalid output directory")
    compare_names(inventory(dest, False), set(expected))
    for name, sha in expected.items():
        if digest((dest / name).read_bytes()) != sha:
            raise Blocked(f"Changed output: {name}")


def prepare(root: Path, dest: Path | None = None, verify_only: bool = False) -> tuple[int, int]:
    root = root.resolve()
    actual = inventory(root, True)
    records = read_policy(root)
    compare_names(actual, set(records) | CONTROL)
    public = {p: sha for p, (role, sha) in records.items() if role != "source"}
    total = 0
    for name, (_, sha) in records.items():
        data = (root / name).read_bytes()
        if digest(data) != sha:
            raise Blocked(f"Unreviewed bytes: {name}")
        if name in public:
            total += len(data)
    if verify_only:
        if dest is None:
            raise Blocked("Verification needs an output directory")
        verify_output(dest, public)
    elif dest is not None:
        if dest.is_symlink() or dest.exists() or root in dest.resolve().parents:
            raise Blocked("Use a new path outside the checkout")
        dest = dest.resolve()
        dest.parent.mkdir(parents=True, exist_ok=True)
        # Publish the directory name only after checking the exact bytes to be handed off.
        with tempfile.TemporaryDirectory(dir=dest.parent, prefix=".site-check-") as parent:
            pending = Path(parent) / "site"
            pending.mkdir()
            for name, sha in public.items():
                data = (root / name).read_bytes()
                if digest(data) != sha:
                    raise Blocked(f"Source changed during packaging: {name}")
                target = pending / name
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(data)
            verify_output(pending, public)
            if dest.exists() or dest.is_symlink():
                raise Blocked("Output path already taken")
            pending.rename(dest)
    return len(public), total


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--out", type=Path, help="New directory outside this checkout")
    group.add_argument("--verify", type=Path, help="Check a complete existing artifact")
    args = parser.parse_args()
    try:
        n, size = prepare(Path(__file__).resolve().parents[1], args.out or args.verify, args.verify is not None)
    except (OSError, ValueError) as ex:
        print(f"BLOCKED: {ex}", file=sys.stderr)
        return 1
    print(f"OK: {n} static files, {size} bytes. No deployment.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
