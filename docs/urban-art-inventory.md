# Urban Warfare — supplied source inventory

Source folder: `mods/ca/bits/misc/buildings/`. Initial visual inventory completed;
original files unchanged. These are source scenes, not already integrated standalone
actors or terrain tiles. Most images are 256x256 and contain several objects, so
individual objects have substantially fewer pixels than a standalone 256x256 asset.
Do not silently enlarge them to pretend otherwise.

Current runtime status is documented in `urban-garrisons.md` and the milestones
below: income-building occupation/combat and live selection information now work;
the reference layout is static, while `seeded-urban-generation.md` documents the
development 8/12-player CLI generator. Normal in-game Urban generation supports
2–16 players; see `urban-runtime-generation.md`. Ordinary houses now have firing
garrisons, while income interiors retain their separate non-firing combat rules.

## Current foundation calibration

All **70 building grids** were screened in source overlays; **31** have explicit
base envelopes. Others retain conservative grids, not invented measurements of hidden
walls. The latest pass fixes old front-corner anchors on shop/timber/barn/service
assets and the snowy row-house yard, and gives school/administration/vaulted-factory
wings genuine 3x2 occupancy. Two new compounds could shrink to 1x2 after centering
on their reviewed bases. This metadata-only pass kept all cutout PNG bytes unchanged.
Hidden rear corners are explicitly inferred. See `reviews/foundations/audit.json`,
the normal/reflected overlays and `urban-city-review-log.md` for scope and native checks.

## Complete source-folder sweep: batches 18–29

The recursive external-source inventory contains **99 PNGs**. Each is now accounted
for by a usable cutout/component or a ground donor. The catalog has **120 cuts**:
70 building motifs, seven large sites, nine small sites, two river boats, four ground
donors and 28 other props/bridge/road pieces. Registration is not a claim that every
pixel or clipped parent scene became an actor.

- Added native fountain, picnic, winter shrub and tree/bench plots. Small ground
  diamonds remain complete; the tree/bench cut is 128x94 because branches extend
  above its 128x64 ground plane. Four exact donor-white variants are removed before
  copying, avoiding transparent ground holes or floating white speckles.
- New workshop/barracks, town-shop/tower, village and bridge-keeper cuts retain native
  pixel density. Clipped neighbors and sketched cars are excluded; a bounded roof
  repair removes an occluding neighboring wall using original roof pixels.
- Oil-source variants replace one existing objective of each type across the paired
  banks. They do not create extra income objectives or outward-firing oil garrisons.
- Two intact boats are salvaged from the Chinese canal sheets. Their pagoda buildings
  are not inserted into Soviet blocks. Boats are non-blocking water decorations,
  reflected with the river and kept away from bridge mouths.
- A complete standing masonry wall is an industrial-only site, capped at one per map.
  Its vertical face is intentional wall artwork, not a returned landscape plinth.
- Road/paving sheets supply reviewed native surface diamonds. Tiny rectangular
  samples produced repeated chevrons and were rejected; larger rhombi now tile by
  **integer translation**, never scaling or recoloring. Natural riverbanks keep the
  previous source; village rut orientation follows the physical road axis.
- The clipped repair-hut/clock-tower source contributes an intact maintenance crate.
  The incomplete parent building is not falsely advertised as reconstructed. The
  separate intact keeper house uses ordinary garrison behavior, not automatic repair.

Every repair/mask is recorded in `source-cuts-batch*.json`; originals are hash-checked.
`source-review/inventory.json` lists all 99 files and their uses. Native focus captures
and rejected iterations are retained under `generated/`.

## Previous small-site work: batches 15–17

Four small 1x1 motifs are now available: complete supplied tree/bench and service plots
(batch 15), plus reconstructed play/seating corners (batches 16/17). The latter use
explicitly authorized cut-and-paste of native source pixels to make complete **128x64**
ground diamonds. No scaling or painting. Original source PNGs are unchanged and hashed;
every restoration/copy is listed in `repairs` with bounds and a reason.

