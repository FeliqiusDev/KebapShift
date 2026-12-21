# Architektur und Einstiegspunkte

Die TypeScript-Module liegen in src/, Tests in tests/, standalone.mjs in scripts/. Cloudflare Pages veröffentlicht nur dist/ aus npm run build:pages. Die Geometrie und Texturen werden überwiegend prozedural erzeugt, es gibt keine externe Modellbibliothek.

| Datei | Aufgabe und wichtige Symbole |
|---|---|
| index.html | Layout, CSS, HUD, Hotbar, Kasse, Emote-Rad, Wasch- und Wurfbalken, Hauptmenü. Einstieg src/main.ts. |
| main.ts | Initialisierung von build(), setup(), makeOrderImages(); Renderer, Spielschleife draw(), Einstellungen, Avatar-Editor, Pointer Lock, Eingabe-Verknüpfung. |
| input.ts | Browser-Events, gedrückte Tasten, Mausbewegung, Q/F-Release, Fokusprüfung. |
| computer.ts | Kebab-OS-Textur auf dem echten Monitor, Navigation, Klickflächen, Kameraziel und Sitzungslebenszyklus. setupComputer(), openComputer(), closeComputer(), computerCamera(), computerView(), setComputerAccess(). |
| Bestands-Schnittstelle | cooking.stockEntries(): reine StockEntry[]-Momentaufnahme; makeStockImages(renderer): einmalige PNGs über inventory.thumbnail(). main.ts übergibt stockEntries an setupComputer(). computer.ts zeichnet vier Zeilen, scrollt und prüft Änderungen alle 100 ms. |
| progression.ts | Möbelkatalog, Bestellungen getrennt von installierten Möbeln, Schlüssel/Freigaben, stationAvailable(), buyFurniture(). |
| intro.ts | Kamerasequenz, Schlafplatz, Investor, separate Koffer-/Schlüsselinteraktion und Türanimation, Intro nach Neues Spiel. |
| supply.ts | Produktkatalog mit Centpreisen, SupplyBox (Produkt, Restmenge, Deckel), orderSupplies(), deliveryTick(), setupDelivery(), resetDelivery(). LKW-Modell, Rampe, Ladung und Abholung. FurniturePackage ist ein großes Item mit bulk=true; Möbelwarteschlange liefert gemeinsam. |
| computer-access.ts | ComputerAccess/ComputerLease als Transport-Schnittstelle; LocalComputerAccess erlaubt atomar nur einen Besitzer im aktuellen Spielprozess und prüft Besitzer sowie Sitzungstoken bei Freigabe. |
| tutorial-state.ts / tutorial.ts | Persistente Einführung (Stage, einmaliger Starterkauf, eingelagerte Produkte und Röstzeit), HUD mit kurzen Aufgabentiteln und gepoolten gelben 3D-Markierungen. Abschluss erst nach vollständiger Tellerwäsche. tutorialKitchen() liefert echte Küchenzustände; Fortschritt wird aus Spielaktionen abgeleitet. |
| save.ts | Versionierte lokale JSON-Snapshots, sechsstellige Codes, gemeinsamer Restore-Ablauf. Datenquellen in progression, intro, orders, cooking, inventory, supply und service. |
| world.ts | player, walls, solid(), doors, panel(), blocked(), swing(), step(), jump(), lockHatch(). Spielerphysik und bewegliche Tür-/Schubladen-Hitboxen. |
| art.ts | scene, box(), cyl(), lump(), group(), finish(), sign(), canvas(), light(), surfaces. Prozedurale Materialien und Instancing. |
| environment.ts | build(), building(), kitchen(), island(), fridge(), pantry(), wash(), outside(), grounds(). Karte, Modelle, Hitbox-Registrierung, Stationen und Vorratsmodelle. |
| service.ts | aim(), use(), washUse(), serviceFrame(), resetKitchen(). Raycast, Interaktionsprioritäten, Licht, Uhr, Zugang zum Kunden. |
| inventory.ts | Item, give(), take(), equipped(), space(), pickup(), loose(), replaceLoose(), trace(), place(), hotkey(), updateThrow(), physics(). Drei Slots, PNGs, freie Ablage, Wurf- und Schubladenphysik. |
| cooking.ts | setup(), tick(), cook(), item(), useLoose(), buildDish(), paperWrap(), setupUtensils(), showStock(), mealFrame(), resetMeal(). Gesamter Küchenablauf, Müll, Übergabe, Spießwechsel. |
| orders.ts | ingredients, orders, currentOrder(), customerIndex(), matches(), finishOrder(), cancelOrder(), orderDisplay(), updateMoney(). Bestellungen (Murat fest, neun unterschiedliche Zufallsrezepte, im Snapshot gespeichert), Verkaufspreise in Cent, Guthaben (balance/spend), Fortschritt, Tablet. |
| customer.ts | looks, guests, resetGuest(), customer(), guestTarget(), transformGuest(). Modelle, Warteschlange, Abholung und Transformation. Modelle und orders sind indexgleich. |
| usta.ts | createUsta(look, guest, female), choices, portraitMap(). Charaktermeshes, Gesichts-Texturen, Gelenkhierarchie sowie weibliche Gäste. |
| water.ts | waterFrame(). Wasserstrahl und Partikel. |
| audio.ts | Web Audio mit Positionssound; Schritte, Türen, Klingel, Geld, falsche Bestellung, Transformation. |
| emotes.ts | emoteSlots, Rad, Auswahl und Ereignis emote-select. |
| emote-animation.ts | startEmote(), updateAnimation(), animateCharacter(), animateCamera(), cancelAnimation(), cooldown. Animationen und Third-Person-Kamera. |
| standalone.mjs | Baut aus Vite-dist die eigenständige Spielen.html. |
| *.mjs | Browser- und Entwicklungstests, siehe TODO.md. |

