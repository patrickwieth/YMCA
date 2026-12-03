# Urban — Übergabe an die nächste Session

## Zuerst lesen

1. Diese Datei: offene Arbeit und Einstieg.
2. `urban-current-work.md`: implementierter Stand, Messungen, korrigierte Fehlversuche.
3. `urban-city-review-log.md`: ausführliche native Prüfungen und Bildnachweise.
4. `urban-art-inventory.md`, `urban-garrisons.md`, `urban-runtime-generation.md`:
   Artwork-Provenienz, Spielregeln und Runtime-Integration.

Repository: `E:/src/YMCA/Game`, Branch `isometric`. `engine/` ist ein ignorierter,
vorbereiteter Engine-Quellbaum, kein separat zu committendes Repository. Dauerhafte
Engine-Änderungen müssen als Patch unter `tools/patches/` registriert werden.

## Priorisierte offene Arbeit

**Checkpoint/Aufräumen:** `workspace-cleanup.md`. Temporäre Schreibtests/Buildlogs
entfernt, lokale Caches und Kartenarchive vor versehentlichem Commit/Packaging
abgesichert. Originale, Modelle, Regressionstests und Replayarchive bleiben erhalten.
**Uni erledigt:** Nutzer akzeptiert ausdrücklich Originalgröße/Scale 1. NICHT vergrößern.

**Nachtrag:** Keine Hinweise `No income` / `Does not fire outside` mehr. Nur bei
feuerfähiger Besatzung: `Garrison can fire from this building`; Einkommen nur bei
positivem Betrag (bei Leerstand/Umkämpft weiter mit Pausenhinweis). 38 Python und
native Besatzungs-/UI-Prüfung `wJc0Kg` bestanden, beide Panels visuell geprüft,
lokal installiert. Spielneustart; keine Karten-/Kit-Änderung oder Gameplayänderung.

**Neueste Umsetzung:** `urban-english-building-ui.md`: Die frühere Namensübersetzung
hatte Detailtexte und Räumen-Schaltflächen ausgelassen. Jetzt alle Gebäudedetails
und beide Schaltflächen Englisch, inklusive Leer/Besetzt/Umkämpft und Bankbonus.
Native Besatzungs-/UI-Klickprüfung `ZiEE0B`, Sichtprüfung beider Panels, 37 Python /
113 TS bestanden. Installiert, Menü/Start `urban-Vo8oF6`; Spielneustart für UI-Code.
Alle 14 generierten Pläne, Binärkarten und PNGs unverändert. Kein Gameplay-Eingriff,
Release oder Deployment. Uni-Größe anschließend unverändert akzeptiert.

**Vorherige Umsetzung:** `urban-water-sampling.md`: Urban-Wasser verwendet die ganze
768x384-Quellraute statt des wiederholten 128x64-Ausschnitts, ohne Skalierung oder
Farbänderung. Native Nahansichten beider Ausrichtungen und .25x-Flussansicht geprüft.
113 TS / 34 Python und native Parität bestanden. Alle 14 Pläne, Binärkarten und
Boden-Alpha-Masken unverändert. Menü/Start `urban-FbZn75`, lokal installiert;
frische Karten nötig. Keine Änderung am gemeinsamen Rubberduck-Renderer, kein
Release/Deployment. Uni-Größe anschließend unverändert akzeptiert.

**Vorherige Umsetzung:** `urban-boat-cut.md`: Frachtschiff pixelgenau freigestellt;
ursprüngliche untere Wasserlinie wiederhergestellt, Kai-/Schaumreste oberhalb des
Boots und durch die Kabine entfernt. Keine Skalierung/Neuzeichnung. Native Ansichten
beider Ausrichtungen geprüft; 111 TS / 34 Python und native Parität bestanden.
Alle 14 vollständigen Pläne, Binärkarten und Boden-PNGs unverändert. Installiert,
Menü/Start `urban-Cf3LFw`; frische Karten nötig. Kein Release/Deployment.
**Abgeschlossen:** Universität bleibt auf ausdrücklichen Nutzerwunsch unverändert.
Beide Varianten Scale 1, sichtbare RGB-Pixel original; kein Downsampling.

