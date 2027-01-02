# Aufgaben und Entwicklungsprotokoll

- LKW-Innenraum: Beide Sitze und freie Fußräume per Raycast geprüft. delivery-model-test prüft außerdem zwei Deckenlampen, Lichtgrenzen und die Volumen beim Öffnen, Laden und Schließen. Edge-Sichtprüfung von Kabine, Haube, offener Ladefläche und Heck. Beide Builds, crosswalk-test und book-cargo-timing-test bestanden.

- Lieferwagen in Edge von beiden Seiten und durch die Frontscheibe geprüft. delivery-model-test prüft Aufdruck, Glas, Räder, Kollision, Rampe, Wiederherstellung und zweite Bestellung. crosswalk-test und book-cargo-timing-test bestanden. delivery-flow-test scheitert vor dem LKW-Teil an der Spießprüfung, dining-setup-test an der erwarteten Anzahl der Küchengeräte (6 erwartet, 7 erhalten).

- Alle vier Lichtschalter liegen an der tatsächlichen Wandfläche an. Der Edge-Test prüft die Position der Rahmenrückseiten und das Umschalten. Beide Builds bestanden.

- diner-interactions-test in Edge prüft die Mundposition beim Biss für Dürüm und Döner, den ruhenden Teller, Kontaktstelle und Geräusch eines Spatula-Treffers sowie die neuen Wandschalter. durum-wrap-test und beide Builds bestanden.

- Charaktervorschau wird beim Schließen der Einstellungen sofort entfernt. Der nächste Spielframe stellt die Spielerpose wieder her. avatar-test prüft Abgang ins Pausenmenü, Fortsetzen und erneutes Pausieren in Edge. Beide Builds bestanden.

- Sicherungskasten: Modell und Handgriff in Edge visuell geprüft. breaker-test prüft Tür, Armreichweite, Umschalten erst beim Hebelanschlag, Statusleuchten und Abbruch beim Laden. Bestehende Tutorial- und Lieferprüfungen bestanden.

- KS-Logo an Kasse und Theke: beide Motive und die zentrierte Metallplatte in Edge geprüft. Beide Builds und `Spielen.html` aktualisiert.

- Fassadenrahmen: Vier dünne Metallprofile umschließen das 2487 × 315 Pixel große Panorama. KS-Logos in den versetzten Reihen an Übergängen und Außenkanten ergänzt. In Edge visuell geprüft. wall-posters-test prüft Rahmen, Proportionen, Texturübergänge und beide Build-Ausgaben.

- Fassadenblende auf Dachbreite erweitert. Linke und rechte Musterflächen folgen derselben Musterteilung wie das mittige Originalpanorama. In Edge visuell geprüft. wall-posters-test prüft zusätzlich beide Übergänge pixelweise und die Original-PNGs in beiden Ausgaben. Beide Builds bestanden.

- Fassadenpanorama: 851 × 315 Pixel mit unverändertem Seitenverhältnis mittig auf der gekürzten Blende. Vorder- und Rückansicht in Edge geprüft. wall-posters-test verifiziert Zentrierung, Proportionen und bytegleiche PNG-Kopien für Pages und Standalone. Beide Builds bestanden.

- Ladenfront: Vorderseite bei Dämmerung und Rückseite mit vier Streben bei Tageslicht in Edge geprüft. wall-posters-test prüft das Laden der Fassadenmotive und die PNGs in der Website und Standalone-Datei sowie die Posterpositionen. Beide Builds bestanden.

- Secret-Konfiguration: keine `.env` oder `.dev.vars` in Git-Index oder verfügbaren Refs gefunden. Dev-Server-Konfiguration, beide Builds und `Spielen.html` mit künstlicher `VITE_`-Variable geprüft. Cloudflare-Konfiguration eines konkreten Keys steht separat an, falls eine Function ihn benötigt.

- Hoftor: Zaunpfosten und Asphaltkanten verwenden dieselben Maße. crosswalk-test prüft die Fläche innen und außen an beiden Pfosten sowie den unveränderten LKW-Verkehr. Beide Builds bestanden.

- Zufahrt: crosswalk-test prüft in Edge sieben Markierungen auf dem Asphalt, Anhalten und Weiterfahren des LKW in beiden Richtungen sowie die Vorfahrt für Fußgänger in der Fahrspur eines Autos. book-cargo-timing und beide Builds bestanden.

- Alte Spießanimation: kurzer Abwärtszug ohne Kamerafahrt, an die aktuelle Spießposition angepasst. Edge-Tests für fünf Schnittwinkel inklusive letzter Portion sowie 48 Griffkombinationen bestanden. Beide Builds und `Spielen.html` aktualisiert.

- Lokalisierung: Edge prüft den EN/DE-Wechsel in der Dürüm-Hotbar, zusammengesetzte Küchen- und Bedienhinweise sowie den Sperrstatus auf den 3D-Buchseiten. Öffentlicher Build, Developer-Build und neue `Spielen.html` erfolgreich erstellt.

- Build, Browsertests zum Spieß (5 Winkel inklusive Restportion), Griff/Armlängen, Dürüm, Avatar, D1-Validierung und öffentlicher Build mit CSP/Speichern geprüft. npm audit meldete keine bekannten Advisories. Live-HEAD zeigt den älteren Header-Stand. Pages/D1-Produktionskonfiguration und serverseitige Simulation der Küchenaktionen sind offen. Der große Startup-Test bleibt beim Einsammeln des Startgelds hängen (0 statt erwartetem Guthaben); die unabhängigen Online-Speichertests liefen durch.

- Armbewegungen: Build, tutorial-shift (inkl. drei Schneideplätzen), held-arm und durum-wrap bestanden. Spülen, Schneiden und Wickeln in Edge per Screenshots geprüft. Multiplayer-Fremdansicht offen.

- Build und Edge-Tests bestanden: tutorial-shift (Teller und genau eine unverzerrte Uhr in fünf Spülphasen), held-arm (48 Kombinationen), durum-wrap, book-cargo-timing (Silhouette vor und Produktbild nach Freischaltung).

- Tutorial und Küche: Build, Edge-Tests tutorial-shift (Abgang, DE/EN, letzte Wäsche, 3 s, Spieß), tutorial-order-display, held-arm (48 Fälle) und durum-wrap bestanden. Ältere Tests customer-orders (Gast noch unterwegs), chopping (fresh setup) und serving (erwartet 0.9.2) offen.

- Entwickler-Levelaufstieg mit L ohne Zeitlimit. Tastaturwiederholungen bleiben durch die Keydown-Prüfung gesperrt.

- Spatel-Treffer platzieren den Comic-Effekt am Kontaktpunkt. Getroffene Gäste verlassen den Laden über eine kollisionsgeprüfte Route zur Eingangstür.

- Ali bestellt zusätzlich Wasser. Auftritte benötigen Englisch und aktivierten Streamermodus. Server prüft den Zeitpunkt des Auftritts und die Einstellungen.

- Alis Abschied dauert länger. Ein animierter roter Pixel-Kussmund fliegt beim Handkuss vom Mund weg.

- Tutorial-Pfeil folgt geglätteten, kollisionsgeprüften Routen mit kontinuierlicher Position und Drehung.

- Zusätzliche Fleisch-, Gemüse- und Soßenportionen lassen sich unabhängig vom Kundenwunsch auflegen. Je Zutat sind maximal zwei Portionen möglich. Die Bestellprüfung meldet überschüssige Zutaten weiterhin.

- 3D-Indexbuch ordnet GUI-Seiten aus Richtung des Tresens korrekt zu. Kamera zoomt vor dem Einblenden der Buchoberfläche heran.

- 3D-Indexbuch auf dem Tresen um 180 Grad ausgerichtet und Seiten in Leserichtung zugeordnet. GUI unverändert.

- Tutorial zeigt einen Bodenpfeil zum aktuellen Interaktionsziel. Die Route berücksichtigt begehbare Flächen und wird bei Bewegung aktualisiert.

- Tutorial mit animiertem Hakenstempel und Freischaltungsführung für Dürüm und Wasser ergänzt. Einkaufsansicht in Food, Drinks und Supplies gruppiert, mit Spielmodellen und scrollender Anzeige.

- 28.12.2026 – Wasser ab Level 10 als bestellbare Lieferung und Flasche im Getränkekühlschrank ergänzt. Kunden können Wasser statt Ayran bestellen. Preis, Bestellprüfung und Speicher berücksichtigen die Getränkesorte.

- 28.12.2026 – Ungestörter VIP Ali bringt seinen benutzten Teller zur Rückgabefläche am Tresen und verabschiedet sich mit zwei Sprechblasen und einer Kussgeste.

- 28.12.2026 – Zutaten und Soßen leuchten nur für noch fehlende Portionen. Die mittlere Fleischmarkierung und der rechte Knopf für Extrafleisch folgen ebenfalls den fehlenden Portionen. Die Bestellanzeige nutzt denselben bearbeiteten Teller.

- Dauerhafte Arbeitsregel für alle KI-Modelle: Nach jeder Codeänderung `npm run build` vollständig ausführen und Erfolg abwarten. Der vollständige Build erzeugt auch `Spielen.html`; `npm run build:pages` allein ist dafür nicht genug. Siehe `AI/START.md`.

- 26.12.2026 – YouTube-Link zwischen Datenschutz und Impressum verschoben. Das quadratische Icon folgt der Höhe der Footer-Buttons.

- 26.12.2026 – YouTube-Kanal @KebapShift im Hauptmenü mit eigenem CSS-Play-Icon verlinkt. Build und Edge-Test für Position, Sichtbarkeit und Öffnen in einem neuen Tab bestanden.

- 26.12.2026 – Möbelvorschau bündelt die Umrisse in zwei Objekte und wird im Menü im Leerlauf vorbereitet. Kollisionsgrenzen werden zwischengespeichert, neue Möbel inkrementell indiziert und bewegliche Grenzen maximal 30-mal pro Sekunde aktualisiert. Verspätete Mausbindungen nach Abbruch oder Fokusverlust werden freigegeben. Build, performance-test.mjs und pointer-test.mjs bestanden. item-physics-test.mjs verwendet noch die entfernte Schublade sink0 und brach dort ab. Keine Messung auf Felix' Rechner.

- 26.12.2026 – Gelbe Soße als optionalen Zusatz am Belegbrett ergänzt. Build, Edge-Kartentest, D1-Speichertests und Mehrspieler-Browsertest bestanden. Geprüft wurden Portionsverbrauch, Weiterbelegen und Verpacken, volle Bezahlung, Haarwechsel und Tropfen beim ersten Bissen, Laden eines veränderten Tischgasts und LieferAlis normale Abholung.

- 26.12.2026 – kebapshift@gmx.de als klickbaren Kontakt für Support und Feedback im deutschen und englischen Impressum ergänzt. Build, generierte Impressumsseiten und Edge-Test bestanden.

- 26.12.2026 – Rötlichen prozeduralen Bodenschatten unter T entfernt. Build und Karten-Browsertest in Edge bestanden.

- 26.12.2026 – T hält die Zigarette durchgehend in der Hand. Leichte Rauchfahnen steigen in den Pausen von der Spitze auf. Beim Zug glimmt die Spitze heller, danach klopft T Asche ab. Build und Karten-Browsertest in Edge bestanden.

- 26.12.2026 – Schwarze Soßenflasche im obersten Fach des Lagerkühlschranks. Ts Pfütze lässt sich pro Tropfen einmal mit animiertem Öffnen und Aufschaben aufnehmen. Anzeige „???“ bzw. „Gelbe Soße“, maximal zehn Portionen, Ausleeren an der Spüle. Build, Edge-Kartentest, D1-Speichertests und der bestehende Mehrspielertest bestanden.

- 26.12.2026 – T hat jetzt die Größe der normalen Kunden, einen schwarzen spitzen Polokragen nach Vorlage und kürzere Rauchpausen von 7–12 Sekunden. Build und Karten-Browsertest in Edge bestanden, einschließlich Namensanzeige auf der neuen Kopfhöhe.

- 26.12.2026 – Die Hoffigur heißt T. Das Fadenkreuz zeigt seinen Namen in der Item-Anzeige an. Build und Karte in Edge geprüft, einschließlich Erscheinen beim Anvisieren und Ausblenden beim Wegschauen.

