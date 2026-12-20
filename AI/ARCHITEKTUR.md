# Architektur und Einstiegspunkte

Die Dateien liegen flach im Projektordner. Die Geometrie und Texturen werden überwiegend prozedural erzeugt, es gibt keine externe Modellbibliothek.

| Datei | Aufgabe und wichtige Symbole |
|---|---|
| index.html | Layout, CSS, HUD, Hotbar, Kasse, Emote-Rad, Wasch- und Wurfbalken, Hauptmenü. Einstieg main.ts. |
| main.ts | Initialisierung von build(), setup(), makeOrderImages(); Renderer, Spielschleife draw(), Einstellungen, Avatar-Editor, Pointer Lock, Eingabe-Verknüpfung. |
| input.ts | Browser-Events, gedrückte Tasten, Mausbewegung, Q/F-Release, Fokusprüfung. |
| world.ts | player, walls, solid(), doors, panel(), blocked(), swing(), step(), jump(), lockHatch(). Spielerphysik und bewegliche Tür-/Schubladen-Hitboxen. |
| art.ts | scene, box(), cyl(), lump(), group(), finish(), sign(), canvas(), light(), surfaces. Prozedurale Materialien und Instancing. |
| environment.ts | build(), building(), kitchen(), island(), fridge(), pantry(), wash(), outside(), grounds(). Karte, Modelle, Hitbox-Registrierung, Stationen und Vorratsmodelle. |
| service.ts | aim(), use(), washUse(), serviceFrame(), resetKitchen(). Raycast, Interaktionsprioritäten, Licht, Uhr, Zugang zum Kunden. |
| inventory.ts | Item, give(), take(), equipped(), space(), pickup(), loose(), replaceLoose(), trace(), place(), hotkey(), updateThrow(), physics(). Drei Slots, PNGs, freie Ablage, Wurf- und Schubladenphysik. |
| cooking.ts | setup(), tick(), cook(), item(), useLoose(), buildDish(), paperWrap(), setupUtensils(), showStock(), mealFrame(), resetMeal(). Gesamter Küchenablauf, Müll, Übergabe, Spießwechsel. |
| orders.ts | ingredients, orders, currentOrder(), customerIndex(), matches(), finishOrder(), cancelOrder(), orderDisplay(), updateMoney(). Bestellungen, Verkaufspreise in Cent, Fortschritt, Tablet. |
| customer.ts | looks, guests, resetGuest(), customer(), guestTarget(), transformGuest(). Modelle, Warteschlange, Abholung und Transformation. Modelle und orders sind indexgleich. |
| usta.ts | createUsta(look, guest, female), choices, portraitMap(). Charaktermeshes, Gesichts-Texturen, Gelenkhierarchie sowie weibliche Gäste. |
| water.ts | waterFrame(). Wasserstrahl und Partikel. |
| audio.ts | Web Audio mit Positionssound; Schritte, Türen, Klingel, Geld, falsche Bestellung, Transformation. |
| emotes.ts | emoteSlots, Rad, Auswahl und Ereignis emote-select. |
| emote-animation.ts | startEmote(), updateAnimation(), animateCharacter(), animateCamera(), cancelAnimation(), cooldown. Animationen und Third-Person-Kamera. |
| standalone.mjs | Baut aus Vite-dist die eigenständige Spielen.html. |
| *.mjs | Browser- und Entwicklungstests, siehe TODO.md. |

## Frame- und Interaktionsfluss

`index.html → main.ts → build() / setup() → draw()`

Pro Frame: `cooking.tick(dt)` aktualisiert Zeit, Bestellungen, Vorräte und Itemphysik. `world.step()` bewegt den Spieler und Türen. `serviceFrame(cam, now)` aktualisiert Uhren, Lichtschalter, Wasser und Handmodelle. `service.aim(cam)` ermittelt den HUD-Hinweis und speichert das Ziel. `E/LMB → service.use() → cook(id, true)`, `useLoose(id, true)` oder `world.interact(id)`.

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
| tap, light | Automatische Tellerwäsche, Licht |
| plate, dirtyStack, paper, board | Teller, Schmutzteller, Verpackung, Belegbrett |
| bread0/1, grill0/1, refillBread | Brot, Grill, Brotvorrat im Lager |
| fresh0..4, chop, knifeRack | Frisches Gemüse, Schneidbrett, Messer |
| food0..4, food6..8, sauceRefill0..2 | Zangen und Soßen |
| tool, tool2, toolBoard, toolBoardFar, spit | Fleischspatel, zwei Plätze auf der Spatelablage, Dönerspieß |
| pass, drinkPass, bell, ayran | Ausgabeflächen, Klingel, Getränk |
| trash, trash1, outdoorTrash, outdoorTrash2 | Müllentsorgung |
| loose*, guest* | Dynamische Items und Kunden |

## Zustand und Invarianten

- `Item` enthält kind, label, model (Three.Group), radius, variant und PNG-Cache. Ein Objekt gehört entweder einem Hotbar-Slot, einer Station oder der losen Welt. `give()` kann bei vollem Inventar fehlschlagen. Items erst dann aus der Quelle entfernen/verbrauchen, wenn die Übertragung zulässig ist. Beim Slotwechsel und Abbruch keinen Zustand verlieren.
- Ein Gericht ist ein Item mit `recipe` (base, onPlate, wrapped, contents). Ein loser Teller kann zusätzlich `rawBread` besitzen. Rezepte gehören dem jeweiligen Teller und bewegen sich mit ihm, auch außerhalb des Belegbretts. `replaceLoose()` bewahrt Position, Orientierung und ID.
- Zutaten-Indizes: 0 Tomate, 1 Salat, 2 Zwiebel, 3 Rotkohl, 4 Gurke, 5 Fleisch, 6 Knoblauch, 7 Scharf, 8 Kräuter. In cooking.ts und orders.ts konsistent halten.
- `showStock()` synchronisiert sichtbare Vorratsobjekte mit den Zahlenwerten. `resetMeal()` stellt Vorräte, Tools, lose Items, Bestellungen und Teller zurück.
- Ausgabe: Teller + Döner auf pass, Ayran auf drinkPass. Klingel validiert Rezept und Getränk. `submitted` schützt während der Abholung gegen erneute Eingabe. Geld erst beim Abschluss. Falsche Bestellung wird trotzdem abgeholt und bringt 0 €. Der Teller bleibt als dirtyPlate. Hatch gesperrt, solange Ausgabe belegt ist.
- Kundenliste und Bestellungen synchron erweitern. `cancelOrder()` muss übersprungene Einträge berücksichtigen; bei Transformation keine Bezahlung.
- Eingabesperren (Pause, Pointer Lock, Waschvorgang, Emotes, Schneiden) berücksichtigen. Tellerwäsche startet in service.use(), führt die Zeitphasen in cooking.tickWash() aus und nutzt die Kamera-Interpolation in main.draw(). Bewegung, Pause oder Itemwechsel brechen ab, Schmutz bleibt erhalten. Q-Wurf abbrechen, wenn Slot/Fokus/Mausbindung wechseln.
