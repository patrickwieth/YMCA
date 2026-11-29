# City layout review: iterative native-game checks

This is a development review, **not final visual acceptance**. The user's supplied
isometric-city reference was viewed for block density, street hierarchy and intentional
open spaces only. No image content from that reference was copied or shipped.

## Full source sweep, garrisons, AI and persistence loops (current)

### Artwork and placement

The recursive source folder contains **99 images**, all now associated with usable
cuts/components or terrain donors. The catalog contains **120 cuts: 70 building
motifs, seven large sites, nine small sites, two boats, four ground donors and 28
other pieces**. All 70 building families occur on each tested large layout (256
8/9/12/16-player layouts), not merely as mirrored variants or a union of seeds.

Batches18–29 add fountains, picnic furniture, winter shrubs/bench/tree, workshops,
town/village houses, bridge-keeper, oil variants, river boats, one industrial wall
and terrain donors. Original files/colors/density remain unchanged. Repairs are
bounded original-pixel copies. The clipped repair-hut contributes its complete crate,
not an invented clock tower; Chinese sheets contribute intact boats, not pagodas in
Soviet blocks. Barracks art is not a new production building; keeper art is not an
automatic bridge-repair mechanic. See the inventory for exact component scope.

Visual loops rejected/corrected clipped roofs, neighbor/guard fragments, a partial
watchtower, four white-background variants and repeating ground chevrons. Ground
donors now tile as native rhombi by integer translation. Landscape plinth removal
remains intact; the one industrial wall intentionally retains its vertical face.

All 70 foundation grids were screened; **31** have explicit wall/compound envelopes.
Eight old front-corner/undersized cases were corrected, and two new compounds were
centred into genuine 1x2 footprints. Cutout PNGs stayed byte-identical during this
metadata pass. The others retain conservative grids, not fabricated rear-wall data.
Narrow frontage buildings may now use their own unused parcel strip and share existing
street-connected access; unused land is developed instead of blanket-labeled paving.
Broad 3x3 empty-lane and source-diversity regressions still pass.

### Playable systems

Ordinary houses now take six map-local Urban infantry and fire their normal weapons.
Ownership/roof flags, live details, real UI unload, Neutral return, reoccupation and
destruction are checked. Blocked exits retain occupants (persistent AS engine patch).
Income buildings retain non-firing, timed hostile interior combat. Bank neighborhood
bonus is explicitly provisional/configurable: $25 base + $1 per tagged nearby intact
civilian structure, capped at +$25; oil remains $20/$30. Oil variants replace paired
objectives rather than adding more. Bots recruit/use Urban infantry for houses and
income sites; preflight path checks are bounded and no longer issue an unreachable
AttackMove onto the building cell.

A long native loop found real AI path-search spikes: earlier p95 reached 117.65 ms,
with about 7.3 seconds of path work per 500-tick window. After removing the redundant
blocked-cell order and limiting/localizing searches, the same-layout 7500-tick trial's
worst p95 was 42.29 ms; path work at tick6000 was 123.95 ms and Urban preflight work
0.52 ms. This is measured improvement, not an all-hardware FPS guarantee.

### Replay, cold saves and live networking

- Final **8-bot / 15000-tick** run (`cXzR1g`): 602.99 s wall time, 1158 final actors,
  504 unit kills, 75 occupied houses, 3.31 GB peak working set. Final-window p50/p95
  34.57/42.58 ms; worst-window p95 56.16 ms, 30-FPS cap. Replay (`mu79aB`) restored
  its embedded map in fresh support and matched all **240** per-player samples.
- **16-bot / 7500-tick** whole-city stress (`bmQq5E`): 406.44 s wall time, 2960 final
  actors, 293 kills, 103 occupied houses, 4.17 GB working set. Worst p95 **115.34 ms**.
  This maximal overview workload is **not** stable-30-FPS acceptance. Profiling
  (`Q5eSzu`) also showed ordinary actor/movement/render/AI workload, not unbounded
  Urban preflight searches. No army cap or disabled simulation was used to hide it.
- Its replay (`M4wc7j`) matched **240** player samples. The first attempt simply
  exceeded an overly optimistic replay timeout; the player-count-aware bounded
  deadline was corrected. No desync was accepted as a pass.
- Valid 16P archives have **333 entries / about 9 MB**. The old 256-entry archive
  guard rejected them. Limit is now 1024 entries, with unchanged 64 MiB expanded-size,
  path safety and UID checks. Replays additionally fingerprint the AS plugin build.
- Native **cold 8P and 16P save-load** tests start a new process/profile using only
  the save, retained hidden map and expected-state record. House occupants and both
  sides of a running interior fight restore with the same actor IDs, cash and original
  deadline. The native Resume button is used; combat and evacuation then complete.
  Saved generated maps now persist under `maps/ca/saved-generated` as **Unknown**
  classification, available for restoration but absent from match choosers. This fixes
  loss of the temporary backing map after quit. Early test failures were corrected
  (Windows short/long path normalization, real post-load menu handling); not waived.
- Final dedicated loopback test: two real clients, 3000 ticks, **30 identical sync and
  movement snapshots**, with house/objective occupation, income, unload and Neutral
  return on both banks. Evidence support: `urban-network-final-clients-2`.
- Engine `Server.ValidateClient` explicitly rejects connections after game start.
  **Reconnect is not supported**, and multiplayer saves are not claimed. Implementing
  authenticated catch-up/rejoin would be a separate networking feature, not an Urban
  generator acceptance checkbox.

