# Urban: regular in-game generation

## Player workflow

Restart the rebuilt game, then choose:

**Singleplayer → Skirmish → Tactical → Urban → Players (2–16) → Generate and enter lobby → Start Game**

Every integer player count from 2 through 16 is supported, including odd counts.
Dimensions grow automatically; no CLI, Node installation, fixed example selection or
extra development screen is required. The seed is chosen automatically by the normal
setup flow. The separate **Urban Examples** button only opens the historical fixtures.

The supplied theme cover appears on the **Urban preset card only**. Each generated
map carries its own layout minimap; the lobby overlays its real spawn locations.

## Implementation

- `MapGenerationPreset.Urban` is appended, preserving existing serialized enum values.
- `MapPlanGenerator` dispatches to `UrbanCityRuntime`. The reviewed TypeScript planner
  is compiled ahead of time and embedded with its art kit in the CA assembly. Jint
  4.18.1 interprets this trusted code inside the process; no external executable runs.
- Interpreter inputs are bounded numeric settings. No lobby-supplied script/path,
  CLR interop, file or network APIs are exposed. Recursion, statement count, allocation
  and execution time are bounded. Jint/Acornima are normal bundled .NET dependencies.
- `UrbanCityExporter` writes actual native terrain, occupied buildings, bridges,
  source-sized sprites, chunked ground, resources, slots and starting forces. Original
  source pixels are retained, including the authorized reflected building variants.
- Installation uses the existing temporary User-map lifecycle and recipe registry.
  The same exporter dispatch is reached by the host/server and replay reconstruction
  paths. Recipe capability is now version 2; the bounded binary recipe format remains
  readable, and older preset enum values are unchanged.
- Russia and two opposite-bank teams remain locked. Odd counts split ceil/floor across
  the two teams; that is supported technically, **not a competitive-balance claim**.
- Police/fire quotas and vehicle-clearance planning come from the same planner as the
  development tool, not a simplified second layout implementation. Normal shroud
  defaults apply; no automatic diagnostic traits are attached to production maps.

## Acceptance evidence

`art-source/urban-warfare/generated/runtime-<players>/` records actual menu callbacks,
preset/player selection, newly generated User-map UID and recipe, lobby Start, a regular
world with MCV/city actors, screenshots and the generated archive. Runs passed for
2, 3, 8, 12, 13 and 16 players. These are not claims of 16 connected human clients or
16-bot full-match performance.

`generated/runtime-matrix/acceptance.json` records:

- Native embedded planning for **every count 2–16**.
- Exact managed-runtime/TypeScript layout parity for 3 and 16 players, signed seeds
  -123455 (reflected) and -123456 (unreflected), converted to uint32 seeds.
- Every native water cell and quay count agrees with the shared planner in both orientations.
- Two **byte-identical native map exports** for each of those settings.

62 TypeScript tests pass after the asset/gameplay/persistence iterations, along
with 8 source-pixel Python tests and 376 Modular.Tests. The 55-building/six-landscape kit is used by
the normal generator, not only the CLI. See the current review log for per-map
coverage and native close-ups. Build succeeds with four existing
warnings. A generated 16-player map's YAML lint has the same 1740 pre-existing
error messages as the baseline, with no additions. Dependency audit reports only
the existing transitive NuGet.CommandLine 6.12.1 advisory, not a new Jint/Acornima
finding. Source-kit freshness tests compare planner/native-code hashes, catalog data
and original/reflected image pixels.

## Developer maintenance

From `Game/tools/urban-preview`, after changing the planner, reviewed art or native
renderer/runtime source:

```sh
npm run prepare-urban-runtime
npm run type-check
```

Then rebuild the game with `make.ps1 all`. The committed embedded kit lets normal
builds and players operate without Node; the Node tooling is only for maintaining it.

```sh
npm run runtime-test
npm run picker-test -- --runtime 3
npm run picker-test -- --runtime 16
```

The kit is a source-derived build artifact, not a library of pregenerated maps.
Its fingerprint is included in map YAML, so changes to source art or the rasterizer
participate in the native map UID.

## District and river update

The planner now creates district blocks and explicit residential parcels before
placing actors. Selected waterfront blocks have reserved open quay courts. Village
houses share street setbacks, with visible dirt access paths. Reinforced river and
asphalt/sidewalk extents follow planned urban blocks instead of fixed map insets.
The seed selects either diagonal river direction; reflection includes native water,
all occupied footprints, source-sized structural art, bridges, entrances and spawns.
See `urban-city-review-log.md` for native screenshots and remaining visual issues.

## Source-ground calibration

The long apartment and wooden hall now use reviewed wall-base geometry and 3×2
occupied cells (2×3 reflected). The hall's misplaced front-corner anchor is corrected
to its foundation centre in both catalog and source specification. No artwork is
resized or repainted. Mixed-width residential parcels accept only fitting assets,
and remaining free strips are protected passages. Other families still retain
provisional footprints. `npm run review-foundations` produces review overlays;
see `urban-city-review-log.md` for exact coordinates and current evidence.

