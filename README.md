# Kebap Shift

Browser-Dönersimulator mit Three.js, TypeScript und Vite.

## Projektstruktur

- `src/`: Spielcode, inklusive `save.ts` für Spielstände über die Server-API.
- `index.html`: Einstiegspunkt für Vite und Cloudflare Pages.
- `functions/api/game/`: Cloudflare Pages Functions für D1-Spielstände und serverseitige Regelprüfung.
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

In Cloudflare Pages unter **Settings → Bindings → Add → D1 database** die Variable `DB` mit der Datenbank `kebab-saves` verbinden. Für Production (und bei Bedarf Preview) einstellen und neu deployen. Die API erstellt ihre Tabellen und Indizes bei der ersten Anfrage automatisch. Die Functions müssen im Repository-Wurzelordner liegen, der Build-Output bleibt `dist`.

Offizielle Dokumentation: https://developers.cloudflare.com/pages/get-started/git-integration/

## Lokal

`npm ci`, danach `npm run build`. Die lokale Spielen.html lässt sich ohne Server spielen, Speichern und Laden benötigen die Pages-API. Für lokale API-Entwicklung den Entwickler-Build mit Wrangler Pages Dev und D1-Binding `DB` starten.

Nach **jeder Codeänderung** muss `npm run build` erfolgreich durchlaufen, bevor die Änderung als fertig gilt. Das aktualisiert neben dem Pages-Build auch die lokale `Spielen.html`. `npm run build:pages` allein aktualisiert diese Datei nicht.

`npm run dev` und `npm run build:developer` enthalten T und die Gelbe Soße. Für eine separate Entwickler-Website `npm run build:developer` mit Ausgabe `dist-developer` verwenden. Ihre Pages-API benötigt für diese Inhalte die Umgebungsvariable `DEVELOPER_CONTENT=1`. Für kebap-shift.de gilt der öffentliche Build aus `dist`.

## Mehrspieler

Am Laden-PC unter **Mehrspieler** nach dem Tutorial eine Runde öffnen. Ein Gast kann über **Spiel laden / beitreten** mit dem sechsstelligen Code dazukommen. Der Host speichert die Welt. Beim Schließen der Runde wird der Code ungültig. Die Funktion verwendet dieselbe D1-Bindung `DB` wie die Spielstände. Die Tabellen werden automatisch angelegt.

## Spielstände

Spielstände liegen ausschließlich in D1. Der 32-stellige zufällige bzw. kryptografisch abgeleitete Hex-Code ist der geheime Wiederherstellungsschlüssel und funktioniert geräteübergreifend. Alle fünf Minuten wird der aktuelle Spielstand unter demselben Code aktualisiert. Auch manuelles Speichern aktualisiert diese Welt. Beim Laden wird der ursprünglich eingegebene Code weiterverwendet. Gleichzeitige Sitzungen erhalten bei überholten Revisionen einen Konflikt, damit ein neuerer Stand erhalten bleibt. Sitzungscookies sind HttpOnly, Secure und SameSite=Strict; Codes werden gehasht gespeichert. Lokale Altspielstände werden nicht übernommen. Die Sprache und Charaktereinstellungen bleiben reine Browserpräferenzen.

Der Server berechnet beim Speichern den Saldo, Bestellfortschritt, Möbelkäufe und Warenansprüche aus validierten Spielaktionen und prüft den Snapshot. Die Physik und einzelnen Kochaktionen bleiben im Browser. Ein manipulierter Client kann regelkonforme Aktionen simulieren; für vollständige Anti-Cheat-Autorität müssten alle Spielaktionen serverseitig simuliert werden. Es gibt keine Echtgeldtransaktionen.