### Final checks and evidence

62 TS tests, type-check, 9 Python pixel checks and 376 C# tests pass. Native planning
2–16, 3P/16P deterministic exports and **88/124** ground-sprite parity pass. Build has
the same four existing warnings. YAML error multiset remains the **1740-line baseline**,
with no added/removed errors. Active-map policy still exposes three Urban maps; hidden
snapshots/diagnostics do not become fallback maps.

Actual 8P/16P menu -> Generate -> lobby -> Start passes (`urban-GcDsWo`, `urban-pmxAJI`).
Occupation regression: `IS5dK4`. Current 8P1/12P42 native details (`dQPssY`, `q8PxTz`)
were inspected, including fixed multiline hover text and both river directions.
Native `--focus <asset-id>` captures are camera-only private variants. See
`generated/native/*acceptance.json`, `generated/network-final-2/`,
`reviews/foundations/audit.json`, and source-review inventory. Rejected iterations
are retained, including pre-diamond ground and the old shop-tower anchor.

Remaining limits: baked lighting/roof/yard colors are original, not silently winter-
painted; conservative compound interiors are not traversable parks; no universal
all-seed/doorway or completed-match/balance/FPS certification. The specific city,
asset and persistence faults reproduced in these loops are corrected; this is not a
claim that the entire underlying RTS engine is feature-complete.

## Previous foundation/access pass and 10-minute recording/replay

This is progress on the requested remaining work, **not completion of every open item**.
Six additional motifs now have explicit ground-base envelopes: `snow-log-house`,
`village-cottage-porch`, `soviet-grey-balcony-apartments`,
`soviet-brick-balcony-apartments`, `soviet-walkup-apartments` and
`city-brick-shop-apartments`. Five anchors were corrected; the grey apartment anchor
was confirmed and retained. Hidden rear corners are explicitly marked as inferred
from the visible wall axes. Attached steps/supports are included, roofs excluded.
The cottage's old [66,90] cutout anchor demonstrably let its base escape the 1x1
collision; corrected [60,77] contains it without enlarging the lot. Current explicit
building-foundation coverage is **8 of 55**; the other 47 are not silently certified.

All **92 cutout PNGs remained byte-identical** across this metadata-only regeneration.
See `reviews/foundations/` for original/reflected overlays. Existing dense layout and
building family coverage stay intact.

`UrbanAccessProbes.ts` now chooses four disjoint real alley-to-entrance corridors in
each diagnostic map. Native tank/infantry probes must keep both their computed path
and actual cell positions inside `CorridorCells`, outward and return. Going around
the block cannot falsely pass. All four round trips pass on 8P seed1 and 12P seeds42/7,
in addition to the bridge/emergency probes. Public archives contain neither probe
actors, corridor instructions nor the diagnostic manifest.

### Longer play and replay evidence

`NativeAcceptance.ts --soak --soak-ticks 15000` now runs a ten-minute simulation with
eight real normal bots. The completed current run (`ymca-urban-acceptance-kfcBaY`):

- 15000 ticks, **602.82 seconds** wall time, 30 measurement windows.
- 158217 total earned cash, **574 unit kills**, 1174 actors at the final sample.
- Final window frame cadence p50 **33.95 ms**, p95 **41.06 ms**; worst-window p95
  **57.84 ms**, peak working set **3,193,085,952 bytes**.
- 30-FPS cap, VSync on, no focused frames. These are measured wall-clock render
  intervals, not GPU timings or proof of a stable target frame rate. Performance
  optimization remains open; this is not a completed match/winner/balance acceptance.

The first long measurement completed but the harness killed its process, leaving an
unfinished replay footer. It is retained under `generated/iterations/soak15000-before-graceful-recording-8-*`.
The harness was fixed, not the result doctored: opt-in graceful exit now waits for the
actual screenshot IEND (a fixed 1.5-second delay failed a short trial), then lets the
native recorder finish its metadata and embedded-map footer. Production maps never
receive this exit behavior.

`ReplayAcceptance.ts` checks recording/build/map hashes and launches native playback
in a **fresh support directory without installing a map**. Native ReplayMapSupport
must restore the embedded archive. Playback is accelerated only through ReplayTimestep;
no simulation rules/orders are replaced. The current 15000-tick replay
(`ymca-urban-acceptance-1tEPfC`) completed in 104.97 seconds at its final sample, with
all **240 per-player economy/combat/win-state samples identical** and no reported desync.
Short 1000-tick recording/replay also passed. Replay timing is not a gameplay-performance
benchmark. Network clients, reconnect and save/load remain unvalidated.

Evidence: `generated/native/urban-soak-15000-8-00000001-{city.png,acceptance.json}` and
`urban-replay-15000-8-00000001-{city.png,acceptance.json}`. The three current detail
captures were inspected, as was the actual eight-bot city after ten minutes.

Validation: 57 TS tests, type-check, native planning 2–16, 3P/16P deterministic layout
and archive checks, and 88/125 native/TS ground sprite parity pass. The 376-test C#
suite, eight Python pixel checks, regular 8P/16P generation/lobby/start, occupation
regression and active-map checks pass. YAML still matches the 1740-line baseline
with zero added/removed errors; the same four build warnings remain. Ordinary-house
firing garrisons, AI occupation, neighborhood income, remaining motif reconstruction,
remaining foundation calibration, broader winter-art consistency and network testing
are still open; no new gameplay/balance implementation is claimed by this pass.

