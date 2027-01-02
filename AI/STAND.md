# Aktueller Funktionsstand

- Lieferwagen mit zwei gepolsterten Sitzen, zufälligem Gastfahrer am Steuer und glatter Motorhaube. Der Laderaum hat Zurrschienen, Bodenösen, Dachrippen und zwei kaltweiße Deckenleuchten auf halber Stärke.

- Weißer KS-Delivery-Kofferwagen mit flachem Fahrerhaus, sichtbarem Fahrer und beweglichen Rädern. Kabine, Spiegel und Koffer haben getrennte Kollisionsflächen. Der geparkte Laderaum bleibt über die Heckrampe zugänglich.

- Beim Essen zeigt das offene Dürüm-Ende zum Gast und folgt beim Abbeißen den Lippen. Der Teller bleibt stehen. Spatula-Treffer zeigen Sterne auf der Körperoberfläche und spielen dort einen kurzen Effekt ab. Die vier Wandlichtschalter haben quadratische, weiße Wippen.

- Sicherungskasten mit bündiger Tür und gedrucktem Warnsymbol. Innen je Stromkreis ein Hebel, eine beschriftete Zeile und eine grüne Statusleuchte bei aktiver Versorgung. Die Hand legt den Hebel um, dann wechselt die Versorgung.

- Das transparente KS-PNG sitzt direkt auf dem Kassengehäuse und auf einer quadratischen, verschraubten Metallplatte mittig an der Thekenfront.

- Durchgehende Frontblende mit KS-Panorama als einzelne PNG-Datei. Das Hintergrundraster läuft über die Übergänge und endet mit angeschnittenen Logos. Ein dünner Metallrahmen umschließt die Blende. Vier rückseitige Streben sitzen auf dem Dach. Markise und Dach behalten ihre Höhe.

- Hotbar und Brotregal zeigen die Dürüm-Beschriftung mit Unicode-Trennzeichen und passenden englischen beziehungsweise deutschen Texten. Küchen-, Lager- und Bestellhinweise nutzen die erweiterte Übersetzung in `src/i18n.ts`.

- Spieß: alter kurzer Abwärtszug ohne Kamerazoom. Die Schnittseite folgt der Spielerposition, auch bei der letzten Portion. Gelenke mit festen Längen, überarbeitete Kopf- und Rumpfform, Schürze und Schuhe.
- Speichern: öffentliche API nimmt Kontostand, XP und Bestand nur nach Regelprüfung an. Speicher-Codes werden bei Klick separat abgerufen. Ein Import mit anderem Cookie erzeugt eine eigene Kopie. CSP für statische Seiten und API-Header.

- Küchenarme mit geführtem Ellbogen, beweglichen Fingerknöcheln und drehbarem Unterarm. Beim Abwasch hält die linke Hand den Rand und die rechte führt die Werkzeuge. Beim Schneiden stabilisiert die freie Hand das Gemüse. Ruhige Körperhaltung und gegenläufige Gehbewegung im Avatar.

- Der Abfalleimer zwischen Belegstation und Grill ist entfernt. Gelbe Paprika sind an der Prep-Station runder geformt und heben sich damit stärker von den flachen Zutaten ab.
- Aufträge starten den nächsten Liefer-LKW direkt, sobald der vorherige die Zufahrt verlassen hat. Vor der Einbiegung wartet er weiterhin auf freien Verkehr.
- Ab Level 25 wird einmalig eine Fritteuse über die gespeicherte Lieferwarteschlange geschickt. Sie kommt als Einzelkarton; E am freien Platz zwischen Prep und Grill stellt das Low-Poly-Gerät auf.

- Küchenanimationen nutzen den gedrehten Handballen als Griffpunkt. Die Uhr sitzt starr am Unterarm. Beim Abwasch bleibt der Teller im Becken sichtbar. Gesperrte Rezepte zeigen Silhouette, lokalisierten Sperrstatus und Freischaltlevel.

- Nach dem Abwasch endet die Anleitung. Der zweisprachige Rezepthinweis verschwindet nach drei Spielsekunden. Der Investor geht bei freier Spielersteuerung weiter bis hinter die Straßenecke. Küchenaktionen nutzen Armgeometrie des Avatars. Beim Schneiden führt der Spatel die Hand. Dürüm mit durchgehendem Radius, gefaltetem Papierboden und Krümeln.

Stand 26.12.2026. Dies ist eine Orientierung anhand der aktuellen Quellen und bisherigen Änderungen. Prüfe bei einem späteren Konflikt den tatsächlichen Code.

## Spielstart

- [x] Nur im Entwickler-Build läuft die Uhr bei gehaltener P-Taste 25-mal schneller. Sonne, Mond und Wolken folgen der Uhr. Alle anderen Abläufe verwenden die normale Framezeit.

- [x] Seitentitel und Linkvorschau sind auf Englisch. Die im Spiel ausgewählte Sprache ist davon unabhängig.

- [x] Das Hauptmenü verlinkt zwischen Datenschutz und Impressum den YouTube-Kanal @KebapShift über ein kleines selbst gezeichnetes Play-Icon.

- [x] Version 1.0 startet ohne Sprachpräferenz auf Englisch mit Empfindlichkeit 15, Sichtfeld 90, Lautstärke 100 und Renderauflösung 100. Datenschutz, Impressum und Patch Notes sind auf Deutsch und Englisch im Haupt- und Pausemenü lesbar.
- [x] Version 1.0.5 enthält die Laden-Upgrades Spülmaschine und Mixer ab Level 15. Die scrollbare Patch-Historie beginnt mit „1.0 – Die erste Schicht“. src/release-notes.ts enthält die zweisprachigen Einträge. Neue Versionen am Ende der Quelldatei ergänzen und ältere Einträge behalten. Im Spiel erscheint die neueste Version oben. Wenn Felix neue Notizen für die aktuelle Version anfragt, deren bestehenden Eintrag ergänzen.

- [x] Der Charaktereditor zeigt sechs Kategorien und eine manuell drehbare Vorschau. Nach drei Sekunden ohne Drehen kehrt die Figur zur Vorderansicht und leichten Leerlaufbewegung zurück. Für Augen, Haare, Bart und Haut stehen jeweils zwei mittig angeordnete vertikale Regler für Naturtöne und RGB-Farbtöne bereit. Haare, Bart, Brillen und Augen zoomen animiert auf den Kopf. Zurück stellt die Ganzkörperansicht wieder her. Frisuren, Bärte, Brillen und Augen haben je zehn Vorschauen aus dem 3D-Kopfmodell. Brillen haben räumliche Fassungen, Bügel und Gläser. Der Outfitkatalog enthält vier Startoutfits, vier Kaufoutfits ($25–$55) und zwei Freischaltungen nach dem Tutorial bzw. ab Tag 3. Ein bestehender Online-Spielstand ist für Käufe erforderlich und speichert Outfitbesitz und Aussehen beim nächsten Speichern.

- [x] Personaltür schwingt beim Öffnen immer vom Spieler weg: aus dem Laden nach draußen, vom Hof in den Laden. Der Kebab-OS-Bildschirm reserviert keinen unteren Steuerungshinweisbereich mehr und zeigt die Mehrspieler-Seite vollständig.

- [x] Nach dem Tutorial kann der Host im Kebab OS eine Online-Runde einschalten. Ein Gast tritt mit sechs Ziffern unter „Spiel laden / beitreten“ bei. Der Host behält die Welt und den Spielstand.

- [x] „Skip to Game“ startet die reguläre Schicht bei Kunde 1 mit Licht, allen sechs Möbeln, $100, vollen Roh- und Schnittfächern, Spieß, Brot, Tellern, Papier, Ayran und drei gefüllten Flaschen und je 100 Portionen in den Tanks. Keine Serververbindung oder Speicherung in dieser Runde.

