# Seeded winter cities — development generator v1

Latest visual iteration and outstanding issues: **[urban-city-review-log.md](urban-city-review-log.md)**.
Older bot measurements below apply to their recorded package hashes, not newer layouts.

**Regular in-game Urban generation is now implemented for 2–16 players.**
See **[urban-runtime-generation.md](urban-runtime-generation.md)** for the real
preset/player-selector workflow, managed runtime, recipes and acceptance evidence.
The CLI below remains a development/review tool. Historical fixed examples are
available through **Urban Examples**; existing presets and the handcrafted pool remain intact.

## Run

From `Game/tools/urban-preview`:

```sh
npm ci
npm run prepare-city-assets
npm run generate-city -- 1 8
npm run generate-city -- 42 12
npm test
npm run type-check
```

Use any unsigned 32-bit seed and either 8 or 12 players. Same seed, catalog and
source/toolchain produce the same package; two consecutive exports of 8P seed 1
were verified byte-identical. Each archive contains its plan and source hashes.
Publishing is atomic; replaced versions with different engine UIDs are retained in
the development-map folder for UID lookup, rather than discarded. Same-UID metadata
copies stay outside scanned map folders, preventing them from hiding live maps.
A YAML fingerprint includes code/art changes in the engine UID (which otherwise
ignores JSON metadata and custom sprite PNGs). Current native acceptance additionally
covers 8P/16P replay playback, cold save recovery and two live clients; see
`urban-city-review-log.md` for exact scenarios. Reconnect is unsupported by the engine,
and none of these checks certify every completed-match/balance scenario.

## Layout and art

- 8P uses a 72×72 logical city area, exported into an 80×160 native map. 12P uses
  88×88 and 96×192 respectively. Native isometric map bounds include outer land.
- Two locked teams, four or six players per bank, with locked matching starts.
  Each start has an equal 25-cell native resource patch and a reserved open area.
  Normal base/economy rules remain enabled. These development maps currently lock
  Russia and reveal the map; normal fog-of-war behavior is not yet approved.
  A map-local starting class supplies a
  Soviet MCV, tank and urban infantry. Closed slots receive no preplaced armies.
- Seeded road spacing, block palettes, courtyards, setbacks and village jitter.
  Two coherent industrial campuses, now with two planned fringe annexes for the
  expanded source kit, replace random factory scatter. Housing blocks are preserved.
  Banks are
  deliberately limited to two (8P) or four (12P), near central crossings. Each map
  has two pumpjacks and two refineries. Shops/community halls are occasional village
  landmarks, not a repeated large facade in every yard. Police stations and fire
  depots are required separately (one of each for 8P, two of each for 12P), with
  protected vehicle forecourts and reviewed facings. The user identified source
  `1202645408` as police, correcting its earlier mistaken fire-station classification.
- All 70 catalog `building` and `building-group` motifs participate. Tests now require
  every motif on each of 256 reviewed 8/9/12/16-player maps, not merely across their
  union. Smaller maps remain constrained. Review JSON reports actual per-family
  counts and missing motifs; reflections are not counted as separate source families.
- Six supplied landscape motifs fill fitting urban bays: parks, playgrounds,
  planting strips, parking/service compounds and monument squares. Residual urban
  circulation is paved, not bare snow; village/outskirts terrain remains snowy.
  `landscapeCoverage` records actual use separately from buildings and reflections.
  Conservative compound collision protects source fences; no parking mechanic is implied.
- Shared courtyard access bands keep entrances out of neighboring building plots.
  The three current review fixtures fill over 90% of their planned residential
  parcels; sufficiently deep blocks receive inner wings without closing access.
- Horizontal building reflection is explicitly authorized by the latest user request.
  Source files and native sizes stay unchanged. Reflected images have reflected
  ground anchors; the long pumpjack footprint changes from 1×4 to 4×1. Placement
  reserves a connected approach to a road, not merely an isolated doorway cell.
- Native Water extends to map edges. Generated Urban maps now use Water template
  **4501**, an exact-diamond alpha derivative of the shared marker (1050 stays
  unchanged). This prevents its 314 overhanging pixels leaking around curved banks.
  Three/four actual `GroundLevelBridge` actors
  cross inside the city, never at peripheral edge shortcuts. Quay fragments retain
  openings at the crossings. Streets have source-cut paint and wear.