- 26.12.2026 – Neue Hoffigur an der hinteren rechten Zaunecke mit handgezeichnetem Gesicht, schwarz-grünem Polo und glänzender blonder Haarwelle. Leerlauf, Zigarettenbewegung, Rauch, Öltropfen und Bodenspritzer in Edge geprüft. Build und Karten-Browsertest bestanden.

- 26.12.2026 – Fixes für 0.9.9.7. Aufgeladene Müllsackwürfe in den Hofcontainer entsorgen den Sack und öffnen den Deckel. Abfall erzeugt Partikel. Kühlschrankgriffe funktionieren mit beliebigen gehaltenen Items, Soßen belegen freie Hotbar-Slots. Zentrierte Farbregler und animierter Kopfzoom für Haare, Bart, Brille und Augen. Build, Edge-Küchentest mit Treffer und Fehlwurf, Kühlschranktüren und Ayran-Einräumen sowie Charaktereditor auf Desktop- und Handybreite bestanden.

- 26.12.2026 – Charakterlayout vereinheitlicht. Größere senkrechte Farbregler stehen in allen vier Farbansichten mittig über dem Zurück-Button. Auf kleinen Displays scrollt die Auswahl separat. Build und Edge-Charaktertest mit Desktop-, Handy- und Touch-Ansicht bestanden.

- 26.12.2026 – Midnight Blue und Head Chef haben jetzt vollständige Schürzen. Naturton- und RGB-Regler stehen in vier Charakterkategorien senkrecht nebeneinander. Haare, Bart, Brillen und Augen zeigen Vorschauen aus dem 3D-Modell. Brillen haben passende Fassungen, Bügel und Gläser. Build sowie Charaktereditor-, Tagesablauf- und Küchen-Browsertest in Edge bestanden.

- 26.12.2026 – Die Charaktervorschau beginnt schon nach drei Sekunden ohne manuelle Drehung mit der Rückkehr zur Vorderansicht. Build und Edge-Charaktertest bestanden.

- 26.12.2026 – Version 0.9.9.7. Standardwerte Englisch, Empfindlichkeit 15, Sichtfeld 90, Lautstärke 100 und Renderauflösung 100. Charaktereditor mit sechs Kategorien, je zehn Designs, vier freien Farbwählern und Drehung per Maus oder Touch. Von zehn Outfits sind vier sofort verfügbar, vier an einen bestehenden Online-Spielstand gebundene Käufe und zwei Fortschrittsbelohnungen. Build, Edge-Charaktertest mit Maus und Touch, Tagesablauf und D1-Speichertests bestanden. Geprüft wurden Kaufvoraussetzung, Preis, Absicherung gegen doppelte Käufe und Wiederherstellung von Besitz, Outfit, Farben und Guthaben.

- 26.12.2026 – Lichtkurve für 0.9.9.6 nachjustiert. Nachtlicht um 07:00, Sonnenaufgang ab 08:00, hellster Stand um 13:00, Sonnenuntergang ab 18:00 und Nachtlicht ab 20:00. Build und Tagesablauf in Edge geprüft, einschließlich Zwischenwerten und automatischem Dimmen der Außenleuchten.

- 26.12.2026 – Version 0.9.9.6. Spieluhr steuert Himmel, Nebel, Tageslicht und Außenleuchten. Morgen-Checkliste mit Hauptschalter, Ladenschild und zehn Sekunden Wartezeit. Animierte Speicheranzeige, Soßenfüllstände mit 10/100 Portionen und gezieltem Flaschentausch, Papierpflicht an der Ausgabe und Kühlschrankzugriff mit leerem Karton. Build und D1-Speichertests bestanden. In Edge geprüft wurden die Tageszeiten, der Schichtwechsel per Maus und Touch, die Küchenschritte, die Bestandsanzeige, das manuelle und automatische Speichern sowie der Mehrspielerablauf. Der Startup-Test bestand mit `SAVE_ONLY=1` einschließlich des Tutorials vom Einstieg bis zur Tellerwäsche.

- 25.12.2026 – Dönerspieß stoppt ohne Küchensicherung oder Hauptstrom. Motor, Heizglühen und Fleischabschneiden verwenden denselben Stromzustand. Build und Karten-Browsertest für beide Sicherungen und das separat schaltbare Küchenlicht bestanden.

- 25.12.2026 – Spielton blendet zum Tagesrückblick aus und am nächsten Morgen wieder ein. Build und Tagesablauf-Browsertest mit Prüfung der Audiopegel und der Lautstärkeeinstellung bestanden.

- 25.12.2026 – Helligkeit im Kebab OS auf 50–150 Prozent begrenzt. Ältere Werte werden beim Laden auf die nächste Grenze gesetzt. Build, PC-Browsertest und Karten-Browsertest bestanden.

- 25.12.2026 – Version 0.9.9.5. Die Feierabend-Checkliste erscheint ab 20:00 nach dem letzten Gast. Ladenstatus und Sicherungen werden laufend geprüft. Der grüne Vollbild-Rückblick animiert die Tageszahl und wartet vor dem nächsten Morgen auf den Button. Build, Versionsanzeige im Standalone- und Pages-Build, Tagesablauf per Maus und Touch, Mehrspieler und D1-Speichertests geprüft.

- 25.12.2026 – Lokales Uhrzeitrad über gehaltenes T mit 07:00, 12:00, 16:00 und 20:00. Build und Browsertest für alle vier Zeiten, Emotes und die Sperre auf der offiziellen Domain bestanden.

- 25.12.2026 – Zufallspause zwischen regulären Gästen auf 10 bis 60 Sekunden verlängert. Build und Kundentest für beide Randfälle bestanden.

- 25.12.2026 – Schwarze Blöcke über und unter dem Griff des Mitarbeiterkühlschranks entfernt. Build und Karten-Browsertest für beide Kühlschrankgriffe bestanden.

- 25.12.2026 – Doppelte Sortenbelegung am Salattresen gesperrt, auch beim automatischen Einräumen. Vorhandene Fächer bleiben auffüllbar. Build und Karten-Browsertest mit allen sechs Sorten und alten Zangenportionen bestanden.

- 25.12.2026 – Version 0.9.9.4. LieferAlis orange Abholmeldung steht wie alle Gastmeldungen oben links. Build, Versionsanzeige im Standalone- und Pages-Build sowie Position im Tagesablauf-Browsertest geprüft.

- 25.12.2026 – LieferAli belegt einen von zehn gleich gewichteten Plätzen der reproduzierbaren Kundenauswahl. Eintritt meldet reguläre Gäste oben links und LieferAli oben rechts. Build, Tagesablauf und Mehrspieler geprüft. Die Stichprobe über 10.000 erzeugte Bestellungen lag im erwarteten Bereich.

- 25.12.2026 – Version 0.9.9.3 mit vier Minuten Wartezeit für reguläre Gäste und zwei Minuten für LieferAli. Kassenanzeige in Zutaten, Soßen und Extras/Beilagen gegliedert. Kasse mit abgerundetem Pixelgehäuse, Tastenbeschriftung und gewölbtem Bon verfeinert. Build, Tagesablauf-, Kunden-, Mehrspieler-, Rechts-, SEO- und D1-Tests bestanden. Darstellung im Browser geprüft.

- 25.12.2026 – Kassenmodell und Bestellanzeige überarbeitet. Zutaten, Extras, Produktbilder und Preis erscheinen nur an der Kasse. Über wartenden Gästen steht ein reiner Countdown-Ring. Build sowie Tagesablauf-, Kunden- und Mehrspieler-Browsertests bestanden. Bildschirmaufnahme von Kasse und Ring geprüft.

- 25.12.2026 – Version 0.9.9.2 mit fortlaufenden Spieltagen, Öffnungszeiten 07:00–20:00, wendbarem Schild, kompakten Bestellchecklisten, Schlafsack und gespeichertem Tagesrückblick. Im Browser Ladenschild und Schlafsack über die Interaktion erreicht. Tageswechsel mit ausgeschalteten Lichtkreisen und eingeschaltetem Hauptschalter getestet. D1 prüft Tagesbuchungen und speichert laufende Bestellindizes auch jenseits der alten Kundenliste. Build und Versionsprüfung für Standalone und Pages bestanden.

- 25.12.2026 – Version 0.9.9.1 mit zufälligen Passanten und getrennter Gehspur pro Richtung. Build, Karten-, Rechts- und SEO-Browsertests bestanden. Begegnung vor dem Schaufenster im Screenshot geprüft.

- 25.12.2026 – Volumetrische Lichtkegel an die realen Leuchtflächen von Röhren, Hof- und Fassadenlampen sowie Autos angepasst. Build und Map-Browsertest bestanden, Innen- und Außenbeleuchtung anhand von Screenshots geprüft.

- 25.12.2026 – Version 0.9.9. Straße um 50 Prozent verlängert und Nebel ab dem alten Straßenende. Autos mit weißen Scheinwerfern und roten Rücklichtern erscheinen und verschwinden im Nebel. Gäste gehen nach links oder rechts auf dem Gehweg weiter, während der nächste Gast bereits eintreten kann. Build sowie Karten-, Bestellungs-, Mehrspieler-, Rechts- und SEO-Tests bestanden. Fahrzeuglicht im Screenshot aus dem Gastraum geprüft.

- 25.12.2026 – Personaltür während des Schließens gesperrt. Lichtvolumen mit weichem radialem Abfall und Verdeckung durch die Szene. Build und Map-Browsertest bestanden, Innen- und Außenbeleuchtung anhand von Screenshots geprüft.

- 25.12.2026 – Version 0.9.8.2 mit drittem Mülleimer, Wandventilator und sichtbaren Innen- und Außenlichtkegeln. Build, Map-Browsertest, D1-Speichertest sowie Rechts- und SEO-Browsertests bestanden. Bildschirmfotos von Hof, Gastraum, Mülleimer und Ventilator geprüft.

- 25.12.2026 – Menüversion auf 0.9.8.1 gesetzt. Build und Versionsprüfung in der generierten Spielen.html bestanden.

- 25.12.2026 – Map überarbeitet. Deckenlampen strahlen von den Leuchtflächen nach unten. Die Röhren direkt über den Tischen wurden entfernt. Balken und seitliche Holzleisten reichen bis zur Rückwand. Straßennebel ersetzt den dunklen Hintergrund. Fahrzeuge fahren gelegentlich auf getrennten Spuren. Ayran-Griff vereinfacht, sichtbaren Menü-Infotext entfernt und Fladenbrot mit passender Papierkontur neu modelliert.
- Build, `node tests/map-visual-test.mjs`, `node tests/seo-test.mjs`, `node tests/legal-test.mjs` und `node tests/customer-orders-test.mjs` bestanden. Screenshots für Gastraum, Verkehr und Brot geprüft. Der Map-Test prüft auch Sicherungen, Röstspuren und Papierabdeckung bei einem voll belegten Döner.

- 25.12.2026 – SEO für kebap-shift.de. Statische Robots- und Sitemap-Dateien, kanonische Startseite, deutscher Titel und Beschreibung, Social Cards mit bestehendem KS-Bild und VideoGame-JSON-LD ergänzt. Die sichtbare Menübeschreibung folgt der Spielsprache. Auf der Live-Domain antworteten die bisherigen Robots- und Sitemap-Pfade mit HTML. Der lokale Build liefert die vorgesehenen Dateitypen. Build, `node tests/seo-test.mjs`, `node tests/legal-test.mjs` und `node tests/customer-orders-test.mjs` bestanden. Keine Veröffentlichung vorgenommen.

- 25.12.2026 – Version 0.9.8: Felix Mertens unter Technical Development and Maintenance ergänzt; Personaltür mit Schlüssel über E/Linksklick statt Alternative Action. `npm run build` und `node tests/legal-test.mjs` bestanden. Im Startup-Test funktionierten RMB-Sperre und LMB-Aufschließen; der Lauf scheiterte später an der bereits bekannten, separaten Erwartung zum Türschwenk.


- 24.12.2026 – Rechtsform- und Registerhinweis unter Rezan Yalcin aus Impressum und Datenschutz entfernt. Build und `node tests/legal-test.mjs` für Deutsch und Englisch bestanden.

- 24.12.2026 – Linkvorschau im Format 1200 × 630 an das Browser-Icon angeglichen. Große KS-Initialen sitzen mittig auf demselben dunkelbraunen Hintergrund. Build und Browsertest für PNG-Größe, Bild-URL und Metadaten bestanden.