**Vorherige Umsetzung:** `urban-starts-names-and-transitions.md`: Alle vier Punkte
umgesetzt: Stadt -> Tiberium -> Spielerstart; gleich große Ressourcenfelder ohne
Straßen-/Gebäudeüberlagerung; englische Gebäudenamen ohne Soviet/Asset-Suffixe;
kurze runde Asphaltabschlüsse mit früher endendem Gehweg; herauszoomabhängige
Uferfäden durch schneehinterlegte logische Wasser-Kacheln beseitigt. Sichtbares
Wasser und Navigation unverändert, keine globale Shader-/Engine-Änderung.
Startflächen werden erst um die feststehenden Stadtanker gelegt: alle 14
Stadtgebäude-/Straßen-/Dienstlayouts und binären Geländeschichten erhalten.
111 TS / 33 Python / 382 Modular, native Matrix/Parität und Zoom-Nahansichten
geprüft. Installiert, echter Menü/Start `urban-O6nly5`. Frische Karten nötig.
Kein Release/Deployment. Längere Matches/Netzwerktests bleiben separat offen.

**Vorherige Umsetzung:** `urban-sidewalk-material.md`: Nutzer zeigte weiterhin
starke Materialwiederholungen. Der kleine alte Quellausschnitt enthielt einen dunklen
beschädigten Randstreifen. Jetzt längere, straßenorientierte Quellstücke nur aus der
Gehfläche, mit deterministischen Varianten. Keine zusätzliche Änderung an Konturen:
alle 14 Pläne/Binärkarten und 1.864 Boden-Alpha-Masken unverändert. Native Nahansichten
beider Ausrichtungen geprüft; 108 TS / 33 Python und native Parität bestanden.
Installiert, Menü/Start `urban-55ifug`. Frische Karten nötig; kein Release/Deployment.

**Vorherige Umsetzung:** `urban-snow-contours.md`: Wiederholte Bürgersteigkerben und
hart abgeschnittene Schnee-/Pflastergrenzen gemeinsam korrigiert. Kontur bezieht sich
auf den Straßenstreifen statt Kachelkanten; benachbartes Pflaster/Kai/Kreuzungen
werden als zusammenhängend erkannt. Kein herauswachsendes Pflaster. Schnee auch
an kleinen Hof-/Platzrändern sichtbar unregelmäßig; echte Schneefläche statt Schleier.
Fahrbahnen, Vorplatz-Innenflächen, Brücken und wasserseitige Kaikanten geschützt.
105 TS / 33 Python, native Parität und Sichtprüfung bestanden; installiert,
Menü/Start `urban-F1zWdc`. Alle 14 Layouts und Binärkarten unverändert. Frische Karten
nötig; kein Release/Deployment. Echte Gebäudesockel/Quellpixel nicht beschneiden.

**Vorherige Umsetzung:** `urban-path-finish.md`: Graue Pflasterreste neben schmalen
Wegen beseitigt. Unbelegte Wohnblock-Flächen bleiben echter Schnee, statt zufälliger
Reste einer flächigen Pflasterunterlage. Gebäudebasen, Wege und echte Vorplätze
bleiben erhalten; keine Layout-/Weg-/Gameplay-Änderung. 104 TS / 33 Python und native
Parität bestanden; native Vorher/Nachher-Bilder geprüft. Lokal installiert,
Menü/Start `urban-3XC48h` bestanden. Frische Karten nötig; kein Release/Deployment.

**Vorherige Umsetzung:** `urban-street-clearance.md`. Nutzer akzeptiert Stadtaufbau,
aber keine Gebäude auf Fahrbahnen. Alle 77 Gebäude-Cuts haben gemessene untere
Sockel-/Treppenkonturen; Platzierung schützt die Fahrbahn, nicht pauschal den Gehweg.
Keine Kunst verkleinert/übermalt. Straßenenden gerundet, Pflaster/Schnee-Kanten ohne
farbigen Schnee-Schleier; Einsatzvorplätze, Wasserabdeckung und Brücken geschützt.
104 TS / 33 Python; 1.920 Pläne mit visueller Fahrbahnprüfung, native 2–16 und Extra-
16P-Seeds sowie Export-/Pixelparität bestanden. Besatzungsprobe final mit kanonischen Dateibytes `AYMyQC` bestanden.
16P-Allokation durch Caches, Typed-Array-Validator und weniger BFS-Closures behoben;
256 MiB unverändert. Unabhängiger Flood-Fill-Vergleich, Layouts durch Optimierungen
unverändert, temporäres Profiling entfernt. Menü/Start installiert `urban-TyHQf7`;
direkter Debugstarter geprüft. Frische Karten nötig.
Nutzer hat Commit/Push beauftragt, KEIN Release/Deployment. Geschütztes Conyard-Bild
NICHT committen; lokale Test-Content-Kopien, Paketarchive und fremde Art-Studien
bleiben unangetastet. Canonical LF für gehashte Urban-JSONs und Python-Writer wichtig:
sonst stimmen Paket-Fingerprints nach einem frischen Git-Checkout nicht mehr.

