# Urban — Übergabe an die nächste Session

## Zuerst lesen

1. Diese Datei: offene Arbeit und Einstieg.
2. `urban-current-work.md`: implementierter Stand, Messungen, korrigierte Fehlversuche.
3. `urban-city-review-log.md`: ausführliche native Prüfungen und Bildnachweise.
4. `urban-art-inventory.md`, `urban-garrisons.md`, `urban-runtime-generation.md`:
   Artwork-Provenienz, Spielregeln und Runtime-Integration.

Repository: `D:/src/YMCA/Game`, Branch `isometric`. `engine/` ist ein ignorierter,
vorbereiteter Engine-Quellbaum, kein separat zu committendes Repository. Dauerhafte
Engine-Änderungen müssen als Patch unter `tools/patches/` registriert werden.

## Priorisierte offene Arbeit

### 1. 16-Spieler-Last weiter optimieren (höchste technische Priorität)

Funktioniert und replayt deterministisch, ist aber nicht performant genug für eine
pauschale Freigabe: 16 Bots, 7500 Ticks, 2960 finale Akteure, Worst-Window-p95
115.34 ms, etwa 4.17 GB Working Set in der Ganzstadtübersicht. Nicht mit dem deutlich
besseren 8-Bot-Lauf verwechseln (15000 Ticks, Worst-p95 56.16 ms).

- Urban-Garnisons-Pfadsuche wurde bereits lokalisiert und auf zwei Preflight-Pfade
  pro Scan begrenzt. Nicht erneut blind diese Suche als Hauptursache behandeln:
  beim letzten 16P-Sample nur 24 Urban-Pfade / 0.77 ms pro 500 Ticks.
- Profildaten: `%TEMP%/ymca-urban-acceptance-Q5eSzu/Logs/perf.log`. Nach Tick1500
  auffällig: AttackMoveActivity, Move, ModularBot, FindAndDeliverResources, ActorMap.
  Diese Log-Summen enthalten nur Events oberhalb 1 ms, keine vollständige CPU-Bilanz!
- Nächster sinnvoller Einstieg: `engine/OpenRA.Mods.Common/Traits/Player/ModularBot.cs`
  und `engine/OpenRA.Game/Support/PerfTickLogger.cs`, einzelne Botmodule zuordnen;
  Simulation und Rendering getrennt betrachten. Normale Spielkamera zusätzlich zur
  absichtlich teuren Ganzstadtübersicht messen.
- Keine heimliche Armeebegrenzung, Simulationsabschaltung oder geringere Stadtdichte
  als vermeintliche Optimierung. Vorher/nachher gleiche Karte, Spieler, Laufdauer,
  Fokus/FPS-Cap vergleichen; danach frische Aufnahme und nativen Replay prüfen.

### 2. Reconnect ist eine fehlende Engine-Funktion, kein bestandener Test

`Server.ValidateClient` lehnt Verbindungen nach Spielstart ausdrücklich ab. Bisher
nur zwei echte Loopback-Clients plus dedizierter Server getestet: 3000 Ticks und
30 identische Sync-/Positionssamples einschließlich Besetzung/Einkommen/Räumung.

Ein echter Reconnect benötigt gesondertes Design: sichere Wiederzuordnung eines
Spielers, authentifizierte Wiederaufnahme, deterministischen Catch-up, Zeitlimits und
Missbrauchsschutz. Nicht einfach die Ablehnung entfernen (Slot-/Identitätsübernahme!).
Internet-/Latenz-/Paketverlusttests stehen ebenfalls aus. Multiplayer-Saves sind
nicht implementiert/abgenommen. Singleplayer-Kaltstart-Save/Load für 8P/16P ist geprüft.

### 3. Gameplay-Abnahme über die bisherigen Szenarien hinaus

- Vollständig beendete Matches, mehrere Seeds/Teamgrößen, faire Ressourcen/Starts und
  längerfristige KI-/Ökonomie-Balance; 10 Minuten Botbetrieb sind kein Balancebeweis.
- Bankbonus ist provisorisch: $25 Basis + $1 je geeignetem Nachbargebäude, maximal
  +$25, alle 5 Sekunden. Wirkung von Abriss, Reparatur und Besetzung im Match prüfen.
- Weitere gleichzeitige/feindliche Eintritts- und Besitzwechsel-Randfälle, alliierte
  Besatzungen und kombinierte Zerstörung/Räumung untersuchen. Aktuelle Probe deckt
  Eintritt, Feuer, Kapazität, blockierte Ausgänge, Tod, Räumung und Neubesetzung ab,
  aber nicht jede Interleaving-Kombination.
- Save-/Replay-Tests auf weitere Kampfzustände und längere Spielstände ausweiten.
  Save-Portabilität benötigt die mitgesicherte Karte, nicht nur die `.orasav`-Datei.
- Manuelle Seed-Eingabe im Menü fehlt; automatische Seeds und 2–16 Spieler existieren.

### 4. Weitere visuelle Präzisierung, nicht erneuter Komplettimport

- 99 Quelldateien sind durch verwendete Bestandteile/Donorflächen erfasst; 120 Cuts,
  davon 70 Gebäudemotive. Das bedeutet NICHT, dass jeder angeschnittene Bildinhalt als
  vollständiges Gebäude rekonstruiert wurde. Beispiel: beschnittenes Uhrturm-/Hüttchen-
  Bild liefert eine intakte Kiste. Für vollständige Elternobjekte fehlt teils Artwork.
