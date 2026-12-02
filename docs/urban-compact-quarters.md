# Compact Urban neighbourhoods, especially 2–4 players

Follow-up to the user's four-player screenshot: two dense industrial islands,
large empty village blocks, repeated cottages/shops and poor density transitions.

## Root cause and changes

In `tools/urban-preview/CityGenerator.ts`, the fixed 15-cell fringe classification
swallowed the main residential land on the smallest map dimensions. The quay-road
clearance could also remove the intermediate row, leaving a 12-cell-deep block
classified as village. Increasing decoration would not fix either issue.

- Classify the land inside the outer town street as residential instead of
  treating it as rural solely because its top lies inside a fixed margin.
- Split bank-road gaps exceeding eleven cells with paired connected streets.
  Keep the economic campus centre off the new street. The original crossings,
  player starts and resource allocations are retained; reserved player land is
  not converted into housing.
- Ordinary residential perimeter blocks without emergency stations use their
  former civic quarter for housing. Formal squares, waterfront civic parcels and
  exclusive emergency campuses remain. This avoids manufacturing another small
  town hall/monument compound in every new residential block.
- Select lower source silhouettes preferentially along the outer town frontage,
  without resizing/repainting any art. Existing family/nearby-repeat ranking and
  valid parcel dimensions still apply. This is a preference, not a guarantee that
  every edge building is low-rise.
- Give viable fringe blocks a village-lane form only where an actual bounding
  street exists. Thin strips remain open land. Individual village buildings still
  require an actual usable front-facing road and unobstructed entrance.
- Motor-service stations can search real, fitting fringe parcels on their own
  river bank if their old seven-cell search area is now assigned to housing.
  They are not silently omitted or inserted into protected residential parcels.

The accepted snow composition, narrow path kit, cottage slab repair and independent
park furniture were not changed. This is a planning improvement, not a claim that
all industrial ground outlines or all supplied building ground patches are repaired.

## Iteration and visual review

Initial native four-player view exposed repeated civic/monument compounds; changed
ordinary block land use rather than simply adding more scenery. Subsequent native
views show continuous residential quarters alongside the industrial districts,
with open parks, entrances and player approach land retained.

Final native runs (under the Windows temp directory):
- 4P seed1: `ymca-urban-acceptance-M8nZID`.
- 4P seed42: `ymca-urban-acceptance-H6lOfs` (opposite world reflection).
- 8P seed1: `ymca-urban-acceptance-IhALVo`.
- 12P seed42: `ymca-urban-acceptance-oeNA73`.

Actual final screenshots inspected:
`art-source/urban-warfare/generated/native/detail-urban-generated-{players}-{seed}-lab-city.png`.
The earlier 4P overview (`CvHYUz`) predates the final silhouette-ranking adjustment;
it demonstrates street/block structure, not the final individual asset selection.

## Regression and local installation

Added regression checks in `BankFairness.test.ts`: 2–4P each bank must contain real
housing, intermediate streets must split the former oversized block, added housing
must stay outside reserved start land, and ordinary housing blocks must not regain
unrequested civic compounds. Existing bank parity, access, source-family coverage,
vehicle parking and economic-objective checks were retained without relaxing them.

72 TS tests and type-check pass. Final 1,920-layout sweep passes. Native planner
matrix and narrow-parcel regressions pass; 3P/16P planner/export parity and 8P/12P
ground pixel parity pass (94/134 sprites). These checks are regression evidence,
not a certification of combat balance or artistic approval.

Rebuilt the embedded runtime kit and 2P/4P/8P/12P examples, preserving displaced
map packages. Final isolated and regular builds succeeded. Regular installation
was guarded by a fresh no-OpenRA-process check; no user game was stopped. Actual
installed 4P menu -> Generate -> lobby -> Start passed:
`ymca-ui-probes/urban-0rPZMe`. Protected Nod Conyard hash unchanged.

Logs: workspace `.tmp/urban-quartiers/`. No commit, push or deployment.
Generate a fresh map to see the new planning; old packages retain old layouts.
