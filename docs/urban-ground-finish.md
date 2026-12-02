# Rural ground without the snow-colour veil; finished asphalt perimeter

User rejected the transparent-looking farm-earth veil and showed cyan triangles at
track tips. Also requested more asphalt variation and a finished outer city edge.
This supersedes the visual treatment in `urban-four-sided-farms.md`, not its farm
placement. Keep all four suitable sides and the accepted straight urban outline.

## Rendering changes

- Rural land and the exterior asphalt shoulder now choose between opaque source
  ground pixels and holes exposing the ACTUAL native snow. Coverage controls broken
  snow tongues/islands, not a broad RGB interpolation with a painted snow swatch.
  This removes the veil and the cyan snow-colour triangles in reviewed rural views.
- Farm earth uses the full first 128x64 native dirt diamond from `dirt_a_base.png`,
  not the road's striped wheel-rut donor across the whole court. Its sparse 1–3px
  transparent outline samples the reviewed opaque interior instead. Original source
  pixels/density retained; no resampling, original overwrite or background matte.
  Actual courtyard circulation retains worn-road details. Working courts are mostly
  exposed earth with snow remnants; minor trails still peter out via snow coverage.
- The main farm approach stays more exposed so binary coverage does not break it
  into disconnected dashes. Logical access/pathfinding never changes.
- Asphalt has seeded irregular darker wear/repair areas using an existing darker
  tone cut at (139,100) from its SAME bridge-road donor, not synthetic RGB noise.
  Existing crack artwork appears irregularly along all urban streets, replacing the
  previous every-third-cell stamping on only avenue/crossing streets.
- Exterior shoulders use continuous world-space snow contours. Interior courtyard
  street margins are not treated as the outer city boundary. Removed detached dirt
  slivers caused by extending a rural dirt donor beside an urban asphalt street.
- Preserve the previous interior hardscape and river-bank treatment. An initial
  overly broad binary-mask iteration exposed the wider logical water footprint and
  changed interior edges; this was spotted in native review and corrected BEFORE
  installation. Snow over logical water still conceals that footprint as before.

## Validation

- 95 TS tests/type-check pass; 27 Python Urban tests; 1,920 planner cases pass.
  New tests cover monotonic binary snow coverage and non-repeating asphalt/shoulder
  variation without clearing the road centre. Updated the main farm path range to
  its deliberately lower snow coverage; no access assertion removed.
- Native 2–16 planner and narrow-map regressions pass within unchanged 256 MiB.
  Native/TS 3P/16P exports identical. All 131/177 ground sprites match in 8P/12P.
- Planner code/metadata/gameplay unchanged. Six complete plans match archived plans
  exactly; comparison records in workspace `.tmp/urban-ground-finish/preservation.json`.
- Actual native review, prefix `ymca-urban-acceptance-`:
  - 4P42 farms/river/perimeter `(52,18)` final ground `x6aelu`.
  - 2P7 farm/road near ore `(19,3)` `fpvSb0`: former cyan areas gone.
  - 16P1 multiple farms/perimeter `(100,27)` `ULgZEw`.
  - 8P1 outer road/farm `(39,74)` `F05DIl`, then `9U2hac` after removing the
    last detached dirt slivers beside the city edge. Final image inspected.
  Earlier `tOdPdc`/`fVVHo4` global-mask and `k9qJg3` solid-court studies were
  intermediate iterations, not the installed result.
- Runtime kit, six standard packages and eight extra art-review seeds refreshed;
  previous packages archived. Supplied originals/protected Nod Conyard unchanged.
- Guarded regular build: zero errors, 3964 existing warnings; no game stopped.
  Installed menu -> Generate -> lobby -> Start: `urban-DZAcso`.
  Installed direct debug starter 4P42 `-CheckOnly` passes.
- Logs: workspace `.tmp/urban-ground-finish/`. No commit/push/release. New maps only;
  no retroactive save/replay/map changes and no full-match balance certification.
