# Building evacuation and rural/canal transitions

Follow-up to `urban-ground-finish.md`. User reported being unable to get infantry
out of an occupied building, and requested fixes for the shown rural-road/farm and
quay-to-natural-bank transitions.

## Reproduced evacuation bug and correction

The original AS unloader chose a valid exit/subcell and called `SetPosition`, but
then reset `CenterPosition` to the building centre without an emergence movement.
The unit existed in the world with a logical exit cell but remained visually and
physically centred inside the building. Our old test only checked world membership,
ownership and occupant count and therefore missed this.

- New baseline native assertion FAILED at exactly this physical-position mismatch:
  `ymca-urban-acceptance-3RTED2`. No speculative attribution to player controls.
- Keep the position established by `SetPosition`; do not reset it to the building.
- An immediate `Unload` cancels the previous activity instead of waiting behind it.
- `RetryBlockedUnload` defaults false for legacy garrisons. Urban civilian template
  opts in, retaining a pending command and occupants while exits are blocked.
- A six-occupant test exposed a second issue: the first idle evacuees could occupy
  the only free exit and trap the remaining squad. The AS unloader now uses the
  existing cargo-style blocker notification/nudge and a bounded retry delay.
- The evacuation action remains visible even if optional selection-tooltip
  statistics are disabled. Income-building evacuation still uses its existing
  player-scoped command, including one's attackers inside an enemy-owned objective.
- Engine changes are persisted in registered `urban-garrison-exit-control.patch`,
  AFTER `garrison-blocked-exit.patch`. Older-patch reverse detection remains valid.
  This is a targeted legacy AS unload correction, not a balance/multiplier change.

Controls: select the occupied ordinary building and use **Hausbesatzung raeumen**
(or its normal unload/deploy command). Income objectives offer **Eigene Besatzung
raeumen**. Pending evacuation can wait for genuinely blocked exits; it does not
teleport through walls or discard occupants.

### Native regression scope

`UrbanOccupationProbe` now fills the house with six real entrants, fires an occupant
weapon, queues a persistent activity, disables optional tooltip statistics, uses
the real button action/order, blocks ALL exit cells, then removes the blockers
WITHOUT a second click. All six emerge, ownership returns to Neutral, their actual
positions lie outside the building, and a representative unit reaches a new move
order destination. Reoccupation and destruction cleanup also pass.

The position check waits for short nudge movement to settle: interpolated centre
and logical destination can legitimately differ while walking. The initial
six-unit run exposed the real blocker problem; the next check caught this moving
state, not another stranded unit. Final native run: `ymca-urban-acceptance-MEe7Ez`,
`COMPLETE`. This drives the actual button action; it is not a physical mouse-input
or long-match/network acceptance claim. Existing income/contested evacuation cases
also run in the same fixture.

## Ground/shore follow-up

- Earth roads retain worn donor pixels in the two wheel lanes; the rest uses native
  dirt, avoiding a striped/planked donor over the whole carriageway.
- A second original dirt diamond adds source-native surface variation. Farm paths
  have varied width and quarter-circle turns within existing walkable corridors.
- Natural banks now have a narrow irregular exposed-earth/snow margin. An initial
  broad brown ribbon was visually rejected and narrowed before installation.
- Quay-end paving yields to snow/earth near the existing masonry ends instead of
  leaving an isolated paved tongue. Interior quays/bridge circulation remain.
  No new masonry artwork or building source edits are claimed.
- Logical river, navigation, building layout, resources, starts and roads unchanged.
  All six complete plan hashes match the preceding pass exactly. Only ground art
  and the explicit civilian garrison retry rule change in generated packages.

## Validation / installation

- 97 TS tests/type-check; 30 Python Urban tests; 1,920 planner cases pass.
  New tests cover rounded connected path bends, shore limits, quay-end treatment
  and patch reverse/reapply persistence (including preceding-patch detection).
- Native 2–16 planner and narrow-map cases pass at unchanged 256 MiB budget.
  3P/16P exports identical; 8P/12P all 130/176 ground sprites match pixel-for-pixel.
- Native art views inspected: initial bank `vHtAfF` (rejected ribbon), narrowed
  left/right ends `qtCpbx`/`f5hpdo`, farm-road context `7OeFu3`, final left end
  `xpdzVu` and reflected 8P path/road context `qjHOS2`.
- Standard examples, eight extra review seeds, prototype and runtime kit refreshed
  with archival retention. Protected Nod Conyard hash unchanged; supplied art intact.
- Guarded regular build: zero errors, 3964 existing warnings; no game stopped.
  Installed AS and CA DLL hashes EXACTLY match the isolated six-unit-tested build.
  Installed menu/start `urban-FQEUUX`; direct debug starter 4P42 CheckOnly passes.
- Logs: workspace `.tmp/urban-exits-and-banks/`. A combined tool timeout occurred
  after its individual run completed; `exit-final.log` contains PASS, and no OpenRA
  process remained. Final six-unit acceptance is the later `MEe7Ez` run above.
- No commit/push/release. Restart with the installed build; fresh maps include the
  retry opt-in and updated art. Historical packages are not overwritten. The AS
  position/order bug fix also affects existing AS garrisons loaded by this engine;
  historical replay simulation parity across this engine change is not certified.
