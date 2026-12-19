#!/usr/bin/env python3
"""Build the bilingual release in isolation. No changes to DNS, Pages or the working tree."""
from __future__ import annotations

import argparse
from collections import Counter
from html.parser import HTMLParser
import json
import os
from pathlib import Path
import re
import runpy
import shutil
import subprocess
import sys
import tempfile
from urllib.parse import urljoin, urlsplit, unquote
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "tools/site"
POLICY = runpy.run_path(str(SITE / "policy.py"))
SHORTCUTS = POLICY["shortcuts"]()
GATE = runpy.run_path(str(ROOT / "tools/prepare-release.py"))
Blocked, digest = GATE["Blocked"], GATE["digest"]
DOMAIN = "https://piotrlichwala.com"
LANDINGS = {base + suffix: lang for base in ("/", "/music/", "/for-institutions/")
            for lang, suffix in (("en", ""), ("pl", "pl/"))}
PORTALS = {base + suffix: lang for base in ("/authorial-profile/", "/rap-ort/", "/sztab/")
           for lang, suffix in (("en", ""), ("pl", "pl/"))}
DOCUMENTS = {"/rap-ort/uczestnictwo/", "/rap-ort/participation/",
             "/rap-ort/raport-swiadka/generator/", "/rap-ort/witness-report/generator/"}
CONTACTS = {"/contact/": "en", "/contact/pl/": "pl"}


def require(condition, message):
    if not condition:
        raise Blocked(message)


def route(name):
    return "/" + name.removesuffix("index.html")


def path(url):
    return url[1:] + ("index.html" if url.endswith("/") else "")


def ownership(rows, old):
    owners = {}
    for row in rows:
        url = row["route"]
        require(url not in owners, "Duplicate route owner: " + url)
        require(row["renderer"] in ("astro", "legacy"), "Unrecognised owner")
        owners[url] = row["renderer"]
    pages = {route(name) for name in old if name.endswith(".html")}
    require(set(owners) == pages, "Route inventory mismatch")
    require({k for k, v in owners.items() if v == "astro"} == set(CONTACTS) | set(LANDINGS) | DOCUMENTS | set(PORTALS), "Unexpected migration")
    return {path(k) for k, v in owners.items() if v == "astro"}


AUGMENTED = {"sitemap.xml"}
MUSIC = re.compile(r"(?:(?:utwory|tracks|osoby|people|albumy|albums|pracownia|classroom)/[a-z0-9-]+|pracownia|classroom|szukaj|search|swiaty|worlds|edukacja|education|archiwum|archive|sluchowiska|audio-stories|(?:niepodlegla|unbroken|quod-manet)(?:/pl)?)/index\.html")


def combine(legacy, taken, emitted):
    taken = taken | AUGMENTED
    require(all(re.fullmatch(r"[a-f0-9]{64}", sha) for sha in emitted.values()), "Invalid rendered digest")
    require(taken <= legacy.keys(), "Unknown replacement")
    kept = {k: v for k, v in legacy.items() if k not in taken}
    names = {k.casefold() for k in kept}
    for name in emitted:
        require(name.casefold() not in names, "Route collision: " + name)
        names.add(name.casefold())
        require(not GATE["EXCLUDED"].search(name), "Unapproved public path")
        require(name in taken or name == "404.html" or MUSIC.fullmatch(name) or
                re.fullmatch(r"vh/(?:bundle/)?[a-zA-Z0-9_-][a-zA-Z0-9_.-]*\.(?:css|js|webp|woff2|txt|json)", name),
                "Unplanned rendered file")
    require(taken | {"404.html", "vh/print.css", "vh/music.json", "vh/lyrics.json", "szukaj/index.html", "search/index.html"} <= emitted.keys(), "Incomplete renderer output")
    return {**kept, **emitted}


