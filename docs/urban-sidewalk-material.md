# Sidewalk material: stop repeating the damaged source lip

Follow-up to 5083cb62. The user correctly identified that the dark marks in the
sidewalk MATERIAL still repeated after the contour correction. Moving a small
sampling window was not enough; this is a separate fix, not another snow-mask edit.

## Source treatment

The supplied `__Isometric_pixel_ar...-896650355-0.png` contains a walking plane above
a damaged lip/drain and vertical wall. The old 64x32 parallelogram still sampled
that conspicuous damaged band and repeated it at cell-sized intervals.

`sidewalkSample` / `SidewalkSample` now use:
- contiguous 128x16 native source-space panels, with their long axis ALONG the road;
- only donor-plane coordinates u=8..152, v=2..22: walking surface, excluding the
  damaged lip/drain, wall face and background;
- deterministic panel offsets and 180-degree reversal, not per-pixel randomness;
- horizontal reflection for the other road direction, without interpolation,
  stretching, tinting or scaling source art.

There are finite source variants; ordinary construction joints remain. The goal
is to remove the conspicuous cell-period damage stamp, not to make every pixel
unique. Original images, geometry, snow contours, streets and gameplay are intact.

Shared rendering changes are confined to the paving sampler in
`UrbanGroundGeometry.ts`, `GeneratedCityMap.ts` and `UrbanCityExporter.cs`.
The runtime kit and all 14 current map fixtures have been rebuilt.

## Validation

- 108 TS tests and 33 Python Urban tests pass.
- Added source-bound tests in both road directions, native contiguous-cut checks,
  and actual RGBA strip-signature checks (not merely varying source coordinates).
- Native 2–16 planner checks and export parity/reproducibility pass. All 130/176
  ground images in the 8P/12P comparisons match native and TS pixels exactly.
- Complete plans and `map.bin` are byte-identical across all 14 fixtures. All
  **1,864 placed floor-sprite alpha masks** also match the previous commit exactly:
  the earlier snow/road geometry has not been adjusted to hide the texture issue.
- Native visual review: 4P42 `MQo3Kn`, 8P1 `1jyYop`, covering both reflections and
  both street directions. Enlarged native before/after street crop reviewed:
  `art-source/urban-warfare/sidewalk-material/native-comparison.png`.
  The source-plane grid is retained alongside it in `source-grid.png`.
- Guarded regular installation; actual menu/generation/lobby/start `urban-55ifug`
  passes. No running user game stopped. Fresh maps required.

Evidence: workspace `.tmp/urban-sidewalk-material/`. Protected Nod Conyard and
supplied originals unchanged. No release/tag/deployment.
