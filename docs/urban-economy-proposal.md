# Urban capacity and capture-income proposal — partially implemented

User wants a reason to take the city early, differentiated building capacities,
bank/oil priorities, a refinery, and an income target in residential districts.
Update 2026-12-02: residential income and per-player objective density are now
implemented locally; see `urban-commerce-art.md`. All income buildings prohibit
outward fire and retain internal combat. General capacity differentiation and the
controlled-housing bank bonus below remain proposals, NOT activated.

## Verified current rules

- Ordinary civilian garrisons: six occupants total; occupant primary/secondary
  weapons fire outward. No passive income. More slots directly increase potential
  firepower, not just shelter, so large capacities must be tested carefully.
- Income interiors: six defenders AND up to six hostile attackers (per-side cap),
  no outward garrison fire. Fixed four-second interior encounter. Income pauses
  while contested and ends when vacated. Bank/oil/refinery retain six slots per
  side; Konsum/supermarket/weekly market/market hall now have four per side and
  pay $10/5s when uncontested and occupied.
- Bank: $25 each 5 seconds ($300/min), plus $1 per tagged intact civilian neighbour
  within 6 cells, up to +$25 per payment ($600/min maximum). Neighbours must have
  >=50% health. IMPORTANT: the current bonus does NOT require occupation/control,
  and includes tagged non-income industry/village buildings as well as residences.
- Pumpjack: $20 / 5s ($240/min).
- Refinery: already implemented! $30 / 5s ($360/min). Compact refinery/powerhouse
  art variants represent the same objective role; they do not multiply income.
- Current density: one bank and one residential income objective per player;
  between one and two industrial income objectives per player. Even player counts
  have equal per-bank counts and base industrial mixes. Exact capture-time/economy
  fairness still needs match testing; counts alone do not prove it.

## Suggested first balance trial

Do not turn every home into an income building. Housing provides tactical cover;
a few clearly identifiable economic targets provide the reward for controlling it.

| Role | Proposed capacity | Proposed payment | Purpose |
|---|---:|---:|---|
| Small shed / small rural home | 2–3 total | None | Light cover, not a six-rifle pillbox |
| Medium house / row house | 4 total | None | Local street defence |
| Apartment building | 6 total | None | Main residential strongpoint |
| Large factory / institution | 8 total, provisional ceiling | None | Strongpoint; test outward DPS before approval |
| Bank | 6 per side | $25 / 5s + capped controlled-neighbour bonus | Central high-value objective |
| Pumpjack | 3 per side | $20 / 5s | Smaller industrial capture target |
| Refinery | 6 per side | $30 / 5s | Valuable industrial objective, already present |
| Residential Konsum / market | 4 per side | $10 / 5s ($120/min) | Modest early foothold in housing districts |

Capacity classification should be explicit by building role/family. Do NOT infer
room count from sprite pixel height, footprint alone, or decorative asset names.
Fire/police sites, playgrounds and decorative farm props remain non-garrisonable.
The differing normal-garrison / income-interior capacity semantics must be obvious
in tooltips, with attacker/defender counts separate.

### Why take housing early?

- Add a small, recognizable Konsum/market objective per riverbank for the first
  trial; place it in a comparable housing district on each side, not at a player's
  spawn and not by silently converting arbitrary existing homes.
- The first occupant starts the fixed income. Packing more troops inside improves
  defence only: no payment multiplied by troop count. This keeps opportunity cost
  clear and avoids rewarding parking the whole army for cash.
- Consider changing the bank bonus to +$2 per nearby occupied friendly residential
  building, capped at +$20 per payment. Preserve the >=50% health requirement.
  This is a REPLACEMENT for the existing intact-building bonus, not an additional
  uncapped bonus. Define friendly as same team/allied, then test team attribution.
- That gives adjacent housing military and economic purpose, without hundreds of
  passive payouts. A bank surrounded by empty buildings would pay only its base.
- No instant capture jackpot, global refinery multiplier or player-production
  discount in the first trial. Keep payments reversible and easy to understand.
  Contested objectives continue to pause payments; no passive ownership after exit.

## Decisions and measurements before activating

1. Confirm capacities/payment table and whether the bank should reward CONTROLLED
   housing rather than merely intact surrounding buildings. These are separate
   changes and should be tested separately, not bundled blindly with artwork.
2. Select recognizable residential-market artwork from the supplied source set;
   verify frontage, physical exit and map legend/tooltip rather than reusing a
   residential silhouette with an invisible money rule.
3. Measure earliest capture times from every start, staffing cost and cash advantage
   at 2/5/10 minutes; test 2P/4P and large teams. Existing mineral economy must remain
   useful and early occupation must not become an unrecoverable snowball.
4. Check infantry interior matchup/capacity cases (including 3-slot pumpjacks), full
   evacuation/reoccupation, bot target priorities and saves. Never alter casualty
   rules or flame/rocket strength just as a side effect of capacity tuning.
5. Benchmark occupied-building damage at 4/6/8 occupants versus infantry and vehicles
   and ensure that increasing capacity does not lock city streets permanently.

The courtyard-only pass did not activate this draft. The later user-authorized
commerce pass implements the residential $10/5s / four-per-side role, increased
per-player objective counts and explicit no-outward-fire income rules. It does NOT
implement controlled-neighbour bank bonuses or general garrison capacity changes.