Review: `reviews/small-sites/reassembled-native-pixels.png`; native images and current
validation are recorded in `urban-city-review-log.md`. No assertion that shoreline or
city-wide snow inconsistencies are resolved by these additional motifs.

## Previous supplied expansion: batch 13

All 17 new supplied originals are inventoried/copied byte-for-byte. Eleven building
motifs bring the building catalog to **55**. Six separate landscape motifs supply
parks, a playground, planting strip, parking/service yards and a monument square.
`source-cuts-batch13.json` records exact exterior-connected backdrop masks and native
anchors; no resizing, recoloring or source-image modification. Landscape sites have
explicit conservative 2x2 footprints (corrected to 2x3 for the narrow strip,
swapped on reflection).
The original all-around margins have since been replaced by shared connected
alley access. These are visual compounds, not new occupation/parking mechanics.

At the user's request, the six exposed landscape plinth faces are now masked off
below reviewed `surface_edge` polylines; native top surfaces/furniture remain intact.
Ground anchors reference the retained top planes. Buildings and original source PNGs
are unchanged. The planting strip's earlier 1x3 estimate is corrected to **2x3**
(3x2 reflected). See `reviews/plinths/trimmed-composite.png` and the native close-ups.
The derived one-cell bed from batch 14 was withdrawn after the user identified
clipped neighboring paving/fences. Batch 14 is now empty; complete/reassembled
small plots from batches 15–17 replace it.

An experimental tiny paving sample was rejected after native visual review because
its snow repeated conspicuously. It is not in the shipped catalog/runtime. Courts
instead reuse the previously reviewed native paving; supplied snow remains on the
landscape modules and outer terrain. See the current review log for before/after
screenshots, six-motif coverage and runtime acceptance.

## Previous supplied expansion: batch 12

Fifteen additional 256×256 originals are imported byte-for-byte and inventoried in
`source-hashes.json`; `source-cuts-batch12.json` records their exterior-connected
background masks and provisional ground anchors. Twelve factory/workshop/warehouse
motifs and three apartment-with-yard compounds raise the building catalog from 29
to **44 original motifs**. No resizing or repainting; reflected variants do not count
as additional source families. Attached greenery, equipment, vehicles and fences
remain source pixels, not separately spawned gameplay entities. Whole yard compounds
still have provisional collision; they are not new walkable public-square assets.

The procedural generator now allocates fringe factory annexes and prefers unused
fitting motifs. The new apartment yards face inward into residential blocks. See the
latest native screenshots and per-map coverage evidence in `urban-city-review-log.md`.

## Initial classification by visible contents

| Sources (PNG filename stems) | Classification / extraction candidates |
| --- | --- |
| city_buildings-1965092624-0, city_buildings-224831740-0, city_buildings-37591774-0, city_buildings-671001408-0, city_buildings-914674145-0 | Dense city: multi-storey apartments, shops/corner buildings, roof tanks, fire escapes. Cars/vans and street furniture where unobscured. Rear buildings are often occluded; cropped facade fragments are not complete standalone buildings. |
| village_buildings-1193763147-0, village_buildings-214923985-0 | Village/loose settlement: timber houses, barns/outbuildings, wells, fences, vegetation and small yard props. Best initial candidates for relatively isolated buildings. |
| village_buildings-18637419-0, village_buildings-2100749753-0 | Rural clusters: houses, barns, carts, fencing and yard objects; windmill in 18637419. Snow patches and baked terrain need separate review before combining with other districts. |
| city_roads-1825452772-0, town_roads-879967796-0 | Urban paved intersections, sidewalks, crossings/markings, cars, vans/trucks, lamps/poles, benches and bins. Despite its name, town_roads depicts a fairly dense urban scene. |
| paved_roads-991488041-0 | Industrial/peripheral paved-road scene, military-looking trucks, fencing, barrels/crates, poles and ground patches. Do not classify armed/military vehicles as ordinary civilian cars. |
| village_roads-184354158-0 | Rural dirt-track intersection and low-density roadside buildings, wells/fences/gardens. Potential outer-settlement ground/detail references; not a finished seamless tile sheet. |
| barracks-1065902500-0, barracks-1587415456-0 | Military/industrial compound scenes: brick halls, watchtowers, fences, supplies and military vehicles. Separate category, not automatic civilian garrison or civilian traffic content. |
| infantry_wooden_barr...-1174669056-0, infantry_wooden_barr...-1653080959-0 | Wooden barracks/outbuilding and compound. First image has a relatively isolated long hall; second includes yard/vehicles and snow. Peripheral utility-building candidates, subject to scale/style review. |
| bridge_repair_hut-1686237632-0, br_ckenh_uschen-1349403680-0 | Existing bridge-related references, including a stone bridge scene. Preserve earlier supplied assets and existing runtime bindings; no automatic replacement by this inventory. |
| research core, statue of liberty | Existing special-purpose/landmark assets. Preserve and exclude from automatic generic urban cutout processing. |

