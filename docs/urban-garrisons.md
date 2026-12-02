# Urban maps and civilian garrisons — planning/code inventory

Status: **ordinary firing garrisons, income interiors, bot occupation and cold-save
recovery implemented and native-tested**. Normal Urban generation supports 2–16;
CLI review exports remain 8/12. Final balance and stress performance are not certified.

## Current implementation

**Latest evacuation correction:** [urban-exits-and-banks.md](urban-exits-and-banks.md).
The former test missed physical positioning after unloading. A new baseline test
reproduced infantry centred inside the house despite an assigned exit cell. The
registered engine fix preserves the free exit position, interrupts previous activity,
retries blocked Urban exits and nudges idle evacuees so the whole squad can leave.
Six-person native evacuation, blocked/unblocked exits without another click and
subsequent movement now pass. The real evacuation action remains visible even when
optional tooltip statistics are disabled.

- Map-local Urban Rifle/Flame/Rocket infantry can enter ordinary civilian buildings
  through AS Garrisoner/Garrisonable. Six occupants; only normal primary/secondary
  weapons, no mounted/bunker damage or range bonus. Fire/police service sites and
  landscape sites are excluded. Barracks artwork does not add a production building.
- Explicit Neutral -> entrant -> Neutral ownership, visible source-height roof flag,
  unchanged occupant owners, live counts and a real **Hausbesatzung raeumen** action.
  Allied entry follows AS behavior; the building owner unloads its house occupants.
  Hostile mixed occupation/interior assault remains specific to income buildings.
- Fully blocked exits retain occupants instead of spawning at an invalid subcell.
  `garrison-blocked-exit.patch` preserves this fix across engine preparation.
- Bank/oil occupants still do **not** fire outward. Existing six-per-side, fixed
  four-second encounter, weakest-first casualty and contested-payment rules remain.
- Bank base remains $25/5s; provisional configurable bonus is $1 per tagged,
  map-placed civilian building within 6c and >=50% health, capped at +$25. Player-built
  stock structures are untagged. Oil remains $20/$30. Alternate oil art replaces
  paired objectives rather than multiplying their count or income.
- Bots receive small supplementary recruitment weights for Urban infantry and use
  idle troops for civilian/objective occupation. Search is local and capped at two
  preflight paths per scan; no redundant AttackMove onto an occupied building cell.
- Saves preserve exact backing maps in a hidden `saved-generated` folder. Fresh-process
  8P/16P restoration retained ordinary occupants, both interior sides, actor identities,
  cash and the original combat deadline; the battle and evacuation then completed.

Evidence: `native-test -- --occupation`, `save-load-test`, two live clients with 30
matching sync samples, and 8-/16-bot recordings with matching native replays. See
`urban-city-review-log.md` for exact scope, timings, failures corrected and limitations.
The underlying engine does not support reconnect after game start.

## Original income prototype (historical; bank bonus and ordinary houses superseded above)

Map-local bank, pumpjack and refinery actors use `UrbanIncomeBuilding`; infantry
uses the separate `UrbanInfantry` eligibility/strength trait. Existing Cargo and
AS garrisons are unchanged: their allied entry/unload behavior is not reused for
mixed hostile occupation. All urban buildings have `UrbanBuildingDetails`, feeding
both hover information and the live selection panel. Mouse bounds now come from
WithSpriteBody at native sprite size, rather than incorrectly treating pixel sizes
as world distances; selection decorations mark the selected building. The panel updates while
selected and offers a real synchronized **Eigene Besatzung raeumen** command for
the viewer's own occupants, including attackers inside an enemy-owned building.
Residential/village buildings explicitly say **Nicht besetzbar**.

Controls in `[DEV] Soviet Winter City`: select the supplied urban infantry and
right-click an income building to enter/assault. Ctrl-force-attack retains normal
external attacks. Click a building for type, owner, capacity, income/status and
remaining combat time. The public bank starts with two enemy rifle defenders;
the oil buildings start empty. The supplied squad contains rifle, flame and rocket
variants; the separate conscript used in bridge testing is also eligible.

Prototype rules (configurable, not final approved balance):

- Six occupants per side; at most one defending player and one hostile player.
  Another allied owner and a third faction cannot join this first version.
- Rifle strength 1, flame strength 3, rocket strength 0. Zero-strength troops may
  occupy empty/friendly buildings or reinforce their own side in an existing
  encounter, but cannot initiate a hostile assault.
