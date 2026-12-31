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
    ['Markierungen und Unstuck','3D-Tutorialziele zeigen wieder gelbe Umrisse. Bei anhaltender Überschneidung mit Möbeln oder Wänden sucht das Spiel einen freien Platz in der Nähe.'],
    ['Spectator Mode','Das Flugtempo lässt sich mit dem Mausrad zwischen 0,1× und 8× einstellen.']
   ],
   en:[
    ['Durum and water','Durum flatbreads and water can be ordered at level 10. Grill, fill and roll a durum, and store and serve water from the fridge.'],
    ['Recipe book','The book on the counter shows products, prices and unlock levels using in-game artwork. New recipes appear as you level up.'],
    ['Kitchen and orders','Add extra portions as needed. Ingredient labels and meat knobs mark missing portions. The order monitor shows an ingredient checklist.'],
    ['Tutorial','The floor arrow turns more smoothly and stays visible during short route recalculations. The computer screen and open staff entrance are more precise targets.'],
    ['Markers and unstuck','3D tutorial targets use yellow outlines again. The game searches for a nearby free position when the player remains inside furniture or a wall.'],
    ['Spectator Mode','Adjust flight speed with the mouse wheel from 0.1× to 8×.']
   ]
  }
 },
 {
  version:'1.0.3',
  title:{de:'Vom Lieferhof bis zur Spüle',en:'From the Loading Bay to the Sink'},
  notes:{
   de:[
    ['KS Delivery','Der neue Lieferwagen trägt auf beiden Seiten das KS-Logo und den Delivery-Schriftzug in Pixelschrift. Die Motorhaube ist flacher. Durch die Scheiben siehst du den Fahrer hinter dem Lenkrad und den Beifahrersitz.'],
    ['Laderaum und Heckklappe','Über die heruntergeklappte Rampe erreichst du den Laderaum mit Zurrschienen und zwei kaltweißen Deckenleuchten. Die Lichtkegel bleiben im Laderaum. Die Kollisionsflächen passen jetzt zur neuen Karosserie.'],
    ['Neue Spüle','Die Edelstahlspüle hat ein einzelnes Becken mit Federbrause, einen offenen Rahmen und einen gebogenen Abfluss. Am Rohr bilden sich gelegentlich blaue Tropfen, die auf den Fliesen verspritzen und eine kleine Pfütze hinterlassen. Sie schrumpft und verblasst nach kurzer Zeit.'],
    ['Teller und Vorräte','Im roten Gestell ist Platz für zehn schmutzige Teller, im grünen für zehn saubere. Metallbügel halten die Teller aufrecht. Auf der offenen Gitterablage darunter kannst du zwei Stapel mit je zehn sauberen Tellern direkt aus Kartons auffüllen oder einzelne Teller entnehmen und zurücklegen.'],
    ['Abwasch','Die Hände greifen zum Seifenspender, schrubben den Teller mit dem Schwamm und trocknen ihn nach dem Klarspülen mit dem Tuch ab. Schaum bildet sich beim Schrubben. Beim Abspülen spritzt Wasser vom Teller.'],
    ['Ältere Spielstände','Überzählige saubere Teller wandern beim Laden auf die untere Ablage. Ist das rote Gestell voll, findest du die übrigen schmutzigen Teller im Trockenlager.']
   ],
   en:[
    ['KS Delivery','The new truck sports the KS logo and pixel lettering on both sides. A lower hood and clear windows give you a view of the driver behind the wheel and the passenger seat.'],
    ['Cargo bay and tailgate','Lower the tailgate to reveal a ribbed interior with tie-down rails and two cool white ceiling lights. The beams stay inside the cargo bay. Collision shapes now match the new truck body.'],
    ['New sink','The stainless steel sink has a single basin, a spring-neck sprayer and an open frame with a curved drainpipe. Blue drops occasionally splash onto the tiles and leave a small puddle that shrinks and fades away.'],
    ['Plate storage','The red rack holds ten dirty plates and the green rack holds ten clean ones. Wire dividers keep each plate upright. The open shelf below holds two stacks of ten clean plates each. Stock them straight from a box or take and return individual plates.'],
    ['Washing up','Your hands reach for the soap dispenser, scrub the plate with a sponge and dry it with a towel after rinsing. Foam builds up as you scrub and water splashes off the plate as you rinse.'],
    ['Older saves','Extra clean plates move to the lower shelf when you load a save. If the red rack fills up, you can find the remaining dirty plates on the dry storage shelf.']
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