- Snow is now a real native template (4500), using the already-authorized sand-to-snow
  derivative. Only OpenRA frame metadata is added to the runtime copy; image pixels
  are unchanged. Road/yard/water art uses deduplicated 8×8-cell chunks instead of a
  separate ground actor for every cell. Native resource cells are never covered by
  these chunks, so real harvestable resources remain visible. Their draw depth is
  below the whole map actor range, not a fixed -4096 that could cover quay faces.
  Deterministic masks reveal native snow around cleared streets, lanes, courtyards
  and promenades. Building artwork is not repainted; this does not add roof variants.
- Small furniture stays nonblocking; parked vehicles block one reserved cell.
  Building and vehicle reservations avoid roads, water, other footprints and access
  paths. Physical footprint calibration is still provisional outside the pumpjack.

Bank/oil occupation and live selection information use the existing tested urban
traits. The supplied urban infantry variants remain recruitable via their inherited
barracks prerequisites and have explicit Urban names. Stock infantry definitions
are not overlaid: their legacy duplicate inheritance keys make that unsafe.
Ordinary village houses still explicitly report **Nicht besetzbar**.

## Validation and current examples

- 62 TypeScript tests, including **256 per-map family-coverage layouts** (64 seeds each for 8/9/12/16),
  connectivity, reserved access, overlap checks, actual archived river terrain,
  slot/team declarations, original/reflected pixel equality and source freshness.
- Nine source-preservation Python tests and 376 Modular.Tests; local `make.ps1 all` succeeds with existing warnings.
- Current 8P seed 1 and 12P seed 42 counts are recorded in their generation JSON
  reports; both were regenerated after the perimeter-block and source-import changes.
- Both examples load in the native game. Every crossing has an outward/return
  movement probe, alternating tanks and infantry. Public maps contain no probes.
- Actual chooser callbacks select both player capacities into the real lobby.
  The original sandbox chooser/start and occupation regression also pass.
- Historical, pre-layout-revision evidence: a 3000-tick observer run with **8 real bot clients**, and another with **12**, both
  complete. Bots build, earn resources and record combat casualties. These are
  approximately two-minute startup/economy runs, not full-match or network tests.
- At tick 3000 the 8-bot run has 905 actors, p50/p95 frame cadence 34.67/51.51 ms,
  working set ~2.79 GB; 12 bots have 1458 actors, 39.27/55.23 ms, ~3.04 GB.
  These are background-window measurements with a 30 FPS cap and zero focused
  frames, **not** an uncapped FPS benchmark or a production performance pass.
- Full 12P YAML lint still reports exactly the baseline's 1740 existing errors,
  with no additional error messages. Global lint is not clean.

Evidence: `art-source/urban-warfare/generated/` contains generation reports;
`generated/native/` has screenshots, DLL/map hashes, crossing logs and bot-soak
samples; `generated/picker-8/` and `picker-12/` contain real-menu evidence.

Re-run diagnostics from the tool directory:

```sh
npm run native-test -- --generated ../../mods/ca/development-maps/urban-generated-8-00000001-lab.oramap
npm run native-test -- --generated ../../mods/ca/development-maps/urban-generated-12-0000002a-lab.oramap
npm run picker-test -- --generated 8
npm run picker-test -- --generated 12
npm run native-test -- --generated ../../mods/ca/maps/urban-generated-8-00000001.oramap --soak
npm run native-test -- --generated ../../mods/ca/maps/urban-generated-12-0000002a.oramap --soak
```

The soak runner instruments a **temporary copy** only. It creates real normal bots,
records six measurement samples, and terminates only its own process. Measurement
completion is not a performance threshold pass. Individual bot earnings vary widely
(e.g. 3300–12580 at tick 3000 in the 12-bot run); equal resource counts are not proof
of competitive economic balance.

## Remaining work — not a finished release

The city is still based on an orthogonal street grammar. The urban canal stays
straight; its outer reaches now meander and have smoothly sampled shore artwork.
More organic village road layouts, richer peripheral landscape, additional urban
block shapes and exact entrance/foundation calibration remain needed. Mirroring
also reflects baked lighting, an unavoidable limitation without editing source art.

Regular player-count/preset generation and recipe integration are now connected.
Ordinary firing garrisons, bounded bank neighborhood income, garrison/objective AI,
10-minute bot/replay runs, two-client synchronization and cold save recovery are now
implemented/tested. All 99 source-folder images have documented usable-component or
terrain-donor integration; clipped parent scenes are not falsely reconstructed.

Remaining limits include manual in-game seed entry, competitive balancing, more organic
village layouts, conservative footprint/compound approximations, source-baked lighting
and broader completed-match/performance acceptance. The 16-bot full-city stress view
still slows down at about 3000 actors. Engine reconnect is not supported. These examples
remain reproducible fixtures, not a universal all-seed or all-hardware guarantee.
