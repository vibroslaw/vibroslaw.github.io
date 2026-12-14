#!/usr/bin/env python3
"""Validate public music facts and make a local search preview. No deployment."""
from __future__ import annotations

import argparse
from datetime import date
import hashlib
import json
from pathlib import Path
import re
import sys
import unicodedata

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
SOURCE = HERE / "music.json"
SPOT = "https://open.spotify.com/"
KIND = r"[A-Za-z0-9]{22}"


def need(ok, label):
    if not ok:
        raise ValueError(label)


def unique_pairs(items):
    obj = dict(items)
    need(len(obj) == len(items), "duplicate JSON field")
    return obj


def fields(row, required, optional=""):
    need(type(row) is dict and set(required.split()) <= row.keys()
         <= set((required + " " + optional).split()), "unexpected or missing fields")


def match(s, pattern):
    need(isinstance(s, str) and re.fullmatch(pattern, s), "invalid identifier or address")


def positive(n):
    need(type(n) is int and n > 0, "positive integer required")


def clean(s):
    need(isinstance(s, str) and s and s == s.strip() and len(s) <= 480
         and not re.search(r"(?i)([<>/\\\x00-\x1f]|https?:|www\.|@|data:|javascript:|youtu\.be)", s),
         "invalid plain text")


def names(r):
    clean(r["title"])
    need(type(r["aliases"]) is list, "invalid alias list")
    for s in r["aliases"]:
        clean(s)
    need(len(r["aliases"]) == len(set(r["aliases"])), "repeated alias")


def fold(text):
    return " ".join(re.findall("[a-z0-9]+", "".join(
        c for c in unicodedata.normalize("NFD", text.casefold().replace("ł", "l"))
        if not unicodedata.combining(c))))


def validate(data):
    fields(data, "schema artist releases recordings entries")
    need(type(data["schema"]) is int and data["schema"] == 1, "wrong schema")
    need(data["artist"] == {"id": "0df87MMIM1VOy2dR1DM2oF", "name": "VIBROSŁAW"}, "artist mismatch")
    for key in ("releases", "recordings", "entries"):
        need(isinstance(data[key], list) and data[key], "empty collection")
    albums, tracks = {}, {}
    album_ids, track_ids, slots = set(), set(), set()
    for r in data["releases"]:
        fields(r, "id title kind date albumId source count collection aliases")
        names(r)
        match(r["id"], r"rel-[a-z0-9-]+")
        match(r["albumId"], KIND)
        match(r["source"], r"https://distrokid\.com/hyperfollow/vibrosaw/[a-z0-9-]+")
        need(r["id"] not in albums and r["albumId"] not in album_ids, "duplicate release")
        need(r["kind"] in ("album", "single", "ep"), "wrong release type")
        need(r["collection"] in ("historical", "unbroken", "standalone"), "unknown collection")
        positive(r["count"])
        match(r["date"], r"\d{4}-\d{2}-\d{2}")
        need(date.fromisoformat(r["date"]) <= date.today(), "future date")
        albums[r["id"]] = r
        album_ids.add(r["albumId"])
    for r in data["recordings"]:
        fields(r, "id title trackId durationMs aliases", "descriptionPl advisory")
        names(r)
        match(r["id"], r"trk-[a-z0-9]+-\d{3}")
        match(r["trackId"], KIND)
        positive(r["durationMs"])
        need(r["id"] not in tracks and r["trackId"] not in track_ids, "duplicate recording")
        if "descriptionPl" in r:
            clean(r["descriptionPl"])
        if "advisory" in r:
            need(r["advisory"] == "explicit", "unknown content label")
        tracks[r["id"]] = r
        track_ids.add(r["trackId"])
    for e in data["entries"]:
        fields(e, "release position recording", "act")
        rel, n, track = e["release"], e["position"], e["recording"]
        positive(n)
        need(rel in albums and track in tracks, "unresolved entry")
        need(n <= albums[rel]["count"] and (rel, n) not in slots, "invalid or repeated position")
        slots.add((rel, n))
        if rel == "rel-niepodlegla":
            positive(e.get("act"))
            need(e["act"] == 1 + (n > 5) + (n > 9) + (n > 13), "wrong act")
        else:
            need("act" not in e, "unexpected act")
    need(len(slots) == sum(r["count"] for r in albums.values()), "missing position")
    need(set(tracks) == {e["recording"] for e in data["entries"]}, "orphan recording")
    pilot = tracks.get("trk-np-017", {})
    need(pilot.get("title") == "Polsko, trwaj" and pilot.get("descriptionPl")
         and pilot["trackId"] == "5iMRuuSeevELqkcaErfB5X"
         and {"release": "rel-niepodlegla", "position": 17, "recording": pilot["id"], "act": 4}
         in data["entries"], "pilot identity mismatch")
    return albums, tracks


def project(data):
    albums, tracks = validate(data)
    rows = []
    for e in data["entries"]:
        a, r = albums[e["release"]], tracks[e["recording"]]
        phrases = [r["title"], *r["aliases"], a["title"], *a["aliases"]]
        row = {"id": r["id"], "title": r["title"], "releaseId": a["id"],
               "release": a["title"], "position": e["position"],
               "artist": data["artist"]["name"], "durationMs": r["durationMs"],
               "terms": list(dict.fromkeys(fold(q) for q in phrases)),
               "listen": {"target": "track", "url": SPOT + "track/" + r["trackId"]}}
        if "act" in e:
            row["act"] = e["act"]
        if "descriptionPl" in r:
            row["descriptionPl"] = r["descriptionPl"]
        if "advisory" in r:
            row["advisory"] = r["advisory"]
        rows.append(row)
    return rows


def checked_data():
    source = "tools/catalog/music.json"
    lines = (ROOT / "tools/release-files.tsv").read_text(encoding="utf-8").splitlines()
    raw = SOURCE.read_bytes()
    expected = "source\t" + hashlib.sha256(raw).hexdigest() + "\t" + source
    need([line for line in lines if line.endswith("\t" + source)] == [expected],
         "catalog has not passed source review")
    return json.loads(raw, object_pairs_hook=unique_pairs)


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--out", type=Path, help="New local JSON file outside the checkout")
    output = ap.parse_args().out
    try:
        data = checked_data()
        preview = project(data)
        if output:
            need(output.suffix == ".json" and ROOT not in output.resolve().parents
                 and not output.is_symlink(), "use a new JSON file outside the checkout")
            with output.open("x", encoding="utf-8") as f:
                json.dump(preview, f, ensure_ascii=False, indent=2)
                f.write("\n")
        print("OK:", len(data["releases"]), "releases,", len(data["recordings"]),
              "recordings,", len(preview), "placements. No publication.")
    except (TypeError, ValueError, OSError, KeyError) as error:
        print("Blocked:", error, file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
