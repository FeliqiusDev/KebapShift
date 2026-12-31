# Einstieg für die nächste KI

Stand: 22.12.2026. Projektordner auf Felix' PC: `C:\Users\Feliqius\KebapShift`.

## Was ist Kebap Shift?

Ein eigenständiger First-Person-3D-Dönersimulator mit grober Retro-Texturierung, Low-Poly-Modellen und nächtlicher Atmosphäre. Die grafische Simulation und Interaktionen laufen im Browser. Three.js, TypeScript und Vite bilden die technische Basis. Spielstände und die wirtschaftliche Regelprüfung laufen über Cloudflare Pages Functions und D1. Zwei Spieler können sich online denselben Laden teilen. Der Spieler bereitet Döner zu, bedient die Kundenschlange, kassiert und kümmert sich um das Inventar.

## Starten und bauen

- Für Felix: `Spielen.html` direkt im Browser öffnen (Spiel ohne Speicherung). Für Spielstände die veröffentlichte Pages-Website nutzen. `index.html` leitet beim Öffnen als lokale Datei auf `Spielen.html` weiter.
- Für Entwicklung: im Projektordner `npm ci` (wenn Abhängigkeiten fehlen), dann `npm run dev`.
- **Pflicht nach jeder Codeänderung: `npm run build` ausführen und den erfolgreichen Abschluss abwarten, bevor die Arbeit als fertig gemeldet wird.** Das gilt für jede KI bzw. jedes Modell und auch für kleine Änderungen. Nur `npm run build:pages` reicht für Felix' lokale Ansicht nicht: Der vollständige Build prüft TypeScript, erzeugt Pages und Developer-Build und aktualisiert die direkt startbare `Spielen.html`. Wenn der Build fehlschlägt, Ursache beheben und `npm run build` erneut ausführen. `Spielen.html` nie direkt von Hand bearbeiten.
- Versionen stehen in `package.json` und `package-lock.json`. Aktuell Three.js 0.180, TypeScript 5.9, Vite 7.
- Für Browsertests werden Playwright Core und Edge genutzt. Die Testskripte im Projektordner starten Edge und bündeln die Quellen mit esbuild, meist als lokale Testseite. Beispiel: `node tests/pointer-test.mjs`. Für D1-Tests: Node 22.13+ mit `node:sqlite`, `npm run test:saves`. `SAVE_ONLY=1` beim Startup-Test konzentriert sich auf Tutorial und Save/Load. Prüfe vor Ausführung, ob der jeweilige Test noch zur aktuellen Spiellogik passt.

Hinweis zur bisherigen Entwicklungsumgebung: Eine Staging-Kopie namens `shift` im ChatGPT-Projekt wurde verwendet, weil der eigentliche Projektordner außerhalb des beschreibbaren Bereichs lag. Falls du ebenfalls so arbeitest, prüfe vor Änderungen die Übereinstimmung mit Felix' echten Dateien. Kopiere nach dem Build gezielt die geänderten Dateien und die generierte HTML zurück. Der echte Projektordner ist maßgeblich.

- Cloudflare Pages: Repository-Wurzel, `npm run build:pages`, Ausgabe `dist`, Node 22. D1-Binding `DB` → `kebab-saves`. Details in README.md.
- Quellmodule liegen in `src/`, Tests in `tests/`, Buildskripte in `scripts/`, statische Pages-Dateien in `public/`.

„Skip to Game“ startet in der lokalen Spielen.html und auf localhost eine eingerichtete Testrunde ohne Intro, Tutorial oder Speicherung. Über Hauptmenü → Neues Spiel beginnt wieder der normale Ablauf im Lieferhof. Nach dem Klingeln holt der Gast sein Essen ab. Links am Tresen gelangst du zu den Tischen. Schmutzige Teller mit E aufnehmen und hinten an der Spüle reinigen.

## Steuerung

Englisch ist die Standardsprache; Deutsch kann in Settings → Language gewählt werden. Auf Touchgeräten erscheint automatisch das mobile Layout mit Joystick, Wischkamera, Interact, Alt action, Jump, Throw, Sprint, Crouch, Emotes und Pause. Die Hotbar ist antippbar. Im PC stehen Touch-Schaltflächen zum Scrollen, Zurück und Schließen bereit. Tablet-Tastaturen unterstützen zusätzlich WASD, Pfeiltasten zur Kamerasteuerung, E, R (alternative Aktion), Q, 1–3, F, Shift und Ctrl.