- [x] Nach „Neues Spiel“ läuft eine Cutscene auf einer Schlafdecke im Lieferhof. Ein Investor im Anzug bringt Koffer und Schlüssel. Linksklick auf den Koffer gibt $1,500.00. Der größere Messingschlüssel liegt auf dem Koffer und wird separat per E/LMB in einen Hotbar-Slot aufgenommen. Beim Einsammeln des Koffers fällt ein noch nicht aufgenommener Schlüssel auf den Boden. Nach der Aufnahme ist der Schlüssel im Inventar gegen Ablegen, Werfen und Einräumen in Schubladen geschützt. Personaltür ist vorher gesichert; E oder Linksklick mit ausgerüstetem Schlüssel verbraucht diesen einmalig und startet die Türanimation. Ohne ausgerüsteten Schlüssel erscheint „Abgeschlossen“; eine First-Person-Animation reißt die Bretter ab, steckt den Schlüssel ins Schloss und öffnet die Tür. Der Hauptschalter im Sicherungskasten versorgt den Laden mit Strom. Die Schlafdecke verschwindet nach dem Intro.
- [x] Sechs Möbelstationen müssen am PC gekauft werden. Spüle, Belegstation, Doppelgrill/Brot, Gemüse je $250; Getränkekühlschrank und Lagerkühlung je $200. Möbelkäufe eines PC-Besuchs kommen gemeinsam im LKW. Große Pakete belegen alle drei Hotbar-Slots. Gelber vollständiger 3D-Umriss zeigt den vorgesehenen Aufbauplatz. Erst E/LMB am Standort installiert die Station. Bestand und Lebensmittel werden nach den sechs Installationen freigeschaltet. Stationen sind vorher unsichtbar und haben keine Möbelkollisionen. Das Lagerregal steht bereits da.

- [x] Englischsprachiges Hauptmenü (Deutsch in Einstellungen auswählbar) mit Neues Spiel, Spiel laden und Einstellungen. Neues Spiel startet Intro mit Mausbindung; nach dem Intro unmittelbar spielbar. Pause mit Fortsetzen, Spiel speichern, Einstellungen und Hauptmenü. D1-Speicherung mit dauerhaftem 32-stelligem Wiederherstellungscode und serverseitiger Regelprüfung. Jede Welt wird alle fünf Minuten sowie bei manuellem Speichern unter ihrem bisherigen Code aktualisiert. Beim Speichern dreht sich rechts auf halber Höhe eine kleine Diskette. Gespeichert werden Inventar, lose Items samt Schubladen/Physik, Möbel, Geld, Kundenfortschritt, Lieferungen, Stationen, Türen, Licht und Introfortschritt. Laden rekonstruiert Modelle. Laden ist per Geheimcode geräteübergreifend auf derselben Pages-Website möglich.

- [x] Kompakte Einführung mit 18 Aufgaben, kurzen Titeln ohne Zähler, gelb pulsierenden Zielen und blinkender Bestellanzeige. Einstieg, alle Möbel kaufen/aufbauen, 14 Starterprodukte bestellen/einräumen, Fleisch rösten, Brot toasten, Teller und Brot aufs Brett, Fleisch holen, Tomate und Salat einzeln schneiden und direkt in ein Zutatenfach einräumen, Knoblauchsoße füllen, nach Murats Rezept belegen, einwickeln, ausgeben, klingeln und den dreckigen Teller vollständig spülen. Tutorialfortschritt und Bestellungen werden gespeichert. Ältere Rezepte mit Soßen in der Zutatenliste werden beim Laden in das aktuelle Bestellformat übernommen. Ältere Tutorialstufen werden beim Laden zugeordnet.

## Karte & Darstellung

- [x] An der Hofzufahrt liegen die Lichtziele der vier Laternen auf dem Asphalt. Die Baumplatzierung hält Mast und Ausleger frei.

- [x] An der Hauptstraße folgt der Gehweg beidseitig der gerundeten Einmündung. Die Zufahrt verjüngt sich in der Kurve auf die lichte Breite zwischen den Torpfosten. Der Gehweg hat eine durchgehende Betontextur. Die Einfahrt hat einen Zebrastreifen, an dem der LKW in beiden Richtungen wartet. Straßenautos bremsen für Personen in ihrer Spur im Einmündungsbereich.

- [x] Spießmotor, Heizglühen und Fleischabschneiden brauchen Küchenstrom. Die Küchensicherung und der Hauptschalter können den Spieß abschalten. Der Wandschalter schaltet das Deckenlicht.
- [x] Auf dem vorderen Getränkekühlschrank steht ein anklickbares Retro-Radio mit der Bedienseite zum Gang. Ein eigens erzeugter Jazz-Loop spielt räumlich aus dem Lautsprecher, der auf die Musik reagiert. Noten steigen auf und verblassen. In Kebab OS regeln „Soundeffekte“ und „Radiomusik“ getrennt von 0 bis 100 Prozent. Beide Werte bleiben im Browser gespeichert. Der Track ist auch offline in Spielen.html verfügbar.

- [x] Am Salattresen kann jede Sorte nur ein Gemüsefach neu belegen. Das vorhandene Fach lässt sich auffüllen. Nach dem Leeren steht es wieder für eine andere Sorte zur Verfügung.

- [x] Gelegentliche Passanten starten 5–10 Meter seitlich vom Laden, gehen am Schaufenster vorbei und laufen bis zum Nebel weiter. Von links nach rechts gehen sie auf der Ladenseite des Gehwegs, von rechts nach links auf der Straßenseite.

- [x] An der hinteren rechten Zaunecke steht T im schwarz-grünen Polo mit blondem Wellenhaar. Beim Anvisieren aus kurzer Entfernung erscheint sein Name in der Item-Anzeige. Er blickt in den Hof, verlagert leicht sein Gewicht und hält seine Zigarette auch zwischen den Zügen in der Hand. Die Spitze raucht leicht, glimmt beim Ziehen heller und T klopft danach Asche ab. Gelbe Öltropfen fallen aus dem Haar, spritzen auf dem Boden und hinterlassen kurz einen Ölfleck.

- [x] Im obersten Fach des Lagerkühlschranks steht eine leicht durchsichtige schwarze Soßenflasche mit dem Namen „???“. Mit ihr lassen sich Ts Pfützen per Klick aufschaben. Jede Pfütze füllt genau eine Portion auf, bis maximal zehn. Die Flasche heißt gefüllt „Gelbe Soße“. An der Spüle lässt sie sich ausleeren und heißt danach wieder „???“.

- [x] Eine Portion Gelbe Soße lässt sich wie die anderen Soßen auf einen offenen Döner geben. Sie wird als eigener Zusatz gespeichert. Die Kasse bewertet weiterhin die bestellten Zutaten und das Getränk. Gäste am Tisch bekommen beim ersten Bissen Ts blonde Haarwelle und tropfen Öl. LieferAli bekommt die normale Abholanimation.
- [x] T, seine Flasche und alle Gelbe-Soße-Effekte gehören zum Entwickler-Build. Die öffentliche Pages-API entfernt die zugehörigen Daten aus Spielständen und Mehrspieler-Snapshots.

- [x] Bei den Deckenröhren verteilt sich der Lichtkegel über beide Röhren in voller Länge. Hof- und Fassadenleuchten sowie Scheinwerfer und Rücklichter verwenden die Maße ihrer Leuchtflächen.

- [x] Die Straße und der Gehweg reichen zu beiden Seiten weiter. Ab dem alten Straßenende wird der Nebel dichter. Autos erscheinen und verschwinden darin und tragen helle Scheinwerfer sowie rote Rücklichter mit weichen Lichtkegeln.
- [x] Gäste biegen nach dem Ausgang zufällig links oder rechts ab und laufen auf dem Gehweg bis in den dichten Nebel. Die Gehzeit zählt weder zum Limit im Laden noch zur Wartezeit bis zum nächsten Gast.

- [x] Die Personaltür ist ab Betätigung der Klinke bis zum vollständigen Schließen gesperrt. Danach kann sie wieder geöffnet werden.
- [x] Volumetrische Lichtkegel laufen weich aus. Die Tiefenwerte der Szene begrenzen den Effekt an Wänden, am Boden und an Möbeln.

- [x] Sichtbare, weich auslaufende Lichtkegel an den Röhren, den Hängelampen, den drei Hofleuchten und den Leuchten unter der Markise. Innen folgen die Kegel Lichtfarbe, Helligkeit und Sicherungen. Außen dimmen sie mit der Tageshelligkeit und übernehmen Hauptstrom, Helligkeit und Lichtfarbe des Ladens. Um 07:00 herrscht Nachtlicht. Ab 08:00 wird es allmählich heller, um 13:00 erreicht das Tageslicht seinen Höchststand. Danach dimmt es bis zum Sonnenuntergang ab 18:00. Um 20:00 gilt wieder die Nachtbeleuchtung.
- [x] Dritter benutzbarer Mülleimer in der Lücke zwischen Fladenbroten und Soßenstation. Bestehende Spielstände laden mit leerem drittem Eimer. Ein Wandventilator nahe dem Sicherungskasten dreht sich langsam, solange der Hauptstrom an ist.

