# Veritas Humanum · listening, source-based lessons and printable cards

This project builds a separate static candidate. It never updates Pages, DNS, the existing contact HTML or the live domain. The old release process in `tools/RELEASE.md` remains the fallback. The reviewed stage 3 catalogue supplies public listening metadata only.

## Reproduce from the repository root

Use an unmodified checkout, Python 3.10+, Node 24 and npm 11. The reference build used Node 24.24.0, npm 11.21.3 and Linux x64. Choose a new sibling destination. Installations, generated assets and caches belong outside this checkout. The first run needs access to the npm registry.

```sh
python3 -B tools/test-release.py
python3 -B tools/catalog/test.py
python3 -B tools/test-site.py
python3 -B tools/build-site.py --out ../veritas-13-1 --browser /absolute/path/to/chromium
python3 -B tools/build-site.py --verify ../veritas-13-1
python3 -m http.server 8000 --bind 127.0.0.1 --directory ../veritas-13-1
```

Start at /pl/ or /. Explore /music/pl/, /music/, /for-institutions/pl/ and /for-institutions/. Open /szukaj/, /search/, /utwory/polsko-trwaj/, /tracks/polsko-trwaj/, /contact/pl/ and /contact/. A local static server can serve /404.html directly. The browser suite also simulates a nested missing address with an HTTP 404 response. A generic Python server uses its built-in response at arbitrary missing addresses. Check the real server after a separately approved deployment.

Omit the browser argument for a build without interactive tests. Use the full command before handoff. The optional test runner opens a loopback server, blocks requests outside the test origin and never dispatches an email. The print stylesheet is served separately. Print each contact URL to A4 with browser headers and footers off. All guide details should appear without expanding them first.

## Control points

- `tools/release-files.tsv` pins every input. All files in this directory are source only. The old builder restores the reviewed fallback into a temporary directory.
- `migration/legacy-routes.json` maps original routes to a renderer, document language, retained IDs, redirects and event parameters. Existing dependencies and unmodified destinations are retained byte for byte. Twelve routes are rendered from Astro. The six home, music and institution entry points retain their old links and the two contact pages retain their metadata. Four participant routes render a bilingual pair of document tools. The sitemap preserves prior entries and includes every new canonical music route.
- `assets.mjs` consumes the named local photographs, icon and signature and generates sized WebP files, locally served Latin and Latin Extended fonts with licenses, separate stylesheets and a public search index. The full contact picture is requested on larger screens only after explicit Cinematic selection. Search results point to the bilingual recording pages. Their listening links open individual recordings on Spotify. No editorial data is imported.
- `src/styles/theme.css` has shared spacing, typography and accent rules. Use .world-surface with a reviewed data-world key. Some presets are reserved for future releases. Only existing public routes appear in the menus.
- A plain visit writes no preferences. After interaction, siteCinematicMode and siteReducedMotion share existing browser settings with legacy pages. The system motion preference wins. No tracker or external media player is included here.
- `migration/rendered.json` pins every generated filename and SHA-256 digest. Mismatches, output collisions, unexpected paths, missing anchors, duplicate canonical URLs, missing links, altered message subjects and sitemap drift stop packaging. The output directory appears only after verification.
- `--verify` checks the exact candidate against both manifests. It needs no npm installation. Leave the full checkout and all review material out of the deployment artifact.

## Reviewing a change

Copy this source directory to a disposable workspace outside the repository. Run the fallback builder there from the checkout using a new sibling destination and call prepare_music from tools/build-site.py on a new JSON path outside the checkout. This validates the catalog and passes the public releases and aliases to the renderer. In the disposable source copy set VH_INPUT to the absolute fallback directory and VH_CATALOG to the validated JSON path. Set ASTRO_TELEMETRY_DISABLED=1. Run npm ci --ignore-scripts, npm run check and npm run build. Review dist, test links, inspect the two languages and print output. Update individual rendered hashes only after review. Update the matching source checksums, including the hash of the rendered manifest, then reproduce the build from a clean checkout. Keep nonpublic evidence outside Git.

