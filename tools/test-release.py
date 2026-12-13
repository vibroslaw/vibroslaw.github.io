#!/usr/bin/env python3
"""Local regression tests. Synthetic content is created outside the checkout."""
import hashlib
import importlib.util
from pathlib import Path
import shutil
import sys
from tempfile import TemporaryDirectory
import unittest

sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("release", ROOT / "tools/prepare-release.py")
gate = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(gate)


class ReleaseTest(unittest.TestCase):
    def setUp(self):
        scratch = TemporaryDirectory()
        self.addCleanup(scratch.cleanup)
        self.site = Path(scratch.name) / "source"
        self.out = Path(scratch.name) / "artifact"
        self.site.mkdir()
        for p in gate.CONTROL:
            target = self.site / p
            target.parent.mkdir(parents=True, exist_ok=True)
            target.touch()
        self.rows = []
        for path in sorted(gate.NEEDED):
            self.add(path, b"fixture")
        self.add("docs/instructions.md", b"internal note", "source")
        self.save()

    def add(self, path, data, role="carry"):
        dest = self.site / path
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(data)
        self.rows.append(f"{role}\t{hashlib.sha256(data).hexdigest()}\t{path}\n")

    def save(self):
        (self.site / gate.POLICY).write_text("".join(self.rows), encoding="utf-8")

    def expect_blocked(self):
        with self.assertRaises(gate.Blocked):
            gate.prepare(self.site, self.out)
        self.assertFalse(self.out.exists())

    def test_valid_and_source_only(self):
        gate.prepare(self.site, self.out)
        self.assertEqual(gate.inventory(self.out, False), gate.NEEDED)
        gate.prepare(self.site, self.out, verify_only=True)

    def test_unlisted_clip(self):
        (self.site / "new.mp4").write_bytes(b"synthetic clip")
        self.expect_blocked()

    def test_clip_even_if_given_reviewed_label(self):
        self.add("media/sample.mp4", b"synthetic clip", "reviewed")
        self.save()
        self.expect_blocked()

    def test_private_path_even_if_listed(self):
        self.add("private/image.jpg", b"sample", "reviewed")
        self.save()
        self.expect_blocked()

    def test_modified_page_and_metadata(self):
        (self.site / "index.html").write_text('<meta property="og:video" content="urn:example:held">')
        self.expect_blocked()

    def test_missing_license(self):
        next(self.site.rglob("OFL.txt")).unlink()
        self.expect_blocked()

    def test_duplicate(self):
        self.rows.append(self.rows[0])
        self.save()
        self.expect_blocked()

    def test_escape(self):
        self.rows.append("carry\t" + "0"*64 + "\t../test.jpg\n")
        self.save()
        self.expect_blocked()

    def test_no_links(self):
        (self.site / "external.jpg").symlink_to(self.site / "index.html")
        self.expect_blocked()

    def test_zip_changes_need_review(self):
        self.add(sorted(gate.ARCHIVES)[0], b"changed")
        self.save()
        self.expect_blocked()

    def test_existing_output_is_untouched(self):
        self.out.mkdir()
        sentinel = self.out / "sentinel"
        sentinel.write_bytes(b"old")
        with self.assertRaises(gate.Blocked):
            gate.prepare(self.site, self.out)
        self.assertEqual(sentinel.read_bytes(), b"old")

    def test_post_build_injection(self):
        gate.prepare(self.site, self.out)
        (self.out / "index.html").write_text("urn:example:held")
        with self.assertRaises(gate.Blocked):
            gate.prepare(self.site, self.out, verify_only=True)

    def test_extra_output(self):
        gate.prepare(self.site, self.out)
        (self.out / "notes.txt").write_bytes(b"test")
        with self.assertRaises(gate.Blocked):
            gate.prepare(self.site, self.out, verify_only=True)


if __name__ == "__main__":
    unittest.main(verbosity=2)
