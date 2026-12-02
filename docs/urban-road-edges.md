# Rough roads to the map edge and farms on the opposite side

User likes the rural compounds and rough roads, but pointed out that farms only
appeared along one outer side, the road texture repeated monotonously, and main
rough approaches stopped before the map boundary. Approved implementation keeps
the city edge and distinguishes main approaches from fading farm tracks.

## Changes

- Main `approach` streets extend beyond the logical planning diamond. Exporters
  clip them at the actual rectangular playable map edge; extending only to logical
  0/size would still leave snow gaps at some native edges. City streets, bridge
  approaches inside town and river crossings retain their previous geometry.
- Rough-road donor sections can rotate 180 degrees over coarse seeded stretches,
  retaining rut direction and native pixel density. No resampling or source rewrite.
  World-space snow remnants vary between the wheel lanes and along the shoulders;
  the wheel lanes remain predominantly exposed. Only rural main roads receive this
  treatment, not city paving, industrial yards or the accepted fading farm tracks.
- Farm trials now fall back to left/top road entrances, using `left-1`/`top-1`
  (the true street cells), rather than only right/bottom. Successful original-side
  candidates are attempted first. Opposite-side farms use side courts and supplied
  +u/+v facades, not invented rear doors or rotated building sprites.
- Five-cell-deep plots can hold a compact paired farm. This was needed for the
  opposite side of small 2P cities, not just larger maps. Each group records its
  actual road approach; protected starts/resources remain excluded. Not every
  outer edge must have farms where there is no suitable free land.
- Fading tracks on the new opposite side point outward rather than back into town.

## Validation and review

- 92 TS tests/type-check pass, including actual native rectangular-edge coordinates
  on reflected/unreflected maps, paired farms on opposite sides at 2/4/8/12/16P,
  road-end connectivity, non-repeating road snow variation and clear wheel lanes.
- 27 Python Urban tests; 1,920 layout cases pass. Native 2–16 planner and narrow-map
  income regressions pass under unchanged 256 MiB budget. 3P/16P native/TS exports
  identical; 8P/12P all 127/176 ground sprites match pixel-for-pixel.
- Actual native views inspected (prefix `ymca-urban-acceptance-`):
  - Opposite farms: 4P42 `(52,18)` `nu0Pxn`, 16P1 `(100,27)` `CjgYzx`.
  - Small-map opposite farm: 2P7 `(47,42)` `WxZtF5`.
  - Rough-road context: 8P1 `(12,6)` `BHqTML`.
  - Both physical road ends: 8P1 `(0,6)` `c0T0Kj`, `(79,6)` `faLzFz`;
    roads visibly continue into the map-boundary mask, without rounded snowfield ends.
  - The earlier 2P `(47,16)` view `hEcc3D` showed an unoccupied opposite plot,
    not the new farm; actual plan inspection located it at `(47,42)` and it was
    rendered/reviewed there. Protected land was not filled just to populate that view.
- Six before/after plans preserve ALL non-village building records, starts,
  resources, crossings, sub-block assignments and non-approach city streets.
  Rural layouts/decorations and approach lengths intentionally change.
  Logs and comparison: workspace `.tmp/urban-road-edges/`.
- Prototype/runtime kit, standard examples and the extra supplied-art review seeds
  refreshed; old packages archived. Supplied originals and protected Nod Conyard
  remain unchanged. No engine-source modifications, commit, push or release.
- Guarded regular build: zero errors, 3964 existing warnings. No game stopped.
  Installed menu -> Generate -> lobby -> Start: `urban-lE1Hmq`.
  Direct starter 4P42 `-CheckOnly` passes against the installed runtime, retaining
  debug menu/full-map visibility defaults. Generate a fresh map to see changes;
  existing matches, saves and replay-embedded maps remain unchanged.