**Vorherige Umsetzung:** `urban-commerce-art.md`. Vier neue Wohngebiets-Einnahmebilder
und die ältere archivierte Raffinerie sind eingebunden. Acht bisher unbeobachtete
Gebäudequellen aus den ausgemusterten Bauernhof-Fronten sind jetzt Stadtvarianten,
nicht wieder Bauernhöfe. Audit: 117 PNGs, 14 Karten, alle Gebäudequellen beobachtet.
Eine Bank und ein Wohngebiets-Einkommensziel pro Spieler; Industrie 1–2 pro Spieler.
Wohngebietsziele $10/5s, vier je Seite. Bank/Öl/Raffinerie behalten bisherige Werte.
ALLE Income-Akteure OHNE Feuer nach außen, mit Innenkampf. Native echte Bewegung,
4+4 Belegung, Übernahme mit korrekten Verlusten, Auszahlung und Räumen: `tbfxiQ`.
100 TS / 32 Python, 1.920 Pläne, native 2–16 und Extra-16P-Seeds, Parität bestanden.
Jint bleibt 256 MiB: Integer-Masken / unveränderliche Abfragen gecacht, kein Bypass.
Vorübergehendes Profiling entfernt. Menü/Start installiert `urban-w6jmWW`, direkter
Debugstarter 4P42 CheckOnly bestanden. Neue Karten nötig. Kein Commit/Push/Release.
Mono-Hash-API-Fehler lokal ersetzt und netstandard2.1 in isolierter Kopie kompiliert;
GitHub-Lauf nicht neu gestartet, tatsächliche Mono-Ausführung nicht behaupten.
Offen: Matchbalance/Capture-Zeiten, lange Bot-/Netzwerktests, allgemeine Kapazitäten
und kontrollierte-Wohnhäuser-Bankbonus. Nicht mehr behaupten, Märkte seien nur Entwurf.

**Vorherige Umsetzung:** `urban-residential-courts.md`. Freie Wohngebiets-Innenräume
bekommen verbundene Sitz-/Spiel-/Grün-Pockets mit mindestens zwei Elementen,
kurzem Anschluss an Hauswege und Abstand zu anderen Gruppen. Keine Gebäude versetzt,
keine Plattenparks; enge 2P-Parzellen bleiben bei fehlendem Platz unverändert.
Gebäude/Blöcke/Straßen/Starts/Ressourcen/Höfe samt Erdbodenmetadaten erhalten.
Native Sichtprüfung 4/8/16P. Speicherüberschreitungen in frühen 15/16P-Läufen durch
Caching und Integer-Validator behoben, NICHT durch höheres Budget. Temporäres
C#-Profiling wieder entfernt. 99 TS / 30 Python, 1.920 Pläne, native 2–16 und Parität
bestanden. Installiert Menü/Start `urban-DMNpZN`, direkter Debugstarter geprüft.

**Wirtschaftsentwurf (teilweise umgesetzt, siehe neuesten Stand oben):** `urban-economy-proposal.md`. Nutzer will
Gebäudekapazitäten differenzieren und frühe Stadteinnahme belohnen. Raffinerie ist
bereits vorhanden ($30/5s), Öl $20/5s, Bank $25/5s plus bisher rein INTAKTE Nachbarn
(nicht deren Besetzung). Vorschlag: kleine Häuser 2–3, mittlere 4, Wohnblöcke 6,
große Institutionen höchstens 8 nach DPS-Test; Konsum/Markt $10/5s im Wohngebiet;
Bankbonus eventuell an gehaltene Wohnhäuser koppeln statt bloße Existenz. Allgemeine
Kapazitäten und Kontrollbonus bleiben Entwurf; Märkte und Zielanzahl sind umgesetzt.
Income-Kapazität gilt je Seite, normale Garnison insgesamt.
Kein Commit/Push/Release, bestätigten Ausstiegsfix erhalten.

