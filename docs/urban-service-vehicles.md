# Emergency-service parking — 2026-11-30

**Superseding visual correction:** user rejected vehicle size and the bus camera.
See `urban-visual-corrections.md`: Scale 0.5, bus excluded, two police sedans until
a correctly projected replacement is supplied. The original implementation below
is history, not approval of the rejected size/bus.

User requested the newly supplied smaller fire engine and the police vehicles to
be parked at their respective stations. Implemented locally in Game/isometric;
no commit, push, release or deployment.

## Artwork

Reviewed binary silhouette cuts in `art-source/urban-warfare/source-cuts-batch30.json`:

| Actor art | Supplied original (128x128) | Ground anchor in original |
| --- | --- | --- |
| `urban-service-fire-engine` | `__Isometric_pixel_ar...-2044228685-0.png` | 64,87 |
| `urban-service-police-car` | `__A_late_Soviet_boxy...-28458656-0.png` | 65,90 |
| `urban-service-police-van` | `__A_compact_late_Sov...-882720105-0.png` | 64,103 |

Byte-identical originals copied to `mods/ca/bits/misc/buildings/` and SHA256-pinned
in `source-hashes.json`. Earlier larger fire-engine art remains unchanged and is
not substituted for the selected smaller version. No scaling/repainting/generated
replacement pixels. Scene ground, fences, buildings and crates are masked away;
vehicle mechanisms, mirrors, beacons and wheels retained. Both isometric axes use
horizontal reflection, including the ground anchor.

`python tools/prepare_urban_service_vehicles.py` rebuilds only batch30, retaining
all other cuts/catalog records. Review: `art-source/urban-warfare/service-vehicles/cutout-review.png`.

## Placement and runtime

- Two fire engines per fire station; one sedan and one van per police station.
- Dedicated service-vehicle category; never included in the random civilian-car pool.
- Two separated parking cells beside the building/forecourt. Both full driveway
  lanes and their street connections remain empty. Vehicles face the street approach.
- First visual pass had overly close tandem trucks. Final parking centers have
  at least two cells of separation; actual native views reviewed again afterward.
- Parking is reserved before entrance routing, preventing paths being routed under
  parked vehicles. The station and its parking remain within its exclusive civic parcel.
- On tiny maps, larger service parcels retain separate bank and industrial parcels.
  Required paired refinery/pumpjack income objectives are not removed for parking.
  Provisional plaza cells may become service parking during land-use subdivision;
  real exits, other occupied sites, spawns/resources and roads remain protected.
- Native and TS exporters bind the exact supplied cuts and reflected variants.
  Parked vehicles are neutral, stationary, one-cell occupying props, not playable
  emergency units. No new weapons, movement orders or income effects.
- Updated public/review 8P seed1 and 12P seed42 packages; displaced historical
  layouts retained. Existing saves/maps do not silently acquire new vehicles.

## Checks and actual visual review

- 32 planner/neighborhood/service-parking tests passed, including all player counts
  2–16 and boundary seeds. Tests assert correct roles, two vehicles per site,
  orientation, separation, exclusive parcel membership and empty entrance routes.
- 13 Python source-pixel/path tests passed; original source hashes and visible
  output pixels are checked. TS type-check passed.
- Full TS suite: 64/65. The old static-prototype catalog-hash freshness test is
  still stale; this is not presented as a wholly green suite.
- Native planner 2–16 passed; 3P/16P deterministic exports matched TS.
  All 88/125 ground chunks of the reviewed 8P/12P maps matched native raster output.
- Final native fire-station view/movement: `ymca-urban-acceptance-wvkAcE`.
- Final native police-station view/movement: `ymca-urban-acceptance-L5g8tg`.
  Images under `art-source/urban-warfare/generated/native/`, named
  `focus-soviet-civic-fire-station-b-urban-generated-8-00000001-lab-city.png` and
  `focus-soviet-civic-police-station-urban-generated-12-0000002a-lab-city.png`.
  Inspected separation, original-pixel silhouettes and placement beside the buildings.
- Isolated build/test first. Updated local `engine/bin` only after confirming no
  OpenRA process was active; no user's game stopped. Existing build warnings remain.
- Protected Nod Conyard hash unchanged. Broader Urban plinth/interior-access,
  performance and balance work remains separate.
