# Urban source-alpha audit — buildings, vehicles and public objects

The user's successive closeups exposed a systematic gap in the earlier review:
raised building terrain plates, vehicle backdrop fragments, the keeper-house bridge
fragment, and remaining square playground/fountain ground tiles. This pass audits
the actor-art inventory rather than repairing only the first reported example.

## Scope and retained originals

Reviewed the active actor-cut inventory in native-pixel atlases, then compared the
identified problems with magnified source-coordinate grids. The durable per-asset
record is `art-source/urban-warfare/alpha-audit/inventory.json`. The explicitly
excluded service-yard wall is not treated as a required runtime actor. Previously
retired scenes remain preserved, not silently deleted.

`source-alpha-masks.json` contains 39 targeted entries, including two newly separated
playground objects. Its coordinates reference pinned original cut rectangles and
are converted back to source space. `prepare_urban_source_cuts.py` INTERSECTS these
masks with the original masks: it must never restore neighbouring sheet artwork
or background when tightening a lower edge. `prepare_urban_alpha_audit.py` updates
only selected catalog entries and preserves earlier PNG versions by content hash.

Original supplied PNGs are untouched. Retained pixels have their exact original
RGB and binary alpha. No resizing, repainting, invented hidden walls or whole-catalog
rebuild that discards unrelated reviewed metadata. Existing bounded source-copy
recipes remain reproducible. Images/anchors are actually packed into the runtime
kit and generated map packages, not merely saved as unused candidate cutouts.

## Corrections

- Remove external ground/apron slabs around the courtyard apartment families,
  winter courtyard houses, civic buildings, warehouses and workshops. Keep actual
  masonry, steps, pillars, equipment, covered work floors and structural supports.
- Retain genuinely structural features deliberately: the pumpjack mounting bed,
  masonry enclosure walls, actual foundation courses and the previously accepted
  irregular cottage contact snow are not unrelated terrain islands.
- The winter apartment's vegetation that overlaps its walls is retained coherently
  rather than cutting branches in half or fabricating the concealed wall pixels.
- Police minibus: trace the actual silhouette, remove disconnected backdrop flecks,
  then remove the additional near-white exterior variants found in native closeups.
  The last three connected edge pixels were at reference-cut `(80,71)`, `(62,80)`,
  `(61,84)`. Regression checks explicitly cover them. Headlights, beacon, wheels,
  vehicle colours and runtime scale 0.5 remain intact.
- City minibus: trim road/background fragments around the underside while keeping
  the supplied wheels/bumper. Keeper house: remove the neighbouring bridge-parapet
  fragment, not its legitimate masonry base or timber detailing.
- Fountains: keep the basin, column and real stone rim, not the square gravel/snow
  tile. Magnified native inspection found residual edge gravel; tightened those
  contours again and reviewed the final native result.
- Monument: isolate the monument and actual pedestal. Playground: isolate the
  swing structure, suspension and seats, including transparent interior openings.
  Spring rider: preserve head, tail and spring/base from the existing exact-pixel
  source-copy recipe; remove the square terrain tile.
- Independently extract the balance beam and sandbox from their original sources
  (`source-cuts-batch33.json`). Larger play parcels can group up to three DIFFERENT
  one-cell devices with real connected access, rather than one fenced ground scene.
  Shared snow, paths, benches, bins and trees remain; no pasted scene ground is added.

## Anchors and occupancy

Building source-space anchors are fixed. A smaller alpha rectangle changes the
cutout-local anchor, not the world placement. An anchor can legitimately fall below
the tight image bounds after a forecourt is removed. Foundation corners are
re-expressed relative to the new crop, retaining their original projected bounds.

`footprint_size` pins the previous generic building occupancy; otherwise removing a
wide courtyard would accidentally turn a 2x2 building into a 1x1 building solely
because its PNG became narrower. Explicit reviewed foundation/pumpjack overrides
still take precedence. Building garrison/economic rules are not rebalanced.
Standalone public objects receive appropriate one-cell footprints and ground
anchors; their old whole-scene collision area is deliberately not preserved.

## Visual evidence

Before inventory and coordinate studies: workspace `.tmp/urban-art-audit/`.
Corrected source review on light AND dark backgrounds:
`art-source/urban-warfare/alpha-audit/{light,dark}-*.png`.
Actual magnified native closeups:
`art-source/urban-warfare/alpha-audit/native-closeups.png`.

Native runs under Windows temp (screenshots also copied to generated/native):
- Keeper house `mFaHOZ`; courtyard apartment G `l0UmDE`.
- City minibus `dQZAIc`; standalone play devices `LH2aoH`.
- 4P context `bGyRXU`; opposite-reflection 12P context `5ebJZy`.
- Final police-van edge cleanup `5t3PGt`.
- Final winter apartment/attached vegetation `hC5maR`.
- Final fountain contour `meZrbU`.

Run names have the prefix `ymca-urban-acceptance-`. Earlier context captures precede
only the final tiny vehicle/fountain edge refinements and winter vegetation-mask
refinement, not a subsequent layout redesign. The final closeups use corrected art.
The small source snapshots and passing tests alone are NOT artistic acceptance.

## Regression and installed status

- 21 Python source/mask tests: exact source pixels, alpha-only subset of original
  masks, reproducibility, source hashes, fixed building anchors/occupancy, reported
  removed plate points and the vehicle speck regression.
- 72 TS tests and type-check pass. Replaced obsolete full-ground-tile assertions
  for the rider/fountains with standalone-object checks; retained the original
  source feature samples for rider head/tail/spring and beam ends/supports.
- Original anchor regression now asserts SOURCE coordinates rather than stale
  local crop coordinates, while retaining the same expected collision dimensions.
- Native planner matrix/regressions and 3P/16P TS/native export parity pass; 8P/12P
  ground pixels match (94/134 sprites). A 1,920-layout sweep passed; later work was
  alpha-only refinement, not planner changes.
- Regenerated prototype and 2P/4P/8P/12P example packages with historical packages
  preserved. Existing saves/maps retain their embedded old artwork.
- Final regular build installed only after a fresh no-OpenRA-process check. Actual
  installed 4P menu -> Generate -> lobby -> Start passed (`urban-xy4fve`). No user
  game stopped. Protected Nod Conyard hash unchanged. No commit/push/deployment.

Reproduction: run `python tools/prepare_urban_alpha_audit.py`, then the normal
`native-map`, `prepare-urban-runtime`, `generate-city`, isolated build and native
acceptance workflow. The JSON masks are the durable inputs; the temporary tracing
initializer is not needed. Logs: workspace `.tmp/urban-art-audit/`.