- First hostile entry starts **one 4000 ms encounter**, rounded to simulation ticks.
  Later arrivals join without resetting the deadline. Defender retains ownership
  and income is paused. Last attacker withdrawing cancels combat; last defender
  withdrawing transfers occupation to the surviving attackers.
- At the deadline, equal total strengths eliminate both groups. Otherwise the
  losing side is eliminated, and the stronger side loses
  `floor(winnerCount * loserStrength / winnerStrength)`, capped at `winnerCount - 1`.
  Casualties are selected weakest-first, then by stable actor ID. Both casualty
  sets are calculated before removing anyone; there are no repeated rounds.
- Interior casualties are disposed without stock death explosions/spawn effects.
  **Interior kill credit/experience/statistics are not implemented yet.**
- Occupied buildings pay every 5000 ms: pumpjack $20, refinery $30, bank $25.
  The bank currently uses flat income, **not** a neighborhood multiplier. A changed
  garrison starts a fresh payment interval; no stored contested payout is released.
- Last exit restores Neutral and stops income. Units leave at available native
  adjacent subcells. Blocked evacuation remains pending and retries without
  discarding units. A destroyed/disposed building removes all occupants.
- Occupants are removed from world simulation while inside. No outward attack or
  attacking-cargo trait is attached. An occupied-only player-palette flag overlay
  is configured; building art itself remains unchanged.

Validation: 375 Modular.Tests pass, including ten combat-math tests; twenty urban
TypeScript tests pass. `native-test -- --occupation` exercises actual entry orders,
income, the fixed deadline, late arrival, ties, zero-strength eligibility, capacity,
attacker cancellation, destruction cleanup, sprite-sized mouse bounds, panel change
to `2 / 6` without reselecting, the real evacuation UI button and refresh to `0 / 6`, alongside both bridge return routes. `picker-test --
--gameplay` enters through the real chooser/lobby and checks the public map's two
enemy bank occupants with all diagnostic automation absent. Evidence:
`art-source/urban-warfare/native-review/occupation-acceptance.json`,
`occupation-city.png`, `picker-acceptance.json`, `urban-public-city.png`.
The local `make.ps1 all` build succeeds (existing warnings remain). Global YAML
lint still has the same 1740 errors as its minimal baseline, with no new messages.

Still unvalidated: multiplayer/reconnect/save-load behavior, fully blocked-exit
fixtures, third-party diplomacy changes, every entrance/footprint, combat balance
and AI use. This does not make the static map a procedural generator or a complete
skirmish scenario.

## Requested behavior

- Neutral civilian buildings can hold infantry.
- Occupation shows a flag in the occupying player's color; the building itself need
  not be recolored. This is distinct from the open building-remap work.
- Occupants fire from the building, optionally with a bonus weaker than a bunker.
  The bonus is tentative; no damage/range/capacity numbers have been approved.
- When the last occupant leaves, the building returns to neutral and the flag goes
  away. Empty/dead/ejected occupancy transitions must not leave permanent ownership.

## Urban oil objectives — non-firing occupation

User explicitly requests infantry-stationing capture for both urban oil derricks
and refineries. Occupants must not fire out. Keep these variants separate from
ordinary firing civilian garrisons and existing stock oil-building capture rules.
Reuse the occupancy/ownership path where appropriate, but do not attach
AttackOpenTopped or inherit attacking-cargo behavior. User confirmed: when the last
occupant leaves, the building returns to Neutral and income stops. Capacity and
exact economic effects remain unspecified. Test that no occupant weapon fires,
including mounted/anti-air armaments.

### Interior combat — confirmed initial scope and design direction

- Initially only income buildings, not ordinary residential civilian garrisons.
- Infantry has an explicit interior-combat eligibility trait and combat strength.
- Hostile infantry can contest an occupied income building. User clarification:
  the entire interior encounter must be decided after four seconds, not recurring
  four-second rounds. Combat values determine casualties on both sides and the
  surviving faction takes ownership.
- Short-range assault infantry, especially flamethrowers, gets high interior
  strength; rocket infantry gets zero. Interior strength is separate from normal
  weapon damage, range, splash and mounted armaments.
- The proposed initial assault flow was accepted: defender ownership remains while
  contested, income pauses, defenders can evacuate and attackers can abort.
