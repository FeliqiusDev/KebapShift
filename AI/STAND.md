# Aktueller Funktionsstand

Stand 20.12.2026. Dies ist eine Orientierung anhand der aktuellen Quellen und bisherigen Änderungen. Prüfe bei einem späteren Konflikt den tatsächlichen Code.

## Spielstart

- [x] Bei jedem Öffnen läuft eine Cutscene auf einer Schlafdecke. Ein Investor im Anzug bringt Koffer und Schlüssel. Rechtsklick auf den Koffer gibt $1,500.00. Der Schlüssel wird separat per E/LMB aufgenommen. Personaltür ist vorher gesichert; eine First-Person-Animation reißt die Bretter ab, steckt den Schlüssel ins Schloss und öffnet die Tür, danach geht das Licht an. Die Schlafdecke verschwindet nach dem Intro.
- [x] Sechs Möbelstationen müssen am PC gekauft werden. Spüle, Belegstation, Doppelgrill/Brot, Gemüse je $250; Getränkekühlschrank und Lagerkühlung je $200. Möbelkäufe lösen nacheinander LKW-Lieferungen aus. Große Pakete belegen alle drei Hotbar-Slots. Gelber vollständiger 3D-Umriss zeigt den vorgesehenen Aufbauplatz. Erst E/LMB am Standort installiert die Station. Bestand und Lebensmittel werden nach den sechs Installationen freigeschaltet. Stationen sind vorher unsichtbar und haben keine Möbelkollisionen. Das Lagerregal steht bereits da.

## Karte & Darstellung

- [x] Hauptmenü-Titel schwingt langsam und leicht seitlich mit kleiner Rotation. Bei reduzierter Bewegung bleibt er statisch.

- [x] Kleiner Dönershop ohne Haupteingang, Personaltür und Lagerraum mit Klapptüren, seitliches Drive-through-Fenster, Innen- und Außenbeleuchtung.
- [x] Arbeitsbereiche: zwei Brotgrills, rotierender Dönerspieß, Beleginsel, Schneidestation, Getränkekühlschrank, Spüle, saubere/dreckige Tellerablage, Müll und benutzbarer PC.
- [x] PC mit „Kebab OS“: E/LMB an Monitor oder Tower fährt die Kamera zum echten Bildschirm. Auswahlpfeil folgt Pfeil hoch/runter und Mausbewegung über den Menüzeilen. Enter/Linksklick öffnen Bestand (Live-Liste) und Einkauf mit Möbeln und Lebensmitteln (13 Produkte, Warenkorb, Preis und Lieferung). Escape geht eine Ebene zurück und schließt im PC-Hauptmenü mit Rückfahrt und erneuter Mausbindung. HUD/Hand werden ausgeblendet und Bewegung, Blickrichtung, Hotbar, Sprung, Wurf und Emotes sind während der Nutzung gesperrt; Kochzeiten laufen weiter. Lokale exklusive PC-Sitzung, Transport-Schnittstelle für eine spätere serverseitige Multiplayer-Sperre; Fokusverlust gibt den PC frei.
- [x] Bestandsseite: 19 Zeilen mit Name, numerischer Menge und PNG aus den echten 3D-Modellen. Vier Zeilen gleichzeitig, Mausrad/Pfeile/PageUp/PageDown/Home/End zum Scrollen; Zahlen werden bei offenem PC binnen 100 ms aktualisiert. Soßen zeigen verfügbare Portionen plus Tankladungen/Flascheninhalt; weitere Einträge: Fladenbrot, nutzbare Dönerspieße, Lagerkühlschrank, alle Teller inkl. sauber/schmutzig/belegt, unbenutztes Papier, Ayran und je fünf rohe/geschnittene Gemüsesorten. Umlegen zwischen Stationen, Hotbar und loser Welt zählt Items nicht doppelt.
- [x] Animierte Schubladen/Kühlschränke, Türschwenk und Wegdrücken des Spielers. Schubladen hohl, Gegenstände können in ihnen liegen und mitbewegt werden.
- [x] Außenfassade, Straßen, Parkplatz, Gehweg für zehn wartende Personen, grüne Doppelmülltonne. Bushaltestelle, Bestellmikrofon, Warenannahmestation und zwei kleine hintere Tonnen entfernt.
- [x] Uhr über Personaltür hat normale, schnelle und rückwärts laufende Phasen. Lichtschalter als Wippe, startet eingeschaltet.
- [x] Roter Rückholknopf links vom PC: E/LMB mit kurzem Druckhub und Positionssound holt lose bzw. fliegende Items zurück. Messer und Kellen ans Rack, Vorräte an ihre Quelle, Schmutzteller bleiben schmutzig. Alle Hotbar-Slots, belegte Grills, Ausgabe, Schnitt-/Spatelbrett, Belegbrett und eingelagertes Schubladeninventar bleiben erhalten. Gerichte behalten Rezept und Teller; sie kommen auf freie Belegbrettplätze, sonst unbeschädigt auf die beschriftete Rückholablage im Trockenlager. Volle Vorratsablagen nutzen ebenfalls diese Ablage. Mehrfachklicks erzeugen keine neuen Items.

