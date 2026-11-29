# Urban city development tools

These tools maintain the **shared seed-based city planner**, embedded into the
regular in-game **Urban preset (2–16 players)**, alongside the fixed composition
and occupation fixtures. See `../../docs/urban-runtime-generation.md` for the
player workflow, kit/build maintenance and native UI acceptance. The offline
review commands below remain available to developers. The earlier dense-block
montage remains unchanged in `art-source/urban-warfare/road-core/`.

## Current building coverage

The catalog now includes **70 building/compound motifs, 16 landscape/detail sites,
two river boats and four ground donors** (120 cuts total, through batch29).
All 99 source-folder images are accounted for by usable components or terrain samples;
this does not pretend that clipped parent scenes have become complete buildings. Urban residual bays receive native-size landscape sites on
continuous paved courtyard circulation, not unassigned snow. The landscape sites
have conservative occupied footprints and connected external alley access. Their
exposed plinth sides are masked off at reviewed source-surface edges; originals and
building pixels stay unchanged. The rejected cropped bed is withdrawn. Nine small motifs include gardens, service plots, play/seating corners, fountains,
picnic furniture and winter shrubs. Ground modules remain complete; trees may extend
above their 128x64 diamond. Bounded repairs and donor masks retain original pixels.
Both exporters draw asphalt alleys, cleared waterfront approaches and patchy winter
ground. Ground chunks sort below the full map depth range so water cannot occlude
quay faces. `prepare-city-assets` also creates the tight-footprint Urban Water template
4501; the shared 1050 marker is untouched. See the review log for successive native
shoreline/city checks. Tests reject unassigned urban cells and empty
3x3 squares relabeled as lanes. See `../../docs/urban-city-review-log.md` for native
before/after evidence and remaining gameplay/footprint limitations.
Review export JSON reports `buildingCoverage` (available/used/missing and per-family
counts), separately from reflected sprite variants. `landscapeCoverage` separately
reports usage/missing/counts for the seven large landscape motifs (including one industrial standing wall). Planner tests require all motifs
on each tested 8/9/12/16-player map, not just across a union of seeds. Smaller maps
remain spatially constrained. New compound art is native-size and source-preserving;
attached yard pixels do not imply walkable yards or new occupation gameplay.

## Access, longer-play and replay checks

All 70 building grids have been visually screened; 31 have explicit base polygons.
The remaining grids are retained conservatively, not claimed as measured hidden walls.
Recent anchor/footprint corrections left every cutout PNG byte-identical. Run
`npx tsx ReviewCityFoundations.ts --all` for normal/reflected overlays and the audit.

Generated diagnostic archives include four disjoint alley/entrance probes. Both native
planned paths and actual unit locations must remain inside `CorridorCells` on the round
trip. `NativeAcceptance` reads the diagnostic manifest and waits for these checks too;
public archives never contain the probes or manifest.

```sh
npm run native-test -- --soak --soak-ticks 15000 --generated ../../mods/ca/maps/urban-generated-8-00000001.oramap
npm run replay-test -- ../../art-source/urban-warfare/generated/native/urban-soak-15000-8-00000001-acceptance.json
```

`--soak-ticks` accepts 1000–30000 in multiples of 500 (default 3000). Long runs require
actual harvesting/combat. Successful recording exits gracefully after the screenshot
is fully written, so the replay footer and embedded map are finalized. Replay checks
require the same engine/mod build and retained recorded fixture, but install **no map**
into the fresh game support directory: native embedded-map restoration must succeed.
All 500-tick per-player economy/combat/win-state samples are compared. Playback uses
an accelerated replay clock and is not a performance benchmark.

Current evidence covers a ten-minute eight-bot segment, a 7500-tick sixteen-bot
stress segment and matching replays; two live clients match 30 sync snapshots;
8P/16P cold saves restore occupation and an in-flight interior encounter. This is
not final balance or guaranteed frame rate. Stock reconnect is unsupported. Measurements,
rejected runs and remaining work are in `../../docs/urban-city-review-log.md`.