## Previous waterfront rendering and thaw-winter ground loops

The user explicitly requested continuing the inspect/correct loop instead of stopping
at the new small assets. Four successive native iterations identified actual causes:

1. **Brown bridge-head holes:** the quay strip lies outside the building blocks and
   was classified as rural. `urbanAt` / `IsUrbanTerrain` now include the planned
   waterfront corridor. Approaches use city asphalt/paving. Narrow stone/asphalt
   abutments support the source bridge ends within the existing one-cell crossing;
   water collision and the three-cell GroundLevelBridge footprint are unchanged.
2. **Missing pieces of quay face:** enlarging the screenshot showed the cap survived
   while water covered the lower wall. The large ground actors' fixed `ZOffset: -4096`
   was insufficient across their multi-row image extent. Both exporters now place
   ground below the entire map actor-depth range: `-(width + height) * 2048`. This
   fixes the occlusion at its cause, not by inserting decorative filler or moving art.
   Export tests inspect actual floor sequence offsets as well as the depth bound.
3. **Isolated winter islands:** deterministic two-scale masks reveal the existing
   native snow along street/verge edges, courtyard corners and the embankment. Road
   centers, connected alley paths, promenade centers and bridge approaches stay
   cleared. All source building/landscape artwork stays unchanged. This is ground
   treatment, not new winter roof variants or a weather/gameplay mechanic.
4. **Outer-bank raster artifacts:** snow eligibility now follows the visible curved
   surface, not cell-level water. A close inspection also found **314 opaque pixels**
   of the shared marker outside the exact tile diamond. New Urban-only Water template
   **4501** uses an alpha-masked `urban_water_base.png`; shared template 1050 and its
   source image remain unchanged for other maps. Tests verify the exact footprint,
   all retained colors, Water semantics and the original marker's preserved overhang.

`UrbanGroundGeometry.ts` and the native exporter use matching geometry/noise. Native
terrain/preparation files now participate in kit provenance. Source pixels are not
recolored, and actual underlying water follows the original planner in both diagonals.

Evidence saved before corrections:
`generated/iterations/before-waterfront-winter-12-{7,42}.png`,
`winter-before-ground-depth-fix-12-7.png`, `winter-before-curved-bank-mask-8-1.png`,
`winter-before-tight-water-12-42.png`. See also `reviews/shoreline/quay-depth-before-after.png`.

Final native 8P seed1 and 12P seed42 whole-city views were opened, along with the final
12P seed7 detail view. The natural river/city transition was additionally inspected
at detail zoom using a temporary **camera-only** copy of 12P seed42:
`generated/native/detail-urban-shore-review-12-42-city.png`. Public maps were not
replaced with that camera variant. All bridge and two-lane emergency movement probes
passed in those runs. Normal 8P/16P menu/generate/lobby/start and the occupation
regression passed with the new template.

Current validation: **55 TS tests**, type-check, native build, eight Python pixel tests,
376 Modular.Tests; native planning 2–16, 3P/16P layout/archive determinism, and exact
8P/12P ground parity (**88 / 125** unique sprites). Active maps pass; current YAML
matches all 1740 pre-existing baseline error lines, with no additions/removals. These observations
address the reproduced shore/ground defects; they are not a promise of perfect artwork
on every seed. Baked lighting, provisional building footprint calibration and full-match
performance/multiplayer acceptance remain separate limitations.

## Previous cut-and-paste reconstruction of clipped small scenes

The user explicitly authorized reconstructing complete 128x64 plots with cut-and-paste,
not merely rejecting every clipped source. Batches 16/17 now supply two **1x1** modules:

- `urban-court-small-playcorner`: intact rider/spring/base, balance beam/supports and
  half-buried tire, relocated onto a complete flat ground diamond.
- `urban-court-small-seat`: the complete foreground bench and litter bin from the
  clipped seating scene, copied onto the same native gravel/snow ground scheme.

Every floor restoration and object copy is recorded as a bounded `repairs` operation
with source, crop, destination, optional binary mask and reason. Sources 995081314 and
312668347 were copied byte-for-byte and hashed. No scaling, recoloring, generated
replacement pixels or platform sides. Both final canvases are exactly **128x64**;
their ground anchors are [64,64] in the original 128x128 working source.

The first tire copy retained a conspicuous rectangular snow fragment; that was
corrected with a tight binary component mask before final export. Bench masks exclude
the donor's magenta background, plinth and neighboring content. Before/after native
pixel review: `reviews/small-sites/reassembled-native-pixels.png` (3x review only).

The planner mixes seating/garden details in residential residual bays and keeps service
plots in industrial bays. Small play corners are limited to one per block and are not
added where a full-size playground already exists. Existing access remains untouched.
These are visual compounds with conservative 1x1 collision, not playable park interiors.

Checks: type-check, **50 TS tests**, eight Python source-pixel tests, Modular.Tests,
and native build pass. New pixel checks cover device heads/bases, both beam ends,
bench supports, bin/tire edges, final canvas size and absence of magenta leakage.
Native planning 2–16, 3P/16P plan/archive parity and both ground-pixel parity cases pass.
Final 12P seed7/seed42 screenshots were opened and inspected; all native bridge and
emergency movement probes pass. Actual 8P menu/generate/lobby/start passes again.

This is an asset reconstruction step, not a fix for the still-open shoreline gaps,
patchy city-wide winter treatment or overall visual acceptance. Other clipped sources
remain pending individual reconstruction/review.

