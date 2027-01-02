import {tutorialInteractionAllowed} from './tutorial-permissions'
import {beginBreakerFlip,breakerAngle,breakerFlipActive,breakerFlipFrame,cancelBreakerFlip} from './breaker-animation'
import {flyingFurniture} from './inventory'
import {powerDisplays} from './art'
import {ingredientMarkers,freshMarkers,props as kitchenProps} from './environment'
import {developerContent} from './developer-content'
import {radioUse,radioFrame,resetRadio} from './radio'
import {electrical,mains,supplied,spitPowered,circuits,panelZ} from './electricity'
import {daylightFrame,dimDownlight,scene} from './art'
import {spitBody,fuseCover,breakerKeys,breakerIndicators,electricLoads,pcScreen,spitHeating} from './environment'
import {tr} from './i18n'
import {resetTutorial} from './tutorial-state'
import {aimShelf,clearShelfFocus,extractUnit,cancelPanSelection,cook,itemInfo,mealFrame,resetMeal,useLoose,canWash,startWash,washActive,kitchenBusy,strikeGuest,assignedPanHint,unpoweredSpitHint} from './cooking'
import * as T from 'three'
import {controls,targets,stream,props,switches,ceiling,tubes,clockHands} from './environment'
import {doors,interact,player,insideShop,staffDoorClosing} from './world'
import {trace,place,canPlace,equipped,looseItem,take} from './inventory'
import {waterFrame} from './water'
import {guestTarget} from './customer'
import {slide} from './audio'
import {sinkDrip} from './sink'
import {owned,entered,stationAvailable,installFurniture} from './progression'
import {caseTarget,collectCase,keyTarget,collectKey,beginEntrance,entranceActive,hideIntroPrompt,resetIntro} from './intro'
import {updateFurniture,furniturePreview,furnitureBounds,hideFurniturePreviews} from './environment'
import {indexSurfaces} from './inventory'
import {supplyBox,openPackage,FurniturePackage} from './supply'

import {openComputer,computerHint,resetShop} from './computer'
import {handoff} from './layout'
import {beginSleep,clockMinutes,restoreDay,shopOpen,sleepHint,toggleShop} from './day'
import {guestsInside} from './customer'
import {exteriorLightFrame,openingSignHit,shopSignFrame} from './restaurant'
import {resetArrival} from './arrival-notice'
import {yardOilTarget,yardRegularTarget} from './yard-regular'
import {openRecipeBook} from './recipe-book'

