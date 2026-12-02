# Connected residential courtyard pockets

User authorized the next interior-courtyard pass and separately requested a capacity /
city-income discussion. Economy draft: `urban-economy-proposal.md` — NOT activated.

## Implementation

Previously public-space furnishing handled parks/civic land but skipped housing
sub-blocks entirely. `CityGenerator.ts` now places a bounded shared-space group in
usable residential interiors AFTER accepted building packing. It does not rebuild
the city or claim building-level WFC/courtyard architecture is complete.

- Each pocket has a seeded seating, play or garden role and an actual shared path
  joining existing house circulation. Source-visible frontages face the path.
- Only reviewed individual source assets: bench/bin, sandpit/play beam, picnic table
  where its global four-table cap allows it, and restrained tree planting.
- At least two members; isolated-prop attempts roll back their objects and added
  routes. Neighbouring groups keep separation. Trees stay away from door approaches.
- No slab-based park scenes, new garrisons, new income actors, resized art or displaced
  houses. Native park roles and source exclusions remain enforced.
- `residentialCourts` records zone, role, anchor and members for tests/review.
- Tight sites remain unfilled rather than consuming exits or player land. The
  standard 2P7 map has no eligible additional pocket; larger fixtures do.

## Bounded-runtime work

Early native 15/16P cases exceeded the UNCHANGED 256 MiB cumulative Jint limit.
Resolved without weakening validation or reducing that test matrix:

- Cached per-cell courtyard eligibility, bounded nearby-lane searches and candidate
  trials, preserved explicit source-family caps.
- Cached repeated immutable rural-earth protection queries. Earth metadata remains
  identical to before the pass; only redundant callbacks were removed.
- Scanned a cached building-only list when searching for walls/hosts; decor is not
  repeatedly visited by predicates that require a building.
- Integer keys for validator blockage/reachability, rejecting bounds BEFORE indexing.
  Added regression for an out-of-map objective aliasing a valid opposite-edge cell.
- Temporary allocation tracing in `UrbanCityRuntime.cs` was removed before final
  export/build/testing. No memory-budget change or production profiling hook remains.

## Validation / installation

- 99 TS tests/type-check; 30 Python Urban tests; 1,920 planner cases pass.
- Native 2–16 planner and narrow-map income cases pass. 3P/16P exports identical;
  all 130/176 8P/12P ground sprites match native/TS pixels exactly.
- Six before/after plans preserve ALL building records, blocks, sub-blocks, starts,
  resources, streets, crossings, rural groups and rural ground metadata. Changed
  residential props/planting and connected paths are intentional. Existing income,
  capacities, infantry rules and the confirmed evacuation fix are unchanged.
- Actual final native views inspected: 8P1 `(20,18)` `pL9Cu8`, 16P1 `(59,95)`
  `Dw6K8d`, 4P42 `(19,40)` `aKco9X`. Earlier 8/12P studies `ue57Fs`/`46MRlW` also
  inspected, before respecting the global picnic cap and final allocation changes.
- Standard fixtures, eight extra review seeds and runtime kit refreshed, with old
  package archival retention. Supplied original artwork and protected Conyard intact.
- Guarded regular build: zero errors, 3964 existing warnings; no game stopped.
  Installed menu/start `urban-DMNpZN`; direct debug starter 4P42 CheckOnly passes.
- Logs/comparison: workspace `.tmp/urban-residential-courts/`.
- No commit/push/release. Generate fresh maps. No full-match economy/performance or
  network certification. Capacity/payment tables remain a proposal for a separate
  balance trial, not silently installed changes.