**Vorherige Umsetzung:** `urban-exits-and-banks.md`. Ausstieg wirklich reproduziert:
AS-Unload setzte nach gültiger Ausgangszelle die sichtbare Position wieder in die
Gebäudemitte. Korrigiert, sofortiges Entladen unterbricht alte Aktivität. Urban optiert
in blockierte Ausgänge erneut versuchen ein; erste Aussteiger werden bei Bedarf wie
bei Cargo zur Seite gebeten, damit der Rest nicht festhängt. Echter Test mit SECHS
Besatzungsmitgliedern, allen Ausgängen blockiert/freigegeben OHNE zweiten Klick,
korrekten Positionen und anschließendem Weglaufen grün (`MEe7Ez`). UI-Aktion bleibt
bei abgeschalteter Tooltip-Statistik sichtbar. Registrierter Enginepatch nach
`garrison-blocked-exit.patch`, beide Reverse-Checks intakt. Historische Replay-
Simulationsparität über diesen Enginefix nicht zertifiziert.
Boden: Fahrspuren nur in Radspuren, Erdvariation, breitere/abgerundete Hofpfade,
schmaler unregelmäßiger Uferstreifen und auslaufendes Kai-Pflaster. Planfelder komplett
unverändert. 97 TS / 30 Python Tests, 1.920 Pläne, native 2–16/Parität erfolgreich.
Installiert `urban-FQEUUX`; AS/CA-DLL-Hashes identisch mit sechsfach getestetem Build.
Debugstarter geprüft. Kein Commit/Push/Release, kein Spiel beendet.

**Vorherige Umsetzung:** `urban-ground-finish.md`. Nutzer lehnt den Schleier auf
Hofböden ab und verlangt variierteren Asphalt/fertige Außenränder. Hof-/Wegschnee
zeigt jetzt echten Untergrund zwischen deckenden Quellpixeln, keine aufgemischte
Schneefarbe. Erdflächen nutzen ganzen vorhandenen Dirt-Diamanten statt flächiger
Fahrspuren; Asphalt mit dunkleren Quellton-Ausbesserungen, unregelmäßigen Rissen und
Schneezungen am äußeren Rand. Abgetrennte Erdspäne am Asphalt entfernt. Innenstadt
und Ufer erhalten (erster zu breit angewandter Maskenversuch vor Installation korrigiert).
Alle Planfelder unverändert. Native Sichtprüfung 2/4/8/16P; 95 TS / 27 Python,
1.920 Pläne, native 2–16 und Export-/Pixelparität erfolgreich. Installiert Menü/Start
`urban-DZAcso`, direkter Debugstarter geprüft. Neue Karte generieren. Kein Release.

**Vorherige Umsetzung:** `urban-four-sided-farms.md`. Nutzer wünscht Höfe auf allen
vier geeigneten Stadtseiten und größere Erdflächen mit weicheren Schneerändern.
Zusätzliche Außenparzellen jenseits beider Zufahrtsstraßen werden erst nach dem
Stadtaufbau ergänzt. Erdflächen verbinden Hofraum und tatsächliche Gebäudegrundrisse;
breite, unregelmäßige Schneeränder statt harter Kleckse. Schutzflächen bleiben frei,
bei engen Standorten einzelne Teilflächen kleiner. Alle bisherigen Gebäude (auch
Höfe), Blöcke, Straßen, Starts/Ressourcen und Subblocks in sechs Vergleichen erhalten.
Native Ansichten bei 2/4/8/16P geprüft, inklusive Nachbesserung der zunächst noch
scharfen Randvariation. 93 TS / 27 Python Tests, 1.920 Pläne, native 2–16/Parität grün.
Installiert: Menü/Start `urban-iCwy8J`, Debugstarter 4P42 CheckOnly erfolgreich.
Neue Karte erzeugen. Kein Commit/Push/Release, kein Spiel beendet.