class Document(HTMLParser):
    def __init__(self, file):
        super().__init__()
        self.tags = []
        self.titles = []
        self.jsonld = []
        self.capture = None
        self.feed(file.read_text(encoding="utf-8"))
        self.close()
        self.ids = [a["id"] for _, a in self.tags if "id" in a]
        self.links = {a["href"] for tag, a in self.tags if tag == "a" and a.get("href")}
        self.refs = [a[k] for tag, a in self.tags for k in ["src", "href", "srcset"]
                     if tag in {"link", "img", "script", "a", "source"} and a.get(k)]
        self.canonical = [a["href"] for _, a in self.tags if a.get("rel") == "canonical"]
        self.alt = [(a["hreflang"], a["href"]) for _, a in self.tags if a.get("hreflang") and a.get("rel") == "alternate"]
        self.lang, = [a.get("lang") for tag, a in self.tags if tag == "html"]
        self.refresh = [a["content"].split("url=")[-1] for _, a in self.tags if a.get("http-equiv", "").lower() == "refresh"]
        self.meta = {a.get("name", a.get("property")): a.get("content") for tag, a in self.tags if tag == "meta"}

    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs)))
        if tag == "title" or (tag == "script" and dict(attrs).get("type") == "application/ld+json"):
            self.capture = self.titles if tag == "title" else self.jsonld
            self.capture.append("")

    def handle_data(self, data):
        if self.capture is not None:
            self.capture[-1] += data

    def handle_endtag(self, tag):
        if tag in ("title", "script"):
            self.capture = None


def discoverability(pages, sitemap):
    """Index only reviewed self-canonical pages, with reciprocal language variants."""
    titles, descriptions = set(), set()
    listed = set(sitemap)
    for url, doc in pages.items():
        full = DOMAIN + url
        excluded = "noindex" in doc.meta.get("robots", "").lower() or bool(doc.refresh)
        if excluded:
            require(full not in listed, "Excluded document in sitemap: " + url)
            continue
        require(full in listed and doc.canonical == [full], "Missing indexable document: " + url)
        require(len(doc.titles) == 1 and doc.titles[0].strip() and doc.titles[0] not in titles, "Missing or reused title: " + url)
        titles.add(doc.titles[0])
        desc = doc.meta.get("description", "")
        require(desc.strip() and desc not in descriptions, "Missing or reused description: " + url)
        descriptions.add(desc)
        require(sum(tag == "h1" for tag, _ in doc.tags) == 1, "Heading count: " + url)
        for k in ("og:title", "og:image", "og:description", "og:locale", "twitter:title", "twitter:description", "twitter:card"):
            require(bool(doc.meta.get(k)), "Missing " + k + " on " + url)
        require(doc.meta.get("og:url") == full and doc.meta["og:title"] == doc.titles[0]
                and doc.meta.get("twitter:image") == doc.meta["og:image"]
                and doc.meta["og:image"].startswith(DOMAIN + "/"), "Sharing image or URL: " + url)
        require(doc.lang in ("pl", "en") and doc.meta["og:locale"].startswith(doc.lang + "_"), "Incorrect locale: " + url)
        require(bool(doc.jsonld), "Missing structured data: " + url)
        for block in doc.jsonld:
            info = json.loads(block)
            require(isinstance(info, dict) and info.get("@context", "").startswith("https://schema.org")
                    and (info.get("@type") or info.get("@graph")), "Invalid structured data: " + url)
            require(info.get("url", full) == full, "Incorrect structured location: " + url)
        pair = dict(doc.alt)
        require(len(pair) == len(doc.alt) and set(pair) in ({"en", "pl", "x-default"}, {"en", "x-default"})
                and pair["x-default"] == pair["en"] and pair.get(doc.lang) == full, "Incorrect alternate: " + url)
        for lang in pair.keys() - {"x-default"}:
            peer = pages.get(urlsplit(pair[lang]).path)
            require(pair[lang] in listed and peer and peer.lang == lang and dict(peer.alt) == pair,
                    "Alternate lacks a valid return link: " + url)
    require(len(listed) == len(titles) == len(sitemap), "Non-unique sitemap entries")
    print(f"Verified {len(listed)} page titles, descriptions, locale pairs, social images and structured data.")


def contact_check(url, page, original):
    require(original.links <= page.links, "A contact link was lost at " + url)
    for mark in ["description", "og:title", "og:site_name", "og:description", "og:image", "twitter:image"]:
        require(page.meta[mark] == original.meta[mark], "Contact metadata drift: " + mark)
    old = {s for s in original.links if s.startswith("mailto:")}
    require(len(old) == 6 and old == {s for s in page.links if s.startswith("mailto:")}, "Email or subject changed")
    require(page.canonical == [DOMAIN + url] and page.meta["og:url"] == DOMAIN + url, "Incorrect contact canonical")
    expected = [(lang, DOMAIN + slug) for slug, lang in CONTACTS.items()] + [("x-default", DOMAIN + "/contact/")]
    require(sorted(page.alt) == sorted(expected), "Language alternates are incomplete")
    require(len(set(page.ids)) == len(page.ids), "Duplicate id on contact page")
    require("noindex" not in page.meta.get("robots", ""), "Contact indexing blocked")