The browser suite covers simulated layouts, keyboard, touch, search, navigation, motion, denied storage, absent JavaScript and automated accessibility checks. Real devices, human assistive-technology testing and provider-side availability remain separate tests.

## Recording catalogue

- Keep the artist's existing release and recording IDs. Never derive published paths again when display titles change. Allocate one stable slug per recording in src/data/slugs.json. Album language paths live in src/data/music.ts. A single is represented by its recording. PL and EN are page languages.
- covers/ holds 640px WebP editions of the artist's artwork from the corresponding public HyperFollow pages. Each filename uses the matching release ID without rel-. Source links are in tools/catalog/music.json. Thumbnails are generated locally.
- src/data/people.json contains the reviewed subject and lesson relationships, bilingual context, and the reference for each fact. Each person appears once across editions. The pilot lesson and card have separate revision data in src/data/lesson.ts. The quiz keeps answers in memory until the visitor leaves. There are no accounts, scores in storage, or automatic enrolments.
- Keep all unpublished work outside this repository. src/data/media.json accepts only public media keyed by recording ID. Use the edition format below for approved lyrics. Indexing is a separate permission per section. For an authorised film supply approved=true, visibility=public and the reviewed YouTube watch URL. Two blocked track IDs require an explicit code review before any film can be added. Do not infer permissions from dates.
- src/scripts/match.ts and search.ts run locally. Queries are never sent to a server. The first inline query or opening the dialog loads /vh/music.json. The separate lyrics index is not requested when empty. Browser history temporarily restores the last view on Back. With scripts disabled use the complete directory and ordinary links.
- Tests in tests/music.mjs pin exact titles, aliases, numeric precision and an empty public lyrics index at this milestone. Test counts, indexes and route expectations should change together with reviewed content. tests/browser.mjs tests keyboard and touch targets, the quiz, clipboard, language alternates, Lite, Cinematic, no-JS navigation and accessibility. Always review real devices and externally hosted media before launch.

## Stage 6 entry points

- Home uses /pl/ and /. Keep #worlds and #manifesto. The PL link opens the public 1:53 film “Raport trwa” in YouTube. There is no player, local clip or autoplay. The English link leads to the subtitled film project. Do not substitute unpublished videos. Each search uses the same catalogue as the header, with no query in the URL. The inline list shows up to four matches, Enter follows the top suggestion and the arrow button shows the complete list.
- Album editions at /music/pl/ and /music/ are regular links without JS. With JS the selector changes the feature in place. The main action opens the edition. Stable album hashes carry the choice to the other language. Five listening guides in src/data/gallery.ts use the catalogue order. Niepodległa also has act anchors. Singles and public profiles remain in the A–Z directory.
- Quod Manet is an additional release page and search entry only. Its cover and announced date come from https://distrokid.com/hyperfollow/vibrosaw/quod-manet (checked 2026-12-18). Keep /quod-manet/ and /quod-manet/pl/ when reviewed recordings are added. At that point replace the manual entry and the two route wrappers with a single catalogue mapping, change the counts, and retest both languages. No automatic release or track import is scheduled.
- The institutional offer has four formats, links to records of presentations and a local enquiry draft. Draft fields are never sent to a backend or saved by the site. Opening the mail app is separate from sending. Print uses the public brief and omits draft fields. Timing for the classroom example is a proposal. Confirm language, licensing, dates and availability for each event.
- Fallback and production remain separate. This branch adds no publication workflow. Always test the exact merged output, including static copies of the old routes. A plain checkout serves the fallback until a reviewed build is deployed.

## Stage 7 verification and release notes

Use the generated directory as a unit. Publishing plain repository contents would bypass the replacement pages. No deploy, redirects at the HTTP server, subscription or data collection are enabled here.

### Event links

