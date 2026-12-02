# Direct interactive Urban test

Double-click `tools/test-urban.cmd`, or run from the Game folder:

```bat
tools\test-urban.cmd
tools\test-urban.cmd -Players 8
tools\test-urban.cmd -Players 8 -Seed 35
tools\test-urban.cmd -Players 4 -Seed 35 -CheckOnly
```

Default: four-player map, new random positive seed on every invocation. Generates
with the installed native Urban runtime, then uses `Launch.Map` to enter directly
without menu/lobby navigation. Multi0 is the human Soviet player at spawn 1.
Player count controls map generation; this script does not add custom AI settings.
The interactive game remains open until the user exits; no acceptance probes,
forced camera, automatic screenshot timer or automatic shutdown.

Debug mode is enabled by default, with **Disable Visibility Checks** checked and
fog disabled / the map explored from startup. No fast-build, unlimited-power or
other gameplay cheats are enabled automatically. `prepare-urban-debug-map.ps1`
creates a separate `urban-<players>-<seed>-debug.oramap` with a final map-local
rules override. The normal generated original remains byte-identical; global
rules and normal Urban matches are not changed. `launch.json` identifies both
maps and the debug defaults.

The script does **not** rebuild binaries or refresh the embedded art/runtime kit.
It generates fresh layouts from the currently installed local build, like the menu.
Build/install source changes separately before expecting them in a new test map.

Each invocation retains its own map, support directory, logs, saves and replays in
`%LOCALAPPDATA%\YMCA\UrbanTests\<timestamp>-<unique-id>`. `launch.json` records seed,
player count, exact launch arguments, map path and installed mod DLL hash.
No existing maps or user settings are overwritten. Content is linked from the
Windows Documents OpenRA/Content folder, falling back to AppData/OpenRA/Content;
use `-Content "..."` for a custom installation.

A running OpenRA process blocks interactive launch, without stopping any process.
`-CheckOnly` still permits native generation while a game runs and never launches
or modifies that game. The batch wrapper pauses on failure so double-click errors
remain readable.

Validation before debug defaults: actual native 4P seed35 generation via `-CheckOnly` passed; resulting
public archive checked for correct seed/player count and absence of diagnostic
movement/network/soak probes. No additional interactive game was launched during
this validation, to avoid disturbing the user's current test session.

Debug-default follow-up: actual 4P seed42 generation/preparation via `-CheckOnly`
passed. Automated PowerShell transform test verifies source hash preservation,
unchanged gameplay/art payloads, correct last-layer rules binding, visibility
settings and overwrite/same-file refusal. Engine YAML lint was run on both the
original and debug variant: identical existing errors (1740, including missing
`cmiss` sequences), no new error differences. This is not a clean global lint pass
or a newly completed interactive UI acceptance.