## Previous supplied 1x1 modules: cropped planter withdrawn

The user correctly identified clipped neighboring paving/fences in the derived
`urban-court-small-planter`. Its earlier visual acceptance was incorrect. Batch 14
is now empty and the planner no longer selects that cut.

Batch 15 imports two complete 128x128 originals byte-for-byte:
`Single_tile_environm...-371907411-0.png` (tree/bench garden) and
`Single_tile_environm...-1166994135-0.png` (bins/service plot). Binary masks remove
exterior background, including its near-identical noise colors, and exposed plinth
sides. No resizing/repainting. Both use reviewed top-plane anchors and 1x1 collision.
Industrial residual plots use service details; residential plots primarily gardens.

Do NOT automatically import the other new images: Single_tile suffixes 312668347,
1414374522, 1883959580 and 995081314 already clip ground/content at the original
canvas boundary. The two 128px fountain scenes (423246021/1001409636) also continue
beyond their frame. These need complete replacement sources or separate deliberate
component extraction, not claims that the full scenes are clean 1x1 assets.

Type-check, 48 TS tests, native build, native planning 2–16, 3P/16P plan/archive
parity and 8P/12P ground-pixel parity pass. Native 12P seed7 and seed42 close-ups were
opened and inspected; bridge/emergency movement probes pass in both orientations.
The plinth regression now covers all eight supplied landscape/detail cuts and rejects
the withdrawn planter ID. These imports do NOT resolve the user's remaining shore
layout gaps or inconsistent winter-ground coverage. Those remain open, and previous
blanket visual-completion statements are superseded.

## Previous flat-landscape/block-assignment iteration

The user rejected the exposed plinths under **playgrounds/parks/landscape sites**,
not building foundations. Only the six landscape masks/ground anchors were changed:
`source-cuts-batch13.json` now records a reviewed `surface_edge` in original source
coordinates. Everything below that edge is transparent; the anchor references the
upper ground surface. Furniture, fences, planter walls and top-surface pixels remain
native and unpainted. Original PNGs and all building cuts are unchanged.

The narrow planting strip's reviewed projected extent needs **2x3 / 3x2** cells,
not its earlier provisional 1x3. This correction is explicit, not an arbitrary
render offset hiding an overhanging footprint. Source/grid and alpha-composited
reviews are in `reviews/plinths/`; `trimmed-composite.png` shows the removed sides
without misleading RGB values in transparent PNG pixels.

Block use was tightened beyond painting empty land:

- Removed blanket empty halos around individual landscape modules and stopped
  excluding entire civic aprons from landscape use. Real emergency access and
  existing door lanes remain protected.
- Each landscape site receives a connected external `access` route. New routes
  reuse the existing street-connected lane network instead of cutting a parallel
  path to the road for every site. Full flood validation includes these accesses.
- Remaining urban cells become narrow connected alley extensions or planted plots.
  Infill cannot create a new 2x2 paved square. A one-cell planting bed is cut at native
  size from the existing pocket-park source (`source-cuts-batch14.json`), not invented
  art or a new original motif. It is used sparingly after larger sites/lanes.
- Actual alley surfaces are rendered in both exporters using source asphalt, with
  connected joins and distinct narrower widths. They are not merely semantic labels
  on the previous blanket paving. Rural dirt-path rendering is unchanged.
- New tests cover 48 layouts (8/12/16 players, 16 seeds each): **every non-village
  block cell** belongs to an object, tree, real lane or protected emergency access;
  no completely empty 3x3 urban square may be relabeled as an alley.

Iterations rejected: excessive one-cell planter infill; widening leftover patches
into overly broad asphalt areas. Connected shared lanes and stricter alley infill
replace those trials. An intermediate diagnostic run timed out before movement
completion; no acceptance was claimed for it. Probe logs now bracket path requests
for diagnosis. The final revision passes all bridge and two-lane emergency movement
probes on 8P seed 1 and 12P seeds 42/7. All three final close-ups were opened and
inspected, including flat park surfaces and both river orientations.

Before: `generated/iterations/before-flat-sites-and-alleys-12-42.png`.
After: `generated/native/detail-urban-generated-{8-00000001,12-0000002a,12-00000007}-lab-city.png`.
Normal 8P/16P Urban generation/lobby/start passed again. Restart the game and load a
newly generated/current map: existing running worlds retain their previous assets.

Current checks: **48 TypeScript tests**, type-check, eight source-pixel tests,
376 Modular.Tests; build succeeds with the same four warnings. Native planning 2–16,
3P/16P JSON/archive determinism and both ground-pixel parity cases pass. Active-map
checks pass; current 16P YAML matches all 1740 pre-existing baseline error lines.
The 55-building per-map diversity checks remain intact. Conservative compound
collision remains; these changes do not add park-interior/parking/occupation mechanics
or certify multiplayer, long-match performance or every provisional facade footprint.

## Previous landscaped-core iteration

Source batch 13 imports all **17 newly supplied originals** byte-for-byte: eleven
building/compound motifs and six landscape sites (playground, pocket park, planted
strip, service yard, parking compound and monument square). The catalog now contains
**55 building motifs plus six landscape motifs**, excluding reflections. Source
colors, snow, platform sides, fences and native pixel density remain intact.

Three review passes were carried through native-game close-ups:

1. Fill usable urban residual bays with whole landscape sites, preserving all
   existing entrance routes and emergency clearance. Whole sites are not squeezed
   into one-cell prop footprints: ordinary sites use 2x2, the narrow planting strip
   uses 1x3/3x1. A clear pedestrian margin separates compounds. Industrial courts
   use parking/service motifs; formal squares exclude these industrial motifs.
2. Reject the first small paving/snow sample: its obvious repeated white pattern
   looked artificial in-game. It was removed from the catalog and runtime. The
   existing reviewed native paving now forms continuous court/plaza circulation;
   urban block interiors no longer default to bare snow. The supplied landscape
   artwork retains its own settled snow. Village/open-country snow is unchanged.
3. Limit playgrounds and monuments to one of each per block, rather than repeating
   identical facilities across a single square. Other bays receive planting/parks.
   Reopen the 8P seed-1 and 12P seed-42/seed-7 close-ups, including both diagonals.

Before/failed-pass evidence:
`generated/iterations/before-courtyard-elements-12-42.png` and
`generated/iterations/courts-rejected-small-texture-12-42.png`.
Final close-ups are under `generated/native/detail-urban-generated-*-lab-city.png`.
These were opened and visually compared after the final generation, not just captured.

Every tested 8/9/12/16-player map still uses all **55 building motifs** (256 maps).
Each of the three final review exports uses all six landscape motifs, recorded
separately in `landscapeCoverage`; building counts remain in `buildingCoverage`.
Tests also check site dimensions, block containment, source reflection pixels and
non-overlap with shared access. Existing connected-door/bridge/emergency tests pass.

The expanded planner initially exceeded Jint's 128 MiB cumulative allocation limit
on larger maps. Site rejection now avoids temporary footprint arrays/closures and
uses precomputed forbidden cells. The fixed allocation cap is **256 MiB**, not an
unbounded retry or retained-layout-size claim; recursion, statement and time limits
remain unchanged. Native planning 2–16, 3P/16P deterministic archive/plan parity and
8P/12P decoded ground-pixel parity all pass. The real 8P and 16P menu/generate/lobby/
start workflows pass. A combined command timed out during its final UI run; only
that owned diagnostic process was stopped, and standalone 16P acceptance passed.

46 TypeScript tests, type-check, eight source-pixel tests and 376 Modular.Tests pass.
Build succeeds with four existing warnings. Active-map checks pass. Current 16P
runtime YAML exactly matches the 1740 existing baseline error lines, with no additions.

Scope: landscape compounds use conservative occupied footprints around their
furniture/fences. The surrounding paved lanes remain traversable; these are **not**
new parking, playground interaction or occupation mechanics. Remaining source
foundation/lighting limitations and long-match/network acceptance are unchanged.
The reviewed core no longer contains large **unassigned snow fields**; this is not
an assertion of perfect artwork or final gameplay/balance acceptance.

## Previous source expansion and denser core

Imported **15 newly supplied originals** from `city und village`, byte-for-byte,
with SHA-256 inventory entries and reproducible masks in `source-cuts-batch12.json`.
The catalog now contains **44 original building/compound motifs**, not counting
reflections. Twelve additions are industrial buildings/compounds; three are apartment
buildings with attached landscaped/play yards. The green yard pixels are original,
not winter-repainted. These whole compounds have provisional collision and are not
advertised as traversable public squares or new garrisons.

The original selection used all 29 families only across a union of seeds: the old
8P seed-1 map omitted six. Selection now tracks successful placements globally,
prioritizes unused fitting families, and retries alternatives after failed placements.
Village community buildings are included deliberately but capped at one each (two
on larger maps), so variety does not turn a village into mostly shops. Remaining
civic institutions get at most one planned street plot per residential block.

The expanded industrial set needs room. Two explicit fringe annexes accompany the
two objective campuses, selected **before parcels and actors**, without taking any
existing residential block. Loading doors prefer outward-facing plots to avoid
reserving access paths through the next shed. Tests compare residential bounds with
the pre-expansion catalog to prevent industrial sprawl into the housing core.

After inspecting the first 8P/12P native close-ups, a second layout pass:

- reduced the frequency of oversize three-cell frontage plots;
- reduced open waterfront courts from alternate blocks to one in three;
- planned secondary wings in sufficiently deep joined residential blocks, retaining
  two clear cells between inner and perimeter wings and open access at both ends;
- turned the supplied apartment yards inward instead of breaking street walls with
  repeated front gardens; no source cropping/repainting/offset camouflage.

A third native-view iteration found the main density loss: inward-facing entrances
were routing through unbuilt neighboring parcels and silently preventing their
houses from spawning. Side-wing parcels now leave a shared access band behind the
top row, and frontage door searches cannot consume other planned building plots.
In the reviewed maps this raises residential/civic buildings from 78 to **92**
(8P seed 1), 202 to **242** (12P seed 42), with **248** in 12P seed 7. Occupied
residential parcels are respectively **84/89, 230/247 and 237/244**. Tests require
at least 90% in these fixtures while retaining connected doors and protected access.
The prior pass is retained as `generated/iterations/expansion-before-shared-access-12-42.png`.
All three final close-ups were opened and inspected, not just generated.

All **44 motifs occur on each of 256 tested maps** (64 seeds each at 8/9/12/16 players).
This is per-map coverage, not a union or a mirrored-variant count. Smaller cities
remain spatially constrained; this does not assert all 44 on every 2–7-player map.
Generated review JSON now contains `buildingCoverage` with per-family counts and
an explicit missing list. Native/TS planning and pixel parity also pass; both river
orientations were viewed in-game again after the second pass.

