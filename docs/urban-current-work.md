# Urban implementation / acceptance checkpoint

**Cleanup checkpoint:** [workspace-cleanup.md](workspace-cleanup.md). Temporary
write tests/build logs removed; local archives/caches excluded from accidental
staging and packaging. Sources, regression fixtures and replay history retained.
**University decision:** user explicitly accepted original Scale 1; leave unchanged.

**Latest — complete English building UI:** [urban-english-building-ui.md](urban-english-building-ui.md).
Follow-up: omit negative income/fire labels. Show `Garrison can fire from this
building` only for firing garrisons and income only when positive. 38 Python tests
and native occupation/UI `wJc0Kg` pass; panels reviewed and installed. Restart needed.
The earlier name-only translation missed detail text and evacuation buttons; both
are now English, including empty/occupied/contested states and neighborhood income.
Native occupation and real-button checks `ZiEE0B` pass; both panels visually checked.
37 Python / 113 TS pass. Installed menu/start `urban-Vo8oF6`; restart for new UI code.
All 14 generated plans, binaries and PNGs unchanged. No gameplay change or release.

**Previous — water sampling:** [urban-water-sampling.md](urban-water-sampling.md).
The repeated 128x64 water crop is replaced by the full native 768x384 source
rhombus. Native close views in both orientations and .25x river view inspected;
113 TS / 34 Python and native parity pass. All 14 plans, binaries and ground
alpha masks unchanged. Installed menu/start `urban-FbZn75`; fresh maps required.
No shared-renderer change, release or deployment. University scale subsequently accepted unchanged.

**Previous — cargo boat cut:** [urban-boat-cut.md](urban-boat-cut.md).
Pixel-traced hull and recovered original lower waterline; quay fragments and
scenery through the cabin removed. No scaling, recoloring or gameplay changes.
Native views in both orientations inspected. 111 TS / 34 Python and native checks
pass; all 14 complete plans, binary maps and ground PNGs unchanged. Installed
menu/start `urban-Cf3LFw`. Fresh maps required; no release/deployment.
Both universities retain Scale 1 and unchanged visible source pixels. The user
subsequently accepted this size; no resize is pending.

**Previous — starts, names, road ends and zoomed river edges:**
[urban-starts-names-and-transitions.md](urban-starts-names-and-transitions.md).
City -> Tiberium -> player, with equal road-free fields; English civilian names;
short rounded asphalt-to-dirt ends; no leaking blue logical-water outlines at low
zoom. 111 TS / 33 Python / 382 Modular and native planner/export/pixel checks pass.
All 14 town-building/street/service layouts and binary terrain layers preserved;
peripheral player land, farms and resources intentionally adapt. Native zooms and
close views inspected. Final installed menu/start `urban-O6nly5`. Fresh maps
required; no release/deployment.

**Previous — repeating sidewalk material:** [urban-sidewalk-material.md](urban-sidewalk-material.md).
The earlier contour correction did not remove the repeated damaged donor lip.
Long, road-oriented native walking-surface cuts now exclude that band and vary per
panel. No geometry or snow-mask change: all 14 plans/binary maps and 1,864 floor
alpha masks match the previous commit. 108 TS / 33 Python and native parity pass;
native close-up before/after inspected. Installed menu/start `urban-55ifug`.
Fresh maps required; no release/deployment.

**Previous — sidewalk notches and snow contours:** [urban-snow-contours.md](urban-snow-contours.md).
Snow follows continuous world-space hardscape boundaries, not repeated cell edges.
No outward paving lobes; small plaza/yard rims expose real snow. Connected paving
and road/quay joins stay intact. Carriageways, formal apron interiors, bridge
landings and quay walking strips protected. 105 TS / 33 Python and native pixel
parity pass; final native views inspected. Installed menu/start `urban-F1zWdc`.
All 14 complete plans and binary maps unchanged. Fresh maps required; no release.

**Previous — path-side paving remnants:** [urban-path-finish.md](urban-path-finish.md).
Residential residual space now exposes real snow instead of fragments of blanket
courtyard paving. Actual bases, narrow paths and formal aprons retained. All 14
layouts and binary maps unchanged; 104 TS / 33 Python and native parity pass.
Native before/after inspected; installed menu/start `urban-3XC48h` passes. Fresh maps
required; no release/deployment.

