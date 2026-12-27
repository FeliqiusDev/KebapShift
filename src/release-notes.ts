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
    ['Gäste und LieferAli','Wechselnde Rezepte mit Soßen, Extras und Ayran, eine animierte Kasse und Countdown-Ringe. Gäste essen am Tisch oder holen ihre Bestellung ab. Schnelle Abgaben bringen Trinkgeld.'],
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
    ['Customers and LieferAli','Varied orders with sauces, extras and ayran, an animated register and countdown rings. Customers dine in or collect their order. Fast service earns tips.'],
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
    ['Level 10 und Ali','Ab Level 10 sind D\u00fcr\u00fcm-Bestellungen verf\u00fcgbar. Danach kommt Ali als n\u00e4chster neu eintreffender Gast; bereits zugewiesene G\u00e4ste bleiben unver\u00e4ndert.'],
    ['Bestellmonitor','Die Zutaten stehen als klare Checkliste auf dem Monitor. Die kleinen Zutatenbilder sind entfernt; das bestellte Gericht und Ayran bleiben als Vorschau sichtbar.']
   ],
   en:[
    ['Durum','Durum flatbreads can be grilled on the lowered plate, filled and wrapped with their own rolling animation.'],
    ['Level 10 and Ali','Durum orders unlock at level 10. After reaching the level, Ali is the next newly arriving customer; customers already assigned keep their orders.'],
    ['Order display','Ingredients remain a clear checklist on the monitor. Small ingredient pictures are removed while the ordered meal and ayran previews remain.']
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