- 24.12.2026 – Version 0.9.7. Murat wartet im Tutorial unbegrenzt. Nach seiner Tellerwäsche erscheint die Schichtmeldung. In neuen Spielständen folgen zehn Gäste einzeln, mit einer kurzen Pause nach Abholung oder Verlassen des Ladens. LieferAli bleibt in neuen Schichten der siebte reguläre Gast. Ältere Spielstände behalten ihre Bestellliste.
- Build, `node tests/customer-orders-test.mjs`, `npm run test:saves`, `node tests/multiplayer-test.mjs` und `node tests/legal-test.mjs` bestanden. Im Browser wurden die eingeblendete Schichtmeldung, alle zehn nacheinander eintreffenden Gäste, beide Abgangsarten und der alte Kurierindex geprüft.

- 24.12.2026 – Kundenbestellungen haben einen Countdown ab Ankunft am Tresen. Bei Ablauf geht der Gast ohne Umsatz. Das Tutorial erlaubt Murat einen erneuten Versuch. LieferAli ist Gast 7, hat 60 Sekunden Zeit und bezahlt für die korrekte Abholung das Doppelte. Er nimmt sein Essen mit, der Teller bleibt an der Ausgabe. Restzeit, Ablauf und Auszahlung sind mit Spielständen und Mehrspieler synchronisiert. Die Rechtsansichten erklären die fiktive Abholung und die gestalterische Inspiration.
- Build, `node tests/customer-orders-test.mjs`, `npm run test:saves`, `node tests/multiplayer-test.mjs` und `node tests/legal-test.mjs` bestanden. Im Browser wurden Kasse und Sprechblase, Sitzplätze, Abholung, Tutorial-Wiederholung und Speichern geprüft. Helm, Brustschriftzug und Rucksack wurden in Edge von vorne und hinten kontrolliert.

- 24.12.2026 – Menüversion auf 0.9.6 gesetzt. Build und `node tests/legal-test.mjs` mit Versionsprüfung im Pages- und Standalone-Build bestanden.

- 24.12.2026 – Impressum und Datenschutz nennen rezan works und Rezan Yalcin als Einzelunternehmen ohne Handelsregistereintrag. Die Steuernummer erscheint im Impressum. Build und `node tests/legal-test.mjs` für Deutsch und Englisch bestanden.

- 24.12.2026 – Impressum und Datenschutz nennen Rezan Yalcin als Einzelunternehmer. Der frühere Geschäftsname wurde aus den gemeinsamen Anbieterangaben entfernt. Build und `node tests/legal-test.mjs` für Deutsch und Englisch bestanden.

- 24.12.2026 – Version 0.9.5. Handelsregisterabschnitt aus dem Impressum und Zusatz „e.K.“ aus den gemeinsamen Anbieterangaben entfernt. Build und `node tests/legal-test.mjs` bestanden. Beide Sprachfassungen und die Version im Pages- und Standalone-Build geprüft.

- 24.12.2026 – Linkvorschau für kebap-shift.de mit Titel, deutscher Beschreibung, gold-orangen KS-Initialen und passendem Favicon. Build bestanden. In Edge statische Metadaten ohne JavaScript, beide PNG-Größen, eingebettetes Favicon sowie Start und Pause der Standalone-Version geprüft. Die Live-Vorschau wird mit der Bereitstellung des Builds verfügbar.

- 24.12.2026 – Version 0.9.4 mit Datenschutz und Impressum im Haupt- und Pausemenü. Edge prüfte beide Sprachen und Builds, Tastaturfokus, Scrollen, Menüwechsel, Touch im Hoch- und Querformat, Tabwechsel und identische gespeicherte Spielzustände. Build, `node tests/legal-test.mjs`, `node tests/multiplayer-test.mjs` und `npm run test:saves` bestanden. `npm run test:startup` scheitert an der Erwartung zur Öffnungsrichtung der Personaltür. Derselbe Fehler tritt auf dem unveränderten Stand b70b885 auf.
- Vor Veröffentlichung Anbieteridentität und gegebenenfalls Identifikationsnummern und Streitschlichtung prüfen. Angaben zu Cloudflare-Konfiguration, Auftragsverarbeitung, Drittlandtransfers und Aufbewahrung mit dem Betreiber abgleichen. Anbieterfelder stehen in `src/legal-content.ts`.
- Datenschutztext mit dem Code abgeglichen. Der Speichercode besteht aus 32 Hex-Zeichen. Start, Laden und Beitritt setzen oder erneuern das Sitzungscookie. Ablauf und tatsächliche Bereinigung von Räumen sind getrennt. Der D1-Standorthinweis garantiert keine geografische Beschränkung.

- 24.12.2026 – `environment.ts`/`layout.ts`: Spülbecken auf Arbeitsflächenhöhe abgesenkt und Bodenplatte auf das Beckeninnere verkleinert; obere Fliesenreihe über der Durchreiche mit den Seitenwänden ausgerichtet; Wandsoßen so versetzt, dass die scharfe Soße über der Öffnungsmitte bei X 1,54 sitzt. `npm run build` bestanden; Spüle und Durchreiche in Edge visuell geprüft, keine Laufzeitfehler.
- 24.12.2026 – `environment.ts`: Wandfliesen auch auf dem schmalen Abschnitt hinter dem Ayran-Kühlschrank mit denselben Ziegelmaßen gerendert; fünf Wandbürsten auf X 1,54, die Mitte der Durchreiche, ausgerichtet. Die Küchenmöbel unter Spüle, Vorbereitungszeile und Gemüsebereich sind als rundum geschlossene Holzblöcke ohne Griffe oder Hohlräume modelliert und auf die Arbeitsplattenkanten ausgerichtet. Der Beckenboden füllt die Innenöffnung fast vollständig. `npm run build` und Edge-Sichtprüfung bestanden; Browserkonsole ohne Laufzeitfehler.

- 24.12.2026 – `environment.ts`: helle Platten unter den drei Soßenflaschen entfernt; Flaschen bündig auf die schwarzen Ablageplatten abgesenkt. `npm run build` bestanden und die Station in Edge per Screenshot geprüft. Der vorhandene `prep-test.mjs` hängt schon vor der Soßenprüfung am Pointer Lock.

Stand 22.12.2026.

## Offene Vorhaben aus bisherigen Wünschen

Diese Punkte sind für spätere Entwicklung vorgesehen. Reihenfolge und konkreter Umfang werden mit Felix' zukünftigen Anweisungen bestimmt.

- [x] Neues Tutorial mit 18 Aufgaben, kontextsensitiven gelben Markierungen, Warenlogistik und erster korrekter Bestellung.
- [ ] Für späteren Multiplayer `ComputerAccess` an eine atomare serverseitige Besitzersperre mit Ablaufzeit anschließen; aktuell gibt es nur die lokale Sperre.
- [ ] Routen bei zeitgleich ein- und auslaufenden Gästen im Langzeittest prüfen. Spielfiguren nutzen feste Wege ohne dynamisches Ausweichen. Ältere Tests mit Fensterkoordinaten auf die neue Karte umstellen.
- [ ] Spätere Mehrspieler-Synchronisierung der Warenkörbe, Guthaben und Lieferung, sofern Felix Multiplayer einführt.

## Technische Prüfaufgaben

Keine der folgenden Aufgaben ist ein bestätigter aktueller Gameplay-Bug. Bei Änderungen am betroffenen Bereich gezielt prüfen.

- [ ] Ältere lokale Browsertests an die inzwischen geänderten Abläufe anpassen: Vier-Kunden-Erwartungen wurden zu zehn, falsche Bestellungen gehen inzwischen ohne Umsatz weg, Gemüse erfordert Messer, Spatel liegen im Wandregal. Die Spielregeln stehen in STAND.md.
- [ ] Neuere Regressionstests aus dem bisherigen Staging bei Bedarf in eine dauerhafte Testsammlung übernehmen. Dateien `throw-test.mjs`, `guest-spit-test.mjs`, `ten-guests-test.mjs`, `tong-position-test.mjs` und `tweaks-test.mjs` wurden dort ausgeführt, liegen zum Zeitpunkt dieser Dokumentation aber nicht im echten Projektordner. Einige ältere Erwartungen passen deshalb nicht mehr; den aktuellen Code als Maßstab verwenden.
- [ ] Bei künftigen Physik- oder Mapänderungen auf Kollisionen bei schnellen Würfen, beweglichen Schubladen, offenen Türen und Kühlschränken prüfen.
- [ ] Bei Änderungen der Rendering-Pipeline die Standalone-Version kontrollieren, inklusive Menü, Pointer Lock, Hotbar-Bildern und Einstellungen. Eine Vite-Warnung zum JS-Bundle über 500 kB ist bei den bisherigen erfolgreichen Builds aufgetreten.
- [ ] `kitchen-wash-test.mjs` nutzt feste Wartezeiten für Blick-/HUD-Wechsel. Bei der PC-Erweiterung schlug ein Lauf mit veraltetem Hinweis „Döner entsorgt“ statt „Teller spülen“ fehl; der unveränderte Test bestand beim anschließenden Einzellauf. Bei weiterer Testpflege auf Zustandsbedingungen statt feste Verzögerungen umstellen.

## Test-Einstieg

Die vorhandenen `*-test.mjs` sind eigenständige Browser-Skripte. Häufig bauen sie per esbuild einen Test-Einstiegspunkt, der ausgewählte Funktionen als `window.test` verfügbar macht, und prüfen per Playwright. Edge muss verfügbar sein. Keine Testsammlungs-Konfiguration voraussetzen.

| Bereich | Bestehende Skripte im Projekt |
|---|---|
| Interaktion, Menü/Maus | pointer-test.mjs, check.mjs |
| Inventar & Zubereitung | inventory-test.mjs, meal-test.mjs, prep-test.mjs |
| Kunden & Kasse | orders-test.mjs |
| Spüle | dishwash-test.mjs, water-test.mjs |
| Rückholknopf | recall-test.mjs (vorher npm run build für den Standalone-Test) |
| PC/Kebab OS | computer-test.mjs: E/LMB, Kamera/Klickflächen, Pfeiltasten/Enter, Escape, Eingabesperren, Fenstergrößen, Fokusverlust, Besitzerkonflikte und abgebrochene Belegungen |
| Schneidebrett | chopping-test.mjs: drei Plätze, links nach rechts, einzelne Entnahme, belegte/volle Plätze, gemischte Warteschlange, große Zeitschritte, Tausch, Reset und reale E/LMB-Interaktion |
| Bestand/Soßenvorrat | stock-test.mjs: Anfangsmengen, PNGs, Zählung beim Umlegen, Kühlschrank, Roh-/Schnittgemüse, 10 Auffüllungen/80 Portionen, volles/leeres Reservoir, 12 Papierblätter, Kundenabgabe, Tellerwäsche, Live-PC-Liste und Scrollen |
| Animation | emote-test.mjs, dance-test.mjs |

Empfohlener Mindesttest je Änderung: TypeScript + Build, relevante Datenzustände, reale E/LMB/Key-Eingabe im Browser, Reset und visuelle Kontrolle falls nötig. Testfälle mit vollen Slots, fehlender Zutat oder bereits belegten Stationen berücksichtigen, wo relevant.

## Zuletzt abgeschlossen

- Version 1.0.5: DE/EN-Patch-Notes zu Laden-Upgrades, Spülmaschine und Mixer. Build, legal-test und seo-test in Edge erfolgreich, sechs Versionen im Menü.

- Mixer auf dem Originalbrett links hinten, Rutsche am Sockel, Ausgabe direkt auf Holz. Build und Edge-Test erfolgreich: Aufbau, Salat und Zwiebeln entnommen, drei manuelle Brettplätze gleichzeitig belegt.

- Mixer ab Level 15, 500 $, Brett links, drei Plätze inklusive Rutsche. Build und Edge-Test erfolgreich: Shopklick, LKW mit Paket, Aufbau, Salat und Zwiebel, JSON-Rundlauf, Entnahme nach 1,6/3,2 s und MP3-Start/Stopp. Modell in Edge gerendert. Online-Speicherung und Mehrspieler offen.

- Spülgeräusch um 25 % gesenkt. Build erfolgreich, in Spielen.html geprüft: Spülgang 0,36 und Fertigton 0,42.