## Binding art-method constraint (user clarification)

Use **cut-and-paste from the supplied artwork only**. Do not generate new artwork,
paint invented missing facades, procedurally synthesize textures or use generative
inpainting to complete objects. Source-derived cutouts/masks and rearranged source
pieces are allowed; preserve originals and record provenance. An incomplete object
is not permission to invent its hidden parts: use a complete source alternative,
retain a coherent group, or request additional source art from the user.

The required result is a reusable kit that can build **checkerboard/grid street
layouts with buildings placed independently inside the blocks**, not a set of
fixed neighborhood screenshots. Roads and buildings must be separable. Need clean
straight segments in both isometric axes, matching crossroads, T-junctions/corners,
end/edge treatments and compatible sidewalks. Check repeat seams, road widths,
sidewalk joins and native pixel density in a multi-block assembly. Buildings need
clean silhouettes, usable ground anchors and footprints that fit the block lots.
No cars, poles or building fragments accidentally baked into every repeating tile.

The user can generate additional sources. Maintain a concrete missing-piece list
with desired object, view, dimensions/pixel density and connections. Ask for missing
source pieces rather than silently manufacturing substitutes. Native-grid placement
must fit the artwork; do not distort source pieces to force incompatible joins.

## Local source review follow-up

The source folder on this workstation is
`D:/SharedShitzens/src/openRA/retrodiffusion/city und village/`.
Five additional external scenes were visually inspected after batch04; they have
not been copied into the pinned source inventory or approved as standalone assets:

- `town_buildings_and_r...-255072946-0.png`: overlapping urban block, vehicles,
  sidewalks and junction. Lower facades of rear buildings are occluded.
- `town_buildings_and_r...-402808012-0.png`: larger pitched-roof urban houses;
  foreground poles/trees and neighboring structures require careful masks.
- `town_buildings_and_r...-524029191-0.png`: coherent shop/industrial block and
  vehicles; overhead wires/poles complicate separation.
- `village_buildings_an...-1843402132-0.png`: timber village, snowy road, fences;
  potential outbuilding candidates, not a clean modular road sheet.
- `village_buildings_an...-223295532-0.png`: snowy village crossroads and houses;
  fences, trees and edge cropping prevent treating the whole scene as a kit.

These scenes do not establish a complete four-corner sidewalk kit. Prioritize
new isolated sidewalk corners with matching widths/lighting, complete independent
city buildings and bridge/approach pieces in both isometric axes. Keep generous
margins and avoid baked-in foreground props. Do not fabricate hidden facades.
The previously requested second zebra-stripe orientation was found in the
existing source and does **not** require new generation.

Batch05 adds that source-only stripe to the cutout catalog and light/dark review
sheets. All eight existing source/road tests pass locally; this does not establish
runtime integration, completed sidewalk joins or gameplay validation.

## Batch06 — isolated Soviet buildings and scale review

Six supplied single-building images were copied byte-for-byte from the local
external source folder into `mods/ca/bits/misc/buildings/` and pinned in
`source-hashes.json`. `source-cuts-batch06.json` records exact exterior-background
palettes, provisional footprint-center anchors and the unmodified source pixels:

| Cutout | Source filename suffix | Notes |
| --- | --- | --- |
| `soviet-district-bank` | `912952968-0.png` | Complete bank; economic behavior not installed. |
| `soviet-brick-warehouse` | `1488312015-0.png` | Original concrete plinth retained as part of the asset. |
| `soviet-village-shop` | `127235257-0.png` | Steps and blank sign retained. |
| `soviet-apartment-block` | `1173458087-0.png` | Flat, uniform source roof retained without repainting. |
| `city-brick-shop-apartments` | `630295844-0.png` | Attached fire escape/awning retained. |
| `soviet-brick-workshop` | `77675758-0.png` | Complete standalone workshop. |

Initial flood removal left near-identical background speckles. Light/dark review
identified them; the masks now list the actual one-channel background variants
explicitly. Only exterior-connected background pixels are removed; no tolerance
recoloring, resizing or synthetic repairs are used. Original files remain intact.

`road-core/native-grid-assembly.png` now shows nine blocks on a 15x15 native-cell
board, placing all six new buildings alongside older village houses and vehicles.
The old assembly remains in `reviews/batch04/native-grid-assembly.png`. This is a
scale/placement comparison, **not** the proposed full city layout or an engine
render. All eight existing source/road tests pass with the new catalog.

Review finding: the new full-image buildings have visibly different scale/detail
from small objects extracted from old multi-object scenes. The user reviewed and
accepted this size comparison; retain current native proportions rather than
applying a blanket resize. This visual approval does not establish gameplay
footprints or entrance alignment. Ground anchors remain provisional. Continuous
sidewalks, footprints, collisions, income/interior combat and the river are not
part of this montage. Oil scenes, bridges, embankments and road transitions remain
separate extraction/integration work.

## Batch07 — dense-block layout and isolated industrial sources

Five more supplied standalone sources were copied byte-for-byte and hash-pinned:
`423498218` (pumpjack), `2057268972` (small factory), `1510673809` (rusted warehouse),
`104560345` (weathered apartments), and `1014421071` (compact refinery).
See `source-cuts-batch07.json` for exact filenames, exterior palettes, provisional
anchors and masks. The isolated oil sources supersede the need to extract whole
industrial compounds from the earlier crowded scenes for this visual test.

Large enclosed pumpjack openings and the two top refinery pipe loops use explicitly
recorded background-pixel seeds for the same palette flood. This avoids keying out
matching gray pixels inside roofs/machinery. Fine lattice/ladder gaps still require
close review; the pumpjack is a static pose, not an animated runtime actor.

User clarified that the city must be compact, not single buildings surrounded by
large empty snow lots. The current `road-core/native-grid-assembly.png` now tests
three four-building urban blocks, a four-installation industrial block and a
progressively looser village fringe on a 19x19-cell board. All building pixels stay
at native scale. The prior size-comparison montage and its placement provenance
are preserved in `reviews/batch06/`. Source art remains independently placed, not
baked into fixed neighborhood sprites.

This is still a composition study: full sidewalks, urban ground treatments,
entrance/collision validation and actual map/pathfinding integration remain open.
The road corridors are visible but not engine-validated. Oil occupation, income,
interior combat and the river crossings are not implemented by this montage.

## Batch08 — first river, quay and bridge composition

The supplied standalone stone road bridge (`836660322`) and second-axis quay wall
(`896650355`) were copied unchanged and hash-pinned. Batch08 extracts the full
bridge and a bounded 64-pixel upper-wall/curb run from the quay source, avoiding
its clipped right-hand edge. The wall is cut down, not vertically scaled.

`art-source/urban-warfare/river-study/urban-river-preview.png` is a separate
native-density composition: dense blocks on both banks, a waterside industrial
compound and two inner-city bridge crossings. The straight canal runs to both
boundaries without an outer land bypass. The earlier dense-block montage is not
replaced. Sources and placements are recorded in the adjacent `provenance.json`.