def audit(root, rows, expected, source=ROOT):
    GATE["verify_output"](root, expected)
    require((root / "CNAME").read_text().strip() == urlsplit(DOMAIN).netloc, "Unexpected CNAME")
    pages = {route(k): Document(root / k) for k in expected if k.endswith(".html")}
    for name, content in SHORTCUTS.items():
        alias = pages[route(name)]
        require(len(alias.refresh) == 1 and alias.refresh[0] in pages and not pages[alias.refresh[0]].refresh
                and alias.canonical == [DOMAIN + alias.refresh[0]] and (root / name).read_bytes() == POLICY["seal"](content),
                "Incorrect shortcut: " + name)
    canonical = Counter()
    checks = 0
    for row in rows:
        url = row["route"]
        page = pages[url]
        require(page.lang == row["lang"], "Wrong document language: " + url)
        require(set(row.get("anchors", [])) <= set(page.ids), "Lost fragment: " + url)
        require(page.refresh == ([row["redirect"]] if "redirect" in row else []), "Redirect changed: " + url)
        require(len(page.canonical) <= 1, "Multiple canonical URLs: " + url)
        if not page.refresh:
            canonical.update(page.canonical)
        if url in DOCUMENTS:
            require(page.canonical == [DOMAIN + url] and page.meta.get("referrer") == "no-referrer"
                    and "noindex" in page.meta.get("robots", "").split(","), "Participant isolation: " + url)
            require(row["event"] == ["oswiecim20260525", "syd2026"]
                    and {"edition-picker", "proof", "pdf", "jpg"}.issubset(page.ids), "Event choices: " + url)
        if url in CONTACTS:
            contact_check(url, page, Document(source / path(url)))
        if url in PORTALS:
            original = Document(source / path(url))
            lang = PORTALS[url]
            twin = url.removesuffix("pl/") if lang == "pl" else url
            require(page.canonical == original.canonical == [DOMAIN + url] and
                    dict(page.alt) == {"en": DOMAIN + twin, "pl": DOMAIN + twin + "pl/", "x-default": DOMAIN + twin},
                    "Portal address mismatch: " + url)
            require(page.meta["og:image"] == original.meta["og:image"], "Lost social artwork: " + url)
            require({"main", "page-title", "find", "quiet", "scrollTopButton"} <= set(page.ids)
                    and len(page.ids) == len(set(page.ids)) and sum(t == "h1" for t, _ in page.tags) == 1,
                    "Portal navigation or structure: " + url)
            require(not any(t in {"iframe","video","audio"} for t, _ in page.tags), "Unexpected portal embed")
            require(("/szukaj/" if lang == "pl" else "/search/") in page.links, "Missing catalogue entry")
            if twin == "/rap-ort/":
                require(sum(a.startswith("/sluchowiska/#rap-ort-" if lang == "pl" else "/audio-stories/#rap-ort-")
                            for a in set(page.links)) == 15, "Missing listening chapter")
    # Both archives have an intentionally empty public view. New entries need editorial review.
    for event in ("oswiecim20260525", "syd2026"):
        manifest = root / "public/assets/events/rap-ort" / event / "archive/ARCHIVE_MANIFEST.json"
        gallery = json.loads(manifest.read_text(encoding="utf-8"))
        require(gallery.get("event") == event and gallery.get("items") == [], "Archive view needs review: " + event)
    for url in ("/events/sydney-2026/", "/events/sydney-2026/screen/", "/events/sydney-2026/after/", "/events/sydney-2026/qr-pack/"):
        require("/assets/sydney-qr.svg" in pages[url].refs and
                not any("api.qrserver.com" in ref for ref in pages[url].refs), "Sydney QR dependency: " + url)
    new_pages = {route(name) for name in expected if MUSIC.fullmatch(name) and name not in SHORTCUTS}
    for url, lang in LANDINGS.items():
        old, current = Document(source / path(url)), pages[url]
        en = url.removesuffix("pl/") if lang == "pl" else url
        alternates = {"en": DOMAIN + en, "pl": DOMAIN + en + "pl/", "x-default": DOMAIN + en}
        cta = "/szukaj/" if lang == "pl" else "/search/"
        require(old.links | {cta} <= current.links, "Lost original destination: " + url)
        require(old.canonical == current.canonical == [DOMAIN + url]
                and len(current.alt) == 3 and dict(current.alt) == alternates, "Landing URL mismatch: " + url)
        require(current.meta["og:url"] == DOMAIN + url and current.meta["og:image"] == old.meta["og:image"]
                and current.meta["description"] and "noindex" not in current.meta.get("robots", ""), "SEO: " + url)
        require(len(current.ids) == len(set(current.ids)) and sum(t == "h1" for t, _ in current.tags) == 1,
                "Landing structure: " + url)
        require(not any(t in {"video","iframe","audio"} for t, _ in current.tags), "Unexpected media embed")
        videos = {s for s in current.links if "watch?v=" in s or "youtu.be/" in s}
        require(videos == ({"https://youtu.be/xmJfA3YDbCg"} if url == "/pl/" else set()), "Opening film: " + url)
        if en == "/":
            require("instant" in current.ids and ("https://youtu.be/xmJfA3YDbCg" if lang == "pl" else
                    "/rap-ort/prawda-sumienia/") in current.links, "Missing opening route: " + url)
        if en == "/for-institutions/":
            require({"address","enquiry","school","venue"} <= set(current.ids), "Incomplete offer")
    songs = json.loads((ROOT / "tools/catalog/music.json").read_text())["recordings"]
    slugs = json.loads((SITE / "src/data/slugs.json").read_text())
    people = json.loads((SITE / "src/data/people.json").read_text())
    exhibition = {"/archiwum/", "/archive/"}
    studios = ("/pracownia/", "/classroom/")
    classrooms = {base + p["key"] + "/" for base in studios for p in people}
    workshops = set(studios) | classrooms
    require((exhibition | workshops) <= set(new_pages)
            and len(new_pages) == 2 * (len(songs) + len(people) + 10) + len(exhibition) + len(workshops),
            "Incomplete catalogue, archive or classroom inventory")
    music_links = json.loads((SITE / "src/data/youtube.json").read_text())
    for base in studios:
        require({url for url in classrooms if url.startswith(base)} <= pages[base].links,
                "Missing classroom from studio: " + base)
        for person in people:
            uri = base + person["key"] + "/"
            sheet = pages[uri]
            track = next(song for song in songs if song["id"] == person["songs"][0])
            media = music_links[track["id"]]
            require({"plan", "classroom", "materials", *("scene-" + str(n) for n in range(1, 6))} <= set(sheet.ids)
                    and {a.get("data-sheet") for t, a in sheet.tags if "data-sheet" in a} == {"student", "teacher"}
                    and not any(t in {"video", "audio", "iframe"} for t, a in sheet.tags)
                    and person["source"] in sheet.links
                    and ("https://open.spotify.com/track/" + track["trackId"]) in sheet.links
                    and {s for s in sheet.links if "watch?v=" in s or "youtu.be/" in s}
                    == {"https://www.youtube.com/watch?v=" + media["id"]}
                    and bool(track.get("advisory")) == any("data-explicit" in a for t, a in sheet.tags),
                    "Incomplete lesson or unexpected media: " + uri)
    for location in exhibition:
        archive = pages[location]
        require({"gallery", "atlas", "portraits"} <= set(archive.ids)
                and sum(x.startswith("plate-") for x in archive.ids) == 22
                and sum(x.startswith("map-") for x in archive.ids) == 37,
                "Missing photographs or map events at " + location)
    for url in new_pages:
        page = pages[url]
        canonical.update(page.canonical)
        require(page.canonical == [DOMAIN + url] and page.meta["og:url"] == DOMAIN + url
                and page.meta["description"] and "noindex" not in page.meta.get("robots", ""), "Music SEO: " + url)
        require(len(page.ids) == len(set(page.ids)), "Duplicate music id at " + url)
        require(sum(tag == "h1" for tag, a in page.tags) == 1, "Heading count at " + url)
        pair = dict(page.alt)
        require(len(page.alt) == 3 and set(pair) == {"pl","en","x-default"}
                and pair["x-default"] == pair["en"] and pair[page.lang] == DOMAIN + url, "Hreflang: " + url)
        for lang in ("pl","en"):
            peer = pages[urlsplit(pair[lang]).path]
            require(peer.lang == lang and dict(peer.alt) == pair, "Missing reciprocal link")
    for lang, folder, url in (("pl","utwory","/sluchowiska/"), ("en","tracks","/audio-stories/")):
        guide = pages[url]
        require(guide.lang == lang and not any(t in {"audio","iframe","video"} for t, _ in guide.tags),
                "Unexpected embedded service")
        for n in range(1,16):
            key = f"trk-ro-{n:03}"
            chapter = f"rap-ort-{n:02}"
            target = "/" + folder + "/" + slugs[key] + "/"
            require(chapter in guide.ids and "#" + chapter in guide.links and target in guide.links
                    and url + "#" + chapter in pages[target].links, "Missing guide chapter " + chapter)
    index = json.loads((root / "vh/music.json").read_text())
    require(music_links["trk-np-017"]["id"] == "S_bwv3_ed2U" and music_links["trk-np-010"]["id"] == "PBuhaC-Uo8M", "Distributor audio only")
    for lang, folder, az in (("pl","utwory","/szukaj/"),("en","tracks","/search/")):
        paths = {row["path"][lang] for row in index["rows"] if row["kind"] == "track"}
        require(len(paths) == len(songs) and paths <= pages[az].links, "Search catalogue drift")
        for song in songs:
            url = "/" + folder + "/" + slugs[song["id"]] + "/"
            require(url in paths and "https://open.spotify.com/track/" + song["trackId"] in pages[url].links,
                    "Invalid recording target at " + url)
            doc = pages[url]
            entity = json.loads(doc.jsonld[0])["mainEntity"]
            require(entity["@type"] == "MusicRecording" and entity["url"] == DOMAIN + url
                    and entity["name"] == song["title"], "Recording metadata mismatch: " + url)
            row = music_links.get(song["id"])
            approved = {"https://www.youtube.com/watch?v=" + row["id"]} if row else set()
            actual = {a for a in doc.links if "watch?v=" in a or "youtu.be/" in a}
            require(actual == approved and not any(tag in {"iframe","video","audio"} for tag, _ in doc.tags),
                    "Unapproved media or automatic load: " + url)
            if song["id"] in {"trk-np-017", "trk-np-010"}:
                require("film" not in doc.ids and row["kind"] == "album", "Public media boundary")
    require(all(n == 1 for n in canonical.values()), "Conflicting canonical URLs")
    require("noindex" in pages["/404.html"].meta["robots"], "Error page must be noindex")
    for url, page in pages.items():
        for target in page.refs + page.refresh + [page.meta.get("og:image", "")]:
            if not target:
                continue
            ref = urlsplit(urljoin(DOMAIN + url, target))
            if ref.hostname not in {urlsplit(DOMAIN).netloc, "www.piotrlichwala.com"}:
                continue
            dest = unquote(ref.path)
            require(path(dest) in expected, "Broken dependency on " + url + ": " + dest)
            if ref.fragment and route(path(dest)) in pages:
                require(unquote(ref.fragment) in pages[route(path(dest))].ids, "Broken anchor on " + url)
            checks += 1
    sitemap = [s.text for s in ElementTree.parse(root / "sitemap.xml").iterfind(".//{*}loc")]
    require(len(sitemap) == len(set(sitemap)) and all(DOMAIN + u in sitemap for u in set(CONTACTS) | set(LANDINGS)), "Sitemap mismatch")
    previous = {s.text for s in ElementTree.parse(source / "sitemap.xml").iterfind(".//{*}loc")}
    require(set(sitemap) == previous | {DOMAIN + u for u in new_pages}, "Incorrect sitemap delta")
    for item in sitemap:
        require(item.startswith(DOMAIN + "/") and pages[urlsplit(item).path].canonical == [item], "Non-canonical sitemap entry")
    discoverability(pages, sitemap)
    print(f"Verified {len(rows)} existing + {len(new_pages)} new routes, {len(SHORTCUTS)} shortcuts plus 404, {len(sitemap)} sitemap URLs, {checks} internal references, {len(expected)} files.")