| Eingabe | Funktion |
|---|---|
| WASD, Maus | Laufen, Blickrichtung |
| Shift / Ctrl / Space | Sprinten / ducken / springen |
| E oder Linksklick | Objekt benutzen, aufnehmen, ablegen |
| Linksklick auf Koffer / Schlüssel | Startkapital erhalten / Schlüssel in Hotbar aufnehmen |
| E oder Linksklick auf Personaltür | Mit ausgerüstetem Schlüssel einmalig aufschließen |
| E/Linksklick auf gefülltes Gemüsefach | Offenen Döner auf dem Brett direkt belegen. Bei mehreren offenen Dönern oder frei stehendem Teller anschließend den gewünschten Döner anklicken. Rechtsklick bricht die Auswahl ab. |
| Rechtsklick auf abgelegte Warenkiste | Öffnen/schließen; E/LMB entnimmt aus geöffneter Kiste eine Einheit |
| E/Linksklick am Spülbecken | Dreckigen Teller automatisch in vier Sekunden spülen (auch Rechtsklick möglich), Bewegung bricht ab |
| 1, 2, 3 / Mausrad | Hotbar wechseln, erneute Nummer wählt den Slot ab |
| Q kurz | Gegenstand fallen lassen (große Möbelpakete auf dem Boden absetzen) |
| Q oder Linksklick halten und loslassen | Wurf mit pendelnder Stärke, auch große Möbelkartons; kurzer Linksklick interagiert wie gewohnt |
| F halten, Maus bewegen, loslassen | Emote auswählen |
| Escape | Pause, Maus freigeben |
| E/Linksklick am Monitor oder PC | Kebab OS öffnen, Kamera fährt zum Bildschirm |
| Pfeil hoch/runter, Enter oder Linksklick im PC | Bestand/Einkauf auswählen und öffnen |
| Escape im PC | Eine Seite zurück; im PC-Hauptmenü schließen und ins Spiel zurückkehren |
| Pfeile/Mausrad, PageUp/PageDown, Home/End auf Bestand | Durch die Bestandsliste scrollen |

Im Kebab OS unter Einstellungen lassen sich Helligkeit und Lichtfarbe direkt am Monitor regeln. Bei gesperrtem Licht die Sicherungen an der linken Personalraumwand prüfen. Die rote Wippe schaltet den gesamten Laden.

Unter Einstellungen → Charakter lassen sich Kategorien einzeln öffnen. Die Vorschau lässt sich mit Maus, Touch und Pfeiltasten drehen. Escape oder Zurück führt zur Kategorienübersicht. Kaufoutfits setzen einen aktiven Online-Spielstand voraus, der bereits einmal gespeichert wurde. Nach dem Kauf erneut speichern.

Die Morgen-Checkliste verlangt den Hauptschalter am Sicherungskasten und das offene Schild an der Vordertür. Das Schild mit E wenden. Der erste Gast kommt frühestens zehn Sekunden, nachdem beide Punkte erfüllt sind. Ab 20:00 zeigt die Checkliste nach dem letzten Gast den Zustand von Ladenschild und Sicherungen. Zum Tageswechsel den Laden schließen, alle Lichtkreise trennen und am Schlafsack rechts vom Container E drücken. Im Rückblick „Nächsten Tag starten“ wählen.

Lokal auf localhost oder in Spielen.html öffnet gehaltenes T das Entwickler-Uhrzeitrad. Mit der Maus 07:00, 12:00, 16:00 oder 20:00 wählen und T loslassen.
Im Entwickler-Build schaltet **U** während des Spiels die Einblendungen und Tutorialmarkierungen für Aufnahmen aus oder wieder ein.
Im lokalen Entwickler-Build öffnet **K** den Order-Editor. Er bietet nur gerade verfügbare Zutaten, Getränke und Pommes an und ersetzt die aktuelle Order, ohne den Gast zu wechseln; ohne aktiven Gast gilt sie für den nächsten.

In der Online-Version nach dem Tutorial am Laden-PC **Mehrspieler** öffnen und einschalten. Ein Gast gibt den sechsstelligen Code unter **Spiel laden / beitreten** ein. Der 32-stellige Speichercode lädt weiterhin den eigenen Spielstand.

## Arbeitsablauf

1. Root-`AGENTS.md` und diese AI-Dokumentation lesen.
2. Betroffene Quellmodule über die Übersicht in ARCHITEKTUR.md lokalisieren. Nur benötigte Abschnitte lesen, z. B. mit `rg -n`.
3. Aktuellen Stand prüfen. Kleine, kompatible Änderungen bevorzugen. Bestehende Modelle, APIs und Verhalten wiederverwenden.
4. TypeScript, Build und betroffene Funktionen in einem Browser testen. Bei visuellen Veränderungen Screenshots aus sinnvollen Spielpositionen kontrollieren.
5. Die lauffähige HTML neu erzeugen, geänderte Dateien in Felix' Projekt speichern und STAND.md sowie TODO.md bei Bedarf aktualisieren.

Felix legt besonderen Wert auf glaubwürdige räumliche Anordnung, korrekte Hitboxen, flüssige Animationen, keine Item-Duplikation und den bestehenden Retro-Stil. Vorherige Wünsche sind im aktuellen Funktionsstand festgehalten. Bei neuen Features entscheidet Felix über den Umfang.
