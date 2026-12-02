# Urban visual correction pass — 2026-11-30

**Newest snow request:** `urban-snow-integration.md` supersedes the blanket paving
snow exclusion below. The user explicitly requested settled patches on hardscape;
these now composite opaque snow/paving rather than leave accidental ground holes.
Native views were iterated. See `urban-snow-edges.md` for the subsequent side-edge
correction and completed regular-engine installation after the game exited.

**Later update:** `urban-loop-review.md` records the replacement minibus now
integrated, the opaque-background fix, excluded raised parking motif and corrected
small-map generation failures. The temporary two-sedan arrangement below is history;
Scale 0.5 and the approved paving corrections remain current.

User rejected the large service vehicles and police-van camera angle. The narrow
paths and paving source artwork were explicitly approved; their integration,
clipping and surrounding layout still needed correction. Previous native smoke
checks were NOT sufficient artistic approval.

## Implemented and visually reviewed

- Service vehicles now render at **Scale 0.5** in both exporters. Original PNGs,
  silhouette cuts and pixel density on disk remain unchanged. The sequence scale
  also scales the anchor-relative sprite offset, keeping wheels at the parking cell.
  Buildings, paths and other actors retain Scale 1.
- Police van is explicitly excluded from procedural placement via
  `runtimeExclusionReason` in batch30/catalog. Its camera angle cannot be repaired
  by reflection or shrinking. Source/cut retained for provenance, not represented
  as accepted runtime art. Two actual police sedans occupy the station's slots
  pending a properly projected bus. No civilian-vehicle substitution.
- Removed pixel-noise snow erasure from constructed urban surfaces. It previously
  punched holes through slabs, sidewalks and forecourts, leaving abrupt scraps.
  Snow remains on unpaved plots/parks and the natural-bank treatment.
- Removed the whole-cell paving-material switch triggered by `walking`: one
  walkway cell could change surrounding pavement texture and then switch back
  at its edge. Courtyard paving now uses a consistent world-aligned material.
- Kept approved narrow path/alleys, junction source pixels and both original
  pavement donors. No regenerated textures, invented facade pixels or gameplay
  obstacle/weapon changes.

## Native inspection, not just package tests

Inspected updated native station views, industrial yards, park/river transition
and central-city detail on the 8P/12P examples. Vehicles are now comparable with
existing civilian props rather than nearly garage-sized; final captures no longer
show snow holes through civic slabs. Source-provided platform rims, overly empty
large campuses, detached-looking landscape motifs, and the hard rural dirt/urban
transition remain identifiable separate review items. **This is not a declaration
that all Urban visual defects or every seed are fixed.**

Current captures in `art-source/urban-warfare/generated/native/`:
- `focus-soviet-civic-fire-station-b-urban-generated-8-00000001-lab-city.png`
- `focus-soviet-civic-police-station-urban-generated-12-0000002a-lab-city.png`
- `focus-soviet-factory-loading-bay-urban-generated-12-0000002a-lab-city.png`
- `focus-urban-court-playground-urban-generated-8-00000001-lab-city.png`
- `detail-urban-generated-8-00000001-lab-city.png`

Evidence logs: workspace `.tmp/urban-review-{fire,police,industry,park,detail,runtime}.log`.
Native planner 2–16 and TS/native deterministic export checks passed. Ground parity:
88 chunks (8P), 124 (12P). Existing real movement probes passed with the captures.
13 Python source/path tests passed; TS type-check passed. Generated-package tests
now resolve placed floor sprites and check forecourt coverage across cell centers
and edges, assert vehicle-only Scale 0.5 and reject excluded perspective assets.
The previously stale static-prototype catalog test is still outstanding; no report
hash was falsified to hide it.

Local installed build updated only after checking that OpenRA was not running.
No game stopped, no push/release/deployment; protected Conyard unchanged. Generate
new Urban maps for these changes; preserved older packages/saves retain old art.

## Police-bus replacement prompt

Use the fire engine and police sedan as camera references, not the rejected bus:

> One isolated late-Soviet police minibus, pale yellow with a dark blue stripe and
> small blue roof beacon. Match the reference vehicles' orthographic camera exactly:
> classic RTS 2:1 isometric ground axes, front facing lower-left, restrained roof
> visibility, no steep bird's-eye view, no perspective convergence. Crisp pixel art,
> muted colors, upper-left lighting. Entire vehicle and wheels visible, generous
> transparent margins on a 128x128 canvas. No ground tile, platform, building,
> fence, scenery, text or labels.

Canvas size is not the runtime scale; retain the corrected service-vehicle scale
and calibrate the new bus against the existing sedan before binding it.