- 02.01.2027: Spülmaschine mit Wasser- und Pumpenton, danach Nutzer-MP3 in Schleife bis zum Öffnen. Build erfolgreich, Edge-Test mit eingebetteter MP3 (59,70 s): Wechsel und Stopp per cook geprüft.

- 02.01.2027: Spülmaschine um 180 Grad gedreht. Edge-Test: Klappe schwenkt nach außen (0,55 s), dann Korb (0,25 s), beim Schließen umgekehrt. Build erfolgreich.

- 02.01.2027: Klickbereich im Upgrade-Shop aktiviert. Build erfolgreich. Edge-Test mit echtem Klick auf Level 15: 3000 auf 2000 Dollar, Bestellung bestätigt, dishwasher einmal in der Lieferwarteschlange.

- 02.01.2027: Testschicht nutzt jetzt dasselbe Startguthaben wie Neues Spiel. Build erfolgreich, Edge zeigt in Spielen.html bei #skip und #start jeweils $3,000.00.

- 02.01.2027: Developer-Modus startet direkt mit 3.000 $, Koffer ohne weitere Auszahlung. Build erfolgreich, Edge zeigt in Spielen.html direkt nach Spielstart $3,000.00.

- 02.01.2027: KebabOS ab Level 15, Spülmaschine für 1.000 $, Truck und Aufbau links der Spüle. Linksklick zum Öffnen, Beladen und Schließen. 1 bis 10 Teller, feste 20 s mit Strom. Build erfolgreich, isolierter Logiktest mit 1/10 Tellern, Kapazität, Strompause und JSON-Rundlauf bestanden. Starttest Zeile 70 scheitert beim Geldkoffer (0 statt 150000, startingFunds 180000). Kauf, Lieferung und Optik im Browser offen.

- Entwickleruhr auf 25× bei gehaltener P-Taste erhöht. Beide Builds und Edge-Uhrtest bestanden.

- 27.12.2026 – P beschleunigt während des Haltens nur die Tagesminute. Beide Builds erstellt. Edge-Test für 5×, Loslassen, normale Öffnungswartezeit, Sonne, Wolken und Sperre auf der offiziellen Domain bestanden.

- 27.12.2026 – Laternen an der Hofkurve freigestellt und zum Asphalt ausgerichtet. Beide Builds erstellt, Lichtziele und Nachtansicht in Edge geprüft.

- 27.12.2026 – Englischer Seitentitel und englische Beschreibung für Suche, Open Graph, Twitter und strukturierte Daten. Beide Builds und Edge-SEO-Test bestanden.

- 27.12.2026 – Gehweg und Zufahrt teilen sich abgerundete Kanten. Hofkurve ohne Asphaltstummel, Rückfahrbogen entsprechend verkürzt. In Edge beide Übergänge von oben geprüft, Fahrspurabdeckung und Lieferfolge bestanden.

- 27.12.2026 – Entwicklerkamera mit I für die Skin-Sichtbarkeit, sanftem Anfahren und Abbremsen sowie unterdrückten Spielerschritten. Beide Builds und Edge-Test für Sichtbarkeit, erneuten Einstieg und normale Physik bestanden.

- 27.12.2026 – Bei O bleibt der vollständige Skin samt Kopf am Ausgangsort in der ursprünglichen Blickrichtung sichtbar. Unabhängige Kameradrehung und Rückkehr in die ursprüngliche Perspektive in Edge geprüft, beide Builds erstellt.

- 27.12.2026 – Freie Entwicklerkamera über O ergänzt. Beide Builds erstellt. In Edge Wanddurchflug, Auf- und Abstieg, gespeicherte Spielerposition, Rückkehr mit normaler Physik und Sperre auf der offiziellen Domain geprüft.

- 27.12.2026 – Version 1.0 „Die erste Schicht“. Patch Notes sind aus Haupt- und Pausemenü erreichbar und verwenden die scrollbare Dokumentansicht. Die Versionshistorie beginnt mit einer zweisprachigen Zusammenfassung der wichtigsten bisherigen Funktionen. Beide Builds, Desktop und Touch, Pause, Tastaturnavigation und Standalone in Edge geprüft.

- 27.12.2026 – Hauptstraße und Hof über asphaltierte LKW-Kurven verbunden. Waldsaum, Fernnebel, volumetrische Straßenlaternen, ziehende Pixelwolken und zeitabhängige Sonnen- und Mondbahnen ergänzt. Beide Builds, Abdeckung der LKW-Fahrspur, Lieferfolge und Entwickleruhr in Edge geprüft. Außenbereich bei Tag und Nacht visuell kontrolliert.

- 27.12.2026 – Radio auf den vorderen Getränkekühlschrank versetzt und zum Gang gedreht. Beide Builds, Hover, Bedienung, Ton und Noten am neuen Standort in Edge geprüft.

- 27.12.2026 – Trinkgeld für korrekt abgegebene Bestellungen bei mindestens halber Restzeit. Berechnung in Browser und API, separate Anzeige und goldene Scheine. Beide Builds, D1-Test an beiden Zeitgrenzen und Edge-Test für verspätete Abgabe, Auszahlung und Partikelfarben bestanden.

- 27.12.2026 – Interaktives Radio auf dem Lagerkühlschrank mit original generierter Jazzschleife, 3D-Ton und aufsteigenden Noten. Kebab OS hat getrennte Lautstärkeregler für Effekte und Radiomusik. Beide Builds, Originalexport im Browser, Noten, Ein- und Ausschalten und unabhängige Pegel in Edge geprüft.

- 27.12.2026 – Korrekte Bestellungen zeigen eine zentrierte Auszahlung. Sechs Pixelscheine und sechs XP-Orbs fliegen zu den Anzeigen unten rechts, lösen dort einzelne Pings aus und schreiben ihren Anteil in der Anzeige gut. Edge-Test für Partikelfarben, Ankunftstöne, überlappende XP und reduzierte Bewegung sowie Screenshot der Mobilansicht geprüft.

- 27.12.2026 – Auszahlungen zeigen Geld grün und XP blau. Beim Stufenwechsel füllt sich der Ring, dann pulsiert die neue Levelzahl und der Ring übernimmt die restlichen XP. Beide Builds, Browser-Test für mehrere überlappende XP-Gutschriften und reduzierte Bewegung sowie D1-Spielstände geprüft.

- 27.12.2026 – Vier alte Werbeschilder durch sechs gerahmte Originalposter ersetzt. Linke und rechte Wand in Edge kontrolliert, unveränderte PNG-Dateien und Seitenverhältnisse in beiden Builds geprüft.

- 27.12.2026 – XP für korrekt abgeschlossene Bestellungen, steigender Stufenaufwand und blauer Levelring neben dem Guthaben. Beide Builds, Levelaufstieg und Anzeige in Edge sowie Speicherung, Altstände und XP-Prüfung in D1 getestet.

- 27.12.2026 – Datenschutz, YouTube und Impressum erscheinen im Pausemenü in derselben Leiste wie im Hauptmenü. Build und Browsertest einschließlich Kanal-Link und Öffnen und Schließen der Rechtsseiten in einer pausierten Schicht bestanden.

- 27.12.2026 – Der U-Modus blendet auch die Kunden- und Grillanzeigen aus. Am Dönerspieß nehmen Höhe und Durchmesser pro Portion ab, bis nur die Halterung sichtbar ist. Build und gezielter Edge-Test bestanden. Die breitere Kartenprüfung hat abweichende Erwartungen für Grillzeit und Müllvolumen.

- 27.12.2026 – Warenbestellungen laufen über eine speicherbare Warteschlange mit Freigabe auf der Rückfahrt. Kebab OS öffnet den Einkauf im Tutorial. Fahrende LKW lösen den Respawn im Laden aus. U schaltet die Einblendungen im Entwickler-Build um. Beide Builds, Browser-Test mit Starterbestellung und vier Folgelieferungen, Entwickleruhr und D1-Speicherung der Warteschlange geprüft.

- 26.12.2026 – T, die versteckte Flasche und Gelbe Soße in den Entwickler-Build verschoben. Die öffentliche API bereinigt alte Spielstände und Mehrspieler-Snapshots. Beide Builds, Edge-Start des öffentlichen Builds, Hinterhof mit Soßeneffekt im Entwickler-Build, Entwickleruhr, D1-Speicherung und Mehrspieler geprüft. Keine Veröffentlichung vorgenommen.

- 22.12.2026 – Sechstes Gemüse (gelbe Paprika), sechs gestützte Kisten, 14 Starterkartons, Hovertexte, animierter Tankpegel, Sicherungskasten und Lichtregler. Build, D1-Test, kompletter Startup-Test und serving-test.mjs bestanden. Browserprüfungen umfassen Paprika schneiden und belegen, ältere Fünfer-Arrays, Tankzwischenstand, Sicherungssperre, Spießstopp, beide Uhren und PC-Regler. Kein Test mit echten alten Produktionsspielständen.

- 22.12.2026 – Soßenauftrag und Papierfalten in serving-animation.ts und cooking.ts. Itemnamen an Hotbar und Fadenkreuz mit Füllständen in DE/EN. Build und serving-test.mjs bestanden, einschließlich Slot- und Sprachwechsel, letzter Portion, doppelter Eingabe und Laden aus Küchen-Snapshots während beider Animationen. Screenshots in Edge geprüft. startup-test.mjs mit SAVE_ONLY=1, pointer-test.mjs und mobile-test.mjs bestanden. Touch nur emuliert.

- 22.12.2026 – Lokaler Teststart in index.html, main.ts und save.ts. Gemüsezangen als Stationswerkzeuge, Handanimationen für Soßen, Fleisch und Gemüse in cooking.ts und serving-animation.ts. TypeScript, Pages- und Standalone-Build bestanden. Edge mit serving-test.mjs prüfte Skip, E/LMB, volle Hotbar, letzte Portion, Doppelbelegung, Tellerwahl, alte Zangen, falschen/leeren Tank und Laden während der Animation. Screenshots kontrolliert. startup-test.mjs mit SAVE_ONLY=1, pointer-test.mjs, mobile-test.mjs und npm run test:saves bestanden. Touch nur emuliert. Ältere Tests mit tragbaren Zangen sind überholt.

- 20.12.2026: Bestand mit 19 Live-Zeilen/PNG-Icons im Kebab OS, Scrollen und echten Vorratsdaten. `cooking.ts`, `inventory.ts`, `environment.ts`, `computer.ts`, `main.ts`, `index.html`: zehn Ladungen pro Soßentank mit sinkender Flüssigkeit, endliches Papier (6+6), konsistente Zählung über Hotbar/Station/Welt. Build, `stock-test.mjs`, `computer-test.mjs`, `recall-test.mjs`, `chopping-test.mjs` und `kitchen-wash-test.mjs` bestanden. Komplette Bestellung mit Ayran geprüft: Getränk verbraucht, Teller bleibt schmutzig, keine doppelten Zutaten. Gebaute Spielen.html direkt ohne Testzugriffe durchgespielt und Bestandszahlen/Scrollen/PC-Escape geprüft; Liste per Screenshots kontrolliert.

- 20.12.2026: `computer.ts`/`main.ts` – Fehler beim Verlassen des PCs mit gehaltenem Escape reproduziert und behoben. PC verarbeitet Tastendruck bis Keyup; erst danach Mausbindung, `pcReturn` bleibt bis zur Bestätigung aktiv. `computer-test.mjs` prüft Wiederholungen auf Unterseiten und beim Schließen, kein Aufblitzen des Spielmenüs, danach normalen Escape-Pauseaufruf. Build, PC-Test und bestehender Pointer-Lock-Test bestanden; gebaute Spielen.html zusätzlich direkt durchgespielt und PC-Escape geprüft.

- 20.12.2026: `cooking.ts`/`environment.ts` – Schneidebrett auf drei Plätze erweitert; Messer wandert von links nach rechts und verarbeitet nur rohe Zutaten nacheinander, fertige Portionen bleiben einzeln entnehmbar. `recall-test.mjs` auf die neue erste Brettposition angepasst. TypeScript + Build, `chopping-test.mjs`, `recall-test.mjs` (inkl. gebauter Spielen.html) und `kitchen-wash-test.mjs` bestanden; rohe/belegte und fertig geschnittene Plätze sowie Messeranimation per Screenshots geprüft.

