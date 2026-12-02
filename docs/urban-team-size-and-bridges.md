# Urban team sizes and crossings

User approved keeping the current visual direction, treating the previous small
city size as suitable for 1v1, making team maps larger, and using one crossing per
player pair plus one extra overall.

## Implemented

- Crossing count: `ceil(players / 2) + 1`, including odd player counts.
  2/4/6/8/16 players therefore receive 2/3/4/5/9 crossings.
- Logical side length: `56 + ceil((players - 2) / 2) * 8`.
  2/4/6/8/16 players use 56/64/72/80/112 logical cells per side.
  Previously 2–4P shared size 56. This grows real planning land and available
  neighbourhoods, not the supplied building sprites or spaces between scaled art.
- Updated both TS planning and C# automatic dimensions/recipe validation.
- Crossings span the available inner-city street range, roughly evenly, snapping
  to an existing through-street only within one logical cell. At least four cells
  separate neighbouring crossings; all remain within the inner 20–80% range.
- Extra crossings between through-streets connect directly to BOTH quay roads.
  They do not insert narrow block subdivisions or carve roads through housing.
  Their native diagnostic endpoints are on these actual quay connections, rather
  than assuming every bridge has a five-cell straight through-road approach.
- Source pixels, footprint calibration, economic rates and service requirements
  unchanged. Existing WFC and access validation remain in force.

## Checks and corrected intermediate results

- 84 TS tests and type-check pass; 1,920 seed/player layouts pass.
- New tests check exact counts, sizes, bridge spacing, continuous approaches and
  attachment to both bank roads across 2–16 players and multiple seeds.
- The landscape motif regression keeps its original required assets and adds 6P/10P
  reviewed cases: the old sizes now correspond to lower player counts. All motifs
  still appear and must fit their planned sites without blocking circulation.
- Initial native run rejected 3P due to the old C# size formula. Updated the actual
  shared automatic-size function (not the native validation guard). Final native
  2–16P generation and small-map income regressions pass within unchanged 256 MiB.
- 15 C# recipe tests pass, including six explicit size expectations.
- Native/TS layouts and exports match for 3P/16P; 8P/12P ground parity 112/158 sprites.
- Native views inspected and EVERY crossing traversed outward/return in each run:
  2P seed7 `6tgY3Q`, 4P seed1 `3IblEX`, 8P seed1 `vdT4VH`, 16P seed1 `1CjdUl`
  (prefix `ymca-urban-acceptance-`). Existing service/entrance probes also passed.
- Runtime kit and 2/4/8/12P examples refreshed; added 16P seed1 review package.
  Displaced packages archived by the exporter. No historical map layout rewritten.
- Isolated and guarded regular builds: zero errors, 3964 existing warnings.
  Regular installation followed a fresh no-OpenRA-process check; no game terminated.
  Actual installed 4P menu -> Generate -> lobby -> Start passed `urban-eAMsqk`.
- Protected Nod Conyard hash unchanged. No commit, push or release.

Evidence: workspace `.tmp/urban-bridges/`; native images under
`art-source/urban-warfare/generated/native/detail-urban-generated-…-lab-city.png`.
Generate new maps to use this policy. This is not a long-match balance certification;
finer courtyard/public-space/industrial/village composition remains the separate
open work documented in `urban-neighborhood-wfc.md`.
