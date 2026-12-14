"""Offline regressions. Avoid creating bytecode in a reviewed checkout."""
import copy
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

sys.dont_write_bytecode = True
import check


class CatalogTests(unittest.TestCase):
    def setUp(self):
        self.data = check.checked_data()
        self.entries = self.data["entries"]
        self.tracks = self.data["recordings"]

    def denied(self):
        with self.assertRaises(ValueError):
            check.project(self.data)

    def test_reviewed_baseline(self):
        rows = check.project(self.data)
        self.assertEqual(len(rows), 112)
        self.assertEqual(len(self.data["releases"]), 30)
        self.assertEqual(sum(r.get("advisory") == "explicit" for r in rows), 9)
        self.assertEqual(len({r["listen"]["url"] for r in rows}), 112)

    def test_direct_listen(self):
        p = next(r for r in check.project(self.data) if r["id"] == "trk-np-017")
        self.assertEqual((p["releaseId"], p["position"], p["act"]), ("rel-niepodlegla", 17, 4))
        self.assertEqual(p["listen"], {"target": "track", "url":
                         "https://open.spotify.com/track/5iMRuuSeevELqkcaErfB5X"})
        self.assertIn("polsko trwaj", p["terms"])
        self.assertTrue(p["descriptionPl"])
        self.assertEqual(set(p), {"releaseId", "release", "position", "act", "artist", "terms",
                                  "descriptionPl", "title", "listen", "id", "durationMs"})

    def test_same_recording_on_another_release(self):
        album = copy.deepcopy(self.data["releases"][0])
        album.update(id="rel-reissue", albumId="A" * 22, kind="single", count=1)
        self.data["releases"].append(album)
        self.entries.append(dict(release=album["id"], position=1, recording=self.tracks[0]["id"]))
        self.assertEqual(len(check.project(self.data)), 113)

    def test_variants(self):
        def matches(s):
            return {r["id"] for r in check.project(self.data) if check.fold(s) in r["terms"]}
        self.assertEqual(matches("303"), {"trk-un-007", "trk-sz-018"})
        self.assertEqual(matches("trzysta trzy"), {"trk-un-007", "trk-sz-018"})
        self.assertEqual(matches("POLACI A CESI"), {"trk-un-013"})
        self.assertEqual(matches("Zo"), {"trk-zo-001", "trk-sz-013"})
        self.assertNotIn("trk-un-007", matches("304"))

    def test_fields(self):
        for key in ("media", "rights", "notes", "providerLink", "rawText", "embargo"):
            with self.subTest(key=key):
                self.tracks[0][key] = "sample"
                self.denied()
                del self.tracks[0][key]

    def test_outside_link(self):
        self.data["releases"][0]["source"] = "https://example.org/anything"
        self.denied()

    def test_unverified_reference(self):
        self.tracks[0]["aliases"].append("https://example.org/sample")
        self.denied()

    def test_metadata_markup(self):
        self.tracks[0]["descriptionPl"] = "<img>"
        self.denied()

    def test_duplicate_id(self):
        self.tracks[2]["id"] = self.tracks[1]["id"]
        self.denied()

    def test_duplicate_provider_recording(self):
        self.tracks[2]["trackId"] = self.tracks[1]["trackId"]
        self.denied()

    def test_duplicate_slot(self):
        self.entries[1]["position"] = self.entries[0]["position"]
        self.denied()

    def test_broken_reference(self):
        self.entries[0]["recording"] = "trk-absent-001"
        self.denied()

    def test_missing_slot(self):
        self.entries.pop()
        self.denied()

    def test_unsupported_date(self):
        self.data["releases"][0]["date"] = "2999-01-01"
        self.denied()

    def test_number_instead_of_boolean(self):
        self.entries[0]["position"] = True
        self.denied()

    def test_wrong_act(self):
        self.entries[16]["act"] = 2
        self.denied()

    def test_other_artist(self):
        self.data["artist"]["name"] = "sample"
        self.denied()

    def test_raw_duplicate_key(self):
        with self.assertRaises(ValueError):
            json.loads('{"title":"a","title":"b"}', object_pairs_hook=check.unique_pairs)

    def test_write_once(self):
        with tempfile.TemporaryDirectory() as td:
            f = Path(td) / "demo.json"
            cmd = [sys.executable, "-B", str(check.HERE / "check.py"), "--out", str(f)]
            self.assertEqual(subprocess.run(cmd, capture_output=True).returncode, 0)
            self.assertEqual(json.loads(f.read_text(encoding="utf-8")), check.project(self.data))
            self.assertNotEqual(subprocess.run(cmd, capture_output=True).returncode, 0)


if __name__ == "__main__":
    unittest.main(verbosity=2)