- 20.12.2026: `index.html` – dezente, gleichmäßige Wippbewegung des Hauptmenü-Titels per CSS; reduzierte Bewegung berücksichtigt. Build sowie Standalone-Menü, Animation, Start/Pause und Settings im Browser geprüft.
- 20.12.2026: PC-Navigation in `computer.ts`/`computer-access.ts`, Monitor/Interaktionsziele in `environment.ts`, Integration in `main.ts`, `input.ts`, `service.ts`, Klickflächen in `index.html`. TypeScript + Build, `computer-test.mjs`, `recall-test.mjs`, `pointer-test.mjs` und `kitchen-wash-test.mjs` bestanden. Zusätzlich die gebaute `Spielen.html` direkt ohne Quellcode-Testzugriffe geprüft: zum PC laufen, öffnen, beide Seiten, Tastatur/Klick und Escape zurück ins Spiel. Keine Bestands-/Kauflogik hinzugefügt.

| Änderung | Verifizierter Stand aus vorherigen Arbeiten |
|---|---|
| Außen, Uhr, Müll, Messer, Vorräte, falsche Bestellungen | Build und Browser-Regressionsprüfung (Müllschichten, Sack, Messer, Tausch, Lichtschalter, falsche Übergabe) bestanden. |
| Q-Wurf | Kurzer und langer Tastendruck, Halten, Loslassen, volle/halbe/minimale Stärke, erneute Ladephase, Slotwechsel und Escape geprüft. |
| Kunden-Transformation und Spießwechsel | Geschlossenes/offenes Fenster, Kunden-Drop aufnehmen, voller/leerer Spieß, ausfallende Bestellungen, Reset getestet. |
| Zehn Kunden und Frauenmodelle | Zehn verschiedene Bestellungen komplett abgearbeitet. 85,00 € Gesamtumsatz, Zähler 10/10, Reset und übersprungene Bestellungen geprüft. Sechs weibliche Modelle visuell geprüft. |
| Zangen zurück in Behälter | Alle fünf Zangen am ursprünglichen Platz, Aufnahme und Rückgabe geprüft. Wandregal mit zwei Spateln und Messer. Zehn Bestellungen erneut erfolgreich. |
| Papier, zwei Spatel, leere Grilldeckel und automatische Tellerwäsche (20.12.2026) | Build, beide leeren Grills, Spatelablage mit Fleisch, automatisches Spülen, Bewegungsabbruch und erneutes Starten im Browser geprüft. Zehn Bestellungen erneut vollständig bis 85,00 € getestet. Neuer Test `kitchen-wash-test.mjs`. Alte Waschtests erwarten noch die manuelle Wassersteuerung. |
| Fleischkelle bleibt beim Belegen in der Hand (20.12.2026) | Build, aktiver Slot und Kellenvariante nach Fleischübergabe geprüft. Alle zehn Bestellungen und Küchen-/Spültest erneut bestanden. |
| Einkauf, Startguthaben, LKW und Pakete (20.12.2026) | `supply-test.mjs`: leere Startvorräte, Warenkorb inkl. Entfernen, Abbuchung, Lieferung, begehbare Rampe, reale Paketaufnahme/Öffnen/Entnahme, Restmengen, Kühlschrank/Regal, Ersatzspieß und bezahlter Döner aus gekauften Zutaten geprüft. Build erfolgreich. Alte Tests mit gefüllten Startvorräten müssen bei Bedarf angepasst werden. |
| $100 Startguthaben, LKW längs hinten, leere Kartons, flexible Gemüsefächer und Pixel-Interaktionsicons (20.12.2026) | `dynamic-pans-test.mjs`: Kauf, gedrehte begehbare Rampe, Kartonreste, beliebige Roh-/Schnittfächer, Sortentrennung, Zangenherkunft, Rezept, Freigabe und Icon-HUD geprüft. |
| Intro, Möbelkauf, bestellbare Teller, dauerhaft gehaltene Zangen/Soßen (20.12.2026) | `startup-test.mjs`: Startsequenz, Koffer/Schlüssel, Licht, freie Wege, PC-Sperren, sechs Möbelkäufe bis $100 Rest, Tellerbestellung, Zangenwechsel und Soße im Slot mit Rezeptprüfung. Alte Tests müssen nun zuerst die Möbel freischalten. |
| Möbellieferung, Aufbau und Türanimation (20.12.2026) | `startup-test.mjs` prüft getrennte Schlüsselaufnahme, Türanimation, sechs einzeln gelieferte Möbel, Drei-Slot-Pakete, gelbe Aufbaukontur, Freischaltung, Teller und Zubereitung. Freischwebendes Vorschaumodell des Soßenpacks entfernt. |
| Intro bei jedem Seitenaufruf | Speicherung für das Überspringen entfernt. |
| AI-Dokumentation | Projektstruktur und relevante Quellen geprüft; Dokumentation hinzugefügt. Keine Gameplay-Änderung im Rahmen dieser Aufgabe. |
| Roter Rückholknopf am PC (20.12.2026) | environment.ts, cooking.ts, inventory.ts, audio.ts: lose/fliegende Items zurückholen, alle Inventarplätze und Stationen schützen, Rezepte/Schmutz erhalten, Überlauf ins Lager, Schubladen ohne Stapelüberschneidung. TypeScript + Build, recall-test.mjs (inkl. E/LMB, Positionssound, Druckhub, wiederholte Rückgabe, Start/Pause der gebauten Spielen.html) und kitchen-wash-test.mjs bestanden. |

| Gemeinsame Möbellieferung und sichere Spawn-Bedingungen | TypeScript + Build und aktualisierter startup-test.mjs bestanden: sechs gemeinsam gelieferte Möbelkartons ohne Überlappung, kein Spawn während PC-Besuch, draußen, mit offener/schließender Tür oder Blick zum Hof; anschließend Aufbau, Lebensmittelkauf, Teller und Zubereitung geprüft. Wand-Soßentanks gehören zur Gemüsestation. |

| 21.12.2026 – Schlüssel, LKW und wiederverwendbare Kartons | TypeScript + Build und startup-test.mjs bestanden. Schlüssel an der tatsächlichen Schlossposition auf der Außenseite visuell geprüft. Lieferung bei offener Tür/Blick zum Hof, Außenbereich-Sperre, fünf statt sechs Salatstücke in leerem Karton, erneutes Einräumen, passendes Rohgemüse-Icon, fünf Einzelentnahmen und leeres Label geprüft. |

| 21.12.2026 – Koffer, Schlüssel und Ausgabedisplay | TypeScript + Build und startup-test.mjs bestanden: Linksklick-Koffer, einmalige Auszahlung, Schlüssel samt PNG im Slot, sichtbare Türsperre, Rechtsklick mit aktivem Schlüssel, Slotfreigabe nach Aufschließen, dunkles/aktives Bestelldisplay und anschließender vollständiger Möbel-/Vorratsablauf. Rote Dose am Monitor visuell entfernt. |

| 21.12.2026 – Menü, Speichercodes, Türen und Pages-Struktur | TypeScript + Pages-Build + lokale Spielen.html, tests/startup-test.mjs und tests/pointer-test.mjs bestanden. Neues Spiel ohne Weiter-Klick, beide Türöffnungsrichtungen, E am geschlossenen Eingang mit Möbelpaket, Möbel-/Vorratsablauf und Speichern/Laden über sechsstelligen Code mit Geld-, Bestands-, Werkzeug- und Slotvergleich. Pause, Fokusverlust und erneute Mausbindung geprüft. D1-Speicherung wurde im späteren Update umgesetzt. |

| 21.12.2026 – Wurf per Linksklick und Express-Aufbau | TypeScript + Build und aktualisierter tests/startup-test.mjs bestanden: Möbelkiste via geladenem Linksklick werfen, Spüle baut sich am Ziel auf, große Pakete/Türen und normaler Aufbau weiter funktionsfähig. Messerwurf auf Kunden erzeugt genau den vorhandenen Spieß-Drop und erhält Messer als Weltitem. Speichern/Laden erneut geprüft. Kollision mit noch nicht installierten Schubladen korrigiert. |

| 21.12.2026 – Tutorial und HUD | TypeScript + Build und aktualisierter tests/startup-test.mjs: Einführung vom Einstieg über Möbel/LKW und 13 unterschiedliche Warenpakete, Einräumen, Fleisch/Brot, Teller, zwei benötigte Gemüsearten, drei Soßen, Belegen, Verpacken, Klingel bis zur ersten korrekten Bestellung ohne Ayran. Doppelte und unvollständige Starterbestellung blockiert. Tutorial-Spielstand mitten im Ablauf und nach Abschluss geladen, Pointer-Lock-Test ebenfalls bestanden. |

| 21.12.2026 – Tutorial vereinfacht, Tellerwäsche und Zufallsbestellungen | Kurze Titel ohne Fortschrittsanzeige, zielabhängige Paketmarkierungen, 15 Sekunden Brot, Tomate/Salat einzeln schneiden und einräumen, nur Knoblauchsoße, Tellerwäsche nach Abholung. Neun unterschiedliche zufällige Bestellungen bleiben beim Speichern/Laden erhalten. TypeScript, Pages-Build und vollständiger startup-test.mjs bestanden (inkl. Waschabbruch und Neustart, erst danach Tutorialabschluss, neue Zufallsrezepte und Laden der gespeicherten Rezepte). |

| 21.12.2026 – Mobile und Englisch/Deutsch | TypeScript + Pages-Build, mobile-test.mjs (Edge-Touch-Emulation: Sprachwechsel, Intro ohne Pointer Lock, Multitouch, Tablet-WASD/Pfeiltasten, PC-Navigation, Pause und Orientierung); vollständiger deutscher Startup-Tutorialtest und Pointer-Test ebenfalls bestanden. Kein Test auf physischem iPad/iPhone. |

## Pflege nach jeder Änderung

- 23.12.2026 – Personaltür öffnet abhängig von der Spielerseite nach außen bzw. innen. Steuerungshinweise vom unteren Bereich des Kebab-OS-Displays entfernt, damit Mehrspielerinhalt mehr Platz hat. Build/visuelle Prüfung offen.

- Esspose korrigiert. Die offene Brotkante orientiert sich an der Mundposition des animierten Kopfes. Der Serviertest misst den Abstand am ersten und letzten Bissen und prüft die volle Größe und den Schmutzteller. Pose von zwei Seiten in Edge kontrolliert, Build bestanden.

- Version 0.9.2. Essanimation dreht den Döner zum Mund und behält die Größe bis zum Ende bei. Build und Serviertest prüfen die Menüversion, die Haltung beim ersten und letzten Bissen und den zurückbleibenden Schmutzteller.

- Reichweite an der Durchreiche von 3,2 auf 4,8 Meter erhöht und direkten Zugriff auf die Tellerstapel an der Spüle freigegeben. Edge-Serviertest prüft beide Ablageseiten, den Zugriff durch die Öffnung sowie Blockierung durch die Wand und jenseits der Reichweite. Build bestanden.

- Hauptmenü auf „Version 0.9.1“ aktualisiert und den Build neu erzeugt.

- Reichweite für Teller und Gerichte an der Durchreiche auf 3,2 Meter erhöht. Build und Serviertest prüfen die Übergabe aus größerer Entfernung und die Reichweitengrenze.

- Durchreiche in der Küchenwand ergänzt. Build und Serviertest prüfen die Ablage und Aufnahme per E in beide Richtungen. Die Wand bleibt für Spielfiguren gesperrt.

- Grillanimation und Ton an aktives Toasten gebunden. Build und Serviertest prüfen die Effekte am leeren oder offenen Grill, beim Schließen, bei Stromausfall, beim Weiterbraten und nach Ablauf der Toastzeit.

- Klinken bewegen sich auch beim Schließen. Build und Edge-Startup-Test mit Klinkenbewegung in beide Richtungen bestanden.

- Türgriffe animiert. Personaltür vom Hof aus links angeschlagen und fest nach innen öffnend. Build und Edge-Startup-Test mit Aufschließen, beiden Bedienseiten und Klinkenbewegung bestanden.

- Hauptmenü zeigt unten rechts „Version 0.9“. Build erfolgreich, Anzeige in der erzeugten Spielen.html geprüft.

- 23.12.2026 – Temporärer Mehrspielermodus für zwei Personen über Kebab OS und sechsstelligen Beitrittscode. Getestet mit der Pages-API gegen SQLite und zwei getrennten Edge-Sitzungen. Geprüft wurden gemeinsamer Lichtzustand, getrennte Hotbars, Rückgabe von Gast-Items beim Schließen und ungültiger Code nach Rundenende. Kartondeckel im Serviertest über Zwischenschritte geprüft. Build und D1-Speichertests bestanden. Live-Betrieb auf Cloudflare und Audioausgabe auf Mobilgeräten stehen noch aus.