- [x] Röhren und Hängelampen leuchten mit nach unten gerichteten Kegeln. Über den Tischen bleiben die Hängelampen. Die vier Deckenbalken und die Holzleisten an beiden Seitenwänden reichen bis zur Rückwand. Hinter den Bäumen liegt dichter Straßennebel. Autos fahren alle 10–15 Sekunden auf zwei getrennten Spuren, gelegentlich in beiden Richtungen gleichzeitig.
- [x] Ayran-Kühlschrank mit Griff und kleinem Gelenk. Das Fladenbrot hat eine unregelmäßige Kruste, Poren und Röststellen. Die Papierfalten folgen dem Brotprofil.

- [x] Hauptmenü-Titel schwingt langsam und leicht seitlich mit kleiner Rotation. Bei reduzierter Bewegung bleibt er statisch.
- [x] Gäste halten den Döner beim Essen mit der offenen Seite zum Mund. Er bleibt gleich groß und verschwindet nach dem Essen. Der dreckige Teller bleibt stehen.
- [x] Durchreiche mit Edelstahlablage zwischen Soßenstation und Spüle. Die Oberkante liegt auf der Fliesenfuge der Wand. Die heiße Soße sitzt mittig über der Öffnung. Teller lassen sich mit E aus bis zu 4,8 Metern von beiden Seiten abstellen und aufnehmen. Von der Küche aus sind auch die Tellerstapel an der Spüle durch die Öffnung erreichbar.
- [x] Beim aktiven Toasten zeigt der Fladenbrotgrill einen kurzen Dampfschub, Glut am Grillspalt, aufsteigende Dampfschwaden und Brutzeln. Die Effekte enden beim Öffnen, bei Stromausfall oder nach Ablauf der Toastzeit.
- [x] Türgriffe drücken sich beim Öffnen und Schließen nach unten und federn zurück. Die Personaltür ist vom Hof gesehen links angeschlagen und öffnet von beiden Seiten in den Laden.

- [x] Gastraum mit zwei Vierertischen und Pflanzkübeln. Der Vordereingang ist für Gäste reserviert. Spieler erreichen den Gastraum links am Tresen vorbei und den Lieferhof durch die Personaltür. Glas schützt die Salate, die Ausgabe rechts liegt frei.
- [x] Sechs gerahmte Originalposter im Gastraum. Von hinter der Theke aus hängen links Döner, Ayran und Dürüm. Rechts hängen von links nach rechts „Can You Handle the Shift?“, das KS-Logo und die Produktübersicht. Die PNGs sind auch in Spielen.html eingebettet.
- [x] Arbeitsbereiche: zwei Brotgrills, rotierender Dönerspieß, Beleginsel, Schneidestation, Getränkekühlschrank, Spüle, saubere/dreckige Tellerablage, Müll und benutzbarer PC.
- [x] Spüle samt Hahn, Papier, Seife, Bürsten, Tuch und zugehörigen Markierungen um 0,24 m nach links versetzt. Das Becken liegt bündig auf Höhe der Arbeitsfläche; sein Boden füllt die Innenöffnung nahezu vollständig. Der Mittelpunkt zwischen den sauberen und dreckigen Tellern liegt mittig in der Wandöffnung. Links neben dem Lagerkühlschrank gibt es einen einzelnen Ersatzspießhaken.
- [x] PC mit „Kebab OS“: E/LMB an Monitor oder Tower fährt die Kamera zum echten Bildschirm. Auswahlpfeil folgt Pfeil hoch/runter und Mausbewegung über den Menüzeilen. Enter/Linksklick öffnen Bestand (Live-Liste) und Einkauf mit Möbeln und Lebensmitteln (15 Produkte, Warenkorb, Preis und Lieferung). Escape geht eine Ebene zurück und schließt im PC-Hauptmenü mit Rückfahrt und erneuter Mausbindung. HUD/Hand werden ausgeblendet und Bewegung, Blickrichtung, Hotbar, Sprung, Wurf und Emotes sind während der Nutzung gesperrt; Kochzeiten laufen weiter. Lokale exklusive PC-Sitzung, Transport-Schnittstelle für eine spätere serverseitige Multiplayer-Sperre; Fokusverlust gibt den PC frei.
- [x] Bestandsseite: 21 Zeilen mit Name, numerischer Menge und PNG aus den echten 3D-Modellen. Vier Zeilen gleichzeitig, Mausrad/Pfeile/PageUp/PageDown/Home/End zum Scrollen; Zahlen werden bei offenem PC binnen 100 ms aktualisiert. Soßen zeigen verfügbare Portionen plus Tank- und Flaschenfüllstand; weitere Einträge: Fladenbrot, nutzbare Dönerspieße, Lagerkühlschrank, alle Teller inkl. sauber/schmutzig/belegt, unbenutztes Papier, Ayran und je sechs rohe/geschnittene Gemüsesorten. Umlegen zwischen Stationen, Hotbar und loser Welt zählt Items nicht doppelt.
- [x] Animierte Kühlschranktüren, Türschwenk und Wegdrücken des Spielers. Beide Kühlschränke lassen sich am Türblatt und am Griff mit beliebigen gehaltenen Items öffnen und schließen, auch mit vollen Kartons. Spüle, Vorbereitungszeile und Gemüsebereich bestehen aus geschlossenen, durchgehenden Holzkörpern ohne Griffe, offene Rückseiten oder Einblick in Innenräume; alte Gegenstände aus früheren Küchenschubladen werden beim Laden frei vor dem jeweiligen Möbel abgelegt.
- [x] Front mit großen Scheiben, Markise und Logo. Hinterhof mit Drahtzaun, LKW-Zufahrt und Container rechts neben dem Personaleingang. Im Lager stehen schräge Gemüsekisten und Regale. Im aufklappbaren Sicherungskasten sperren drei Sicherungen die Wandschalter ihrer Zone. Der Hauptschalter unterbricht zusätzlich Spießantrieb, Heizung, Grillzeiten, PC, Rückholknopf und Kasse.
- [x] Die asphaltierte Hofzufahrt folgt den Kurven der LKW-Fahrstrecke. Baumgruppen und Fernnebel verdecken den Kartenrand. Vier Laternen an der Zufahrt und vier an der Hauptstraße haben volumetrische Lichtkegel. Einzelne Pixelwolken ziehen vorbei, Sonne und Mond bewegen sich abhängig von der Uhrzeit auf gebogenen Bahnen.
- [x] Zwei Uhren über Spüle und Brot. Helligkeit von 50 bis 150 Prozent und Lichtfarbe der Deckenlampen sind im Kebab OS regelbar und werden mitgespeichert. Ältere Helligkeitswerte außerhalb des Bereichs werden beim Laden auf die nächste Grenze gesetzt. Zwei unabhängige Wippen schalten dasselbe Personallicht. Zwei weitere schalten Küche und Gastraum einzeln. Der Hovertext zeigt Zone und Zustand.
- [x] Die rote Dose hinter dem PC-Monitor ist entfernt. Roter Rückholknopf rechts vom PC im Grundriss: E/LMB mit kurzem Druckhub und Positionssound holt lose bzw. fliegende Items zurück. Messer und Kellen ans Rack, Vorräte an ihre Quelle, Schmutzteller bleiben schmutzig. Alle Hotbar-Slots, belegte Grills, Ausgabe, Schnitt-/Spatelbrett und Belegbrett bleiben erhalten. Gerichte behalten Rezept und Teller; sie kommen auf freie Belegbrettplätze, sonst unbeschädigt auf die beschriftete Rückholablage im Trockenlager. Volle Vorratsablagen nutzen ebenfalls diese Ablage. Mehrfachklicks erzeugen keine neuen Items.

## Küche und Vorräte

