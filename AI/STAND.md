# Aktueller Funktionsstand

Stand 20.12.2026. Dies ist eine Orientierung anhand der aktuellen Quellen und bisherigen Änderungen. Prüfe bei einem späteren Konflikt den tatsächlichen Code.

## Karte & Darstellung

- [x] Kleiner Dönershop ohne Haupteingang, Personaltür und Lagerraum mit Klapptüren, seitliches Drive-through-Fenster, Innen- und Außenbeleuchtung.
- [x] Arbeitsbereiche: zwei Brotgrills, rotierender Dönerspieß, Beleginsel, Schneidestation, Getränkekühlschrank, Spüle, saubere/dreckige Tellerablage, Müll. PC als visuelles Objekt.
- [x] Animierte Schubladen/Kühlschränke, Türschwenk und Wegdrücken des Spielers. Schubladen hohl, Gegenstände können in ihnen liegen und mitbewegt werden.
- [x] Außenfassade, Straßen, Parkplatz, Gehweg für zehn wartende Personen, grüne Doppelmülltonne. Bushaltestelle, Bestellmikrofon, Warenannahmestation und zwei kleine hintere Tonnen entfernt.
- [x] Uhr über Personaltür hat normale, schnelle und rückwärts laufende Phasen. Lichtschalter als Wippe, startet eingeschaltet.

## Küche und Vorräte

- [x] Zwei Brotkisten mit je vier Stück. Brote verschwinden bei Entnahme; Lagerstation füllt beide Kisten auf. Zwei Grills mit auch im Leerzustand bedienbaren Deckeln, 30 Sekunden Toastzeit, Progress-Anzeige, Röstspuren und Verbrennen nach weiterer Zeit.
- [x] Fünf frische Gemüsesorten, je sechs Stück. Rohgemüse auf Brett ablegen, Messer nehmen, schneiden (~1,6 s). Bereits geschnittenes Gemüse gegen neues Rohgemüse tauschen; automatischer Schneidevorgang beim Tausch mit verfügbarem Messer. Geschnittenes Gemüse in zugehöriges Fach füllen.
- [x] Zutatenfächer und drei Soßen starten leer. Soßenflaschen an Wandtuben auffüllen. Fleisch nur frisch vom Spieß; ein Ring pro Portion weniger (58 Ringe). Beim Belegen bleibt die nun leere Fleischkelle im aktiven Hotbar-Slot und kann sofort erneut verwendet werden.
- [x] **Neuester Stand der Werkzeuge:** Alle fünf Gemüsezangen liegen diagonal in ihren zugehörigen Fächern, Griff am Rand, neben den Zutaten-Icons. Sie verschwinden bei Benutzung und kehren in das Fach zurück. Nur zwei Fleischspatel und das Messer hängen am Wandregal. Auf dem Spatelbrett können beide Spatel mit oder ohne Fleisch liegen. Einer liegt mittig, zwei rücken animiert nebeneinander. Papierstapel rechts davon unter den Soßen.
- [x] Mehrere Teller und Döner gleichzeitig. Belegbrett zentriert einen Teller oder verteilt zwei auf die Hälften. Auch frei platzierte Teller können Brot und Zutaten aufnehmen. Zutatenwahl, Reihenfolge und Rezept pro Teller.
- [x] Eingewickelter Döner mit bedrucktem, anliegendem Papier oben, unten und an der Seite. Teller bleibt erhalten. Das Papiermodell und sein Druck sind bewusst abgestimmt.
- [x] Wasserstrahl mit Partikeln; rechts saubere Teller, links dreckige Teller. Mit gehaltenem Schmutzteller E/LMB am Becken: feste Kameraposition, automatischer viersekündiger Ablauf (Abspülen, Seife, Bürste, Klarspülen, Abtrocknen), zusammenhängende Arme, Dreck-Fade und Partikel. Wasser läuft in den Spülphasen automatisch. Bewegung bricht den Vorgang ab und der Teller bleibt dreckig.
- [x] Zwei Innenmülltonnen mit je acht sichtbaren Füllschichten. Volle Tonne per E/LMB leeren, Müllsack aufnehmen und in eine der zwei grünen Außenmülltonnen werfen. Beim Entsorgen von Fleisch bleibt der Spatel in der Hand, ein entsorgter Döner auf Teller hinterlässt einen dreckigen Teller.

## Inventar & Kontrolle

- [x] Drei Hotbar-Slots, PNG-Vorschauen aus den tatsächlichen 3D-Modellen, Zahlen/Mausrad, ein weiteres Drücken der aktiven Nummer leert die Hand. Volles Inventar darf keine vierten Slots oder Itemverlust erzeugen.
- [x] Freies Ablegen, Aufheben, Schwerkraft, Kanten und Schubladen-Kollisionen. Q kurz lässt Gegenstand fallen. Q ab ca. 160 ms lädt eine mittige Leiste in Grün bis Rot, pro Richtung ca. 720 ms, pendelt fortlaufend. Loslassen wirft in Blickrichtung (ca. 1,45–9,5 m/s).
- [x] Pointer-Lock-Menü und Escape/Fokuswechsel, Maussteuerung, Springen, Sprinten und Ducken.

## Kunden & Wirtschaft

- [x] **Zehn Kunden pro Schicht**, sechs weibliche und vier männliche Modelle. Verschiedene Frisuren, Gesichtstexturen und Kleidung. Avatar-Editor des Spielers nutzt weiterhin den männlichen Usta.
- [x] Zehn feste individuelle Bestellungen mit unterschiedlichen Zutaten, fünf davon mit Ayran. Preise 7,50 € für Döner und 2,00 € für Ayran, maximaler Schichtumsatz 85,00 €. Tablet zeigt aktuellen Namen, Toppings und gerenderte Produktbilder. HUD zählt bis 10 und animiert die Auszahlung.
- [x] Orange rotierende Ausgaberinge erscheinen bei freien relevanten Stellplätzen. Offenes Fenster, Teller mit Döner und ggf. Ayran platzieren, Klingel E/LMB. Kunde holt Bestellung ab. Bei falschem Rezept/Getränk verärgerte Reaktion und keine Bezahlung. Übrige Kunden rücken nach.
- [x] Arcade-Transformation mit gehaltenem Messer und E/LMB am erreichbaren Kunden. Dieser verschwindet, ein aufhebbarer Dönerspieß erscheint, Bestellung fällt aus. Neuer Spieß kann nur eingesetzt werden, wenn der alte vollständig verbraucht wurde.

## Charakter & Animationen

- [x] Retro-Avatar mit getrennten Körpergelenken, editierbaren Outfits, Haut, Haar, Bart und Brille. Avatar-Auswahl im lokalen Browser gespeichert (`kebap.look.1`). Schürze mit Kebap-Shift-Logo.
- [x] F-Emote-Rad mit Winken, Handshake, Breakdance, Armwelle, Backflip, Rauchen, Hand am Mund, Twerk. Third-Person-Kamera bei Emotes 3–8, Ablauf und Cooldown schützen vor Spam.
- [x] Kein roter T-Shirt-Sonderskin mehr. Keine generelle Rechtsklick-Geste. Rechtsklick am Becken kann ebenfalls die automatische Tellerwäsche starten.

## Entwicklungsstand

Die aktuell gestartete Spielen.html wird durch den Build erzeugt. Die zuletzt vorgenommenen funktionalen Änderungen wurden vor dem Speichern im Browser getestet. Umfang und Grenzen sind in TODO.md festgehalten.
