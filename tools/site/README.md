# Veritas Humanum · bilingual pilot

This project builds a separate static candidate. It never updates Pages, DNS, the existing contact HTML or the live domain. The old release process in `tools/RELEASE.md` remains the fallback. The reviewed stage 3 catalogue supplies public listening metadata only.

## Reproduce from the repository root

Use an unmodified checkout, Python 3.10+, Node 24 and npm 11. The reference build used Node 24.24.0, npm 11.21.3 and Linux x64. Choose a new sibling destination. Installations, generated assets and caches belong outside this checkout. The first run needs access to the npm registry.

```sh
python3 -B tools/test-release.py
python3 -B tools/catalog/test.py
python3 -B tools/test-site.py
python3 -B tools/build-site.py --out ../veritas-4 --browser /absolute/path/to/chromium
python3 -B tools/build-site.py --verify ../veritas-4
python3 -m http.server 8000 --bind 127.0.0.1 --directory ../veritas-4
```

Open /contact/pl/ and /contact/. A local static server can serve /404.html directly. The browser suite also simulates a nested missing address with an HTTP 404 response. A generic Python server uses its built-in response at arbitrary missing addresses. Check the real server after a separately approved deployment.

Omit the browser argument for a build without interactive tests. Use the full command before handoff. The optional test runner opens a loopback server, blocks requests outside the test origin and never dispatches an email. The print stylesheet is served separately. Print each contact URL to A4 with browser headers and footers off. All guide details should appear without expanding them first.

## Control points

- `tools/release-files.tsv` pins every input. All files in this directory are source only. The old builder restores the reviewed fallback into a temporary directory.
- `migration/legacy-routes.json` maps original routes to a renderer, document language, retained IDs, redirects and event parameters. Existing dependencies and unmodified destinations are retained byte for byte. Only the two contacts change owner. Each is rendered from Contact.astro.
- `assets.mjs` consumes the named local photographs, icon and signature and generates sized WebP files, locally served Latin and Latin Extended fonts with licenses, separate stylesheets and a public search index. The full contact picture is requested on larger screens only after explicit Cinematic selection. Music searches open an existing track directly on Spotify. No unreleased entries, editorial workflow or song text is imported.
- `src/styles/theme.css` has shared spacing, typography and accent rules. Use .world-surface with a reviewed data-world key. Some presets are reserved for future releases. Only existing public routes appear in the menus.
- A plain visit writes no preferences. After interaction, siteCinematicMode and siteReducedMotion share existing browser settings with legacy pages. The system motion preference wins. No tracker or external media player is included here.
- `migration/rendered.json` pins every generated filename and SHA-256 digest. Mismatches, output collisions, unexpected paths, missing anchors, duplicate canonical URLs, missing links, altered message subjects and sitemap drift stop packaging. The output directory appears only after verification.
- `--verify` checks the exact candidate against both manifests. It needs no npm installation. Leave the full checkout and all review material out of the deployment artifact.

## Reviewing a change

Copy this source directory to a disposable workspace outside the repository. Run the fallback builder there from the checkout using a new sibling destination and run the catalogue validator with --out to a separate JSON file. In the disposable source copy set VH_INPUT to the absolute fallback directory and VH_CATALOG to the validated JSON path. Set ASTRO_TELEMETRY_DISABLED=1. Run npm ci --ignore-scripts, npm run check and npm run build. Review dist, test links, inspect the two languages and print output. Update individual rendered hashes only after review. Update the matching source checksums, including the hash of the rendered manifest, then reproduce the build from a clean checkout. Keep nonpublic evidence outside Git.

The browser suite covers simulated layouts, keyboard, touch, search, navigation, motion, denied storage, absent JavaScript and automated accessibility checks. Real devices, human assistive-technology testing and provider-side availability remain separate tests.
