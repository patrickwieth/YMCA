# Urban destination-based spaces and shared village access

Follow-up to `urban-place-making.md`, prompted by
`pi-clipboard-74670bc8-97ef-42c6-84b2-b9e46fc8fb3a.png`. The user approved the
improvement but requested work on the remaining repeated park crosses/loops,
monumental campuses, abrupt density changes and disconnected-looking fringe plots.

## Changes

- Parks establish one or two interior gathering destinations according to parcel
  dimensions, then route to the existing circulation. Removed the mandatory full
  transverse axis and perpendicular branch that stamped a T/cross into every park.
- After placement, remove locally redundant path nodes only when an alternate
  connected route exists. Doorways, landscape entrances, gathering destinations,
  bench-facing cells and access beside props are protected. Trim unnecessary stubs
  and retain explicit street roots. This is not arbitrary path deletion or a
  guarantee that every possible circuit is unwanted: real destinations take priority.
- Park devices rank near gathering destinations. Fountains/monuments rank near the
  actual institutional entrance instead of the geometric middle of an entire zone.
- No automatic pair of monumental corner wings around every square. Government/
  columned landmark assets are limited to one each per map; other ordinary civic
  landmark assets to two. Only university sites can gain a related secondary wing.
  Required banks, emergency services and industrial economic objectives are NOT
  removed or subject to these decorative-landmark caps.
- Vacant institutional parcels become gardens instead of empty monument slots.
  Civic ground defaults to snow/landscaping, with clearing limited to actual
  building bases and entrance forecourts. Campus planting stays clear of walls and
  circulation. TS/native exporters both read the same sub-block land use (native
  DTO now exposes SubBlocks, defaulting to an empty array for older layouts).
- Larger parks can carry more source-tree planting, rather than a single pair
  beside an otherwise large blank field. Source silhouettes/pixels are unchanged.
- Housing beside gardens shares the bounded lower-silhouette preference used at
  town edges, with reuse penalties still active; no resizing or footprint changes.
- Village groups use up to two cells of setback and can share short aligned lanes
  between nearby doors. Redundant individual spurs may be removed while all houses
  remain street-connected. Facades still face the real road, never a new route
  forced around their backs. Existing groves and protected player land remain.

The street/district skeleton remains paired for comparable bank opportunities.
Repeated economic-bank artwork is intentional; this is not a promise of zero
repeated buildings or a complete redesign into irregular organic street plans.
The approved snow compositing algorithm, narrow path art, supplied sprites,
industrial paving, economic rates and historical map archives remain intact.

## Iteration and regression repairs

Native views prompted tighter foreground placement of civic features and additional
park planting. Early pruning exposed two genuine regressions: painted-network roots
could disappear when an alternate route used an actual street not listed among
walkway cells; props could lose their adjacent painted access. Explicit roots and
protected prop access fix these without relaxing connectivity tests.

The old test demanding an entire horizontal park spine was replaced deliberately:
that stamped shape is precisely what this pass removes. It now checks interior
access and absence of a mandatory full cross. The village-facing check now permits
0–2 cells of FORWARD setback, not arbitrary distant/back-facing roads. Added tests
for landmark caps, retained economic bank pairing, occupied civic parcels and actual
shared village lanes. Existing land-use/access/family/start/service checks retained.

An initial 15P native generation failed Jint's 256 MiB cumulative allocation limit.
The limit was NOT raised. Cached integer circulation graphs replace repeated string/
coordinate allocation and street scans; local cycle searches are bounded to 64
nodes instead of chasing neighbourhood-scale detours. The existing reachability
validator now marks on enqueue and uses integer queue entries, rather than allocating
four duplicate coordinate arrays for every reached cell. It preserves the same
passability rules and validation checks. Temporary allocation instrumentation was
removed before final builds/installation. Native 2–16P and 3P/16P parity now pass.

## Final evidence

All final views inspected from actual native runs (prefix `ymca-urban-acceptance-`):

- 4P seed1 `TiH9Ke`, 4P seed42 `hnfH0l`.
- 8P seed1 `koL8IZ`, 12P seed42 `ACjpg4`.
- Shared village access/fringe, 4P seed1 `(12,18)`: `ohQSX0`.

Images: `art-source/urban-warfare/generated/native/detail-urban-generated-…-lab-city.png`
and `view-12-18-urban-generated-4-00000001-lab-city.png`.
The 8P final capture includes a normal hover tooltip; it is not an art overlay.

- 78 TS tests and type-check; 21 Python source tests pass.
- 1,920 final planner sweep cases pass.
- Native player matrix and small-map income regressions pass. Native/TS 3P/16P
  layout/exports identical; 8P/12P ground parity 93/133 sprites.
- Runtime kit and 2P/4P/8P/12P examples regenerated; displaced packages retained.
- Isolated and regular builds: 0 errors, 3964 existing warnings. Regular installation
  only after a fresh no-OpenRA-process check; no user's game stopped.
- Installed 4P menu -> Generate -> lobby -> Start: `urban-0A3bVf`.
- Protected Nod Conyard hash unchanged. No commit/push/deployment.

Workspace logs: `.tmp/urban-destinations/`, including failed allocation runs and
successful final evidence. These tests are technical guards, not universal artistic
acceptance or a finished-match balance/performance certificate. New maps are required;
old embedded maps/saves retain their previous appearance.