- 23.12.2026 – Save-Fehler behoben. Browser und Pages Function normalisieren Bestellungen gemeinsam, einschließlich alter Zutatenlisten mit Soßen. Die Tutorialstufen kommen aus derselben Liste. Extras verwenden je eine zusätzliche Zutat, die sonst im Rezept fehlt. Build, D1-Test mit Altstand und erneutem Speichern sowie Edge-Speicherablauf mit Pausenmenü, Autosave und Wiederherstellung bestanden. Der vollständige Startup-Test bestand vor Ergänzung des frühen Menütests. Beim erneuten vollständigen Lauf lief der separate Möbelwurf in ein Timeout. Der Lauf mit `SAVE_ONLY=1` und dem neuen Menütest bestand. Keine Live-Bereitstellung getestet.

- 23.12.2026 – Save-Verifizierung: Pages-Function-Tutorialstages an den entfernten Roast-Schritt angepasst; Fortschrittsgrenze für Waschen/Abschluss angepasst. `git diff --check` geprüft; Build und Live-Save noch offen.
- 23.12.2026 – Spüle und Tellerstapel an der Durchreiche ausgerichtet: komplette Spülenstation mit Werkzeugen, Tutorialzielen und Kollisionsrechtecken um 0,24 m nach links versetzt; Tellerstapel symmetrisch um die Öffnungsmitte bei X 1,54 gesetzt. Ersatzspießhaken nach links neben den Lagerkühlschrank verschoben und auf einen Platz reduziert. `npm run build` bestanden; visuelle Prüfung im Spiel noch offen.
- 23.12.2026 – Papierstapel samt Interaktionsziel von der Gemüsestation auf die Beleginsel links neben das Assembly Board verschoben und dem Prep-Möbel zugeordnet. `npm run build` bestanden; Sichtprüfung im Spiel noch offen.
- 23.12.2026 – Wassergeräusch verbessert: kontinuierlicher, gefilterter Fließsound während sichtbarem Wasserstrahl; kurzer Hahn-Dreh-Sound bei jedem Ein-/Ausschalten, einschließlich automatischer Spülphasen. Den bisherigen wiederholten Spritzgeräusch-Loop während des Waschens entfernt. `npm run build` bestanden; akustische Prüfung im Browser noch offen.
- 23.12.2026 – Grillgeräusche überarbeitet: wiederholte kurze Zischimpulse durch leises, kontinuierliches gefiltertes Brutzeln mit sanfter Schwankung ersetzt; es läuft nur bei geschlossenem, beheiztem Grill und fadet bei Öffnen, Stromausfall oder fertig geröstetem Brot aus. Deckelöffnung und -schluss klingen unterschiedlich; Fertigsignal leiser abgestimmt. `npm run build` bestanden; akustische Prüfung im Browser noch offen.
- 23.12.2026 – Teller mit fertigem Kebab priorisiert auf dem Assembly Board ablegen: beim Zielen auf das Board wird dessen Ablage vor einem darunter oder daneben liegenden Teller ausgewählt; bei vollem Board kommt „Brett voll“. `npm run build` bestanden; Spielablauf im Browser noch offen.
- 23.12.2026 – Drei kleine Soßentuben zwischen den Ablageplätzen umsortierbar gemacht; beim Umsetzen wird die belegte Tube mit dem freien Ursprungsplatz getauscht. Soßensorte, Füllstand und Tankzuordnung bleiben getrennt von der Position. Gespeicherte Tubenpositionen samt Migration alter Spielstände ergänzt; `npm run build` bestanden, Browserablauf noch offen.
- 23.12.2026 – Bestell-Extras beschränkt: Sie beziehen sich nur noch auf eine Zutat, die im Grundrezept vorkommt, und verlangen eine zusätzliche Portion derselben Zutat. Rezeptvergleich, Küchenmodell, Save-/D1-Validierung und Bestellbild zählen Mehrfachportionen; alte Extras auf Zutaten außerhalb des Grundrezepts werden beim Normalisieren verworfen. `npm run build` bestanden; Spielablauf im Browser noch offen.
- 23.12.2026 – Hinteres Holzregal auf vier gezielt ansteuerbare Paketplätze je Ebene erweitert. Pakete kommen in den anvisierten Slot, drehen sich zum Spieler; bestehende Regalkartons werden beim Laden in dieselbe Richtung gedreht. `npm run build` bestanden; Spielablauf im Browser noch offen.
- 23.12.2026 – Versionsanzeige unten rechts im Hauptmenü auf 0.9.3 gesetzt. `npm run build` bestanden.
- 22.12.2026 – Einfacher lokaler Build: `Spielen-neu-bauen.bat` ergänzt. Doppelklick prüft npm, installiert fehlende Abhängigkeiten und führt `npm run build` aus; Node.js bleibt Voraussetzung. Noch nicht auf Felix' Rechner ausgeführt.

- 22.12.2026 – Küchenschubladen entfernt: Spüle, Vorbereitungszeile und Gemüsebereich haben feste Schrankfronten; Küchen-Schubladeninteraktion und entsprechende Tutorial-/Aufbauumrisse entfallen. PC-Schubladen bleiben. TypeScript/Build und Spielablauf in dieser Umgebung noch nicht geprüft.
- 22.12.2026 – Bestellreihenfolge: Fleisch steht zuerst, danach Gemüse und Extra-Wünsche; Soßen stehen am Ende der Zutatenliste, getrennt vom Getränkebereich. Build und Anzeige noch nicht geprüft.
- 22.12.2026 – Pages-TypeScriptfehler aus Deploy-Log behoben: orderSnapshot/OrderSnapshot ergänzt und doppelte lokale height-Variable umbenannt. npm/node fehlen in der Arbeitsumgebung, daher Build noch offen.
- 22.12.2026 – Zweiter Pages-Log: zusätzliches `Item.recipe`-Typing in cooking.ts korrigiert, indem die bestehende Dish-Schnittstelle verwendet wird. Cloudflare-Log war weiterhin Commit 82732cf; npm/node fehlen lokal, Build nach neuem Push offen.

Ergänze hier kurz das Datum, die geänderten Module, Verhalten, konkrete Tests/Ergebnisse und gegebenenfalls offene Punkte. Aktualisiere STAND.md und ARCHITEKTUR.md, wenn sich Verhalten oder Schnittstellen ändern. Vermeide doppelte Beschreibungen; von den nächsten KI-Assistenten soll nur die jeweils relevante Information gelesen werden müssen.

- D1: Pages Functions und serverseitige Save-Prüfung implementiert. SQL-Adapter-Test und Tutorial-inklusive-Save/Load mit SAVE_ONLY=1 bestanden; zwei timingabhängige Wurftests im vollständigen Startup-Test liefen in Timeouts. Binding `DB` auf `kebab-saves` setzen und live verifizieren. Vollständige Spielsimulation auf dem Server wäre für strengere Anti-Cheat-Anforderungen nötig.

- 22.12.2026 – Item-Physik: TypeScript, item-physics-test.mjs (Rand/Überhang, Zaun, Spieß, Stapel, Tür, Schublade und Wurfweite) sowie Startup-Test mit SAVE_ONLY=1 (Tutorial/Save/Load) bestanden. Kollisionskörper sind modellbezogene rotierte Bounding-Boxen, eine vollständige Starrkörpersimulation ist nicht enthalten.

- Leere Kartons nach der ersten Starterbestellung wieder bestellbar, auch vor Tutorialabschluss. TypeScript, D1-Test und Startup-Test (SAVE_ONLY=1, zwei Kartons bestellt/geliefert, Abbuchung und Save/Load geprüft) bestanden.

- Autosave alle fünf Minuten mit stabiler D1-Code-Zuordnung und Revisionsschutz über Gerätewechsel. Messer fest am Schneidebrett, Kamerafahrt, Bewegungssperre und Griffanimation. D1-Sicherheitstest und Startup-Test mit simuliertem Autosave-Tick, Messerinteraktion, WASD/Sprung-Sperre, Tutorial und Save/Load bestanden (SAVE_ONLY=1).
| 22.12.2026 – Gastraum und Lieferhof | Karte, Zonenlicht, Tutorial, Bedienung und Tischservice umgesetzt. npm run build, test:saves, vollständiger startup-test.mjs und serving-test.mjs in Edge bestanden. Geprüft wurden u. a. Speichern nach Abholung, acht verschiedene Sitzplätze, Abräumen per E, Müllsack, alle vier Schalter und Küchenanimationen. Alte produktive Spielstände und Multiplayer nicht getestet. |





Mobile Bedienung auf echten Smartphones in beiden Ausrichtungen nachtesten.

Touch-Abbruch bei Systemgesten auf Hardware nachtesten.

- Wald gegen�ber erweitert. Build und outdoor-scene-test bestanden, erh�hte Stra�enansicht visuell gepr�ft.
Build und gezielter Browsercheck f�r Koffer, Zufahrt, Gehweg und Despawn bestanden. startup-test.mjs:61 zielt auf alte Kofferposition.


- 27.12.2026 - Gemeinsamer Gehweg-Spawn und englischer VIP-Kunde an Tag 2 ergaenzt. Build bestanden; Trinkgeld steigt mit verbleibender Bestellzeit; Ablauf nicht im Browser manuell durchgespielt.


- 28.12.2026 - Bestellmonitor-Zutatenbilder entfernt; Level-10-Uebergang plant Ali fuer den naechsten neu eintreffenden Gast; bereits zugewiesene Gaeste werden nicht veraendert. Ali-Ausloeser, VIP-Slot und Developer-Level-Up werden serverseitig validiert und mit dem Save gespeichert. Version 1.0.1. `npm run build`, `node tests/legal-test.mjs` und `node tests/seo-test.mjs` bestanden. Bestehende `test:saves` scheitert in Zeile 190 (erwartet 422, erhaelt 200); `test:startup` scheitert in Zeile 61 an der alten Koffer-Zielposition (Guthaben bleibt 0). Diese beiden Testfehler sind offen.

- 28.12.2026 - Spectator-Flug beschleunigt und bremst weich; beim Verlassen mit O gleitet die Kamera zur Spielerperspektive zurueck. Build geprueft, Fluggefuehl im Browser noch pruefen.

- 28.12.2026 - Alis Innenwege zum Tresen, Sitzplatz, zur Tellerrueckgabe und zum Ausgang verwenden kollisionsgepruefte Routen. Tuerdurchgang separat gefuehrt. Vollstaendiger Build bestanden. Laufwege im Browser noch pruefen.

- 28.12.2026 - Spectator-Flugtempo per Mausrad von 0,1x bis 8x einstellbar. Kurze Anzeige des Faktors; Inventarrad bleibt ausserhalb des Spectator-Modus unveraendert. Vollstaendiger Build erforderlich.

- 28.12.2026 - Tutorial markiert die PC-Bildschirmflaeche. Nach dem Aufschliessen fuehrt der Bodenpfeil durch die Personaltuer. Vollstaendiger Build erforderlich; Sichtpruefung offen.

- 28.12.2026 - Beim Moebel-Tutorial leuchten Order Supplies, danach Equipment und die noch nicht bestellten Einzelprodukte gelb. Vollstaendiger Build erforderlich.

- Tutorial-3D-Markierungen zeigen wieder ausschliesslich Umrisse. Letzte zusaetzliche Equipment-Hervorhebung im PC zurueckgenommen.

- 28.12.2026 - Bodenpfeil behaelt bei kurzer Routen-Neuberechnung seine Darstellung und begrenzt Drehgeschwindigkeit. Mehr Abstand zum Boden gegen Z-Fighting. Build erforderlich.

- 28.12.2026 - Automatische Spieler-Befreiung bei anhaltender Wand- oder Moebelueberlappung. Freien Platz in der Naehe inklusive NPC-Kollisionen suchen. Build erforderlich.

- Version 1.0.2 und zweisprachige Patch Notes aktualisiert. Build erforderlich.

- Patch Notes 1.0.2 zweisprachig erweitert; Easter Egg bleibt unerwaehnt.

- Cloudflare-Installationsfehler korrigiert: Versionsupdate hatte estree-Abhaengigkeit veraendert. App bleibt 1.0.2. Kuenftig Versionsfelder gezielt bearbeiten.

