# Rural outskirts: compounds instead of sparse town frontage

User request: the outskirts must become rural, not just a thinner grid; urban
buildings were still visible there. Implemented in `CityGenerator.ts`, without
changing the accepted city/industry planner or supplied artwork.

## Selection and composition

- Reviewed the actual source images, not their names. The old `village` pool
  included brick apartment rows, a courtyard block, tall mixed houses, barracks,
  a city shop and large community buildings. `RETIRED_RURAL_FRONTAGES` explicitly
  excludes ten such frontage families from new generation; catalog/source art and
  historical packages remain intact. Coverage tests now distinguish intentionally
  retired frontage from accidentally lost active source families.
- `RURAL_HOMES` admits six low rural sources: snow log house, porch cottage,
  winter timber cottage, log house/shed, straw cottage and the new winter farmhouse.
  Barn and livestock stable are outbuildings. Required roadside service stations
  are retained, not misidentified as scenery or silently removed.
- Rural placement runs after urban/campus building packing. One or sometimes two
  bounded homestead candidates per suitable rural block, irregular court positions
  and depth, with separation between groups. This replaces both old frontage-fill
  loops and the later block-wide straight connecting lane.
- Each successful homestead has a house AND a barn/stable; if the companion cannot
  fit, the speculative house, counters and added access cells roll back. No isolated
  row-house fallback. `plan.ruralCompounds` records block, court and actual members.
- Offset parallel and orthogonal arrangements, different house/outbuilding sides,
  source-aware mirroring, compact shared courts and one connected approach per
  group. Doors face their own court. Narrow paths and their gameplay accessibility
  remain; routes use the existing city street network, not newly invented roads.
- At most one deliberate greenhouse/shelter/well per group where a safe site fits.
  Large details avoid stacking directly in front of the buildings in projected
  isometric view. These assets no longer enter the generic random city-edge pool.
- Seeded irregular shelter groves replace three identical tree offsets per house.
  Empty land between groups and outside their groves stays empty; player construction
  reservations, resources, roads and shoreline clearance remain protected.

## Visual iteration

The first native pass exposed repeated T-shaped branches and large greenhouses
covering barns. A second pass varied the branch layouts and moved details aside,
then a further pass shortened internal building-to-court gaps. Final native views
were inspected at 2/4/8/12/16 players, including reflected layouts. No supplied
sprite was rescaled/repainted in this change. Grid-based city streets are deliberately
unchanged; this is rural compound placement, not a new city road generator.

Final native runs (prefix `ymca-urban-acceptance-`):

- 2P seed7, view 10,23: `xF4wD9`.
- 4P seed42, view 10,18: `xw9U1F`.
- 8P seed1, view 10,25: `023yN3`.
- 12P seed42, view 10,65: `DMJ1oQ`.
- 16P seed1, view 10,50: `RDUwn9`.

Images are under `art-source/urban-warfare/generated/native/view-...-city.png`.
Intermediate render logs and separate native support folders preserve the earlier
iterations. Logs and before/after comparison: workspace `.tmp/urban-rural/`.

## Validation and installation

- 87 TS tests and type-check pass; rural tests verify explicit allowed families,
  actual two-building compounds, multiple branch layouts/setbacks, connected doors,
  genuine use of supplied farm art, bounds and player-space protection.
- 1,920 layout cases pass. Native 2–16 planner and narrow-map income cases pass
  within the unchanged 256 MiB budget. Native/TS 3P and 16P exports identical;
  all 113/158 ground sprites match in 8P/12P comparisons. 26 Python Urban tests pass.
- Six standard examples compared against the pre-change plans: ALL non-village
  building records, starts, resources, streets, crossings and sub-block assignments
  identical (`preservation.json`). This is not a claim that every decorative prop or
  tree is unchanged, nor full-match balance certification.
- Prototype/runtime kit, standard examples and the extra supplied-art review seeds
  refreshed; old packages archived. Original artwork and protected Nod Conyard
  remain unchanged.
- Guarded regular build: zero errors, 3964 existing warnings. No game stopped.
  Installed 4P menu -> Generate -> lobby -> Start: `urban-Wzp6YL`.
  `tools/test-urban.ps1 -Players 8 -Seed 42 -CheckOnly` also passed against the
  installed runtime; `tools/test-urban.cmd` now generates these outskirts directly.
- No commit, push, release or deployment. Existing saved maps/matches do not
  retroactively change; generate a new Urban map to see this pass.
