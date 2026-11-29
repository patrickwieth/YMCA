# Urban implementation / acceptance checkpoint

**Next session starts at [urban-next-session.md](urban-next-session.md): prioritized
remaining work, reproduction commands and committed-vs-local evidence scope.**

The user requested sustained implementation -> native inspection -> correction loops,
then a complete sweep of the supplied source folder. Do not turn the evidence below
into a universal “all engine features / all seeds / guaranteed FPS” claim.

## Current implemented scope

- Normal **Tactical -> Urban -> 2–16 players -> Generate -> lobby -> Start**, shared
  bounded TS/Jint planner, no Node requirement in the game.
- **99 source PNGs accounted for**, **120 catalog cuts**: 70 building families,
  seven large sites, nine small sites, two boats, four ground donors, 28 other pieces.
  All 70 building families occur per tested large map, not just across seeds/mirrors.
- Batches18–29 are integrated. Source originals/colors/native pixel density retained;
  bounded source-pixel reconstruction and binary masks recorded in JSON. The clipped
  clock-tower/repair-hut contributes an intact crate, not a fictitious complete tower.
  Chinese sheets contribute unobscured boats, not pagodas in Soviet housing blocks.
- Oil variants replace the paired $20/$30 objectives rather than multiplying them.
  Boats are non-blocking water decorations, clear of bridges and reflected correctly.
  One industrial-only standing wall retains its intentional vertical face.
- Tiny rectangular texture samples produced bad chevrons: rejected. Larger source
  rhombi now tile through integer translation, no scaling/recoloring. Natural banks
  keep their original dirt; village rut direction follows the physical road axis.
- All 70 building occupancy grids screened. **31 explicit ground envelopes**, other
  grids retained conservatively. Eight old front-corner/undersized cases corrected;
  school/administration/vaulted factory use 3x2 bases. Two new compounds re-centred
  into genuine 1x2 lots. Metadata pass kept all PNG bytes unchanged.
- Own-parcel entry strips are legal for compact buildings. Existing street-connected
  routes are reused; unused parcel cells are developed, not blanket-paved. Broad
  empty 3x3 and per-frontage repetition regressions pass.
- Ordinary houses: six Urban infantry, normal primary/secondary outward weapons,
  no mounted/bunker bonus, temporary ownership, visible rooftop player flag, live UI,
  real unload, Neutral return and destruction. Unit ownership is never transferred.
  AS allied entry remains allowed; the building owner unloads its house occupants.
- Income interiors retain the fixed four-second mixed hostile encounter, weakest-first
  casualties, six per side, no outward fire. Bank provisional bonus: $25 base + $1
  per tagged civilian structure within 6c and >=50% health, capped at +$25 / 5 seconds.
- Bots recruit/use map-local Urban infantry. Local candidate search and max two
  preflight paths/scan; removed redundant AttackMove onto an occupied building cell.
- Blocked AS unload no longer falls back to an invalid building subcell. Persistent
  patch `tools/patches/garrison-blocked-exit.patch` is registered.
- Saves retain the exact generated archive as **Unknown** under
  `maps/ca/saved-generated`, available for load but absent from match choosers. This
  fixes loss of the temporary source map after application exit.
- Replay/archive limit raised **256 -> 1024 entries** because a valid 16P archive has
  333 entries / ~9 MB; 64 MiB expansion, safe-name and UID checks remain. Replay
  acceptance fingerprints AS as well as engine/CA binaries.
- Hover EXTRA label now top-aligned; multi-line garrison info no longer overlaps title.

## Actual native evidence

### Final gameplay / UI / city checks

- Two-client final loopback: `%TEMP%/urban-network-final-clients-2`, 3000 ticks,
  30 identical full sync/position samples, house/objective occupation, income, unload
  and Neutral return on both clients. Final fixture generated natively as 2P seed1.
- Actual menu 8P: `ymca-ui-probes/urban-GcDsWo`; 16P: `urban-pmxAJI`.
- Occupation regression: `ymca-urban-acceptance-IS5dK4`.
- Final 8P1/12P42 detail: `dQPssY`, `q8PxTz`; both images inspected, including fixed
  hover layout. Focus captures also inspected for small village/tower assets, wall,
  oil yard and boats. Source artwork is alpha-composited for review: direct transparent
  PNG tool attachments may misleadingly display hidden original RGB.