- Final balance still needs review; the provisional implementation above now defines how strength translates into
  casualties within the fixed four-second encounter, simultaneous resolution/ties,
  casualty selection, late arrivals, retreat and zero-strength-only encounters. Do not silently assume that zero strength means
  ineligible to enter, occupy or capture an empty building.
- The prototype above implements this income-building flow; ordinary firing garrisons remain design-only.

### Proposed civilian income building

A bank/financial center could provide a civilian-district income objective using
this same occupation/interior-combat system. User suggests income dependent on
nearby intact buildings. Radius, qualifying buildings, damage threshold, ownership
filters, income cap and recomputation rules remain open. This is a proposal, not
an approved formula; avoid enabling income farming through arbitrary player-built
structures without an explicit policy.

New supplied sources on this workstation:
`D:/SharedShitzens/src/openRA/retrodiffusion/city und village/`
- `oil_pump-1248509979-0.png`
- `oil_refinery-1902554294-0.png`

Both were visually reviewed: they are compound scenes with fences, vehicles and
other surrounding objects, not clean isolated runtime actors. The refinery scene
also has edge-clipped equipment. Preserve originals, assess coherent usable cuts
and do not invent hidden/clipped parts. No runtime integration is claimed.

## Existing code

The AS assembly is already loaded by `mods/ca/mod.yaml`.

- `engine/OpenRA.Mods.AS/Traits/Garrisonable.cs`: typed occupancy, capacity, entry,
  unloading, loaded conditions, exit/entered events and ejection settings.
- `engine/OpenRA.Mods.AS/Traits/Garrisoner.cs`: infantry entry orders, relationship
  checks and general/per-building conditions while garrisoned.
- `engine/OpenRA.Mods.AS/Traits/ChangeOwnerOnGarrisoner.cs`: first entry can transfer
  the building to the entrant; last exit restores the remembered original owner.
  For an initially neutral civilian building this is the desired neutral return.
  This depends on configuring relationships correctly: the entry handler skips an
  original owner already allied with the entrant. External owner changes also
  update the remembered owner, so arbitrary capture must not be enabled blindly.
- `engine/OpenRA.Mods.AS/Traits/Attack/AttackOpenTopped.cs`: fires actual occupant
  armaments from configured ports; supports both Cargo/Passenger and
  Garrisonable/Garrisoner event paths.
- `engine/OpenRA.Mods.Common/Traits/Render/WithIdleOverlay.cs`: conditional sprite
  overlay with player palette support, suitable for an occupied-only remapped flag.
  Existing flag sequences (`flagfly.shp`, `ctflag.shp`) were the original candidates;
  the income-building prototype now uses the existing `ctflag` idle sequence.

Current China/Soviet bunkers (`chbunker`, `NKOREA_BUNKER`) use **Cargo** plus
`^AttackingCargo`/`AttackOpenTopped`, not the temporary-neutral Garrisonable ownership
path. Existing infantry already have many `mounted`/`mountedaa` armaments. Those
are useful references, but may use stronger bunker/elite weapons; do not copy them
unchanged while describing the urban bonus as weaker. A dedicated urban condition,
armament selection or modifier policy must be designed and checked across factions.

## Remaining integration

1. Preserve supplied originals; create cutouts, appropriate footprints/ground
   registration, health/selection geometry and per-building entrance/exit locations.
2. Define a shared civilian-garrison actor template and enable Garrisoner on the
   intended infantry types. Do not disturb existing transport/bunker boarding.
3. Connect temporary ownership, occupation condition, flag palette/anchor and firing
   ports to the actual art. Define allowed occupants/capacity and any modest bonus.
4. Test neutral -> occupied -> neutral, first/last entrant, allies/enemies, occupied
   building targeting, blocked exits, occupant loss and building destruction.
   Explicitly review `OwnerChangedAffectsGarrisoners` so allied infantry are not
   silently transferred to another player. Prevent unintended selling/permanent
   capture. Reuse stock mechanisms where correct rather than assuming all edge
   cases already match the desired design.
5. Integrate civilian groups into urban maps with usable streets and entrances;
   preserve starts, resources and path access. Add bot use afterward if desired
   (`LoadGarrisonerBotModuleCA` already exists).

Backlog clarification: building remap colors remain open. Scrin building
visual differentiation is closed for now; Archipelago/long-term playtests are not
backlog items. See `building-followup-pending.md` for the current summary.
