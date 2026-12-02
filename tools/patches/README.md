# Local isometric engine extension

`urban-garrison-exit-control.patch` follows `garrison-blocked-exit.patch`.
It fixes AS unloading resetting the visible unit position back inside its building,
and makes immediate unload orders interrupt prior activities. The new
`RetryBlockedUnload` setting defaults off; Urban civilian rules opt in so blocked
exits retain and retry the request. This is a targeted legacy garrison bug fix,
not a change to speed/damage multipliers. `test_urban_garrison_exit.py` checks patch
round-trip persistence; `UrbanOccupationProbe` verifies UI evacuation, blocked-exit
retry, correct physical exit position and subsequent walking in the real engine.

The generated `engine/` directory is ignored by Git. This checkpoint includes
`isometric-selection-decoration.patch` to preserve the local modular engine changes
alongside the mod code: selection geometry, sprite construction/preview behavior,
placement passability, production presentation, and the support-power/launch-URI
crash fixes. The patch also carries their engine regression tests.

The existing filename is retained because all three CI jobs already apply it.
It is a complete source delta against the pinned engine below, not a second patch
that must be stacked on top of the old selection-only version.

Base engine: `2dfb43c864804ede5efca9e31f7add52f7233aa3` (same source tree as
`484afea27c973b843edc09346b2bd0110370057e`).

The Continuous Integration workflow now fetches the engine and applies this patch
before building in all three jobs (.NET, Mono and Windows). A reverse check skips
an already-applied patch; an incompatible or partially applied patch fails the job
instead of overwriting local changes. See `docs/ci-engine-patch-fix.md`.

Windows `make.ps1 all` / `check` prepares the complete patch stack before compiling
both an existing and a newly downloaded engine. PowerShell and shell preparation
share the ordered list in `tools/engine-patches.txt`. Git for Windows must be on PATH.
Repeated preparation is a no-op; conflicting local source aborts before compilation.

This fixes the local `IReplayMapProvider` build failure caused by a mod using the
portable replay API while the generated engine still lacked its patch. The actual
`Game/engine` and mod were rebuilt together in Release successfully. Regression
coverage: `python tools/test_windows_engine_patches.py -v` (fresh engine, paths with
spaces, repeated preparation, and preserving conflicting local edits).

For manual builds outside `make.ps1`, run from the Game repository root **before building**:

```sh
sh tools/prepare-engine-patches.sh
```

The current working engine already contains this patch. To check that case:

```sh
git apply --reverse --check --ignore-space-change tools/patches/isometric-selection-decoration.patch
```

Do not reapply it or automatically overwrite an independently modified engine.

## Portable replay maps (local follow-up)

`portable-replay-maps.patch` is applied after the existing selection and legacy-map
patches by `tools/prepare-engine-patches.sh`. It adds optional embedded map data,
mod-provided recovery hooks and missing-map replay-browser support. Rebuild the
engine and mods together; installing only the new CA DLL into an old engine is
not supported. See `docs/portable-replay-maps.md`.

## Additional v0.97.4 corrections

- `stable-generated-map-folder.patch`: version stamping must preserve the stable
  generated-map directory used by tournament hosting and clients.
- `appimage-link-registration.patch`: opt-in user-local `ymca://` desktop handler;
  the package builder also installs `packaging/linux/register-links.sh`.
- `map-cache-local-priority.patch`: delayed repository responses cannot replace a
  locally installed map. Remote metadata is committed atomically before callbacks.

## Tournament post-game statistics window

`tournament-postgame-replay.patch` publishes the final replay independently of the
configured post-game shutdown delay and lets ExitOnGameOver dedicated processes
exit after their server thread has completed cleanup. The tournament bot uses a
180-second statistics window while processing results promptly. Rebuild the
engine/host together; see `docs/tournament-web-and-postgame.md` for native evidence.

## Rock occlusion rendering

`rock-silhouette-model.patch` exposes the existing resource drawing pass for the
mod's occlusion-aware subclass and permits shadow-free voxel silhouette copies.
Normal model rendering is unchanged. The shared patch list includes this extension
for Windows and shell builds; rebuild engine and mod together. See
`docs/modular/rock-occlusion.md` for native validation and scope.

## Selection-frame zoom preference

`selection-box-zoom.patch` adds a persisted client-side zoom cutoff, optional Display
settings slider binding/reset, and guards both rectangular and isometric selection
frame rendering. Health bars and selection behavior are unchanged. The shared patch
list includes it for normal Windows/shell builds. See `docs/modular/selection-box-zoom.md`.

The preparation script applies all patches and rejects incompatible local source.
The complete stack has been checked against the pinned engine, including repeat
application detection. See `docs/release-0.97.4-validation.md` for test evidence.

## Current development (Game only)

`handcrafted-map-geometry.patch` adds optional flat logical `CellBounds` and
persistent `BaseTerrainOverrides`. These preserve the original maps' logical
neighbours and terrain semantics while rendering the new tileset. Ordinary maps
retain their existing bounds and serialized metadata. Gameplay clamps/edges
respect the logical rectangle; viewport clamps still use its projected enclosure.
See `docs/handcrafted-layout-conversion.md` for native acceptance evidence.

`hidden-development-maps.patch` also excludes archived development fixtures from
random initial-map selection. See `docs/development-map-visibility.md`.

`terrain-lighting-batch.patch` adds scoped, nested light-notification batching and
transient tint reuse during dispatch. Tiberium reveal updates use this render-only
path to avoid the multi-second full-map reveal stall. See `docs/map-reveal-stutter.md`.

`missile-physical-height.patch` adds an opt-in local-terrain cruise reference to
common Missile (default off for other mods) and corrects explicit lookahead to use
physical world altitude instead of a fixed 512 units per logical step. CA uses the
relative reference without granting ordinary missiles a firing-position exemption.
See `docs/missile-height-policy.md` for native and patch-idempotence checks.

These changes belong to Game development, not Game-master until an approved release.