The standalone TypeScript tool is documented in `tools/urban-preview/README.md`.
Its quarter-cell layout tests check bank separation, each bridge independently
connecting the banks, and land-only building anchors. This is not native movement,
bridge footprint or height validation. It is not a procedural city generator.
Water uses existing Rubberduck source pixels, with no invented river texture.

Visual review: bridge approach/quay joins still show gaps and need dedicated
fitting. Far-bank upper wall is a source-derived run; the near bank currently has
only an existing curb because opposite-facing full quay art is absent. Request a
matching opposite-bank wall and suitable abutment/end pieces rather than mirroring
lighting or painting missing connections. Chinese bridge scene sources were
inspected but not used in the Soviet-city composition.

### River bridge-detail refinement

The first river image and provenance are archived in `river-study/initial/`.
The current image replaces bank-side snow strips with native-density paving copied
from the supplied quay top. Its exact parallelogram origin/basis is recorded in
provenance. Repeating slab seams remain visible; this is not approved seamless art.

Quay modules now have per-pixel opening masks at the bridge approaches instead of
skipping full modules. Crossing road width better matches the supplied bridge deck.
`river-study/bridge-detail.png` is a native-resolution 640x384 crop for reviewing
the first bridge and both landings. Visual review confirms the large missing quay
sections are reduced; final abutment materials and the near-bank treatment remain
unfinished. No bridge or building has been resized or mirrored.

Five TypeScript layout tests pass, including promenade separation from water and
clear road openings in the quay mask. These still test abstract layout, not native
OpenRA collision, bridge elevation, destruction or pathfinding.

## Batch09 — unified street treatment and finished-context composition pass

User requested a larger uninterrupted work pass instead of frequent small preview
iterations. The current river composition now uses the same asphalt source as the
bridge, with separately extracted cracks and yellow paint in both isometric axes.
No crack textures are synthesized. `source-cuts-batch09.json` records six new cuts:
two road fractures, two lane-paint directions, a streetlamp and a bench. White
crosswalks reuse the existing source stripes. Their paint is clipped to roads;
no road or marking is drawn into river water to fake a crossing.

The dense city blocks now have service courtyards, source-cut sidewalk edges and
a small paved bank forecourt. The industrial block has its own darker yard.
Streetlamps, benches and parked vehicles are placed separately; village groups gain
outbuildings, dirt approaches, carts and wells. All art stays at native size with
original lighting. Props and buildings share depth ordering. These are static
visual placements, not simulated traffic or working income buildings.

Current outputs are `river-study/urban-river-preview.png`, `bridge-detail.png` and
`district-detail.png`. The preceding bridge-focused result is archived in
`river-study/bridge-refinement/`. `provenance.json` records source and tool hashes,
terrain donor regions, geometry masks and every sprite stamp.

Eleven TypeScript tests and eight Python source/road tests pass; TypeScript checking
passes. New tests cover the actual stamp-mask helper, pavement translation at
native scale, water priority, courtyard boundaries and off-road prop anchors.
The picture was reviewed at whole-district and bridge/detail scale. Remaining
limitations: repeated paving seams, provisional curb corner treatment, a straight
canal rather than dynamic river geometry, and no native collision/bridge-height,
playable map, income or interior-combat integration. Do not confuse this larger
composition pass with completion of those gameplay systems.

## Native development-map milestone

The current source kit has now been loaded in the actual game, not only the image
renderer. `mods/ca/development-maps/urban-river-lab.oramap` is a hidden, self-contained
sandbox with independent building/prop/quay actors, provisional native blocking
footprints, and two real GroundLevelBridge actors over Water terrain. Ground pixels
are adapted as deduplicated non-blocking cell decorations; they are not a finished
production tileset. Global gameplay rules and normal map selection are unchanged.

`art-source/urban-warfare/native-review/native-city.png` is the engine screenshot.
`acceptance.json` records map/engine hashes and successful outward-and-return
movement of the medium-tank and conscript probes. This establishes basic native
loading and traversal, not final collision quality, unit-size coverage, bridge
combat/destruction, income or indoor combat. The camera was adjusted after review
to keep the city visible beside the sidebar.

