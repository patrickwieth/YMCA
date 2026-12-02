# Independent park furniture and cottage slab removal

User identified the remaining pasted-on park island and the winter cottage's
raised terrain platform, then requested separate public-space objects.

## Art, provenance and runtime bindings

- `source-cuts-batch32.json` extracts a bench, litter bin and two bare trees from
  `Isometric_pixel_art_...-28296965-0.png`. Each has its own PNG, ground anchor and
  runtime actor. No source ground diamond, retaining wall or fence is attached.
- Iterated the masks against magnified originals: removed near-white backdrop
  flecks, blue ground/snow fringes outside the bench and the rear tree's adjacent
  fence fragments. Exact source RGB pixels remain; no reconstruction/inpainting,
  resizing or replacement artwork. Mirrored runtime sprites are exact reflections.
- `village-winter-timber-cottage` retains its source-pixel roof, walls, masonry
  foundation, stairs, lean-to and yard furniture. Its external terrain slab is
  cut at the upper snow/soil lip, removing the vertical brown side wall. Ground
  anchor `[128,188]` and runtime scale are unchanged. Flat yard/snow pixels remain;
  the actual house foundation has NOT been mistaken for the unwanted terrain slab.
- `prepare_urban_public_space.py` updates only these cuts plus explicit exclusion
  metadata. Original source files are untouched. Prior generated PNGs are archived
  by content hash under `art-source/urban-warfare/public-space-rework/previous/`.
  The rest of the catalog is retained, not blindly regenerated.
- Seven baked garden/seating/picnic/shrub scenes, including the reported green
  strip and pocket park, are explicitly excluded from new layouts. Their original
  source/cut files remain. Playgrounds, fountains and architectural monuments are
  still coherent sites; this pass does not pretend every public-space asset has
  been decomposed or every other building foundation repaired.

## Placement

`park-furniture` is a dedicated category, not random roadside debris. The planner
places benches facing actual connected park paths, bins beside seating, and bare
trees with spacing from the seats. Larger parks can receive two such trees. Native
winter trees and approved narrow paths remain. Selected parks still have playgrounds;
others no longer receive a blocking fenced diorama merely to fill their centre.

The new actors reserve/occupy one cell each, rather than a whole 2x2 terrain scene.
No actor covers a protected path, entrance or driveway. TS and native exporters
resolve the new category's reflection and occupancy consistently. Furniture has no
capture income, weapons or garrison role. Economic/building placement occurs before
this decoration phase and is not replaced with furniture.

## Actual visual review

- Source/cut review: `art-source/urban-warfare/public-space-rework/cutout-review.png`.
- Native 8P seating/park: `ymca-urban-acceptance-dBTCqj`.
- Native 8P cottage: `ymca-urban-acceptance-v2GVp7`.
- Native 12P cottage: `ymca-urban-acceptance-CuwMb1`; magnified native crop in
  workspace `.tmp/urban-unpack/native-house-close.png` shows the removed outer wall
  and retained foundation/steps.
- Native 12P independent furniture: `ymca-urban-acceptance-HC5HM5`.
- Final rear-tree mask review in native 8P: `ymca-urban-acceptance-XkZRr9`.
  Screenshots are under `art-source/urban-warfare/generated/native/focus-*-city.png`.

The new park objects visibly share the map's snow instead of bringing their own
park floor. Both world reflections were inspected (8P seed1 / 12P seed42). Earlier
views precede the last tiny fence-remnant cleanup on tree B; the final tree view
uses the corrected cut. House/bench placement was unchanged by that cleanup.

## Regression checks and installation

70 TS tests, type-check and 17 Python pixel/source tests pass. Added checks for
exact source pixels, unchanged cottage anchor, removed slab/retained stairs,
explicit source preservation and independent path-facing park placement. Updated
the pixel-reflection regression to include the new category, rather than accepting
an incorrect expected orientation. Native matrix/regressions and 3P/16P parity
pass; 8P/12P ground pixels match. A 1,920-case generation sweep passed before the
last tree-only alpha cleanup (no subsequent planner change).

Regenerated prototype and 2P/8P/12P packages with historical-package preservation.
Installed the final regular build only after no OpenRA process was present. Fresh
8P menu -> Generate -> lobby -> Start passed (`ymca-ui-probes/urban-KDBkSc`).
No user game stopped; protected Nod Conyard hash unchanged. No commit/push/release.
Logs and masks/zoom studies: workspace `.tmp/urban-unpack/`.

The separately reported bridge-keeper crop was pending at this checkpoint;
its protruding bridge fragment is now corrected in `urban-alpha-audit.md`. New maps
show this work; older embedded packages intentionally retain their original art.
