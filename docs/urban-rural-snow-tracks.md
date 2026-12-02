# Rural dirt and tracks fading into snow

User clarified that the abrupt rectangular city edge is acceptable. Keep it; add
worn earth around the scattered small farms and paths that peter out in the snow.
This pass changes rural ground rendering, not the accepted buildings or city grid.

## Implementation

- `CityGenerator.ts` appends render-only `ruralDirtPatches` and `ruralTracks` after
  final access planning. Two offset dirt lobes per eligible court, varied dimensions
  and bounded two-segment outgoing tracks. Do not cross protected player land,
  resources, urban terrain, water or building footprints. Rejected continuation
  segments make the previous segment fade to zero instead of leaving a cut-off tip.
- `UrbanGroundGeometry.ts` and matching `UrbanCityExporter.cs` combine irregular
  world-space earth contours with the existing dirt/snow donors. No original sprites
  are edited/rescaled; no new rectangular terrain slabs. Existing rural footpaths
  have feathered snowy margins and intermittent snow cover; urban alleys, main
  roads and industrial paving retain their existing treatment.
- Ground candidates are culled per cell. Native DTO accepts the optional arrays,
  defaulting to empty for older plans. Same source coordinate sampling in both
  exporters; no change to terrain passability or logical access routes.
- The first native view exposed overly round, blurry-looking dirt spots. Revised
  to smaller overlapping irregular contours, narrower edge transitions and varied
  exposed-earth/snow areas; varied track bearings avoid identical trailing lines.

## Evidence / local installation

- 89 TS tests/type-check; 27 Python Urban tests; 1,920 layout cases pass.
- Native 2–16 planner and small-map income regressions pass under unchanged 256 MiB.
  3P/16P TS/native exports identical; 8P/12P all 114/160 ground sprites pixel-identical.
- Native final views inspected: 4P seed42 `(10,18)` `mewRya`, 8P seed1 `(10,25)`
  `7Tylhe`, 12P seed42 `(10,65)` `UTUlk4`, 16P seed1 `(10,50)` `r0I1n3`.
  Prefix `ymca-urban-acceptance-`; images under generated/native/view-...-city.png.
- Six standard plans compared with the pre-pass snapshots: EVERY pre-existing
  plan field identical, including all actors, trees, roads, starts/resources and
  walkways. Only the two ground metadata arrays are added. No additional farms
  were inserted in this ground pass: it dresses the preceding rural compounds.
- Prototype/runtime kit, standard examples and extra art-review seeds refreshed;
  historical packages retained. Protected Nod Conyard unchanged.
- Fresh no-game guard before regular install; zero build errors, 3964 existing
  warnings. Installed 4P menu -> Generate -> lobby -> Start: `urban-I70U0d`.
  Direct starter 4P seed42 `-CheckOnly` also passes, retaining the local debug-map
  defaults. No user's game stopped, no commit/push/release/deployment.

Logs / preservation snapshots: workspace `.tmp/urban-snow-fringe/`.
To see the change, generate a fresh map via `tools/test-urban.cmd`; existing matches,
map packages embedded in replays, and saved games do not retroactively change.
