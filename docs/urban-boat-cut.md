# Cargo boat: hull and waterline cut repair

The reported boat used `urban-river-cargo-boat`. Its coarse polygon cut off part
of the lower hull/waterline while retaining quay foam and masonry fragments.
A global transparent-color entry also removed a legitimate waterline shade.

`source-cuts-batch26.json` now traces the original pixel contour, restores the
complete lower waterline, and removes scenery seen through the open cabin.
The quay/water fragments above the roof and beside the bow are excluded. No new
hull or wake pixels were painted, tinted, stretched or scaled. Ground anchor
(132,197) and visible original RGB are preserved. Bounds change from 50x31 to
47x33 solely because foreign right-edge pixels are removed and the clipped lower
waterline is recovered. The small rowboat is unchanged.

Only this cut/catalog entry and its review page were regenerated; unrelated alpha
reviews and supplied originals are preserved. Both orientations are embedded in
the refreshed runtime kit and all 14 current generated map packages.

## Checks

- 111 TS tests, 34 Python Urban tests and native planner/export/parity checks pass.
- Added source-point regressions for roof, cabin post, bow, recovered waterline,
  discarded quay fragments and transparent cabin opening. Source-pixel integrity
  and reproducible extraction checks still cover all cuts.
- All 14 complete plans, binary maps and ground PNGs are byte-identical to
  34a18e28. This is a decorative sprite correction, not a gameplay/layout change.
- Native views inspected: reflected 8P1 at 1.5x (`AtIPwi`), unreflected 4P42 at 2x
  (`GPJWWU`). Source comparison and native close crops are retained under
  `art-source/urban-warfare/boat-cut-repair/`.
- Final guarded installation; actual menu/generation/lobby/start `urban-Cf3LFw`
  passes. No running user game stopped. Fresh maps required.

Logs: workspace `.tmp/urban-boat-cut/`. Protected Nod Conyard unchanged.
No tag/release/deployment.

## Separate pending university scale report

The university/bank size relationship is NOT changed by this correction.
Both university variants currently use Scale 1 and unchanged visible source RGB:
A 185x215, B 221x243 (cropped from original 256x256 canvases), bank 207x188.
There is no downsampling in their current extraction/render path. The user's
architectural-scale concern remains open: native pixels alone do not guarantee
consistent window/storey scale between separately supplied building images.