**Vorherige Umsetzung:** `urban-road-edges.md`. Nutzer mag Höfe und raue Straßen,
bemängelte einseitige Hofverteilung, monotone Straßenmuster und Enden im Schneefeld.
Hauptzufahrten reichen jetzt bis an die echte rechteckige Kartengrenze (nicht nur
logische 0/size-Grenzen). Quellpixel-Abschnitte um 180 Grad variiert, Schneereste
zwischen Fahrspuren/an Rändern wechseln. Kein Resampling der Originale. Hofwege
dürfen weiterhin im Schnee auslaufen. Höfe nutzen jetzt auch links/oben liegende
Zufahrten; kleine 2P-Randparzellen berücksichtigt. Keine künstlichen Rückseiten.
Native Ansichten beider Straßenenden und gegenüberliegender Höfe geprüft. Installiert,
Menü/Start `urban-lE1Hmq`; direkter Debugstarter geprüft. Nicht-Dorfgebäude, Starts,
Ressourcen, Brücken, Subblocks und Stadtstraßen in sechs Vergleichsplänen unverändert.
Neue Karten generieren; alte Spiele/Karten unverändert. Kein Push/Release.

**Vorherige Umsetzung:** `urban-rural-snow-tracks.md`. Nutzerkorrektur: Die abrupte
Stadtkante ist ausdrücklich OK, nicht weiter umbauen! Dahinter Erdstellen, kleine
Höfe und Wege, die im Schnee auslaufen. Neuer Bodenpass ergänzt die vorhandenen
Hofgruppen durch unregelmäßige Dirtflächen, verschneite Wegsäume und auslaufende
Spuren. Keine zusätzlichen Gebäude oder Änderungen an bestehenden Planfeldern;
Spielerbauflächen bleiben geschützt. Runde/weiche Erstfassung nach nativer Sichtung
überarbeitet. Finale 4/8/12/16P-Ansichten geprüft. Installiert, Menü/Start `urban-I70U0d`;
`tools/test-urban.cmd` nutzt den neuen Stand, einschließlich Debug-/Visibility-Defaults.
Keine Veröffentlichung. Alte Karten/Partien unverändert; zum Prüfen neu generieren.

**Vorherige Umsetzung:** `urban-rural-compounds.md`. Nutzer verlangte echte ländliche
Randbebauung statt dünnerem Raster und bemängelte verbliebene Stadtgebäude. Explizite
Auswahl niedriger Holzhäuser/Bauernhaus plus Stall/Scheune; Stadtblöcke/Baracken/große
Gemeinschaftsfronten aus neuer Randgenerierung ausgeschlossen, Quellen erhalten.
Zwei-Gebäude-Hofgruppen mit wechselnden Anordnungen, gemeinsamen kompakten Höfen,
unterschiedlichen Abständen/Zufahrten und unregelmäßigen Gehölzgruppen ersetzen
Frontreihen. Hofdetails gezielt statt zufällig an Stadträndern; keine großen Details
vor Scheunen stapeln. Mehrere native Korrekturen und finale 2/4/8/12/16P-Sichtprüfungen.
Installiert, 4P-Menü/Start `urban-Wzp6YL`. `tools/test-urban.cmd` generiert den neuen
Stand direkt. Alte Spiele/Karten unverändert; neu generieren. Keine Veröffentlichung.
Sechs Vorher/Nachher-Pläne: alle Nicht-Dorfgebäude, Straßen, Starts, Ressourcen,
Brücken und Subblock-Zuordnungen unverändert. Spielerbauflächen nicht bebauen.