- Bestellungen skalieren von Level 1 bis 10. Level 1: ein bis zwei Gemuese, eine Sosse, keine Extras. Mehrere verschiedene Extras werden erhalten; seltene volle Bestellungen ab Level 10, maximal 12 Portionen. Build und 20.000 generierte Bestellungen (Limits, Replay, Extra-Normalisierung) bestanden.

- Freischaltungen: Doener Level 1, Ayran 3, Wasser 5, Dueruem 10; Vorschauen fuer Upgrades 15, weitere Getraenke 20, Pommes 25. Goldene EN/DE-Ankuendigung mit Silhouette, zitterndem Schloss, Partikeln und seitlicher Enthuellung. Einkauf und Server verwenden gemeinsame Levelgrenzen; Starterkauf ohne Ayran. Einfuehrung fuer jede neue echte Supply angepasst. Edge-Test auf Mobile-Groesse und 2.990 generierte Bestellungen bestanden.

- Moebelvorschau zeichnet echte Modellkanten als zusammengefasste LineSegments inklusive Instanzen. Aeussere Tutorial-Box beim Moebelaufbau entfernt. npm run build und performance-test.mjs bestanden.

- Vorratslieferung nutzt 4 Spalten, 9 Reihen, 6 Ebenen (216 Kartons). Gemeinsames Kapazitaetslimit fuer Bestellung und Server-Savepruefung. Stapel sinken beim Entnehmen nach. Build und alle 216 Positionen auf Grenzen, Ueberlappung und Bestelllimit geprueft. Volle Lieferung im Spiel noch nicht durchgespielt.

- Alle Tutorial-Stationsziele verwenden echte Moebelkonturen statt Interaktionsboxen; Konturen bleiben auch zwischen den 100-ms-Tutorial-Updates sichtbar. Edge-Test fuer alle sechs Konturen und keine sichtbare Box am Spuelenziel bestanden.
- Cola als SHIFT-Cola-Dose mit 12er-Lieferung ab Level 20, Kuehlschrank, Bestellvorschau, Abgabe, Save und Servervalidierung integriert. Bestellung kostet 8.40 Dollar pro 12er-Karton, Verkauf 2.50 Dollar pro Dose. Level- und Bestellpruefung bestanden.

- Tutorial-Markierungen praezisiert: volle Modellkonturen nur beim Moebelaufbau, einzelne Zielfaecher und Ablagen beim Befuellen und Zubereiten.

- Klick/E mit Muellsack am offenen Aussencontainer startet die bestehende Einwurfanimation. Sack bleibt bis zum Schliessen im Container; geschlossener Deckel wird zuerst geoeffnet.

- Tutorial erlaubt nur schrittrelevante Interaktionen; Personalzugang und Ablage-/Entsorgungsaktionen bleiben fuer die Durchfuehrung erreichbar. Hover, E/LMB und alternative Aktion verwenden dieselbe Pruefung. Bread-Schritt erklaert blaue/rote Regler, Balken, Toastzeit und Verbrennungsrisiko auf DE/EN. npm run build und gezielte Permissions-Pruefung bestanden; kompletter Tutorial-Durchlauf offen.

- Einmalige Ladenschluss-Einfuehrung ab 20 Uhr: Schild schliessen, Lichtkreise ausschalten, Gaeste abwarten, Schlafsack. Verpflichtende Rueckhol-Einfuehrung bei verlorenen Items ausserhalb des Spielbereichs, inkl. Zaungrenzen und Dach. Roter Rueckholknopf beendet den Hinweis; benoetigte Hauptstrom-/Tueraktionen bleiben moeglich. Beide Zustaende werden optional im Tutorial-Snapshot gespeichert. Volles npm run build und Edge-Test (Erkennung, Pflichtschritt, Rueckholung, Save/Restore, einmaliges Auftreten) bestanden.

- Neue Tutorial-Titel erscheinen zentriert, wackeln und skalieren kurz, dann fliegen sie zum Tutorialfeld. Gilt auch fuer Freischalt-, Ladenschluss- und Rueckholschritte. Gleicher Text loest keine Wiederholung aus, Pause/Resize beendet die Anzeige sauber. Reduced Motion beachtet. npm run build und Edge-Pruefung auf schmalem Bildschirm bestanden.

- Taegliche Opening Checklist (Hauptstrom, Lichtkreise, Ladenschild) und Closing Checklist ab 20 Uhr wieder aktiv. Abendcheckliste bleibt bei anwesenden Gaesten sichtbar. Mobile beide unter Tutorial; Desktop Abstand folgt Tutorialhoehe. npm run build und Edge-Pruefung (Erledigung, Tag 2, Gaeste, Mobile) bestanden.

- Kundenfrequenz steigt mit dem Shop-Level. Zufallsabstand sinkt linear von 25,5–34,5 Sekunden auf Level 1 bis 2,55–3,45 Sekunden ab Level 25. Bestehende Belegungsgrenze und Tutorial-Sperre bleiben erhalten.

- Alten Tag-2-Ausloeser fuer Easter Egg auf Client und Server entfernt. Gemeinsame Bedingung: Level mindestens 10, ausstehender Auftritt, Streamermodus aktiv und Englisch. Alte VIP-Markierung unter Level 10 beim Laden bereinigt. npm run build und 240 Bedingungskombinationen bestanden.

- Ayran bleibt aus Starterkauf ausgeschlossen. Level-3-Guide verlangt echte Bestellung, Abholung und tatsaechliches Einraeumen in Getraenkekuehlschrank statt Abschluss per Produktauswahl. Guide-Schritte 5/6 bleiben im Save; bei Liefererstattung zurueck zum Einkauf. Server erlaubt Stocked-Liste bis Produktanzahl. npm run build und gezielte Fortschritts-/Savepruefung bestanden; kompletter LKW-Durchlauf offen.

- Kunden-Nachschub verwendet die Level-Kadenz von durchschnittlich 30 Sekunden auf Level 1 bis 3 Sekunden ab Level 25. Tutorial, Ladenschluss, laufende Bestellungen und die Acht-Gäste-Grenze bleiben berücksichtigt.

- Unlock-Anzeige von aside auf div umgestellt. Damit erbt sie nicht mehr Scroll- und Mobile-Settings-Stile; Inhalt bleibt ohne Scrollbar sichtbar, Produktnamen koennen umbrechen.

- Fokusverlust durch Snipping Tool/System-Overlays pausiert nun ohne PC-/Buch-Ausnahmen, schliesst offene Ansichten und verwirft veraltete Mausbindungsanfragen. Rueckkehr prueft fehlende Mausbindung; Win+Shift+S pausiert direkt, sofern Browser Event liefert. npm run build und pointer-test.mjs inklusive offenes Buch und simuliertes Snipping-Kuerzel bestanden. Echte Windows-Screenshot-Overlay-Runde nicht manuell getestet.

- LKW-Motor neu abgestimmt: tiefer Auspuffton, gedaempfte Verbrennungsimpulse und dezentes Klackern, weichere Schaltuebergaenge, begrenzte Drehzahl und zeitnormalisierte Lastberechnung. Vollstaendiger Build und Web-Audio-Pegel-/Gueltigkeitspruefung bestanden. Klangwirkung waehrend einer kompletten Fahrt noch nicht abgehoert.

- Wuerfe uebernehmen Spieler-vx/vy/vz und Kameraschwung der letzten 110 ms. Pitch-Flick erzeugt passenden Weltraumspin plus tangentiale Handgeschwindigkeit; yaw funktioniert ebenfalls, Maus und Touch. Werte begrenzt, bei Pause zurueckgesetzt. npm run build und Edge-Pruefung fuer Spinvorzeichen, Verfall alter Eingaben, Grenzen sowie echte Lauf-/Sprunggeschwindigkeitsuebernahme bestanden.
- 28.12.2026 - Rezeptbuch und Equipment-Lieferung: vollstaendiger Build und Edge-Check fuer Mobile-X, Tastatur-Spam, 3D-Reiter, gespiegelte Blattbewegung sowie PC-Bestellung bis zur LKW-Ladung bestanden. Echte Multiplayer-Runde ausstehend, da das Feature deaktiviert ist.
- 28.12.2026 - Rezeptbuch-Layout und Umblättern nachgebessert. Beide Builds bestanden. Edge bei 1494x813 und 430x760: Vor- und Zurückblättern, Klickpositionen, Mehrfacheingaben sowie Pommes-Seite geprüft.
- 28.12.2026 - Originales KS-PNG im Rezeptbuch ersetzt. Build, Bytevergleich des PNG in beiden Builds und Spielen.html sowie Sichtpruefung der Buchseite in Edge bestanden.
- 28.12.2026 - Oberstes Getraenkefach und Ayran-Karton behoben. Vollstaendiger Build und drink-shelves-test.mjs bestanden. Der Edge-Test prueft die echte Zielinteraktion, Restmengen alter Kartons, Wasser/Cola und den Snapshot-Roundtrip.
- Gastraum-Tutorial: vollstaendiger Build, Edge-Bestellung und Aufbau aller 18 Gastraumobjekte sowie SQLite-Tests fuer Tutorial-Sperre und Migration alter Spielstaende bestanden.
- Rezeptbuch-Reihenfolge und LKW-Rampe: vollstaendiger Build und Edge-Tests book-cargo-timing-test.mjs sowie dining-setup-test.mjs bestanden. Speichern und Laden vor Rampenoeffnung duplizieren keine Kartons.
- Duereum-Modell und Verpackung: Vollstaendiger Build und durum-wrap-test.mjs in Edge bestanden. Roll- und Papierphasen visuell geprueft, Zutatenidentitaet und gewickeltes Modell nach Snapshot-Wiederherstellung erfasst.
- Belegbrett-Ausrichtung: Vollstaendiger Build und Edge-Check beider Plaetze bei unterschiedlichen Blickwinkeln sowie nach Save-Restore bestanden.
- Duereum-Nachbesserung: Edge-Sichtpruefung des korrekt lesbaren Aufdrucks und der Animation. durum-wrap-test.mjs prueft per Raycast eine Papierabdeckung an Unterseite und geschlossenem Ende auch nach Laden. Beide Builds bestanden.
- Getrennte Moebellieferungen und Schliessen des Sicherungskastens: dining-setup-test.mjs prueft beide Bestellungen, getrennte LKW-Ladungen, AABB-Abstaende aller 18 Gastraumkartons und den Deckel im folgenden Tutorialschritt.
- Tutorial-Hupe: dining-setup-test.mjs prueft per Web-Audio-Aufrufzaehler stummes Warten und Aufheben im Tutorial sowie das Warte-Warnsignal im normalen Spiel.
- LKW-Stapel: dining-setup-test.mjs in Edge prueft drei Ebenen mit Dachabstand und freien Zwischenraeumen sowie Nachrutschen nach Entnahme und Snapshot-Restore.
- Gemuese-Station: veg-placement-test.mjs prueft Klick und Schnellaufbau an unterschiedlichen Stellen der Arbeitsflaeche sowie den Werkzeughalter innerhalb der Aufbauzone.
- Griff am Avatararm: held-arm-test.mjs prueft den gemeinsamen Kontaktpunkt in 48 Item-/Blickwinkel-Kombinationen im laufenden Spiel. Paketansichten visuell in Edge geprueft. Beide Builds bestanden.
- Bestellmonitor im Tutorial: tutorial-order-display-test.mjs prueft leere Anzeige bei Einkauf, Einraeumen und Oeffnen, danach den Bon beim ersten Gast am Tresen. Build bestanden.
- dishwash-test wartet beim Spielstart vergeblich auf Pointer Lock. Die letzte Tutorial-Wäsche wurde im separaten Schichttest geprüft.

- 28.12.2026 - Der erste Tutorialgast kann auch nach 20:00 eintreffen; die Öffnungswartezeit läuft im Tutorial weiter. Vollständiger Build bestanden. Browserablauf nicht separat getestet.

