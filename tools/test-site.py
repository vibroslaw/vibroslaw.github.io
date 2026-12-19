"""Regression checks for ownership, artifact isolation and bilingual metadata."""
from pathlib import Path
import json
import runpy
import unittest

root = Path(__file__).resolve().parents[1]
site = runpy.run_path(str(root / "tools/build-site.py"))
gate = site["GATE"]
blocked = site["Blocked"]
combine = site["combine"]
ownership = site["ownership"]
migration = root / "tools/site/migration"
old = {k: v for k, (role, v) in gate["read_policy"](root).items() if role != "source"}
rows = json.loads((migration / "legacy-routes.json").read_text())
rendered = json.loads((migration / "rendered.json").read_text())
taken = ownership(rows, old)


class PilotTests(unittest.TestCase):
    def test_split(self):
        self.assertEqual(len(rows), 81)
        self.assertEqual(len(taken), 12)
        self.assertEqual(len([r for r in rows if r.get("redirect")]), 17)
        self.assertEqual(sum(len(r.get("event", [])) for r in rows), 8)
        result = combine(old, taken, rendered)
        self.assertEqual({k for k in old if old[k] != result[k]}, taken | site["AUGMENTED"])
        self.assertTrue(all(not k.startswith("tools/") for k in result))

    def test_no_shadow_page(self):
        for name in ["utwory/custom.txt","tracks/folder/extra/index.html","dummy/index.html","music/extra.html"]:
            self.assertRaises(blocked, combine, old, taken, {**rendered,name:"f"*64})

    def test_unknown_route(self):
        self.assertRaises(blocked, ownership, rows[:-1], old)

    def test_two_sources_for_one_route(self):
        self.assertRaises(blocked, ownership, rows + [rows[0]], old)

    def test_missing_localization(self):
        self.assertRaises(blocked, combine, old, taken, {k: v for k,v in rendered.items() if k != "contact/pl/index.html"})

    def test_legacy_collision(self):
        for path in ("index.html", "Pl/Index.html", "CNAME", "sitemap.xml"):
            self.assertRaises(blocked, combine, old, taken, {**rendered, path:"a"})

    def test_unexpected_payload(self):
        for path in ("catalog.csv", "vh/private.js", "vh/demo.mp4", "vh/input.zip", "vh/.env", "vh/../../extra.js"):
            self.assertRaises(blocked, combine, old, taken, {**rendered, path:"b"*64})

    def test_print_required(self):
        self.assertRaises(blocked, combine, old, taken, {k:v for k,v in rendered.items() if k != "vh/print.css"})

    def test_one_default_and_two_languages(self):
        for url in site["CONTACTS"]:
            file = root / site["path"](url)
            page = site["Document"](file)
            expected = site["Document"](file)
            page.alt = [(l, site["DOMAIN"] + u) for u,l in site["CONTACTS"].items()]
            page.alt.append(("x-default", site["DOMAIN"] + "/contact/"))
            site["contact_check"](url,page,expected)
            page.alt.pop()
            self.assertRaises(blocked, site["contact_check"], url,page,expected)

    def test_subject_change(self):
        for url in site["CONTACTS"]:
            file = root / site["path"](url)
            page = site["Document"](file)
            expected = site["Document"](file)
            page.links.remove(next(link for link in page.links if "?subject=" in link))
            self.assertRaisesRegex(blocked, "link was lost", site["contact_check"], url,page,expected)


    def pair(self):
        urls = ["/press-recognition/", "/press-recognition/pl/"]
        return ({k: site["Document"](root / site["path"](k)) for k in urls},
                [site["DOMAIN"] + k for k in urls])

    def test_discovery(self):
        pages, urls = self.pair()
        site["discoverability"](pages, urls)

    def test_missing_indexable(self):
        pages, urls = self.pair()
        self.assertRaises(blocked, site["discoverability"], pages, urls[:1])

    def test_duplicate_snippets(self):
        pages, urls = self.pair()
        first, second = pages.values()
        second.titles[0] = first.titles[0]
        self.assertRaisesRegex(blocked, "reused title", site["discoverability"], pages, urls)

    def test_translated_sharing_image(self):
        pages, urls = self.pair()
        first = next(iter(pages.values()))
        first.meta["twitter:image"] = "https://invalid.example/"
        self.assertRaisesRegex(blocked, "Sharing image", site["discoverability"], pages, urls)

    def test_language_reciprocity(self):
        pages, urls = self.pair()
        second = list(pages.values())[1]
        second.alt = [(k,urls[1] if k=="en" else u) for k,u in second.alt]
        self.assertRaisesRegex(blocked, "return link", site["discoverability"], pages, urls)

    def test_excluded_documents(self):
        pages, urls = self.pair()
        next(iter(pages.values())).meta["robots"]="noindex,follow"
        self.assertRaisesRegex(blocked, "Excluded", site["discoverability"], pages, urls)

    def test_missing_structured_data(self):
        pages, urls = self.pair()
        next(iter(pages.values())).jsonld=[]
        self.assertRaisesRegex(blocked, "structured data", site["discoverability"], pages, urls)


if __name__ == "__main__":
    unittest.main(verbosity=2)