- [x] Zwei Brotkisten mit Platz für je vier Stück. Sie starten leer; ein gekauftes Paket enthält acht Brote und wird in die Kisten eingeräumt. Zwei Grills mit auch im Leerzustand bedienbaren Deckeln, 15 Sekunden Toastzeit, Progress-Anzeige, Röstspuren und Verbrennen nach weiterer Zeit. Deckel haben getrennte Öffnungs-/Schließgeräusche; bei aktivem Grill läuft ein leises, weiches Brutzeln und klingt beim Öffnen, bei Stromausfall oder nach der Toastzeit aus.
- [x] Sechs frische Gemüsesorten inklusive gelber Paprika, je sechs Stück pro Paket und Arbeitsfach. Rohvorrat startet leer. Jede der sechs schrägen Holzkisten in drei Zweierreihen ist frei zuweisbar und enthält jeweils eine Sorte. Das Schneidebrett hat drei einzeln anwählbare Plätze. Bis zu drei rohe Zutaten nebeneinander ablegen und mit Klick aufs feste Messer einen Durchgang starten: Das Messer fährt von links nach rechts und schneidet jede rohe Zutat nacheinander (~1,6 s pro Zutat). Fertige Zutaten bleiben auf ihrem jeweiligen Platz; leere und bereits geschnittene Plätze werden übersprungen. Einzelne Zutaten aufnehmen oder geschnittenes Gemüse gegen Rohgemüse tauschen (automatischer Durchgang mit verfügbarem Messer). Volle Plätze und volle Hotbar erzeugen keinen Itemverlust. Geschnittenes Gemüse in zugehöriges Fach füllen.
- [x] Zutatenfächer und drei Soßenflaschen starten leer. Die kleinen Tuben stehen direkt auf den schwarzen Ablageplatten, ohne helle Zwischenplatten, und lassen sich an den drei Ablageplätzen umsortieren; bei freiem Hotbar-Platz wird eine zweite Flasche aufgenommen. Bei voller Hotbar tauscht die anvisierte Flasche mit der gehaltenen. Sorte, Füllstand, Nachfülltank und Position bleiben beim Speichern erhalten. Jeder große Wandbehälter fasst 100 Portionen, eine Flasche zehn. Beim Nachfüllen sinkt der Tankpegel um die tatsächlich übertragene Menge. Der Flaschenpegel steigt synchron und kann bei kleinem Tankrest unter zehn bleiben. Sichtbare Tankflüssigkeit sinkt unten verankert mit der Restkapazität. Fleisch nur frisch vom Spieß; das sichtbare Volumen sinkt mit jeder der 58 Portionen. Beim Belegen bleibt die nun leere Fleischkelle im aktiven Hotbar-Slot und kann sofort erneut verwendet werden.
- [x] Papier ist endlich und startet bei null. Ein Einkaufspaket enthält zwölf Blätter. Der sichtbare Stapel steht links direkt neben dem Assembly Board auf der Beleginsel. Nehmen/Zurücklegen/Zurückholen verschiebt sie nur; Einwickeln verbraucht ein Blatt. Die sichtbare Stapelhöhe folgt der Menge. Teller und Schränke starten leer. Teller sind als Sechserpaket für $6.00 bestellbar; nach Abgabe bleibt der Teller schmutzig erhalten. Der Lagerkühlschrank ist anfangs leer. Die kostenlose Brotnachfüllstation wurde durch den Einkauf ersetzt.
- [x] E/LMB aufs Zutatenfach belegt den einzigen offenen Döner am Brett. Mehrere offene Döner und frei abgelegte Teller erlauben eine gezielte Auswahl. Zangen bewegen sich zum Brot und zurück, ohne Hotbar-Slot. Das letzte Stück gibt das Fach frei. Die beiden Fleischkellen bleiben tragbar und lassen sich mit oder ohne Fleisch auf dem Spatelbrett ablegen.
- [x] Beim Belegen öffnet sich das Brot, die Hand kippt Fleisch von der Kelle oder lässt Gemüse aus der Zange fallen. Beim Auffüllen am passenden Wandtank klappt der Flaschendeckel auf, die Hand führt die Flasche unter den Auslass und der Füllstand steigt mit dem Soßenstrahl. Nach der Zugabe bleibt die Flasche im Slot.
- [x] Mehrere Teller und Döner gleichzeitig. Belegbrett zentriert einen Teller oder verteilt zwei auf die Hälften. Einen fertigen Kebab auf Teller kann man am Board gezielt dazulegen; beim Zielen aufs Board hat diese Ablage Vorrang vor den dort oder daneben liegenden Tellern. Auch frei platzierte Teller können Brot und Zutaten aufnehmen. Zutatenwahl, Reihenfolge und Rezept pro Teller.
- [x] Die Hand kippt die Soßenflasche übers geöffnete Brot und zieht Streifen. Beim Einwickeln schieben beide Hände das bedruckte Papier unter den Döner und schlagen die Seiten nacheinander ein. Die fertige Verpackung behält ihre ursprüngliche Form. Der Teller bleibt erhalten.
- [x] Wasserstrahl mit Partikeln und kontinuierlichem Fließsound; Hahn-Dreh-Sound beim Ein- und Ausschalten. Rechts saubere Teller, links dreckige Teller. Mit gehaltenem Schmutzteller E/LMB am Becken: feste Kameraposition, automatischer viersekündiger Ablauf (Abspülen, Seife, Bürste, Klarspülen, Abtrocknen), zusammenhängende Arme, Dreck-Fade und Partikel. Automatische Spülphasen schalten Wasser und Hahn-Sound passend; Bewegung bricht den Vorgang ab und der Teller bleibt dreckig.
- [x] Zwei Innenmülltonnen mit je acht sichtbaren Füllschichten. Volle Tonne per E/LMB leeren. Den Müllsack per Interaktion oder aufgeladenem Wurf auf den grünen Hofcontainer entsorgen. Treffer öffnen den Deckel und entfernen den Sack, Fehlschüsse bleiben liegen. Entsorgung in Innenmülltonnen oder Hofcontainer erzeugt eine kurze Partikelwolke. Beim Entsorgen von Fleisch bleibt der Spatel in der Hand, ein entsorgter Döner auf Teller hinterlässt einen dreckigen Teller.

- [x] Einkauf und Lieferlogistik: Warenkorb bis vierzehn Pakete (zwei oben auf der ersten Lage), Lieferung per Warteschlange nach Freigabe der Hofzufahrt (Türstellung und Blickrichtung sind beliebig), mit Doppelhupe und begehbarer LKW-Rampe parallel zur hinteren Mauer. E/LMB nimmt Pakete, legt sie ab oder räumt passende Vorratsstationen ein. Rechtsklick öffnet/schließt abgelegte Kisten, E/LMB entnimmt aus offenen Kisten einzelne Einheiten. Restmengen bleiben im Paket. Alle Kartons und Möbelpakete tragen ein kleines inhaltsbezogenes Deckel-Icon, das bei Wiederbefüllung wechselt. Leere Kartons bleiben unbeschriftet erhalten, sind nach der ersten Starterbestellung auch während des Tutorials für $1.00 einzeln bestellbar und können entsorgt oder durch E/LMB an einem Rohgemüsefach mit dessen tatsächlichem Inhalt (maximal sechs Stück) befüllt werden. Die Kartonbeschriftung und die sichtbaren Stücke folgen dem Inhalt. Rohgemüsefächer zeigen den passenden Gemüse-Icon-Aufkleber, solange sie befüllt sind. Das hintere Holzregal hat vier gezielt auswählbare Paketplätze pro Ebene; eingelagerte Kartons drehen sich zum Spieler. Der Lagerkühlschrank hat ausgerichtete Paketplätze; zwei Haken rechts vom Regal für Ersatzspieße.

- [x] Möbelkäufe werden beim PC-Besuch gesammelt und gemeinsam in einem Lieferwagen abgesetzt. Sechs große Kartons stehen überlappungsfrei in zwei Spalten und drei Reihen. Weitere Möbelbestellungen können bei freiem Platz im bereits geparkten LKW ergänzt werden. Bei ausstehender Lieferung zeigt das HUD nötige Schritte an.
- [x] Kebab OS öffnet den Einkauf bereits für die Möbelaufgabe. Nach dem Aufbau sind dort die Startervorräte bestellbar. Bestätigte Warenbestellungen werden einzeln gespeichert und der Reihe nach ausgeliefert. Der nächste LKW startet nach der Freigabe der Hofzufahrt, sobald der vorherige auf der Spur am Laden zurückfährt.
- [x] Berührung eines an- oder abfahrenden LKW löst einen Aufprallsound und eine kurze Schwarzblende aus. Der Spieler wacht mit Blinzeln im Laden auf und steht wieder auf.
- [x] U blendet im Entwickler-Build auch die Grilltimer und den Countdown-Ring über Kunden aus. Die Timer laufen dabei weiter.

## Inventar & Kontrolle

- [x] Die freie Kamera hat eigene Blickwinkel. Der Skin bleibt beim Filmen mit Kopf und ursprünglicher Blickrichtung stehen. O bringt den Spieler wieder in die vorherige Ich-Perspektive.

- [x] Nur im Entwickler-Build schaltet O im Spiel die freie Aufnahmekamera um. WASD bewegt sie horizontal mit 6 m/s, Leertaste und Shift vertikal mit 3 m/s. Die Kamera durchquert Geometrie ohne Schritte. I schaltet den anfangs sichtbaren Skin um. Erneutes O oder Pause beendet den Flug. U schaltet die Einblendungen unabhängig davon um.