def prepare_music(catalog):
    checker = runpy.run_path(str(ROOT / "tools/catalog/check.py"))
    data = checker["checked_data"]()
    songs = checker["project"](data)
    aliases = {s["id"]: s["aliases"] for s in data["recordings"]}
    keys = ("id", "title", "kind", "date", "aliases", "source", "albumId", "count")
    releases = {r["id"]: {k: r[k] for k in keys} for r in data["releases"]}
    for song in songs:
        song["aliases"] = aliases[song["id"]]
        song["edition"] = releases[song["releaseId"]]
    catalog.write_text(json.dumps(songs), encoding="utf-8")


def render(job, legacy):
    package = job / "renderer"
    shutil.copytree(SITE, package)
    catalog = job / "tracks.json"
    prepare_music(catalog)
    env = {**os.environ, "ASTRO_TELEMETRY_DISABLED": "1", "VH_INPUT": str(legacy), "VH_CATALOG": str(catalog)}
    def npm(*args):
        subprocess.run(["npm", *args], cwd=package, env=env, check=True)
    npm("ci", "--ignore-scripts", "--no-fund", "--no-audit", "--prefer-offline")
    npm("run", "check")
    npm("run", "build")
    subprocess.run(["node", "tests/music.mjs", "dist"], cwd=package, env=env, check=True)


