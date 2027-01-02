import {developerContent} from './developer-content'
import {readPreference} from './preferences'
import {savedGameSettings} from './game-settings'

export type Language='en'|'de'
const storedLanguage=savedGameSettings?.language??readPreference<Language>('kebap.language')
let language:Language=storedLanguage==='de'?'de':'en'
document.documentElement.lang=language
export const currentLanguage=()=>language
const translations:Record<string,string>={
 'Kaufe Ayran':'Order some ayran','Hole die Ayranlieferung ab':'Collect your ayran delivery','Räume Ayran in den Kühlschrank':'Stock ayran in the drinks fridge',
 'Öffnungscheckliste':'Opening Checklist','Feierabend-Checkliste':'Closing Checklist',
 'Hauptstrom einschalten':'Switch on main power','Licht einschalten':'Switch on lights','Letzte Gäste abwarten':'Wait for the last customers',
 'Maximale Portionszahl erreicht':'Portion limit reached',
 'Sieh nach, was neu ist':'Check out what’s new','Öffne Bestellen':'Open Order supplies',
 'Öffne Lebensmittel':'Open Food Supplies','Finde Dürüm':'Find Dürüm','Finde Ayran':'Find Ayran','Finde Cola':'Find Cola','Cola nehmen':'Take cola','Cola zurückstellen':'Put cola back','Cola abstellen':'Place cola','Cola ausverkauft':'Cola out of stock','Cola fehlt':'Cola missing',
 'Öffne Getränke':'Open Drinks','Finde Wasser':'Find Water',
 'Food Supplies':'Food Supplies','Essen':'Food','Getränke':'Drinks','Zubehör':'Supplies',
 'Erst saubere Teller entnehmen':'Unload clean plates first','Gemüse':'Vegetable','Mixer':'Blender','Mixer voll':'Blender full','Mixer läuft':'Blending','In den Mixer geben':'Add to blender','Schneidebrett fehlt':'Install cutting board first','Spülmaschine':'Dishwasher','Kaufen':'Buy','Spülmaschine öffnen':'Open dishwasher','Spülmaschine schließen':'Close dishwasher','Spülmaschine voll':'Dishwasher full','Teller einräumen':'Load plate','Spülgang läuft':'Washing dishes','Laden-Upgrades':'Store upgrades','Produkt':'Product','Preis':'Price','Menge':'Qty','Demnächst':'Coming soon','Ausrüstung':'Equipment','Kategorie wählen':'Choose a category','Produkt auswählen':'Select a product',


 'Wasser':'Water','Wasser nehmen':'Take water','Wasser zurückstellen':'Return water','Wasser ausverkauft':'Water out of stock','Wasser abstellen':'Set down water','Wasser fehlt':'Water missing','Getränk zurücknehmen':'Remove the drink','Flaschen verfügbar':'Bottles available',
 'D\u00fcr\u00fcm einwickeln':'Roll and wrap the durum',
 'Rezeptbuch öffnen':'Open recipe book',
 'Lieferung unterwegs':'Delivery on the way',
 'LKW wartet vor der Einfahrt':'Truck waiting at the driveway',
 'Bestellung in Auftrag gegeben':'Order placed','Bestellung bestätigt':'Order confirmed','Bestellung in der Warteschlange':'Order queued',
 'Trinkgeld':'Tip',
 'Mit dem Spatel schlagen':'Hit with spatula',
 'Streamermodus':'Streamer mode','VIP-Kunde':'VIP customer','Versionshinweise':'Patch Notes','H\u00e4ndesch\u00fctteln':'Handshake','R\u00fcckw\u00e4rtssalto':'Backflip','Twerken':'Twerk',
 'Soundeffekte':'Sound effects','Radiomusik':'Radio music',
 'Radio einschalten':'Turn radio on','Radio ausschalten':'Turn radio off','Radiomusik nicht verfügbar':'Radio music unavailable',
 'Sack entnehmen':'Take out trash bag',
 'Hitze erhöhen':'Increase heat','Hitze reduzieren':'Decrease heat',
 'Kebap Shift auf YouTube':'Kebap Shift on YouTube',
 ...(developerContent?{'??? nehmen':'Take ???','Gelbe Soße':'Yellow sauce','Pfütze aufschaben':'Scrape up puddle','Flasche ausleeren':'Empty bottle','Gelbe Soße auflegen':'Add yellow sauce','Soßenflasche leer':'Bottle empty'}:{}),
 'Dönerspieß ohne Strom':'Kebab spit has no power',
 'Es ist 20:00':'It is 20:00','Licht am Sicherungskasten ausschalten':'Switch off lights at the breaker box',
 'Schichtbeginn':'Opening checklist','Strom am Sicherungskasten einschalten':'Switch on power at the breaker box',
 'Der erste Gast ist unterwegs.':'The first guest is on the way.','Kein Platz für eine Tankladung':'Not enough room for a tank refill',
 'Küche auffüllen (optional)':'Restock the kitchen (optional)','Am Schlafsack übernachten':'Sleep at the sleeping bag',
 'Nächsten Tag starten':'Start Next Day','Der Host startet den nächsten Tag.':'The host starts the next day.',
 'Uhrzeit':'Time of day','T loslassen':'Release T',
 'Diese Zutat hat bereits ein Fach':'This ingredient already has a tray',
 'Neuer Gast':'New guest','Eilige Abholung':'Express pickup',
 'Zutaten':'Ingredients','Soßen':'Sauces','Extras / Beilagen':'Extras / Sides',
 'Tag':'Day','Geöffnet':'Open','Geschlossen':'Closed','Ladenschild':'Shop sign','Schlafsack':'Sleeping bag',
 'Laden öffnen':'Open shop','Laden schließen':'Close shop','Schlafen':'Sleep','Schlafen ab 20:00':'Sleep after 20:00',
 'Erst den Laden schließen':'Close the shop first','Licht im Sicherungskasten ausschalten':'Switch off the light circuits at the breaker box',
 'Warte, bis die Gäste draußen sind':'Wait for the guests to leave',
 'Einnahmen':'Sales','Ausgaben':'Expenses','Tagesergebnis':'Net for the day',
 'Bediente Gäste':'Guests served','Verpasste Bestellungen':'Missed orders','Warte auf Gäste':'Waiting for guests',
 'Keine neuen Gäste':'No new guests','Keine aktive Bestellung':'No active order',
 'Sprache auf diesem Gerät 30 Tage merken':'Remember language on this device for 30 days',
 'Figur auf diesem Gerät 30 Tage merken':'Remember character on this device for 30 days',
 'TESTBESTELLUNG':'PRACTICE ORDER','Schau dir neue Rezepte an!':'Check out new recipes!','Einführung abgeschlossen':'Tutorial complete',
 'ZEIT ABGELAUFEN':'TIME EXPIRED','Zeit abgelaufen · Gast geht':'Time expired · Guest is leaving',
 'Datenschutz':'Privacy Policy','Datenschutzerklärung':'Privacy Policy','Impressum':'Legal Notice',
 'Dokumentinhalt':'Document content','Rechtliche Informationen':'Legal information',
 'Spiel laden / beitreten':'Load / Join Game','Speicher- oder Beitrittscode':'Save or join code',
 '32 Zeichen zum Laden oder sechs Ziffern zum Beitreten.':'Enter a 32-character save code or six digits to join.',
 'Mehrspieler':'Multiplayer','Mehrspieler an':'Multiplayer on','Mehrspieler aus':'Multiplayer off',
 'Mehrspieler einschalten':'Enable multiplayer','Mehrspieler ausschalten':'Disable multiplayer',
 'Mehrspieler ist nach dem Tutorial in der Online-Version verfügbar.':'Multiplayer is available online after the tutorial.',
 'Code für einen Gast teilen.':'Share this code with one guest.','Öffnet eine temporäre Runde für zwei.':'Open a temporary room for two players.',
 'Verbinden …':'Connecting…','Mehrspieler ist gerade nicht verfügbar.':'Multiplayer is currently unavailable.',
 'Die Mehrspielerrunde ist beendet.':'The multiplayer room has closed.',
 'Runde nicht verfügbar oder bereits voll.':'The room is unavailable or full.',
 'Bitte einen sechsstelligen Beitrittscode eingeben.':'Enter a six-digit join code.',

 'Döner auswählen':'Choose a kebab',
 'Sicherungskasten':'Breaker box','Hauptschalter':'Main switch','Sicherung aus':'Breaker off','Kein Strom':'No Power','Öffnen':'Open','Helligkeit':'Brightness','Lichtfarbe':'Light colour','Warmweiß':'Warm white','Kaltweiß':'Cool white',
 'Mülleimer':'Bin','Müllcontainer':'Dumpster','Linksklick':'Left click','Spülbecken':'Sink','Trockenlager':'Dry storage','Rückholknopf':'Recall button','Spießhalter':'Spit rack','Schmutzige Teller':'Dirty plates','Belegbrett':'Assembly board','Schneidebrett':'Chopping board','Wegwerfen':'Discard',
 'Personallicht':'Staff lights','Küchenlicht':'Kitchen lights','Gastraumlicht':'Dining lights',
 'Licht Mitarbeiterbereich':'Staff room lights','Licht Arbeitsbereich':'Kitchen lights','Licht Kundenbereich':'Dining room lights','An':'On','Aus':'Off',
 'Kein freier Platz · Tische abräumen':'No free seats · Clear the tables',
 'Warte, bis der Gast fertig ist':'Wait for the guest to finish','Hole den dreckigen Teller vom Tisch':'Collect the dirty plate from the table',
 'Portionen':'servings','Ladungen':'refills','Koffer':'Briefcase',
 'EXTRA':'EXTRA',
 'Neues Spiel':'New game','Spiel laden':'Load game','Spiel speichern':'Save game','Einstellungen':'Settings','Hauptmenü':'Main menu','Fortsetzen':'Resume','Spiel':'Game','Charakter':'Character','Zurück':'Back','← Zurück':'← Back','Sprache':'Language',
 'Hautton':'Skin tone','Frisur':'Hair','Bart':'Facial hair','Brille':'Glasses','Klassik':'Classic','Olive & Leinen':'Olive & linen','Nachtblau':'Midnight blue','Bordeaux':'Burgundy','Hell':'Light','Warm':'Warm','Bronze':'Bronze','Dunkel':'Deep','Haarkranz':'Balding','Kurz':'Short','Seitenscheitel':'Side part','Glatze':'Shaved head','Schnauzer':'Mustache','Vollbart':'Full beard','Dreitagebart':'Stubble','Rasiert':'Clean-shaven','Feiner Schnurrbart':'Thin mustache','Ohne':'None',
 'Empfindlichkeit':'Look sensitivity','Sichtfeld':'Field of view','Lautstärke':'Volume','Auflösung':'Render resolution','Hohe Qualität':'High quality','Kopfbewegung':'Head bob','Retro-Effekte':'Retro effects',
 'Spielserver nicht verfügbar.':'Game server unavailable.','Speichern und Laden sind auf der Online-Version verfügbar.':'Saving and loading are available in the online version.','Ungültige Anfrage.':'Invalid request.','Spiel wurde gewechselt.':'The game session changed.','Spielstand konnte nicht verifiziert werden.':'The save could not be verified.','Spielstand nicht gefunden.':'Save not found.','Bitte einen gültigen Speicher-Code eingeben.':'Enter a valid save code.','Speicher-Code':'Save code','Speichern …':'Saving …','Mit dem Code kannst du deinen Spielstand auf anderen Geräten laden.':'Use this code to restore your game on another device.','Zu viele Anfragen. Bitte kurz warten.':'Too many requests. Please wait a moment.','Spielstand wurde bereits geändert.':'This save has already changed.','Ungültige Spielsitzung.':'Invalid game session.','Spielstand zu groß.':'Save too large.','Spielstand':'Save game','Spiel gespeichert':'Game saved','Halte deinen Code geheim. Auf anderen Geräten wird eine Kopie des Spielstands geladen.':'Keep your code private. Other devices import a copy of the save.','Code kopieren':'Copy code','Speichern fehlgeschlagen':'Save failed','Speichern fehlgeschlagen.':'Could not save your game.','Laden fehlgeschlagen.':'Could not load your game.','Code kopiert.':'Code copied.','Code markiert. Mit Strg+C kopieren.':'Code selected. Copy it using your device.','Mausbindung fehlgeschlagen. Klicke erneut auf Fortsetzen.':'Mouse capture failed. Select Resume to try again.','Dieser Spielstand ist ungültig.':'This save is invalid.','Spielstand konnte nicht geladen werden.':'Could not restore this save.',
 'EINFÜHRUNG':'TUTORIAL','Finde einen Weg in den Dönerladen':'Find a way into the kebab shop','Kaufe alle Möbel':'Buy all equipment','Kaufe Küchen- und Gastraumausstattung':'Buy kitchen and dining room equipment','Stelle Möbel und Deko an ihren Platz':'Place the furniture and decorations','Küche':'Kitchen','Gastraum':'Dining Room','Küchenausstattung bestellen':'Order kitchen equipment','Gastraum und Deko bestellen':'Order dining room and decor','Tische':'Tables','Tisch':'Table','Stühle':'Chairs','Stuhl':'Chair','Pflanzkübel':'Planters','Wandposter':'Wall Posters','Baue die bestellten Möbel auf':'Install your equipment','Kaufe die benötigten Lebensmittel':'Order the supplies','Räume die Lieferung ein':'Stock the kitchen','Röste ein Dönerbrot':'Toast some flatbread','Hole einen Teller':'Get a plate','Lege den Teller auf die Belegstation':'Place the plate on the prep board','Lege das Brot auf den Teller':'Put the bread on the plate','Hole dir Fleisch':'Carve some meat','Schneide Tomate und Salat':'Chop tomato and lettuce','Fülle die Knoblauchsoße auf':'Refill the garlic sauce','Belege den Döner nach Kundenwunsch':'Prepare the customer’s kebab','Wickle den Döner ein':'Wrap the kebab','Bringe den Döner zur Ausgabe':'Place the kebab at the pickup counter','Drücke die Klingel':'Ring the service bell','Spüle den dreckigen Teller':'Wash the dirty plate',
 'Bestand':'Inventory','Einkauf':'Order supplies','Lebensmittel':'Food Supplies','Möbel':'Equipment','Vorräte bestellen':'Order supplies','Zuerst alle Möbel kaufen':'Install all equipment first','Laden ausstatten':'Fit out the shop','Installiert':'Installed','Bestellt':'Ordered','Der LKW liefert die Ausrüstung im Hinterhof.':'Equipment is delivered to the rear yard.','Erst die Einführung abschließen':'Finish the tutorial first','Je Produkt ein Paket bestellen':'Order one of each product','Guthaben reicht nicht':'Insufficient funds','Alle benötigten Produkte je einmal auswählen':'Select one of each required product','Bestellt · LKW kommt hinten an':'Order placed · delivery at the rear','Erst die aktuelle Lieferung abholen':'Collect the current delivery first','Warenkorb leer oder Guthaben zu gering':'Cart empty or insufficient funds','PC wird geöffnet …':'Opening PC…','PC wird bereits benutzt':'PC is in use','PC benutzen':'Use computer','Lieferung frei':'Ready for orders','LKW wird abgeholt':'Truck departing','Für die Lieferung in den Laden gehen':'Go inside for delivery','BESTELLEN':'PLACE ORDER','Bestellen':'Order supplies','1 Karton':'1 box','E / KLICK ZUM ÖFFNEN':'INTERACT TO OPEN','↑/↓ AUSWAHL   ENTER ÖFFNEN   ESC ENDE':'↑/↓ SELECT   ENTER OPEN   ESC EXIT','ESC ZURÜCK':'ESC BACK',
 'Order erzwingen':'Force order','Die aktuelle Bestellung wird ersetzt. Der Gast bleibt derselbe; ohne Gast gilt die Order für den nächsten.':'The current order is replaced. The customer stays the same; if no customer is present, this order applies to the next one.','Hauptgericht':'Main item','Nur Pommes':'Fries only','Pommes dazu':'Add fries','Getränk':'Drink','Ohne Getränk':'No drink','Keine':'None','Abbrechen':'Cancel','Bestellung':'Order',
 'Pommes':'Fries','Pommes fehlen':'Fries missing','Pommes wieder nehmen':'Take fries back','Pommes abstellen':'Place fries','Pommes zurücknehmen':'Remove fries','Döner zurücknehmen':'Remove kebab',
 'Fritteuse':'Deep fryer','Korb absenken':'Lower basket','Korb anheben':'Raise basket','Verbrannte Pommes':'Burnt fries',
 'Pommes-Tüte zurücklegen':'Put back the bag of fries','Pommes-Tüte nehmen':'Take a bag of fries','Fertig-Pommes einräumen':'Stock frozen fries','Fertig-Pommes':'Frozen fries','Teller mit Pommes':'Plate of fries','Fertig-Pommes benötigt':'Frozen fries needed','Pommes in den Korb geben':'Pour fries into basket','Pommes auf Teller geben':'Serve fries on plate','Sauberen Teller nehmen':'Get a clean plate','Im Lagerkühlschrank lagern':'Store in the back fridge',
 'Spüle':'Sink','Belegstation':'Prep counter','Doppelgrill + Brot':'Double grill & bread station','Gemüsestation':'Vegetable prep','Getränkekühlschrank':'Drinks fridge','Lagerkühlung +4°C':'Cold storage +4°C','Fladenbrot':'Flatbread','Tomaten':'Tomatoes','Tomate':'Tomato','Salat':'Lettuce','Zwiebeln':'Onions','Rotkohl':'Red cabbage','Gelbe Paprika':'Yellow pepper','Gurken':'Cucumbers','Gurke':'Cucumber','Fleisch':'Meat','Knoblauchsoße':'Garlic sauce','Scharfe Soße':'Hot sauce','Kräutersoße':'Herb sauce','Dönerspieß':'Kebab spit','Dönerspieße':'Kebab spits','Dönerpapier':'Wrapping paper','Teller':'Plate','Leerer Karton':'Empty box','Papier':'Paper','Lagerkühlschrank':'Storage fridge','Stück verfügbar':'Units available','Eingelagerte Gegenstände':'Items in storage','Unbenutzte Blätter':'Unused sheets','Becher verfügbar':'Cups available','Portionen verfügbar':'Portions available',
 'Küchenmesser':'Kitchen knife','Müllsack':'Trash bag','Dreckiger Teller':'Dirty plate','Spatel':'Carving spatula','Spatel mit Fleisch':'Spatula with meat','Geröstetes Brot':'Toasted bread','Verbranntes Brot':'Burnt bread','Döner':'Kebab','Gewürzdose':'Spice jar','Schlüssel':'Key','Zange · leer':'Empty tongs','Döner · eingewickelt':'Wrapped kebab','Lager':'Storage','Personal':'Staff only','Ausgabe':'Pickup counter',
 'Koffer · Linksklick':'Collect the briefcase','Personaleingang · Schlüssel + E/LMB':'Staff door · use the key','Schlüssel aufnehmen':'Pick up the key','Abgeschlossen':'Locked','E/LMB · Aufschließen':'Interact · Unlock',
 'ABSPÜLEN':'RINSE','SEIFE':'SOAP','SCHRUBBEN':'SCRUB','KLARSPÜLEN':'FINAL RINSE','ABTROCKNEN':'DRY','VERBRANNT':'BURNT','FERTIG':'READY','LADEN WIRD EINGERICHTET':'SETTING UP SHOP','SCHICHT FERTIG':'SHIFT COMPLETE','ABHOLBEREIT':'READY FOR PICKUP','FALSCH · KEINE BEZAHLUNG':'INCORRECT · NO PAYMENT','KLINGEL DRÜCKEN':'RING BELL','BESTELLUNG OFFEN':'ORDER OPEN','OHNE GETRÄNK':'NO DRINK','GUTHABEN':'BALANCE',
 'Teller sauber':'Plate cleaned','Kunde sauer · $0.00':'Order rejected · $0.00','Bestellung stimmt!':'Order correct!','Falsch · Keine Bezahlung':'Incorrect order · No payment','Zutaten prüfen':'Check ingredients','Döner fehlt':'Kebab missing','Ayran fehlt':'Ayran missing','Ayran zurücknehmen':'Remove the Ayran','Schließe zuerst die aktuelle Tutorialaufgabe ab':'Complete the current tutorial task first','Müllsack entsorgt':'Trash bag disposed of','Neuer Spieß eingesetzt':'New spit installed','Dönerspieß gedroppt':'Kebab spit dropped','Keine losen Gegenstände':'No loose items','Zum Abfall neben der Spüle':'Use the trash bin by the sink','Kühlschrank schließen':'Close fridge',
 'Winken':'Wave','Armwelle':'Arm wave','Rauchen':'Smoke','Hand am Mund':'Hand gesture','F loslassen':'Release F','ABHOLUNG':'PICKUP','01   •   ABHOLUNG':'01   •   PICKUP','BROT  /  TOAST':'BREAD / TOAST','DOPPELGRILL':'DOUBLE GRILL','GEMÜSE  /  SCHNITT':'VEG / CHOP','SPÜLE':'SINK','BUZ  •  GETRÄNKE':'CHILLED DRINKS','KÜHLUNG    +4°C':'COLD STORAGE +4°C','FRISCH':'FRESH','TROCKENLAGER':'DRY STORAGE','RÜCKHOLABLAGE':'RECOVERY SHELF','SPIESSE':'SPITS','KNOBI':'GARLIC','SCHARF':'HOT','KRÄUTER':'HERB','BELEGEN  /  SAUCEN':'ASSEMBLY / SAUCES','ABFALL':'TRASH','RESTMÜLL':'WASTE','EINFAHRT':'ENTRY','AUSFAHRT':'EXIT','SAUBER':'CLEAN','SCHMUTZIG':'DIRTY','KEBAP SHIFT · LIEFERUNG':'KEBAP SHIFT · DELIVERY','> Bestand':'> Inventory','  Einkauf':'  Supplies','DÖNER     $7.50':'KEBAB     $7.50','DÜRÜM     $8.00':'WRAP     $8.00',
 'Hotbar voll':'Inventory full','Alle drei Slots leeren':'Free all three slots','Fach voll':'Tray full','Vorrat voll':'Storage full','Andere Zutat im Fach':'Different ingredient in tray','Zutat bereits vorhanden':'Ingredient already added','Diese Zutat ist nicht bestellt':'Ingredient not ordered','Messer wird benutzt':'Knife in use','Messer zuerst holen':'Get the knife first','Zange zuerst befüllen':'Load the tongs first','Einführung abschließen':'Finish tutorial','Fleisch abschneiden':'Carve meat','Döner einwickeln':'Wrap kebab','Döner zuerst einwickeln':'Wrap the kebab first','Klingeln · Bestellung abgeben':'Ring bell to serve','Bestellung wird abgeholt':'Customer collecting order','Hauptbehälter auffüllen':'Refill storage tank','Hauptbehälter leer':'Tank empty','Behälter voll':'Tank full','Flasche voll':'Bottle full','passende Flasche nehmen':'Use matching bottle','Kühlschrank öffnen':'Open fridge','Zuerst Döner abholen':'Collect kebab first','Döner auf Ausgabefläche stellen':'Place kebab at pickup counter','Döner auf einen Teller legen':'Put kebab on a plate','Teller spülen':'Wash plate','Dreckigen Teller nehmen':'Take dirty plate','Dreckigen Teller abstellen':'Set down dirty plate','Gemüse schneiden':'Chop vegetables','Gemüse schneiden …':'Chopping vegetables…','Gemüse aufs Brett legen':'Put vegetables on chopping board','Gemüse tauschen und schneiden':'Swap and chop vegetables','Leere Kiste entsorgen':'Discard empty box','Kiste zuerst leeren':'Empty box first','Müll voll · Sack entnehmen':'Bin full · remove bag','Restmüll · Müllsack bringen':'Waste bin · bring trash bag','Müllsack einwerfen':'Dispose of trash bag','Brot auflegen':'Place bread on grill','Grill öffnen':'Open grill','Grill schließen':'Close grill','Papier aufgebraucht':'Out of wrapping paper','Papierstapel leer':'Paper stack empty','Schlüssel nehmen':'Pick up key','Koffer öffnen':'Collect briefcase','Personaltür öffnen':'Open staff door','Personaltür schließen':'Close staff door','Lose Gegenstände zurückholen':'Recover loose items','Einzeln entnehmen':'Take one item','RMB öffnen':'Alt action to open','RMB schließen':'Alt action to close','Kühlschrank':'Fridge','Schublade':'Drawer','BESTELLUNG':'ORDER','erledigt':'completed','abgeholt':'collected','Ayran':'Ayran','Express-Aufbau!':'Express assembly!','MÖBEL':'EQUIPMENT','Interagieren':'Interact','Alternative':'Alt action','Springen':'Jump','Werfen':'Throw','Sprinten':'Sprint','Ducken':'Crouch','Pause':'Pause','Emotes':'Emotes','Schließen':'Close',
 'Dosen verfügbar':'Cans available',
 'Brett voll':'Board full',
 'Zuerst Brot auflegen':'Place bread first',
 'Döner auf Teller legen':'Place kebab on a plate',
 'Zuerst die bestellten Zutaten belegen':'Add the ordered ingredients first',
 'Zustechen':'Skewer the meat',
 'Haken belegt':'Hook occupied',
 'Dönerspieß aufhängen':'Hang up the kebab spit',
 'Regalplatz belegt':'Shelf slot occupied',
 'Kiste ins Regal stellen':'Place box on shelf',
 'Spieß noch nicht leer':'Spit still has meat',
 'Soße fehlt':'Sauce missing',
 'Bestellung prüfen':'Check order','Weitere Hinweise verfügbar':'More items to check',
 'Zutatenpfeile anzeigen':'Show ingredient arrows',
 'Einstellungen 30 Tage auf diesem Gerät merken':'Remember settings on this device for 30 days',
 'Einstellungen gemerkt':'Settings remembered','Einstellungen konnten nicht gemerkt werden':'Settings could not be remembered',
 'Bestellt: Dürüm':'Ordered: wrap','Bestellt: Döner':'Ordered: kebab','Dürüm fehlt':'Wrap missing',
 'Ayran zurückstellen':'Put back the ayran',
 'Ayran ausverkauft':'Out of ayran',
 'Schicht fertig':'Shift complete',
 'Schneidebrett voll · erst schneiden':'Chopping board full · chop the vegetables first',
 'Platz belegt · freien Brettplatz wählen':'Slot occupied · choose an empty spot on the board',
 'Ablage voll':'Rack full',
 'Keine dreckigen Teller':'No dirty plates',
 'Vorräte für die Einführung behalten':'Keep the supplies for the tutorial',
 'Erst abwaschen · Spülbecken benutzen':'Wash the plates first · use the sink',
 'Tellerfach leer':'Plate shelf empty',
 'Tellerständer leer':'Plate rack empty','Teller zurücklegen':'Put plate back',
 'Leer':'Empty',
 'Leer · Brot einkaufen':'Empty · order bread',
 'Verbranntes Brot entnehmen':'Remove burnt bread',
 'Brot entnehmen':'Take bread',
 'Spatelplatz belegt':'Spatula slot occupied',
 'Spieß leer':'Spit empty',
 'Freier Soßenplatz':'Empty sauce slot',
 'Bereits entnommen':'Already taken',
 'Holzregal':'Wooden shelf',
 'Licht':'Light',
 'PC-Zugriff nur bei geschlossener Sitzung wechseln':'Close the session before changing computer access',
 'Ungültige Bestellungen':'Invalid orders',
 'Brot':'Bread'
}
export function tr(value:string):string{
 if(language==='de'||!value)return value
 if(translations[value])return translations[value]
 const uppercase=value===value.toUpperCase()
 if(uppercase){const key=Object.keys(translations).find(k=>k.toUpperCase()===value);if(key)return translations[key].toUpperCase()}
 const patterns:[RegExp,(...parts:string[])=>string][]=[
 [/^(\d+\/\d+) M\u00f6bel$/,(n)=>n+' installed'],
 [/^(Tisch|Stuhl|Pflanzk\u00fcbel|Wandposter) (\d+)$/i,(name,n)=>{
  const label={tisch:'Table',stuhl:'Chair','pflanzk\u00fcbel':'Planter',wandposter:'Wall Poster'}[name.toLowerCase()]!
  return (uppercase?label.toUpperCase():label)+' '+n
 }],
 [/^(\d+) Gemüse nacheinander schneiden$/,(n)=>'Chop '+n+' vegetables'],
 [/^RMB (Öffnen|Schließen)$/i,(verb)=>tr('RMB '+verb.toLowerCase())],
 [/^(.+) auf (.+) legen$/,(name,surface)=>'Place '+tr(name)+' on '+tr(surface)],
 [/^(.+) hier ablegen$/,(name)=>'Place '+tr(name)+' here'],
 [/^(.+) liegt schon hier$/,(name)=>tr(name)+' is already here'],
 [/^(.+) mit (.+) tauschen$/,(name,other)=>'Swap '+tr(name)+' with '+tr(other)],
 [/^Extra (.+) fehlt$/,(name)=>'Missing extra: '+tr(name)],
 [/^(.+) (nehmen|aufnehmen|zurücklegen|ablegen|abstellen|einräumen|auffüllen|öffnen|schließen|auflegen|entnehmen|entsorgen)$/,(name,verb)=>({nehmen:'Take',aufnehmen:'Pick up',zurücklegen:'Put back',ablegen:'Place',abstellen:'Set down',einräumen:'Stock',auffüllen:'Refill',öffnen:'Open',schließen:'Close',auflegen:'Place',entnehmen:'Take',entsorgen:'Discard'}[verb]+' '+tr(name))],
 [/^(\d+) Stück$/,(n)=>n+' units'],[/^(\d+) Stk\.$/,(n)=>n+' pcs'],
 [/^(.+) · (\d+) Stück$/,(name,n)=>tr(name)+' · '+n+' units'],
 [/^(.+), roh$/,(name)=>'Raw '+tr(name).toLowerCase()],[/^(.+), geschnitten$/,(name)=>'Chopped '+tr(name).toLowerCase()],
 [/^(.+) · geschnitten$/,(name)=>'Chopped '+tr(name).toLowerCase()],[/^(.+) · Nachfüllpack$/,(name)=>tr(name)+' refill'],
 [/^(.+) · Zange$/,(name)=>tr(name)+' tongs'],[/^(.+) · leer$/,(name)=>tr(name)+' · empty'],
 [/^Tank (\d+\/\d+) · Flasche (\d+\/\d+)$/,(tank,bottle)=>'Tank '+tank+' · Bottle '+bottle],
 [/^(\d+) Portionen am Grill$/,(n)=>n+' servings on grill'],
 [/^(\d+) sauber · (\d+) schmutzig · (\d+) belegt$/,(a,b,c)=>a+' clean · '+b+' dirty · '+c+' in use'],
 [/^LKW voll · maximal (\d+) Pakete$/,(n)=>'Truck full · max '+n+' boxes'],
 [/^Lieferung wartet · (\d+) Pakete$/,(n)=>'Delivery pending · '+n+' boxes'],
 [/^LKW hinten · (\d+) Pakete$/,(n)=>'Truck at rear · '+n+' boxes'],
 [/^(\d+) Gegenstände zurückgeholt$/,(n)=>n+' items recovered'],
 [/^(.+) entsorgt$/,(name)=>tr(name)+' discarded'],
 [/^Danke! · (.+)$/,(money)=>'Thanks! · '+money],
 [/^FERTIG · (.+)$/,(time)=>'READY · '+time],
 [/^(.+) · (\d+\/\d+)$/,(name,n)=>tr(name)+' · '+n],
 [/^(Fehlt|Zu viel): (.+)$/,(reason,names)=>(reason==='Fehlt'?'Missing: ':'Extra: ')+names.split(', ').map(tr).join(', ')]
 ]
 for(const [pattern,format] of patterns){const match=value.match(pattern);if(match)return format(...match.slice(1))}
 if(value.includes(' · '))return value.split(' · ').map(tr).join(' · ')
 return value
}
export function setLanguage(next:Language){
 if(next!=='en'&&next!=='de')return
 language=next;document.documentElement.lang=next
 document.dispatchEvent(new Event('language-change'))
}
export function localized(node:HTMLElement,text:string){
 node.textContent=tr(text);node.dataset.translation=text
}
export function refreshLanguage(){
 for(const node of document.querySelectorAll<HTMLElement>('[data-translation]'))node.textContent=tr(node.dataset.translation!)
 for(const node of document.querySelectorAll<HTMLElement>('[data-translation-label]'))node.setAttribute('aria-label',tr(node.dataset.translationLabel!))
}
document.addEventListener('language-change',refreshLanguage)
