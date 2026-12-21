# Kebap Shift

Browser-Dönersimulator mit Three.js, TypeScript und Vite.

## Projektstruktur

- `src/`: Spielcode, inklusive `save.ts` für lokale Spielstände.
- `index.html`: Einstiegspunkt für Vite und Cloudflare Pages.
- `public/`: statische Dateien, die beim Build in die Website übernommen werden.
- `scripts/`: Erzeugung der eigenständigen lokalen Spiel-HTML.
- `tests/`: Browsertests; aus dem Projektordner starten.
- `AI/`: Entwicklungsstand und Architektur.
- `dist/`: generierter, veröffentlichbarer Pages-Build.
- `Spielen.html`: direkt per Doppelklick spielbare Version, erzeugt mit `npm run build`.

## Cloudflare Pages

Das GitHub-Repository `FeliqiusDev/KebapShift` mit einem Pages-Projekt verbinden.

| Einstellung | Wert |
|---|---|
| Root directory | Repository-Wurzel |
| Framework | Vite beziehungsweise None |
| Build command | `npm run build:pages` |
| Build output directory | `dist` |
| Node.js | 22 (siehe .node-version) |

Produktionsbranch: `main`.
Der Build enthält ausschließlich die Website-Dateien. Die lokale Spielen.html wird beim Pages-Build nicht benötigt.

Offizielle Dokumentation: https://developers.cloudflare.com/pages/get-started/git-integration/

## Lokal

`npm ci`, danach `npm run dev` für Entwicklung oder `npm run build` für die lokale Spielen.html.

## Spielstände

Spielstände werden über das Pausenmenü gespeichert. Der sechsstellige Code verweist auf einen versionierten, kompakten JSON-Datensatz in localStorage. Identische Daten erhalten denselben vorhandenen Code. Der Browser speichert ausschließlich Daten und rekonstruiert daraus beim Laden die Szene. Codes gelten im selben Browserprofil und auf derselben Website bzw. lokalen Datei. Die spätere Datenbankanbindung erfolgt über die Speicherfunktionen in src/save.ts. Der lokale Client-Zustand ist für zukünftige serverseitige Wirtschaft oder Mehrspielerlogik nicht vertrauenswürdig.