- [x] Automatische Touch-Steuerung für Smartphone und Tablet in Hoch-/Querformat. Analogstick, gleichzeitige Wischkamera, Interaktion/Alternativaktion, Sprung, aufladbarer Wurf, Sprinten, Ducken, Emotes, Hotbar und Pause. PC-Touch-Navigation. Tablet-Tastatur zusätzlich für WASD, Pfeil-Kamera, E/R/Q/F, 1–3 und Modifikatortasten; Touch bleibt parallel aktiv. Mobile Renderbreite maximal 960 Pixel. Englisch/Deutsch per Settings, Sprache bleibt lokal gespeichert; Texte, Tutorial, Schilder, PC und Bestelltafel werden übersetzt.

- [x] Minimalistische weiße Pixel-Icons mittig (Greifen, Ablegen, Interagieren); keine Hover-Texte mit Tastenbelegung.
- [x] Kleiner Itemname über dem aktiven Hotbar-Feld. Unter dem Fadenkreuz stehen Name und gegebenenfalls Restmenge des Ziels. Flaschen zeigen Portionen, Wandtanks Ladungen. Beide Anzeigen folgen der gewählten Sprache.

- [x] Escape aus dem PC öffnet das Spielmenü nicht mit: Der gesamte Tastendruck samt Wiederholungen gehört dem PC, und die Maus wird erst nach Loslassen wieder gebunden. Ein neuer Escape-Druck außerhalb des PCs öffnet wie gewohnt das Pausemenü.

- [x] Drei Hotbar-Slots, PNG-Vorschauen aus den tatsächlichen 3D-Modellen, Zahlen/Mausrad, ein weiteres Drücken der aktiven Nummer leert die Hand. Volles Inventar darf keine vierten Slots oder Itemverlust erzeugen.
- [x] Freies Ablegen, Aufheben, Schwerkraft und Kanten. Formabhängige, mit dem Modell rotierende Kollisionsboxen, Abprallen und Reibung; feste und bewegliche Weltgeometrie (inkl. Zaun, LKW, Türen und Mülleimerrand) sowie lose Items tragen und blockieren Gegenstände. Bei Überhang kippen Items zur freien Seite und fallen herunter. Q kurz lässt Gegenstand fallen. Q oder Linksklick ab ca. 160 ms lädt eine mittige Leiste in Grün bis Rot, pro Richtung ca. 720 ms, pendelt fortlaufend. Loslassen wirft in Blickrichtung (ca. 1,45–9,5 m/s, Warenkartons bis 14 m/s, Möbelkartons bis 12 m/s, Dönerspieße bis 11 m/s). Bei kurzem Linksklick bleibt die normale Interaktion erhalten. Geworfene große Möbelkartons bauen sich bei Landung nahe dem vorgesehenen Platz automatisch auf, sofern der Spieler Platz lässt. Fehlwürfe bleiben aufhebbar.
- [x] Pointer-Lock-Menü und Escape/Fokuswechsel, Maussteuerung, Springen, Sprinten und Ducken.

## Kunden & Wirtschaft

- [x] Murat ist der Testkunde und wartet unbegrenzt. Er bestellt fest Tomate, Salat, Fleisch und Knoblauchsoße ohne Ayran. Nach dem Spülen seines Tellers erscheint „Die Schicht beginnt“. Bei geöffnetem Laden folgen bis 20:00 Gäste mit zufälligen Ankunftsabständen und Rezepten. Neue Spiele erzeugen auch Name und Kurierstatus aus dem Bestellindex und dem Spielstand-Seed. Alte Spielstände spielen ihre vorhandenen Rezepte weiter und erzeugen danach weitere.
- [x] Die Kasse hat ein abgerundetes, texturiertes Gehäuse, beschriftete Tasten und einen gewölbten Bon. Auf dem Bildschirm stehen Gastname, getrennte Spalten für Zutaten, Soßen und Extras/Beilagen, Produktbilder und Preis. Grundzutaten und Extramengen werden einzeln abgehakt. Über dem Kopf steht nur der Countdown. Das Tages-HUD zeigt die Uhr oben rechts, Geld unten rechts und den Öffnungsstatus unten links.
- [x] Tag 1 beginnt um 07:00. Eine Sekunde entspricht einer Minute im Spiel. Die Morgen-Checkliste prüft den Hauptschalter und das Ladenschild. Sobald beide Punkte erfüllt sind, vergehen mindestens zehn Sekunden bis zum ersten Gast. Ab 20:00 bleiben reguläre neue Gäste aus; der erste Tutorialgast darf auch danach noch kommen, damit das Tutorial abschließbar bleibt. Sobald der letzte Gast draußen ist, zeigt die Feierabend-Checkliste Ladenschild, Lichtkreise und optionales Auffüllen. Am Schlafsack rechts vom Container beginnt der Rückblick, sobald der Laden geschlossen ist und kein Lichtkreis Strom hat. Tageszahl und Statistik blenden sich nacheinander ein. „Nächsten Tag starten“ führt über Schwarz zu 07:00 mit geschlossenem Laden und ausgeschaltetem Hauptschalter. Ohne Schlafen läuft die Uhr bis Mitternacht. Tag, Uhr, Ladenschild, Wartezeit zum Schichtbeginn und Tageswerte werden mitgespeichert.
- [x] Zwischen regulären Gästen liegt eine zufällige Pause von 10 bis 60 Sekunden. Sitzende Gäste können dabei weiter essen. Türanimation und Eintrittsgong zeigen den Einlass an.
- [x] Sobald ein regulärer Gast am Tresen steht, zählt die Wartezeit von vier Minuten herunter. Kasse und Countdown über dem Kopf zeigen Restzeit und einen farbigen Ring. Abgelaufene Bestellungen bringen kein Geld. Der Gast verlässt den Laden, bereitgestelltes Essen kann zurückgenommen werden.
- [x] Preise $7.50 für Döner und $2.00 für Ayran. Extras beziehen sich auf Zutaten des Grundrezepts und benötigen zusätzliche Portionen. Ausgaberinge markieren Döner und ggf. Ayran neben der Kasse. Gäste und LieferAli nehmen nur in Papier eingewickelte Döner an. Erst bei Abholung gibt es Geld. Ein falsches Rezept bringt keinen Umsatz. Das HUD zeigt das Guthaben.
- [x] Korrekt bediente Gäste bringen 30 XP plus 5 XP je bestellter Portion Zutat, Soße, Extra oder Ayran. Der blaue Ring beim Guthaben zeigt Level und Fortschritt. Der Stufenaufwand steigt von 50 über 80 und 130 XP weiter an. XP werden im Spielstand gespeichert und von der API aus den bestätigten Bestellungen berechnet. Ältere Spielstände beginnen bei Level 1.
- [x] Die zentrierte Auszahlung zeigt Geld grün und XP blau. Pixelscheine und XP-Orbs fliegen zum jeweiligen HUD unten rechts und lösen bei der Ankunft einzelne Pings aus. Der Ring füllt bei einem Aufstieg zuerst die alte Stufe. Die neue Levelzahl erscheint mit einem kurzen Puls. Rest-XP und weitere Gutschriften laufen anschließend in die nächste Stufe.
- [x] Für korrekte Bestellungen innerhalb der ersten zwei Minuten bzw. innerhalb einer Minute bei LieferAli gibt es 10 % Trinkgeld auf den Gesamtpreis. Die Klingel stoppt die Zeit für die Abgabe. Die Auszahlung zeigt das Trinkgeld getrennt und schickt ein bis zwei goldene Scheine zum Geldzähler.
- [x] LieferAli hat bei neu erzeugten Bestellungen eine Chance von 1 zu 10, zwei Minuten Wartezeit und bezahlt für die korrekte Abholung das Doppelte. Er nimmt Döner und gegebenenfalls Ayran mit. Alle Gastmeldungen erscheinen oben links. LieferAlis Abholmeldung ist orange.
- [x] Gäste, die im Laden essen, reservieren einen eigenen Stuhl, bevorzugt an einem weniger belegten Tisch, essen 10–30 Sekunden und gehen zur Vordertür. Dreckige Teller blockieren den Platz bis zum Abräumen. Das Tutorial endet nach dem Spülen. Beim Laden sitzen bereits bediente Gäste mit verbleibender Essenszeit am Tisch.
- [x] Arcade-Transformation auch durch einen geladenen Messerwurf mit Treffer; Messer bleibt aufhebbar. Mit gehaltenem Messer und E/LMB am erreichbaren Kunden. Dieser verschwindet, ein aufhebbarer Dönerspieß erscheint, Bestellung fällt aus. Neuer Spieß kann nur eingesetzt werden, wenn der alte vollständig verbraucht wurde.

## Charakter & Animationen

