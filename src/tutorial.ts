import './tutorial-step-animation'
import {recallTutorialRequired,closingTutorialPending} from './secondary-tutorials'
import {updateTutorialArrow} from './tutorial-arrow'
import {mains,electrical} from './electricity'
import {shopOpen,clockMinutes} from './day'
import {guestsInside} from './customer'
import {openingSignHit} from './restaurant'
import {ayranShelfIds,expectedContents} from './rules'
import {localized,currentLanguage} from './i18n'
import * as T from 'three'
import {scene} from './art'
import {controls,targets,furniturePreview,pcScreen} from './environment'
import {entered,furniture,ordered,shopReady} from './progression'
import {introSnapshot,introItemPosition} from './intro'
import {equipped,looseItems,flyingFurniture} from './inventory'
import {FurniturePackage,supplyBox,starterProducts,deliveryVisible} from './supply'
import {currentOrder,customerIndex,matches} from './orders'
import {player,deliveryX,deliveryZ,doors,insideShop} from './world'
import {tutorialKitchen} from './cooking'
import {advanceTutorial,tutorialServed,tutorialActive,tutorialStage,tutorialPurchased,tutorialStocked,tutorialMarkStocked,beginUnlockGuide,unlockGuideStep,unlockGuideProduct,unlockGuideAction} from './tutorial-state'
import {shopLevel} from './orders'