## Frame- und Interaktionsfluss

`index.html → src/main.ts → build() / setup() → draw()`

service.interactionIcon() bestimmt das weiße Pixel-Icon anhand der ermittelten Aktion. Die sichtbaren Hovertexte entfallen. Pro Frame: `cooking.tick(dt)` aktualisiert Zeit, Bestellungen, Vorräte und Itemphysik. `world.step()` bewegt den Spieler und Türen. `serviceFrame(cam, now)` aktualisiert Uhren, Lichtschalter, Wasser und Handmodelle. `service.aim(cam)` ermittelt den HUD-Hinweis und speichert das Ziel. `E/LMB → service.use() → cook(id, true)`, `useLoose(id, true)` oder `world.interact(id)`.

Wichtig: `cook(id)` und `useLoose(id)` ohne zweiten Parameter liefern nur einen Vorschautext. Zustandsänderungen erst mit `act=true`. Der Raycast ruft die Vorschau ständig auf. Gehaltene Items und passende Rückgabe-/Benutzungsaktionen haben Vorrang.

## Geometrie und Koordinaten

- Y ist Höhe, X/Z bilden den Grundriss. Laden grob X -4,5 bis +4,5, Z -3,5 bis +3,5.
- Spieß und Doppelgrill links (X etwa -3,8). Beleginsel in der Mitte. Gemüseschnitt und PC an Z +3. Spüle und Personaltür an Z -3,5. Ausgabe an X +4,5. Lager hinten links, Außenmüll an der Rückwand.
- `art.group(g)` hängt nachfolgende Shapes an eine Gruppe, `group(null)` beendet das. `finish()` erstellt InstancedMeshes aus gesammelten statischen Shapes. Bewegliche Teile müssen in passenden Gruppen bleiben.
- `environment.target(id, ...)` erzeugt interaktive unsichtbare Hitboxen. IDs werden in `service.ts` und `cooking.ts` ausgewertet. Das visuelle Mesh, Interaktionsziel und Kollisionsmodell müssen zusammenpassen.
- `world.solid()` registriert Hindernisse für den Spieler. `art.surfaces` und `inventory.indexSurfaces()` definieren die statischen Auflageflächen für Items. Diese Systeme sind unabhängig. Bei neuen Möbeln beide berücksichtigen. Bewegliche Schubladen verwenden `world.panel()` und `environment.panels` mit identischen Indizes wie `doors`.
- Für Änderungen an der Map außerdem Türschwenkbereiche, Wege, Fenster, Möbelabstände, überlappende Flächen und Itemphysik prüfen.