- [x] Retro-Avatar mit getrennten Körpergelenken, editierbaren Outfits, Haut, Haar, Bart und Brille. Avatar-Auswahl im lokalen Browser gespeichert (`kebap.look.1`). Schürze mit Kebap-Shift-Logo.
- [x] F-Emote-Rad mit Winken, Handshake, Breakdance, Armwelle, Backflip, Rauchen, Hand am Mund, Twerk. Third-Person-Kamera bei Emotes 3–8, Ablauf und Cooldown schützen vor Spam.
- [x] Kein roter T-Shirt-Sonderskin mehr. Keine generelle Rechtsklick-Geste. Rechtsklick am Becken kann ebenfalls die automatische Tellerwäsche starten.

## Entwicklungsstand

Die aktuell gestartete Spielen.html wird durch den Build erzeugt. Die zuletzt vorgenommenen funktionalen Änderungen wurden vor dem Speichern im Browser getestet. Umfang und Grenzen sind in TODO.md festgehalten.

- [x] Küchenmesser liegt fest rechts neben dem Schneidebrett. E/LMB startet die Schneideanimation bei rohem Gemüse. Kamera fährt zur Arbeitsfläche; Laufen, Springen, Blickbewegung und weitere Interaktionen sind bis zum Ende gesperrt. Die Hand greift den Messergriff, Klinge zeigt zum Gemüse. Alte gespeicherte tragbare Messer werden auf das feste Küchenmesser migriert.


Mobile: zwei Sticks, Tippen zum Interagieren, Halten ab 300 ms zum Werfen. PC per Wischgeste bedienen. Start am Schlafsack.

Mobile: Hotbar am unteren Rand relativ zum Fadenkreuz, PC-Navigation in Monitorfarben. Intro-Weg im Hof.

Intro: Kamera am Kopfkissen, Investor von links, Abgang durchs Westtor bei z=13.

Schrittgeraeusche: halbierte Frequenz und halber Gain.

Tutorial nutzt Modellpositionen fuer Koffer und Schluessel.

Leere Kartons direkt oder per Wurf im Container und in kleinen Eimern entsorgen.

Mobile: links laufen, auf der Spielflaeche wischen zum Umsehen. Rechter Stick entfernt.

Container: Deckel per Flugbahnprognose, Einwurf von oben.

Container manuell umschalten. Inhalt erst bei geschlossenem Deckel entfernen.

Alle Wurfobjekte kippen an Kanten. Teller und Brot als Scheiben, Ayran und Ersatzspiess als Zylinder.

Leere Lieferkartons ohne Etikett mit zwei flach aufklappenden Deckelhaelften an den langen Seiten.

Container: UTF-8 fuer die deutschen und englischen Interaktionshinweise korrigiert.

Container bringt Teller, Fleischspatel und Sossen zurueck und meldet die Anzahl oben links.

Falsche Bestellung bleibt am Tresen, Gast schuettelt den Kopf, Zeit laeuft weiter.

Doppelgrill: getrennte Stufen 1 bis 10, 60 bis 10 Sekunden. Zeit intern auf 15 normiert.

Grill: Rot links, Blau rechts, inaktive Balken grau. Trockenlager mit zwei Zielbereichen pro Ebene.

Lieferkartons: Produkticon auf Deckel und Front, leere Kartons ohne Etikett.

Grillbedienung: separate Regler-Hinweise. Pause friert Hof und Intro ein. Doppelhupe bei Ankunft und Abfahrt.

Multiplayer pausiert ueber src/feature-flags.ts, Kebab OS zeigt Coming Soon.

Hauptsicherung schaltet PC-Monitor, Anzeigen und Grillregler ab.

Schilder ohne Strom matt und entsaettigt. Grillhinweis lokalisiert.

Hauptschalter: Kontrollleuchte am Bezahlmonitor sowie Personal- und Blitzschild gekoppelt.

Wurfrotation getrennt von Geschwindigkeit, Kippimpuls beim ersten Kontakt, getrennte Auflagen geprueft.

OPEN/CLOSED an der Tuer folgt dem Hauptschalter.

Spielversion 0.9.9.8

Intro vom Tor, Kamera oberhalb des Kissens. Quick Assembly bei Kontakt des geworfenen Kartons mit dem Zielvolumen.

LKW: synthetische Zweiklanghupe 400/500 Hz mit Obertoenen.

Personaltuer: Spieler uebernimmt Kamerapose am Ende der Animation.

Tutorial: Hauptstrom nach Eintritt, Ladenschild nach Einraeumen. Opening Checklist entfernt.

Express-Aufbau: Ziel pro fliegendem Paket, Containerpruefung auf Abfall beschraenkt.

Nachfuellen: Kartons behalten Restmengen, Zielfach vor Regal.

Regal- und Brotziele vor der Kartoninteraktion nach Raum filtern.

Kuehlschranktueren 13 mm nach innen versetzt.

Volle Kartons geschlossen, E/LMB aufheben, RMB einzeln entnehmen.

Spiesstextur und LKW-Fahrphasen mit Verkehr, Luftbremse und Rueckfahrwarner.

Grill: nach Fertig 20 bis 5 Sekunden bis zum Verbrennen je nach Hitze.

Version 1.0.1

LKW: hohe Heckklappe, 90-Grad-Bogen nach dem Tor, Warnsignal im Sekundentakt.

LKW: aufsteigender Auspuffrauch und vier Lichtvolumen.

Spiess: zusammenhaengendes Lathe-Modell mit 58 Portionen und abnehmendem Radius.

Kleine Eimer 32 Einheiten, Karton 5, Brot 4, Gemuese und Fleisch 1.

Sackentnahme bei Teilfuellung mit leerer Hand oder fehlendem Restplatz.

Dieselklang und mitdrehende LKW-Kollision mit Bremsweg.

Lieferung darf nach Freigabe auch im Hof starten, Abstand beim Wiederanfahren korrigiert.

Diesel: Fehlstart beim Hochklappen, Drehzahlwechsel in vier Gaengen.

KebabOS: Bestand aus dem Hauptmenue entfernt.

Strassenverkehr: Raeumliches Vorbeirauschen mit Doppler und Innenraumfilter.

Pause: Weltzeit stoppt auch fuer Radio und Grilldampf. Figuren mit Gelenk-Hitboxen fuer Wurfobjekte.

- Gegenueber dem Laden reichen Gruenflaeche und gestaffelte Baumreihen weiter in den Nebel. Nebelbeginn unveraendert, Uebergang tiefenabhaengig.
Neues Spiel mit Schwarz- und Tonblende. Investor laeuft ueber Zufahrt und Gehweg ab. Aussenlampen folgen der Tageszeit unabhaengig vom Hauptschalter.


## Kundenankunft

- Passanten und eintretende Kunden nutzen dieselben Spawnpunkte am Gehweg. Kunden laufen zum Laden, oeffnen die Vordertuer und gehen hinein.
- Der Streamer-Modus ist eine Website-Einstellung. Bei englischer Sprache erscheint Ali als erster Kunde an Tag 2, mit VIP-Kennzeichnung, drei Minuten Wartezeit, fuenffachem Bestellpreis, garantiertem Trinkgeld von 50 Prozent des Originalpreises und einem zusaetzlichen Tempo-Bonus. Ali ist eine eigene Figur und unabhaengig von LieferAli. Beim Annehmen des Essens bedankt er sich per Sprechblase.

