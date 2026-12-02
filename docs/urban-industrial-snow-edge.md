# Industrial perimeter: remove paved frame, preserve the compound

User explicitly likes the industrial layout, but rejects the paving tongues and
outer enclosure/frame. Current request is to fix this before addressing outskirts
(farms, wooden huts and decreasing settlement density). Do not redesign the liked
industrial buildings or prematurely classify player-owned construction yards as
misplaced scenery.

## Root cause and targeted fix

The previous donor-blending restriction was insufficient: actual logical walkway
cells around outward-facing loading doors were still rendered as a paved outline.
Individual entrance cells outside their compound also received isolated yard pads.
These paths are legitimate circulation, but need not be fully paved.

`industrialSnowEdge` in `UrbanGroundGeometry.ts` recognizes the one-cell exterior
strip around an industrial parcel, excluding every occupied/planned parcel. Actual
road cells are explicitly retained by the caller. `GeneratedCityMap.ts` and the
matching C# `UrbanCityExporter.cs` now:
- keep exterior industrial circulation as traversable native snow;
- omit its isolated entrance pad and painted path overlay;
- retain the COMPLETE logical walk/access graph, native terrain and door locations;
- retain industrial interior paving, buildings, source foundations, quay and roads;
- leave paths inside other parcels, including village land, untouched.

This is a rendering change, not deletion of inconvenient access routes. No new
building placements, tree placements, art cuts, gameplay properties or density
changes were introduced. Source code in `CityGenerator.ts` is unchanged this pass.

## Validation / local install

- 86 TS tests/type-check pass. New regression checks the exterior strip, interior
  exclusion, adjacent residential land, nonindustrial parcels and real map cases.
- Native 2–16 planner and narrow-map income checks pass; 3P/16P TS/native exports
  identical. 8P/12P all 112/158 ground sprites match between renderers.
- Native industrial edge views reviewed on both reflections and a larger map:
  4P seed1 `(54,40)` `p6M1fg`, 4P seed42 `(10,40)` `MYUEat`,
  8P seed1 `(70,48)` `7TEq8B` (prefix `ymca-urban-acceptance-`).
  Existing bridge/service/declared entrance probes pass. This does not claim a new
  dedicated industrial-door movement test; their graph and terrain are unchanged.
- All six refreshed 2/4/8/12/16P packages have EXACTLY the same complete
  `urban-plan.json` data AND `map.bin` bytes as their latest archived public package.
  Evidence: workspace `.tmp/urban-industry-edge/layout-preservation.json`.
- Initial unit run caught stale embedded native-exporter provenance; rebuilt the
  runtime kit, rebuilt binaries and reran the complete suite successfully. No guard
  or parity assertion disabled.
- Prototype/current example packages refreshed; displaced packages archived.
- Guarded regular build: zero errors, 3964 existing warnings; fresh no-game-process
  check before installation, no user's game terminated. Actual installed 4P menu
  -> Generate -> lobby -> Start passed `urban-lalQpG`.
- Protected Nod Conyard hash unchanged. No commit/push/release/deployment.

Logs: workspace `.tmp/urban-industry-edge/`.
Views: `art-source/urban-warfare/generated/native/view-…-urban-generated-…-lab-city.png`.
New maps use the correction; existing embedded maps remain unchanged.

## Next requested scope

Outskirts are next, not implemented here: gradual transition from city blocks to
looser yard groups, wooden buildings and potentially farm compounds using reviewed
supplied art. Preserve the accepted industrial direction, current map/bridge sizing,
player building land and all genuine source details. Residential courtyard grouping
also remains separate unfinished design work; this perimeter correction does not
claim to have completed it.
