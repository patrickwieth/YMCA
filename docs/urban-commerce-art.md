# Commerce, supplied-building audit and per-player income objectives

Implemented locally 2026-12-02. Supersedes the staging-only entry and the old
one-pair-per-map economic density. No commit, push or release.

## Supplied art and actual binding

The four new originals and the previously archived refinery are byte-identical in
`mods/ca/bits/misc/buildings/`. `tools/prepare_urban_commerce_art.py --register`
creates native-density alpha-cleaned derivatives and registers their catalog records.

| Asset | Original suffix | Placement / role |
|---|---|---|
| `urban-konsum` | 1559647658 | Housing, residential income |
| `urban-supermarket` | 1832009095 | Housing, residential income |
| `urban-weekly-market` | 589249354 | Housing, residential income compound |
| `urban-market-hall` | 1270030453 | Housing, residential income |
| `urban-refinery-plant` | 590810547 | Industry, refinery variant |

All originals are 256x256 with opaque matte, not transparency. Remove only connected
exact matte colours and measured border variants; reviewed seeds clear market-stall
openings. Interior material colours, structural supports, steps, merchandise and
refinery smoke remain. No resizing, resampling, repainting or original replacement.
All five use 2x2 logical foundations, source-reviewed frontage, native Scale1 and
explicit source anchors. Both exporters bind the actual cleaned PNGs. The market
is one simulated income interior/compound, not separately capturable vendor stalls.

`tools/audit_urban_supplied_art.py` now inventories all **117 supplied PNG files**,
including multi-source donor references, against catalog and 14 generated packages.
Result: every source file classified as a building/building-group is represented in
those maps. This does not mean every cut appears on every seed or every image is an
independent actor. The six files without catalog references are five path/road source
images and one archived fire vehicle, NOT six missing buildings. Path donors are
handled separately by the path-kit pipeline.

The audit found eight building-source files absent from the previous map samples.
Their cuts were in `RETIRED_RURAL_FRONTAGES`: urban-looking shops, rows, barracks and
other frontage families excluded from farm compounds. They now participate in
residential town packing, NEVER the rural-home pool. All allowed building cuts are
required by multi-seed coverage tests, without the previous retired-family exemption.
Existing source originals and the protected Nod Conyard remain unchanged.

## Income / combat

- Exactly one neutral bank and one residential income objective per player.
- Industrial targets: `max(2, players_on_bank)` per riverbank, alternating oil and
  refinery. Total is between one and two per player, retaining both industrial roles
  on small maps. Art variants replace objectives; they do not add extra payouts.
- First residential implementation uses the lower requested bound: ONE per player,
  not a silently claimed two. Neutral map objectives, not pre-owned player grants.
- Even player counts have equal per-bank counts and base income mixes. Odd counts
  follow ceil/floor player allocation. Exact capture-time fairness remains a match
  balance task; geometric pairing alone is not certified economic fairness.
- Housing objective $10/5s, four occupants PER SIDE (up to 4+4 during contest).
- Bank $25/5s plus unchanged intact-neighbour bonus; oil $20/5s, refinery $30/5s.
  Existing industrial/bank six-per-side limits retained.
- ALL income actors use `UrbanIncomeBuilding`, never ordinary `Garrisonable` /
  `AttackOpenTopped` inheritance. NO outward fire; hostile infantry fight inside.
  Income pauses during contest. Winning survivors take control; empty interiors
  return Neutral. No passive ownership or instant capture jackpot added.
- Ordinary civilian buildings retain their existing outward-fire garrison rules.
- Bank bonus based on controlled houses and general 2/4/6/8 capacity tuning remain
  separate proposals, NOT silently activated by this work.

## Native and regression evidence

- 100 TS tests + type-check; 32 Python tests; 1,920-case planner sweep pass.
- Native 2–16 planner and narrow-map regressions pass under unchanged 256 MiB.
  Additional native 16P seeds 0/1/7/42/3189639203 pass (last sent as signed Int32).
- 3P/16P native/TS plan parity and reproducible packages; all 130/176 8P/12P ground
  sprites pixel-identical. Six complete plans identical before/after final caches.
- Added income actor-rule assertions: no outward attack/garrison inheritance,
  four-second internal combat, explicit four-slot residential capacity.
- Generated 8P1 occupation scenario `tbfxiQ`: actual movement entry into a new market,
  four defenders + four attackers, fifth-unit rejection on both sides, contested
  payout pause, proportional combat casualties and hostile takeover, payment to the
  new holder, evacuation and neutral return. Existing six-person house physical
  exits, nudge/retry and movement-away regression also pass.
- Native visual review: each of the five new motifs on 8P1; reflected weekly market
  12P42 (`xWxGsa`); market hall 2P7 (`bmUa85`); relocated shop on final town packing
  8P1 (`MBZnsD`). Initial five-motif views: `UgZc7N`, `ZEugR3`, `vLwvlq`, `PTeIPe`,
  `xCdjsD`. See generated/native focus images.
- Early native memory failures were fixed with immutable integer road/urban masks,
  cached river columns and allocation-free distance ordering for income placement.
  No budget increase or validation bypass. Temporary profiling removed.
- Probe-harness corrections: unique occupation map filename avoids duplicate map
  name lookup; generated blockers must not remove a nonexistent movement trait;
  4 rifles vs 4 flames correctly leaves THREE attackers (existing casualty rule),
  not four. No combat rule was changed to satisfy the probe.

## Mono CI repair (separate local fix)

Replaced the two .NET-6-only SHA256/hex calls with `SHA256.Create().ComputeHash()`
and `BitConverter.ToString(...).Replace("-", "")`. Fingerprint stays lowercase,
renderer cache key uppercase. Full CA + engine dependency compilation against
netstandard2.1 succeeded in an isolated source copy (0 errors, 3965 warnings).
The copy uses the Mono target plus its conditional Immutable collections package
while running the local .NET SDK; this is API compilation, NOT a Mono runtime run.
Regular net6 build: 0 errors, 3964 existing warnings. GitHub historical run remains
red until an authorized push and actual CI run. TLS workflow was not touched.

Logs: workspace `.tmp/urban-commerce/`. Runtime kit, prototype, six standard maps
and eight extra 8P review seeds refreshed with package archive retention. Fresh maps
required for the new layout/rules. Final guarded installation: menu/start
`urban-w6jmWW`, direct debug starter 4P42 CheckOnly passes; no running game stopped.
No full-match/bot economy or multiplayer latency certification claimed. Global pre-existing YAML lint issues are not resolved here.
