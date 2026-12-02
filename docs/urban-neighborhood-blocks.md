# Urban: coherent sub-blocks — local implementation, 2026-11-29

User feedback: keep the outer street blocks, but organize their interiors as
neighborhoods: roughly half housing, a quarter connected park, a quarter a civic
site, with campus/industrial variants. Do not scatter unrelated fenced sites into
every vacant cell. Screenshots also identified an oversized wall and source-art
plinths. This change addresses layout/circulation; it does not declare all artwork
or Urban gameplay finished.

## Implemented

- `CityGenerator.ts` now publishes `subBlocks`, disjoint integer rectangles that
  cover each urban block. Land use is assigned before ordinary building placement.
  The existing streets, river, crossings, starts and starting resource policy remain.
- Mixed perimeter blocks allocate approximately 50% housing, 25% park and 25% civic
  land (rounded to cells). Civic squares split campus/park; quay blocks put their
  park on the waterfront. Industrial blocks retain work yards. Tiny layouts can
  allocate a separate administrative parcel inside an industrial block rather
  than put a bank inside an emergency-service forecourt.
- Existing street-facing fire/police garages anchor subdivision orientation.
  Their building and complete two-lane forecourt belong to the same exclusive
  civic parcel. No bank, bridge-keeper hut, civilian vehicle or other institution
  is scattered into that compound. Garage exits stay clear and directly join roads.
- Homes are placed only in housing parcels. Institutions use civic parcels; larger
  university/administration sites can have a second related wing. Source families
  remain available across seeds, but every map is no longer forced to be a complete
  asset showroom. This is an intentional layout change, not a performance shortcut.
- Parks get a street-connected edge promenade before furniture, one principal
  landscape motif, bounded tree planting, and benches/lamps alongside paths.
  No blanket filling of residual cells with fenced miniature sites.
- Park ground stays snowy, paths are paved, and civic forecourts share a coherent
  paving surface. Native C# and TypeScript exporters have matching raster changes.
- `urban-court-service-yard-wall` is excluded from generated placement. Original
  source/cutout PNGs are untouched, including the wall; nothing was repainted.
- Updated the runtime kit and the 8P seed1 / 12P seed42 review and public packages.
  The exporter retains displaced archives byte-for-byte and preserves their UIDs
  under development-maps; existing saves/replays are not converted to a new layout.

## Native iteration / validation

First render showed parks too sparse and footpaths visually too close to asphalt.
Added park planting and consistent civic paving. A later fire-station close-up
revealed an unrelated bridge-keeper hut in its campus; made service parcels exclusive
and reran the small-map matrix to ensure banks still receive their own parcels.

- Planner/neighborhood tests: 31 passed. They check land-use partitions, seed
  determinism, actual connected painted walkways, clear service forecourts,
  source-family variety, and river/start/resource/door connectivity.
- New neighborhood matrix covers every player count 2–16, including signed-seed
  bit patterns. Additional 384-layout exploratory sweep also checked connectivity
  during implementation; current checked-in tests are the reproducible acceptance.
- Native installed runtime: 2–16 players; native/TS layout equality and byte-identical
  repeat exports for 3P/16P; all 88 (8P) / 125 (12P) ground chunks pixel-identical.
- Real menu workflow passed: Tactical -> Urban -> 8 players -> Generate -> lobby
  -> Start. Final fresh support profile `ymca-ui-probes/urban-jSdk2U`, after the
  emergency-parcel exclusivity refinement. Earlier menu pass: `urban-j6gZho`.
- Final native 8P overview: `ymca-urban-acceptance-GEsedw`.
- Final native 12P fire-station focus: `ymca-urban-acceptance-3gWobD`.
- Park close-up/movement run: `ymca-urban-acceptance-ReGeMN` (before the final
  emergency-parcel-only refinement).
- Movement fixtures test bridge crossings, both garage lanes, house approaches,
  and park approaches, outward and return with real tank/infantry actors.
- Important fixture correction: in an open park the engine can legitimately choose
  a shorter route over snow. An initial 8P park probe rejected that shortcut.
  Park probes now issue explicit adjacent waypoints along the painted promenade;
  they still validate native paths and every occupied cell against the corridor.
  No invisible blockers were added to public parks. Existing house/bridge/garage
  probes retain direct native path selection; the new setting is diagnostic-only.
- 376 C# tests and 9 source-pixel tests passed; TypeScript type-check passed.
- Complete TS suite: **63/64**, not fully green. The unchanged static prototype's
  report already has stale catalog metadata in fetched commit `a90bdcf1`:
  committed/current catalog SHA256 starts `c7ecbdd7`, whereas committed
  `river-study/native-map-report.json` expects `9c453cfc`. The ground-layer hash
  matches. Verified using Git HEAD blobs, not inferred from this working diff.
  Do not change the expected hash merely to hide that separate stale fixture.
- Native build succeeds with existing XML-doc/build warnings (3964 warnings in the
  full local build), not a warning-free build. No release/push/deployment performed.

Evidence is under `art-source/urban-warfare/generated/native/` and `runtime-matrix/`.
Earlier detail JSON/screenshots can describe earlier passes; use the explicitly
named final runs above for the current emergency-campus layout.

## Installed locally / safety

Initially built and ran in `.tmp/urban-neighborhood-engine`. Subsequently built
`Game/engine/bin` only after confirming no OpenRA process was running. No user game
was stopped and no locked binaries were overwritten. Native tests use fresh support
profiles and terminate only their own process. `mods/ca/bits/nod/buildings/conyard.png`
remains byte-identical to its pre-pull local version and is excluded from this work.

Generate a NEW Urban map to see the new runtime plan. An existing saved game or
historical map deliberately retains its original layout.

## Remaining work — do not call Urban finished

- The thick landscape plinth around the supplied winter cottage and other source
  cutouts is NOT fixed by this layout change. Preserve genuine wall foundations,
  stairs, fences and source pixels; review each landscape-slab edge separately.
- Fire/police vehicle artwork is not bound. Do not pass off civilian vans/cars as
  emergency vehicles. Dedicated parking bay markings/vehicle placement and richer
  campus-specific furnishing remain follow-up work.
- Whole fenced playground/park motifs still have conservative blocked footprints.
  The public paths reach their declared access cells; walking inside the depicted
  playground itself is NOT implemented. Door/gate calibration still needs review.
- Broader visual work remains: original mixed baked lighting, village dirt-to-snow
  transitions, some conservative building bases, and source scale differences.
- Prior 16-bot performance, complete-match balance, remote network/reconnect and
  multiplayer-save limitations remain. Old performance numbers are not an
  acceptance measurement of this changed layout.