## Küche und Vorräte

- [x] Zwei Brotkisten mit Platz für je vier Stück. Sie starten leer; ein gekauftes Paket enthält acht Brote und wird in die Kisten eingeräumt. Zwei Grills mit auch im Leerzustand bedienbaren Deckeln, 30 Sekunden Toastzeit, Progress-Anzeige, Röstspuren und Verbrennen nach weiterer Zeit.
- [x] Fünf frische Gemüsesorten, je sechs Stück pro Paket und Arbeitsfach. Rohvorrat startet leer. Jede der fünf grünen Rohgemüsekisten ist frei zuweisbar und enthält jeweils eine Sorte. Das Schneidebrett hat drei einzeln anwählbare Plätze. Bis zu drei rohe Zutaten nebeneinander ablegen und mit gehaltenem Messer einen Durchgang starten: Das Messer fährt von links nach rechts und schneidet jede rohe Zutat nacheinander (~1,6 s pro Zutat). Fertige Zutaten bleiben auf ihrem jeweiligen Platz; leere und bereits geschnittene Plätze werden übersprungen. Einzelne Zutaten aufnehmen oder geschnittenes Gemüse gegen Rohgemüse tauschen (automatischer Durchgang mit verfügbarem Messer). Volle Plätze und volle Hotbar erzeugen keinen Itemverlust. Geschnittenes Gemüse in zugehöriges Fach füllen.
- [x] Zutatenfächer und drei Soßenflaschen starten leer. Jeder große Wandbehälter startet leer und fasst zehn Nachfüllpacks (je acht Portionen). Jede erfolgreiche Auffüllung, auch einer teilweise gefüllten Flasche, verbraucht eine Tankeinheit. Volle Flaschen verbrauchen nichts; leere Tanks können nicht auffüllen. Sichtbare Tankflüssigkeit sinkt unten verankert mit der Restkapazität. Fleisch nur frisch vom Spieß; ein Ring pro Portion weniger (58 Ringe). Beim Belegen bleibt die nun leere Fleischkelle im aktiven Hotbar-Slot und kann sofort erneut verwendet werden.
- [x] Papier ist endlich und startet bei null. Ein Einkaufspaket enthält zwölf Blätter. Nehmen/Zurücklegen/Zurückholen verschiebt sie nur; Einwickeln verbraucht ein Blatt. Die sichtbare Stapelhöhe folgt der Menge. Teller und alle Schubladen starten leer. Teller sind als Sechserpaket für $6.00 bestellbar; nach Abgabe bleibt der Teller schmutzig erhalten. Der Lagerkühlschrank ist anfangs leer. Die kostenlose Brotnachfüllstation wurde durch den Einkauf ersetzt.
- [x] **Neuester Stand der Werkzeuge:** Alle fünf Gemüsezangen liegen diagonal in ihren frei zuweisbaren Fächern, Griff am Rand. Die Icons und Grifffarben folgen der eingelegten Sorte. Leere Fächer werden nach Rückgabe der Zange wieder frei. Bei Benutzung bleiben Zangen in der Hand und können Zutaten aus anderen Fächern aufnehmen. Rechtsklick auf ein Gemüsefach legt die Zange zurück. Soßenflaschen bleiben nach Zugabe ebenfalls im Slot. Nur zwei Fleischspatel und das Messer hängen am Wandregal. Auf dem Spatelbrett können beide Spatel mit oder ohne Fleisch liegen. Einer liegt mittig, zwei rücken animiert nebeneinander. Papierstapel rechts davon unter den Soßen. Die drei Wandtanks für Soßen sind Teil der Gemüseschneidestation. Die Flaschen bleiben bei der Belegstation.
- [x] Mehrere Teller und Döner gleichzeitig. Belegbrett zentriert einen Teller oder verteilt zwei auf die Hälften. Auch frei platzierte Teller können Brot und Zutaten aufnehmen. Zutatenwahl, Reihenfolge und Rezept pro Teller.
- [x] Eingewickelter Döner mit bedrucktem, anliegendem Papier oben, unten und an der Seite. Teller bleibt erhalten. Das Papiermodell und sein Druck sind bewusst abgestimmt.
- [x] Wasserstrahl mit Partikeln; rechts saubere Teller, links dreckige Teller. Mit gehaltenem Schmutzteller E/LMB am Becken: feste Kameraposition, automatischer viersekündiger Ablauf (Abspülen, Seife, Bürste, Klarspülen, Abtrocknen), zusammenhängende Arme, Dreck-Fade und Partikel. Wasser läuft in den Spülphasen automatisch. Bewegung bricht den Vorgang ab und der Teller bleibt dreckig.
- [x] Zwei Innenmülltonnen mit je acht sichtbaren Füllschichten. Volle Tonne per E/LMB leeren, Müllsack aufnehmen und in eine der zwei grünen Außenmülltonnen werfen. Beim Entsorgen von Fleisch bleibt der Spatel in der Hand, ein entsorgter Döner auf Teller hinterlässt einen dreckigen Teller.