The local ignored engine sources have an existing patch conflict and stale
binaries. Acceptance used an isolated clean archive of the configured engine commit
plus registered patches and a fresh build, without resetting the local engine.
See `tools/urban-preview/README.md` for reproduction and limitations.

Validation: 15 TypeScript tests and native movement/screenshot acceptance pass.
Full YAML lint remains red with 1740 mod-level errors; a minimal custom-map baseline
reports exactly the same error messages/count, with no new urban-map errors. Do not
report this as globally clean lint. Dedicated tests do not waive the lint backlog.

### Pumpjack overhang and local engine follow-up

User spotted the pumpjack extending beyond its lot. Its source foundation is long
in one cell axis, so the old generic 2x2 footprint and front-row placement were
inappropriate. The industrial compound was rearranged as a whole: the pumpjack
now occupies a dedicated 1x4 strip, the factory/warehouse/refinery have disjoint
explicit native cells, and the two parked vehicles were moved out of those cells.
No art was resized, cropped to conceal the problem or repainted.

`UrbanFootprints.ts` records the source-space foundation polygon and native cells.
Regression tests demonstrate that the old placement crosses the street, while the
new foundation stays off roads/water and inside its occupied footprint. Industrial
cell overlap and parking anchors are checked separately. Other buildings' bounds
remain provisional. The new map and native screenshot were regenerated and both
movement probes still pass.

The local engine build failure was also repaired without resetting its source.
Patch targets were backed up; the older partial selection-decoration implementation
was upgraded, the identical existing test preserved, and all remaining registered
patches applied. Repeat preparation succeeds without changes, `make.ps1 all` builds
with zero errors (existing warnings remain), and the two selection-decoration tests
pass. The latest native acceptance runs on this repaired local `Game/engine`, no
longer requiring the temporary isolated build. Seventeen TypeScript tests pass.

### Batch10: new apartments, parked vehicles and selectable development map

The two newly supplied `...-2065393077-0.png` and `...-1248222867-0.png` apartment
buildings are now hash-pinned, extracted at native size and placed in the city.
A red sedan, loaded handcart and wooden barrel were cut from existing sources;
the catalog contains 46 cutouts. The city/village/industrial layout now has nine
parked vehicles, plus the existing lamps, benches and wells and additional yard
barrels/cart. Vehicles have separate occupied native cells; small furniture remains
non-blocking. Tests reject parking on roads/water or in occupied building cells.

At the user's request, `[DEV] Soviet Winter City` is now exported into the System
map folder as `mods/ca/maps/soviet-winter-city-dev.oramap`, with Lobby visibility and
the Development category. It is an exploration sandbox with one human slot, tank
and infantry, not a finished skirmish scenario. Its units receive no automatic
probe orders and it takes no automatic screenshots. The hidden diagnostic sibling
remains available for reproducible movement checks. Use Singleplayer → Skirmish → Tactical → Urban Maps after rebuilding the menu code
with the running game closed. Lobby visibility alone was insufficient for YMCA's
curated setup wizard; the dedicated urban pool now fixes that integration.

Nineteen TypeScript tests pass, and native diagnostic movement/screenshot acceptance
passes with the new buildings and parked-vehicle blockers. Public and diagnostic
packages share identical actor placements, terrain and art; tests verify that only
the map metadata and diagnostic rules differ. Subsequent native UI acceptance now verifies the actual visible city row and
selection into the skirmish lobby. It still does not establish completed
income/interior combat.

Standalone dumpsters, pallet/crate stacks, fences and loose firewood still need
clean source silhouettes. Do not invent concealed faces from clutter attached to
existing buildings; the inspected attached woodpile was not exported as standalone.

### Actual chooser integration and supplied cover art