Current close-ups: `generated/native/detail-urban-generated-12-000000{2a,07}-lab-city.png`.
The first-pass 12P close-up is preserved as
`generated/iterations/expansion-before-infill-12-42.png` for comparison.
The real 8P and 16P Urban menu/generation/lobby/start workflows were rerun after the
shared-access correction, without diagnostic
camera or visibility changes in the production map.

Validation: 45 TypeScript tests, type-check, native planning for 2–16 players,
3P/16P plan/archive parity and both 8P/12P ground-pixel comparisons pass. Eight
source-pixel tests and 376 Modular.Tests also pass. The build retains its four
existing warnings. Occupation regression passed without adding house-garrison claims.
Active-map checks pass; the current 16P runtime YAML matches the 1740 existing
baseline error lines exactly, with zero additions/removals. `git diff --check` is clean.

Remaining visual limits include provisional source foundations, coarse yard paving
and mixed baked lighting. The earlier soak below predates this expansion and is
**not** a performance result for the 44-motif layout.

## Earlier review loop: streets, gardens and settlement edges

The reference was reopened and compared at district scale, not only against a
whole-map thumbnail. Several build/run/inspect/correct passes were made:

1. Replaced unlimited row/column road lines with explicit street segments and tiers.
   Bridge approaches remain through routes; local streets terminate. Where a local
   street ends, compatible residential blocks join into a longer shared courtyard
   instead of retaining two artificial street fronts across an invisible road.
2. Removed the continuous detached-house fringe. Village lanes cluster around
   approach routes; lateral open land receives irregular winter groves. Village
   entrance facades now face existing lanes within one cell, avoiding recurring
   U-shaped paths around house backs. This was corrected after the first review.
3. Added one civic garden centre in smaller cities, one per bank in larger cities.
   Formal civic wings frame these spaces; motor-service buildings belong on approach
   roads instead. A trial using miniature shop art on civic corners was rejected in
   the close-up and replaced, not scaled up.
4. Reduced the industrial allocation from a radius to the actual block containing
   each industrial objective. The old radius swallowed much of some small cities.
5. Removed the blanket paving beneath residential blocks. Snow courts, narrow
   access paths and street sidewalks now read separately. Open quay courts also
   contain gardens rather than broad empty striped paving carpets.
6. Planted existing **native-size** `bits/winter/t01.win` and `t03.win` with the
   shipped `winter.pal`. No new tree art, scaling, repainting or reference-image
   pixels. Physical tree cells avoid roads, protected access, emergency aprons,
   resources and starts. Groves are seeded irregular clusters, not repeated crosses.
7. Ported the source road-mark/wear stamps into the normal C# exporter. The native
   8P seed-1 and 12P seed-42 exports now match **every ground sprite's decoded pixels**
   from the development exporter (89 and 123 unique sprites in this revision).
   Review views are no longer prettier because of CLI-only street markings.

`NativeAcceptance.ts --generated <lab> --detail` creates a temporary camera-only
variant at zoom 0.55. The source archive is untouched; evidence records both hashes.
Current views:

- `generated/native/detail-urban-generated-12-0000002a-lab-city.png`
- `generated/native/detail-urban-generated-12-00000007-lab-city.png`
- `generated/native/urban-generated-8-00000001-lab-city.png`
- Intermediate close-up: `generated/iterations/loop2-12-seed42-detail.png`

Bridge and two-lane emergency-access probes passed during these review runs, in
both river orientations. Runtime generation/start for 12P/16P, native planning 2–16,
repeatable 3P/16P exports, 42 TypeScript tests and 376 Modular.Tests pass. The build
succeeds with the existing four warnings; the active-map check passes. Current 16P
YAML lint matches all 1740 pre-existing baseline messages with zero additions.
These are regression checks, not a substitute for judging the images.

An 8-real-bot 3000-tick run was repeated after finding that the diagnostic camera
could drift to an edge and measure mostly void. `UrbanOverviewSize` is **opt-in soak
instrumentation only** and now pins the whole-city view every tick; production maps
never receive it. The final screenshot was inspected: the whole city, growing bases
and units are visible. At tick 3000: 1174 actors, p50/p95 34.54/41.89 ms, working set
2,921,238,528 bytes. This is a 30-FPS-capped two-minute measurement, not a full-match,
uncapped performance or balance certification. The rejected boundary-view evidence
is retained under `generated/iterations/soak8-boundary-camera*`.

Visual limits still visible: repetitive base architecture, some provisional facade
foundations and coarse industrial-yard treatment. The reference-level detailing is
**not declared complete** merely because the checks pass.

## Source-ground calibration: long apartment and wooden hall

Two concrete foundation mismatches are now corrected in the shared procedural
planner (not by scaling sprites or adding unexplained render offsets):

- `soviet-apartment-block`: its reviewed wall base extends outside the old generic
  2×2 collision area. It now occupies **3×2**, or **2×3** when reflected. Its original
  ground anchor and PNG pixels are unchanged.
- `wooden-utility-hall`: the old cutout anchor `[145,148]` was near a front corner.
  The foundation centre is `[110,101]`, corresponding to source `[136,158]`; the
  catalog and source-cut specification now agree. Its wall base also needs 3×2.
  Only anchor metadata changed, never the source/cutout pixels.