- [x] Ab Level 10 wird Ali als naechster neu eintreffender Gast eingeplant; bereits zugewiesene Gaeste bleiben unveraendert. Bestellmonitor-Zutaten stehen nur als Text/Abhakstatus; PNGs zeigen Gericht und Getraenk.
- Das Rezeptbuch unter den Saucen ist ein 3D-Modell mit bedruckten Seiten und animiertem Umblättern per A/D, Pfeilen oder seitlichen Karteireitern. Mobiles X schließt die Ansicht. Equipment-Lieferungen laufen auch bei offenem Kebab OS an.
- Rezeptbuch: mittiges Pommes-Pixelbild, seitliche Pixel-Karteireiter und Blattbewegung mit gebogener Geometrie und voreilender Ecke. Der Buchzoom nutzt auf schmalen Displays einen weiteren Bildwinkel.
- Das Rezeptbuch nutzt die transparente Originaldatei des KS-Logos. Beim Druck auf die Buchseite werden nur die transparenten Aussenraender ausgeblendet.
- Getraenkekuehlschrank: Die drei oberen Ebenen sind einzeln benutzbare Ayran-Faecher mit je acht Plaetzen. Neue Ayran-Kartons liefern acht Becher. Alte Kartons mit bis zu zwoelf behalten beim Einraeumen ihren Rest.
- Neue Tutorials bestellen und platzieren neben der Kueche zwei Tische, acht Stuehle, zwei Pflanzkuebel und sechs Wandposter. Der Reiter Gastraum bestellt je Kategorie, der LKW liefert Einzelpakete mit Drei-Slot-Hotbar. Startguthaben: $1.800. Alte Saves behalten den bereits eingerichteten Gastraum.
- Das Rezeptbuch sortiert Inhaltsverzeichnis und Produktseiten nach Freischaltlevel. Die erste LKW-Ladung erscheint eine Sekunde vor Beginn der Rampenbewegung im geschlossenen Laderaum und wird nach dem Absenken interaktiv.
- Duereum wird mit Papier zuerst von Hand an den Enden eingeschlagen und gerollt. Danach wird der Papierbogen um die Rolle gelegt und gefaltet. Am offenen Ende sieht man die tatsaechlich hinzugefuegten Zutaten und Extras.
- Auf dem Belegbrett zeigen beide Doenerplaetze mit der offenen Brotseite gerade zur Vorderkante. Die Blickrichtung beim Ablegen bestimmt die Ausrichtung dort nicht mehr.
- Das Duereum-Papier wird unter die Rolle geschoben, rundum geschlossen und am hinteren Ende eingefaltet. Der KEBAP SHIFT-Aufdruck folgt der Rollenlaenge; die Zutaten bleiben vorne sichtbar.
- Tutorial-Ausstattung wird in zwei separaten Bestellungen geliefert. Der erste LKW bringt die Kueche, der andere den Gastraum und die Deko. Gastraumkartons liegen flach mit Abstand auf der Ladeflaeche. Einen geoeffneten Sicherungskasten kann man auch nach dem Stromschritt schliessen.
- Tutorial-Lieferungen haben beim wartenden Entladen keine Hup-Warnsignale.
- Gastraumkartons der zweiten Einrichtungslieferung werden seitlich bis zur sicheren Hoehe unter dem LKW-Dach gestapelt. Nach Entnahme eines unteren Pakets sinken die darueberliegenden auf die naechste Auflage.
- Mehrteilige Moebel verwenden die gemeinsame Aufbauzone aller Bauteile. Bei der Gemuese-Station umfasst sie Arbeitsplatte, Unterschrank, Sossenstation und Werkzeughalter.
- Gehaltene Items werden mit der rechten Avatarhand verbunden. Kisten, flache Teller und Werkzeuge greifen an unterschiedlichen Kontaktpunkten. Beim Drehen folgt das Handgelenk dem Item.
- Im Tutorial bleibt der Bestellmonitor waehrend der Vorbereitung und bis zur Ankunft des ersten Kunden am Tresen leer.

- Ab Level 25 koennen Laufkundschaft und Lieferkunden Pommes als Beilage oder allein bestellen. Die dritte gruene Servierplattform liegt links von der Belegstation; alle drei Plattformmittelpunkte haben gleichen Abstand.
- Gäste mit Pommes-Beilage lösen beim Essen abwechselnd eine Hand vom Döner, greifen ein sichtbares Bündel aus drei Pommes und führen es mit angewinkeltem Arm unterhalb des Mundes zu den Lippen; die drei sichtbaren Stücke verschwinden dabei vom Teller. Ayran, Cola und Wasser werden beim Trinken leicht zum Mund gekippt.
- Gäste-Nachschub skaliert mit dem Shop-Level: Level 1 wartet durchschnittlich 30 Sekunden, Level 25 durchschnittlich 3 Sekunden. Das gleichzeitige Gästelimit liegt auf Level 1 bis 5 bei zwei und steigt danach bis auf acht auf Level 25.
- Vor dem Einlegen läuft der Spieler mittig vor die Fritteuse; vor dem Herausnehmen stellt er sich in die Lücke zwischen Fritteuse und Prep-Board. Die Aktion startet nach dem Ausrichten, die Position bleibt während der Animation erhalten.
- Döner- und Dürümzutaten bleiben in der aufgelegten Reihenfolge. Jede neue offene Schicht sitzt mit leichter Überlappung oberhalb der tatsächlichen Bounding-Box der vorherigen; der Dürümanschnitt bewahrt die Rezeptreihenfolge.

- Doppelfritteuse ab Level 25 als M?belpaket mit drei Slots und fester Kollision.

- Ab Level 25 sechs Einzelportionen Fertig-Pommes pro Karton. Im hinteren Lagerk?hlschrank abstellen, per Rechtsklick entnehmen und mit E im gew?hlten Korb frittieren. Zum Anrichten sauberen Teller halten.

- Frozen Fries mit roter Packung und Schneeflocke im Einkauf. Der Folge-LKW wartet auf der Strasse vor der Einfahrt.

- Pommes im hinteren Kuehlschrank mit normaler Interaktion einraeumen und einzeln nehmen. Der leere Karton bleibt in der Hand.

- Pommes abtropfen, Korb schuetteln, seitlich auf den Teller kippen. Oel mit unregelmaessigen Zisch- und Knackgeraeuschen.

- Pommes-Teller mit eigenem Serviermodell und kompletter Portion im Hotbar-Bild. Im K?hlfach hebt sich das Ziel und wird einzeln entnommen.
- Im lokalen Entwickler-Build öffnet K einen Order-Editor. Er zeigt Döner, Dürüm, Beilagen-Pommes, Pommes allein, verfügbare Saucen und Getränke anhand des aktuellen Bestands. Anwenden ersetzt das Rezept am aktuellen Bestellindex; der Gast bleibt derselbe. Die erzwungene Order gilt nur bis zur nächsten Bestellung und wird nicht gespeichert.
- [x] Spüle mit Brause, Seifenspender, Schwamm und Tuch. Oben links im roten Gestell zehn schmutzige Teller, rechts im grünen zehn saubere. Zwei Klapptüren darunter mit je zehn sauberen Reserveplätzen. Ältere Spielstände verteilen saubere Restbestände auf die Fächer und schmutzigen Überhang ins Trockenlager.
- Spüle auf Stahlgestell mit offener Gitterablage für zwei Reservestapel à zehn Teller, Siphon und gelegentlichen Tropfen mit kurz sichtbarer Pfütze. Die Reserveteller liegen mittig und flach. serviceFrame übergibt die Zeitdifferenz an sinkDrip. Der Browser-Test prüft Wachstum, Fall, Spritzer, Schrumpfen und Ausblenden. Wandbesteck und Türen entfernt.
- 1.0.3 „Vom Lieferhof bis zur Spüle“ mit deutschen und englischen Patch Notes in src/release-notes.ts. Die linke Querstrebe unter dem Becken verbindet Vorder- und Hinterbein auf Höhe der Gitterablage.
- Einstellungen in Haupt- und Pausenmenü blenden die Menüaktionen und Fußlinks aus. Versionsnummer bleibt sichtbar. Build, legal-test.mjs und seo-test.mjs bestanden.
- Sechs Gemüsearten mit eigenen ganzen und geschnittenen Modellen, sortenspezifischen Schneidesequenzen und passenden Thekenfächern. Laden-PC mit flachem Monitor, Rechnergehäuse, Tastatur und Kabelmaus. Kebab OS liegt weiter auf der Bildschirmfläche.
- Die Thekenfächer bilden den Portionsbestand mit flächig verteilten Gemüseschichten ab. Entnahme blendet die oberste Lage aus. Die Zangen folgen dem Füllstand. Edge-Ansichten bei sechs, drei und einer Portion geprüft.
- Döner und Dürüm verteilen Zutaten als flache, deutlich überlappende Portionen. Belegeanimationen landen an den tatsächlichen Stückpositionen. Build und durum-wrap-test.mjs bestanden, inklusive kompakter Füllung mit zwölf Einträgen und Wickeln.
- Tastaturmodell mit deutschem ISO-QWERTZ-Layout, separatem Pfeil- und Ziffernblock. Aus Spielersicht geprüft. Build und vegetable-desk-test.mjs bestanden.
- Einzelne Gemüsestücke variieren in Position, Drehung, Neigung und Größe. Thekenfächer bauen von unten nach oben auf. Auf Döner und Dürüm unterscheiden sich auch doppelte Portionen optisch. Build, vegetable-desk-test.mjs und durum-wrap-test.mjs bestanden. Füllungen in Edge visuell geprüft.
- Unter 1.0.3 „Frischer Schnitt und neue Ausstattung“ stehen die Änderungen an Gemüse, Füllung, Laden-PC und Einstellungen in DE/EN. Rotkohl und Paprika haben geschlossene Einzelstücke. dish-filling.ts setzt Zutaten auf das Brot oder darunterliegende Stücke und begrenzt sie auf die Brottasche.
- Kebab OS im grünen Pixelstil neu angeordnet. Food Supplies zeigt sieben Positionen mit kompakten Registerkarten, separaten Preis- und Mengenspalten sowie zentriertem Bestellbutton. Vier Einstellungsregler mit Pixel-Icons. Canvas-Ansicht und Eingabeflächen teilen ihre Layoutkoordinaten. Build, vegetable-desk-test.mjs und mobile-test.mjs bestanden. Live-Mehrspieler nicht geprüft.
- Kebab OS bestätigt erfolgreiche Waren- und Ausstattungsbestellungen für 3,2 Sekunden mit Pixel-Icon. Ist bereits eine Lieferung aktiv, bestätigt die Meldung den Warteschlangenplatz. Build und Edge-Tests vegetable-desk-test.mjs und mobile-test.mjs bestanden, inklusive zweiter Bestellung und Ablauf der Einblendung.
- Laden-Upgrades in Kebab OS wird mit Level 15 per Schlossanimation freigeschaltet. Das gespeicherte Level ist die dauerhafte Freigabe. Die Seite zeigt „Demnächst“. Döner mit breiterem Füllprofil und gebräunten Fleischstreifen. Die offiziellen Notizen zu 1.0.3 ergänzen Kebab OS, Bestellbestätigung, Upgrades und Füllung. Build sowie vegetable-desk-test, durum-wrap-test und legal-test in Edge bestanden.
- Ladenstatus oben rechts an der Uhr als roter oder grüner Punkt mit kurzem Puls bei Zustandswechsel. Build und gezielter Edge-Check für Desktop sowie Touch im Hoch- und Querformat bestanden. day-cycle-test.mjs erreicht die neue HUD-Prüfung, wartet später auf das veraltete Element #powerOnTask.
- Geldbetrag unten rechts auf eigener Unterlage mit geneigtem, leicht wippendem Geldschein. Geld- und Trinkgeldpartikel treffen den Schein, XP-Orbs separat den Ring. Jeder Treffer animiert nur sein Ziel. Build und experience-test.mjs bestanden, inklusive sechs einzelner XP-Impulse, goldenen Scheinen, gespeicherten Levels und reduzierter Bewegung.
- Patch Notes 1.0.3 in Deutsch und Englisch um die öffentlichen Änderungen seit 1.0.2 ergänzt. Build und Browsertest für die Patch-Historie im Haupt- und Pausenmenü bestanden.
- Der Menübutton für die Patch-Historie heißt auf Deutsch Versionshinweise. Die Historie fasst 1.0.3 in acht Einträgen zusammen und führt den Spectator Mode unter 1.0.2 in keiner Sprache mehr auf.
- Die Aufnahmeansicht blendet beim Pausieren das Menü sofort ein. Beim Fortsetzen bleiben Position und Blickrichtung der freien Kamera sowie die HUD-Einstellung erhalten. Der Desktop-Browsertest prüft Escape, simulierten Fokusverlust und das Lösen der Mausbindung.

