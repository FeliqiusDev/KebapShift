# Aufgaben und Entwicklungsprotokoll

Stand 20.12.2026.

## Offene Vorhaben aus bisherigen Wünschen

Diese Punkte sind für spätere Entwicklung vorgesehen. Reihenfolge und konkreter Umfang werden mit Felix' zukünftigen Anweisungen bestimmt.

- [ ] Tutorial neu aufsetzen. Das alte geführte Tutorial und Papier-Inspect wurden ausdrücklich entfernt. Spielfreiheit bei einzelnen Arbeitsschritten bewahren.
- [ ] PC als Einkaufsstation. Kamerafahrt beim Interagieren, anklickbare Bestell-UI und echtes Nachbestellen/Lagerbestand. Der PC ist momentan nur ein Modell mit Bildschirm.
- [ ] Weitere Kundenvarianten und eventuell Drive-through-Autos samt Bestell-/Fahrlogik. Fußgänger bedienen die Ausgabe bereits; aktuell keine fahrenden Bestellfahrzeuge.
- [ ] Mögliche spätere Lager-/Nachfüllmechanik für frisches Gemüse und weitere Verbrauchsgüter. Aktuell endliche Rohgemüsevorräte, Brotnachfüllstation und Soßentuben. Leerer Lagerkühlschrank und Regale sind gewollt.

## Technische Prüfaufgaben

Keine der folgenden Aufgaben ist ein bestätigter aktueller Gameplay-Bug. Bei Änderungen am betroffenen Bereich gezielt prüfen.

- [ ] Ältere lokale Browsertests an die inzwischen geänderten Abläufe anpassen: Vier-Kunden-Erwartungen wurden zu zehn, falsche Bestellungen gehen inzwischen ohne Umsatz weg, Gemüse erfordert Messer, Spatel liegen im Wandregal. Die Spielregeln stehen in STAND.md.
- [ ] Neuere Regressionstests aus dem bisherigen Staging bei Bedarf in eine dauerhafte Testsammlung übernehmen. Dateien `throw-test.mjs`, `guest-spit-test.mjs`, `ten-guests-test.mjs`, `tong-position-test.mjs` und `tweaks-test.mjs` wurden dort ausgeführt, liegen zum Zeitpunkt dieser Dokumentation aber nicht im echten Projektordner. Einige ältere Erwartungen passen deshalb nicht mehr; den aktuellen Code als Maßstab verwenden.
- [ ] Bei künftigen Physik- oder Mapänderungen auf Kollisionen bei schnellen Würfen, beweglichen Schubladen, offenen Türen und Kühlschränken prüfen.
- [ ] Bei Änderungen der Rendering-Pipeline die Standalone-Version kontrollieren, inklusive Menü, Pointer Lock, Hotbar-Bildern und Einstellungen. Eine Vite-Warnung zum JS-Bundle über 500 kB ist bei den bisherigen erfolgreichen Builds aufgetreten.

## Test-Einstieg

Die vorhandenen `*-test.mjs` sind eigenständige Browser-Skripte. Häufig bauen sie per esbuild einen Test-Einstiegspunkt, der ausgewählte Funktionen als `window.test` verfügbar macht, und prüfen per Playwright. Edge muss verfügbar sein. Keine Testsammlungs-Konfiguration voraussetzen.

| Bereich | Bestehende Skripte im Projekt |
|---|---|
| Interaktion, Menü/Maus | pointer-test.mjs, check.mjs |
| Inventar & Zubereitung | inventory-test.mjs, meal-test.mjs, prep-test.mjs |
| Kunden & Kasse | orders-test.mjs |
| Spüle | dishwash-test.mjs, water-test.mjs |
| Animation | emote-test.mjs, dance-test.mjs |

Empfohlener Mindesttest je Änderung: TypeScript + Build, relevante Datenzustände, reale E/LMB/Key-Eingabe im Browser, Reset und visuelle Kontrolle falls nötig. Testfälle mit vollen Slots, fehlender Zutat oder bereits belegten Stationen berücksichtigen, wo relevant.

## Zuletzt abgeschlossen

| Änderung | Verifizierter Stand aus vorherigen Arbeiten |
|---|---|
| Außen, Uhr, Müll, Messer, Vorräte, falsche Bestellungen | Build und Browser-Regressionsprüfung (Müllschichten, Sack, Messer, Tausch, Lichtschalter, falsche Übergabe) bestanden. |
| Q-Wurf | Kurzer und langer Tastendruck, Halten, Loslassen, volle/halbe/minimale Stärke, erneute Ladephase, Slotwechsel und Escape geprüft. |
| Kunden-Transformation und Spießwechsel | Geschlossenes/offenes Fenster, Kunden-Drop aufnehmen, voller/leerer Spieß, ausfallende Bestellungen, Reset getestet. |
| Zehn Kunden und Frauenmodelle | Zehn verschiedene Bestellungen komplett abgearbeitet. 85,00 € Gesamtumsatz, Zähler 10/10, Reset und übersprungene Bestellungen geprüft. Sechs weibliche Modelle visuell geprüft. |
| Zangen zurück in Behälter | Alle fünf Zangen am ursprünglichen Platz, Aufnahme und Rückgabe geprüft. Wandregal mit zwei Spateln und Messer. Zehn Bestellungen erneut erfolgreich. |
| Papier, zwei Spatel, leere Grilldeckel und automatische Tellerwäsche (20.12.2026) | Build, beide leeren Grills, Spatelablage mit Fleisch, automatisches Spülen, Bewegungsabbruch und erneutes Starten im Browser geprüft. Zehn Bestellungen erneut vollständig bis 85,00 € getestet. Neuer Test `kitchen-wash-test.mjs`. Alte Waschtests erwarten noch die manuelle Wassersteuerung. |
| Fleischkelle bleibt beim Belegen in der Hand (20.12.2026) | Build, aktiver Slot und Kellenvariante nach Fleischübergabe geprüft. Alle zehn Bestellungen und Küchen-/Spültest erneut bestanden. |
| AI-Dokumentation | Projektstruktur und relevante Quellen geprüft; Dokumentation hinzugefügt. Keine Gameplay-Änderung im Rahmen dieser Aufgabe. |

## Pflege nach jeder Änderung

Ergänze hier kurz das Datum, die geänderten Module, Verhalten, konkrete Tests/Ergebnisse und gegebenenfalls offene Punkte. Aktualisiere STAND.md und ARCHITEKTUR.md, wenn sich Verhalten oder Schnittstellen ändern. Vermeide doppelte Beschreibungen; von den nächsten KI-Assistenten soll nur die jeweils relevante Information gelesen werden müssen.
