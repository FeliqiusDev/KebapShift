import type {Language} from './i18n'

type Release = {
 version:string
 title:Record<Language,string>
 notes:Record<Language,readonly (readonly [string,string])[]>
}

// Keep older entries. Add a new version at the end and extend the current entry when requested.
const releases:readonly Release[]=[
 {
  version:'1.0',
  title:{de:'Die erste Schicht',en:'The First Shift'},
  notes:{
   de:[
    ['Vom Schlüssel zur ersten Bestellung','Das Intro und das Tutorial führen vom ersten Betreten des Ladens über den Möbelaufbau bis zur ersten servierten Bestellung.'],
    ['Dönerküche','Fleisch vom rotierenden Spieß schneiden, Brot toasten, Gemüse vorbereiten, Soßen auffüllen und Döner in Papier einwickeln. Danach Teller spülen und Müll entsorgen.'],
    ['Gäste und Lieferdienst','Wechselnde Rezepte mit Soßen, Extras und Ayran, eine animierte Kasse und Countdown-Ringe. Gäste essen am Tisch oder holen ihre Bestellung ab. Schnelle Abgaben bringen Trinkgeld.'],
    ['XP und Level','Korrekt bediente Gäste bringen XP. Geldscheine, goldene Trinkgeldscheine und XP-Orbs fliegen bei der Auszahlung zu den Anzeigen.'],
    ['Schichten und Spielstände','Laden öffnen, Sicherungen schalten und nach Feierabend die Tagesbilanz ansehen. Manuelles Speichern und Autosave halten den Fortschritt über einen Wiederherstellungscode fest.'],
    ['Kebab OS und Lieferungen','Möbel und Vorräte am Laden-PC bestellen, LKW-Lieferungen im Hof abholen und die Kartons an den Stationen einräumen.'],
    ['Laden und Umgebung','Gerahmte Originalposter, Wald und Nebel an der Hofzufahrt, Straßenverkehr, volumetrische Lichter und ein Tag-Nacht-Himmel mit ziehenden Pixelwolken.'],
    ['Radio und Lautstärke','Ein Retro-Radio auf dem Getränkekühlschrank spielt einen eigens erzeugten Jazz-Loop. Radiomusik und Soundeffekte haben getrennte Regler.'],
    ['Figur und Steuerung','Outfits und detaillierte Gesichtsanpassung, Emotes, Hotbar und Wurfphysik. Steuerung mit Maus und Tastatur oder per Touch auf Smartphone und Tablet.']
   ],
   en:[
    ['From the keys to your first order','The intro and tutorial take you from opening the shop and installing equipment to serving your first customer.'],
    ['Kebab kitchen','Slice meat off the rotating spit, toast bread, prep vegetables, refill sauces and wrap kebabs in paper. Wash up and take out the trash after serving.'],
    ['Customers and delivery','Varied orders with sauces, extras and ayran, an animated register and countdown rings. Customers dine in or collect their order. Fast service earns tips.'],
    ['XP and levels','Earn XP for correct orders. Pixel bills, golden tip bills and XP orbs fly to their counters at payout.'],
    ['Shifts and saves','Open the shop, flip the breakers and review your results at closing time. Manual saves and autosave keep your progress under a recovery code.'],
    ['Kebab OS and deliveries','Order equipment and supplies on the shop computer, collect truck deliveries in the yard and stock the kitchen from the cartons.'],
    ['Shop and surroundings','Framed original posters, forest and fog along the access road, street traffic, volumetric lighting and a day-night sky with drifting pixel clouds.'],
    ['Radio and volume','The retro radio on the drinks fridge plays an original jazz loop. Radio music and sound effects have separate volume controls.'],
    ['Character and controls','Outfits and detailed appearance options, emotes, a hotbar and throwing physics. Play with mouse and keyboard or use touch controls on phones and tablets.']
   ]
  }
 },
 {
  version:'1.0.1',
  title:{de:'D\u00fcr\u00fcm und Level 10',en:'Durum and Level 10'},
  notes:{
   de:[
    ['D\u00fcr\u00fcm','D\u00fcr\u00fcm-Fladen werden auf der abgesenkten Grillplatte gebraten, belegt und mit einer eigenen Rollanimation eingewickelt.'],
    ['Bestellmonitor','Die Zutaten stehen als klare Checkliste auf dem Monitor. Die kleinen Zutatenbilder sind entfernt; das bestellte Gericht und Ayran bleiben als Vorschau sichtbar.']
   ],
   en:[
    ['Durum','Durum flatbreads can be grilled on the lowered plate, filled and wrapped with their own rolling animation.'],
    ['Order display','Ingredients remain a clear checklist on the monitor. Small ingredient pictures are removed while the ordered meal and ayran previews remain.']
   ]
  }
 },
 {
  version:'1.0.2',
  title:{de:'Feinschliff im Laden',en:'Shop Improvements'},
  notes:{
   de:[
    ['Dürüm und Wasser','Ab Level 10 lassen sich Dürüm-Fladen und Wasser bestellen. Dürüm wird auf der Grillplatte gebraten, belegt und eingerollt. Wasser kann im Kühlschrank gelagert und serviert werden.'],
    ['Rezeptbuch','Das Buch auf dem Tresen zeigt Produkte, Preise und Freischaltstufen mit Spielgrafiken. Neue Rezepte erscheinen beim Levelaufstieg.'],
    ['Küche und Bestellungen','Extras lassen sich portionsweise ergänzen. Zutatenlabels und Fleischknöpfe markieren noch fehlende Portionen. Der Bestellmonitor zeigt die Zutaten als Checkliste.'],
    ['Tutorial','Der Bodenpfeil dreht sanfter und bleibt bei kurzen Routenberechnungen sichtbar. Der PC-Bildschirm und der offene Personaleingang dienen als genauere Ziele.'],
    ['Markierungen und Unstuck','3D-Tutorialziele zeigen wieder gelbe Umrisse. Bei anhaltender Überschneidung mit Möbeln oder Wänden sucht das Spiel einen freien Platz in der Nähe.']
   ],
   en:[
    ['Durum and water','Durum flatbreads and water can be ordered at level 10. Grill, fill and roll a durum, and store and serve water from the fridge.'],
    ['Recipe book','The book on the counter shows products, prices and unlock levels using in-game artwork. New recipes appear as you level up.'],
    ['Kitchen and orders','Add extra portions as needed. Ingredient labels and meat knobs mark missing portions. The order monitor shows an ingredient checklist.'],
    ['Tutorial','The floor arrow turns more smoothly and stays visible during short route recalculations. The computer screen and open staff entrance are more precise targets.'],
    ['Markers and unstuck','3D tutorial targets use yellow outlines again. The game searches for a nearby free position when the player remains inside furniture or a wall.']
   ]
  }
 },
 {
  version:'1.0.3',
  title:{de:'Frischer Schnitt und neue Ausstattung',en:'Fresh Cuts and New Equipment'},
  notes:{
   de:[
    ['Küche','Sechs neue Gemüsemodelle mit eigenen Schneideanimationen. Die Thekenfächer leeren sich lagenweise, und Döner und Dürüm haben eine kompaktere Füllung.'],
    ['Speisekarte','Pommes als Hauptgericht oder Beilage ab Level 25. Wasser ist ab Level 5 und Cola ab Level 20 verfügbar. Das 3D-Rezeptbuch sortiert Gerichte nach Freischaltlevel.'],
    ['Spüle','Neue Edelstahlspüle mit Tellerständern und offener Reserveablage. Spülen, Schrubben und Abtrocknen haben eigene Animationen.'],
    ['Laden und Lieferungen','Neuer KS-Lieferwagen mit beleuchtetem Laderaum und verbesserter Lieferwarteschlange. Im Tutorial werden Küche und Gastraum in zwei Lieferungen eingerichtet.'],
    ['Laden-PC und Kebab OS','Neuer PC und übersichtlicherer Einkauf mit kurzen Bestellbestätigungen. Der Reiter für kommende Laden-Upgrades öffnet ab Level 15.'],
    ['Gäste und Trinkgeld','Das Gästeaufkommen wächst mit dem Ladenlevel. Essen und Trinken sind ausführlicher animiert, und schneller Service bringt mehr Trinkgeld.'],
    ['Laden-Design','Neues KS-Panorama an der Fassade sowie überarbeitete Strom- und Lichtschalter.'],
    ['HUD und Menüs','Der Ladenstatus steht neben der Uhr. Geldscheine und XP-Orbs lösen getrennte Impulse aus. Im Einstellungsmenü werden die übrigen Menübuttons korrekt ausgeblendet.']
   ],
   en:[
    ['Kitchen','All six vegetables have new models and distinct chopping animations. Ingredient trays empty layer by layer, and kebabs and durum wraps have more compact fillings.'],
    ['Menu','Fries unlock at level 25 as a side or on their own. Water unlocks at level 5 and cola at level 20. The 3D recipe book sorts dishes by unlock level.'],
    ['Sink','New stainless steel sink with plate racks and open reserve storage. Rinsing, scrubbing and drying have their own animations.'],
    ['Shop and deliveries','New KS delivery truck with a lit cargo bay and improved delivery queue. The tutorial now equips the kitchen and dining room in two deliveries.'],
    ['Shop computer and Kebab OS','New computer and a clearer shop layout with brief order confirmations. The upcoming store upgrades tab unlocks at level 15.'],
    ['Customers and tips','Customer traffic grows with the shop level. Diners have more detailed eating and drinking animations, and faster service earns larger tips.'],
    ['Shop design','New KS storefront panorama and updated breaker panel and light switches.'],
    ['HUD and menus','The shop status sits beside the clock. Bills and XP orbs trigger separate pulses. The menu buttons now hide correctly when settings are open.']
   ]
  }
 },
 {
  version:'1.0.4',
  title:{de:'Heißes Öl und frische Bons',en:'Hot Oil and Fresh Receipts'},
  notes:{
   de:[
    ['Frittieren','Beide Körbe lassen sich getrennt absenken und anheben. Die Garzeit läuft nur im Öl. Eigene Anzeigen zeigen den Fortschritt, und beim Frittieren steigen Blasen und Dampf auf. Verbrannte Pommes kannst du entnehmen und wegwerfen.'],
    ['Pommes und Vorräte','Neue Modelle für Pommes und KS-Tüte. Beim Befüllen wird die Tüte geöffnet und in den Korb geleert. Ungeöffnete Tüten lassen sich zurück in die Kühlung legen. Das Rezeptbuch zeigt das neue Gericht mit einer kurzen Anleitung.'],
    ['Kasse und Kartenterminal','Neue Doppeldisplay-Kasse mit größeren Gerichtsbildern. Die Kasse nennt bei einer abgelehnten Bestellung den Grund. Bei Annahme druckt das Kartenterminal einen KS-Bon.'],
    ['Belegstation','Tiefer eingelassene Gemüsefächer mit dichterer Füllung. Fleisch behält beim Ablegen seine Textur. Soßenbehälter und Flaschen sind durchsichtig, und die Nachfüll- und Dosieranimationen passen zu den neuen Modellen.'],
    ['Laden und Lieferhof','Neuer Schreibtisch für den Laden-PC, eine überarbeitete Mitarbeitertür und gleichmäßige Zaunmaschen an der Hofzufahrt. Vorräte heben sich beim Anvisieren sanft an.']
   ],
   en:[
    ['Frying','Lower and lift each basket independently. The timers run only while the baskets are in the oil. Each basket shows its own progress, with bubbles and steam as the fries cook. Burnt fries can be picked up and thrown away.'],
    ['Fries and stock','New fries and KS bag models. Open and empty the bag into the basket when loading it. Unopened bags can go back into cold storage. The recipe book shows the new dish and brief cooking instructions.'],
    ['Register and card terminal','A new dual-screen register shows larger meal previews. When an order is rejected, the register explains why. The card terminal prints a KS receipt when an order is accepted.'],
    ['Prep counter','Recessed vegetable trays hold denser layers of ingredients. Meat keeps its texture when it goes onto the bread. Clear sauce dispensers and bottles have matching refill and pouring animations.'],
    ['Shop and delivery yard','A new desk for the shop computer, an updated staff door and even mesh along the delivery entrance. Stock gently lifts when you aim at it.']
   ]
  }
 },
 {
  version:'1.0.5',
  title:{de:'Spülmaschine und Mixer',en:'Dishwasher and Blender'},
  notes:{
   de:[
    ['Laden-Upgrades ab Level 15','Bestelle die neuen Geräte in Kebab OS am Laden-PC. Der LKW bringt die Pakete in den Hof. Der Umriss zeigt dir, wo du sie aufstellen kannst.'],
    ['Spülmaschine für 1.000 $','Räume bis zu zehn schmutzige Teller ein und schließe die Klappe. Der Spülgang dauert bei jeder Beladung 20 Sekunden. Ein Balken zeigt den Fortschritt. Der Fertigton wiederholt sich, bis du die Tür öffnest.'],
    ['Mixer für 500 $','Der Mixer steht links auf dem Schneidebrett. Gib rohes Gemüse hinein und nimm es rechts unter der Rutsche wieder vom Brett. Jede Zutat braucht 1,6 Sekunden. Vorne bleiben alle drei Schneideplätze frei.']
   ],
   en:[
    ['Shop upgrades at level 15','Order the new appliances in Kebab OS on the shop computer. The truck delivers the packages to the yard. Follow the outlines to install each appliance.'],
    ['Dishwasher for $1,000','Load up to ten dirty plates and close the door. Every cycle takes 20 seconds, regardless of the load. A progress bar shows how much time is left. The chime repeats until you open the door.'],
    ['Blender for $500','The blender sits on the left edge of the cutting board. Feed in raw vegetables and pick up the slices from the board under the chute on the right. Each vegetable takes 1.6 seconds. All three cutting spots stay free at the front.']
   ]
  }
 }
]

export const currentVersion=releases[releases.length-1].version

export function releaseHistory(language:Language){
 return releases.slice().reverse().map(release=>{
  const entry=document.createElement('article')
  entry.className='release-entry'
  const version=document.createElement('h3')
  version.textContent='Version '+release.version
  const name=document.createElement('h4')
  name.textContent=release.title[language]
  const list=document.createElement('ul')
  for(const [heading,body] of release.notes[language]){
   const item=document.createElement('li'),label=document.createElement('b')
   label.textContent=heading
   item.append(label,' – '+body)
   list.append(item)
  }
  entry.append(version,name,list)
  return entry
 })
}
