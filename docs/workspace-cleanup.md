# Workspace/package cleanup — 2026-12-03

User approved committing/pushing the current Urban state and removing temporary
clutter. University scale is accepted as-is: original pixels, Scale 1; no further
resize is pending.

## Removed

- Root `_codex_delete_test.tmp` and terrain `_write_test.tmp`: both contained only
  `test`; the latter was unnecessarily included in game packages.
- Root `build-test.log` and `make-output.log`: obsolete local build output.
- Empty local `build-temp/{bin,obj}`, `build-temp` and `tmp` directories.

Copies of the four removed files remain outside the repository in workspace
`.tmp/urban-cleanup/removed/`; Git history also retains the committed versions.

## Prevent recurrence / package contamination

`.gitignore` now covers local validation/utility build directories, empty scratch
roots, root-level logs, Python bytecode caches and generated hash-suffixed map
archives. It deliberately does not ignore all artwork or all validation logs.

Windows, Linux and macOS package scripts now call `tools/package_mod_data.py`
instead of recursively copying every local file under `mods`. The helper copies
only Git-indexed mod files, using their current working-tree bytes (not stale HEAD
contents). Registered maps, development fixtures, supplied art and explicitly
versioned historical maps remain included. Engine common data is left intact.

A Git checkout and clean destination mod directories are required. Missing tracked
files, source/destination overlap or stale destination mods fail before copying;
there is no destructive cleanup and no copy-everything fallback. Rebuild a failed
package in a clean staging directory. Add intended new runtime assets to Git before
packaging. Source archives without a Git index are not supported by this helper.

## Preserved intentionally

- Original/supplied artwork, models, unfinished unrelated art studies and test tools.
- Existing `.art-validation` and `.construction-utility` caches: several review
  tools still refer to their data/binaries. Ignored, not blindly deleted or moved.
- All 1,275 local historical map archives in their engine search locations, for
  replay compatibility; about 9.28 GB of unversioned archives no longer enters a
  local package by accident. Existing source/review archives remain available.
- Protected local Nod Conyard modification; no changes to gameplay or runtime art.

## Checks

Five isolated packaging tests pass (working-tree replacement, filenames with
spaces, retained versioned maps, excluded local history/scratch, engine common,
missing input, no-Git input, destination safety and all three entry points).
All three shell scripts pass `bash -n`. A real local data-only staging copy contains
exactly 11,126 indexed mod files (610,016,906 bytes), byte-verified against sources.
The protected original is unchanged. Tests and manifest validation run in Linux CI.

No installer/release was built or published, no deployment, and no user process was
stopped. This is a conservative cleanup, not deletion of all untracked files or a
claim that every unused supplied source asset has been removed.
