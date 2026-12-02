# Supplied pedestrian paths / alleys — 2026-11-30

User supplied new artwork under
`E:/SharedShitzens/src/openRA/retrodiffusion/city und village` and explicitly requested
cut-and-paste preparation: mirror the straight, then assemble corners, T junctions
and full crossings. No image generation, interpolation, repainting or source replacement.

## Source preservation and selection

Nine new PNGs were copied byte-identically into
`art-source/urban-warfare/sources/streets-20261130/`, with SHA256/dimensions in
`inventory.json`. The originals are all opaque: their snowy/industrial backgrounds
are NOT transparency. The batch includes five path images, a fire engine, police
sedan, police van and an industrial building. Copying them is not vehicle integration.

Selected paving donors:

- Pedestrian: `__Isometric_pixel_ar...-1634014485-0.png`, small grey paving.
- Alley: `__Isometric_pixel_ar...-1042883937-0.png`, broader rectangular paving.

Only interior paving is retained. Whole snowy margins and parallel source kerbs
would make stripes across junctions, so they are excluded rather than projected
through intersections. Original supplied pixels/colors and density are unchanged.
The other source alternatives remain archived, not silently substituted.

## Prepared kit

`tools/prepare_urban_path_kit.py` builds `art-source/urban-warfare/path-kit/`:

- Native 128x64 ground-cell canvas, center anchor 64,32; binary transparency.
- Two styles, each with 16 adjacency masks: isolated pad, four ends, two straights,
  four corners, four T junctions, one full crossing.
- Directions/bits: `(-u)=1`, `(+v)=2`, `(+u)=4`, `(-v)=8`.
- Widths: 0.3125 cell for footpaths; 0.4375 for alleys. Existing roads are unchanged.
- Every opaque output pixel is copied directly from the bounded original donor.
  Straight 0a is an exact horizontal reflection of 05, including the center.
- Junction centers use a binary splice of original/reflected paving. No curb,
  fence, snow band or fictitious corner masonry is drawn across the walking area.
- `provenance.json` records donor hashes, coordinate rules, cut bounds and output
  hashes. Contact sheets and assembled networks are internal Pillow reviews,
  explicitly not native-game evidence.

The first attempt used an unreflected center even in the mirrored straight. Review
showed repeated directional changes; corrected to exact whole-straight reflection
before integration and locked down with pixel-equality tests.

Rebuild (archived sources are already present):

```sh
python tools/prepare_urban_path_kit.py
python tools/test_urban_path_kit.py
```

## Runtime integration

Both `GeneratedCityMap.ts` and `UrbanCityExporter.cs` select the same tile from
actual connected walkway neighbors. Horizontal world reflection also reflects the
selected tile pixel coordinates. Industrial yard paths use alley paving; other
urban pedestrian paths use the narrow style. Civic forecourts and sidewalks keep
their broad paving; roads, water, resources and rural dirt routes retain priority.

Transparent tile pixels expose the existing ground instead of painting a square
snow/earth backdrop. No new blocking actors, gameplay terrain restrictions or
vehicle/infantry balance changes. Open park snow remains traversable.

`PrepareUrbanRuntime.ts` embeds the exact prepared RGBA samples and provenance in
the runtime kit. The regular game does not need Python/Node. Updated 8P seed1 and
12P seed42 packages retain displaced maps/UIDs through the existing archive logic.

## Verification and actual visual review

- 13 Python tests passed (four new path tests plus nine existing source-cut tests).
  They verify original hashes, exact source-pixel identity, exact straight/end
  reflections, and continuous alpha coverage across adjacent isometric tiles,
  corners/Ts/crossings without overlap or cracks.
- TypeScript type-check passed. Complete TS suite remains 63/64: the same unrelated
  stale static-prototype catalog hash already documented in
  `urban-neighborhood-blocks.md`; not a new path failure.
- Native runtime matrix passed for 2–16 players; deterministic 3P/16P repeat exports.
  Native ground matches the TS output pixel-for-pixel: 88 chunks at 8P / 125 at 12P.
- Native 8P playground view inspected: `ymca-urban-acceptance-NWt6TG`.
- Native 12P industrial loading-bay view inspected: `ymca-urban-acceptance-qTerpE`.
  These include real out-and-back house/park, bridge and emergency-driveway movement
  probes. The game captures show the narrow connected paving in both orientations;
  they are not the standalone Pillow network preview.
- The two generated walkway graphs contain all 16 adjacency masks. This is coverage
  evidence, not a claim that every possible junction placement is artistically final.
- Installed-build menu generation/start passed in a fresh profile:
  `ymca-ui-probes/urban-e0iKC1` (Tactical -> Urban -> 8 players -> Generate -> Start).
- Isolated build first, then local `Game/engine/bin` build only after confirming no
  OpenRA process was active. Existing full-build warnings remain. No game stop,
  release, push or server deployment.

## Still separate

- Follow-up completed separately: the smaller supplied fire engine, police car
  and police van now have exact cutouts, anchors and station parking bindings.
  See [urban-service-vehicles.md](urban-service-vehicles.md). Do not request the same sources again.
- The newly supplied industrial building is also archived, not yet bound.
- Original building/landscape plinth corrections remain open.
- The paths connect the currently declared access points. Fenced park motifs still
  have conservative whole-site blocking; this does not implement walkable interiors.
