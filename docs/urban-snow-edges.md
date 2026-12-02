# Snow side-edge follow-up

User approved the middle of the snow treatment, rejected the left/right areas,
and requested further autonomous native iterations. This pass preserves the
interior patch field and approved path donor graphics; it changes the transition
at existing hardscape/unpaved boundaries.

## Kept

- A signed, world-space boundary contour replaces the one-sided forced-white rim.
  Snow can extend into paving, and neighboring paving/soil can extend a short
  distance into the snow. It is not a fixed rectangular plot cutout.
- Exposed ground comes only from an actual adjacent constructed surface or road
  shoulder. Rounded rectangle distance handles corner joins; extension is bounded
  to less than half a cell. No random disconnected dirt spots are added to parks.
- The patch calculation away from boundaries is unchanged (explicit regression).
  Water, bridge shoulders, circulation paths and vehicle access retain protection.
- TS review exports and the native C# rasterizer implement the same composition.

## Rejected during visual iteration

Additional thawed soil directly around park footpaths made a brown outline, even
when made intermittent. Removed the entire experimental path-margin function and
its rendering branch, not merely its tests or screenshots. Narrow source paths
are left alone. Do not mistake intermediate screenshots for the final version.

## Actual review and checks

Inspected native central, opposite-bank and village views while iterating. Final
post-removal views:
- 12P seed42 central/side edges: `ymca-urban-acceptance-QjNrxg`,
  `generated/native/detail-urban-generated-12-0000002a-lab-city.png`.
- 8P seed1 opposite-bank parks/fringe: `ymca-urban-acceptance-WAZkRo`,
  `generated/native/view-32-48-urban-generated-8-00000001-lab-city.png`.
Earlier same-treatment left-bank view: `EeyHu7` (before the subsequently rejected
park-margin experiment). Small-map village/shore review: `ZLwsc2`.

69 TS tests pass, type-check passed, native runtime matrix/parity passed. 91 8P
and 132 12P ground chunks match TS/native pixels. Tests are regression evidence,
not proof of aesthetic approval. Logs: workspace `.tmp/urban-snow-edges/`.

The game had exited by the final process check. Installed the current regular
engine without stopping any game; fresh **Tactical > Urban > 8 players > Generate
> lobby > Start** passed (`ymca-ui-probes/urban-J3dIRM`). This supersedes the pending
installation note from the preceding snow pass. New maps are required; historical
packages are retained. Protected Conyard hash unchanged. No commit/push/release.

Scope remains ground integration. The bridge-keeper source-cut repair and other
previously documented supplied-art issues are not claimed fixed by snow masks.