def build(args):
    GATE["prepare"](ROOT)
    records = GATE["read_policy"](ROOT)
    old = {k: sha for k, (role, sha) in records.items() if role != "source"}
    rows = json.loads((SITE / "migration/legacy-routes.json").read_text())
    taken = ownership(rows, old)
    rendered = json.loads((SITE / "migration/rendered.json").read_text())
    expected = combine(old, taken, rendered)
    require(not (SHORTCUTS.keys() & expected.keys()), "Shortcut collision")
    protected = json.loads((SITE / "migration/published.json").read_text())
    require(set(protected) == {p for p in expected if p.endswith(".html")} | set(SHORTCUTS),
            "Published HTML inventory mismatch")
    release = {**expected, **protected, ".nojekyll": digest(b"")}
    if args.verify:
        audit(args.verify, rows, release)
        return
    dest = args.out
    require(not dest.exists() and not dest.is_symlink() and ROOT not in dest.resolve().parents, "Choose a new path outside the checkout")
    dest = dest.resolve()
    dest.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix=".vh-", dir=dest.parent) as temp:
        job = Path(temp)
        legacy = job / "original"
        GATE["prepare"](ROOT, legacy)
        render(job, legacy)
        output = job / "renderer/dist"
        GATE["verify_output"](output, rendered)
        ready = job / "merged"
        ready.mkdir()
        for name in expected:
            target = ready / name
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile((output if name in rendered else legacy) / name, target)
        # Verify raw bytes before generating hashes for executable pages.
        GATE["verify_output"](ready, expected)
        for name, content in SHORTCUTS.items():
            (ready / name).parent.mkdir(exist_ok=True, parents=True)
            (ready / name).write_bytes(content)
        for name in protected:
            f = ready / name
            f.write_bytes(POLICY["seal"](f.read_bytes(), legacy=name not in rendered
                                         and name.endswith("index.html") and name not in SHORTCUTS))
        (ready / ".nojekyll").touch()
        audit(ready, rows, release)
        if args.browser:
            subprocess.run(["node", "tests/browser.mjs", str(ready), str(args.browser.resolve())],
                           cwd=job / "renderer", check=True)
            GATE["verify_output"](ready, release)
        require(not dest.exists() and not dest.is_symlink(), "Destination exists")
        ready.rename(dest)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    choice = ap.add_mutually_exclusive_group(required=True)
    choice.add_argument("--out", type=Path)
    choice.add_argument("--verify", type=Path)
    ap.add_argument("--browser", type=Path, help="Optional Chromium executable for --out")
    args = ap.parse_args()
    try:
        if args.browser and args.verify:
            ap.error("--browser runs with --out")
        build(args)
    except (ValueError, KeyError, TypeError, OSError, subprocess.CalledProcessError) as error:
        print("Blocked:", error, file=sys.stderr)
        sys.exit(1)
