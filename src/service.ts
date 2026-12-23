import {electrical,mains,supplied,circuits,breakerY,panelZ} from './electricity'
import {fuseCover,breakerKeys,electricLoads,pcScreen} from './environment'
import {tr} from './i18n'
import {resetTutorial} from './tutorial-state'
import {cancelPanSelection,cook,itemInfo,mealFrame,resetMeal,useLoose,canWash,startWash,washActive,kitchenBusy,strikeGuest} from './cooking'
import * as T from 'three'
import {controls,targets,stream,props,switches,ceiling,tubes,clockHands} from './environment'
import {doors,interact,player,insideShop} from './world'
import {trace,place,canPlace,equipped,drawerTarget,storeInDrawer,looseItem,take} from './inventory'
import {waterFrame} from './water'
import {guestTarget} from './customer'
import {slide} from './audio'
import {entered,stationAvailable,installFurniture} from './progression'
import {caseTarget,collectCase,keyTarget,collectKey,beginEntrance,entranceActive,hideIntroPrompt,resetIntro} from './intro'
import {updateFurniture,furniturePreview,hideFurniturePreviews} from './environment'
import {indexSurfaces} from './inventory'
import {supplyBox,openPackage,FurniturePackage} from './supply'
import {openComputer,computerHint,resetShop} from './computer'
import {handoff} from './layout'