- Keep all 17 HTML aliases, including their meta refresh and fallback links. Test the same URLs with JavaScript disabled. The Sydney Witness Report and Record aliases have different destinations.
- Keep /events/sydney-2026/ as the archive and /events/sydney-2026/after/ as the QR landing page. The QR sheet and projection screen share assets/sydney-qr.svg. It encodes https://piotrlichwala.com/events/sydney-2026/after/ with a four-module border. The original Oświęcim QR encodes https://piotrlichwala.com/rap-ort/oswiecim/raport-swiadka/. Keep this special edition separate from the common creator.
- For each of /rap-ort/uczestnictwo/, /rap-ort/participation/, /rap-ort/raport-swiadka/generator/ and /rap-ort/witness-report/generator/, check both ?event=oswiecim20260525 and ?event=syd2026. Language changes preserve the event and common fragment. No code, unknown codes and duplicate parameters require an explicit choice. Changing the event clears the form. Enter synthetic values only.
- Download each PDF and JPG, print one sheet at actual size with browser headers off. Verify Oświęcim on 25 May 2026 and Polish Club Ashfield on 21 June 2026. Compare an unsigned report JPG before and after changing the signature and serial number. The pixels must be identical. Free text and custom venues remain visible. Review them before sharing. These commemorative exports are raster images inside a PDF or JPG, with a local reference number only.
- Neither archive currently has public entries. The builder stops if a manifest diverges from the empty state. Review publication permission, the rendered image, file metadata, accessible alternative and translation before adding a curated entry and updating that assertion. The legacy ZIPs contain readme files only and are absent from download actions. The legacy participant code is a navigation aid. A static site cannot protect confidential files with a client-side code. Never commit private files or secrets.
- For the physical check, scan the paper and both projection screens using a real Android handset and iPhone. Check readability from the back of a room, two-page spill, blocked storage, reopen and back, screen-reader prompts, and locally saved PDFs on both devices.

### Measurement

The dormant adapter is in src/scripts/measurement.ts. The browser suite sets a flag only on its loopback test instance, intercepts POST requests and rejects external traffic. Production is disabled. Neither URL parameters nor stored settings can turn it on. No dashboard keys, public counters, automatic link interception by third parties or hosted scripts are used.

The exact scope is the home, album hub, offer and three historical album pages in each language. The trial requires explicit permission per page at the footer and honours withdrawal, DNT and GPC. It measures the current page once after permission. The allowed event properties are pageview language, search_submit count band, search_select result type, outbound_listen service, mode_change mode and enquiry_start category. No lyrics event is active. An outbound click does not prove playback. Opening contact does not prove a message was sent. No page or interaction events are permitted on track, person, lesson, quiz, document, preview or participant routes. Real requests would expose transport information such as IP and browser headers to the collector.

Before production, the owner should review service costs, the private account and dashboard permissions, retention, data locations and processors, applicable notices and consent requirements including children, and how to withdraw consent. Finalise the notice and reporting scope. Use a separately approved test property and network inspection before changing the live switch. Check the Events API schema at https://plausible.io/docs/events-api and ensure the domain and allowed origins are correct. Confirm the test appears in the private dashboard, check referrer suppression and disallowed paths, remove the test traffic and verify that the dashboard is not shared. Leave collection off until these checks pass.

### Reversal

Retain the complete previous verified output and its corresponding source commit before any upload. Validate that output using the previous revision's tools/build-site.py --verify in a separate checkout. After an authorised switch, test both home URLs, a track, the sitemap, both QR destinations, one generator per event, search, contact and a nested 404. If a critical check fails, switch back to the intact previous output and repeat these checks. Avoid overlaying files from two builds. If the owner later enables analytics, disable it and verify zero collector requests when rolling back.

## Listening guide and lyrics

The guide at /sluchowiska/ and /audio-stories/ follows the fifteen Rap-Ort recording IDs in release order. Its bilingual listening prompts in src/data/chapters.ts are editorial material. Keep the invariant between track ID, chapter anchor and position. Both editions link to the same Polish recordings. Do not turn an external track opening into a play count. Speech synthesis is optional and restricted to local voices. The guide stores just the chapter ID after explicit opt-in. Clearing the checkbox deletes it.

Keep drafts, private files and working timecodes outside the repository. The current public lyrics index is intentionally empty. For a reviewed recording use an object keyed by its stable recording ID in src/data/media.json. The lyrics property must match src/data/edition.ts. A text-only example follows.