**Previous — driving-lane clearance and ground boundaries:** [urban-street-clearance.md](urban-street-clearance.md).
All 77 building cuts have source-native lower-support envelopes. Placement rejects
stairs/plinths/wall bases on driving lanes while allowing narrower sidewalks.
Urban street caps and real-snow paving boundaries finished; formal forecourts and
water/bridge coverage protected. Street grid, blocks, starts, resources and river
geometry retained. 104 TS / 33 Python, 1,920-case visual-clearance sweep, native
2–16 plus extra 16P seeds, export/pixel parity and occupation pass. Typed-array
validation matches independent flood fill; 256 MiB unchanged. Installed menu/start
`urban-TyHQf7`, direct debug starter checked. Fresh maps required. User authorized
commit/push on isometric, NOT release/deployment. Protected Conyard excluded.

**Previous — commerce, supplied-building coverage and income density:** [urban-commerce-art.md](urban-commerce-art.md).
Four new residential-income motifs plus the previously archived refinery now bind
actual runtime art. Former rural-frontage cuts are placed in town, not farms.
All building-source files in the 117-PNG supplied folder observed across 14 maps;
remaining non-catalog files are path sources/one fire vehicle. One bank and one
residential objective per player; 1–2 industrial objectives/player. ALL income
interiors have no outward fire; interior fights/takeover/payout/evacuation tested
natively (`tbfxiQ`). 100 TS, 32 Python, 1,920 plans, native 2–16 + extra 16P seeds,
export/pixel parity pass; 256 MiB unchanged. Installed menu/start `urban-w6jmWW`.
Fresh maps required. General capacity tuning and controlled-housing bank bonus are
still proposals. Mono API compatibility fixed locally and netstandard2.1 compiled
in isolation; no actual Mono execution/remote CI claim. No commit/push/release.

**Previous — connected residential courtyard pockets:** [urban-residential-courts.md](urban-residential-courts.md).
Housing interiors now get bounded connected seating/play/garden groups where space
allows, not lone scattered props. Existing buildings, blocks, streets, resources,
starts and rural groups/ground unchanged. Native views reviewed; installed menu/start
`urban-DMNpZN`, direct debug starter checked. 99 TS / 30 Python, 1,920-case sweep and
native 2–16/parity pass after allocation optimizations (256 MiB unchanged).
**Capacity/income discussion:** [urban-economy-proposal.md](urban-economy-proposal.md).
Refinery already exists; proposed residential market and controlled-housing bank
bonus are NOT activated. Existing capacity/payment rules retained. No release.

**Previous — evacuation fix and rural/canal transitions:** [urban-exits-and-banks.md](urban-exits-and-banks.md).
Reproduced AS unload resetting infantry's centre inside the building after choosing a
valid exit. Fixed physical placement, immediate-order interruption, Urban opt-in blocked
retry and idle blocker nudging. Six real occupants now exit and can walk away; actual
button action remains available with tooltip statistics off. Registered engine patch.
Earth-road wheel lanes separated from soil, farm paths varied/rounded, narrow natural
bank margins and quay-end paving recovery. Full plans unchanged. 97 TS / 30 Python,
1,920-case sweep and native 2–16/parity pass. Six-unit native `MEe7Ez`; installed
menu/start `urban-FQEUUX`; installed AS/CA DLLs match that tested build exactly. No release.

**Previous — opaque rural ground and asphalt perimeter finish:** [urban-ground-finish.md](urban-ground-finish.md).
User rejected the farm-earth veil/cyan triangles and requested more asphalt variation.
Rural snow margins now expose actual terrain between opaque ground pixels. Full dirt
source diamond for courts, wheel wear only on circulation; varied asphalt repairs,
irregular crack placement and exterior snow contours. Detached dirt slivers removed.
Interior city/coast treatment retained; full plans unchanged. Native views reviewed,
95 TS / 27 Python tests, native 2–16/parity and 1,920-case sweep pass. Installed
menu/start `urban-DZAcso`; direct debug starter checked. No release.

**Previous — four-sided farms and larger snow-feathered earth:** [urban-four-sided-farms.md](urban-four-sided-farms.md).
Additional farms now use suitable frontage beyond both approach roads as well as
both existing side edges. Larger working courts join earth around actual building
footprints; broader irregular snow margins replace abrupt small stamps. Protected
land constrains individual lobes, not a hard rectangular clip. All existing buildings,
blocks, streets, starts/resources and urban sub-blocks preserved in six comparisons.
Native views reviewed; installed menu/start `urban-iCwy8J`, direct debug starter checked.
93 TS / 27 Python tests, native 2–16/parity and 1,920-case sweep pass. No release.

