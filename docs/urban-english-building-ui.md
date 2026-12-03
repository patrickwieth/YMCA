# Complete English building details and evacuation controls

The earlier English-name change did not translate `UrbanBuildingDetails.Describe`
or the two evacuation-button labels. This was an incomplete implementation, not
an old-map-only issue.

All shared building-detail text is now English: type, owner, garrison, attackers,
contested countdown, empty/occupied status, income, paused payments, neighborhood
bonus, garrison eligibility and outward-fire descriptions. Default kind is House.
Buttons read **Evacuate Garrison** and **Evacuate Own Troops**; order IDs, visibility
conditions and evacuation behavior are unchanged. The development lab now also
uses the shared English building-name table rather than German kind labels and
internal asset-name strings.

Validation:
- 37 Python Urban tests and 113 TS tests pass; type-check and isolated build pass.
- Native occupation scenario `ZiEE0B` passes through empty, occupied and contested
  English descriptions, both real English button labels, payments, combat,
  capacity, actual button clicks, blocked exits and walking away. Both selected
  panels were visually inspected; crops under `art-source/urban-warfare/english-ui/`.
- All 14 current generated plans, map binaries and every PNG remain byte-identical
  to 5e0e0c79. Packages were refreshed only because the renamed development lab is
  a tracked export dependency. No artwork, layout, economy or combat changes.
- Guarded regular installation; actual menu/generation/lobby/start `urban-Vo8oF6`
  passes. No running user game stopped.

Restart the game to load the updated UI code. The shared description/button fix
also applies to already generated maps; explicitly stored old building names/kinds
in historical archives are not rewritten. Current exports use the English table.

Workspace logs: `.tmp/urban-english-ui/`. Protected Conyard unchanged.
No release/deployment. University/bank architectural-scale concern remains open.