`foundation.corners` records source-sized wall-base points in cutout coordinates.
The hidden rear corner is explicitly documented as parallelogram reconstruction;
these are not roof/alpha bounding boxes. `buildingFootprint` projects the reviewed
points into ground coordinates and encloses them with native occupied cells.
Unknown families still use the provisional fallback: **two calibrated families do
not mean all 29 families or all facade offsets have been reviewed**.

Residential planning now allocates mixed two-/three-cell frontage parcels. Asset
selection only accepts fitting footprints. If a narrow building occupies a broad
plot, the remaining free strip is reserved as a passage rather than filled with
parked cars. The native exporter already consumes these dimensions, including the
whole-map river-axis reflection.

Run `npm run review-foundations` from `tools/urban-preview` for overlays in
`art-source/urban-warfare/reviews/foundations/`: green occupied footprint, red wall
base, blue catalog ground anchor. Overlays are review artifacts only. The historical
static sandbox retains its provisional placement scheme; the corrections to parcel
allocation and collision sizing described here apply to procedural maps.

Current verification: 39 TypeScript tests; 8 source-pixel Python tests; native planning
for all player counts 2–16; deterministic managed-runtime/TypeScript parity for
reflected 3P and unreflected 16P. Rebuilt and inspected native 8P seed 1 / 12P seeds
7 and 42; bridge and emergency access probes passed. Regular 12P generation through
the menu, lobby and game start also passed. The native occupation regression and
active-map check passed; current runtime YAML lint matches the 1740-message baseline
with zero new messages. Wider buildings now occupy wider plots;
the screenshots still show overly regular street grids and need further facade review.

## District-first planning and both river directions

Current implementation supersedes the corresponding open items in older entries:

- Streets are followed by explicit district blocks and nonoverlapping residential
  parcels **before** service, landmark or ordinary-building placement. Narrow leftover
  strips next to the bank roads and final edge road are no longer generated.
- Selected waterfront residential blocks are U-shaped quay courts. Their open spaces
  are reserved before actors are placed; buildings and parked cars cannot fill them.
  Ordinary enclosed courts and industrial working yards remain separate block forms.
- Village buildings use shared street setbacks and open rear yards instead of
  independently jittered two-dimensional grids. Their actual access paths are drawn
  as narrow dirt paths; only connected half-segments are drawn, avoiding overshooting
  crosses at dead ends.
- The reinforced river reach follows the projected urban blocks plus bridge abutments,
  not `[12, size - 12]`. Asphalt/sidewalk extent also follows the district blocks.
- Seed parity selects NW–SE or SW–NE. The latter is a physical axis reflection of the
  complete layout, not a mirrored minimap: native terrain, resources, spawns, building
  footprints, entrances, bridge decks and quay modules transform together. Building
  and structural sprites are reflected at native size, including anchors; no source
  file is overwritten or new texture painted. Both exporters and the lobby preview
  use the same projection contract. The stored planning JSON remains in canonical
  coordinates and explicitly records `reflected`.

Native game reviews: 8P seed 1 and 12P seed 7 now show SW–NE rivers; 12P seed 42 shows
NW–SE. All bridge round trips and both police/fire driveway lanes passed in these
three diagnostics. Regular runtime menu → lobby → game passed again for 3P, 12P
and 16P, with the 3P/12P runs covering both orientations. Native planning for every count 2–16 and deterministic
exports for reflected 3P / unreflected 16P passed; the matrix now also checks every
native water cell and quay count against the shared planner. All 37 TypeScript tests,
376 Modular.Tests and the build pass. Current 16P YAML lint matches the 1740-error
existing baseline exactly (zero added/removed messages).

Visual assessment: open quay courts and larger connected industrial areas are now
visible; the river follows either diagonal. The whole street grid still has too many
through streets, individual facade foundations are not fully source-calibrated, and
the rural surrounds lack landscape/yard detail. These images are not final visual,
competitive-balance, multi-client or performance acceptance. Earlier phase screenshots
are retained under `generated/iterations/district-first-12-seed{7,42}.png`.

## Street-family iteration after runtime integration

The residential planner no longer restricts each block to a repeated pair of
buildings. It considers the complete residential pool, tracks original-family use
along each named street across block boundaries, avoids the two most recently used
families and balances overused families. Mirroring does not count as another family;
failed placements do not consume frontage history. Existing source dimensions,
road reservations, courts and emergency access remain unchanged.

35 TypeScript tests pass, including 48 seed/player combinations checking populated
frontages for three or more original families and no identical adjacent facades.
The embedded kit and game were rebuilt; regular 12-player menu generation/start and
native bridge/service-access diagnostics for 8P seed 1 and 12P seed 42 passed again.
Native planning for every count 2–16 and byte-identical reconstruction for 3P/16P
also passed after rebuilding.

Visual review of `generated/native/urban-generated-12-0000002a-lab-city.png`:
individual frontages now mix more silhouettes, but the overall rectangular grid,
repeated courtyard shapes and abrupt detached-village fringe remain too mechanical.
This is a limited repetition fix, not acceptance of facade calibration or district
structure. The 8P seed-1 overview confirms that the smaller city has the same
remaining repetitive courts and overly sparse, regular fringe. The second river orientation and settlement-derived quay reach are still
open. Old screenshots and performance measurements do not certify this revision.

## Source review

`tools/urban-preview/ReviewCitySources.ts` inventories the external source directory
without modifying originals. The first review found 58 images, of which 24 were not
in the registered hash inventory (unregistered does not necessarily mean new).
Ten new standalone buildings were reviewed and added as `source-cuts-batch11.json`:
public halls, a police station, a fire station, administration, two university silhouettes, school,
a walk-up apartment and a service station. There are now 29 catalog building families.