## Gameplay and persistence

Ordinary houses now support six urban infantry, normal outward weapons, temporary
ownership/roof flags and UI unload; bank/oil interiors retain their separate combat.
Bots recruit/use map-local urban infantry. Bank neighborhood bonus is configurable:
$25 base plus $1/tagged nearby building with >=50% HP, capped at +$25, every 5s.
Oil artwork variants replace paired objectives, retaining $20/$30 on each bank.

```sh
npm run save-load-test -- ../../mods/ca/maps/urban-generated-8-00000001.oramap
npm run native-test -- --generated ../../mods/ca/development-maps/urban-generated-8-00000001-lab.oramap --focus village-log-house-shed
```

Successful Urban saves retain an exact archive in `maps/ca/saved-generated`, loaded
as **Unknown** classification: available for save restoration, hidden from map choosers.
Replay/save archive entry limit is bounded at 1024 (valid 16P exports exceed 256),
with unchanged 64 MiB expanded-size, safe-name and UID validation.
`--profile` on a soak enables the engine's long-tick profiler; profile timings are
instrumented and must not replace ordinary performance measurements.

## Reproduce

Run from this directory with Node.js 20.20+:

```sh
npm ci
npm run type-check
npm run preview
npm run native-map
npm run prepare-city-assets
npm run generate-city -- 1 8
npm run generate-city -- 42 12
npm test
npm audit
```

First regenerate the source cutouts from the Game root if catalog inputs changed:

```sh
python tools/prepare_urban_source_cuts.py
python -m unittest discover -s tools -p test_urban_source_cuts.py
```

Python requires Pillow. Generated output:
`art-source/urban-warfare/river-study/urban-river-preview.png`, `bridge-detail.png`
(native-resolution 640x384 close-up), `district-detail.png` (1100x800) and
`provenance.json`. The first river montage is preserved under `river-study/initial/`;
the later bridge-only refinement is in `river-study/bridge-refinement/`.
The package is a standalone development tool, not a new game runtime dependency.

## Native development map and acceptance

`npm run native-map` creates three self-contained packages, without changing global actor rules:

- `mods/ca/maps/soviet-winter-city-dev.oramap`: **[DEV] Soviet Winter City**, visible
  through **Singleplayer → Skirmish → Tactical → Urban Maps**. The custom YMCA
  setup wizard does not expose every Lobby-visible map: it needs this explicit
  urban picker. Close the running game and rebuild (`make_all_n_launch.cmd`) to
  load the new menu code. One human slot,
  a controllable tank and infantry, no victory objectives/base economy yet.
  Automatic movement probes and screenshots are disabled in this public sibling.
- `mods/ca/development-maps/urban-river-lab.oramap`: hidden diagnostic sibling
  (`Visibility: 0`), retaining automatic movement and screenshot checks.
- `mods/ca/development-maps/urban-occupation-lab.oramap`: hidden scenario for
  income/interior-combat/selection-panel acceptance.

The user's unchanged `Map Preview/game_map_like_treasu...-690451201-0.png` is retained
at `mods/ca/bits/misc/map preview/Urban Warfare.png` for map-type selection only;
it is now bound to the regular Urban preset card. It is no longer embedded as a
map's lobby thumbnail. Generated maps now carry an actual layout minimap; the
fixed sandbox carries its composition thumbnail. See `../../docs/urban-city-review-log.md`
for the latest native review loops and remaining visual problems.

All share the same initial terrain/scenery; initial defenders and diagnostic behavior
are variant-specific. The Development category avoids making
this unfinished sandbox an automatically chosen Conquest map.

- Buildings have native occupied footprints, health and selection. Most remain
  provisional 1x1/2x2 bounds. The pumpjack now has an explicit 1x4 footprint matching
  its long foundation; the four industrial installations use disjoint authored cells.
  These are not final collision/entrance approval for every unit or building.