const ray=new T.Raycaster()
ray.far=2.16
const stackRay=new T.Raycaster()
stackRay.far=handoff.reach
const center=new T.Vector2()
let focus='',passiveItem=''
export function hoverInfo(){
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
 const id=passiveItem||focus
 if(id==='outdoorTrash'&&equipped()?.kind!=='trashBag')return tr('Müllcontainer')+' · '+tr('Restmüll · Müllsack bringen')
 if(id==='trash'||id==='trash1'){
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
 trash:'Mülleimer',trash1:'Mülleimer',outdoorTrash:'Müllcontainer',tap:'Spülbecken',sink:'Schublade',prep:'Schublade',veg:'Schublade',
 cold:'Kühlschrank',drinks:'Getränkekühlschrank',recall:'Rückholknopf',computer:'Kebab OS',
 spitRack:'Spießhalter',supplyShelf:'Trockenlager',coldShelf:'Kühlschrank',woodShelf:'Holzregal',dirtyStack:'Schmutzige Teller',
 chop:'Schneidebrett',board:'Belegbrett',pass:'Döner',drinkPass:'Ayran',grill:'Grill'
}
const stationName=(id:string)=>stationNames[id.replace(/_\d+$/,'').replace(/\d+$/,'')]
const names:Record<string,string>={tap:'Spülbecken',light:'Licht'}
function reachableGuest(){
 if(equipped()?.kind!=='knife')return null
 const hit=guestTarget(ray.ray)
 if(!hit)return null
 return hit
}
export type InteractionIcon='grab'|'place'|'use'|''
export function interactionIcon(label:string):InteractionIcon{
 if(!label||!focus)return ''
 if(focus==='introCase')return 'use'
 if(focus==='introKey')return 'grab'
 if(doors.some(door=>door.id===focus))return 'use'
 if(focus.startsWith('outdoorTrash')&&equipped()?.kind!=='trashBag')return ''
 if(focus.startsWith('loose')&&supplyBox(looseItem(focus))&&label.includes('Hotbar voll'))return 'use'
 if(/Alle drei Slots leeren|Zutat bereits vorhanden|Hotbar voll|Fach voll|Vorrat voll|Brett voll|Freier Soßenplatz|behälter leer|aufgebraucht|Bereits entnommen|Spieß leer|Spieß noch nicht leer|Schicht fertig|Platz belegt|Haken belegt|Andere Zutat|nicht bestellt|wird abgeholt|wird benutzt|zuerst|erst schneiden|Tür öffnen|Kühlschrank öffnen|Regalplatz belegt|Flasche voll|Messer wird|voll ·|belegt|leer ·|Papier aufgebraucht/i.test(label)&&!label.includes('Sack entnehmen'))return ''
 if(/nehmen|entnehmen|aufnehmen|holen/.test(label)&&focus!=='recall')return 'grab'
 if(focus==='place'||focus==='putAway'||/ablegen|abstellen|einräumen|zurücklegen|zurückstellen|auflegen|aufhängen|aufs Brett|tauschen|auffüllen|ins Regal|auf Teller|einwerfen/.test(label))return 'place'
 return 'use'
}
export function aim(cam:T.PerspectiveCamera){
 passiveItem='';hint=''
 ray.setFromCamera(center,cam)
 hideFurniturePreviews()
 const held=equipped()
 if(held instanceof FurniturePackage){
 focus=''
 const doorHit=ray.intersectObjects(targets.filter(target=>target.userData.id==='back'),false)[0]
 if(entered()&&doorHit){focus='back';return doors.find(d=>d.id==='back')!.open?'Personaltür schließen':'Personaltür öffnen'}
 const preview=furniturePreview(held.furnitureId);preview.root.visible=true
 const point=ray.ray.intersectBox(preview.bounds,new T.Vector3())
 if(entered()&&point&&(point.z-3.5)*(player.z-3.5)>=0&&point.distanceTo(ray.ray.origin)<3.0&&insideShop(player.x,player.z)){
 const near=preview.bounds.clone().expandByScalar(.20);if(!near.containsPoint(new T.Vector3(player.x,.9,player.z))){focus='installFurniture';return 'Möbel ablegen'}
 }
  const object=trace(ray)
  if(object.id&&canPlace()&&insideShop(player.x,player.z)){focus='place';return held.label+' frei ablegen'}
 return ''
 }
 const object=trace(ray,entered()&&insideShop(player.x,player.z))
 const hits=ray.intersectObjects([...targets,...controls],false)
 focus=''
 if(keyTarget(ray.ray)){focus='introKey';return 'Schlüssel nehmen'}
 if(caseTarget(ray.ray)){focus='introCase';return 'Koffer öffnen'}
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
 if(supplyBox(held)&&entered()&&insideShop(player.x,player.z)){
  const shelfHit=hits.find(hit=>/^woodShelf\d+_\d+$/.test(hit.object.userData.id))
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
 if(equipped()&&drawerTarget(ray)){
  focus='putAway';return equipped()!.label+' in Schublade legen'
 }
 for(const hit of hits){
 const id=hit.object.userData.id
 if(!stationAvailable(id))continue
 if(!entered()&&id!=='back')continue
 if(id==='back'&&!entered()){focus=id;return equipped()?.kind==='shopKey'?'Rechtsklick · Aufschließen':'Abgeschlossen'}
 const o=doors.find(d=>d.id===id)
 if(o?.travel&&(player.z-o.z)*o.front<0)continue
 if(id==='fuseCover'||id.startsWith('breaker')){
  if(!insideShop(player.x,player.z)||!electrical.open&&id!=='fuseCover')continue
  focus=id;return 'Sicherungskasten'
 }
 if(id.startsWith('light')){
  if(!insideShop(player.x,player.z))continue
  focus=id;return 'Licht'}
 if(/^(tap|plate|sink|dirtyStack|cold|supplyShelf|spitRack|fresh|computer|recall|trash$)/.test(id)&&player.z<3.5)continue
 if(/^(veg|chop|knifeRack|sauceRefill|tool|grill|spit$|trash1|bread|paper|drinks|ayran)/.test(id)&&player.z>3.5)continue
 if((id==='cold'||id==='drinks')&&(player.z-o!.z)*o!.front<0)continue
 if(id!=='back'&&!id.startsWith('outdoorTrash')&&!insideShop(player.x,player.z))continue
 if(!mains()&&['computer','recall','bell'].includes(id)){focus='noPower';return 'Kein Strom'}
 if(id==='computer'){focus=id;hint='Öffnen';return computerHint()}
 if(id==='drinks'&&supplyBox(equipped())&&o?.open)continue
 if(!o&&!names[id]){
 if(id.startsWith('outdoorTrash')&&player.z<7.6)continue
 let station=id
 if(id==='toolBoard'){
 const z=ray.ray.direction.y<-.01?ray.ray.origin.z+(1.035-ray.ray.origin.y)/ray.ray.direction.y*ray.ray.direction.z:hit.point.z
 if(z<.48)station='toolBoardFar'
 }
 const label=cook(station)
 if(!label&&stationName(id)&&!passiveItem)passiveItem=id
 if(!label&&!passiveItem&&(station==='knifeRack'||station==='spit'||station.startsWith('spitRack')))passiveItem=station
 if(!label)continue
 focus=station;hint=label;return label
 }
 focus=id
 if(id==='tap'){if(canWash()){hint='Teller spülen';return hint}passiveItem=id;focus='';continue}
 if(names[id])return names[id]
 if(o){hint=o.open?'Schließen':'Öffnen';return o.label+(o.open?' schließen':' öffnen')}
 }
 if(canPlace()){focus='place';return equipped()!.label+' ablegen'}
 return ''
}
const zones=[0,0,1,2],power=[false,false,false],positions=[false,false,false,false]
export const lightSnapshot=()=>power[0]
export const lightingSnapshot=()=>({power:[...power],positions:[...positions],breakers:[...electrical.breakers],brightness:electrical.brightness,warmth:electrical.warmth})
export function restoreLight(on:boolean,state?:ReturnType<typeof lightingSnapshot>){
 electrical.open=false;fuseCover.rotation.y=0
 electrical.breakers=state?.breakers?.slice()??[true,true,true,true]
 electrical.brightness=state?.brightness??100;electrical.warmth=state?.warmth??68
 power.forEach((_,i)=>power[i]=state?.power?.[i]??on)
 positions.forEach((_,i)=>positions[i]=state?.positions?.[i]??on)
 lights()
}
document.addEventListener('lighting-change',lights)
export function powerOn(){restoreLight(true)}
export function lights(){
 const lit=(i:number)=>power[i]&&supplied(i)
 const tint=new T.Color('#c6e3ff').lerp(new T.Color('#ffcb88'),electrical.warmth/100)
 ceiling.forEach(l=>{l.userData.power??=l.intensity;l.intensity=lit(l.userData.zone)?l.userData.power*electrical.brightness/100:0;l.color.copy(tint)})
 tubes.forEach(t=>{const c=(t.material as T.MeshBasicMaterial).color
  if(lit(t.userData.zone))c.copy(tint).multiplyScalar(electrical.brightness/100)
  else c.set('#535355')})
 electricLoads.forEach(o=>o.visible=mains())
 ;(pcScreen.material as T.MeshBasicMaterial).color.set(mains()?0xffffff:0x111111)
 breakerKeys.forEach((key,i)=>{key.position.y=breakerY(i)+(electrical.breakers[i]?.043:-.043)})
}
export function washUse(guestWash?:()=>void){cancelPanSelection();if(focus==='back'&&!entered()){beginEntrance();return}if(focus.startsWith('loose')&&supplyBox(looseItem(focus))){openPackage(focus);return}if(focus==='tap'&&canWash()){if(guestWash){guestWash();return}player.vx=player.vz=0;startWash()}}
export function use(guestWash?:()=>void){
 if(washActive()||kitchenBusy()||entranceActive())return
 const id=focus
 if(!id)return
 focus=''
 if(id==='fuseCover'){electrical.open=!electrical.open;slide(-5.6,panelZ,false);return}
 if(id.startsWith('breaker')){const i=Number(id.slice(7));electrical.breakers[i]=!electrical.breakers[i];lights();return}
 if(id==='noPower')return
 if(id==='introCase'){collectCase();return}
 if(id==='introKey'){collectKey();return}
 if(id==='installFurniture'){const it=equipped();if(it instanceof FurniturePackage&&ray.ray.intersectBox(furniturePreview(it.furnitureId).bounds,new T.Vector3())&&installFurniture(it.furnitureId)){take();hideFurniturePreviews();updateFurniture();indexSurfaces()}return}
 if(id==='back'&&!entered())return
 if(id.startsWith('guest')){const guest=reachableGuest();if(guest&&id==='guest'+guest.index)strikeGuest(guest.index,true);return}
 if(id==='place'){place();return}
 if(id.startsWith('loose')){useLoose(id,true);return}
 if(id==='putAway'){storeInDrawer(ray);return}

 if(id==='computer'){if(!guestWash)void openComputer();return}
 const o=doors.find(d=>d.id===id)
 if(o){interact(id);slide(o.x,o.z,!o.hinge);return}
 if(id.startsWith('light')){const i=Number(id.slice(5)),zone=zones[i];if(!supplied(zone))return;positions[i]=!positions[i];power[zone]=!power[zone];lights()}
 else if(id==='tap'){if(canWash()){if(guestWash){guestWash();return}player.vx=player.vz=0;startWash()}}
 else cook(id,true)
 focus=''
}
let lastClock=0,clockTime=0
export function serviceFrame(cam:T.Camera,now:number){
 const dt=lastClock?Math.min(.10,Math.max(0,(now-lastClock)/1000)):0
 lastClock=now;clockTime+=dt
 const phase=clockTime%23
 const speed=phase<6?1:phase<9?120:phase<12?-90:phase<17?1:phase<19?250:-35
 clockHands.forEach((hand,i)=>hand.rotation.z-=dt*speed*Math.PI*2/(Math.abs(speed)>1?[480,120,60]:[43200,3600,60])[i%3])
 fuseCover.rotation.y=T.MathUtils.lerp(fuseCover.rotation.y,electrical.open?-1.77:0,1-Math.exp(-dt*12))
 switches.forEach((key,i)=>key.rotation.x=T.MathUtils.lerp(key.rotation.x,positions[i]?.22:-.22,1-Math.exp(-dt*20)))
 waterFrame(now,washActive())
 mealFrame(cam)
}
export function resetKitchen(){
 resetTutorial();resetIntro();hideFurniturePreviews();restoreLight(false);stream.visible=false;focus='';resetShop();resetMeal();updateFurniture();indexSurfaces()
}