**Vorherige Umsetzung:** `urban-farm-art.md`. Nutzer hat fünf Wintermotive geliefert
und ausdrücklich NN-Verkleinerung + Nacharbeit erlaubt. Batch35: Bauernhaus, Stall,
Gewächshaus, Holzunterstand halbiert; Brunnen geviertelt. Originale unverändert,
Matte/Schachbrett/Innenlücken bereinigt, echte Pixel/Strukturen erhalten. Alle fünf
in echten generierten Karten nativ geprüft und eingebunden. Gewächshaus/Unterstand/
Brunnen sind Hofdekoration ohne Garnison und benötigen echte ländliche Nachbarn;
nicht nach bloßer Randkoordinate in Industrie/Stadtfronten setzen. Haus-/Stall-
Quellfassade `u` beim Spiegeln zu Zufahrten berücksichtigen. Installiert, 4P-Menü/Start
`urban-Bn2Rr9`. Keine Veröffentlichung. NN-Ausnahme gilt gezielt nur für diese fünf
neuen Motive, nicht als Erlaubnis zur Größenänderung akzeptierter alter Grafiken.
**Damals noch offen:** Hofgruppen-/Outskirts-Grammatik. Diese wurde inzwischen im
oben beschriebenen Rural-Compounds-Pass umgesetzt, nicht schon beim Artimport.

**Vorherige Umsetzung:** `urban-industrial-snow-edge.md`. Nutzer mag die Industrie,
will nur Pflasterzungen/Einfassung weg. Äußere Ladetür-Wege waren die Ursache des
Pflasterrahmens; jetzt begehbarer Schnee ohne zusätzliche Eingangspads. Reine
Darstellungsänderung: komplette Layouts und map.bin von sechs Beispielen unverändert
gegen archivierte Vorgänger. Native Randansichten beider Spiegelungen +8P geprüft,
lokal installiert, 4P-Menü/Start `urban-lalQpG`. Kein Commit/Push/Release.
**Nächster gewünschter Umfang:** Outskirts — weniger dicht, Holzbuden, eventuell
Bauernhöfe am Rand; inzwischen siehe Rural-Compounds-Pass oben. Gelobte Industrieanordnung erhalten.

**Vorherige Umsetzung:** `urban-space-roles.md`. Nutzer mag die Richtung; gezielter
Park-/Platz-Pass statt Komplettumbau. Garten/Spielbereich/Platz haben unterschiedliche
Wege-/Ausstattungs-/Pflanzregeln. Neue echte Quellpixel-Picknickgruppe (Tisch + zwei
Bänke), Batch34, ohne alte Bodenplatte, aktiv in Gärten. Kleine gepflasterte
Platzmittelpunkte, keine Bäume durch Pflaster, industrielle Außen-Ausläufer begrenzt.
Native 4/8/12P + Detailansicht des neuen Actors geprüft; installiert, 4P-Menü/Start
`urban-OdKbd6`. Wohnhof-Gebäudegruppierung NICHT neu entworfen, bleibt offen.
**Nutzerkorrektur:** Das isolierte umzäunte Objekt unten rechts im Screenshot war
der Bauhof eines KI-Spielers. Nicht als Scenery-Fehler behandeln oder entfernen!
Spielerbauflächen unverändert. Kein Commit/Push/Release.

**Vorherige Umsetzung:** `urban-team-size-and-bridges.md`. Nutzer findet die Richtung
bereits gut, also nicht alles umwerfen. Gewünschte Brückenstaffel `ceil(players/2)+1`
und größere Teamkarten umgesetzt: 2P=56, 4P=64 logische Seitenlänge, danach +8 pro
Paar bis 16P=112. Zusätzliche Brücken an beide Uferstraßen angebunden, ohne schmale
Restquartiere. Native 2/4/8/16P-Bewegungsprüfungen und 2–16P-Generierung bestanden;
lokal installiert, 4P-Menü/Start `urban-eAMsqk`. Kein Push/Release.
Feinere Hof-/Platz-/Dorf-/Industriegestaltung weiterhin offen; die Größen-/Brücken-
Änderung ist kein Abschluss dieser anderen Arbeit.

**Vorherige Umsetzung:** `urban-neighborhood-wfc.md`. Nutzer hat hybriden WFC-Ansatz
befürwortet. Erste echte Blockgrundriss-WFC integriert: Entropieauswahl, beidseitige
Constraint-Propagation, Backtracking/Budget, kompakte Hofvorlagen und passende
Gartenfront-Parzellen vor Gebäudepackung. Statisch eingebetteter reiner Solver,
kein Node/require im Spiel. 4P/8P/12P nativ geprüft, installiert, 4P-Menü/Start
`urban-tyrlQN`. 15P-Allokation durch Fundamentcache/frühe Ablehnung belegter Plätze
behoben, Speicherlimit unverändert. Kein Commit/Push/Release.
**Grenze:** Noch keine WFC pro Einzelgebäude, Durchgang, Werkshof oder Dorfgruppe;
Detailplatzierung bleibt bestehend. Nicht aus dem Solver/Testzahlen behaupten, dass
die Stadtgestaltung jetzt vollständig fertig ist. Nächste feinere Bausteingrammatik
mit echten quellkompatiblen Anschlüssen und nativer Sichtprüfung weiterentwickeln.

