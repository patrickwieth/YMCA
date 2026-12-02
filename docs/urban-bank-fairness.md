# Paired Urban river-bank planning — 2026-11-30

User screenshot showed dense garrison/industrial cover on one bank and enormous
open civic surfaces on the other. Equal starting resources and successful path
checks did not establish comparable fighting conditions. This work addresses
that planning asymmetry, not the separately reported bridge-keeper cut/snow art.

## Causes found and changed

- Small maps previously placed BOTH service campuses and their single central
  civic square on the same seed-selected bank. Now one service campus is assigned
  to each bank (fire/police); larger maps retain both services on each bank. Civic
  centres are selected on both banks, or neither where a tiny map lacks space.
- Street rows were rolled independently on the banks. Now their spacing and local
  street extents are paired across the river. Corresponding blocks retain the same
  district, dimensions and form. The two industrial objective districts use the
  same lateral position; fringe-annex tie breaking is paired too.
- Sub-block choices use a canonical paired-block key rather than unrelated block
  indices. Far-bank land-use rectangles reflect their counterpart; quay parks
  already handled the waterfront explicitly and are NOT reflected a second time.
  A regression test caught and fixed that double-reflection during this pass.
- Industrial first-use placement previously ran globally: the first bank received
  dense family-coverage placement, the other mostly the coarser fallback grid.
  Both banks now get the same placement opportunity. Ordinary source selection
  counts/community quotas and block-local random streams are bank-aware.
- Garages face corresponding side streets, so existing art can be used without
  inventing rear facades. Parking lateral offsets are paired; world reflection
  still exercises both visible source orientations. Two driveway lanes remain clear.
- Frontage parcels prefer two-cell runs, with remaining three-cell end plots kept
  for wide source buildings. Thin village fringe cells are only used where a real
  side-facing street exists, not by forcing U-shaped access around house backs.

The goal is comparable functional structure, not a guarantee that every decorative
sprite or building family is identical. No weapon, income rate, army size, starting
resource quantity or map-size changes. Existing odd player counts/unequal team
headcounts are retained; this is not a claim to make a 3-v-2 match inherently fair.

## Checks and actual views

- New `BankFairness.test.ts`: 2–16 players / 32 seeds each; corresponding district
  rectangles/forms, paired street extents, balanced service-site counts, civic-site
  parity and one refinery/pumpjack objective on each bank. Even-player paired start
  positions have geometric bridge-approach distances within one existing edge cell.
  This is NOT a proof of identical tactical shortest paths or firing cover.
- 1,920 additional generation cases passed; native planner 2–16 and signed-seed
  regressions passed. All 67 TS tests pass and type-check passes.
- Density/family tests were updated deliberately: >=100 instead of >100 buildings
  in the reviewed larger cases; community quota checked per bank; effective sprite
  reflection includes world reflection. Paired neighborhoods may repeat a suitable
  family on both banks rather than meet the old 80% per-map showroom quota (70%
  floor; all source families still required across seeds).
- Native/review ground parity: 87 chunks for 8P seed1, 122 for 12P seed42.
- Native small-city view: `ymca-urban-acceptance-OTBBUD`,
  `generated/native/detail-urban-generated-2-00000007-lab-city.png`.
- Native 8P view: `ymca-urban-acceptance-usQ6hh`,
  `generated/native/detail-urban-generated-8-00000001-lab-city.png`.
  Both include the actual bridge/driveway/access movement fixtures.
- Example building totals per bank: old 2P seed7 was 51/30; current is 39/39.
  Current 8P seed1 is 64/63; 12P seed42 is 119/116. These illustrate the removed
  systematic bias; counts alone do NOT certify tactical balance. Other seeds
  retain local differences and need match-level assessment.
- CLI review export now accepts 2–16 players instead of only 8/12, so small-map
  asymmetries can be inspected with the same native diagnostic path. Added the
  2P seed7 public/lab example locally; historical packages/UIDs are retained.
- Installed locally after confirming no OpenRA process was running. No game stop,
  commit, push or release. Existing compiler warnings remain.

Workspace evidence: `.tmp/urban-fairness/` contains the before/after planning
experiments, final sweep, test/build logs and native runs. Only final code is in
use; failed intermediate experiments are not claimed as acceptance.

## Still open

The user's bridge-keeper complaint is confirmed as a source-cut/ground-placement
review item: the source house is part of a bridge scene, not an already isolated
land building. Its art has NOT been corrected by this fairness change. Snow
integration and the harsh rural/urban surface transitions also remain open.
Do not describe generation checks or this paired planning as completion of those
visual repairs, nor as full-match competitive balance approval.
