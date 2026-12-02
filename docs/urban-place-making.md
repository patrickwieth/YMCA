# Urban neighbourhood integration follow-up

User reference: `pi-clipboard-3015d00e-0c59-4ffe-8f35-ef75a98b1e80.png`.
The preceding alpha-only cleanup did not solve flat black work yards, loose rural
props, mirrored building assemblies, sparse park arrangements or abrupt fringe
surfaces. This change addresses the generator and shared native/review ground.

## Implemented

- Work yards use the existing source quay-paving rhombus rather than the nearly
  flat asphalt plane. Both rasterizers use diamond sampling; no new tint/noise or
  source-pixel repaint. Removed the extra one-cell industrial foundation halo
  outside the assigned blocks. The source asphalt remains preserved for other uses.
- Rural buildings no longer acquire rectangular dirt platforms. Their existing
  connected narrow dirt approaches remain. Small shelter groves behind village
  plots soften the fringe without filling player build areas or blocking roads.
- Random details require a real adjacent building footprint AND adjacent connected
  circulation. Three-cell proximity to an arbitrary building anchor is no longer
  sufficient to scatter debris/vehicles into otherwise unused snow.
- Paired street/block/sub-block planning stays; architectural selection now uses
  distinct bank streams. Comparable land-use opportunity does not require an
  identical mirrored sequence of sheds and facades.
- Native review caught another repetition source: the unbounded low-silhouette
  preference kept selecting the yellow apartment after initial family coverage.
  Bound this preference and give reuse a meaningful cost. Lower outer silhouettes
  remain a preference, not a reason to repeat one asset forever.
- A one-cell house on a broad frontage can receive one different small companion
  facade along that same frontage. It stays inside the parcel and uses the actual
  protected shared access. This closes accidental half-empty frontage plots without
  resizing the supplied buildings or filling park/service land with houses.
- Parks have an interior cross-spine/branch connecting gathering areas to streets,
  not a mandatory two-sided rectangular perimeter trace. Larger parcels receive
  separated seating groups with bins; trees prefer edges behind the seating.
  Play devices retain separate source sprites and real path access.
- Rural road shoulders vary smoothly in world space, with rounded terminal caps.
  The urban street widths, approved interior snow fields and narrow path kit are
  unchanged. Protected starts, resources, bridge approaches and service clearances
  remain active constraints. Open player construction land intentionally stays open.

Files: `CityGenerator.ts`, `GeneratedCityMap.ts`, `UrbanGroundGeometry.ts`,
`PrepareUrbanRuntime.ts`, matching `UrbanCityExporter.cs`, and registered
`PlaceMaking.test.ts`. No ignored engine source modifications are required.

## Iteration and evidence

Reviewed actual native 4P/8P/12P views in both reflections. The first view exposed
remaining facade repetition and underfilled narrow-house plots; corrected those,
regenerated and reviewed again. Final layout views:

- 4P seed1: `ymca-urban-acceptance-HIjMo8`.
- 4P seed42: `ymca-urban-acceptance-7pWytD`.
- 8P seed1: `ymca-urban-acceptance-1G5deF`.
- 12P seed42: `ymca-urban-acceptance-GtxAqu`.
- Final rural terminal-cap/fringe view, 4P seed1 `(12,18)`:
  `ymca-urban-acceptance-MVzB8X`. The preceding layout views differ only in the
  subsequently rounded rural road ends, not another planner redesign.

Images are copied to `art-source/urban-warfare/generated/native/` as
`detail-urban-generated-…-lab-city.png` and
`view-12-18-urban-generated-4-00000001-lab-city.png`.
One earlier 4P attempt (`WqxkIg`) exited with code 0 before acceptance output,
without a recorded exception. It was NOT counted as success; repeat and final
runs passed. Its cause is unestablished.

## Validation / installation

- 76 TS tests and type-check; 21 Python source-pixel tests passed.
- Final planner sweep: 1,920 layouts, zero generation/validation failures.
- Native matrix and narrow-work-parcel regressions passed; 3P/16P native/TS
  exports identical. 8P/12P ground parity: 93/133 sprites byte-identical in pixels.
- New regressions cover interior park routes, attached yard details, distinct
  paired-bank facade arrangements and bounded continuous rural shoulder width.
  Existing access, land use, source-family, start and service checks retained.
- Runtime kit and 2P/4P/8P/12P example packages regenerated; displaced packages
  remain archived. No supplied source art or historical save/map is rewritten.
- Isolated and regular builds: zero errors, 3964 existing warnings. Installed only
  after fresh no-OpenRA-process check. Actual installed 4P menu -> Generate -> lobby
  -> Start passed (`ymca-ui-probes/urban-k1kx4Z`). No user's game stopped.
- Protected Nod Conyard hash unchanged; no commit, push or deployment.

Workspace logs: `.tmp/urban-place-making/`. Tests are technical guards, NOT proof
of artistic perfection or full-match combat balance. The paired street skeleton
remains intentionally regular; no claim of entirely irregular organic city plans,
universal door calibration, or new long-match performance certification.
Generate a new map to use this layout/ground update; embedded historical maps keep
their original appearance.