```json
{
  "approved": true,
  "version": "release-1",
  "language": "pl",
  "sections": [{
    "anchor": "zwrotka-1",
    "label": {"pl": "Zwrotka I", "en": "Verse I"},
    "searchable": false,
    "lines": [{"text": "…", "voice": "narrator"}]
  }]
}
```

Each section has its own indexing permission. A line can override the original language. Use quotation marks only for the quoted words and keep the artist's response on a separate line. The UI language never replaces the original words. Preserve anchors when correcting a typo.

For a cleared local master, explicitly add the audited input to this project's release inventory and a named copy step in assets.mjs. Supply lyrics.audio with src under /vh/audio/ ending in .mp3, durationMs equal to the catalogue, and sync set to false until alignment has been reviewed. With sync true give every section an endMs and every line a startMs. Optional line endMs creates a gap before the next line. All times are integer milliseconds measured from the start of that exact file. Advance version when a master or its timing changes. Saved playback is opt-in, local and scoped by recording, version and duration. It never starts audio on load.

Before accepting new public material, review the empty-index test and publication guards, validate rights, listen through the actual beginning, middle and end after seeking, and check missing audio, blocked storage, narrow screens and keyboard access. Regenerate the release inventory and rendered manifest only after reviewing those outputs.

## Stage 9 listening and education

- Visitors choose YouTube or Spotify. Pages send no request to either provider when they load. The official player appears only after selection. Use the provider's own Play control. Only one player is mounted per page. Direct links work without JavaScript. Before release, try the actual embeds over HTTPS with an origin referrer on iOS, Android and desktop, both signed out and signed in. Check regional restrictions and the direct fallback. The two follow actions are external profile links. Service-side counts, follows and playback are outside the site's measurement trial.
- 19 December 2026 catalog review. The 112 track targets come from the existing Spotify catalog and were cross-checked against the artist ID, edition and duration. src/data/youtube.json maps reviewed public playlist entries and singles to the same stable IDs. The two entries marked video (trk-s2-008, trk-dw-001) have a separate video label. trk-pc-001 stays Spotify-only until a matching official item can be confirmed. Keep trk-np-017 and trk-np-010 on distributor audio only. Do not add local masters or draft timecodes for album playback.
- /edukacja/ and /education/ index 17 people or families and their 24 recording relationships. Edit the short account and the first citation in people.json. Keep historical context, additional citations and commentary distinct in learning.json. The original Paderewski exercise uses lesson.ts. Alternate recordings have their own prompts in learning.ts. Preserve card IDs and numbers. Update the bilingual revision and review date together. Validate answers, feedback, spellings, disputed points and source links before publishing edits. The source date records editorial review.
- qr.json holds square bit matrices for the exact HTTPS primary link, with a four-module quiet zone. To update one, render the URL with a QR encoder, correction M and border 4, serialize its matrix as rows of 0/1 strings and decode the printed result independently. QR links and sources work independently of site publication.
- Getting all three answers right reveals the front, back and print controls. The browser stores only an identifier and revision after an explicit action (vh:history:card:<card>). The exercise has no server record or account. Changing devices, clearing storage or private browsing may remove the collection. Removing a saved card is possible in the lesson and collection. These cards support reading sources. They confer no certification or ranking.
- Static tests check recording links, no initial iframes, chapter and language pairs. The local browser tests simulate provider responses, including a service switch without audio requests. They also cover corrected answers, a saved card across PL/EN, filters and removal. Print a blank sheet and a two-sided card on A4 at 100% without the browser's running headers. Verify the QR and sources. No hosting configuration is changed by this build.
## Stage 10 · Cinematic and Lite