- 31.12.2026 – Abfalleimer zwischen Belegstation und Grill entfernt; Paprika am Prep-Bereich abgerundet; Liefer-LKW startet Folgeaufträge ohne Spawn-Lane-Blockade und wartet vor der Kurve auf Verkehr. `npm run build` und `node tests/book-cargo-timing-test.mjs` bestanden. Die Fritteuse wird ab Level 25 einmalig über den LKW geliefert und kann zwischen Prep und Grill aufgestellt werden. Noch offen: Pommes-Zubereitung und Tellerablage, grobe Tutorial-Umrisse samt Kühlschrankbereinigung sowie Griff-/Arm-Animationsprüfung.
- 31.12.2026 – Paprika-Modell korrigiert: zusätzliche Skalierung hatte die prozeduralen Gemüse-Meshes auf Metergröße gezogen. Skalierungsüberschreibung entfernt; npm run build und node tests/veg-placement-test.mjs bestanden.

- 31.12.2026 – Level-25-Fritteusenauftrag im Edge-Smoke-Test geprüft: Auftrag gespeichert und Lieferung auf Anfahrt geschaltet. Der ältere delivery-flow-Test bricht zuvor an seiner veralteten Spießmodell-Erwartung ab.
- Level 25 im Edge-Test bis zur Ankunft gepr?ft, M?belbox, 24 Linienpunkte und Kollision vor und nach Installation best?tigt. Pommes-Zubereitung weiterhin offen.

- Edge gepr?ft mit zwei T?ten, beiden K?rben, Laden und Anrichten auf Teller. Bestellung ?ber PC und Klang noch manuell pr?fen.

- Build und queue-check.mjs in Edge bestanden. Vier Auftraege mit belegtem Hof, Verkehr, Fussgaenger und Save/Load sowie Fritteuse vor Pommes geprueft.
- Fritteuse mit abgestuftem Aufbauumriss und separaten Griffen. Edge check-preview.mjs misst 0,704 x 0,955 m inklusive Griffe. Build bestanden.
- Frittierkoerbe lokal am Gehaeuse befestigt. Edge check-preview.mjs prueft Gitter, Pommes, Griffkontakt und Rueckkehr beider Koerbe. Build bestanden.
- Oelblasen behalten 11 mm Grundmass. Edge check-preview.mjs misst Blasen und Pommes in beiden Koerben waehrend des Frittierens. Build bestanden.
- Skip to Game startet mit installierter Fritteuse. Build, check-preview und queue-check in Edge bestanden, inklusive Level-25-Lieferung bei fehlendem Geraet.

- Build und Edge-Tests fries-stock.mjs und drink-shelves-test.mjs bestanden. Einraeumen, normale Entnahme bei gehaltenem Leerkarton und Save/Load geprueft.

- Edge check-preview.mjs bestanden: Griffkontakt, Tropfen, seitliches Kippen, einzelne fallende Pommes und Rueckkehr beider Koerbe. Klang subjektiv noch offen.

- Build sowie Edge-Tests check-preview, fries-stock und drink-shelves bestanden. Gepr?ft wurden sichtbares Tellermodell, fallende Pommes, T?ten und beide Getr?nkereihen.
- Teller von unten mit offener Hand und IK am Handgelenk getragen. Edge check-preview misst Handoberkante an beiden Koerben, held-arm 48 Kombinationen und Build bestanden.

- 31.12.2026 – Ab Level 25 koennen Gaeste Pommes allein oder zum Doener bestellen. Dritte gruene Servierplattform links neben den bisherigen, mit gleichem Mittelpunktabstand. `npm run build`, `node tests/fries-orders.mjs` und `npm run test:saves` bestanden.
- 31.12.2026 – Pommes-Plattform hat jetzt dieselbe Basis- und Outline-Farbe wie die anderen Servierplattformen. `npm run build` bestanden.
- 31.12.2026 – Tischanimation für Pommes-Griff, sichtbaren Verbrauch und Getränkekippen ergänzt. Vollbuild und `node tests/customer-food-animation.mjs` bestanden. Der bestehende `customer-orders-test.mjs` stoppt weiterhin an seiner frühen Erwartung, Gast 1 stehe nach sechs simulierten Sekunden am Tresen; die Animationsprüfung besteht unabhängig davon.
- 31.12.2026 – Gästeintervall an den Shop-Level gekoppelt: Level 1 Ø 30 Sekunden, Level 25 Ø 3 Sekunden, mit ±15 % Streuung. `customer-food-animation.mjs` prüft die Kadenz zusammen mit Essens- und Trinkanimationen.
- 31.12.2026 – Fritteusenaktionen richten Spieler und Blick automatisch aus: Einlegen mittig vor dem Gerät, Entnehmen auf der Prep-Seite. `fryer-auto-position.mjs` prüft beide Endpositionen und dass die Aktion erst danach startet.
- 31.12.2026 – Blickrichtung bei beiden Fritteusenpositionen um 180 Grad korrigiert, sodass der Spieler die Fritteuse ansieht. `fryer-auto-position.mjs` und Vollbuild bestanden.
- 31.12.2026 – Pommes-Essanimation hält jetzt ein sichtbares Bündel aus drei Stücken mit Abstand vor der Hand, führt die gebeugte Hand unter den Mund und entfernt dieselben drei Stücke sichtbar vom Teller. `customer-food-animation.mjs` prüft Handbündel und Verbrauch.
- 31.12.2026 – Döner- und Dürümfüllungen bewahren die Belegreihenfolge. Offene Zutaten werden mit Geometrie-Bounds ohne Unterstecken geschichtet; `durum-wrap-test.mjs` prüft unsortierte Reihenfolgen und steigende Schichthöhen.
- 31.12.2026 – Zutatenlagen überlappen sich leicht, damit der Stapel kompakt bleibt. `durum-wrap-test.mjs` prüft geringe Bounding-Box-Überlappung und aufsteigende Reihenfolge.
- 31.12.2026 – Gästelimit auf Level 1–5 auf zwei aktive Gäste gesenkt; steigt danach stufenweise bis acht auf Level 25. `customer-food-animation.mjs` prüft Grenzwerte 1, 5, 6, 7 und 25.

- 31.12.2026 – Lokaler Entwickler-Order-Editor per K: Bestand begrenzt Zutatenauswahl, Getränke, Dürüm und Pommes; Apply setzt das Rezept am aktuellen Orderindex. `npm run build` und `node tests/force-order-test.mjs` in Edge bestanden, inklusive Stock-Limits, Fries-Beilage, Zutaten-Extras, Sauce, Ayran, Escape und mobilem Scrolllayout.
- [x] Spüle geprüft mit npm run build, npm run test:saves und node tests/sink-test.mjs in Edge (Zielen, beide Türen, Entnahme, Rückgabe, Waschen und Altbestand). Gemeinsames Spülen im Multiplayer noch offen für einen manuellen Test.
- Gemüsesorten und Laden-PC: Vollbuild, veg-placement-test.mjs und vegetable-desk-test.mjs in Edge bestanden. Geprüft wurden sechs Sorten in gemischten Schneidesequenzen, die Weitergabe an die Thekenfächer sowie Anvisieren, Öffnen und Bedienen von Kebab OS am neuen Monitor. Nahansichten von Arbeitsplatz und Fächern in Edge gesichtet. Der ältere computer-test.mjs zielt noch auf den früheren PC-Standort. Gerätespezifische Touch- und Mehrspielerprüfung offen.

- Pommes und Vorräte: Vollbuild sowie fries-stock, drink-shelves-test, check-preview, fries-orders und customer-food-animation in Edge bestanden. Tüte, Teller und Pixelbild gerendert und gesichtet.

## Interner Änderungsverlauf bis 1.0.4

Die öffentlichen Versionshinweise zu 1.0.4 bündeln die Änderungen seit 1.0.3.

- Neue goldene Pommes mit unterschiedlichen Formen und Bräunungsgraden, locker auf dem Teller verteilt. Gäste essen von oben. Das Rezeptbuch zeigt den fertigen Teller als Pixelbild.
- Neue 3D-Tüte mit beidseitigem, randlosem KS-Print und FRIES-Schriftzug. Einheitliche Darstellung in Lieferung, Kühlschrank, Hand und Laden-PC.
- Beim Befüllen öffnet die zweite Hand die Naht. Die Tüte dreht sich über dem gewählten Korb, die Pommes fallen aus der Öffnung und die leere Tüte fällt zusammen.
- Sanftes Anheben, Schweben und Absenken für Tiefkühlpommes, alle Getränke, einzelne Stücke in den Gemüsekörben sowie jeweils das oberste Fladenbrot und Dürüm.
- Deckel und Front der Lieferkiste zeigen jetzt die neue KS-Friestüte.
- Beide Frittierkörbe nach dem Befüllen per Klick absenken und anheben. Garzeit pausiert außerhalb des Öls. Eigene Anzeigen, abgestufte Bräunung, Verbrennen und Entsorgen, neue Griff- und Abtropfanimationen.
- Kurzanleitung im Pommes-Rezept. Verbrannte Pommes als eigenen Gegenstand entnehmen und selbst in den Abfall werfen.
- Einzelne ungeöffnete Pommes-Tüten lassen sich ins gewählte Fach des Lagerkühlschranks zurücklegen.
- Pommes bleiben bis zum Verbrennen goldgelb und werden erst dann schwarz.
- Gleichmäßige Maschen auf beiden Seiten der LKW-Einfahrt.
- Transparente Soßentanks, Dosierflaschen und Nachfüllflaschen mit gebogenen KS-Etiketten, Sortenfarben und Füllskalen an Tank und Dosierflasche.
- Einheitliche Soßenfarben in Tanks und Flaschen, weiße Dosierspitzen mit angebundener Schutzkappe.
- Beim Nachfüllen und Belegen passen Soßenstrahl und abgerundete Soßenstreifen zu Auslass und Füllfarbe.
- Edelstahl-Fritteuse mit Drahtkörben, bewegter Öloberfläche, Wellen, Blasen, Spritzern und auslaufendem Dampf.
- Mitarbeitertür als verzinkte Stahltür mit heller Zarge, schwarzen Griffen und beidseitigem Stopphand-Schild.
- Schwarzer Schreibtisch mit Stahlgestell und T-Füßen für das komplette Kebab-OS-Setup.
- Kassenlayout mit größerer Produktvorschau für umfangreiche Bons. Großer Bon mit Pommes und Cola in Edge auf Deutsch und Englisch gesichtet. tutorial-order-display-test, fries-orders und Vollbuild bestanden.
- Neue Doppeldisplay-Kasse und KS-Kartenterminal. Kasse und Logo in Edge von beiden Seiten gesichtet. fries-orders prüft Ablehnung, Annahme, Auszahlung, Abschalten und Rückkehr zur neutralen Anzeige. tutorial-order-display-test und Vollbuild bestanden.
- Kartenterminal im Mehrspieleraufbau offen. Der reguläre Mehrspielertest stoppt am deaktivierten Modus. Ein Versuch mit Freischaltung im Testbundle stoppte vor dem Kassentest beim Erstellen des Raumcodes.
- Animierter KS-Bon und eingelassene Gemüseschalen mit dichterer Füllung. Volle, teilweise gefüllte und leere Schalen sowie den Bon in Edge gesichtet. fries-orders, vegetable-desk-test und Vollbuild bestanden.
- Fleischtransfer und Papierlabels in Edge gesichtet. durum-wrap-test prüft das gemeinsame Fleischmaterial und die Form. sauce-models-test und Vollbuild bestanden.
- Temporärer Fehlerhinweis auf der Kasse und schwebende Zutatenpfeile. In Edge gesichtet. fries-orders und tutorial-order-display-test prüfen fehlende Pommes, das Ende der Anzeige bei Annahme sowie Pfeile für zusätzliche und bereits belegte Portionen.
- Zutatenpfeil-Einstellungen in Haupt- und Pausenmenü. fries-orders prüft Standardwerte, die optional gespeicherte Auswahl nach Neuladen, die Größe und Deckkraft im Spielstapel. Vollbuild bestanden.
- 1.0.4 gebaut. Edge-Vorschau zeigt den mittig ausgerichteten Fleischpfeil. fries-orders prüft Übergang, Puls und Ausblenden sowie die feste Position bei rotierendem Spieß. legal-test und seo-test prüfen Versionsanzeige und öffentliche Versionshinweise.
- Feste Pfeilgröße und Deckkraft, An/Aus-Schaltflächen und gemeinsamer 30-Tage-Speicherbutton in den Spiel-Einstellungen. fries-orders prüft Haupt- und Pausenmenü, Wiederherstellung von Pfeilen, Lautstärke und Grafikqualität nach Neuladen sowie den Haken bei konstanter Deckkraft. Vollbuild bestanden.