const panel=document.getElementById('tutorial')!
const title=document.getElementById('tutorialTitle')!
const tip=document.createElement('p');tip.style.cssText='font:inherit;font-size:.8em;line-height:1.45;margin:8px 0 0;color:#dccda9';tip.hidden=true;title.after(tip)
const stamp=document.getElementById('tutorialStamp')!
let stampTimer=0
document.addEventListener('tutorial-stamp',()=>{
 if(panel.hidden)return
 const rect=panel.getBoundingClientRect()
 stamp.style.setProperty('--stamp-x',`${rect.left+rect.width-28-innerWidth/2}px`)
 stamp.style.setProperty('--stamp-y',`${rect.top+rect.height-18-innerHeight/2}px`)
 stamp.hidden=false;stamp.classList.remove('stamp-run');void stamp.offsetWidth;stamp.classList.add('stamp-run')
 panel.classList.remove('step-arrive');void panel.offsetWidth;panel.classList.add('step-arrive')
 clearTimeout(stampTimer);stampTimer=window.setTimeout(()=>{stamp.hidden=true},820)
})
const highlightedFurniture=new Set<Parameters<typeof furniturePreview>[0]>()
const outlines:T.Box3Helper[]=[]
const markers=new T.Group()
scene.add(markers)
const yellow=new T.LineBasicMaterial({color:0xffdf3e,transparent:true,opacity:.8,depthTest:true})
let used=0,last=0,previous=''
const arrowGoal=new T.Box3(),arrowCenter=new T.Vector3()
let arrowDistance=Infinity
function highlight(bounds:T.Box3){
 if(bounds.isEmpty())return
 const center=bounds.getCenter(arrowCenter)
 const distance=(center.x-player.x)**2+(center.z-player.z)**2
 if(distance<arrowDistance){arrowDistance=distance;arrowGoal.copy(bounds)}
 let helper=outlines[used]
 if(!helper){
 helper=new T.Box3Helper(new T.Box3(),0xffdf3e);helper.material=yellow
 markers.add(helper);outlines.push(helper)
 }
 helper.box.copy(bounds).expandByScalar(.012);helper.visible=true;used++
}
function model(object:T.Object3D){if(object.visible){object.updateWorldMatrix(true,true);highlight(new T.Box3().setFromObject(object))}}
function mark(...ids:string[]){
 for(const id of ids){
  for(const target of [...controls,...targets])if(id===target.userData.id)model(target)
 }
}
function furnitureMark(id:Parameters<typeof furniturePreview>[0]){
 highlightedFurniture.add(id)
 const preview=furniturePreview(id)
 preview.root.visible=markers.visible
 const center=preview.bounds.getCenter(arrowCenter)
 const distance=(center.x-player.x)**2+(center.z-player.z)**2
 if(distance<arrowDistance){arrowDistance=distance;arrowGoal.copy(preview.bounds)}
}
function markComputer(){if(pcScreen)model(pcScreen)}
function spot(x:number,y:number,z:number,w:number,h:number,d:number){
 highlight(new T.Box3(new T.Vector3(x-w/2,y-h/2,z-d/2),new T.Vector3(x+w/2,y+h/2,z+d/2)))
}
function hud(name:string){
 const stage=tutorialStage(),value=stage+'|'+name+'|'+currentLanguage()
 tip.hidden=stage!=='bread'
 if(!tip.hidden)tip.textContent=currentLanguage()==='en'?
 'Blue lowers the heat, red raises it. More lit bars mean a hotter grill: the bread toasts faster, but also burns sooner. Close the lid and watch the timer.':
 'Blau senkt die Hitze, Rot erhöht sie. Mehr leuchtende Balken bedeuten mehr Hitze: Das Brot wird schneller fertig, verbrennt aber auch früher. Schließe den Grill und behalte den Timer im Blick.'
 if(previous!==value){previous=value;localized(title,name);panel.dataset.stage=stage}
}
const supplies=()=>starterProducts.filter(p=>!tutorialStocked(p.id))
function truckMarker(){spot(deliveryX,.75,deliveryZ,4,.12,2.1)}
function advance(){advanceTutorial()}
export function tutorialFrame(now:number,visible:boolean,showMarkers=true){
 beginUnlockGuide(shopLevel())
 const guide=unlockGuideStep()
 markers.visible=showMarkers
 const recallGuide=recallTutorialRequired()
 const closingGuide=closingTutorialPending()&&!tutorialActive()&&clockMinutes()>=1200
 panel.hidden=!visible||!tutorialActive()&&!guide&&!recallGuide&&!closingGuide
 if(panel.hidden){for(const id of highlightedFurniture)furniturePreview(id).root.visible=false;highlightedFurniture.clear();updateTutorialArrow(null,now);outlines.slice(0,used).forEach(o=>o.visible=false);last=0;used=0;return}
 if(recallGuide||closingGuide){
  for(const id of highlightedFurniture)furniturePreview(id).root.visible=false
  highlightedFurniture.clear();used=0;last=0;previous='';arrowGoal.makeEmpty();arrowDistance=Infinity
  tip.hidden=false;yellow.color.setHex(0xffdf3e);yellow.opacity=.65+.35*Math.sin(now*.006)**2
  const de=currentLanguage()==='de'
  panel.dataset.stage=recallGuide?'recall':'closing'
  if(recallGuide){
   title.textContent=de?'Hole verlorene Gegenstände zurück':'Recover your lost items'
   tip.textContent=de?'Ein Gegenstand liegt außerhalb des erreichbaren Bereichs. Drücke den roten Rückholknopf neben dem PC. Erst nach Benutzung des Knopfs geht diese Einführung weiter.':'An item landed outside the reachable area. Press the red recall button beside the PC. This guide ends once you use the button.'
   if(!mains()){
    tip.textContent=de?'Schalte zuerst den Hauptstrom ein. Drücke danach den roten Rückholknopf neben dem PC.':'Switch on the main power first, then press the red recall button beside the PC.'
    mark(electrical.open?'breaker3':'fuseCover')
   }else mark('recall')
  }else if(shopOpen()){
   title.textContent=de?'Feierabend: Schließe den Laden':'Closing time: close the shop'
   tip.textContent=de?'Es ist 20 Uhr. Drehe das Schild an der Eingangstür auf Geschlossen.':'It is 8 PM. Turn the entrance sign to Closed.'
   model(openingSignHit)
  }else if(electrical.breakers.slice(0,3).some(Boolean)&&mains()){
   title.textContent=de?'Schalte das Licht aus':'Switch off the lights'
   tip.textContent=de?'Öffne den Sicherungskasten und schalte die drei Lichtkreise aus.':'Open the fuse box and turn off the three lighting circuits.'
   if(!electrical.open)mark('fuseCover');else for(let i=0;i<3;i++)if(electrical.breakers[i])mark('breaker'+i)
  }else if(guestsInside()){
   title.textContent=de?'Warte auf die letzten Gäste':'Wait for the last customers'
   tip.textContent=de?'Sobald alle Gäste gegangen sind, kannst du im Schlafsack den nächsten Tag beginnen.':'Once all customers have left, use your sleeping bag to start the next day.'
  }else{
   title.textContent=de?'Schlafe bis zum nächsten Tag':'Sleep until the next day'
   tip.textContent=de?'Gehe zum Schlafsack im Hof. Dort siehst du die Tagesbilanz und startest die nächste Schicht.':'Use the sleeping bag in the yard to review your results and start the next shift.'
   mark('sleepBag')
  }
  outlines.slice(used).forEach(o=>o.visible=false)
  updateTutorialArrow(showMarkers?arrowGoal:null,now)
  return
 }
 for(const id of highlightedFurniture)furniturePreview(id).root.visible=showMarkers
 if(guide){highlightedFurniture.clear()
  arrowGoal.makeEmpty();arrowDistance=Infinity
  const product=unlockGuideProduct()
  hud(product==='ayran'&&guide>=4?['','','','','Kaufe Ayran','Hole die Ayranlieferung ab','Räume Ayran in den Kühlschrank'][guide]:['','Sieh nach, was neu ist','Öffne Bestellen',product==='durum'?'Öffne Lebensmittel':'Öffne Getränke',product==='durum'?'Finde Dürüm':product==='water'?'Finde Wasser':product==='cola'?'Finde Cola':'Finde Ayran'][guide])
  const color=guide===1?0x75ee83:0xffdf3e
  yellow.color.setHex(color)
  yellow.opacity=.65+.35*Math.sin(now*.006)**2
  used=0
  if(product==='ayran'&&guide>=5){
   const held=equipped()
   if(guide===5){
    if(supplyBox(held)&&held.productId==='ayran'&&held.quantity>0)unlockGuideAction('ayranCollected')
    else{for(const box of looseItems())if(supplyBox(box)&&box.productId==='ayran'&&box.quantity>0)model(box.model);if(deliveryVisible())truckMarker()}
   }else{
    const door=doors.find(d=>d.id==='drinks')!
    mark(...(door.t>.85?ayranShelfIds:['drinks']))
    if(!(supplyBox(held)&&held.productId==='ayran'))for(const box of looseItems())if(supplyBox(box)&&box.productId==='ayran'&&box.quantity>0)model(box.model)
   }
  }else markComputer()
  outlines.slice(used).forEach(o=>o.visible=false)
  updateTutorialArrow(showMarkers?arrowGoal:null,now)
  return
 }
 yellow.color.setHex(0xffdf3e)
 const pulse=.5+.5*Math.sin(now*.006)
 yellow.opacity=.45+.55*pulse
 if(last&&now-last<100){outlines.slice(0,used).forEach(o=>o.visible=true);updateTutorialArrow(showMarkers?arrowGoal:null,now);return}
 const dt=last?Math.min(.5,(now-last)/1000):0;last=now;used=0;highlightedFurniture.clear();arrowGoal.makeEmpty();arrowDistance=Infinity
 const k=tutorialKitchen(),held=equipped(),kind=held?.kind,stage=tutorialStage()
 const contents=k.dish?.recipe?.contents??[]
 const order=currentOrder(),wanted=order?expectedContents(order):[]
 const plateReady=k.board.some(it=>it.kind==='plate'||it.recipe?.base==='plate')
 const preparedTypes=k.prepared.map((n,i)=>n>0||contents.includes(i))
 const rawSlot=(type:number)=>k.freshTypes.indexOf(type)
 const panSlot=(type:number)=>k.panTypes.indexOf(type)
 const destination=(type:number)=>'food'+(panSlot(type)>=0?panSlot(type):k.panTypes.indexOf(-1))
 const has=(name:string)=>k.items.some(it=>it.kind===name)
 const itemMarks=(name:string,variant?:number)=>{for(const it of k.items)if(it.kind===name&&(variant===undefined||it.variant===variant)&&it!==held)model(it.model)}
 const boardSlot=(type:number)=>k.chopping.findIndex(it=>it?.variant===type)
 if(customerIndex()>0&&stage!=='wash')tutorialServed()
 switch(tutorialStage()){
 case 'enter':{
 const intro=introSnapshot()
 hud('Finde einen Weg in den Dönerladen')
 const item=introItemPosition()
 if(!intro.collected)spot(item.x,item.y+.14,item.z,.46,.32,.35)
 else if(!entered()&&!has('shopKey'))spot(item.x,item.y+.035,item.z,.2,.13,.13)
 else if(!entered()&&kind!=='shopKey')itemMarks('shopKey')
 if(intro.collected&&(has('shopKey')||entered()))mark('back')
 if(entered()&&insideShop(player.x,player.z)&&intro.collected)advance()
 break}
 case 'power':
 hud('Strom am Sicherungskasten einschalten')
 if(mains())advance()
 else mark(electrical.open?'breaker3':'fuseCover')
 break
 case 'openShop':
 hud('Laden \u00f6ffnen')
 if(shopOpen())advance()
 else model(openingSignHit)
 break
 case 'furniture':
 hud('Kaufe K\u00fcchen- und Gastraumausstattung');markComputer()
 if(held instanceof FurniturePackage)furnitureMark(held.furnitureId)
 if(furniture.every(f=>ordered(f.id)))advance()
 break
 case 'install':{
 for(const box of flyingFurniture())if(box instanceof FurniturePackage)furnitureMark(box.furnitureId)
 hud('Stelle M\u00f6bel und Deko an ihren Platz')
 if(held instanceof FurniturePackage)furnitureMark(held.furnitureId)
 else{
 for(const box of looseItems())if(box instanceof FurniturePackage)model(box.model)
 if(deliveryVisible())truckMarker()
 }
 if(shopReady())advance()
 break}
 case 'supplies':
 hud('Kaufe die benötigten Lebensmittel');markComputer()
 if(tutorialPurchased())advance()
 break
 case 'stock':{
 hud('Räume die Lieferung ein')
 for(const p of starterProducts)if(k.stocked[p.id]&&!k.items.some(it=>supplyBox(it)&&it.productId===p.id&&it.quantity))tutorialMarkStocked(p.id)
 const pending=supplies()
 if(supplyBox(held)){
 if(!held.quantity){mark('trash','trash1');break}
 const id=held.productId
 if(id==='bread')mark(...k.stock.flatMap((n,i)=>n<4?['bread'+i]:[]))
 else if(id==='spit')mark('spit')
 else if(id==='plates')mark('plate')
 else if(id==='paper')mark('paper')
 else if(id==='ayran')mark((doors.find(d=>d.id==='drinks')?.t??0)>.85?'ayran':'drinks')
 else if(id.startsWith('sauce'))mark('sauceRefill'+id.slice(5))
 else if(id.startsWith('fresh')){const type=Number(id.slice(5)),slot=rawSlot(type);mark('fresh'+(slot>=0?slot:k.freshTypes.indexOf(-1)))}
 break
 }
 if(!pending.length){advance();break}
 for(const box of looseItems())if(supplyBox(box)&&box.quantity&&pending.some(p=>p.id===box.productId))model(box.model)
 if(deliveryVisible())truckMarker()
 break}
 case 'bread':{
 hud('Röste ein Dönerbrot');mark('grillHeat0Up','grillHeat0Down','grillHeat1Up','grillHeat1Down')
 if(k.dish||has('toast')){advance();break}
 const grill=k.grills.findIndex(g=>g.occupied)
 if(grill>=0)mark('grill'+grill)
 else if(kind==='raw')mark(...k.grills.flatMap((g,i)=>!g.occupied?['grill'+i]:[]))
 else {mark(...k.stock.flatMap((n,i)=>n?['bread'+i]:[]));itemMarks('raw');if(kind==='burnt')mark('trash','trash1')}
 break}
 case 'plate':
 hud('Hole einen Teller');mark('plate')
 if(has('plate')||plateReady||k.dish)advance()
 break
 case 'placePlate':
 hud('Lege den Teller auf die Belegstation');mark('board')
 if(plateReady||k.dish)advance()
 break
 case 'placeBread':
 hud('Lege das Brot auf den Teller')
 if(k.dish)advance()
 else if(kind==='toast')mark('board')
 else if(has('toast'))itemMarks('toast')
 else if(kind==='raw')mark('grill0','grill1')
 else mark('bread0','bread1','grill0','grill1')
 break
 case 'meat':
 hud('Hole dir Fleisch')
 if(kind==='tool')mark('spit')
 else{for(const tool of k.tools)if(tool?.kind==='tool')model(tool.model);itemMarks('tool')}
 if(has('meat')||k.tools.some(it=>it?.kind==='meat')||contents.includes(5))advance()
 break
 case 'cut':{
 hud('Schneide Tomate und Salat')
 const type=wanted.filter(i=>i<5).find(i=>!preparedTypes[i])
 if(type===undefined){advance();break}
 const boardIndex=boardSlot(type),onBoard=k.chopping[boardIndex]
 if(kind==='sliced'&&held!.variant===type)mark(destination(type))
 else if(onBoard?.kind==='sliced')model(onBoard.model)
 else if(k.items.some(it=>it.kind==='sliced'&&it.variant===type))itemMarks('sliced',type)
 else if(onBoard?.kind==='fresh'){
 if(k.knifeHome)model(k.knifeHome.model)
 }else if(kind==='fresh'&&held!.variant===type){
 const free=k.chopping.findIndex(it=>!it)
 if(free>=0)mark('chop'+free)
 else for(const it of k.chopping)if(it?.kind==='sliced')model(it.model)
 }else if(k.items.some(it=>it.kind==='fresh'&&it.variant===type))itemMarks('fresh',type)
 else mark('fresh'+rawSlot(type))
 break}
 case 'sauce':{
 hud('Fülle die Knoblauchsoße auf')
 if(k.sauces[0]>0||contents.includes(6)){advance();break}
 if(kind==='sauce'&&held!.variant===6)mark('sauceRefill0')
 else if(k.utensils[6].visible)model(k.utensils[6])
 else itemMarks('sauce',6)
 break}
 case 'top':{
 hud('Belege den Döner nach Kundenwunsch')
 if(k.dish&&matches(contents,false)){advance();break}
 const missing=wanted.filter(i=>!contents.includes(i))
 if(kind==='tool'&&missing.includes(5))mark('spit')
 else if(kind==='meat'&&missing.includes(5)||kind==='sauce'&&missing.includes(held!.variant))mark('board')
 else for(const i of missing){
 if(i===5){if(k.tools.some(it=>it?.kind==='meat'))k.tools.filter(it=>it?.kind==='meat').forEach(it=>model(it!.model));else{itemMarks('meat');itemMarks('tool');mark('tool','tool2','toolBoard','spit')}}
 else if(i<5){const slot=panSlot(i);if(slot>=0)model(k.utensils[slot])}
 else if(k.utensils[i].visible)model(k.utensils[i]);else itemMarks('sauce',i)
 }
 break}
 case 'wrap':
 hud('Wickle den Döner ein');mark(kind==='paper'?'board':'paper')
 if(k.dish?.recipe?.wrapped)advance()
 break
 case 'serve':
 hud('Bringe den Döner zur Ausgabe')
 if(kind==='meal')mark('pass');else{mark('board');itemMarks('meal')}
 if(k.pass)advance()
 break
 case 'bell':
 hud('Drücke die Klingel');mark(k.pass?'bell':'pass')
 if(!k.pass)mark('board')
 break
 case 'wash':
 if(k.eating){hud('Warte, bis der Gast fertig ist');break}
 hud(kind==='dirtyPlate'||k.dirtyPlates?'Spüle den dreckigen Teller':'Hole den dreckigen Teller vom Tisch')
 if(kind==='dirtyPlate')mark('tap')
 else if(k.dirtyPass)model(k.dirtyPass.model)
 else if(k.dirtyPlates)mark('dirtyStack')
 else itemMarks('dirtyPlate')
 break
 }
 outlines.slice(used).forEach(o=>o.visible=false)
 updateTutorialArrow(showMarkers?arrowGoal:null,now,tutorialStage()==='enter'&&entered()&&!insideShop(player.x,player.z))
}