const ray=new T.Raycaster()
ray.far=2.16
const stackRay=new T.Raycaster()
stackRay.far=handoff.reach
const center=new T.Vector2()
let focus='',passiveItem=''
export function hoverInfo(){
 if(hint==='Sack entnehmen')return tr(hint)
 if(hint===assignedPanHint||hint===unpoweredSpitHint)return tr(hint)
 if(focus==='shopSign'||focus==='sleepBag')return tr(focus==='shopSign'?'Ladenschild':'Schlafsack')+' · '+tr(hint)
 if(focus==='fuseCover')return tr('Sicherungskasten')+' · '+tr(electrical.open?'Schließen':'Öffnen')
 if(focus.startsWith('breaker')){
  const i=Number(focus.slice(7))
  return tr(circuits[i])+' · '+tr(electrical.breakers[i]?'An':'Aus')
 }
 if(focus==='noPower')return tr('Kein Strom')
 if(focus.startsWith('light')){
  const zone=zones[Number(focus.slice(5))]
  return tr(circuits[zone])+' · '+tr(!supplied(zone)?'Sicherung aus':power[zone]?'An':'Aus')
 }
 if(focus==='bell')return tr(cook('bell'))
 if(developerContent&&focus==='yardOil')return tr(cook('yardOil'))
 if(developerContent&&focus==='mysteryBottle')return itemInfo(focus)
 const id=passiveItem||focus
 if(id==='outdoorTrash')return tr('Müllcontainer')+' · '+tr(hint)
 if(/^trash[12]?$/.test(id)){
  if(hint&&hint!=='Müll voll · Sack entnehmen'&&!hint.endsWith(' entsorgen'))return tr('Mülleimer')+' · '+tr(hint)
  const action=hint==='Müll voll · Sack entnehmen'?hint:'Wegwerfen'
  return tr('Mülleimer')+' · '+tr('Linksklick')+' · '+tr(action)
 }
 const info=itemInfo(id)
 if(info)return info
 const name=stationName(id)
 if(name)return tr(name)+(focus&&hint&&!passiveItem?' · '+tr('Linksklick')+' · '+tr(hint):'')
 return ''
}
let hint=''
const stationNames:Record<string,string>={
 trash:'Mülleimer',outdoorTrash:'Müllcontainer',tap:'Spülbecken',...(developerContent?{yardRegular:'T'}:{}),
 cold:'Kühlschrank',drinks:'Getränkekühlschrank',recall:'Rückholknopf',computer:'Kebab OS',radio:'Radio',
 spitRack:'Spießhalter',supplyShelf:'Trockenlager',coldShelf:'Kühlschrank',woodShelf:'Holzregal',dirtyStack:'Schmutzige Teller',
 chop:'Schneidebrett',board:'Belegbrett',pass:'Döner',friesPass:'Pommes',fry:'Fritteuse',drinkPass:'Ayran',grill:'Grill'
}
const stationName=(id:string)=>stationNames[id.replace(/_\d+$/,'').replace(/\d+$/,'')]
const names:Record<string,string>={tap:'Spülbecken',light:'Licht'}
function reachableGuest(){
 const kind=equipped()?.kind
 if(kind==='knife')return guestTarget(ray.ray)
 if(kind==='tool'||kind==='meat')return guestTarget(ray.ray,1.65,false,true)
 return null
}
export type InteractionIcon='grab'|'place'|'use'|''
export function interactionIcon(label:string):InteractionIcon{
 if(!label||!focus)return ''
 if(label==='Sack entnehmen')return 'grab'
 if(focus==='introCase')return 'use'
 if(focus==='introKey')return 'grab'
 if(doors.some(door=>door.id===focus))return 'use'
 if(focus==='outdoorTrash')return 'use'
 if(label===assignedPanHint||label===unpoweredSpitHint)return ''
 if(focus.startsWith('loose')&&supplyBox(looseItem(focus))&&label.includes('Hotbar voll'))return 'use'
 if(/Alle drei Slots leeren|Zutat bereits vorhanden|Hotbar voll|Fach voll|Vorrat voll|Brett voll|Freier Soßenplatz|behälter leer|aufgebraucht|Bereits entnommen|Spieß leer|Spieß noch nicht leer|Schicht fertig|Platz belegt|Haken belegt|Andere Zutat|nicht bestellt|wird abgeholt|wird benutzt|zuerst|erst schneiden|Tür öffnen|Kühlschrank öffnen|Regalplatz belegt|Flasche voll|Messer wird|voll ·|belegt|leer ·|Papier aufgebraucht/i.test(label)&&!label.includes('Sack entnehmen'))return ''
 if(/nehmen|entnehmen|aufnehmen|holen/.test(label)&&focus!=='recall')return 'grab'
 if(focus==='place'||focus==='putAway'||/ablegen|abstellen|einräumen|zurücklegen|zurückstellen|auflegen|aufhängen|aufs Brett|tauschen|auffüllen|ins Regal|auf Teller|einwerfen/.test(label))return 'place'
 return 'use'
}
// Apply the room boundary before carton placement and normal interactions.
function reachableStockTarget(id:string,z:number){
 if(/^(supplyShelf|woodShelf|coldShelf|fresh)/.test(id))return z>3.5
 if(/^bread[0-3]$/.test(id))return z<3.5
 return true
}
function tutorialAllows(id:string){return tutorialInteractionAllowed(id,equipped(),id.startsWith('loose')?looseItem(id):null)}
export function tryReadRecipeBook(){
 if(focus!=='recipeBook'||!tutorialAllows(focus))return false
 openRecipeBook();return true
}
export function aim(cam:T.PerspectiveCamera){
 clearShelfFocus()
 const label=aimTarget(cam)
 if(focus&&!tutorialAllows(focus)){focus='';hint='';passiveItem='';return ''}
 return label
}
function aimTarget(cam:T.PerspectiveCamera){
 passiveItem='';hint=''
 ray.setFromCamera(center,cam)
 hideFurniturePreviews()
 for(const box of flyingFurniture())if(box instanceof FurniturePackage)furniturePreview(box.furnitureId).root.visible=true
 const held=equipped()
 const yardHit=developerContent?yardRegularTarget(ray.ray,ray.far):undefined
 const oilHit=developerContent&&held?.kind==='mysteryBottle'?yardOilTarget(ray.ray,ray.far):undefined
 const yardTrace=yardHit===undefined&&oilHit===undefined?undefined:trace(ray,false,true)
 if(oilHit!==undefined&&yardTrace&&oilHit<=yardTrace.obstruction+.035&&(!yardTrace.id||oilHit<yardTrace.distance)){
  focus='yardOil';return cook('yardOil')
 }
 if(yardHit!==undefined&&yardTrace&&yardHit<=yardTrace.obstruction+.035&&(!yardTrace.id||yardHit<yardTrace.distance)){
  focus='';passiveItem='yardRegular';return ''
 }
 const hits=ray.intersectObjects([...targets,...controls,openingSignHit],false)
  .filter(hit=>reachableStockTarget(hit.object.userData.id,player.z))
 if(held instanceof FurniturePackage){
 focus=''
 const fridge=aimFridge(hits)
 if(fridge)return fridge
 const doorHit=hits.find(hit=>hit.object.userData.id==='back')
 if(entered()&&doorHit){
  const door=doors.find(d=>d.id==='back')!
  if(staffDoorClosing(door))return ''
  focus='back';return door.open?'Personaltür schließen':'Personaltür öffnen'
 }
 const preview=furniturePreview(held.furnitureId);preview.root.visible=true
 const point=ray.ray.intersectBox(preview.bounds,new T.Vector3())
 if(entered()&&point&&(point.z-3.5)*(player.z-3.5)>=0&&point.distanceTo(ray.ray.origin)<3.0&&insideShop(player.x,player.z)){
 if(held.furnitureId==='mixer'&&!owned('veg'))return 'Schneidebrett fehlt'
 const near=preview.bounds.clone().expandByScalar(.20);if(!near.containsPoint(new T.Vector3(player.x,.9,player.z))){focus='installFurniture';return 'Möbel ablegen'}
 }
  const object=trace(ray)
  if(object.id&&canPlace()&&insideShop(player.x,player.z)){focus='place';return held.label+' frei ablegen'}
 return ''
 }
 const object=yardTrace??trace(ray,entered()&&insideShop(player.x,player.z))
 // A ray entering the edge of the station box can meet a neighbouring grill
 // before the box face, especially when standing close on either side.
 if(held?.kind==='tool'&&entered()&&insideShop(player.x,player.z)&&stationAvailable('spit')&&spitBody.visible){
  const meat=ray.intersectObject(spitBody,true)[0]
  if(meat&&meat.distance<=object.obstruction+.035&&(!object.id||meat.distance<object.distance)){
   focus='spit';hint=cook(focus);return hint
  }
 }
 focus=''
 if(keyTarget(ray.ray)){focus='introKey';return 'Schlüssel nehmen'}
 if(caseTarget(ray.ray)){focus='introCase';return 'Koffer öffnen'}
 const dayHit=hits.find(hit=>hit.object.userData.id==='shopSign'&&insideShop(player.x,player.z)||
  hit.object.userData.id==='sleepBag'&&player.z>7.7)
 if(dayHit&&entered()&&(!object.id||dayHit.distance<object.distance)){
  focus=dayHit.object.userData.id
  hint=focus==='shopSign'?(shopOpen()?'Laden schließen':'Laden öffnen'):sleepHint(guestsInside())
  return hint
 }
 const knifeHit=hits.find(hit=>hit.object.userData.id==='knifeRack')
 if(knifeHit&&entered()&&stationAvailable('knifeRack')&&player.z<3.5&&(!object.id||knifeHit.distance<object.distance)){
  const label=cook('knifeRack')
  if(label){focus='knifeRack';return label}
 }
 const guest=reachableGuest()
 if(guest&&(!object.id||guest.distance<object.distance)){
 const label=strikeGuest(guest.index)
 if(label){focus='guest'+guest.index;return label}
 }
 const fridge=aimFridge(hits,object.id?object.distance:Infinity)
 if(fridge)return fridge
 if(supplyBox(held)&&entered()&&insideShop(player.x,player.z)){
  // A shelf behind a refill target must not take the held carton.
  const refillHit=hits.find(hit=>/^(bread[0-3]|fresh[0-9]+|sauceRefill[0-9]+|plate|sinkSlot[01]|paper|ayran[12]?|water|cola|spit)$/.test(hit.object.userData.id))
  const shelfHit=hits.find(hit=>hit.distance<Math.min(refillHit?.distance??Infinity,object.id?object.distance:Infinity)&&/^(?:wood|supply)Shelf\d+_\d+$/.test(hit.object.userData.id))
  if(shelfHit){const id=shelfHit.object.userData.id,label=cook(id);if(label){focus=id;hint=label;return label}}
 }
 const heldDish=held as (typeof held&{recipe?:{base:string,onPlate:boolean}})|null
 const carriedKebab=heldDish?.kind==='meal'&&heldDish.recipe?.onPlate&&heldDish.recipe.base==='plate'
 const pointedItem=object.id?looseItem(object.id):null
 const boardHit=hits.some(hit=>hit.object.userData.id==='board')
 if(carriedKebab&&pointedItem&&(pointedItem.kind==='plate'||pointedItem.kind==='meal')&&boardHit&&stationAvailable('board')&&entered()&&insideShop(player.x,player.z)){
  focus='board';hint=cook('board');return hint
 }
 if(object.id){
 focus=object.id;return useLoose(focus)
 }
 // The opening connects the kitchen directly to the plate stacks beside the sink.
 if(object.throughOpening&&player.z<handoff.wallZ){
  stackRay.ray.copy(ray.ray)
  const stacks=controls.filter(target=>['plate','dirtyStack'].includes(target.userData.id))
  for(const hit of stackRay.intersectObjects(stacks,false)){
   const id=hit.object.userData.id
   if(hit.distance>object.obstruction+.035||!stationAvailable(id))continue
   const label=cook(id)
   if(label){focus=id;hint=label;return label}
  }
 }
 for(const hit of hits){
 const id=hit.object.userData.id
 if(id==='cold'||id==='drinks')continue
 if(id==='spit'&&held?.kind==='tool'&&hit.distance>object.obstruction+.035)continue
 if(!stationAvailable(id))continue
 if(!entered()&&id!=='back')continue
 if(id==='back'&&!entered()){focus=id;return equipped()?.kind==='shopKey'?'E/LMB · Aufschließen':'Abgeschlossen'}
 const o=doors.find(d=>d.id===id)
 if(o&&staffDoorClosing(o))return ''
 if(o?.travel&&(player.z-o.z)*o.front<0)continue
 if(id==='fuseCover'||id.startsWith('breaker')){
  if(!insideShop(player.x,player.z)||!electrical.open&&id!=='fuseCover')continue
  if(electrical.open&&id==='fuseCover'&&hit.object.parent!==fuseCover)continue
  focus=id;return 'Sicherungskasten'
 }
 if(id.startsWith('light')){
  if(!insideShop(player.x,player.z))continue
  focus=id;return 'Licht'}
 if(/^(tap|plate|sink|dirtyStack|cold|supplyShelf|spitRack|fresh|computer|recall|trash$)/.test(id)&&player.z<3.5)continue
 if(/^(mixer|veg|chop|knifeRack|sauceRefill|tool|grill|spit$|trash[12]|bread|paper|drinks|ayran|water|cola)/.test(id)&&player.z>3.5)continue
 if(id!=='back'&&!id.startsWith('outdoorTrash')&&!insideShop(player.x,player.z))continue
 if(!mains()&&['computer','recall','bell'].includes(id)){focus='noPower';return 'Kein Strom'}
 if(id==='computer'){focus=id;hint='Öffnen';return computerHint()}
 if(id==='recipeBook'){focus=id;return tr('Rezeptbuch öffnen')}
 if(id==='radio'){focus=id;hint=radioUse();return hint}
 if(!o&&!names[id]){
 if(id.startsWith('outdoorTrash')&&player.z<7.6)continue
 let station=id
 if(id==='toolBoard'){
 const z=ray.ray.direction.y<-.01?ray.ray.origin.z+(1.035-ray.ray.origin.y)/ray.ray.direction.y*ray.ray.direction.z:hit.point.z
 if(z<.48)station='toolBoardFar'
 }
 if(!supplyBox(held)||!held.quantity)aimShelf(station,ray.ray)
 const label=cook(station)
 if(!label&&stationName(id)&&!passiveItem)passiveItem=id
 if(!label&&!passiveItem&&(station==='knifeRack'||station==='spit'||station.startsWith('spitRack')))passiveItem=station
 if(!label){clearShelfFocus();continue}
 focus=station;hint=label;return label
 }
 focus=id
 if(id==='tap'){if(canWash()){hint='Teller spülen';return hint}const action=cook(id);if(action){hint=action;return action}passiveItem=id;focus='';continue}
 if(names[id])return names[id]
 if(o){hint=o.open?'Schließen':'Öffnen';return o.label+(o.open?' schließen':' öffnen')}
 }
 if(canPlace()){focus='place';return equipped()!.label+' ablegen'}
 return ''
}
function aimFridge(hits:T.Intersection[],limit=Infinity){
 if(!entered()||!insideShop(player.x,player.z))return ''
 const id=player.z<3.5?'drinks':'cold'
 const fridge=doors.find(door=>door.id===id)!
 if(!stationAvailable(id)||(player.z-fridge.z)*fridge.front<0||
  !hits.some(hit=>hit.distance<=limit&&hit.object.userData.id===id))return ''
 focus=id;hint=fridge.open?'Schließen':'Öffnen'
 return fridge.label+(fridge.open?' schließen':' öffnen')
}
const zones=[0,0,1,2],power=[false,false,false],positions=[false,false,false,false]
export const lightSnapshot=()=>power[0]
export const lightingSnapshot=()=>({power:[...power],positions:[...positions],breakers:[...electrical.breakers],brightness:electrical.brightness,warmth:electrical.warmth})
export function restoreLight(on:boolean,state?:ReturnType<typeof lightingSnapshot>){
 cancelBreakerFlip()
 electrical.open=false;fuseCover.rotation.y=0
 electrical.breakers=state?.breakers?.slice()??[true,true,true,true]
 electrical.brightness=T.MathUtils.clamp(state?.brightness??100,50,150);electrical.warmth=state?.warmth??68
 power.forEach((_,i)=>power[i]=state?.power?.[i]??on)
 positions.forEach((_,i)=>positions[i]=state?.positions?.[i]??on)
 lights()
}
document.addEventListener('lighting-change',lights)
export function powerOn(){
 const state=lightingSnapshot()
 restoreLight(true,{...state,power:state.power.fill(true),positions:state.positions.fill(true)})
}
const coolLight=new T.Color('#c6e3ff'),warmLight=new T.Color('#ffcb88'),tint=new T.Color()
let exteriorMinute=-1
function updateExterior(minute:number){
 exteriorMinute=minute
 const night=daylightFrame(minute)
 exteriorLightFrame(night,electrical.brightness/100,tint,scene.background as T.Color)
}
export function lights(){
 const lit=(i:number)=>power[i]&&supplied(i)
 tint.copy(coolLight).lerp(warmLight,electrical.warmth/100)
 updateExterior(clockMinutes())
 ceiling.forEach(l=>{dimDownlight(l,lit(l.userData.zone)?electrical.brightness/100:0);l.color.copy(tint)})
 tubes.forEach(t=>{const c=(t.material as T.MeshBasicMaterial).color
  if(lit(t.userData.zone))c.copy(tint).multiplyScalar(electrical.brightness/100)
  else c.set('#535355')})
 const powered=mains()
 powerDisplays(powered,[...ingredientMarkers,...freshMarkers])
 for(const i of [0,1]){
  const bars=kitchenProps['heatBars'+i]
  if(bars)bars.visible=powered
 }
 electricLoads.forEach(o=>o.visible=powered)
 spitHeating.visible=spitPowered()
 ;(pcScreen.material as T.MeshBasicMaterial).color.set(mains()?0xffffff:0x000000)
 breakerKeys.forEach((key,i)=>{if(!breakerFlipActive(key))key.rotation.z=breakerAngle(electrical.breakers[i])})
 breakerIndicators.forEach((lamp,i)=>lamp.material.color.set((i===3?mains():supplied(i))?'#73e5a1':'#29352f'))
}
export function washUse(guestWash?:()=>void){if(!tutorialAllows(focus))return;cancelPanSelection();if(focus.startsWith('loose')){const box=looseItem(focus);if(supplyBox(box)){if(box.quantity)extractUnit(box);else openPackage(focus);return}}if(focus==='tap'&&canWash()){if(guestWash){guestWash();return}player.vx=player.vz=0;startWash()}}
export function use(guestWash?:()=>void){
 if(washActive()||kitchenBusy()||entranceActive())return
 const id=focus
 if(!id||!tutorialAllows(id))return
 focus=''
 if(id==='fuseCover'){electrical.open=!electrical.open;slide(-5.6,panelZ,false);return}
 if(id.startsWith('breaker')){
  const i=Number(id.slice(7)),on=!electrical.breakers[i]
  const commit=()=>{electrical.breakers[i]=on;lights()}
  if(guestWash)commit()
  else beginBreakerFlip(breakerKeys[i],on,commit)
  return
 }
 if(id==='noPower')return
 if(id==='introCase'){collectCase();return}
 if(id==='introKey'){collectKey();return}
 if(id==='shopSign'){toggleShop();return}
 if(id==='sleepBag'){if(!guestWash)beginSleep(guestsInside());return}
 if(id==='installFurniture'){const it=equipped();if(it instanceof FurniturePackage&&ray.ray.intersectBox(furnitureBounds(it.furnitureId),new T.Vector3())&&installFurniture(it.furnitureId)){take();hideFurniturePreviews();updateFurniture();indexSurfaces()}return}
 if(id==='back'&&!entered()){beginEntrance();return}
 if(id.startsWith('guest')){
  const guest=reachableGuest()
  if(guest&&id==='guest'+guest.index)strikeGuest(guest.index,true,ray.ray.at(guest.distance,new T.Vector3()))
  return
 }
 if(id==='place'){place();return}
 if(id.startsWith('loose')){useLoose(id,true);return}

 if(id==='computer'){if(!guestWash)void openComputer();return}
 if(id==='recipeBook'){if(!guestWash)openRecipeBook();return}
 if(id==='radio'){radioUse(true);return}
 const o=doors.find(d=>d.id===id)
 if(o){if(interact(id))slide(o.x,o.z,!o.hinge);return}
 if(id.startsWith('light')){const i=Number(id.slice(5)),zone=zones[i];if(!supplied(zone))return;positions[i]=!positions[i];power[zone]=!power[zone];lights()}
 else if(id==='tap'){if(canWash()){if(guestWash){guestWash();return}player.vx=player.vz=0;startWash()}else cook(id,true)}
 else cook(id,true)
 focus=''
}
let lastClock=0
export function serviceFrame(cam:T.Camera,now:number){
 const dt=lastClock?Math.min(.10,Math.max(0,(now-lastClock)/1000)):0
 lastClock=now
 const minutes=clockMinutes()
 if(minutes!==exteriorMinute)updateExterior(minutes)
 clockHands.forEach((hand,i)=>hand.rotation.z=-minutes*Math.PI*2/[720,60,1][i%3])
 shopSignFrame(dt)
 fuseCover.rotation.y=T.MathUtils.lerp(fuseCover.rotation.y,electrical.open?-1.77:0,1-Math.exp(-dt*12))
 breakerFlipFrame(dt,cam)
 switches.forEach((key,i)=>key.rotation.x=T.MathUtils.lerp(key.rotation.x,positions[i]?.14:-.14,1-Math.exp(-dt*20)))
 if(owned('sink'))sinkDrip(dt)
 waterFrame(now,washActive())
 radioFrame(dt)
 mealFrame(cam,now/1000)
}
export function resetKitchen(){
 resetArrival();restoreDay();resetTutorial();resetIntro();hideFurniturePreviews();restoreLight(false);stream.visible=false;focus='';resetShop();resetRadio();resetMeal();updateFurniture();indexSurfaces()
}
