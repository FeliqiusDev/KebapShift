# Einstieg für die nächste KI

Stand: 21.12.2026. Projektordner auf Felix' PC: `C:\Users\Feliqius\KebapShift`.

## Was ist Kebap Shift?

Ein eigenständiger First-Person-3D-Dönersimulator mit grober Retro-Texturierung, Low-Poly-Modellen und nächtlicher Atmosphäre. Die Spiellogik läuft vollständig im Browser. Three.js, TypeScript und Vite bilden die technische Basis. Es gibt aktuell keinen Server, Login, Shop mit Echtgeld oder Online-Mehrspielermodus. Der Spieler bereitet Döner zu, bedient die Kundenschlange, kassiert und kümmert sich um das Inventar.

## Starten und bauen

- Für Felix: `Spielen.html` direkt im Browser öffnen. `index.html` leitet beim Öffnen als lokale Datei auf `Spielen.html` weiter.
- Für Entwicklung: im Projektordner `npm ci` (wenn Abhängigkeiten fehlen), dann `npm run dev`.
- Für die finale Version: `npm run build`. Das Skript führt TypeScript-Prüfung, Vite-Build und `node standalone.mjs` aus. `scripts/standalone.mjs` bettet das erzeugte JS aus `dist/` in die HTML-Datei ein. `Spielen.html` nie direkt von Hand bearbeiten.
- Versionen stehen in `package.json` und `package-lock.json`. Aktuell Three.js 0.180, TypeScript 5.9, Vite 7.
- Für Browsertests werden Playwright Core und Edge genutzt. Die Testskripte im Projektordner starten Edge und bündeln die Quellen mit esbuild, meist als lokale Testseite. Beispiel: `node tests/pointer-test.mjs`. Prüfe vor Ausführung, ob der jeweilige Test noch zur aktuellen Spiellogik passt.

Hinweis zur bisherigen Entwicklungsumgebung: Eine Staging-Kopie namens `shift` im ChatGPT-Projekt wurde verwendet, weil der eigentliche Projektordner außerhalb des beschreibbaren Bereichs lag. Falls du ebenfalls so arbeitest, prüfe vor Änderungen die Übereinstimmung mit Felix' echten Dateien. Kopiere nach dem Build gezielt die geänderten Dateien und die generierte HTML zurück. Der echte Projektordner ist maßgeblich.

- Cloudflare Pages: Repository-Wurzel, `npm run build:pages`, Ausgabe `dist`, Node 22. Details in README.md.
- Quellmodule liegen in `src/`, Tests in `tests/`, Buildskripte in `scripts/`, statische Pages-Dateien in `public/`.

## Steuerung

| Eingabe | Funktion |
|---|---|
| WASD, Maus | Laufen, Blickrichtung |
| Shift / Ctrl / Space | Sprinten / ducken / springen |
| E oder Linksklick | Objekt benutzen, aufnehmen, ablegen |
| Linksklick auf Koffer / Schlüssel | Startkapital erhalten / Schlüssel in Hotbar aufnehmen |
| Rechtsklick auf Personaltür / Gemüsefach mit Zange | Mit ausgerüstetem Schlüssel einmalig aufschließen / Zange zurücklegen |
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

## Arbeitsablauf

1. Root-`AGENTS.md` und diese AI-Dokumentation lesen.
2. Betroffene Quellmodule über die Übersicht in ARCHITEKTUR.md lokalisieren. Nur benötigte Abschnitte lesen, z. B. mit `rg -n`.
3. Aktuellen Stand prüfen. Kleine, kompatible Änderungen bevorzugen. Bestehende Modelle, APIs und Verhalten wiederverwenden.
4. TypeScript, Build und betroffene Funktionen in einem Browser testen. Bei visuellen Veränderungen Screenshots aus sinnvollen Spielpositionen kontrollieren.
5. Die lauffähige HTML neu erzeugen, geänderte Dateien in Felix' Projekt speichern und STAND.md sowie TODO.md bei Bedarf aktualisieren.

Felix legt besonderen Wert auf glaubwürdige räumliche Anordnung, korrekte Hitboxen, flüssige Animationen, keine Item-Duplikation und den bestehenden Retro-Stil. Vorherige Wünsche sind im aktuellen Funktionsstand festgehalten. Bei neuen Features entscheidet Felix über den Umfang.