- Bridges are independent `GroundLevelBridge` actors over real Water cells. The
  river is not secretly painted as walkable land underneath the bridge sprites.
- Ground artwork is sliced into deduplicated non-blocking, low-sort-order cell
  decorations for this sandbox. This is a development adapter, not the final
  production terrain renderer/tileset, and needs performance review before scaling.
- Stock-based medium-tank and conscript test actors run outward-and-return movement
  routes through the two crossing axes using the existing flat-route probe.
  Inactive inherited presentation/upgrade conditions are explicitly false in these
  map-local probe copies. Stock actors are not changed.
- Nine parked vehicles now block individual native cells, separate from occupied
  building cells and public routes. Small barrels, carts, lamps and benches remain
  non-blocking decoration actors. Parking clearance tests are conservative ground
  reservations, not complete entrance/collision approval for every sprite.
- Batch10 adds the two newly supplied apartment buildings, a source red sedan,
  loaded village cart and wooden barrel. Source images and native sizes are retained.
- Bank, pumpjack and refinery support non-firing occupation and the fixed four-second
  interior encounter. Bank neighborhood bonus and ordinary firing garrisons are now
  implemented. Real UI buttons unload houses or the viewer's own income occupants,
  including attackers. The static public bank still starts with two enemy defenders.
  See `../../docs/urban-garrisons.md` for provisional rules and limits.
- This fixed sandbox intentionally starts with its review squad. The normal generated
  Urban preset has MCV/base starts, recruitable Urban infantry and bot occupation.

On Windows, run with a **current patched engine + mod build**:

```sh
npm run native-test -- C:/path/to/engine
npm run native-test -- C:/path/to/engine --occupation
npm run picker-test -- C:/path/to/engine --gameplay
```

An optional second argument supplies a different installed Content directory.
The runner creates a fresh temporary support directory, junctions existing content,
launches only its own process and terminates only that process afterward. It does
not alter normal player settings or select a new menu map. It requires both units
to reach their destinations and return, plus a real engine screenshot.

Evidence: `art-source/urban-warfare/native-review/native-city.png`, `acceptance.json`
(engine DLL/map hashes and native movement PASS lines), and `yaml-lint-comparison.json`.
The map package is reproducible with fixed ZIP timestamps. `native-map-report.json`
records catalog/ground-layer hashes, package geometry, provisional footprints and
occupation parameters. Gameplay evidence is `occupation-acceptance.json` and
`occupation-city.png`; `picker-test -- --gameplay` also captures `urban-public-city.png`.
Native reports pin both engine and CA assembly hashes.

Initial workstation acceptance used an isolated archive of configured engine commit
`2dfb43c864804ede5efca9e31f7add52f7233aa3` because the local engine contained an older
partial selection-decoration patch. That local build blocker has since been repaired:
60 existing patch-target files were backed up under `%TEMP%/ymca-engine-before-repair-*`,
the known old selection implementation was updated to the registered patch, its
already-identical test was preserved, and the remaining registered patches applied.
A second preparation run makes no changes; `make.ps1 all` succeeds with zero errors,
and both selection-decoration tests pass. The latest native acceptance now uses
`Game/engine` itself. No blanket source reset or removal of patch guards was used.
The initial archive's historical VERSION label differed from its commit; evidence
records version labels and binary hashes, not a claim that labels prove source state.

Full YAML lint is **not clean**: both a minimal custom-map baseline and the urban
map report the same 1740 existing mod-level errors (missing actor/prerequisite/
sequence references). The comparison reports zero new errors, not a clean lint
pass. Native runtime acceptance and the focused tests pass independently.

### Actual map-picker regression check

`npm run picker-test -- C:/path/to/engine` starts a separate game/support directory
and drives the real menu callbacks. It requires a visible city thumbnail row in
Tactical → Urban Maps, selects it and verifies the city UID in the skirmish lobby.
Evidence is under `native-review/urban-button.png`, `urban-chooser.png`,
`urban-lobby.png` and `picker-acceptance.json`. It waits for complete PNG writes,
and never terminates an existing player game. `--check-active-maps` additionally
checks the urban pool while keeping the three-map handcrafted pool unchanged.