`SkirmishSetupLogic` now exposes Urban Maps in Tactical mode, separately from the
unchanged three-map Handcrafted pool. Server-provided allowed-map pools still apply;
archived diagnostics remain excluded. `--check-active-maps` passes with this policy.
`PickerAcceptance.ts` drives real menu callbacks and requires the visible map row
and the selected city UID in the lobby. Screenshots and the passing report live in
`native-review/urban-{button,chooser,lobby}.png` and `picker-acceptance.json`.

The supplied urban cover `Map Preview/game_map_like_treasu...-690451201-0.png` is
copied unchanged to `bits/misc/map preview/Urban Warfare.png` and used as public
`map.png`. This is thematic cover art, not the geometry of the development map.

The user's running OpenRA instance locked the main CA DLL during the rebuild.
No user process was killed. The new code built successfully in the isolated patched
engine, where chooser/lobby acceptance passed. Close the game and rerun
`make_all_n_launch.cmd` to replace the locked local binary and expose the button.

### First functional occupation/UI milestone

Bank, pumpjack and refinery now use map-local occupation, income and timed interior
combat. Buildings can be selected for live type/owner/capacity/income/status; own
occupants can be evacuated through the real selection-panel button. Ordinary
residential/village buildings explicitly remain non-occupiable. The public bank
starts with two enemy defenders and the player's squad has rifle/flame/rocket
variants. Source art is unchanged. See `urban-garrisons.md` for exact provisional
rules (including no interior kill XP and no bank neighborhood formula).

The local main engine builds successfully. All 375 Modular.Tests and 20 urban
TypeScript tests pass. Native occupation acceptance verifies real entry orders,
income, the single four-second deadline, late arrivals, ties, capacity, zero-strength
eligibility, attacker retreat, destruction cleanup and the real evacuation button
with panel refresh to `0 / 6`. Both crossing return routes still pass. A separate
real-menu run starts the public map and verifies its two bank defenders with no
diagnostic automation present. Evidence: `native-review/occupation-city.png`,
`occupation-acceptance.json`, `urban-public-city.png` and `picker-acceptance.json`.
Current map YAML lint still has 1740 errors, exactly matching the minimal baseline
message multiset; `gameplay-yaml-lint-comparison.json` records this, not a clean lint.

This is gameplay progress on the **static test layout**. Seeded city generation and
functional outskirts beyond the explicitly marked income objectives are still open.

### Seeded 8/12-player native generation

`tools/urban-preview/CityGenerator.ts` and `GeneratedCityMap.ts` now generate new
native city layouts from unsigned seeds. All catalog building families are available,
including the previously unused brick warehouse and small shop group. The user's
new permission to mirror buildings is implemented as exact horizontal pixel
reflection, with adjusted anchors, 1x4/4x1 pumpjack occupancy and reserved approaches.
Original source files and native sizes remain unchanged.

The examples contain 147 buildings (8P, seed 1) and 275 (12P, seed 42). Banks are
limited civic objectives; industry forms two districts; village houses use setbacks
and positional variation. Native snow template 4500 preserves the authorized sand
derivative's pixels and adds only frame metadata. Ground batching avoids thousands
of separate floor actors, and resource cells remain uncovered for real rendering.

128 layouts pass planner checks. Both example maps pass native bridge round trips
and actual picker/lobby selection. Separate 3000-tick runs with eight and twelve
real bots record construction, income, casualties, frame cadence and memory; this
is not full-match performance or competitive balance certification. Evidence and
remaining work are detailed in `seeded-urban-generation.md`.

Generation still uses the CLI; the in-game seed control and ordinary village-house
gameplay are not done. No final approval of visual authenticity is claimed.

## Extraction rules / next work

- Categorize each extracted object separately, even if one scene supplies buildings,
  vehicles, roads and props. Record source crop/mask, district use, ground anchor
  and completeness. Building density is assigned by placement, not just filename.
- Keep only genuinely separable silhouettes as direct cutouts. Flag overlapping,
  clipped or hidden faces as source gaps; request additional artwork when existing
  source cuts cannot supply them, rather than inventing or exporting broken faces.
- Classify parked vehicles by actual appearance and available facing. Poles, wires,
  pedestrians and adjoining shadows must not remain accidentally attached.
