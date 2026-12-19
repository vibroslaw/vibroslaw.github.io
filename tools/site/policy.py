"""Deterministic document restrictions for the release tree, applied after source verification."""
import base64
from hashlib import sha256
from html.parser import HTMLParser
import re


class Assets(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=False)
        self.inline = []
        self.text = None
        self.no_referrer = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in {"base", "object", "embed", "iframe"} or any(k.startswith("on") for k in a):
            raise ValueError("Unexpected active tag or handler in static markup")
        if tag == "meta":
            if a.get("http-equiv", "").lower() == "content-security-policy":
                raise ValueError("A policy already exists")
            if a.get("name") == "referrer":
                if a.get("content") != "no-referrer":
                    raise ValueError("Unknown referrer setting")
                self.no_referrer = True
        if tag == "script":
            if "src" in a:
                if not re.fullmatch(r"/(assets/js|assets/raport-swiadka/pdf|public/assets/vendor|vh/bundle)/[A-Za-z0-9._/-]+(?:\?[\w=.&-]+)?", a["src"]):
                    raise ValueError("Unexpected script outside the asset inventory")
            elif a.get("type") not in {"application/ld+json", "application/json"}:
                self.text = []

    def handle_data(self, data):
        if self.text is not None:
            self.text.append(data)

    def handle_endtag(self, tag):
        if tag == "script" and self.text is not None:
            body = "".join(self.text).replace("\r\n", "\n").replace("\r", "\n")
            signature = base64.b64encode(sha256(body.encode()).digest()).decode()
            self.inline.append("'sha256-" + signature + "'")
            self.text = None


def seal(raw, legacy=False):
    html = raw.decode("utf-8")
    # Keep the signed inputs intact and leave historical print templates untouched.
    if legacy and not re.search(r'http-equiv="refresh"', html, re.I):
        wrapping = ('<style media="screen">html body :is(h1,h2,h3){'
                    'overflow-wrap:anywhere!important;hyphens:auto;min-width:0;'
                    'white-space:normal!important;text-wrap:balance}</style>')
        html = html.replace('</head>', wrapping + '</head>', 1)
    charset = re.search(r'<meta charset="utf-8"\s*/?>', html, re.I)
    if not charset or charset.end() > 700 or html[:charset.start()].split("<head>")[-1].strip() not in ("", '<meta name="referrer" content="no-referrer">'):
        raise ValueError("The charset must be the first element of the head")
    assets = Assets()
    assets.feed(html)
    assets.close()
    # Inline styles carry CSS custom properties and print layout. Scripts use exact hashes.
    rules = [
        "default-src 'none'", "base-uri 'none'", "object-src 'none'", "form-action 'none'",
        "script-src 'self'" + "".join(" " + token for token in sorted(set(assets.inline))),
        "script-src-attr 'none'", "style-src 'self' 'unsafe-inline'",
        "font-src 'self' data:", "img-src 'self' data: blob:", "connect-src 'self'",
        "media-src 'self' blob:", "worker-src 'self'",
        "frame-src https://www.youtube-nocookie.com https://open.spotify.com",
    ]
    meta = '<meta http-equiv="Content-Security-Policy" content="' + "; ".join(rules) + '">'
    if not assets.no_referrer:
        meta += '<meta name="referrer" content="strict-origin-when-cross-origin">'
    return (html[:charset.end()] + meta + html[charset.end():]).encode()


def shortcuts():
    """Standalone HTML redirects for predictable album URLs on static hosting."""
    result = {}
    for pl, folder in ((True, "albumy"), (False, "albums")):
        for slug, label in (("", "Muzyka" if pl else "Music"), ("niepodlegla", "Niepodległa"),
                            ("unbroken", "UNBROKEN"), ("quod-manet", "Quod Manet")):
            dest = "/" + (slug or "music") + ("/pl/" if pl else "/")
            name = folder + "/" + (slug + "/" if slug else "") + "index.html"
            language = "pl" if pl else "en"
            result[name] = (
                f'<!doctype html><html lang="{language}"><head><meta charset="utf-8">'
                '<meta name="viewport" content="width=device-width, initial-scale=1">'
                '<meta name="robots" content="noindex,follow">'
                f'<link rel="canonical" href="https://piotrlichwala.com{dest}">'
                f'<meta http-equiv="refresh" content="0; url={dest}">'
                f'<title>{label} · Veritas Humanum</title>'
                '<style>body{color-scheme:dark;background:#100f0c;padding:9vw;font:1.4rem Georgia,serif}'
                'a{color:#efd298}</style></head>'
                f'<body><a href="{dest}">{label} · Veritas Humanum</a></body></html>'
            ).encode()
    return result
