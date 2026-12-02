# Urban generation / supplied minibus review — 2026-11-30

User supplied the replacement bus and asked for repeated generation/native review
and correction of discovered problems. Work remains local in Game/isometric;
no commit, push, release or deployment. Earlier user-approved paths/paving art
and the corrected service-vehicle render scale are preserved.

## Changes resulting from the review loops

1. **New bus binding:** `urban-service-police-minibus` uses
   `One_isolated_compact...-1935816167-0.png`, copied byte-identically to
   `mods/ca/bits/misc/buildings/` and SHA256-pinned. Batch31 records the bounded
   exterior-background mask and ground anchor 65,89. Scale remains 0.5, with
   reflected anchors/facing handled by both exporters. Each police site again has
   one sedan and one minibus, not two sedans. Old rejected van remains archived
   and excluded; it was not overwritten or relabeled.
2. **Backdrop correction after native inspection:** the supplied PNG is opaque
   and its exterior is RGB 254,254,254, not pure white. The initial pure-white
   mask left a box visible in the actual game. Fixed the exact exterior palette,
   recut/re-exported/rebuilt and captured the game again. New pixel tests require
   real silhouette transparency and verify all surviving colors against source.
3. **Small-map generation failure:** initial 2–16 sweep found six failed layouts,
   all 2/3/4 players with seeds 3189639203 or 3598497569. A refinery occupied the
   middle of the narrow industrial parcel, breaking the four-cell run needed by
   the long pumpjack. Reserve the elongated objective first, then the compact
   refinery. Both income pairs and their existing incomes are retained. Added
   dedicated TS regressions and actual native Jint checks for all six cases.
4. **Raised parking motif:** source review showed the terraced parking picture
   still looked like a raised slab even after its original silhouette trim.
   Flattening it by simply cutting higher would also cut its shed/furniture.
   Marked it explicitly excluded from generated sites, retaining source/cut.
   Ordinary courtyard paving and suitable monument/fountain motifs are used
   instead. General `runtimeExclusionReason` now applies to all planner pools,
   not only service vehicles. No fabricated replacement art.
5. **Stale prototype package/report:** regenerated with `native-map`, then ran
   the actual native prototype/movement acceptance. Did not patch an expected
   hash to silence the test. The publisher now retains changed previous packages
   byte-identically under archive names in the same map search directory, so
   historical UIDs are not discarded during future regeneration.

`prepare_urban_service_vehicles.py` now handles all service-vehicle source batches,
not only batch30. All other Urban cuts remain untouched by that tool.

## Final checks (scope, not an artistic completion metric)

- **3,072 deterministic generation cases**, no failures after fixes:
  128 multiplicative-hash seeds for each player count 2–16 (1,920 cases), plus
  another 384 seeds for each small size 2/3/4 (1,152 cases). Checks include normal
  city validation, preserved income pairs, and exclusion of rejected art.
- Reproducible runner: `tools/urban-preview/PlannerSweep.ts`.
  Final catalog-hashed reports:
  `art-source/urban-warfare/generated/loop-review-20261130/sweep-final-{all,small}.json`.
- **66/66 TypeScript tests**, type-check passed. **14 Python pixel/path tests**.
- Native runtime 2–16 passed, including the six formerly failing cases;
  deterministic 3P/16P exports agree with TS. Native and review ground pixels
  match for 8P/12P (88/124 chunks).
- Native views inspected for police/bus, fire station, central neighborhoods and
  prototype. Review caught the bus backdrop before the final build. The current
  layout no longer contains the rejected raised parking compound.
- Final bus capture/run: `ymca-urban-acceptance-UZJ0xW`,
  `generated/native/focus-urban-service-police-minibus-urban-generated-12-0000002a-lab-city.png`.
- Final fire capture/run: `ymca-urban-acceptance-s6PorI`.
  Central detail: `ymca-urban-acceptance-7JQAOB` (same layout; before bus-only alpha fix).
  Regenerated static prototype: `ymca-urban-acceptance-y3PkHC`.
- **16-bot run, 3,000 ticks**, completed without an exception. Fresh native 16P
  export, not the old public map. Run `ymca-urban-acceptance-WiCW0Z`; report
  `generated/native/urban-soak-urban-16--123456-acceptance.json`.
  At tick3000: 2,397 actors, about 1.73 GB working set, final-window frame p95
  51.06 ms at capped whole-city overview. This is a short stability/measurement
  run, NOT proof of optimized late-game performance or full-match balance.
- Installed build only after checking no OpenRA process was active. Actual
  menu -> Urban -> 16 players -> Generate -> lobby -> Start passed in fresh
  `ymca-ui-probes/urban-paJBP0`. No user game stopped. Existing build warnings remain.
- Protected Nod Conyard hash unchanged. Current public/review maps updated with
  previous packages retained. Old saved/generated maps remain unchanged.

## Remaining scope boundaries

The tested generator failures and the new vehicle's actual integration defects
are corrected. This does not close prior late-game profiling, full-match economy,
internet/loss/reconnect work, every inferred building door/footprint, or walkable
interiors of source-fenced park motifs. Rural dirt edges and source-provided small
foundation rims remain further art-review candidates, not claimed fixed by tests.
Do not reintroduce rejected art just to reach an asset-coverage count.

Reproduction from `tools/urban-preview` (Node22):

```sh
npx tsx PlannerSweep.ts 128 0 all ../../../.tmp/urban-loop/sweep-final-all.json
npx tsx PlannerSweep.ts 384 128 2,3,4 ../../../.tmp/urban-loop/sweep-final-small.json
npm run type-check
npm test
npm run runtime-test -- ../../../.tmp/urban-neighborhood-engine
```