- Alle 70 Footprint-Grids wurden gesichtet, aber nur 31 haben explizite Grundpolygone.
  Restliche 39 konservative Grids weiter kalibrieren, ohne unsichtbare Wände als
  vermessene Daten auszugeben. Tatsächliche Fassadeneingänge stärker überprüfen.
- Komplexe Höfe/Parks bleiben konservativ blockiert, nicht innen frei begehbar.
- Organischere Dorfränder/Blockformen und weitere Seeds nativ sichten. Gebackene
  Dach-/Hofbeleuchtung, Farben und gespiegeltes Licht bleiben Originalkunst; keine
  stille Neumalerei, Skalierung oder neue Winterübermalung.
- Defekten kleinen Planter nicht wieder aktivieren; batch14 bleibt leer. Gebäude-
  fundamente nicht mit entfernten Landschaftssockeln verwechseln.

### 5. Qualität / Integration

YAML-Lint hat unverändert 1740 bestehende Fehler (Multiset, keine neuen/entfernten).
Das ist kein grüner Gesamtlint. Bestehende Buildwarnungen einschließlich NU1901
separat behandeln. CI-/Clean-Clone-Build nach dem Push noch separat prüfen;
vorliegende Abnahme war lokal, keine behauptete Remote-CI-Freigabe.

## Reproduktion

Aus `Game/tools/urban-preview`:

```sh
npm ci
npm run type-check
npm test
npm run runtime-test
npm run picker-test -- --runtime 8
npm run picker-test -- --runtime 16
npm run native-test -- --occupation
npm run save-load-test -- ../../mods/ca/maps/urban-generated-8-00000001.oramap
npm run native-test -- --soak --soak-ticks 15000 --generated ../../mods/ca/maps/urban-generated-8-00000001.oramap
npm run replay-test -- ../../art-source/urban-warfare/generated/native/urban-soak-15000-8-00000001-acceptance.json
```

Für 16P zuerst einen frischen nativen Export erstellen (aus `Game`, Bash-Beispiel;
Ausgabeverzeichnis nach Bedarf ersetzen):

```sh
export ENGINE_DIR=D:/src/YMCA/Game/engine
export MOD_SEARCH_PATHS=D:/src/YMCA/Game/mods,D:/src/YMCA/Game/engine/mods
engine/bin/OpenRA.Utility.exe ca --debug-map-generator C:/Temp/urban-next-16 preset=urban players=16 seed=-123456 size=auto validate-only=true export-map=true
```

Dann `native-test -- --soak --soak-ticks 7500 --generated <absolute-map-path>`;
separat mit `--profile` messen. Profilierte Zeiten nicht als normale FPS ausgeben.
`save-load-test -- <absolute-map-path>` prüft auch die 16P-Karte.

Build aus `Game`: `powershell.exe -NoProfile -ExecutionPolicy Bypass -File make.ps1 all`.
C#: `dotnet test Modular.Tests/Modular.Tests.csproj`.
Pixel: `python -m unittest discover -s tools -p test_urban_source_cuts.py`
(Pillow erforderlich; lokale Umgebung `%TEMP%/ymca-urban-venv`).

Regeneration nach Quell-/Metadatenänderungen: Python-Quellausschnitte falls nötig ->
`prepare-city-assets` -> `native-map` -> `generate-city -- 1 8` / `generate-city -- 42 12`
-> `prepare-urban-runtime` -> nativer Build. Runtime-Kit ist eingecheckt, damit normale
Spieler kein Node brauchen. Exporte/Kit nach Änderungen nicht mit alten Binaries testen.
Details zur Zwei-Client-Fixture in `tools/test-rubberduck-network.ps1` und Review-Log.

## Nachweise, Commit-Umfang und lokale Dateien

Eingecheckt werden Implementierung, Quellkunst/Provenienz, benötigte Assets, Runtime-Kit,
aktuelle öffentliche Karten und zentrale Fixtures, JSON-Prüfberichte sowie ausgewählte
aktuelle Screenshots. `generated/network-final-2/` enthält beide Client-Logs.

Nicht als Quellcode-Änderung aufnehmen: fremde `mods/ca/bits/gla/`-Arbeit, andere
Kalibrierungs-/Generator-Testkarten, node_modules, Python-Cache, Build-Binaries und
Hunderte alte generierte `.oramap`-Archive. Diese Dateien lokal nicht löschen.
Alte Kartenarchive und sämtliche Zwischenbilder werden nicht vollständig gepusht
(allein `generated/archive` ca. 1.36 GiB). Historische Berichtspfade können deshalb
nur in dieser Arbeitskopie existieren. Die ausgewählten aktuellen Nachweise bleiben
im Repository; veraltete Fehlversuche im Review-Log sind bewusst als historisch markiert.

Replays, Saves, Roh-Profilerlogs und Support-Verzeichnisse unter `%TEMP%` sind lokale,
vergängliche Belege, kein Bestandteil eines frischen Klons. JSON-Berichte enthalten
Hashes und lokale Pfade, ersetzen aber keine Originalaufnahme. Zum erneuten Replay-
Nachweis zuerst eine neue Aufnahme mit denselben aktuellen Binaries erzeugen.
Letzter zusätzlicher 8P-Kaltstart-Pass: Aufnahme `tw2a5Z`, Restore `urban-save-O8kpfn`.

Nur eigene Diagnoseprozesse beenden, Benutzereinstellungen bewahren; keine pauschalen
Resets/Cleans des Arbeitsbaums. Kein Force-Push für diesen Übergabestand.
