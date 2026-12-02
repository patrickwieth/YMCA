# GLA — Branch-Start und nächste Schritte

Branch `gla`, Ausgangspunkt Urban-Checkpoint `a90bdcf1` auf `isometric`.
Die Urban-Restarbeiten stehen weiterhin in `urban-next-session.md`; dieser Branch
ist für die separate GLA-Integration gedacht.

## Erster Integrationsschritt

- 13 vorhandene PNG-Originale unter `mods/ca/bits/gla/` werden unverändert versioniert.
- `art-source/gla/source-manifest.json`: SHA-256, native Abmessungen, eigene Sequenz-IDs
  und expliziter Prüfstatus je Datei.
- `mods/ca/sequences/gla-preview.yaml`: statische Einzelframe-Sequenzen im getrennten
  Namespace `gla.preview.*`, vom Mod geladen. Keine alten SHP-Animationen ersetzt.
- Reproduzierbares TypeScript-Werkzeug `tools/gla/PrepareGlaAssets.ts`.
- Keine Fraktion freigeschaltet, keine fertige Gebäude-/Kampfmechanik behauptet.
  Diese Sequenzen sind noch keine platzierbaren Gebäude und noch nicht nativ abgenommen.

## Vorhandenes Gerüst: nicht mit einer fertigen Fraktion verwechseln

`rules/gla/defaults.yaml` sperrt Gebäude über `~disabled`. `structures.yaml` enthält
nur das rudimentäre Command Center und seine Hole-Definition; letztere ist kein
fertiges Wiederaufbausystem. Wiederholte unbenannte `Inherits` im Altgerüst müssen vor
Aktivierung geprüft/bereinigt werden. Die Dateien für Infanterie, Fahrzeuge, Flugzeuge,
Waffen, KI, Commander Tree, Husks und Misc sind leer. Das umfangreiche alte
`sequences/gla.yaml` allein stellt keine funktionierenden Einheiten bereit.

## Artwork-Befund

Command Center: 280x270; Helipad: 107x69; Kaserne (`baracks.png`) und Werft
(`glanaval.png`): jeweils 1024x1024; übrige Grafiken: 256x256. Transparenz vorhanden.
Einheitliche Leinwandgröße wäre noch keine einheitliche Spielgröße. Keine automatische
Verkleinerung der zwei großen Bilder und keine ungeprüfte Footprint-Schätzung.
Bei Palast/SCUD berührt sichtbare Grafik den Bildrand; vollständige Silhouette prüfen.

## Nächste Umsetzung, in dieser Reihenfolge

1. Alle Grafiken auf neutralem Hintergrund sichten: Sockel, Schatten, vollständige
   Silhouette, native Pixeldichte, Grundanker. Größenentscheidung für Kaserne/Werft
   treffen; notwendige Ableitungen separat und mit dokumentierter Provenienz erzeugen.
2. Versteckte native GLA-Gebäude-Prüfkarte erstellen, ohne öffentliche Kartenliste
   oder Urban-Generator zu verändern. Grundraster, Überdeckung, Auswahlrahmen und
   Platzierung prüfen. Aktuelle PNG-Sequenzen brauchen geeigneten RGBA-Renderer;
   alte SHP-Paletten-/Rauch-/Flaggenanimationen nicht blind übernehmen.
3. Einen minimalen spielbaren Kreislauf festlegen und implementieren: Baubeginn,
   Gebäudeproduktion, Einkommen/Sammler, Kaserne, erste Infanterie, Fabrik, ein Fahrzeug.
   Einheitengrafiken sind durch die 13 Gebäude-PNGs nicht geliefert.
4. GLA-Identität bewusst festlegen: Worker- oder MCV-Bauweise, Strombedarf, Versorgung,
   Black Market, Tunnel/Salvage/Hole-Wiederaufbau. Vorhandenes Kraftwerk-Artwork allein
   legt kein Stromsystem fest. Keine stillen Balanceentscheidungen als fertiges Design.
5. Dann Fraktionsauswahl, Starts, Prerequisites/Techbaum, Icons, KI und Multiplayer-
   Synchronisation anschließen. Palace/Armory/Prison und Superwaffe danach; Luft-/See-
   Rollen nicht allein aus Dateinamen als bereits implementiert ausgeben.
6. Native Bau-/Verkaufs-/Zerstörungs-/Produktions-/Eintrittsproben, Spielrunden, Replay
   und Netztest. YAML-Baseline vor/nach Änderungen vergleichen; allgemeine bestehende
   1740 Fehler sind keine Erlaubnis für neue GLA-Fehler.

## Reproduzieren

Vorhandene TS-Umgebung verwenden, aus `tools/urban-preview`:

```sh
npm ci
npx tsx ../gla/PrepareGlaAssets.ts
npx tsx ../gla/PrepareGlaAssets.ts --check
npx tsc --noEmit --target es2022 --module nodenext --moduleResolution nodenext --typeRoots ./node_modules/@types --types node ../gla/PrepareGlaAssets.ts
```

Das Werkzeug benötigt nur Node-Builtins, verändert niemals die Original-PNGs und
prüft mit `--check` sowohl Manifest als auch Sequenztext auf Aktualität.
Prüfstand des ersten Schritts: Inventar-/Sequenz-Konsistenz und TypeScript-Check
bestanden. Native YAML-Prüfung mit der bestehenden 8P-Urban-Karte: exakt die 1740
Baseline-Fehler, keine neuen/entfernten Meldungen. Noch keine native GLA-Bild-/Gameplay-
Abnahme; insbesondere Anker und Größe sind nicht durch YAML-Lint bestätigt.

Für Build/Engine-Setup gelten die bestehenden Projektwerkzeuge. Nicht zugehörige
lokale Urban-Archive und andere Testkarten nicht aufräumen oder pauschal committen.