## Interaktions-IDs (Suchbegriffe)

| IDs | Funktion |
|---|---|
| back, store, hatch, drinks, cold, sink*, prep*, veg* | Türen, Kühlschränke und Schubladen |
| supplyShelf0..3, coldShelf0..3, spitRack0..1 | Ausgerichtete Paketplätze im Trockenlager/Kühlschrank, Ersatzspießhaken |
| tap, light | Automatische Tellerwäsche, Licht |
| plate, dirtyStack, paper, board | Teller, Schmutzteller, Verpackung, Belegbrett |
| bread0/1, grill0/1 | Brotausgabe/Einräumen, Grill |
| fresh0..4, chop0..2, knifeRack | Frisches Gemüse, drei einzelne Schneidbrettplätze (von links nach rechts), Messer. chop bleibt als allgemeiner Programmaufruf erhalten. |
| food0..4, food6..8, sauceRefill0..2 | Zangen und Soßen |
| tool, tool2, toolBoard, toolBoardFar, spit | Fleischspatel, zwei Plätze auf der Spatelablage, Dönerspieß |
| pass, drinkPass, bell, ayran | Ausgabeflächen, Klingel, Getränk |
| trash, trash1, outdoorTrash, outdoorTrash2 | Müllentsorgung |
| recall | Roter Rückholknopf am PC, cook('recall', true) |
| computer | Monitor/PC benutzen, openComputer() |
| loose*, guest* | Dynamische Items und Kunden |

## Zustand und Invarianten

