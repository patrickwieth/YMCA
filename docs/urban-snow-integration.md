# Urban settled-snow integration — 2026-11-30

**Later side-edge iteration:** see `urban-snow-edges.md`. User approved the middle;
both sides of hardscape boundaries now interlock. The regular engine is now
installed and normal 8P menu generation was verified after the user exited.

User explicitly requested iterative native review and snow patches on previously
bare hardscape after rejecting the separated snow/paving appearance. This supersedes
the earlier blanket exclusion of snow from all constructed surfaces. Approved paving,
narrow-path donors and supplied actor artwork are preserved.

## Current implementation

Both `GeneratedCityMap.ts` and `UrbanCityExporter.cs` now composite the existing
snow donor onto unused courtyard paving, industrial yards, village plot edges and
quay paving. Broad world-coordinate patches use a well-mixed deterministic hash,
coarse smooth fields and a small contour-detail term. A narrow blended thaw rim
replaces abrupt cutout edges; this is snow composition, not RGB texture noise or
repainting supplied originals. Paving remains opaque underneath the composition.

Native snow and hardscape meet through an edge-distance bias. Neighbor detection
includes actual snow parks but explicitly excludes the promenade (otherwise every
quay tile generated a separate white staircase). Natural banks use continuous
river distance instead of tile-local masks, removing the conspicuous brown strip
fragments in the inspected river-to-quay transitions.

Traffic lanes, bridge shoulders, narrow paths, service driveways/connections and
service-vehicle parking cells stay clear. Rural clearance is narrower than the
urban road-and-sidewalk band. Door paths now include the final half-cell toward
the occupied building edge; no disconnected square or round bare landing is drawn.
This changes ground graphics only, not movement terrain, blockers or actor positions.

## Native review iterations

Intermediate images are not acceptance:

1. First native pass exposed a mistaken whole-civic-plaza snow exclusion and
   staircase snow along the promenade. Corrected both.
2. Larger coverage exposed correlated mask shapes and excessive broad transitions.
   Replaced the weak hash, adjusted patch scale and composited a thaw rim.
3. Reviewed central 8P/12P views and a separate natural-bank view. Reduced the rim
   width after observing fog-like contours on dark factory yards.
4. Small-map village inspection exposed artificial round cleared landings. Removed
   them; extended actual path masks to building boundaries instead.
5. Re-exported and visually inspected the small-map village/shore, 8P city and 12P
   civic/industrial/quay views again. Streets and paths remain readable, hardscape
   now has connected settled-snow areas, and the introduced stairs/circles are gone.

Final views under `art-source/urban-warfare/generated/native/`:
- `view-13-28-urban-generated-2-00000007-lab-city.png` — run `nHUCPZ`.
- `detail-urban-generated-8-00000001-lab-city.png` — run `KFd7Fn`.
- `detail-urban-generated-12-0000002a-lab-city.png` — run `3h2KRK`.

`NativeAcceptance.ts --view u,v` now supports a logical ground-coordinate camera,
without adding an artificial actor or relying on an asset happening to occur there.
It preserves the normal native movement checks. The earlier shore run `OZgcaY`
inspected the 8P natural-bank join; it predates the final door-path correction.

## Regression evidence (not artistic approval)

- Type-check and all 68 TS tests pass. New checks cover bounded/deterministic snow,
  connected-scale patches, a narrow rim, edge accumulation, road clearance, cell
  continuity and door-link directions.
- Existing opaque-ground checks remain: snow is composited on paving, not an
  accidental missing-alpha hole.
- Native planner matrix and narrow-parcel regressions pass; 3P/16P layout/export
  parity remains unchanged. All 87 8P and 122 12P ground chunks match TS/native pixels.
- All 14 Python source/path/vehicle tests pass. Protected Nod Conyard hash unchanged.
- Evidence/build logs: workspace `.tmp/urban-snow/`.

## Installation / boundaries

The initial installation was safely refused while the user's game was running.
In the subsequent side-edge iteration the game had exited; the regular engine
was then rebuilt and normal 8P menu generation/start verified. No game was stopped.
The 2P/8P/12P example packages were re-exported, with displaced packages archived.
No commit, push, tag, release or deployment.

This is ground-snow integration, not a repair of the still-pending bridge-keeper
source cut. Supplied roof, park-scene and foundation pixels were not repainted.
No full-match balance/performance acceptance is implied by these rendering checks.
