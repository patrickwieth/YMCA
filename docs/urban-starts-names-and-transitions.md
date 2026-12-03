# Urban starts, civilian names, road ends and zoomed river edges

Follow-up to 01fd933e, implementing the four requested fixes. No release/deployment.

## Changes

- **City -> Tiberium -> player:** starting positions move outward from logical
  rows 6 / size-7 to 3 / size-4. Each player keeps 25 resource cells at the same
  density, now on the city side of the approach road. Fields avoid roads, existing
  structures and their access, and stay inside their own player sector. Farm
  compounds, paths, trees and small peripheral decorations may adapt to the new
  reserved land. Deployment space remains clear.
- Town anchors are placed using the established approach clearance before final
  player fields are assigned around their actual footprints. This prevents a
  resource field from displacing a service station and consequently rerolling
  unrelated residential frontages (caught on 8P seeds 18/35). Golden town-building
  signatures protect these two regressions.
- **English civilian names:** reviewed `building-names.json` covers every building
  variant. Both exporters use it for the actual Tooltip Name and building Kind;
  the native runtime kit embeds the same table. Examples: Bank, Fire Station,
  Town Hall, Courtyard Apartments, Oil Refinery. Internal actor/asset IDs and
  gameplay are not renamed or changed. Existing evacuation labels are retained.
- **Asphalt -> dirt:** continuous city extents along streets now produce a short
  rounded asphalt end into the existing dirt route. Sidewalks taper out sooner,
  rather than forming a broad square slab or a curb across the driving lane.
  The initial longer extension was shortened after native review. City widths,
  logical roads, foundations, water and bridge landings are preserved.
- **River threads at low zoom:** reproduced at 0.25x. The blue logical-water tile
  outlines leaked through independently sampled terrain/actor layers. The
  Urban-only logical-water base now uses native snow backing; the existing ground
  raster still supplies all visible river water. No shoreline reshaping, global
  shader change, shared-marker edit or navigation change. This supersedes the
  earlier tight blue-diamond mask in `PrepareCityAssets.ts`.

## Validation and visual review

- 111 TS tests, 33 Python Urban tests and 382 Modular.Tests pass.
- Native planners 2–16, narrow-work regressions, deterministic exports and native /
  TypeScript layout parity pass. All 130 / 175 ground sprites in the 8P / 12P
  pixel comparisons agree. Native exported building names are checked too.
- All 14 current packages regenerated. Against 01fd933e, all city buildings,
  street networks, blocks, parcels, sub-blocks, civic aprons and service layouts
  are identical. Binary terrain/navigation layers are byte-identical; only the
  intended resource layer changes. Complete plans are intentionally NOT identical.
- Native road-end and start-area close views inspected. River reviewed at 0.15,
  0.25, 0.55 and 0.8 zoom, including reflected and non-reflected maps. Native tool
  now accepts `--zoom` and records the camera zoom in evidence metadata.
- Native before/after crops: `art-source/urban-warfare/finish-four/`.
  Full views/reports remain under `generated/native/`; logs and preservation
  comparisons are in workspace `.tmp/urban-finish-four/`.
- Final guarded installation and actual menu -> Urban -> Generate -> lobby ->
  Start game pass: `urban-O6nly5`. No running user game stopped.

Freshly generated maps required. Supplied originals and protected Nod Conyard
unchanged. No income-rate/capacity/combat rule changes; full-match and multiplayer soak
validation remain separate outstanding work.