Only exterior-connected background pixels are made transparent. A second inspection
found near-identical background color speckles, so their exact source colors were
added to the reviewed masks. Visible source RGBA pixels and native dimensions remain
unchanged. Existing cutouts were not regenerated during this import. Public buildings
are occasional landmarks with reserved forecourts, not repeated apartment substitutes.
No fire-service, education or refuelling gameplay is claimed for their silhouettes.

## Review loops and corrections

1. **Initial native overview:** isolated floor patches looked like a checkerboard;
   the natural river had large cell-shaped steps. Larger perimeter blocks replaced
   the detached three-cell residential grid. Random residential omissions were removed.
2. **Second native overview:** continuous parcel surfaces removed the checkerboard,
   but created too much empty paving. Shared snow-covered courts now have narrow paths
   following the actual reserved access lanes. Benches and lamps are placed in selected
   courts and civic forecourts. Main axes are wider and marked; secondary roads narrower
   and unmarked. No supplied art was resized to achieve this.
3. **Close native view at zoom 0.55:** the small shop-group asset looked like a miniature
   among full-size apartment blocks. It now belongs to village/outer-settlement parcels.
   Industry occupied too much of the 8-player example; its district radius was reduced,
   while retaining both refinery/pumpjack complexes and their supporting parcels.
4. **Additional seeds:** 8P seeds 1 and 7, 12P seeds 42 and 7 were loaded, photographed
   and run through native outward/return bridge probes. Seed 7 fixtures are hidden
   development maps, generated using `--review`, rather than added to the public menu.
5. **Shore clearance:** buildings now reserve additional separation from the curved
   shoreline, not merely avoid water-cell centers. This addresses foundation overhang
   near the rural bank transition.

The city reach is straight between logical u=12 and u=size-12. Both urban banks have
source-cut edging, with half-length pieces leaving correctly sized bridge mouths.
The near bank uses only the source curb cap: its retaining face is hidden by land.
Outside town the river bends smoothly with seed-dependent phases. Native terrain water
follows the channel; the artwork samples its continuous contour to avoid staircase
banks. Small partial-cell shore fringes are visual transitions, not subcell collision.

## Required emergency-service sites

Police and fire stations are excluded from the random landmark pool. The planner
guarantees one of each for 8 players and two of each for 12, with each pair on opposite
river banks. The user identified `Isometric_pixel_art_...-1202645408-0.png` as police;
the earlier fire-station-A classification was wrong and has been corrected to
`soviet-civic-police-station`. Original pixels are unchanged. Reviewed metadata
identifies frontage: police faces +v, the red-garage fire station faces +u;
horizontal reflection swaps the frontage axes. Each site has a protected 2×2-cell
forecourt and a direct two-cell-wide connection to a street. Buildings, parked
vehicles and even nonblocking civic furniture cannot be placed in that clearance.
Selection details identify `Feuerwehrdepot` or `Polizeistation`, without claiming
firefighting, production or occupation mechanics.

Hidden diagnostics send a tank into and out of **each lane** of every forecourt,
in addition to the existing bridge tests. Both public sizes passed these native
checks. The older `urban-fire-access-detail-lab-city.png` predates the police
identification; current acceptance reports are attached to the regenerated examples.

The confirmed police asset now has `civicRole: police`. Generated examples report
both station quotas and `missingServiceArt: []`. Regression tests cover real police
placement and explicitly remove its catalog entry to test genuinely missing art.
The old derived fire-station-A PNG is retained unused for history; the active police
cutout is byte-identical to it, and the external source remains untouched.

The regular Urban generator preset has since been implemented for 2–16 players;
see `urban-runtime-generation.md`. The second river orientation and police/fire
simulation mechanics remain open.

## Preview correction

Generated `map.png` is now a layout minimap with roads, buildings, water and resources,
cropped/projected like OpenRA's isometric preview so lobby spawn markers can align.
The static sandbox uses its actual composition preview instead of the theme cover.
The supplied theme cover is preserved unchanged and is now bound to the regular
Urban preset card only; it must not return as a map's lobby overview.

## Evidence and limits

`art-source/urban-warfare/generated/native/` holds per-run screenshots and map/DLL
hashes. `generated/iterations/round2-12-seed42.png` preserves an intermediate overview.
The `urban-detail-12-seed42-lab` image is a temporary camera-only diagnostic, not a
production map. Reports identify the exact tested revision; historical screenshots
and bot-soak reports must not be mistaken for tests of subsequent revisions.

32 TypeScript tests cover 128 seeded layouts, connectivity, reflected image pixels,
resource counts, quay module coverage, binary water, shoreline clearance and preview
bounds. Native probe completion validates crossings, not overall visual authenticity.
The earlier 3000-tick bot measurements are historical: the current denser layouts need
new long-match/performance measurements.

Still visible/open: overly rectangular outskirts and village road grids, sparse
landscape/planting, repetitive court shapes, facade-specific visual joins and exact
entrance/footprint calibration. Touching logical footprints do **not** prove that every
pair of supplied facade images joins seamlessly. Do not hide that mismatch by scaling
art or moving sprites away from their collision geometry. Ordinary-house garrisons,
manual seed controls and competitive economy remain separate unfinished work;
regular automatic-seed generation is now available in the game.
