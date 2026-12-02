# Supplied winter farm art — approved nearest-neighbour derivatives

The user supplied five 256x256 images in the external `city und village` directory
and explicitly approved nearest-neighbour reduction with cleanup, while warning
against blurry scaling. Originals remain intact, both externally and in the pinned
repository source copies under `mods/ca/bits/misc/buildings/`.

## Active bindings

| Actor asset | Original | Reduction | Final PNG | Ground in cutout |
|---|---|---|---|---|
| village-farmhouse-winter | One_modest_single_st...-1130445587-0.png | 1/2 | 112x108 | 56,96 |
| village-livestock-stable | One_small_late_Sovie...-852095723-0.png | 1/2 | 112x100 | 56,88 |
| village-reclaimed-greenhouse | One_modest_homemade_...-65545586-0.png | 1/2 | 120x120 | 60,108 |
| wooden-firewood-shelter | One_small_open_sided...-343213488-0.png | 1/2 | 96x92 | 48,76 |
| wooden-roofed-well | One_small_rural_wood...-606494216-0.png | 1/4 | 42x58 | 20,54 |

Runtime PNGs are `art-source/urban-warfare/cutouts/<asset>.png`, embedded into generated
maps and the runtime kit. These are pre-reduced pixels, not another runtime scale
multiplier. House/stable use explicit one-cell footprints and source frontage `u`.
Village placement now accounts for this source frontage when mirroring toward the
actual lane; existing assets without that field keep their previous behavior.

House/stable are ordinary village buildings. Greenhouse, shelter and well are yard
scenery, NOT new garrisons. Their `ruralOnly` constraint requires an actual village
host building next to connected circulation. Native review exposed the older broad
edge-coordinate heuristic placing a greenhouse beside city apartments and a well
beside a factory; that was corrected, not accepted as final integration.

## Reproduction and cleanup

- `source-cuts-batch35.json`: pinned original hashes, exact masks/matte colors,
  explicit scale approval, scales, anchors and roles.
- `prepare_urban_farm_art.py`: verifies imports before writing, refuses replacement
  of an existing different original, updates only these five catalog entries,
  archives prior derivatives by hash, retains clean full-resolution masks under
  `outskirts-art/native-cuts/`. After initial import, repository sources suffice;
  the external user directory is not needed to reproduce derivatives.
- `prepare_urban_source_cuts.py`: native density remains the default. Only explicitly
  approved half/quarter NN derivatives are supported. Aligned source crops give
  exact integer output dimensions/anchors. No bilinear/bicubic filtering, invented
  colors, hidden-side reconstruction or edits to supplied originals.
- Exact magenta/fringe colors removed from house/well and from greenhouse glazing.
  Original neutral reflections, frosting, frame and foundation retained.
- Stable uses boundary-connected grey-matte removal, not global deletion of grey
  building colors. Detached backdrop speckles are removed.
- Shelter's white matte and baked checkerboard are removed. Six reviewed interior
  matte seeds clear frame openings without globally deleting neutral roof details.
  Posts, diagonal braces, wood stacks and support blocks remain.
- Largest-component cleanup is explicitly limited to these coherent source objects.
  Initial light/dark review caught detached matte speckles and remaining white
  openings; masks were tightened and inspected again before native acceptance.

Review files: `outskirts-art/light-review.png`, `dark-review.png`, and
`native-targets.png` (unaltered crops from actual final game screenshots).

## Validation and local installation

- 26 Python Urban tests pass, including all original source-integrity checks.
  NN-aware comparison applies only to explicit approved derivatives; a dedicated
  test ensures only these five IDs are downsampled. RGB remains sampled original
  RGB, alpha binary, masks/derivatives reproducible. Shelter openings/supports tested.
- 87 TS tests/type-check pass; 1,920 layout cases pass. New integration regression
  finds all five in real plans and checks rural hosting/non-garrison scenery.
- Native 2–16 planner and small-map income regressions pass within unchanged
  256 MiB budget. 3P/16P TS/native exports identical; 8P/12P all 112/158 ground
  sprites pixel-identical.
- Each final asset actually rendered in an independent native focus run:
  farmhouse 8P seed0 `NSTXU2`; stable 8P seed1 `gfqVcv`;
  greenhouse 8P seed35 `taNQEp`; well 8P seed32 `hNsipi`;
  shelter 8P seed6 `HFDprN` (prefix `ymca-urban-acceptance-`).
  All final images inspected. Shell batch deadlines occurred after runs had finished;
  final per-run logs show PASS and no OpenRA processes remained. No user's game killed.
- Prototype, runtime kit, standard examples and the extra art-review seeds refreshed;
  displaced packages archived. Test failures from stale prototype catalog provenance
  and outdated sample-seed coverage were corrected, assertions retained.
- Guarded regular build: zero errors, 3964 existing warnings. Installed 4P menu ->
  Generate -> lobby -> Start passed `urban-Bn2Rr9`.
- All five external/repository original hashes and protected Nod Conyard unchanged.
  No commit, push, release or deployment. Logs: workspace `.tmp/urban-farm-art/`.

## Scope / next step

This completes preparation, scale checking and actual generator binding of the five
supplied assets. It does NOT implement a new farm-compound grammar or finish the
outskirts redesign. Existing rural placement still has long aligned lanes; dedicated
shared-yard groups and a gradual density transition remain next. The liked industrial
layout/perimeter correction, bridge scaling and player build-area protections remain.
Do not confuse an AI player's construction yard with misplaced city scenery.
