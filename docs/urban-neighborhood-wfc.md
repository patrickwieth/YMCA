# Hybrid Urban neighbourhood WFC — first runtime integration

The user proposed WFC after the latest overview still showed repeated block/park
patterns and accepted a hybrid architecture. This pass introduces actual constraint
propagation and backtracking into block planning; it is NOT a claim that WFC has
magically finished the visual design or replaced every actor-placement routine.

## What now uses WFC

`NeighborhoodWave.ts` is a pure bounded WFC kernel:
- Up to 30 states per domain, encoded as bitsets.
- Bidirectional adjacency-support propagation, including initial propagation.
- Weighted Shannon-entropy cell selection, seeded value selection.
- Backtracking on contradictions; a finite decision budget and explicit failure.
- No dropped constraints, silently omitted requirements, network/filesystem I/O,
  or fallback that disguises a failed solve as a successful WFC result.

`subdivideCityBlocks` builds domains from eligible authored land-use layouts rather
than choosing each independently by a hash. Existing service anchors filter out
incompatible layouts before collapse. Additional compact-court templates consist
of a real 3x3 shared court and two housing regions, with reflected ground layouts.
These are planning reflections, not new painted/rescaled building orientations.

Adjacent residential blocks have compatibility edges:
- Two compact-court templates cannot directly adjoin each other.
- Where both facing borders contain park openings, those openings must overlap
  along the shared street, rather than end at unrelated opposite corners.
- An ordinary housing frontage may face a park; no requirement that every block
  has the same land use or a duplicated courtyard on the opposite bank.

`plan.neighborhoodWave` records chosen domains and decision/backtrack/propagation
statistics. Tests verify the real generator uses connected domains and propagation,
not merely that a solver file exists. These statistics are not visual quality scores.
Fixed industrial/fallback parcels stay outside the wave; the river, street skeleton,
bridges, starts, resources and required services/objectives are retained.

## From grammar to actual buildings

The first native review showed that choosing a courtyard layout alone could leave
its housing wings underfilled if actor packing still knew only the old outer plots.
Housing/park boundaries now generate actual `garden-front:` parcels before packing.
They face +u/+v where the supplied facade artwork permits it, fit inside their land
use, and never overlap an existing parcel. Source building footprints and connected
entry routes still govern placement. Tests require these parcels to face an actual
court and to receive buildings in real plans.

Important scope boundary: this is **block-layout WFC**, not yet building-by-building
WFC. Individual facade selection, precise door routing, industrial shed placement,
village groups and furniture retain the existing placement routines. The planned
next finer grammar would need explicit building-corner/pass-through/work-yard and
village-group states, calibrated source-compatible connectors, and visual review.
Do not describe those unimplemented finer states as already solved by this module.
Also, facing park openings are land-use compatibility, not a guarantee of matching
pedestrian crossing coordinates or tactical equality.

## Native integration and failures corrected

The same pure solver is statically linked into `planner.js` in the embedded runtime
kit. `PrepareUrbanRuntime.ts` verifies the one expected import and replaces it with
the embedded module object. The shipped script has NO `require` calls or Node
runtime dependency; the existing guard remains active. Wave source hash is recorded
and checked in kit provenance and generated-map recipe dependencies.

Two problems found during validation were fixed rather than counted as passes:

1. Initial module bundling used a fixed local loader named `require`. Although it
   did not load external files, it violated the no-require guard. Static linking
   replaced that loader; the guard was not weakened.
2. A native house-route diagnostic (`o6nqgv`) legitimately shortcut a newly open
   shared court and left the declared painted corridor. House probes now use the
   same explicit adjacent waypoints already used for open parks. Actual native
   movement must follow the unchanged corridor and reach the entrance. No invisible
   blockers, wider fake corridors or disabled access tests were introduced.

Additional court-facing candidates exposed the 15P Jint cumulative allocation
limit. Footprint measurement is now cached per asset within one generation and
occupied/reserved candidates are rejected before constructing temporary footprints.
No geometry is mutated, no candidates are randomly dropped and the 256 MiB budget
is unchanged. Final native matrix/parity checks pass.

## Final evidence / local installation

- 83 TS tests and type-check pass; 21 Python source tests pass.
- Kernel regressions cover bidirectional propagation, actual backtracking, explicit
  contradiction, bounded decisions and seed reproducibility.
- Existing source-family, neighbourhood, bank, protected-start, service and access
  tests retained. The old deep-inner-wing check remains; garden-facing parcels have
  their own adjacency check rather than pretending to be deep inner wings.
- 1,920 final layout sweep cases pass. Native 2–16 matrix and small-map income
  regressions pass; 3P/16P TS/native exports identical; 8P/12P ground parity 93/133.
- Actual final native views inspected (prefix `ymca-urban-acceptance-`):
  4P seed1 `9LF1Nj`, 4P seed42 `X6zVLq`, 8P seed1 `3fqa5a`, 12P seed42 `2bZCON`.
  Images are `art-source/urban-warfare/generated/native/detail-urban-generated-…-lab-city.png`.
- Runtime kit and 2P/4P/8P/12P packages regenerated, displaced packages archived.
- Regular build installed only after a fresh no-OpenRA-process check. Actual installed
  4P menu -> Generate -> lobby -> Start passed (`urban-tyrlQN`). No user's game stopped.
- Protected Nod Conyard hash unchanged; supplied art unchanged. No commit/push/release.

Logs and failed/successful intermediate runs: workspace `.tmp/urban-wfc/`.
Builds have zero errors and the existing 3964 warnings. Tests/native review establish
this functional integration, not universal artistic acceptance or finished-match
balance. Old embedded maps/saves retain their original layout; generate a new map.
