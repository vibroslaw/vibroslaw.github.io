# Music catalogue · stage 3

These are publicly available release facts for VIBROSŁAW. This directory is source-only. The static release stays unchanged. Running the checks does not publish anything.

From the root of a clean checkout with Python 3.10 or newer, run

    python3 -B tools/catalog/test.py
    python3 -B tools/catalog/check.py
    python3 -B tools/catalog/check.py --out ../vh-listening-preview.json
    python3 -B tools/test-release.py
    python3 -B tools/prepare-release.py

Choose a new JSON file outside the checkout. The export has no local page links until those pages exist. Listening URLs go directly to the individual Spotify track. The optional Polish description is an editorial draft.

## Records

- A release holds the public HyperFollow URL, date, provider album identifier and track count. Keep the original spelling. A display variant can be an alias.
- A recording represents a particular performance or mix. It owns a permanent internal key, public track identifier and provider time in milliseconds. Its key stays fixed when the album is reordered. A provider identifier alone does not prove equivalent audio across releases.
- An entry joins a release and position to a recording. A reissue can point to an existing recording after verification. Do not join records by title alone.
- Titles use the distributor spelling. The other provider's spelling may also appear in the aliases. Accents remain in labels. The normalised terms are for matching only.
- A content label indicates a known warning on an album listing. A missing label does not establish suitability for schools.

## Updates

Use only reviewed public metadata. Keep working notes, rights records, unannounced content and assets outside this repository. Check the distributor release against the performer, provider album ID, track order, track IDs and versions. Do not infer consent from a release date. Review future language, school and media data separately. To withdraw an entry, remove its connections, repair affected counts and remove unreferenced records.

Validate source files individually, update the corresponding source checksums in tools/release-files.tsv after review, and run both sets of tests. Update baseline counts only for an intentional change. The manifest is a review record. Changes to it require the same scrutiny as code. This build has no access to an editorial database or publishing credentials.
