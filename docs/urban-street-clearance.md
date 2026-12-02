# Building bases clear driving lanes; ground-edge finish

2026-12-02. User accepts the city structure and asks for targeted corrections:
buildings may sit close to roads and shorten sidewalks, but must not stand on the
carriageway. Finish conspicuous ground transitions without redesigning the town.
A later message authorizes commit/push of the completed work, NOT release/deployment.

## Placement fix

Logical occupied cells alone did not enclose all visible stairs/plinths/wall bases.
`tools/prepare_urban_street_clearance.py --register` records native lower support
contours for all 77 building cuts, supplemented by existing reviewed foundation
corners (hidden rear corners remain inferred). Source-ground anchors project these
into canonical isometric coordinates. Source pixels and dimensions are unchanged.

- `road_ground_bounds` is a conservative support envelope, NOT a roof bounding box.
- Include actual engine footprint-centre offset and swap axes on sprite reflection.
- Reject candidates whose support envelope intersects the driving strip: arterial
  half-width .42, local .29, approach conservatively .36, plus a small pixel margin.
- The .62 sidewalk band is intentionally NOT excluded: sidewalks may narrow.
- Spatially indexed street rows/columns keep placement bounded; all generated
  building types, including services, income sites and rural homes, use the rule.
- Existing logical footprints, art scale, entrances/exit mechanics and economy rules
  are not rewritten. Unsuitable placements are retried instead of clipping sprites,
  deleting real steps, shrinking originals or painting road over a building.
- Measured source overlays reviewed on all seven `street-clearance/supports-*.png`
  sheets. `supports.json` pins derivative hashes and the exact measured contours.
- Re-run the clearance preparer AFTER any source-art/catalog rebuild and BEFORE
  runtime-kit/map generation. The regression test rejects stale/missing calibration.

## Ground correction

Both TS and native exporters now use rounded distance at urban street endpoints,
not only rural ones. Nearby-cell eligibility includes the full shoulder cap; for
coincident segments the longer road wins, so a short bridge record does not truncate
a through-road. Logical streets and main approaches remain unchanged.

Paving/snow boundaries expose actual underlying terrain snow instead of compositing
a differently lit snow sample. Water concealment, quay circulation, bridges, cleared
service driveways and formal forecourts remain protected. Interior accumulation is
retained. A regression caught transparent samples at formal service forecourts; the
final mask explicitly excludes those cells rather than weakening the test.

## Validation and preservation

- 1,920-case sweep checks source support envelopes against driving lanes as well
  as access, income quotas and excluded art. No visual-support/road intersections.
- Tests cover sidewalk permission vs carriageway rejection, mirrored support
  coordinates, source calibration/provenance and independent flood-fill parity.
- Six standard plans preserve streets, blocks, starts, resources and river geometry
  versus archived pre-clearance plans. Building/prop positions may change where the
  new road rule requires another placement; this is intentional.
- Native image checks: government hall 8P1 `WsfPlh`, columned hall 12P42 `n9xT6u`
  and `4wqGsx`, left edge 4P42 `wVv5FQ`, police forecourt 8P1 `7HXBjz`, opposite
  canal end 4P42 `4R1Ghx`. Both reflections and prominent entrance steps inspected.
- Native generated occupation acceptance `Ze7CMl`, repeated with canonical
  committed-input bytes as `AYMyQC`: ordinary six-person evacuation
  and actual movement away, new-market interior fight/capture/payment/evacuation.
  Income actors still have NO outward fire.
- Native 2–16 planner and export/pixel parity checked; extra 16P seeds
  0/1/7/42/3189639203 pass. 256 MiB budget unchanged.
- Early additional 16P cases exceeded cumulative allocation. Fixed without removing
  checks: cached both footprint orientations and zone references, tested physical
  clearance before allocating failed footprints, indexed immutable adjacency, used
  bounded typed-array reachability and removed per-step callback allocation from
  local path pruning. Independent string-key BFS matches the validator. Six complete
  plans are unchanged by these allocation fixes. Temporary profiling was removed.
- Two later test failures were stale generated-package provenance after those pure
  allocation changes; regenerate packages, do NOT disable dependency verification.
- Final checks: 104 TS tests/type-check and 33 Python Urban tests pass. Canonical
  package provenance refreshed after allocation changes. Net6/netstandard2.1 API
  builds checked. The latter uses an
  isolated source copy and the Mono reference target, not actual Mono execution.
- Modular.Tests: 382 passed; TournamentBot.Tests: 96 passed.

Final guarded installation: menu/start `urban-TyHQf7`; direct 4P42 debug starter
CheckOnly passes. No running game stopped.

Evidence: workspace `.tmp/urban-street-clearance/`. No supplied originals, protected
Nod Conyard or production/release worktrees modified. Historical generated packages
and unrelated art studies retained locally. Fresh maps required; no competitive
balance, long-match performance or multiplayer certification is implied.

## Commit scope

Commit the active Game/isometric code, tests, registered engine patch, required art
sources/derivatives, runtime kit, current map fixtures and relevant review evidence.
Exclude the explicitly protected `mods/ca/bits/nod/buildings/conyard.png`, local
`.art-validation` support/content copies, Python caches, generated-map archive
copies and unrelated old modeling experiments. These are retained, not deleted.
Hashed Urban JSON inputs are canonical LF, including nested metadata. Python
preparers explicitly write UTF-8/LF, and fixtures are regenerated against those
bytes so index normalization cannot invalidate provenance in a fresh checkout.

Push triggers CI only: packaging requires a tag and both deployment workflows are
manual-only at this revision. No release/tag/deployment is authorized here.