- Road surfaces require native-grid joins, consistent widths and clean junctions;
  scene cutouts alone do not provide all missing road pieces.
- Snow/season, pixel density and perspective must be reconciled coherently before
  mixing sources. Do not overwrite source pixels while experimenting.
- Source-only cutouts now include timber/log houses, a porch cottage, barn, wooden
  utility hall, a coherent three-building city group, wells, a handcart, passenger
  cars, a minibus and delivery truck. See `art-source/urban-warfare/cutouts/`.
- `tools/prepare_urban_source_cuts.py` consumes `source-cuts*.json`, checks pinned
  `source-hashes.json`, and records masks, crops, initial ground references and donor
  patches in `cutout-catalog.json`. A replaced/new source requires re-inventory;
  old cut coordinates must not silently be applied to another image.
- Internal light/dark reviews under `reviews/current/` drove corrections to roof
  silhouettes, foreign building fragments, fence/asphalt remnants and vehicle
  extents. The porch cottage's baked chimney smoke is removed using a bounded patch
  of shingles from the **same roof**, not painted or generated replacement pixels.
  The city group's annexes stay attached because they obscure the main building's
  lower walls; they are not falsely catalogued as three complete independent houses.
- Every visible RGBA pixel must match the source or an explicitly recorded 1:1 donor
  patch. No blending, resampling, mirroring or texture synthesis. Ground references
  are provisional art anchors, not approved engine actor centers/footprints.
- Initial-cut evidence is retained under `reviews/initial/`; the reviewed next batch
  and its assembly are archived under `reviews/batch02/`.
- A separate **road-core** test now composes straight/corner/T/cross connections
  on the 128x64 native grid by pasting an actual asphalt source crop and applying
  binary geometric masks. `tools/prepare_urban_road_core.py` also tests the allowed
  sand-to-snow color shift and arranges cutouts independently inside several blocks.
  Tile-edge snow overdraw was found in review and removed by drawing all asphalt
  overlays after the ground layer. Large buildings are given larger lots, and test
  vehicles are placed off the main streets.
- Source-cut lane dashes now cover both street axes; copied zebra-stripe pieces
  form a crossing in one orientation. A bounded exact-palette mask removes asphalt
  and pole remnants without recoloring the retained paint. `marking_stamps` records
  every placement; markings are clipped to existing road coverage, not used to
  expand roads. Batch05 now extracts an unobscured zebra stripe for the other
  street axis from the existing city-road source; placement into the road assembly
  is still pending. No mirrored or rotated replacement was needed.
- `source-cuts-batch04.json` also isolates a genuine rounded east-facing pavement
  corner, a plain paving strip, and a curb strip beyond the original drain.
  `tools/prepare_urban_sidewalk_sources.py` checks repeated straight runs in both
  native axes. Keeping the original drain-containing strip separate avoids repeated
  drains along an entire block. These source runs are not yet four-sided loops.
- This is an internal Pillow assembly, **not an engine render or finished street
  kit**. Complete curb/sidewalk joins, the remaining marking variants, material transitions, more building variety,
  collision footprints, garrison ports and native runtime registration remain
  pending. The uniform asphalt core is not presented as final urban street art.
- `tools/test_urban_source_cuts.py` checks donor provenance, source replacement
  rejection, reproducible source pixels, snow alpha preservation, connected road
  masks and source-only marking composition without changing road alpha coverage. These checks do not establish artistic acceptance, gameplay or pathfinding.
- After development checkpoint `87dd31d0` (pushed to `isometric`), extraction
  continued with two native-density sidewalk/curb source strips in the two street
  axes (`source-cuts-batch03.json`). These are isolated source fragments, not yet
  seamless edge modules. Repeated drains/details, end cuts and corner joins still
  require review before they are added to the road assembly.
- Winter setting and supplied menu-preview source are recorded in
  `urban-warfare-map.md`. The suggested sand-to-snow color-shift exception applies
  only to terrain, not to generating/repainting buildings or vehicles.
