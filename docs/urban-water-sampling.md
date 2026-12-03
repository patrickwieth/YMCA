# Urban water: full native donor sampling

The visible Urban river repeated a 128x64 rectangular crop from (320,160) of
`water_v01.png`. Its cut waves and unmatched edges created the reported grid.

Both exporters now sample the complete original 768x384 isometric water rhombus
(36 logical diamonds), using world-continuous integer translations. This follows
the regular Rubberduck renderer's full-patch principle, rather than resetting a
small crop per tile/chunk. Pixel-center coordinates select the geometric interior;
the source's partial-alpha inner rim is made opaque in the output, preserving its
RGB and preventing the snow-backed logical terrain from leaking through. Source
PNGs are untouched. No stretching, rotation, random tiny patches or recoloring.
The large authored patch still repeats; this is not an infinitely unique texture.
Only v01 is used, consistently throughout this water body.

## Validation and installation

- 113 TypeScript and 34 Python Urban tests pass; type-check and isolated build pass.
- New tests cover the entire geometric donor, negative coordinates, native-pixel
  continuity, full-patch periods, absence of the old 128px repetition, and the exact
  full donor embedded in the native kit. The former small-crop expectation in the
  logical-water regression now expects the full original image; snow backing and
  shared-marker checks remain intact.
- Native planners and 3P/16P layout/export parity pass. All 130/175 ground sprites
  in the 8P/12P comparisons match TypeScript output exactly.
- All 14 complete plans, map binaries and ground alpha masks match 24e70a07.
  Navigation, shoreline shape, bridges, banks, buildings and boats are unchanged.
- Actual native views inspected: 4P42 at 2x (`fcPMXD`), reflected 8P1 at 1.5x
  (`WCZPyH`), natural river and town at .25x (`hAhZqF`). Comparison:
  `art-source/urban-warfare/water-sampling/native-comparison.png`.
- Guarded regular installation and menu/generate/lobby/start `urban-FbZn75` pass.
  Freshly generated maps required. No running user game stopped.

Logs: workspace `.tmp/urban-water/`. Conyard and supplied originals preserved.
No shared Rubberduck renderer changes, release or deployment. University/bank
architectural scale remains a separate unresolved report.