## Street hierarchy and review parity

Road segments now have explicit endpoints and tiers. Compatible blocks join where
local streets end; village entrance facades face actual lanes. Civic and quay gardens
use existing native winter trees, with protected routes and no repainted/scaled art.
Residential interiors now use occupied plots and rendered alley access rather than
anonymous paved gaps. Motor-service buildings sit on approach roads rather than
formal civic squares.

The normal renderer now includes source road markings/wear. `npm run runtime-test`
compares every native ground sprite's decoded pixels with the reviewed 8P/12P
exports, in both river orientations. Native close-ups can be captured with:

```sh
npm run native-test -- --generated <diagnostic-map.oramap> --detail
```

Only a temporary camera variant changes; original production archives are untouched.

## Landscaped core

Whole supplied park, playground, planting, parking, service-yard and monument
motifs now occupy fitting urban bays, with shared connected lanes and protected
entrance/emergency routes. Residential court/plaza residual space uses reviewed
native paving rather than bare snow. Village terrain remains snowy. Landscape
sites retain native pixel scale and conservative compound collision; they do not
add parking/occupation gameplay. The real 8P/16P workflow was rerun.

The expanded trusted planner uses a fixed **256 MiB cumulative allocation cap**
after reducing temporary site objects. The old 128 MiB cap failed larger layouts;
all 2–16-player native planning tests now pass. Other execution bounds are unchanged.

## Flat landscape sites and connected alleys

The six landscape plinth side faces are now removed by reviewed binary masks;
their ground anchors reference the retained top surface. Building artwork is
unchanged. The planting strip's footprint is corrected to 2x3 (3x2 reflected).

Landscape accesses reuse connected house lanes. Residual urban bays become narrow
alley extensions or source-cut planted plots, including industrial blocks. Both
exporters draw real connected asphalt alley surfaces. Tests reject unassigned urban
cells and empty 3x3 squares masquerading as alleys. The six original landscape motifs
remain distinct from the one additional source-derived planting-bed detail.

## Waterfront depth and winter ground

The quay corridor is urban even outside building-block rectangles, avoiding dirt
patches at bridge approaches. Ground chunks now sort below the full map actor-depth
range; the former fixed -4096 offset let their water pixels occlude parts of quay faces.
Both native and TS exporters include matching abutments and deterministic snow masks
around cleared streets/alleys/promenades, without painting building source art.

Generated Urban maps now use **4501 (Water)** and 4500 (Clear/snow). Template 4501 is
an Urban-only alpha-masked copy of the existing water marker: its 314 overhanging pixels
are removed to prevent shoreline leaks. Shared template 1050 stays unchanged. Run
`npm run prepare-city-assets` before rebuilding fixtures/kit. Terrain assets, the
preparation script and tileset now participate in kit provenance. Native ground-pixel
parity currently covers 88 unique 8P and 124 unique 12P sprites.

Native close-ups and whole-city/outer-bank evidence are in `urban-city-review-log.md`.
These changes do not add winter roof variants or alter water collision/movement costs.

## Still unfinished

This completes the regular generation/access workflow, **not final city design**.
Final balance, broader long-match/performance acceptance and further visual sampling
remain open. Ordinary-house garrisons, AI occupation and bounded neighborhood bank
income are implemented. All 70 building grids have been screened; 31 have explicit
foundation envelopes, others retain conservative grids rather than invented rear walls. Native alley
round trips are constrained to real corridors, not allowed to detour around blocks.

Current measurements include a **15000-tick / ten-minute eight-bot segment**, with
504 unit kills and 75 occupied houses at the final sample. Peak working set was
3.31 GB; worst-window frame p95 56.16 ms under a 30-FPS cap. A 16-bot, 7500-tick
whole-city stress run completed and replayed, but reached about 3000 actors and
p95 115.34 ms; that maximum overview workload is not a stable-30-FPS certification. This is evidence, not performance/balance certification.

Native replay of that segment restored its embedded map in a fresh support directory
and matched all **240 sampled per-player economy/combat/win states**. The recorder
now shuts down gracefully after the screenshot finishes; interrupted recordings are
not accepted. See `urban-city-review-log.md` and the tooling README for commands.
Two live clients completed 3000 ticks with 30 identical sync/position snapshots,
including ordinary garrisons, objective income and evacuation. Cold 8P/16P save-load
checks restore an occupied house and active interior battle, then complete combat and
unload normally. Saved maps are retained as exact, hidden snapshots so quitting does
not remove the backing archive. See the review log for evidence and rejected trials.
The engine explicitly rejects connections once a game starts: reconnect is **not
supported**, not a passed Urban feature. Other replay scenarios, Internet matches and
completed-match balance still need separate acceptance.
