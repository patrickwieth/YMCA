# Public-space roles and independent picnic furniture

The user likes the current city direction and requested targeted refinement, with
additional clean cuts from supplied images where useful. Important correction:
the isolated fenced structure at the bottom right of the user's previous screenshot
was an AI player's construction yard, NOT misplaced city scenery. Leave player
building areas and player-owned structures alone.

## Implemented in this pass

- Stable `publicSpaceRole` distinguishes garden, play area and public square.
  The role controls destination count, equipment family, seating and planting,
  rather than merely labeling the same decoration scheme.
- Small spaces become quiet gardens. Gardens can receive an independent picnic
  group, reduced additional seating and a corner-biased grove. Longer gardens
  may have two destinations; ordinary play areas/squares have one main destination.
- Play areas use the existing independent swing/rider/sandbox/beam kit, with
  supervising seating rather than the same seating density as every other park.
- Public squares use a fountain or monument and a small paved pocket around the
  actual installed focal object. Paving is clipped to the selected parcel, not
  extended over the entire park. Both exporters apply these explicit pockets after
  the general garden snow layer. Seating ranks near the installed focal object.
- Native review found trees growing through the newly paved pockets. Both independent
  source-tree placement and native winter-tree placement now avoid civic aprons;
  regression coverage checks both kinds. Canopies may overhang, trunks need ground.
- Exterior industrial paving no longer feathers out from a working parcel into
  unassigned snow cells. Interior snow compositing, paths, roads and residential
  edge blending retain their existing rules. TS/C# changes are matched.

Building placement/house-group grammar was deliberately not redesigned in this
pass. Further residential courtyard composition remains open. Map-size scaling,
bridge policy, required services, economy rates and protected starts are unchanged.

## New artwork: one independent group, not invented content

`source-cuts-batch34.json` defines `urban-court-picnic-table`: one original table and
two complete benches from `Single_tile_environm...-1414374522-0.png`.
Three previously reviewed bounded source masks are applied at their ORIGINAL
coordinates. No parts are repositioned, painted, scaled, or reconstructed. No old
terrain diamond or clipped surrounding flowerbed is copied. The older ground-backed
`urban-court-small-picnic` remains excluded from runtime generation.

`prepare_urban_space_details.py` updates only this new entry/output and its audit
inventory record, with hash-named archival copies on repeat runs. Light/dark review:
`art-source/urban-warfare/space-details/urban-court-picnic-table.png`.
The alpha surface bound follows the feet, not the tabletop. Python tests check
binary alpha, pixel-for-pixel original RGB at identical source coordinates, absence
of magenta backdrop, meaningful retained coverage, output reproducibility and the
continued exclusion of the old slab scene.

The new actor is selected in actual generated gardens (maximum four groups/map),
included in the embedded runtime kit and reviewed in-engine. It is not merely an
unused file added to the catalog. No supplied originals or unrelated cutouts were
rebuilt by the targeted preparer.

## Evidence and installation

- 85 TS tests/type-check pass; 23 Python Urban tests pass; 1,920-layout sweep passes.
- Native 2–16 planner and small-map income regressions pass within unchanged
  256 MiB budget. 3P/16P TS/native exports identical; 8P/12P all 112/158 ground
  sprites pixel-identical between exporters.
- Final native views reviewed: 4P seed1 `biNqre`, 4P seed42 `MuQfyQ`, 8P seed1
  `652zAc`, 12P seed42 `E8Goop`; prefix `ymca-urban-acceptance-`.
  Bridge, emergency-lane and declared entrance-route probes passed.
- Dedicated actual picnic actor focus reviewed: `FMC20E`,
  `generated/native/focus-urban-court-picnic-table-urban-generated-8-00000001-lab-city.png`.
- Intermediate failures were stale prototype/8P–12P exports and the old hardcoded
  landscape count (18, now 19). Regenerated packages and updated count; all original
  surface-edge and retained-pixel checks remain active. First visual pass's tree/
  paving conflict was corrected before the final native runs.
- Prototype, runtime kit and current 2/4/8/12/16P review packages regenerated;
  displaced packages archived. Existing embedded historical layouts unchanged.
- Isolated/regular builds: zero errors, 3964 existing warnings. Regular installation
  only after a fresh no-OpenRA-process check. Installed 4P menu -> Generate -> lobby
  -> Start passed `urban-OdKbd6`. No user's game terminated.
- Protected Nod Conyard hash unchanged. No commit/push/release/deployment.

Logs: workspace `.tmp/urban-spaces/`. Generate a new map for these changes. These
checks and native inspections are not universal artistic acceptance or certification
of long-match balance. User's positive direction is to be preserved, not replaced
with a wholesale redesign.