- `Item` enthält kind, label, model (Three.Group), radius, variant und PNG-Cache. Ein Objekt gehört entweder einem Hotbar-Slot, einer Station oder der losen Welt. `give()` kann bei vollem Inventar fehlschlagen. Items erst dann aus der Quelle entfernen/verbrauchen, wenn die Übertragung zulässig ist. Beim Slotwechsel und Abbruch keinen Zustand verlieren.
- Spielstände: save.ts serialisiert nur logische Daten (keine Three.js-Meshes/PNG/Materialien). Inventory-Snapshot speichert aktive Slots, eindeutige Bulk-Items, lose Items, Positionen, Rotation, Schubladen und Geschwindigkeit. Küchen-Snapshot stellt Rezepte, Werkzeuge, Zangen, Vorratsmengen, Grills und Ausgabe wieder her; laufender Kundenabholvorgang wird beim Laden erneut angesetzt. Lokale Codes haben keine serverseitigen Zugriffsrechte. Save enthält zusätzlich tutorialSnapshot(); alte Saves ohne diesen Eintrag laden mit abgeschlossener Einführung. Spätere D1-Anbindung muss Authentifizierung, Datenvalidierung, Rate Limits und sichere Zugriffsberechtigungen übernehmen.
- Intro: collectCase() vergibt das Startgeld per Linksklick nur einmal. collectKey() vergibt ein echtes shopKey-Item bei freiem Slot; beginEntrance() erfordert dieses aktive Item, verbraucht es und startet die Animation ausschließlich über den Rechtsklickpfad in service.ts. Die Ausgabetafel nutzt bis shopReady() eine dunkle Lambert-Materialfläche; danach das Bestellmaterial.
- Ein Gericht ist ein Item mit `recipe` (base, onPlate, wrapped, contents). Ein loser Teller kann zusätzlich `rawBread` besitzen. Rezepte gehören dem jeweiligen Teller und bewegen sich mit ihm, auch außerhalb des Belegbretts. `replaceLoose()` bewahrt Position, Orientierung und ID.
- Rückholen: `inventory.recallLoose()` entnimmt ausschließlich freie Welt-Items (einschließlich fliegender Items), schützt übergebene Belegbrett-IDs, sämtliche Hotbar-Slots, Schubladen und bereits zurückgelegte Auffang-Items. `cooking.recallItems()` stellt Werkzeug-/Vorratszustände ohne Schichtreset wieder her. `Item.home` merkt den ursprünglichen Schubladenplatz und wird bei `replaceLoose()` weitergereicht; `returnToDrawer()` berücksichtigt vorhandene Stapel. Gerichte und sonstiger Überlauf bleiben als aufhebbare Original-Items auf freien Belegbrettplätzen bzw. im Trockenlager erhalten. Aufheben/erneutes Fallenlassen macht sie wieder rückholbar.
- PC: `service.use()` startet die asynchrone Belegung. Erst nach gültiger Lease öffnet sich die UI. `main.ts` gibt Pointer Lock bewusst frei, sperrt Spielereingaben und interpoliert Kamera/FOV zum Monitor; Kochzeiten laufen weiter. Escape wird im PC abgefangen. Nach dem Schließen wird die Maus erst nach den Browser-Escape-/Unlock-Ereignissen erneut gebunden. Fokusverlust/Pause schließen den PC und geben die Lease frei; abgebrochene, spät eintreffende Belegungen werden ebenfalls freigegeben. Keine Items oder Spielerkoordinaten verändern.
- Multiplayer-Vorbereitung: `setComputerAccess(authority, playerId)` nur bei geschlossenem PC aufrufen. Ein späterer Server muss Acquire/Release atomar und mit authentifizierter Spieler-ID, Sitzungstoken sowie Ablaufzeit abwickeln und bei Verbindungsverlust freigeben. `LocalComputerAccess` ist ausschließlich eine lokale Sperre, keine Synchronisierung zwischen Browsern. Bestand liest echte Spielzustände; Einkauf ist weiterhin nur eine Titelseite ohne Kaufaktionen.
- Escape-Besitz: Der PC verbraucht einen begonnenen Escape-Tastendruck inklusive Wiederholungen und Keyup, auch wenn seine UI inzwischen geschlossen wurde. `computerEscapeHeld()` blockiert die erneute Mausbindung bis zum Loslassen; `computer-escape-release` stößt die Rückkehr an. `pcReturn` bleibt bis zur bestätigten Mausbindung aktiv. Der globale Pause-Handler ignoriert verbrauchte/PC-Ereignisse und Wiederholungen; ein neuer Escape-Druck im normalen Spiel pausiert weiterhin. Fokusverlust setzt den Tastenzustand zurück.
- Leere SupplyBox-Kartons verwenden productId emptyBox und quantity 0. refresh() entfernt das Label bei null und baut beim Sortenwechsel Label und Inhaltsmodelle neu auf. stockDelivery() transferiert den tatsächlichen Rohvorrat in den gehaltenen leeren Karton, gibt den Platz frei und synchronisiert freshMarkers mit freshTypes. Roh- und Schnittfächer nutzen Platzindizes (freshTypes/panTypes) getrennt von Zutaten-Indizes. Tongs-Items speichern den Zutatenindex in variant, den Herkunftsplatz in tongSlot und den Beladungszustand in tongLoaded; bestandsbezogene Mengen werden nach Typ summiert. Zutaten-Indizes: 0 Tomate, 1 Salat, 2 Zwiebel, 3 Rotkohl, 4 Gurke, 5 Fleisch, 6 Knoblauch, 7 Scharf, 8 Kräuter. In cooking.ts und orders.ts konsistent halten.
- Schneiden: `chopping[0..2]` besitzt die drei Stations-Items an X .58/.32/.06 (aus Spielersicht links nach rechts). `beginCut()` erfasst nur rohe Zutaten in dieser Reihenfolge; `updateCut()` bewegt das Messer zunächst angehoben zum nächsten Platz und schneidet ihn in 1,6 s. Große Zeitschritte dürfen mehrere Plätze abschließen. `setChopping()` hält geschnittene Modelle innerhalb des Bretts; beim Aufnehmen wieder Originalgröße. Während des Durchgangs sind Slots und Messer gesperrt. `resetMeal()` entfernt alle drei Modelle und die gesamte Warteschlange. Der Rückholknopf verändert diese Stations-Items nicht.
- `showStock()` synchronisiert sichtbare Vorratsobjekte mit den Zahlenwerten. `resetMeal()` stellt Vorräte, Tools, lose Items, Bestellungen und Teller zurück.
- Bestand: `inventoryItems()` umfasst alle Hotbar-/Welt-Items, `looseItems()` nur die Welt. `stockEntries()` ergänzt Stations-Items per Set und explizite Vorratszähler ohne Modellduplikate. Zugeordnete Zutaten in fertigen Gerichten zählen nicht erneut als freie Vorräte; Teller zählen auch belegt/schmutzig. Geschnittenes Gemüse in Schubladen/Hand/Brett zählt je Item als zwei Portionen, Zangen je eine Portion, rohe Stücke separat. Kühlschrankbelegung wird aus Weltpositionen loser Items im Lagerkühlschrank ermittelt. PNG-Prototypen und reine Renderkopien zählen nie mit.
- Soßen/Papier: `bulkSauces[0..2]` startet bei 10, `sauces` bei 0, Flaschenkapazität 8. Anzeige = Tankladungen * 8 + Flaschenportionen. Nur `act=true` und nicht volle Flasche/leerer Tank verändern einen Tank. `bulkSauceLevels` sind einzeln skalierbare Flüssigkeits-Meshes mit fixem Boden; `paperStack` stellt den endlichen Hauptstapel (Start 6, Rückgabekapazität 12) dar, weitere sechs echte Papier-Items liegen in Schubladen. Rückholen muss Papier zum Zähler addieren bzw. zur ursprünglichen Schublade zurücklegen.
- Ausgabe: Teller + Döner auf pass, Ayran auf drinkPass. Klingel validiert Rezept und Getränk. `submitted` schützt während der Abholung gegen erneute Eingabe. Geld erst beim Abschluss. Falsche Bestellung wird trotzdem abgeholt und bringt 0 €. Der Teller bleibt als dirtyPlate. Hatch gesperrt, solange Ausgabe belegt ist.
- Möbel werden in environment.ts abschnittsweise als Gruppen erfasst. updateFurniture() zeigt installierte Gruppen, furniturePreview() zeichnet tatsächliche Mesh-Kanten am vorgesehenen Standort; world.blocked() und inventory.indexSurfaces() berücksichtigen nur installierte Möbel. Warenpakete sind SupplyBox-Items in inventory.ts. cooking.stockDelivery() überträgt maximal freie Kapazität und erhält Restmengen, useLoose() entnimmt bei offenem Paket einzelne Einheiten. Der Lieferwagen steht quer zur ursprünglichen Ladeposition an der hinteren Mauer. supply.ts sammelt Möbelkäufe in furnitureQueue und lädt bei sicherer Lieferung alle in freie Plätze eines 2×4-Rasters; Lebensmittel nutzen weiterhin das kompaktere Raster. deliveryTick erhält während des PC-Besuchs eine Sammelsperre. Nach Verlassen des PCs erfolgt der Spawn sofort, sobald der Spieler innerhalb des Hauses steht. Türstellung und Blickrichtung sind unerheblich. Die drei Wandtanks (sauceRefill0..2) werden mit der Gemüsestation erfasst; die Flaschen auf dem Belegtisch gehören weiterhin zur Belegstation. world.deliveryLocal() transformiert Weltkoordinaten in die lokalen LKW-Koordinaten; world.deliveryGround() bestimmt die Rampen-/Ladeflächenhöhe für Spieler und lose Items. Login-/Serverzugriffe sind für den lokalen PC aktuell nicht erforderlich. Kundenliste und Bestellungen synchron erweitern. `cancelOrder()` muss übersprungene Einträge berücksichtigen; bei Transformation keine Bezahlung.
- Eingabesperren (Pause, Pointer Lock, Waschvorgang, Emotes, Schneiden) berücksichtigen. Tellerwäsche startet in service.use(), führt die Zeitphasen in cooking.tickWash() aus und nutzt die Kamera-Interpolation in main.draw(). Bewegung, Pause oder Itemwechsel brechen ab, Schmutz bleibt erhalten. Wurf über Q/LMB abbrechen, wenn Slot/Fokus/Mausbindung wechseln. beginThrow/finishThrow verfolgen die Eingabequelle; kurzer LMB führt die bestehende Interaktion aus. Projectile-Flag bleibt im Weltitem-Snapshot erhalten. physics(dt, projectileImpact) erkennt in kleinen Schritten Messer-/Möbelwurfereignisse; cooking.projectileImpact installiert nur bestellte Möbel am passenden Standort und nutzt die gleiche Kundentransformation wie die Nahinteraktion. Uninstallierte Schubladen haben keine Itemkollision.
