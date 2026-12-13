# Reviewed static build

Use a clean checkout and Python 3.10 or newer. No deployment runs here. The current Pages job is separate. Keep sensitive material outside this public repository, including drafts and consent evidence.

## Local review

Run from the repository root. Choose a new destination outside the checkout.

```sh
python3 tools/test-release.py
python3 tools/prepare-release.py
python3 tools/prepare-release.py --out ../veritas-candidate
python3 tools/prepare-release.py --verify ../veritas-candidate
```

The last command compares all output names and bytes with the reviewed manifest. Run it again after any handoff and before an approved deployment. Never upload the repository root as the new artifact. Existing directories are never overwritten.

## Changing the inventory

Each row of `tools/release-files.tsv` is a role, SHA-256 and a relative path, separated by tabs. The initial baseline is commit be3372949f648a5fa6d3ab02e1a898731703cd99 with the stage 2 cleanup.

- `carry` keeps an existing public file at its existing address. It records continuity only. It grants no new license or endorsement.
- `source` keeps an engineering file out of the candidate. Nothing sensitive belongs in the source repository.
- `reviewed` is for individually reviewed additions and replacements. Record source, authorization, permitted uses, languages and expiry privately. Review the actual file before changing a row. Remove a withdrawn file and its references from every generated surface.
- The four release control files are excluded by the program. Review changes to the program and manifest as code. Do not regenerate the entire list to silence a failure. Check one file with `sha256sum path/to/file` or `shasum -a 256 path/to/file`.

An unknown path, changed digest, prohibited file type, missing dependency or symbolic link stops this build. Audio, video and new archives require a separate policy review. The two legacy ZIP addresses retain their original bytes only for compatibility. No download button points to them.

## Reverting

Restore a selected path from the baseline on a separate review branch using `git restore --source=be3372949f648a5fa6d3ab02e1a898731703cd99 -- path/to/file`. Review the specific manifest row and repeat the route, QR, browser and print checks before accepting it. Keep the existing Pages configuration and DNS unchanged until the reviewed build is adopted.