- [x] Einkauf und Lieferlogistik: Warenkorb bis zwölf Pakete, Lieferung unmittelbar nach Verlassen des PCs, sobald der Spieler drinnen, die Personaltür vollständig geschlossen und der Blick vom Hof abgewandt ist, mit Doppelhupe und begehbarer LKW-Rampe parallel zur hinteren Mauer. E/LMB nimmt Pakete, legt sie ab oder räumt passende Vorratsstationen ein. Rechtsklick öffnet/schließt abgelegte Kisten, E/LMB entnimmt aus offenen Kisten einzelne Einheiten. Restmengen bleiben im Paket. Auch der leere Karton bleibt als Gegenstand erhalten und kann entsorgt werden. Trockene Regale und Lagerkühlschrank haben ausgerichtete Paketplätze; zwei Haken rechts vom Regal für Ersatzspieße.

- [x] Möbelkäufe werden beim PC-Besuch gesammelt und gemeinsam in einem Lieferwagen abgesetzt. Sechs große Kartons stehen überlappungsfrei in zwei Spalten und drei Reihen. Weitere Möbelbestellungen können bei freiem Platz im bereits geparkten LKW ergänzt werden. Bei ausstehender Lieferung zeigt das HUD nötige Schritte an.

## Inventar & Kontrolle

- [x] Minimalistische weiße Pixel-Icons mittig (Greifen, Ablegen, Interagieren); keine Hover-Texte mit Tastenbelegung.

- [x] Escape aus dem PC öffnet das Spielmenü nicht mit: Der gesamte Tastendruck samt Wiederholungen gehört dem PC, und die Maus wird erst nach Loslassen wieder gebunden. Ein neuer Escape-Druck außerhalb des PCs öffnet wie gewohnt das Pausemenü.

- [x] Drei Hotbar-Slots, PNG-Vorschauen aus den tatsächlichen 3D-Modellen, Zahlen/Mausrad, ein weiteres Drücken der aktiven Nummer leert die Hand. Volles Inventar darf keine vierten Slots oder Itemverlust erzeugen.
- [x] Freies Ablegen, Aufheben, Schwerkraft, Kanten und Schubladen-Kollisionen. Q kurz lässt Gegenstand fallen. Q ab ca. 160 ms lädt eine mittige Leiste in Grün bis Rot, pro Richtung ca. 720 ms, pendelt fortlaufend. Loslassen wirft in Blickrichtung (ca. 1,45–9,5 m/s).
- [x] Pointer-Lock-Menü und Escape/Fokuswechsel, Maussteuerung, Springen, Sprinten und Ducken.

## Kunden & Wirtschaft

- [x] **Zehn Kunden pro Schicht**, sechs weibliche und vier männliche Modelle. Verschiedene Frisuren, Gesichtstexturen und Kleidung. Avatar-Editor des Spielers nutzt weiterhin den männlichen Usta.
- [x] Zehn feste individuelle Bestellungen mit unterschiedlichen Zutaten, fünf davon mit Ayran. Preise $7.50 für Döner und $2.00 für Ayran, maximaler Verkaufserlös $85.00. Tablet zeigt aktuellen Namen, Toppings und gerenderte Produktbilder. HUD zeigt das aktuelle Guthaben minimalistisch mit Geldsymbol. Startguthaben nach dem Intro $1,500.00 (nach Möbelkauf $100.00), Einkäufe werden abgezogen und korrekte Verkäufe gutgeschrieben.
- [x] Orange rotierende Ausgaberinge erscheinen bei freien relevanten Stellplätzen. Offenes Fenster, Teller mit Döner und ggf. Ayran platzieren, Klingel E/LMB. Kunde holt Bestellung ab. Bei falschem Rezept/Getränk verärgerte Reaktion und keine Bezahlung. Übrige Kunden rücken nach.
- [x] Arcade-Transformation mit gehaltenem Messer und E/LMB am erreichbaren Kunden. Dieser verschwindet, ein aufhebbarer Dönerspieß erscheint, Bestellung fällt aus. Neuer Spieß kann nur eingesetzt werden, wenn der alte vollständig verbraucht wurde.

## Charakter & Animationen

- [x] Retro-Avatar mit getrennten Körpergelenken, editierbaren Outfits, Haut, Haar, Bart und Brille. Avatar-Auswahl im lokalen Browser gespeichert (`kebap.look.1`). Schürze mit Kebap-Shift-Logo.
- [x] F-Emote-Rad mit Winken, Handshake, Breakdance, Armwelle, Backflip, Rauchen, Hand am Mund, Twerk. Third-Person-Kamera bei Emotes 3–8, Ablauf und Cooldown schützen vor Spam.
- [x] Kein roter T-Shirt-Sonderskin mehr. Keine generelle Rechtsklick-Geste. Rechtsklick am Becken kann ebenfalls die automatische Tellerwäsche starten.

## Entwicklungsstand

Die aktuell gestartete Spielen.html wird durch den Build erzeugt. Die zuletzt vorgenommenen funktionalen Änderungen wurden vor dem Speichern im Browser getestet. Umfang und Grenzen sind in TODO.md festgehalten.