- Cold save 8P: initial successful `urban-save-BgeQRK`; 16P: `urban-save-2KYOU3`.
  New process/fresh profile receives ONLY save + retained hidden map + expected state.
  Both interior sides, house occupant IDs, cash and original deadline restore; real
  Resume UI is used; combat and evacuation complete. Per-map evidence filenames are
  now used by SaveLoadAcceptance.ts to avoid overwriting 8P with 16P.

### Performance / replay (measurements, not universal performance acceptance)

- Final 8 bots / 15000 ticks: `cXzR1g`, 602.99 s, 1158 final actors, 504 kills,
  75 occupied houses, peak working set ~3.31 GB. Final p50/p95 34.57/42.58 ms,
  worst-window p95 56.16 ms under 30-FPS cap. Replay `mu79aB`: all 240 player samples
  identical, embedded map restored in clean support.
- Earlier bad AI run: worst p95 117.65 ms, ~7.3 s path searches / 500 ticks. Same-layout
  7500-tick optimized trial `90m0D6`: worst p95 42.29 ms, 123.95 ms path searches at
  tick6000, only 0.52 ms Urban preflight work. No army cap or disabled simulation.
- 16 bots / 7500 ticks: `bmQq5E`, 406.44 s, 2960 final actors, 293 kills,
  103 occupied houses, ~4.17 GB working set. Worst p95 **115.34 ms** in whole-city
  overview. This maximum workload is not a stable-30-FPS certification.
- 16P replay: `M4wc7j`, all 240 player samples identical. Initial attempt `nxhGKv`
  exceeded an optimistic timeout, not accepted as a pass. Deadline is now bounded
  by player count; accelerated playback is CPU-bound on the larger battle.
- Profile run `Q5eSzu`: ordinary movement/render/actor/ModularBot workload dominates;
  Urban preflight is bounded. `--profile` outputs are instrumented, not substituted
  for uninstrumented measurements.

## Rejected/fixed acceptance problems

- Early forced termination left unfinished replay footer; graceful soak exit waits
  for actual PNG IEND, then native recorder metadata completion.
- Occupation capacity-test units originally remained blocking the next retreat case;
  fixture cleanup fixed. Dedicated blocked-exit test remains active.
- Native house capture originally skipped allied Neutral; explicit ownership handling
  fixes it. Roof flag originally hidden by tall art; source-height anchor fixes it.
- Cold-save guard normalized the package path but not the Windows 8.3 root; corrected.
  Native loader opens a paused menu attached to Ui.Root (not Ui.CurrentWindow);
  test now uses the actual Resume callback. Save-creation phase only requires finished
  save/map files, not a screenshot; cold restoration still requires native screenshot.
- Dedicated network test must specify allowed player names, or current server policy
  intentionally opens the map-selection placeholder. Runner verifies the actual UID
  after initialization (listening starts before map selection is logged).
- River-prop mirror files were initially omitted from the kit; corrected and covered
  by source-pixel mirror regression and native 3P/16P export checks.

## Verification

62 TS tests, type-check, 9 Python source-pixel tests, 376 Modular.Tests. Native planner
2–16, 3P/16P deterministic layout/exports and **88/124** native/TS ground sprite parity.
Native build has four existing warnings. YAML error multiset remains the **1740-line
baseline**, zero new/removed lines. Active-map policy passes; three Urban maps remain
selectable. `git diff --check` clean (existing PowerShell line-ending warning only).

## Explicit limits

- Engine `Server.ValidateClient` rejects connections after game start: **reconnect is
  not supported**. Authenticated catch-up/rejoin is a separate engine feature, not
  an Urban acceptance checkbox. Multiplayer saves are not claimed either.
- Sixteen-bot maximal whole-city overview still has the measured performance limit.
  No finished-match balance or all-hardware frame-rate certification.
- Conservative compound interiors are not walkable parks. Baked roof/yard lighting
  and colors remain original. No universal all-seed/all-doorway visual guarantee.
- Not every clipped parent scene is reconstructed; the inventory records the intact
  usable pieces actually integrated. Do not silently claim entire parent buildings.
- This checkpoint is being committed with its implementation and selected evidence.
  Unrelated work and bulky historical local artifacts remain outside the commit;
  see urban-next-session.md. Only stop processes owned by diagnostic runs.

Main docs: urban-city-review-log.md, urban-runtime-generation.md, urban-art-inventory.md,
urban-garrisons.md, and tools/urban-preview/README.md.
