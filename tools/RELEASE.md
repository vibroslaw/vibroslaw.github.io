# Veritas Humanum 2027 · candidate 13.7

## Which tree goes where

The development branch is **codex/veritas-2027-etap-13-7**. It contains tools and source material. Never publish the root of that branch. The static build has its own CNAME, .nojekyll, localized pages and legacy files. Its only deployment candidate is the exact checked output of the commands below. None of them publish.

Use a fresh checkout, Python 3.10+, Linux x64, Node 24.24.0 and npm 11.21.3. The pinned npm packages are installed in a temporary directory. Check any changed inventory or rendered digest before accepting it. Do not build into this repository.

~~~sh
python3 -B tools/test-release.py
python3 -B tools/catalog/test.py
python3 -B tools/test-site.py
python3 -B tools/build-site.py --out ../vh137 --browser /absolute/path/to/chromium
python3 -B tools/build-site.py --verify ../vh137
python3 -B tools/site/launch.py ../vh137 --pack ../Veritas_2027_Release_13_7.zip
python3 -B tools/site/launch.py ../vh137 --check-zip ../Veritas_2027_Release_13_7.zip
python3 -B tools/site/launch.py ../vh137 --rehearse ../Veritas_2027_Release_13_7.zip
~~~

The ZIP opens at the web root. Preserve the hidden .nojekyll file. A fresh extraction can be verified with the same --verify argument. Archive compression may differ across zlib versions. Compare extracted files against the reviewed manifest even when a trusted archive hash matches.

The compiled pages have two integrity checks. The first pins the renderer and original pages before the per-document policy is applied. The second covers delivery bytes, including the policy and the eight static HTML shortcuts. All other files retain the reviewed digests. The no-referrer setting is preserved on isolated documents. Live analytics stays off. Do not activate an endpoint without reviewing the consent UI, coverage and the connection policy together.

## Checks specific to 13.7

* Verify that the current source still matches the backup before the release decision. Keep a copy of the previous serving artifact outside the upload folder.
* Check keyboard focus in the PL and EN navigation. Open a classroom lesson and the local library. Switch through all eight album worlds. In Cinematic open the menu, search and each music service. Check the paused background, close the overlay and confirm that the user's motion preference survives.
* Test the new origin in a private window and a regular tab containing earlier site data. A new visitor should start in Lite. Ensure previously saved cards, lessons and tracks are still available on the same origin.
* Keep the Polish opener Raport trwa. Check the album recording of Polsko, trwaj and keep its unpublished video out of the release. Reconfirm the Quod Manet release link and date on launch day. The release contains no unapproved lyrics. Teaching materials need editorial approval before a school campaign.
* Treat a missing primary recording, unintended disclosure, a changed domain, a broken language route or a probe mismatch as a reason to suspend the announcement and inspect the deployed artifact.

## Promotion rehearsal

1. Record the serving source, directory, current successful deployment SHA, custom domain and HTTPS setting in Settings → Pages. The preparation baseline was main at 40757214647ea4376bc525c54cb42f079b7786f3. Recheck before switching. If it has moved, review the differences and capture a new backup first.
2. Test the exact artifact on an isolated HTTPS preview if available. Check a physical iPhone with Safari and Android with Chrome. On desktop, check keyboard navigation and 200% zoom. Test PL and EN search, one album, both modes, the lesson, one document and a nested missing URL. Confirm no sound until asked. Check play, elapsed time, pause, switch, close and external playback for YouTube and Spotify. Record whether Spotify offers a preview. A thumbnail, frame load event or service metadata is insufficient. Keep an owner present for the final origin check.
3. Only after an explicit launch decision, use the verified artifact as the publishing source. For branch publishing select the static release branch at /(root) in Settings → Pages. For a workflow use the validated output as the Pages artifact. Keep the previous method and source recorded. Never merge a tools checkout onto the public root. Keep DNS and the custom domain unchanged.
4. After a successful deployment run the read-only comparison below using the same candidate directory. It requests only a list of known public URLs over HTTPS, checks the exact response and status, including 404, and never follows redirects. Check media on the real origin. Open the new site in a fresh browser and in a returning session. A mixed version during cache propagation requires a fresh check after Pages has completed the update.

~~~sh
python3 -B tools/site/launch.py ../vh137 --live
~~~

5. If routes, playback or the origin remain broken or any unauthorized content appears, pause the announcement. Restore the previously recorded serving source and directory. For a workflow restore the last successful artifact. Use the preserved branch backup/przed-modernizacja-2027-4075721 only when it still matches the recorded serving baseline. The backup ZIP contains original project files and is for restoration of that source. Do not overlay it on the new output. Verify both home pages, contact, music, sitemap, robots, HTTPS and the previously working listening route. No force push, DNS edit or deletion is needed.
6. After approval check Search Console, the sitemap, canonical addresses and real traffic. Never route the public sitemap to a preview.

Official references
- [Publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
- [Pages artifacts](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
- [Document policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP)
- [YouTube](https://developers.google.com/youtube/terms/required-minimum-functionality)
- [Spotify](https://developer.spotify.com/documentation/embeds)

## Fallback builder

tools/prepare-release.py checks the earlier static input tree only. It is called internally. It does not produce the 2027 release. Keep archival downloads and private materials under their existing review rules.