**Vorherige Umsetzung:** `urban-destinations.md`. Parkwege führen zu Aufenthalts-
bereichen statt automatischen Kreuzen; lokale Schleifen/Stummel nur mit erhaltenen
Tür-/Sitz-/Spielzugängen entfernen. Weniger Monumentalflügel, begrenzte Wiederholung,
Vorplätze an tatsächlichen Eingängen, zusätzliche Bepflanzung. Dorfhäuser können
kurze gemeinsame Zuwege nutzen; Gartenfronten bevorzugen niedrigere Silhouetten.
4P/8P/12P und Dorfrand nativ geprüft, final installiert; 4P-Menü/Start `urban-0A3bVf`.
15P-Speicherregression durch weniger temporäre Graph-/Validierungsobjekte behoben,
256-MiB-Jint-Limit unverändert. Details/Fehlversuche und finale Belege im Dokument.

**Vorherige Umsetzung:** `urban-place-making.md`. Schwarze Industrieflächen durch
Quellpflaster ersetzt, äußere Hof-Halos und Dorfhaus-Bodenrechtecke entfernt.
Randdetails an echte Gebäude/Zugänge gebunden; kleine Baumgruppen, variierende
Dorfstraßenränder und runde Enden. Parks mit inneren Wegen und Sitzgruppen.
Ufer-Fassadenfolgen entkoppelt, Übergewicht gelber Wohnblöcke korrigiert; schmale
Häuser können gemeinsame Straßenfronten bilden. 4P/8P/12P nativ iteriert,
final installiert und 4P-Menü/Start geprüft (`urban-k1kx4Z`). Spielerbauland,
Zugänge, Wirtschaft und gepaarte Bezirke geschützt. Keine pauschale Kunst-/Balance-
Abnahme daraus ableiten. Keine Veröffentlichung.

**Vorherige Umsetzung:** `urban-alpha-audit.md`. Gesamten Actor-Art-Bestand gesichtet;
aufgesetzte Gebäude-Geländeplatten und verbliebene Park-/Brunnen-Bodenkacheln
bereinigt. Fahrzeuge freigestellt, Brückenrest am Wärterhaus entfernt. Spielgeräte
stehen einzeln auf dem Kartenboden. Gebäudeverankerung und Belegung geschützt.
Native Nahaufnahmen nachbereinigt; final installiert, 4P-Menü/Start bestätigt
(`urban-xy4fve`). Originale/alte Karten bleiben erhalten. Details und Belege im Dokument.

**Vorherige Umsetzung:** `urban-compact-quarters.md`. Fehlerhafte Dorfrand-Einstufung
auf kleinen Karten korrigiert; übergroße Blöcke durch zusätzliche gepaarte Straßen
geteilt. Reguläre Wohnblöcke erhalten mehr Wohnparzellen statt weiterer Amtsplätze.
Bauflächen/Wirtschaftsziele bleiben geschützt. Finale Ansichten 4P/8P/12P geprüft,
regulär installiert und 4P-Menü-Generierung/Start bestätigt (`urban-0rPZMe`).

**Vorherige Umsetzung:** `urban-public-space-rework.md`. Beanstandete Parkinsel durch
separat platzierte Bank, Mülleimer und kahle Bäume ersetzt; alte vorgebackene
Park-/Sitzgruppen aus neuer Generierung ausgeschlossen, Originale erhalten.
Äußere Geländesockelwand der Winterhütte entfernt; Hausfundament/Treppe bleiben.
Nativ auf 8P/12P geprüft, final installiert, neue 8P-Menü-Generierung gestartet.
Der damals noch offene Brückenwärter-Crop wurde inzwischen im Alpha-Audit bereinigt.

