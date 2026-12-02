# Four-sided rural placement and larger feathered farm earth

User follow-up to `urban-road-edges.md`: farms may occupy all four suitable sides,
and the ground patches under them should be larger with less abrupt edges.
Scope stays outside the accepted city/industry; no redesign of its hard boundary.

## Implementation

`CityGenerator.ts` appends additional rural plots beyond the two main approach roads,
AFTER urban packing. Existing block indices, seeded urban choices and existing farms
remain intact. New plots use real street frontage, paired house/outbuilding placement,
source-visible facades and the existing start/resource/occupied-land protections.
These are opportunities, not a requirement to occupy protected ground on every side.
The paired exterior plots use the existing approach-road symmetry (6 / size-7),
unlike the interior street grid. The bank-fairness test now checks both coordinate
conventions explicitly rather than ignoring the new plots.

Earth is no longer two identical small lobes in front of every farm. A larger working
court combines with lobes centered on the actual house/outbuilding footprints.
Individual lobes shrink or are omitted near roads, urban land, water, resources or
player reservations rather than being clipped to a straight boundary. Thus some
restricted sites retain smaller snowier surfaces. This is render-only geometry.

The shared TS/C# ground function now uses a broad smoothstep opacity margin and
lower-frequency contour variation. The first iteration still had locally abrupt
noise-driven transitions; a new regression exposed this and the final pass reduces
that contour frequency and widens the margin further. Existing source pixels are
sampled at original density, blended only with snow; originals are not rewritten.
Expanded per-cell patch selection includes the whole warped support, avoiding cuts
at cell/chunk boundaries. The rough main roads and fading minor tracks retain their
previous style and roles.

## Checks and native review

- 93 TS tests and type-check; 27 Python Urban tests; 1,920 planner cases pass.
- Four-side placement regression covers 2/4/8/12/16P and seeds 1/7/42. New edge
  regression checks a broad continuous transition without sharp opacity jumps.
- Native 2–16 planner and narrow-map income cases pass under unchanged 256 MiB.
  3P/16P exports match TS exactly. All 135/179 ground sprites in 8P/12P comparisons
  match pixel-for-pixel after the final edge adjustment.
- Six before/after plans preserve starts, resources, crossings, sub-blocks, ALL
  streets, ALL existing blocks and ALL existing building records (including farms).
  New outer blocks/buildings, associated details/trees and earth metadata are added.
- Final native screenshots inspected, prefix `ymca-urban-acceptance-`:
  - 4P42 existing opposite farms `(52,18)`: `IoBTQn`.
  - 2P7 new outer farms `(19,3)`: `tXfrOb`.
  - 16P1 opposite outer frontage `(69,108)`: `1xx9NT` (restricted snowier site).
  - 8P1 opposite outer frontage `(39,74)`: `u6hiel`.
  Earlier `(39,78)` screenshot was an overview, not the intended close-up; final
  review was repeated at `(39,74)`. First-pass screenshots are not final approval.
- Logs/comparison: workspace `.tmp/urban-four-sides/`.
- Runtime kit, standard examples and eight extra art-review seeds refreshed with
  archival retention. Protected Nod Conyard hash unchanged; supplied art untouched.
- Guarded regular build: zero errors, 3964 existing warnings. No game stopped.
  Installed menu -> Generate -> lobby -> Start: `urban-iCwy8J`.
  Direct debug starter 4P42 `-CheckOnly` passes against the installed runtime.
- No commit, push or release. Generate a new map for these changes. Existing saves,
  replays and maps do not retroactively change. This is not a full-match balance or
  network/performance certification.