- Pommes haben ein gewölbtes KS-Paket und einen geschichteten Teller aus 32 einzelnen Stücken. Buch und Bestellung teilen sich das Tellerbild. Kühlware, oberste Brote und einzelne Korbinhalte schweben beim Anvisieren weich auf und ab.

- Die KS-Friestüte nutzt zwei unabhängige Verformungen für Öffnung und Entleerung. Beide Körbe in check-preview und Vorrat in fries-stock in Edge geprüft. Druck von vorn und hinten sowie Griff, Öffnung und Ausschütten gerendert und gesichtet.
- Pommes-Karton nutzt den gemeinsamen Tütendruck auf beiden Etiketten. Nahansicht der Kiste in Edge geprüft, Build und fries-stock bestanden.
- Fritteuse: 8 s vollständig im heißen Öl bis goldgelb, nach weiteren 6 s verbrannt. Angehoben mit sauberem Teller abholen oder verbrannte Portion per Klick entsorgen. Build, check-preview, fries-orders und test:saves bestanden. Beide Körbe in Edge gesichtet. Mehrspieler nicht mit zwei Clients geprüft.
- Verbrannte Pommes belegen einen Inventarplatz ohne Teller. check-preview prüft Entnahme, Wiederherstellung, gesperrte Ausgabe und Entsorgung. Buchtext DE/EN in Edge gesichtet, Vollbuild und test:saves bestanden.
- Pommes-Tüten einzeln zurücklegen: Vollbuild und fries-stock in Edge bestanden, inklusive teilweise gefülltem und leerem Fach sowie erneuter Entnahme.
- Pommesfarbe bei 8 s, 13,99 s und beim Wechsel zu verbrannt in check-preview geprüft. Vollbuild bestanden.
- Hofzaun: Texturmaßstab aller vier Felder vereinheitlicht, in Edge gemessen und an der Einfahrt gesichtet. Vollbuild bestanden.
- Soßenmodelle in sauce-models.ts. Vollbuild und sauce-models-test in Edge bestanden, Tank, Flaschen, Nachfüllen und Lieferkarton visuell geprüft.

- Einheitliche Soßenfarben ohne aufgedruckte Reflexstreifen. Milchige Dosierflaschen mit weißem Riffeldeckel, konischer Spitze und angebundenem Stopfen. Nahansicht in Edge, sauce-models-test und Vollbuild bestanden.
- Soßenanimationen folgen sauceOutlet am Tank und an der Flaschenspitze. Build und sauce-models-test in Edge bestanden, Nachfüllen und Belegen in Nahaufnahme geprüft.
- Fritteusenmodell in fryer-model.ts, Öl und Effekte in fryer-oil.ts. Edge-Nahansicht, check-preview, fryer-auto-position, fries-orders und Vollbuild bestanden. Effekt-Synchronisierung nicht in einer Live-Mehrspielerrunde geprüft.
- Mitarbeitertür in staff-door.ts. Schild DE/EN, Türbewegung von beiden Seiten, Griff und Schließen in Edge geprüft. Vollbuild bestanden.
- Das Kebab-OS-Setup steht auf einem offenen schwarzen Schreibtisch mit T-Füßen. Aufbau in Edge visuell geprüft. PC-Interaktion und Kebab OS mit vegetable-desk-test geprüft.
- Kassenbon mit separater Produktvorschau rechts. Zutaten, Soßen und Extras stehen links. Pommes und Getränke zeigen ihren Haken direkt unter dem Bild.
- Kompakte Kasse mit zwei geneigten Displays auf Holzseiten. Das separate KS-Kartenterminal zeigt beim Abgeben der Bestellung kurz einen grünen Haken oder ein rotes X mit Puls und Partikeln.
- Auf dem Kassenbon für einen normalen Döner steht oben nur der Gastname. Dürüm und reine Pommes-Bestellungen behalten ihre Kennzeichnung.
- Das Kartenterminal gibt bei einer angenommenen Bestellung einen KS-Bon aus dem oberen Schlitz aus und blendet ihn danach aus. Die Gemüseschalen sind leicht in die Theke eingelassen. Beim Entnehmen sinkt der Füllstand schichtweise und legt die Ränder frei.
- Spatel, Ablegeanimation, Döner und Dürüm verwenden dasselbe Fleischmodell mit derselben Textur. Dosier- und Nachfüllflaschen tragen helle Papieretiketten mit großem Sortennamen.
- Soßencontainer zeigen den großen Sortennamen direkt auf der durchsichtigen Wand. Flaschen tragen helle Papieretiketten.
- Bei einer abgelehnten Bestellung zeigt die Kasse die Gründe für einige Sekunden auf dem Bon. Gelb-orange Zutatenpfeile über Gemüsefächern, Soßenflaschen und Fleisch zeigen fehlende Portionen. Hintere Vorratskisten werden dafür nicht markiert.
- Der Fleischpfeil ist über der Vorderkante des tatsächlichen Spießmodells positioniert und folgt dessen gedrehter Station.
- Zutatenpfeile sind standardmäßig aus. Aktivierte Pfeile haben 50 Prozent der ursprünglichen Größe und 20 Prozent Deckkraft. Die Spiel-Einstellungen verwenden An/Aus-Schaltflächen und einen gemeinsamen Button, der die aktuellen Einstellungen 30 Tage lokal speichert.
- Version 1.0.4 „Heißes Öl und frische Bons“ mit fünf öffentlichen Einträgen in Deutsch und Englisch. Aktivierte Zutatenmarkierungen wechseln nach der letzten benötigten Portion zu einem grünen Haken, der kurz pulsiert und bei gleichbleibender Deckkraft schrumpft. Der Fleischpfeil ist am festen Grillrahmen verankert.
