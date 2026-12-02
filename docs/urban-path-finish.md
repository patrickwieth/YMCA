# Residential path shoulders: remove blanket paving remnants

2026-12-02 follow-up to the user's close-up of stepped paving fragments and gray
islands alongside a narrow path.

Cause: residential blocks received a blanket courtyard-paving pad. The winter mask
left fragments of that different, much larger paving texture visible beside the
separate narrow path kit. Building-pad boundary growth could also produce slivers
outside the actual foundation.

Both `GeneratedCityMap.ts` and `UrbanCityExporter.cs` now leave unassigned residential
space as actual terrain snow. Building bases and explicit civic aprons still get
their paving; connected path masks remain unchanged. Non-formal building pads no
longer seed extra paving into adjacent snow. Industrial yards, rural compounds,
formal plazas, service forecourts and the street layout are retained.

No supplied artwork, building placement, logical route, income rule or collision
footprint changed. All 14 current fixtures have byte-identical `urban-plan.json`
and `map.bin` versus a62335c7. Only ground rendering/provenance changed.

Validation:
- 104 TS tests pass, including new checks of actual ground-sprite alpha on empty
  residential ground/path shoulders in both the 8P and 12P fixtures. Existing
  opaque formal-forecourt assertions are retained.
- 33 Python Urban tests pass; isolated and installed builds pass.
- Native 2–16 planner checks, native/TS parity and reproducible exports pass.
  All 130/176 native ground sprites match TS review pixels for the 8P/12P fixtures.
- Native visual review: 4P42 wooden-barracks surroundings before `eQmubk`, after
  `AlUrN8`; 12P42 `lJcXgl`. Broad incidental patches are gone; actual building bases,
  narrow paths and formal service/civic paving remain. The 12P invocation initially
  exceeded the outer command timeout, then completed successfully; its screenshot
  was inspected and its PASS recorded.
- Guarded regular installation; actual menu/generation/lobby/start `urban-3XC48h`
  passes. No running user game stopped. Fresh maps required.

Evidence: workspace `.tmp/urban-path-finish/` and the two native wooden-barracks
focus views under `art-source/urban-warfare/generated/native/`.
No release or deployment. Protected Nod Conyard remains unchanged and excluded.