**Previous — rough roads to the physical map edges / opposite-side farms:** [urban-road-edges.md](urban-road-edges.md).
Main rough approaches reach the actual rectangular map boundary, not just logical
planning bounds. Seeded source-orientation stretches and changing snow between wheel
lanes/shoulders reduce repetition without rescaling art. Farm placement now supports
opposite-side street entrances, including compact 2P plots. Fading farm trails remain
separate. Native road ends and opposite farms inspected. Installed menu/start
`urban-lE1Hmq`, direct debug starter checked. City/industry buildings, starts/resources,
sub-blocks, bridges and non-approach streets unchanged in six comparisons. No release.

**Previous — rural earth and fading snow tracks:** [urban-rural-snow-tracks.md](urban-rural-snow-tracks.md).
User accepts the hard city edge; keep it. Added irregular worn dirt around existing
farm courts, partly snow-covered narrow paths and outward tracks fading to zero.
No building/road/actor/access changes in this ground pass. Native 4/8/12/16 views
inspected, first overly round dirt patches revised. Installed menu/start `urban-I70U0d`;
direct debug starter generates the updated ground. No release.

**Previous — rural outskirts compounds:** [urban-rural-compounds.md](urban-rural-compounds.md).
Explicit rural house/outbuilding selection replaces the misleading broad village
pool; paired homesteads, compact varied courts/shared approaches and irregular groves
replace sparse frontage rows. Urban-looking fringe families retired from new layouts,
original sources retained. Native 2/4/8/12/16 views inspected and corrected for repeated
T layouts/obscured outbuildings. Installed menu/start `urban-Wzp6YL`; direct Urban
starter uses this runtime. Accepted non-village buildings/starts/roads/economy/planning
identical in six before/after cases. No release. Existing maps remain unchanged.

**Previous — supplied winter farm art / approved NN derivatives:** [urban-farm-art.md](urban-farm-art.md).
Five new supplied assets imported without changing originals; clean half-size
house/stable/greenhouse/shelter and quarter-size well. Actual generated/native
bindings verified individually. Rural source-facing handled; yard scenery restricted
to actual village hosts, not nearby apartment/factory edges. Installed 4P menu/start
`urban-Bn2Rr9`. This is art integration, NOT the pending farm-compound/density grammar.

**Previous — industrial perimeter correction:** [urban-industrial-snow-edge.md](urban-industrial-snow-edge.md).
Preserved the liked industrial layout. Exterior loading-door circulation now renders
as passable snow rather than a paved frame/isolated entrance pads. Logical plans
and terrain binaries identical against six archived packages. Both reflections and
8P edge views checked; installed 4P menu/start `urban-lalQpG`. Next user-requested
scope: outskirts with looser wooden/farm groups, not implemented in this pass.

**Previous — public-space roles and independent picnic furniture:** [urban-space-roles.md](urban-space-roles.md).
Garden/play/square roles now drive furnishings, destinations and planting. One new
source-pixel picnic group (table + two benches) is actually bound and placed;
small formal paved pockets and bounded exterior industrial paving added. Native
4/8/12P views and picnic focus reviewed; installed 4P menu/start `urban-OdKbd6`.
Player building areas untouched: the user's isolated fenced structure was an AI
construction yard, not a city-placement defect. Residential grouping remains open.

**Previous — team size and crossings:** [urban-team-size-and-bridges.md](urban-team-size-and-bridges.md).
User likes the direction; preserve it. Crossings now `ceil(players/2)+1`; logical
size grows from 56 at 2P to 64 at 4P, then +8 per pair through 112 at 16P.
Extra crossings join quay roads without slicing housing. 2/4/8/16P native movement
checks pass, 2–16 native matrix within unchanged budget; installed 4P menu/start
`urban-eAMsqk`. New maps required. Finer spatial-composition work remains open.

**Previous — hybrid block-layout WFC:** [urban-neighborhood-wfc.md](urban-neighborhood-wfc.md).
Actual seeded entropy collapse, bidirectional propagation and bounded backtracking
select compatible land-use templates before actor packing. Compact-court grammar
and real garden-facing parcels are integrated. The pure solver runs inside Jint
without Node/module loading; regular 4P menu/start verified (`urban-tyrlQN`).
This is the first block-layout WFC integration, NOT building-level WFC or blanket
artistic acceptance. Detailed scope, corrected failures and next finer grammar in doc.