The initial local rebuild was blocked by the user's running OpenRA process holding
the CA DLL open. UI acceptance passed with the isolated patched engine build;
that lock is now cleared and the local main-engine build has succeeded. The latest
occupation and public-start acceptance both use the rebuilt local `Game/engine`.
The `--gameplay` picker check also starts the public map through the real lobby and
verifies its initial defenders, with no diagnostic probes present.

## Art constraints

- All buildings, bridges and quay fragments are native-size source cutouts.
  The seeded generator additionally uses user-authorized horizontal building
  reflections, with corresponding ground anchors and footprint axes.
- Water is a repeated opaque crop from the existing Rubberduck water atlas.
- Public streets use an exact 8x8 asphalt crop from the supplied stone bridge.
  Wear is pasted from two bounded source crack stamps, not generated as noise.
  Both street axes get native yellow lane-paint cuts; crossroads have source-cut
  crossings. All road details are masked to the road surface, never into water.
- Service courtyards retain the older darker asphalt crop, distinct from streets.
  A paved bank forecourt, narrow sidewalks and village dirt approaches give the
  buildings ground context without inventing texture pixels.
- Streetlamps and benches are source-only cutouts. Cars, vans, carts and wells are
  individually placed and depth-sorted with the buildings, not baked into roads.
- Promenade paving repeats a bounded parallelogram from the supplied quay top at
  integer translations, without scaling. Its origin and basis are in the manifest;
  paving repeat seams are still visible and are not claimed to be a finished tile.
- Snow uses the separately authorized sand color derivative. A small opaque crop
  is repeated in this study; it is not a new final ground tileset.
- Binary layout masks arrange ground types; no synthesized artwork. The fixed
  reference uses no mirrors; generated cities use the newly authorized reflections.
- Original source hashes are checked before stamping an asset. The manifest records
  input image/catalog hashes, all placements and crop coordinates.

## Limits and follow-up

The initial river is a straight canal, not a finished dynamic river generator.
Two unscaled bridges cross at internal street axes. The water reaches both map
edges without peripheral land crossings. Quarter-cell connectivity tests cover the
abstract layout only; they do not validate OpenRA bridge cells, destructibility,
height levels, building footprints, passage widths or gameplay balance.

The far wall uses only a bounded upper strip from the supplied tall wall: no
vertical resampling. The near bank uses an existing curb, not a fake mirrored wall.
Quay modules are now pixel-masked at the actual crossing openings rather than
omitting whole pieces. Road width was fitted more closely to the source deck;
source paving connects the riverside streets to the banks instead of snow strips.
The original twenty TypeScript tests include public map visibility/no automatic orders, parked-vehicle
cell reservations, native package integrity and bridge-water preservation,
pumpjack-foundation containment and non-overlapping industrial occupancy,
promenade/river separation, source-paving translation,
road-detail clipping, land-only courtyards, road-clear prop anchors and quay openings.
The eight Python source/road tests also cover all newly registered cutout pixels.
Anchor checks are not footprint/entrance collision validation.
This improves gaps but does not validate native abutments or final material seams.
Exact source pieces
for opposite-facing quay geometry and compatible end/approach treatments are the
next art gaps. Do not declare these joins seamless from the composition test.

`UrbanSurfaces.ts` defines district surfaces independently of art, `UrbanDetails.ts`
contains repeatable source-stamp placement, and `RiverPreview.ts` records exact
source hashes and render placements. This separation is groundwork for reuse, not
a claim that a seeded city generator or production-ready terrain exporter already exists.

The supplied Chinese bridge scenes were inspected but are not used: they are
occluded compound scenes with a different architectural style. The standalone
stone road bridge is used twice instead.