- The two stable routes are /swiaty/ and /worlds/. Direct links preserve the world in the fragment. Every card has a permanent key. The section uses the same six cover images and the reviewed recording IDs. The last two entries are editorial prologues for future work, with no fabricated audio or release dates. Their illustrations are symbolic. Sources and teaching content remain separate.
- The circulated site defaults to Lite. Only a listener's explicit choice stores siteCinematicMode or siteReducedMotion. In the static review file the first screen now opens in Lite. The motion button, system setting and Lite still work. A refused storage permission affects persistence only. Never trigger audio or video on entry, when the tour advances, or when opening the cover.
- assets.mjs derives small covers, stills and large scenes only from approved repository images. src/scripts/scene.ts controls loading. TypeScript compiles projector.ts to a self-contained browser module. The renderer is requested on demand, has one animation loop and no runtime dependencies. Lite never requests the projector, the Cinematic stylesheet or the large scene on its own. Changing back removes active layers. Reduced motion keeps the selected finish with no moving effects. Small or constrained devices have a reduced drawing budget. When visible, frame timing adjusts the canvas resolution and cadence. These settings are targets and do not guarantee a frame rate.
- Use the frame strip, left and right buttons, horizontal swipe or arrow keys. Home and End work inside the strip. The 12-second tour is optional. Moving away, changing slides, opening a dialog or hiding the tab stops the tour. Fullscreen uses a dedicated page layout if native fullscreen is unavailable. Escape exits the artwork detail view or the full-screen layout. The browser may consume the first Escape in native full screen.
- The gallery has direct links for the five track lists, the Quod Manet release, and the previously published literary project. Artwork detail zoom uses the clicked or tapped point. The listening controls belong to the linked recording pages. Do not merge music editions or map unreleased videos to the animation layer.
- Release checks include the browser suite in both languages. Also verify gestures, OS motion settings, focus return, fullscreen exit, browser history, and protected video playback on physical devices before public rollout. The release inventory and integrity manifest must match the exact output of the isolated build.

## Stage 11 · Site audit

The development build remains separate from the live domain. This branch changes the reviewed legacy headers and the source sitemap as well as the Astro renderer. Use the release command at the top of this document with a fresh output directory. Deploying a raw repository checkout would miss the generated routes.

- The sitemap contains 319 documents including eight self-canonical public archive and journey pages. Keep redirects, the 404, QR support pages, document generators and noindex material out of it. The release audit validates title and description uniqueness, the H1, alternates including self and x-default, the canonical URL, structured data and social image paths. The three English-only background pages point to themselves. Do not add an unrelated Polish alternate.
- Run Python Playwright with installed engine binaries for the touch and keyboard smoke tests. From the repository root use "python3 -B tools/site/tests/devices.py ../release webkit", then firefox and chromium. An optional --executable selects an existing engine binary. Use a new browser profile. These tests serve the release on loopback and intercept external frame requests. The automated release additionally checks the Lite transfer budgets on a 390 px viewport, retry after a blocked frame and focus return.
- Font licenses are copied with each release. The two Extended-A subsets in fonts are derived from the locked font packages. Rebuild them with fonts/subset.py only when updating typefaces. The original Latin and extended fonts remain available as fallbacks. The smaller WebP tiles are for cards. Opening the gallery still uses the reviewed art.
- YouTube loads through youtube-nocookie after an explicit selection. The iframe sends the origin as its cross-site referrer. Spotify can offer a preview. Loading the frame does not establish that playback has started. External links, the retry button and the original service URLs stay available. Media controls have no view-count or subscription automation. Local file previews send YouTube directly to its site.
- Check the actual HTTPS candidate on a physical iPhone and Android handset before launch. From the track and album, choose each service, press play once, verify the playhead advances, switch, pause, rotate the screen and close. Confirm the previous player is silent. Inspect a privacy-restricted profile and try the external fallback. Do not mark a provider as playing based on an iframe load event or catalog metadata alone.
- The archived Sydney listing now uses the organizer's Eventbrite entry. The Inka source and QR use the verified IPN hostname without www. Keep the existing archival source references if an automated checker cannot confirm them. Review content before changing any source. The historical A4 worksheet uses responsive CSS on screens and the original print layout.


## Stage 13.1 · Artist and historical albums

