# Kebap Shift – Hinweise für KI-Coding-Assistenten

Dieses Projekt ist Felix' eigenständiger Browser-Dönersimulator. Lies vor Änderungen die folgenden Dateien in dieser Reihenfolge:

1. [AI/START.md](AI/START.md) – Einstieg, Build, Steuerung und Arbeitsweise.
2. [AI/ARCHITEKTUR.md](AI/ARCHITEKTUR.md) – Zuständigkeiten der Dateien, Datenfluss und wichtige Schnittstellen.
3. [AI/STAND.md](AI/STAND.md) – implementierte Funktionen und beizubehaltendes Verhalten.
4. [AI/TODO.md](AI/TODO.md) – offene Vorhaben, Prüfbedarf und Änderungsprotokoll.

Danach lies gezielt die betroffenen Quellcodefunktionen. Der aktuelle Code und die neueste Anweisung von Felix haben Vorrang.

- Änderungen in den TypeScript-Quelldateien unter `src/` und gegebenenfalls in `index.html` vornehmen. `Spielen.html` ist die generierte, direkt im Browser startbare Spielversion.
- Nach Codeänderungen `npm run build` ausführen und die betroffenen Spielabläufe prüfen. Die neue `Spielen.html` gehört zur Auslieferung. Für Cloudflare Pages `npm run build:pages`, Ausgabe `dist/`. Tests liegen in `tests/`.
- Retro-Low-Poly-Stil, Performance und vorhandene Spielmechaniken bewahren. Keine unnötigen Umbauten.
- Keine destruktiven Aktionen, keine kostenpflichtigen Dienste und keine Git-Historienumschreibung ohne ausdrückliche Zustimmung.
- Keine Geheimnisse im Frontend. Bei späteren Serverfunktionen Zugriffe, Eingaben, Preise und Berechtigungen serverseitig kontrollieren.
- Nach einer Änderung die relevanten AI-Dateien knapp aktualisieren. Abgeschlossene Aufgaben und tatsächlich getestete Ergebnisse dokumentieren. Offene Punkte ehrlich ausweisen.
- Kommuniziere mit Felix auf Deutsch, locker, direkt und präzise. Führe angefragte Änderungen möglichst selbstständig bis zum nutzbaren Ergebnis durch.