**Previous — destination-based public spaces:** [urban-destinations.md](urban-destinations.md).
Park routes serve gathering areas rather than stamped crosses; redundant local
loops/stubs are pruned with destination/access protection. Fewer automatic civic
wings, bounded landmark reuse, real entrance forecourts and campus planting.
Shared village lanes and garden-edge silhouette preferences. Native 4P/8P/12P
and fringe views reviewed; installed 4P menu/start passed (`urban-0A3bVf`).
Native 15P allocation regression fixed without raising the interpreter limit.

**Previous — neighbourhood integration:** [urban-place-making.md](urban-place-making.md).
Textured work yards without industrial ground halos, connected fringe details,
rural approaches without house platforms, interior park gathering routes/seating,
distinct bank facade streams and corrected low-roof repetition/underfilled plots.
Iterated native 4P/8P/12P views; final fringe road-end review. Installed after a fresh
no-game check; actual 4P menu/start passed (`urban-k1kx4Z`). New maps required.

**Previous — whole actor-art alpha audit:** [urban-alpha-audit.md](urban-alpha-audit.md).
External building slabs, vehicle backdrop residues, keeper-house bridge fragment
and remaining public-object ground tiles corrected. Independent play equipment,
fixed building source anchors/occupancy, source-pixel and native-closeup checks.
Final regular installation and fresh 4P menu/start verified (`urban-xy4fve`).
Originals and historical packages retained; generate new maps for corrected art.

**Previous — compact neighbourhoods:** [urban-compact-quarters.md](urban-compact-quarters.md).
Fixed small-map fringe classification that swallowed the housing districts, split
oversized bank blocks with paired streets, and replaced repetitive civic quarters
with housing in ordinary residential blocks. Native 4P/8P/12P reviewed; installed
4P menu generation/start verified. New maps required; original art/snow/paths retained.

**Previous — independent park furniture / cottage slab:**
[urban-public-space-rework.md](urban-public-space-rework.md). Bench, bin and two bare
trees are separate path-aware actors on native ground; baked park islands retired
from new layouts. Winter cottage outer terrain side wall removed, foundation and
stairs retained. Native 8P/12P views reviewed, final regular build installed and
fresh 8P menu/start verified. Originals and previous cut versions preserved.

**Latest — settled snow on hardscape:** [urban-snow-integration.md](urban-snow-integration.md).
Ground patches, edge accumulation and cleared access were iterated against native
2P/8P/12P views. Subsequent side-edge corrections: `urban-snow-edges.md`; preserve
the user-approved middle and narrow paths. Regular engine now installed after the
game exited; fresh 8P menu generation/start verified. The bridge-keeper cut remains open.

**Previous priority — comparable river banks:** see
[urban-bank-fairness.md](urban-bank-fairness.md). Paired district/road/civic planning
and bank-aware building allocation replace the earlier systematic one-bank bias.
Native small/8P views reviewed; no full-match balance certification. Ground snow
was subsequently addressed in the linked snow pass; the bridge-keeper art was not.

**Latest supplied-art/generation loops:** [urban-loop-review.md](urban-loop-review.md).
Replacement minibus is now bound beside police sedans at Scale 0.5, including the
corrected opaque-background mask. Small-map pumpjack placement failures fixed;
rejected raised parking motif excluded. Prototype regenerated and natively tested;
TS suite is now fully green. Fresh 16-player menu/start and short 16-bot run completed.
See the linked scope/evidence instead of interpreting earlier checkpoints as current.

**User visual rejection / correction pass:** see
[urban-visual-corrections.md](urban-visual-corrections.md). Service vehicles now
render at half size; rejected-perspective police van excluded pending replacement
(two police sedans instead). Snow holes and walkway-cell material seams no longer
cut through paved surfaces. Broader visual review remains open; earlier smoke-test
success is not artistic acceptance.

**Supplied path kit (2026-11-30):** [urban-path-kit.md](urban-path-kit.md) records the
new source-cut/mirrored footpaths and alleys, native junction integration and review.
**Service parking (2026-11-30):** [urban-service-vehicles.md](urban-service-vehicles.md)
records the smaller supplied fire engine, police sedan and police van now bound
and parked at their respective stations, with clear driveways and native review.

**Local neighborhood-layout update (2026-11-29):** see
[urban-neighborhood-blocks.md](urban-neighborhood-blocks.md). Mixed sub-blocks,
exclusive service compounds, connected park paths and revised ground rendering are
implemented and locally built. The checkpoint below describes the preceding
`a90bdcf1` layout; its every-family-per-map policy and performance numbers are not
acceptance of the new layout. Original source plinths and emergency-vehicle artwork
remain open, as does the separately identified stale static-prototype fixture.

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