- Review /authorial-profile/pl/, /rap-ort/pl/ and /sztab/pl/. Remove the last pl/ for English. These six routes retain their public addresses and use the same header, search, language links and preferences as the music catalogue.
- The artist page uses the approved signature and writing desk. The compact and long biographies remain selectable without clipboard permission. Review both biographies before publication.
- Rap-Ort links the fifteen album recordings to the corresponding chapters in the listening guide. The film journey and the material for audiences after a screening have their own routes.
- The two SZTAB volumes have 27 and 14 songs. Their index starts with both volumes visible. A track list shortcut selects a single album. Selecting a different cover updates the text and the stage. The separate film version of Zo stays outside the 41 album tracks.
- The gold mark in covers/vh-emblem.webp is the 192 px transparent export of the owner's crest. Keep the original outline and detail. The browser shares this one derivative between the header and footer.
- Sleeve.astro keeps the cover over a partially visible disc. Cinematic adds motion at the viewer's request. Lite, reduced motion and the pause control keep the same core content and layout. No additional analytics or remote media requests are required by the six entrances.

## Stage 13.2

The homepage grid and the bilingual world chooser use WorldCards.astro and WorldStrip.astro. Both use the order and keys in src/data/worlds.ts. Keep existing fragments stable for shared links. A project without a cover uses the book layout. Entries without recordings remain readable.

- Lite shows a still frame, a jacket and eight small scene thumbnails. Larger images load when the collection opens or enters the viewport.
- Cinematic loads transitions.css together with cinematic.css. Each project has its own wipe on the background plate. The main record animation and camera remain independent. Economy rendering and reduced motion skip these wipes.
- On /swiaty/ or /worlds/ use the grid control, then the arrow keys, Home, End, Enter or Escape. Check the selected card and focus after closing. Switching to Lite during a transition must clear all previous plates and light effects.

## Stage 13.6 · Teacher studio

The two directories /pracownia/ and /classroom/ link to paired lesson plans using the stable person keys. Entry points include the Academy, profiles, the archive, the school programme and site search. The studio has no student accounts, analytics or new storage keys.

1. To add a lesson, review the relationship in people.json, chronology, photo, citation, QR and the first approved recording. Complete the bilingual listening and final prompts in studio.ts and rerun the route, media, print, link and browser tests. The worksheet and the presentation use the same ordering exercise. Public album versions remain the only listening targets in this module.
2. Open a plan, select 15 or 45 minutes and use the separate student and teacher print buttons. Browser print without a choice includes both pages. Test on A4 at 100 percent with browser page headers and footers off. The QR resolves directly to the first source. Long source names and translated text must fit with the answer lines intact.
3. Project the five steps with next, previous, arrow keys, a swipe or the progress controls. The optional step timer pauses when the page is hidden. Changing step resets it and stops the embedded player. External services and off-site tabs are outside the timer's control. The clock never advances the lesson. Opening a new presentation clears the previous answers. Use the silent title option for restricted media or whenever the group needs it.
4. Before public release, review the historical and age suitability of each class with an educator, test the actual projector and the physical phones, test music services on HTTPS and check the printed QR codes. Viewing a service frame is not proof that playback started. No live configuration was changed for this review.

## 13.7 · Release candidate

This is an isolated candidate. Read tools/RELEASE.md before preparing a release. The --rehearse option verifies the extracted bytes of the ZIP against the exact build and checks representative responses on 127.0.0.1, including one nested missing path. Only --live reaches the production origin.

The directory groups the eight project destinations alongside listening, education and private browser storage. The scene uses a short trailing delay when replacing an existing world plate. A failed load returns to the selected world's small image. The camera, record and light effects suspend under a player, search or open menu. Covers are independent of the canvas budget. A fresh visitor remains in Lite. Analytics transport is excluded from the initial module and is only loaded for the isolated loopback trial.

Run tests/browser.mjs on the complete built directory containing the original public assets. The suite includes menu focus and axe checks, a rapid world sequence, simulated missing artwork, camera motion, a pinned player and restoration of the selected mode. Third-party playback in these tests uses intercepted responses. Authorise a live release separately after checking real-device audio and content.