**Neuester Stand Schnee:** `urban-snow-integration.md` und `urban-snow-edges.md`.
Nutzer lobte die Mitte und beanstandete links/rechts: beidseitige unregelmäßige
Randübergänge ergänzt, Innen-Patches bewahrt. Versuch brauner Tau-Ränder direkt an
Parkwegen nach nativer Prüfung vollständig verworfen; schmale Wege unverändert.
Regulärer Build inzwischen nach Ende des Nutzerspiels installiert; frische
8P-Menü-Generierung bis Spielstart geprüft. Kein Spiel gestoppt, kein Push/Release.

**Vorherige Nutzerkritik:** sehr unterschiedliche Flussseiten, schlecht ausgeschnittenes
Brückenwärterhäuschen und weiterhin mangelhafte Schneeintegration. Siehe
`urban-bank-fairness.md`: gekoppelte Bezirke/Straßen, beidseitige öffentliche Plätze
und getrennte Gebäudequoten beseitigen die systematische Ufer-Bevorzugung.
Die Ufer-Fairnessarbeit allein korrigierte weder den Brückenwärter noch den Schnee.
Die anschließende Boden-Schneearbeit steht oben; der Brückenwärter-Ausschnitt bleibt
offen. Keine pauschale grafische Fertigmeldung aus Generierungs-Testzahlen ableiten.

### Aktuelle Benutzerpriorität: zusammenhängende Block-Innenräume

Siehe `urban-neighborhood-blocks.md`: der neue lokale Stand teilt Straßenblöcke in
Wohnbereiche, Parks und eigene öffentliche Grundstücke. Keine zufällige vollständige
Restflächenfüllung mehr; die riesige industrielle Mauer ist aus der Platzierung
entfernt. Feuerwehr-/Polizeihöfe bleiben frei von fremden Gebäuden. Verbundene
Pflasterwege und passende native Bewegungsproben sind vorhanden; Runtime-Kit und
lokaler Build wurden erneuert. Kein Push/Release dieses Folgestands.

Nachtrag 2026-11-30: `urban-path-kit.md` — neue schmale Pflasterwege und Gassen
wurden aus gelieferten Motiven ausgeschnitten, gespiegelt und zu Ecken/T-Stücken/
Kreuzungen zusammengesetzt; beide Exporter und das Runtime-Kit verwenden sie.
Feuerwehr-/Polizeifahrzeuge sind inzwischen freigestellt und eingebunden:
pro Feuerwehr zwei Löschfahrzeuge, pro Polizei jetzt wieder Limousine und neuer
Minibus auf separaten Stellplätzen neben dem freien Vorhof. Nutzer hat die alte
Größe/Buskamera abgelehnt: Scale 0.5 bleibt; neues Motiv aus batch31 eingebunden,
alter Bus weiter ausgeschlossen. Siehe `urban-loop-review.md` für die letzten
Prüfschleifen, behobene kleine-Map-Generierungsfehler und vollständige Testnachweise.
Siehe `urban-visual-corrections.md` für korrigierte Pflastermasken, Bus-Prompt und
weiter offene sichtbare Fehler (Sockel, Landschaftsanschlüsse, Dorfübergänge). Siehe `urban-service-vehicles.md`
für Quellen, letzte native Sichtprüfung und Tests. Nicht erneut dieselben
Fahrzeugmotive anfordern.

Weiter offen: sichtbare Landschaftssockel an Originalmotiven, echte Tor-/Türkalibrierung,
Fußwege innerhalb bisher komplett blockierter Parkmotive sowie Übergänge der
Dorfwege. Einsatzfahrzeuge/Stellplätze sind eingebunden. Der erhöhte Parkplatz-
Bildbaustein wird nicht mehr in ebenen Quartieren erzwungen. Nicht aus erfolgreichen
Wegtests eine vollständige Art-/Gameplay-Abnahme ableiten. Der alte statische
Prototyp wurde inzwischen tatsächlich regeneriert und nativ geprüft; der veraltete
Kataloghash-Test ist behoben (66/66 TS-Tests). 3.072 finale Generierungsfälle und
zusätzliche native Regressionen liefen ohne Fehler; Details im Loop-Bericht.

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
