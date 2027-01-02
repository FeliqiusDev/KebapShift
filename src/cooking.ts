import {animateMixer} from './mixer'
import {mixerAudio} from './audio'
import {dishwasher,mixer,chopDuration} from './rules'
import {washerDoor,washerRack,washerBar,washerFill} from './environment'
import {refillBottle,sauceRibbon} from './sauce-models'
import {foilReady} from './potatoes'
import {duration as fryDuration,burnAt,toggleBasket,emptyBurntBasket,burntPortion,basketTimers,potatoBag,potatoSticks,wells,setupFrying,fryingBusy,startBasket,fryTick,fryingFrame,restoreFrying} from './frying'
import {actionArm,poseActionArm} from './held-arm'
import {breakerFlipActive} from './breaker-animation'
import {finishRecallTutorial} from './secondary-tutorials'
import {durumBread,rolledDurum} from './durum'
import {meatPortion,seatFilling} from './dish-filling'
import {vegetableCutPose} from './vegetable-cut'
import {wholeVegetable,cutVegetable,vegetablePortion,arrangeVegetablePortion,vegetableLayerHeight} from './vegetable-models'
import {toolsAtSink as washToolSpots,placeOnShelf,placeInRack,rackCapacity} from './sink'
import {wraps} from './environment'
import {ayranShelfIds,ayranShelfSize,expectedContents,legacySauceCapacity,sauceCapacity,sauceTankCapacity} from './rules'
import {flatbread,flatbreadMarks,flatbreadRadius,flatbreadRim} from './flatbread'
import {grillVapor,disposalBurst,disposalFrame,resetDisposal} from './kitchen-effects'
import {mains,spitPowered} from './electricity'
import {passX,drinkX,friesX,panX,vegetableTray,sauceX} from './layout'
import {animateDurum,animateOilScrape,animateRefill,animateSauce,animateTopping,animateWrap,finishServing,servingActive,tickServing} from './serving-animation'
import {recordAction} from './server-game'
import {tr,localized,currentLanguage} from './i18n'
import {developerContent} from './developer-content'
import * as T from 'three'
import {scene,worldHud,canvas,box as b,cyl as cy,lump,group,collisionGroups} from './art'
import {chopSpots,frozenShelves,stream,props,grillCenters,loaves,vegetables,ayranCup,ayranStock,waterBottle,waterStock,colaCan,colaStock,spitPortions,setSpitPortions,spit,spitBody,spitRadius,sauceLevels,bulkSauceLevels,paperStack,freshStock,ingredientMarkers,freshMarkers,wasteLayers,outsideBin,outsideBinLid,furnitureBounds,hideFurniturePreviews,updateFurniture,sinkOffsetX,spareSpitRackX,mysteryBottleSpot,fryerX,fryerZ} from './environment'
import {giveInFreeSlot,Item,equipped,space,give,take,loose,emptyContainer,clearItems,inventorySnapshot,restoreInventory,type SavedPosition,recallLoose,returnToDrawer,indexSurfaces,physics,looseItem,removeLoose,replaceLoose,pickup,thumbnail,inventoryItems,looseItems} from './inventory'
export {hotkey,drawBelt} from './inventory'
import {doors,insideShop,player,step as stepPlayer} from './world'
import {rejectOrder,announceShift,diners,restoreDiners,seatAvailable,customer,resetGuest,transformGuest,guestTarget,guestTargetSegment,spatulaHitGuest,guestOrdering,type GuestMeal} from './customer'
import {dayFrame,sleepActive} from './day'
import {displayedOrder,currentOrder,customerIndex,courierOrder,cancelOrder,orderDisplay,resetOrders,matches,finishOrder,updateMoney,ingredients,setProductImages} from './orders'
import {showPaymentResult} from './payment-display'
import {orderArrowsEnabled} from './game-settings'
import {owned,stationAvailable,shopReady,installFurniture,entered,type FurnitureId} from './progression'
import {SupplyBox,FurniturePackage,supplyBox,product,type ProductId,setupDelivery,resetDelivery,deliveryTick} from './supply'
import {tutorialActive,tutorialStage,tutorialMarkStocked,completeTutorial,tutorialServed} from './tutorial-state'
import {introActive,makeShopKey} from './intro'
import {cartonFrame} from './supply'
import {dishwasherAudio,grillClick,toastReady,kitchenAmbience,registerSound,bellSound,recallSound,angrySound,transformSound} from './audio'
import {takeYardOil,yardOilSnapshot} from './yard-regular'
import {resetGuestOil} from './guest-oil'

const list=ingredients
// Inventory uses vegetable slots 0–5. Recipe IDs 5–8 still mean meat and sauces.
const vegetableId=(i:number)=>i===5?9:i
const vegName=(i:number)=>list[vegetableId(i)]
const colors=['#d33821','#8abd46','#f1e7de','#82235a','#518538','#97421b','#fff7ce','#d5401c','#89a64c','#ffc32a']
const dish=new T.Vector3(-.69,.993,.48)
const upper=new T.Group()
const lower=new T.Group()
const pita=new T.Group(),food:T.Group[]=[],marks=new T.Group()
const yellowSauceLayer=developerContent?new T.Group():undefined
let message=''
let mysteryBottleTaken=false,mysteryBottleDisplay: MysteryBottle|undefined
const grace=10,capacity=6,breadTime=15
// Keep the saved clock in the original 15-second units, including older worlds.
function burnSeconds(heat:number){return 20-(heat-1)*15/9}
function bakeSeconds(heat:number){return 60-(heat-1)*50/9}
function showHeat(i:number){
 props['heatBars'+i].children.forEach((bar,n)=>{
  const material=(bar as T.Mesh<T.BoxGeometry,T.MeshBasicMaterial>).material
  if(n<grills[i].heat)material.color.set('#248aff').lerp(new T.Color('#ff301b'),n/9)
  else material.color.set('#394043')
 })
}
const wrapStock=[0,0]
const stock=grillCenters.map(()=>0),veg=Array<number>(6).fill(0)
const sauces=[0,0,0]
const bulkSauces=[0,0,0]
let papers=0
const stockImages:Record<string,string>={}
export type StockEntry={id:string,name:string,count:number,detail:string,icon:string}
const freshCounts=Array<number>(6).fill(0),wasteCounts=[0,0,0]
const freshTypes=Array<number>(6).fill(-1),panTypes=Array<number>(6).fill(-1)
const preparedVisuals:(T.Group|null)[]=Array(6).fill(null)
const displayedTypes=Array<number>(6).fill(-2)
const tongHandles:T.Mesh[][]=[]
const markerMaps:T.Texture[]=[]
export const assignedPanHint='Diese Zutat hat bereits ein Fach'
export const unpoweredSpitHint='Dönerspieß ohne Strom'
function accepts(types:number[],slot:number,type:number){return types[slot]===-1||types[slot]===type}
function availableSlot(types:number[],counts:number[],type:number,amount:number,max:number){
 const assigned=types.findIndex((value,i)=>value===type&&counts[i]+amount<=max)
 return assigned>=0?assigned:types.indexOf(-1)
}
function availablePan(type:number,amount:number){
 if(!panTypes.includes(type))return panTypes.indexOf(-1)
 return panTypes.findIndex((value,i)=>value===type&&veg[i]+amount<=capacity)
}
function releasePan(slot:number){if(!veg[slot])panTypes[slot]=-1}
function fillFresh(slot:number,type:number,amount:number){freshTypes[slot]=type;freshCounts[slot]+=amount}
function fillPan(slot:number,type:number,amount:number){panTypes[slot]=type;veg[slot]+=amount}
const wasteCapacity=32
function wasteVolume(kind:string){
 if(kind==='supplyBox')return 5
 if(['raw','toast','burnt','meal'].includes(kind))return 4
 return 1
}
function fitsWaste(index:number,kind:string){
 return wasteCounts[index]+wasteVolume(kind)<=wasteCapacity
}
function showWaste(){
 wasteLayers.forEach((levels,i)=>levels.forEach((g,j)=>{
  const fraction=T.MathUtils.clamp(wasteCounts[i]*levels.length/wasteCapacity-j,0,1)
  g.visible=fraction>0
  g.scale.y=fraction
  g.position.y=(.07+j*.075)*(1-fraction)
 }))
}
function addWaste(index:number,kind:string){
 const {x,z}=wasteLayers[index][0].parent!.position
 wasteCounts[index]+=wasteVolume(kind);showWaste();disposalBurst(x,.74,z)
}
const returnNotice=document.createElement('div')
returnNotice.id='returnNotice'
returnNotice.setAttribute('role','status')
returnNotice.hidden=true
document.body.append(returnNotice)
let noticeTimer=0
function showReturnNotice(count:number){
 returnNotice.textContent=currentLanguage()==='en'
  ? 'Could not discard · Items returned: '+count
  : 'Entsorgung gesperrt · Zurückgelegt: '+count
 returnNotice.hidden=false
 clearTimeout(noticeTimer)
 noticeTimer=window.setTimeout(()=>returnNotice.hidden=true,3200)
}
let binOpen=false,closingBin=false
const incomingWaste=new Map<T.Object3D,{start:T.Vector3,elapsed:number,item:Item}>()
function updateContainer(dt:number){
 for(const [model,flight] of incomingWaste){
  flight.elapsed+=dt
  const t=Math.min(1,flight.elapsed/.24)
  model.position.set(
   T.MathUtils.lerp(flight.start.x,outsideBin.x,t),
   T.MathUtils.lerp(flight.start.y,.54,t*t),
   T.MathUtils.lerp(flight.start.z,outsideBin.z,t))
  if(t===1){
   incomingWaste.delete(model)
   const sack=flight.item
   if(sack){
    const body=loose(sack,model.position.clone())
    body.fall=true
   }
  }
 }
 const target=binOpen||incomingWaste.size?1.42:0
 const angle=T.MathUtils.damp(-outsideBinLid.rotation.x,target,target?16:9,dt)
 outsideBinLid.rotation.x=angle<.01?0:-angle
 if(closingBin&&!outsideBinLid.rotation.x){
  closingBin=false
  let returned=0
  emptyContainer(outsideBin.x,outsideBin.z,outsideBin.top,it=>{
   if(it.kind==='sauceSupply'&&bulkSauces[it.variant]+sauceCapacity<=sauceTankCapacity){bulkSauces[it.variant]+=sauceCapacity}
   else if(['plate','dirtyPlate','tool','meat','sauce','sauceSupply'].includes(it.kind))restoreLooseItem(it)
   else return
   returned++
  })
  if(returned){
   showStock()
   showReturnNotice(returned)
  }
  disposalBurst(outsideBin.x,.96,outsideBin.z,true)
 }
}
let meatRemaining=0
const spareSpits:(Item|null)[]=[null,null]
const grills=grillCenters.map(z=>({
 placement:0,durum:false,sheet:durumBread(),z,heat:9,occupied:false,closed:false,time:breadTime,last:'',
 clock:new T.Sprite(new T.SpriteMaterial()),bread:new T.Group(),lines:new T.Group()
}))
function showStock(){
 paperStack.forEach((sheet,i)=>sheet.visible=i<papers)
 bulkSauceLevels.forEach((fill,i)=>{
 const ratio=bulkSauces[i]/sauceTankCapacity
 fill.visible=ratio>0;fill.scale.y=.37*Math.max(.001,ratio);fill.position.y=-.185+.185*ratio
 })
 freshStock.forEach((pieces,i)=>pieces.forEach((p,j)=>{
 const type=freshTypes[i];p.visible=j<freshCounts[i]&&type>=0
 if(type>=0&&p.userData.vegetable!==type){
  stockBounds.delete(p)
  p.clear();p.add(wholeVegetable(type));p.userData.vegetable=type
 }
 }))
 setSpitPortions(meatRemaining+(cut&&carvingTool?1:0))
 sauceLevels.forEach((fill,i)=>{
 const level=sauces[i]/sauceCapacity
 fill.visible=level>0;fill.scale.y=.16*Math.max(.01,level);fill.position.y=.08*level
 })
 wraps.forEach((stack,i)=>stack.forEach((piece,j)=>piece.visible=j<wrapStock[i]))
 loaves.forEach((stack,i)=>stack.forEach((piece,j)=>piece.visible=j<stock[i]))
 vegetables.forEach(g=>g.visible=false)
 if(!markerMaps.length)ingredientMarkers.forEach(marker=>markerMaps.push(marker.material.map!))
 freshTypes.forEach((type,slot)=>{
 const marker=freshMarkers[slot]
 marker.visible=type>=0&&freshCounts[slot]>0
 if(type>=0&&marker.material.map!==markerMaps[type]){marker.material.map=markerMaps[type];marker.material.needsUpdate=true}
 })
 panTypes.forEach((type,slot)=>{
 const marker=ingredientMarkers[slot]
 marker.visible=type>=0
 if(type>=0){marker.material.map=markerMaps[type];marker.material.needsUpdate=true}
 if(displayedTypes[slot]!==type){
 preparedVisuals[slot]?.removeFromParent();preparedVisuals[slot]=null
 if(type>=0){
 const visual=vegetables[type].clone();visual.position.x=panX(slot)-panX(type);scene.add(visual);preparedVisuals[slot]=visual
 }
 tongHandles[slot].forEach(handle=>(handle.material as T.MeshLambertMaterial).color.set(type>=0?colors[vegetableId(type)]:'#9b9d92'))
 displayedTypes[slot]=type
 }
 const g=preparedVisuals[slot]
 utensils[slot].position.y=vegetableTray.tongRest+Math.max(0,veg[slot]-2)*vegetableLayerHeight
 if(!g)return
 const ratio=veg[slot]/capacity
 g.visible=ratio>0
 for(const mesh of g.children)if(mesh instanceof T.InstancedMesh){
  const count=Math.round(mesh.instanceMatrix.count*ratio)
  if(mesh.count!==count){
   mesh.count=count
   mesh.boundingBox=null
   mesh.boundingSphere=null
  }
 }
 })
}
function toastColor(g:T.Group,time:number){
 const mat=(g.children[0] as T.Mesh<T.BufferGeometry,T.MeshLambertMaterial>).material
 mat.color.set('#e1ac68').lerp(new T.Color('#a15a24'),1-Math.min(1,Math.max(0,time)/breadTime)).lerp(new T.Color('#241811'),Math.max(0,-time/grace))
}
export function setup(){
 setupDelivery()
 setupFrying()
 pita.add(flatbread(true));marks.add(flatbreadMarks(true))
 lower.add(flatbread(false));upper.add(flatbread(false),flatbreadMarks(false))
 for(let i=0;i<list.length;i++){
 if(i<5||i===9){food.push(vegetablePortion(i===9?5:i));continue}
 if(i===5){food.push(meatPortion());continue}
 const g=new T.Group();food.push(g)
 for(let j=0;j<7;j++)sauceRibbon(g,i-6,j)
 }
 if(yellowSauceLayer){
  group(yellowSauceLayer)
  for(let j=0;j<7;j++)b((j-3)*.033,0,0,.013,.009,.137,'#f1bd23').rotation.y=(j%2?1:-1)*.46
  yellowSauceLayer.visible=false
 }
 group(null)
 for(const g of [lower,upper,...food,pita,marks])g.visible=false
 for(const grill of grills){
 const {clock,z,bread,lines}=grill
 bread.copy(pita);lines.copy(marks)
 const crust=bread.children[0] as T.Mesh<T.BufferGeometry,T.MeshLambertMaterial>
 crust.material=crust.material.clone()
 bread.position.set(z-4.05,1.122,3);lines.position.copy(bread.position)
 clock.position.set(z-4.05,1.89,3);clock.scale.set(.55,.18,1);clock.visible=false
 clock.name='grillTimer'
 worldHud.add(clock)
 grill.sheet.position.copy(bread.position)
 grill.sheet.position.y-=.019
 scene.add(grill.sheet,bread,lines)
 }
 indexSurfaces();initItems()
}
function timer(grill:typeof grills[number]){
 const {clock,time,closed,bread,lines,occupied}=grill
 clock.visible=occupied&&mains();bread.visible=occupied&&!grill.durum
 grill.sheet.visible=occupied&&grill.durum
 if(grill.sheet.visible)grill.sheet.material.color.setHex(time<=-grace?0x342219:time<=0?0xd89e59:0xffffff)
 lines.visible=occupied&&time<=0&&!grill.durum
 if(!occupied)return
 const done=time<=0
 const label=time<=-grace?'VERBRANNT':done?'FERTIG · '+Math.ceil((grace+time)*burnSeconds(grill.heat)/grace)+'s':(closed?'':'Ⅱ  ')+new Date(Math.ceil(time*bakeSeconds(grill.heat)/breadTime)*1000).toISOString().slice(15,19)
 const progress=Math.floor(144*(done?1+time/grace:1-Math.min(1,time/breadTime)))
 const key=label+':'+progress+':'+currentLanguage()
 if(grill.last===key)return
 grill.last=key;toastColor(bread,time)
 const map=clock.material.map??canvas(160,52,()=>{})
 const c=map.image.getContext('2d')
 const ink=time<=-grace?'#ff7051':done?time<=-5?'#ff9955':'#b0ff8c':'#ffcd70'
 c.fillStyle='#192820';c.fillRect(0,0,160,52)
 c.fillStyle=ink;c.font='bold 21px monospace';c.textAlign='center';c.fillText(tr(label),80,28)
 c.fillStyle='#523c32';c.fillRect(8,36,144,9)
 c.fillStyle=ink;c.fillRect(8,36,progress,9)
 map.needsUpdate=true
 if(!clock.material.map){clock.material.map=map;clock.material.needsUpdate=true}
}
function beginFryerApproach(index:number,mode:FryerApproach['mode']){
 fryerApproach={index,mode,elapsed:0}
 player.vx=player.vz=0
}
function finishFryerApproach(){
 const approach=fryerApproach
 if(!approach)return
 fryerApproach=null;player.vx=player.vz=0
 if(approach.mode==='load'){
  if(equipped()?.kind!=='frozenFries')return
  const bag=take()
  if(bag)startBasket(approach.index,bag.model)
  return
 }
 const well=wells[approach.index]
 if(equipped()?.kind!=='plate'||well.down||well.time<fryDuration||well.time>=burnAt)return
 take()
 const dish=item('friesPlate')
 if(give(dish))startBasket(approach.index,null,dish.model)
}
function tickFryerApproach(dt:number){
 const approach=fryerApproach
 if(!approach)return
 approach.elapsed+=dt
 const targetYaw=Math.PI
 const targetZ=fryerZ-(approach.mode==='load'?.72:1.04)
 let remaining=Math.min(dt,.08)
 while(remaining>0&&fryerApproach===approach){
  const slice=Math.min(.008,remaining),dx=fryerX-player.x,dz=targetZ-player.z,distance=Math.hypot(dx,dz)
  const turn=Math.atan2(Math.sin(targetYaw-player.yaw),Math.cos(targetYaw-player.yaw))
  player.yaw+=T.MathUtils.clamp(turn,-slice*4.8,slice*4.8)
  if(distance>.105){
   const worldX=dx/distance,worldZ=dz/distance,c=Math.cos(player.yaw),s=Math.sin(player.yaw)
   stepPlayer(slice,worldX*c-worldZ*s,worldX*s+worldZ*c,true,false)
  }else{player.vx=player.vz=0;player.x=fryerX;player.z=targetZ}
  remaining-=slice
 }
 const distance=Math.hypot(fryerX-player.x,targetZ-player.z),turn=Math.atan2(Math.sin(targetYaw-player.yaw),Math.cos(targetYaw-player.yaw))
 if(distance<.13&&Math.abs(turn)<.035)finishFryerApproach()
 else if(approach.elapsed>12){fryerApproach=null;player.vx=player.vz=0}
}
export function tick(dt:number,fastClock=false){
 if(dayFrame(introActive()?0:dt,fastClock))return
 tickFryerApproach(dt)
 deliveryTick(dt)
 fryTick(dt,mains())
 cartonFrame(dt)
 recallTime=Math.max(0,recallTime-dt)
 props.recallButton.position.y=.874-.018*Math.sin(Math.PI*recallTime/.34)
 grills.forEach((grill,i)=>{
 if(grill.placement>0){
  grill.placement=Math.max(0,grill.placement-dt)
  const t=grill.placement/.42
  grill.sheet.position.y=1.103+.25*t
  grill.sheet.position.z=3-.38*t
  grill.sheet.rotation.x=-.8*t
 }
 const before=grill.time
 const lid=props['lid'+i].rotation
 const closingTime=lid.z/3.2
 lid.z=T.MathUtils.clamp(lid.z+(grill.closed?-1:1)*dt*3.2,0,1.36)
 if(mains()&&grill.closed&&grill.occupied){
  const elapsed=Math.max(0,dt-closingTime)
  const rate=breadTime/bakeSeconds(grill.heat)
  const baking=Math.min(elapsed,Math.max(0,grill.time)/rate)
  grill.time=Math.max(-grace,grill.time-baking*rate-(elapsed-baking)*grace/burnSeconds(grill.heat))
 }
 if(grill.occupied&&before>0&&grill.time<=0)toastReady(grill.z-4.05)
 timer(grill)
 })
 bellTime=Math.max(0,bellTime-dt)
 props.bell.position.y=1.172-.023*Math.sin(Math.PI*bellTime/.30)
 updateContainer(dt)
 const serving=(pass as Dish|null)?.recipe
 const courier=courierOrder(customerIndex())
 const result=customer(dt,submitted&&(pass||friesPass)?foodForCustomer(courier):null,submitted?drinkPass?.model??null:null,submittedCorrect,
 serving||friesPass?{fries:friesMode(),durum:serving?.durum,contents:serving?.contents??[],wrapped:!!serving?.wrapped,ayran:drinkPass?.kind==='ayran',water:drinkPass?.kind==='water',cola:drinkPass?.kind==='cola',...(developerContent&&serving?.yellowSauce?{yellowSauce:true}:{})}:null,
 (x,z,y=.79)=>loose(item('dirtyPlate'),new T.Vector3(x,y,z)))
 if(result==='served'){
 const servedDurum=!!(pass as Dish|null)?.recipe?.durum
 const servedContents=(pass as Dish|null)?.recipe?.contents??[],servedDrink=drinkPass?.kind==='ayran',servedWater=drinkPass?.kind==='water',servedCola=drinkPass?.kind==='cola',servedWrapped=!!(pass as Dish|null)?.recipe?.wrapped
 const servedFries=friesMode()
 friesPass?.model.removeFromParent();friesPass=null
 pass?.model.removeFromParent();pass=null;carriedFood=null;drinkPass=null;submitted=false;review=''
 if(courier){
  if(servedFries)loose(item('plate'),new T.Vector3(friesX,1.066,.40))
  if(servedFries!=='only')loose(item('plate'),new T.Vector3(passX,1.066,.40))
 }
 if(tutorialActive()&&submittedCorrect&&customerIndex()===0)tutorialServed()
 finishOrder(submittedCorrect,servedContents,servedDrink,servedWrapped,servedDurum,servedWater,servedCola,servedFries);blink=submittedCorrect?0:2;message=submittedCorrect?'':'Kunde sauer · $0.00'
 }else if(result==='expired'){
  submitted=false;submittedCorrect=false;review=''
  carriedFood?.removeFromParent();carriedFood=null
  angrySound();blink=2.8;message='Zeit abgelaufen · Gast geht'
 }
 updateMoney(dt)
 refreshOrderStation(guestOrdering())
 const stationModels=[...tools,...chopping,...spareSpits,knifeHome,pass,drinkPass,friesPass,dirtyPass].flatMap(it=>it?[it.model]:[])
 disposalFrame(dt)
 physics(dt,projectileImpact,[...stationModels,tongRack,...utensils.slice(6),...grills.map(g=>g.bread),...preparedVisuals.filter((g):g is T.Group=>!!g)]);updateCut(dt);tickWash(dt);tickDishwasher(dt);tickMixer(dt);tickServing(dt)
 stabTime=Math.max(0,stabTime-dt);spatulaTime=Math.max(0,spatulaTime-dt);cut=Math.max(0,cut-dt)
 if(carvingTool&&(!cut||equipped()!==carvingTool)){
  carvingTool=undefined;cut=0
  setSpitPortions(meatRemaining)
 }
 blink=Math.max(0,blink-dt)
}

let submitted=false,submittedCorrect=false,bellTime=0,recallTime=0,review=''
let carriedFood:T.Group|null=null
type FryerApproach={index:number;mode:'load'|'serve';elapsed:number}
let fryerApproach:FryerApproach|null=null
function diningMeal(source:T.Group,takeaway=false){
 const root=copy(source),food=new T.Group()
 food.add(...root.children.slice(1));root.add(food)
 if(takeaway)root.children[0].removeFromParent()
 return root
}
function guestDish(main:T.Group|null,fries:T.Group|null,takeaway:boolean){
 const meal=diningMeal(main??fries!,takeaway)
 if(main&&fries){
  const side=copy(fries)
  side.name='friesSide'
  side.position.set(.35,0,0)
  meal.add(side)
 }
 return meal
}
function foodForCustomer(takeaway:boolean){return carriedFood??=guestDish(pass?.model??null,friesPass?.model??null,takeaway)}
export function guestMealModels(recipe:GuestMeal,takeaway=false):[T.Group,T.Group|null]{
 const main=recipe.fries==='only'?null:buildDish('plate',true,recipe.wrapped,recipe.contents,developerContent&&recipe.yellowSauce,!!recipe.durum).model
 return [guestDish(main,recipe.fries?item('friesPlate').model:null,takeaway),recipe.cola?item('cola').model:recipe.water?item('water').model:recipe.ayran?item('ayran').model:null]
}
let pass:Item|null=null,drinkPass:Item|null=null,friesPass:Item|null=null
function friesMode(){
 if(!friesPass)return undefined
 return pass?'side' as const:'only' as const
}
const tools:(Item|null)[]=[null,null,null,null]
let knifeHome:Item|null=null
let cut=0,stabTime=0,spatulaTime=0,blink=0,plates=0,dirtyPlates=0
const cleanLimit=rackCapacity
const reserves=[0,0]
const reserveModels:T.Group[][]=[[],[]]
const slotIndex=(id:string)=>/^sinkSlot[01]$/.test(id)?Number(id.at(-1)):-1
const cleanTotal=()=>plates+reserves[0]+reserves[1]

const recovered:Item[]=[]
const boardSlots:string[]=[]
const dirtyStack:T.Group[]=[]
let dirtyPass:Item|null=null
const stack:T.Group[]=[]
const paper=new T.Group(),plate=new T.Group(),knife=new T.Group(),stains=new T.Group()
const washRig=new T.Group(),washArms=[actionArm(1),actionArm(0)]
const emptyWasher=()=>({open:false,count:0,remaining:0,clean:false})
let washer=emptyWasher()
let washerMotion=0
const washerTravel=.8
function positionDishwasher(){
 // The rack moves only while the door is fully down.
 const door=T.MathUtils.smoothstep(washerMotion,0,.55)
 const rack=T.MathUtils.smoothstep(washerMotion,.55,washerTravel)
 washerDoor.rotation.x=door*Math.PI/2
 washerRack.position.z=4+.44*rack
}
const washerSlots:T.Group[]=[]
function tickDishwasher(dt:number){
 if(!owned('dishwasher'))return
 const target=washer.open?washerTravel:0
 if(washerMotion!==target){
  washerMotion=T.MathUtils.clamp(washerMotion+(washer.open?dt:-dt),0,washerTravel)
  positionDishwasher()
  if(washerMotion!==target)return
 }
 if(washer.remaining>0&&mains()){
  washer.remaining=Math.max(0,washer.remaining-dt)
  if(!washer.remaining)washer.clean=true
 }
}
function drawDishwasher(){
 const closed=owned('dishwasher')&&!washer.open&&washerMotion===0
 const running=closed&&washer.remaining>0&&mains()
 dishwasherAudio(running?'washing':closed&&washer.clean?'finished':'off')
 if(!owned('dishwasher'))return
 washerBar.visible=washer.remaining>0
 washerFill.scale.x=1-washer.remaining/dishwasher.seconds
 washerSlots.forEach((slot,i)=>{
  slot.visible=i<washer.count
  slot.children[1].visible=!washer.clean
 })
}
const washDuration=4
export const washCameraPosition=new T.Vector3(.48+sinkOffsetX,1.71,4.62)
export const washCameraTarget=new T.Vector3(.44+sinkOffsetX,1.12,3.985)

let washedItem:Item|null=null
let washing=0
let washStain:T.MeshLambertMaterial|null=null
const washParticles=new T.Group()
const washDots:T.Mesh<T.IcosahedronGeometry,T.MeshBasicMaterial>[]=[]
const washPoint=new T.Vector3(.43+sinkOffsetX,1.10,4)
const washProgress=document.getElementById('washProgress')!
const washBar=document.getElementById('washBar')!
const washLabel=document.getElementById('washLabel')!
export const washActive=()=>washing>0
const carveDuration=.52
const roastCenter=new T.Vector3(),radial=new T.Vector3()
const blade=new T.Vector3(),cutPoint=new T.Vector3()
const bladeRotation=new T.Quaternion(),bladeAngles=new T.Euler(0,0,0,'YXZ')
let carvingTool:Item|undefined
function startCarve(){
 spitBody.getWorldPosition(roastCenter)
 radial.set(player.x-roastCenter.x,0,player.z-roastCenter.z)
 if(radial.lengthSq()<.0001)radial.set(Math.sin(player.yaw),0,Math.cos(player.yaw))
 radial.normalize()
 cut=carveDuration
}
export const carving=()=>cut>0&&equipped()===carvingTool
function carveFrame(model:T.Group){
 // Restore the quick, straight downstroke and release from the old animation.
 // Anchor the stroke on the side of the spit facing the player.
 const t=1-cut/carveDuration
 const reach=Math.min(1,t*4,(1-t)*4)
 const height=roastCenter.y+.808-.81*t
 const profile=T.MathUtils.clamp((height-roastCenter.y-.014)/.852,0,1)
 const radius=spitRadius(profile)*spitBody.scale.x
 bladeRotation.setFromEuler(bladeAngles.set(0,Math.atan2(-radial.z,radial.x),-.46))
 blade.set(-.197,.016,0).applyQuaternion(bladeRotation)
 cutPoint.copy(roastCenter).addScaledVector(radial,radius).setY(height).sub(blade)
 model.position.lerp(cutPoint,reach)
 model.quaternion.slerp(bladeRotation,reach)
}
export const cuttingKnife=()=>chopTime>0
export const fryerApproaching=()=>!!fryerApproach
export const kitchenBusy=()=>fryerApproaching()||fryingBusy()||cuttingKnife()||servingActive()||sleepActive()||breakerFlipActive()
export function canWash(){return equipped()?.kind==='dirtyPlate'}
export function startWash(){
 if(washActive()||!canWash())return false
 const overlay=equipped()!.model.children[1]?.children[0] as T.Mesh<T.PlaneGeometry,T.MeshLambertMaterial>|undefined
 if(!overlay)return false
 // Each plate keeps its own opacity during washing.
 if(overlay.material===(stains.children[0] as T.Mesh).material)overlay.material=overlay.material.clone()
 washStain=overlay.material
 washStain.opacity=1;washStain.alphaTest=0
 washedItem=equipped();washing=washDuration;stream.visible=true;localized(washLabel,'ABSPÜLEN');washBar.style.width='0%';washRig.visible=true;washProgress.hidden=false
 return true
}
export function cancelWash(){
 if(washStain){washStain.opacity=1;washStain.alphaTest=.03;washStain=null}
 washing=0;washedItem=null;stream.visible=false;washRig.visible=false;washProgress.hidden=true
 for(const [i,name] of ['washSoap','washBrush','washTowel'].entries()){
 props[name].scale.y=1;props[name].position.copy(washToolSpots[i]);props[name].rotation.set(0,0,0)
 }
}
function setupStains(){
 const map=canvas(128,128,c=>{
 for(let i=0;i<27;i++){
 const a=i*2.399,r=9+(i*19%45),x=64+Math.cos(a)*r,y=64+Math.sin(a)*r
 c.fillStyle=['#a36b39aa','#b43a2588','#52713cbb','#dbc089cc'][i%4]
 c.beginPath();c.ellipse(x,y,3+i%9,2+i%4,a,0,Math.PI*2);c.fill()
 }
 })
 const mesh=new T.Mesh(new T.PlaneGeometry(.27,.27),new T.MeshLambertMaterial({map,transparent:true,depthWrite:false,alphaTest:.03}))
 mesh.rotation.x=-Math.PI/2;mesh.position.y=.024;stains.add(mesh)
}
function setupWashRig(){
 scene.add(washRig);washRig.visible=false
 for(const {upper,lower,hand} of washArms)washRig.add(upper,lower,hand)
 const geo=new T.IcosahedronGeometry(1,0)
 for(let i=0;i<32;i++){
 const dot=new T.Mesh(geo,new T.MeshBasicMaterial({color:i%3===0?0xc0e5eb:0xf2f7e9,transparent:true,depthWrite:false,opacity:0}))
 washDots.push(dot);washParticles.add(dot)
 }
 washRig.add(washParticles)
}
function tickWash(dt:number){
 if(!washActive())return
 if(equipped()!==washedItem||!canWash()){cancelWash();return}
 washing=Math.max(0,washing-dt)
 const t=washDuration-washing
 stream.visible=t<.72||(t>=2.38&&t<3.12)
 localized(washLabel,t<.72?'ABSPÜLEN':t<1.25?'SEIFE':t<2.38?'SCHRUBBEN':t<3.12?'KLARSPÜLEN':'ABTROCKNEN')
 if(washStain)washStain.opacity=1-Math.min(1,Math.max(0,(t-.72)/2.40))*.96
 washBar.style.width=(100*t/washDuration)+'%'
 if(washing===0){
  take();give(item('plate'));cancelWash()
  if(tutorialStage()==='wash'){recordAction({type:'wash'});completeTutorial();announceShift()}
  blink=1.6;message='Teller sauber'
 }
}
function washFrame(cam:T.Camera){
 const plate=equipped()!.model,t=washDuration-washing
 const V=T.Vector3,ease=T.MathUtils.smoothstep
 const across=new V(1,0,0).applyQuaternion(cam.quaternion),offset=new V(sinkOffsetX,0,0)
 const rinse=ease(t,0,.26)*(1-ease(t,.47,.77))+ease(t,2.38,2.63)*(1-ease(t,2.92,3.18))
 const exit=ease(t,3.78,4)
 plate.position.copy(washPoint)
 plate.position.z+=.028*rinse*Math.sin(t*9)+.09*exit
 plate.position.y+=.018*rinse+.043*exit
 plate.rotation.set(.08+.17*rinse+.07*exit,0,.07*rinse*Math.cos(t*8))
 stream.userData.impact=stream.position.y-plate.position.y-.024
 const rim=plate.localToWorld(new V(-.147,.035,.028))
 poseActionArm(washArms[0],cam.position,across,rim,.63,.94,-.09)

 // Approach, lift clear of the counter, work, then return each tool to its
 // own spot. The hand stays in the tool's local grip throughout the stroke.
 const soap=props.washSoap,brush=props.washBrush,towel=props.washTowel
 const rest=washPoint.clone().add(new V(.157,.075,.09))
 rest.x-=.036*rinse;rest.z-=.042*rinse*Math.sin(t*9)
 const tip=rest.clone()
 const grip=[new V(.046,.109,.028),new V(.006,.046,.017),new V(0,.044,.013)]
 let close=.23,turn=.26
 const spans=[[.42,.72,1.22,1.38],[1.22,1.38,2.36,2.62],[2.80,3.11,3.79,4]]
 for(const [i,tool] of [soap,brush,towel].entries()){
  const [approach,pick,drop,leave]=spans[i]
  tool.position.copy(washToolSpots[i]);tool.rotation.set(0,0,0)
  if(t<approach||t>leave)continue
  const f=ease(t,pick,drop)
  const lift=ease(f,0,.23)*(1-ease(f,.77,1))
  const arc=Math.sin(lift*Math.PI)
  const target=washPoint.clone().sub(offset)
  if(i===0){
   target.add(new V(.16,.145,-.01))
   tool.rotation.z=1.37*lift
  }else if(i===1){
   const angle=5*Math.PI*f
   target.add(new V(.078*Math.sin(angle),.024,.058*Math.cos(angle)))
   tool.rotation.y=.27*Math.sin(angle)*lift
  }else{
   target.add(new V(.089*Math.sin(f*13),.025,.052*Math.sin(f*7)))
   tool.rotation.y=.24*Math.sin(f*11)*lift
  }
  tool.position.lerp(target,lift);tool.position.y+=arc*.135
  if(i===1)tool.scale.y=1-lift*(.15+.09*Math.sin(f*31))
  const take=ease(t,approach,pick)*(1-ease(t,drop,leave))
  const handle=grip[i].applyQuaternion(tool.quaternion).add(tool.position).add(offset)
  tip.lerp(handle,take)
  tip.y+=.088*Math.sin(Math.PI*take)
  close+=take*[.67,.51,.06][i]
  turn+=take*[.77,.27,.03][i]
  break
 }
 tip.y-=exit*.16
 poseActionArm(washArms[1],cam.position,across,tip,close,turn)
 const foam=T.MathUtils.smoothstep(t,.89,1.56)*(1-T.MathUtils.smoothstep(t,2.4,3.10))
 const nozzle=soap.localToWorld(new V(-.081,.2,0))
 washDots.forEach((dot,i)=>{
 const phase=(t*1.6+i*.173)%1,a=i*2.399+t*.8,r=.025+.105*phase
 dot.position.set(plate.position.x+Math.cos(a)*r,plate.position.y+.031+Math.sin(a)*r*plate.rotation.x+(i%3===0?.04*Math.sin(phase*Math.PI):.005),plate.position.z+Math.sin(a)*r)
 if(i<5&&t>.86&&t<1.12){
  const u=((t-.86)*5+i*.2)%1
  dot.position.copy(nozzle);dot.position.y-=u*u*(nozzle.y-plate.position.y-.031)
  dot.material.color.setHex(0x70e2cc);dot.material.opacity=.95;dot.scale.setScalar(.007)
  return
 }
 if(i<5)dot.material.color.setHex(0xf2f7e9)
 dot.scale.setScalar((i%3===0?.005:.012)*(1-.5*phase))
 dot.material.opacity=foam*(.85-.40*phase)
 })
}
const markers:T.Group[]=[]
function setupMarkers(){
 for(const [x,z,r] of [[passX,.04,.19],[drinkX,.04,.089],[friesX,.04,.19]]){
 const g=new T.Group();g.position.set(x,1.083,z)
 for(let i=0;i<12;i++){
  const segment=new T.Mesh(new T.TorusGeometry(r,.008,5,8,Math.PI/9),new T.MeshBasicMaterial({color:0xffae3e,transparent:true,opacity:.8,depthWrite:false}))
 segment.rotation.z=i*Math.PI/6;g.add(segment)
 }
 g.rotation.x=-Math.PI/2;scene.add(g);markers.push(g)
 }
}
function updateMarkers(t:number){
 markers.forEach((g,i)=>{
 const order=currentOrder()
 const needed=[
  order?.fries!=='only'&&!pass&&!dirtyPass,
  !!(order?.ayran||order?.water||order?.cola)&&!drinkPass,
  !!order?.fries&&!friesPass
 ]
 g.visible=mains()&&shopReady()&&!!order&&needed[i]
 g.rotation.z=t*.7;g.scale.setScalar(1+.045*Math.sin(t*5))
 g.children.forEach(m=>((m as T.Mesh).material as T.MeshBasicMaterial).opacity=.54+.25*Math.sin(t*5))
 })
}
export function makeOrderImages(renderer:T.WebGLRenderer){
 const doner=thumbnail(renderer,buildDish('plate',true,true,[5,1,0]),true),ayran=thumbnail(renderer,item('ayran'),true),water=thumbnail(renderer,item('water'),true),cola=thumbnail(renderer,item('cola'),true)
 const fries=thumbnail(renderer,item('friesPlate'))
 setProductImages((contents,durum)=>thumbnail(renderer,buildDish('plate',true,true,contents,false,durum),true),ayran,water,cola,fries)
 const wrap=buildDish('plate',true,true,[5,1,2,6],false,true)
 return {doner,ayran,water,cola,fries,durum:thumbnail(renderer,wrap)}
}
export function makeStockImages(renderer:T.WebGLRenderer){
 const add=(id:string,it:Item)=>stockImages[id]=thumbnail(renderer,it)
 foilReady(()=>add('fries',item('frozenFries')))
 for(let i=0;i<3;i++){
 const it=item('sauceSupply',i);add('sauce'+i,it);it.model.removeFromParent()
 }
 for(const [id,kind] of [['bread','raw'],['spit','replacementSpit'],['plates','plate'],['paper','paper'],['ayran','ayran'],['water','water'],['cola','cola']])add(id,item(kind))
 add('durum',item('raw',2))
 for(let i=0;i<6;i++){add('fresh'+i,item('fresh',i));add('sliced'+i,item('sliced',i))}
 const fridge=new Item('fridge','Kühlschrank')
 const material=new T.MeshLambertMaterial({color:0xb6b9b2,flatShading:true})
 const body=new T.Mesh(new T.BoxGeometry(.42,.65,.34),material);body.position.y=.325;fridge.model.add(body)
 const handle=new T.Mesh(new T.BoxGeometry(.024,.20,.025),new T.MeshLambertMaterial({color:0x343630}))
 handle.position.set(.145,.36,.18);fridge.model.add(handle);add('fridge',fridge)
}
export function stockEntries():StockEntry[]{
 // Include each physical Item once, wherever it is. Station counters are
 // separate; board items already belong to inventoryItems' loose world.
 const items=[...new Set([...inventoryItems(),...chopping.filter((it):it is Item=>!!it),...tools.filter((it):it is Item=>!!it),...spareSpits.filter((it):it is Item=>!!it),...[knifeHome,pass,drinkPass,friesPass,dirtyPass].filter((it):it is Item=>!!it)])] as Portable[]
 let clean=cleanTotal(),dirty=dirtyPlates,used=diners().reduce((n,d)=>n+(d.recipe.fries==='side'?2:1),0),paperCount=papers,bread=stock.reduce((a,b)=>a+b,0)+grills.filter(g=>!g.durum&&g.occupied&&g.time> -grace).length
 let sheets=wrapStock[0]+wrapStock[1]+grills.filter(g=>g.durum&&g.occupied&&g.time> -grace).length
 let cola=colaStock.filter(c=>c.visible).length,ayran=ayranStock.filter(c=>c.visible).length,water=waterStock.filter(c=>c.visible).length,replacements=0
 const raw=Array<number>(6).fill(0),prepared=Array<number>(6).fill(0),bulk=[0,0,0]
 for(const type of blender.input)raw[type]++
 for(const type of blender.output)prepared[type]+=2
 freshTypes.forEach((type,i)=>{if(type>=0)raw[type]+=freshCounts[i]})
 panTypes.forEach((type,i)=>{if(type>=0)prepared[type]+=veg[i]})
 for(const it of items){
 const r=it.recipe
 if(it.kind==='friesPlate')used++
 else if(it.kind==='dirtyPlate')dirty++
 else if((r?.base??it.kind)==='plate'){if(r?.onPlate||it.rawBread)used++;else clean++}
 if(it.kind==='paper'&&!r?.onPlate&&!it.rawBread)paperCount++
 if(it.kind==='raw'||it.kind==='toast'){
  if(it.variant>=2)sheets++
  else bread++
 }
 if(it.rawBread){
  if(it.rawBread.variant>=2)sheets++
  else bread++
 }
 if(it.kind==='ayran')ayran++
 if(it.kind==='cola')cola++
 if(it.kind==='water')water++
 if(it.kind==='replacementSpit')replacements++
 if(it.kind==='fresh')raw[it.variant]++
 if(it.kind==='sauceSupply')bulk[it.variant]++
 if(supplyBox(it)){
 const id=it.productId,n=it.quantity
 if(id==='durum')sheets+=n
 else if(id==='bread')bread+=n
 else if(id==='ayran')ayran+=n
 else if(id==='water')water+=n
 else if(id==='cola')cola+=n
 else if(id==='paper')paperCount+=n
 else if(id==='plates')clean+=n
 else if(id==='spit')replacements+=n
 else if(id.startsWith('fresh'))raw[Number(id.slice(5))]+=n
 else if(id.startsWith('sauce'))bulk[Number(id.slice(5))]+=n
 }
 if(it.kind==='sliced')prepared[it.variant]+=2
 if(it.kind==='portion')prepared[it.variant]++
 }
 const rows:StockEntry[]=[]
 const add=(id:string,name:string,count:number,detail:string)=>rows.push({id,name,count,detail,icon:stockImages[id]??''})
 for(let i=0;i<3;i++)add('sauce'+i,list[i+6],bulk[i]*sauceCapacity+bulkSauces[i]+sauces[i],'Tank '+bulkSauces[i]+'/'+sauceTankCapacity+' · Flasche '+sauces[i]+'/'+sauceCapacity)
 add('durum','D\u00fcr\u00fcm',sheets,'St\u00fcck verf\u00fcgbar')
 add('bread','Fladenbrot',bread,'Stück verfügbar')
 add('spit','Dönerspieße',(meatRemaining>0?1:0)+replacements,meatRemaining+' Portionen am Grill')
 const position=new T.Vector3()
 const refrigerated=looseItems().filter(it=>{it.model.getWorldPosition(position);return Math.abs(position.x+3.85)<.40&&Math.abs(position.z-4)<.32&&position.y>.25&&position.y<1.94}).length
 add('fridge','Lagerkühlschrank',refrigerated,'Eingelagerte Gegenstände')
 add('plates','Teller',clean+dirty+used,clean+' sauber · '+dirty+' schmutzig · '+used+' belegt')
 add('paper','Papier',paperCount,'Unbenutzte Blätter')
 add('ayran','Ayran',ayran,'Becher verfügbar')
 add('water','Wasser',water,'Flaschen verfügbar')
 if(owned('fryer')){
  const count=items.reduce((sum,it)=>sum+(it.kind==='frozenFries'||it.kind==='friesPlate'?1:supplyBox(it)&&it.productId==='fries'?it.quantity:0),0)
   +frozenShelves.flat().filter(bag=>bag.visible).length
  add('fries','Fertig-Pommes',count,'Portionen verfügbar')
 }
 add('cola','Cola',cola,'Dosen verfügbar')
 for(let i=0;i<6;i++){
 add('fresh'+i,vegName(i)+', roh',raw[i],'Stück verfügbar')
 add('sliced'+i,vegName(i)+', geschnitten',prepared[i],'Portionen verfügbar')
 }
 return rows
}
const chopping:(Item|null)[]=[null,null,null]
const chopQueue:number[]=[]
let chopTime=0,chopFromX=.70
const labels:Record<string,string>={knife:'Küchenmesser',replacementSpit:'Dönerspieß',trashBag:'Müllsack',dirtyPlate:'Dreckiger Teller',ayran:'Ayran',tool:'Spatel',meat:'Spatel mit Fleisch',plate:'Teller',paper:'Papier',raw:'Fladenbrot',toast:'Geröstetes Brot',burnt:'Verbranntes Brot',meal:'Döner',jar:'Gewürzdose'}
function copy(g:T.Group){
 const model=g.clone()
 model.visible=true
 model.position.set(0,0,0);model.rotation.set(0,0,0)
 return model
}
function item(kind:string,i=0){
 const it=new Item(kind,labels[kind]??list[i])
 it.variant=i
 const m=it.model
 if(kind==='plate'||kind==='dirtyPlate'||kind==='paper')m.add(copy(kind==='paper'?paper:plate))
 if(kind==='frozenFries'){it.label='Fertig-Pommes';m.add(potatoBag())}
 if(kind==='burntFries'){it.label='Verbrannte Pommes';m.add(burntPortion())}
 if(kind==='friesPlate'){it.label='Teller mit Pommes';m.add(copy(plate));const pile=potatoSticks();pile.position.y=.024;m.add(pile)}
 if(kind==='dirtyPlate')m.add(copy(stains))
 if(kind==='ayran'){m.add(ayranCup());it.radius=.055}
 if(kind==='cola'){it.label='Cola';m.add(colaCan());it.radius=.047}
 if(kind==='water'){it.label='Wasser';m.add(waterBottle());it.radius=.043}
 if(kind==='fresh'){it.label=vegName(i);m.add(wholeVegetable(i));it.radius=.08}
 if(kind==='sliced'||kind==='portion'){m.add(copy(food[vegetableId(i)]));m.children[0].position.y=.016;it.label=vegName(i)+' · geschnitten'}
 if(i>=2&&['raw','toast','burnt'].includes(kind)){
  it.label='Dürüm · '+labels[kind]
  const sheet=durumBread()
  sheet.position.y=.004
  sheet.material.color.setHex(kind==='raw'?0xffffff:kind==='toast'?0xe1aa67:0x362017)
  m.add(sheet)
  return it
 }
 if(['raw','toast','burnt'].includes(kind)){
 const g=copy(pita);g.position.y=.028;m.add(g)
 if(kind!=='raw'){
 const crust=g.children[0] as T.Mesh<T.BufferGeometry,T.MeshLambertMaterial>
 crust.material=crust.material.clone()
 toastColor(g,kind==='burnt'?-grace:0)
 const stripes=copy(marks);stripes.position.y=.028;m.add(stripes)
 }
 }
 if(kind==='sauceSupply'){
 it.label=list[i+6]+' · Nachfüllpack';m.add(refillBottle(i));it.radius=.08
 }
 if(kind==='knife'){m.add(copy(knife));it.radius=.15}
 if(kind==='replacementSpit'){
 const model=copy(spit);model.children.forEach(child=>{child.visible=true;if(child instanceof T.Group)child.scale.setScalar(1)})
 model.scale.setScalar(.68);model.position.y=-1.10*.68
 m.add(model);it.radius=.19
 }
 if(kind==='trashBag'){
 group(m);lump(0,.15,0,.33,.31,.30,'#212522')
 lump(-.05,.16,.03,.20,.25,.23,'#30332e');lump(0,.30,0,.10,.10,.10,'#191d1b')
 b(0,.345,0,.09,.028,.045,'#202320');group(null)
 it.radius=.17
 }
 if(kind==='meat'||kind==='tool'){
 m.add(copy(props.tool));m.children[0].position.y=.016
 if(kind==='meat'){
 const scoop=copy(food[5]);scoop.name='spatulaMeat';scoop.position.set(-.09,.039,0);scoop.scale.set(.74,1,.7);m.add(scoop)
 }
 }
 return it
}
function station(it:Item,p:T.Vector3){
 scene.add(it.model);it.model.position.copy(p);it.model.rotation.set(0,0,0)
 return it
}
type MixerState={input:number[],output:number[],remaining:number}
const emptyMixer=():MixerState=>({input:[],output:[],remaining:0})
let blender=emptyMixer()
const mixing=()=>owned('mixer')&&blender.input.length>0&&mains()
function tickMixer(dt:number){
 if(!mixing())return
 blender.remaining-=dt
 while(blender.remaining<=0&&blender.input.length){
  blender.output.push(blender.input.shift()!)
  if(!blender.input.length){blender.remaining=0;break}
  blender.remaining+=chopDuration
 }
 animateMixer(blender.input,blender.output,dt,blender.input.length>0)
}

const cutPieces=new T.Group()
let cuttingItem:Item|null=null
function clearCutPieces(){
 if(cuttingItem){
  const produce=cuttingItem.model.children[0]
  produce.scale.setScalar(1);produce.position.set(0,0,0);produce.rotation.set(0,0,0)
 }
 cuttingItem=null
 cutPieces.clear()
}
const knifePosition=new T.Vector3(-.17,.975,2.91)
const choppingArm=actionArm(0),steadyArm=actionArm(1),cutRig=new T.Group()
cutRig.name='cuttingHands'
export const cutCameraPosition=new T.Vector3(.32,1.68,2.19)
export const cutCameraTarget=new T.Vector3(.32,1.03,2.97)
function setChopping(it:Item,index:number){
 chopping[index]=station(it,chopSpots[index])
 it.model.scale.set(it.kind==='sliced'?.82:1,1,it.kind==='sliced'?.86:1)
}
function beginCut(){
 clearCutPieces()
 chopQueue.splice(0,chopQueue.length,...chopping.flatMap((it,i)=>it?.kind==='fresh'?[i]:[]))
 if(!chopQueue.length)return
 chopTime=chopDuration;chopFromX=knifePosition.x
 player.vx=player.vz=0
 if(knifeHome)knifeHome.model.visible=false
}
function replaceTool(it:Item|null,slot=0){
 tools[slot]?.model.removeFromParent()
 tools[slot]=it?station(it,slot>=2?new T.Vector3(.27,.989,.48):new T.Vector3(.285+slot*.19,1.88,3.28)):null
 if(it){it.model.visible=owned(slot<2?'veg':'prep');if(slot<2){it.model.rotation.z=Math.PI/2;it.model.rotateX(Math.PI/2)}}
}
function putKnife(it:Item|null){
 knifeHome?.model.removeFromParent();knifeHome=it?station(it,knifePosition.clone()):null
 if(knifeHome){knifeHome.model.rotation.set(Math.PI/2,0,0);knifeHome.model.rotateZ(-Math.PI/2);knifeHome.model.visible=owned('veg')&&!chopTime}
}
function clearBoard(){boardSlots.length=0}
function bestDish(order:ReturnType<typeof displayedOrder>){
 const served=(pass as Dish|null)?.recipe
 if(!order||submitted)return served
 const wanted=expectedContents(order)
 let best: Dish['recipe'],distance=Infinity
 const recipes=[served,...boardItems().map(id=>(looseItem(id) as Dish|undefined)?.recipe)]
 for(const recipe of recipes){
  if(!recipe?.onPlate)continue
  const missing=[...wanted]
  let penalty=Number(!!recipe.durum!==!!order.durum)*(wanted.length+13)
  for(const ingredient of recipe.contents){
   const slot=missing.indexOf(ingredient)
   if(slot<0)penalty++
   else missing.splice(slot,1)
  }
  penalty+=missing.length+Number(!!recipe.yellowSauce)
  if(penalty<distance){distance=penalty;best=recipe}
 }
 return best??served
}

const arrowOutline=[ [0,-.083],[.060,-.010],[.025,-.010],[.025,.065],[-.025,.065],[-.025,-.010],[-.060,-.010] ]
const checkOutline=[ [-.014,-.060],[.076,.042],[.054,.063],[-.015,-.017],[-.050,.015],[-.072,-.007],[-.032,-.043] ]
const markerFrames=Array.from({length:13},(_,frame)=>{
 const t=frame/12
 const shape=new T.Shape(arrowOutline.map(([x,y],i)=>new T.Vector2(
  T.MathUtils.lerp(x,checkOutline[i][0],t),T.MathUtils.lerp(y,checkOutline[i][1],t)
 )))
 shape.closePath()
 return new T.ExtrudeGeometry(shape,{depth:.027,bevelEnabled:true,bevelSize:.003,bevelThickness:.004,bevelSegments:1}).translate(0,0,-.0135)
})
const arrowColors=['#ffcb4b','#ed8e25'].map(color=>new T.Color(color))
const checkColors=['#77f2a0','#228f57'].map(color=>new T.Color(color))
const orderArrows=new T.Group();orderArrows.name='orderArrows';orderArrows.visible=false;worldHud.add(orderArrows)
const arrows=Array.from({length:10},(_,i)=>{
 const materials=arrowColors.map(color=>new T.MeshBasicMaterial({color,transparent:true,opacity:.2,depthWrite:false}))
 const mesh=new T.Mesh(markerFrames[0],materials)
 mesh.name='orderArrow'+i
 mesh.visible=false
 orderArrows.add(mesh)
 return {mesh,ingredient:-1,pointing:false,waiting:false,completedAt:-Infinity}
})
const reducedOrderMotion=matchMedia('(prefers-reduced-motion: reduce)')
let markerTime=0,guidedOrder:ReturnType<typeof displayedOrder>
function clearOrderMarkers(){
 for(const marker of arrows){
  marker.ingredient=-1;marker.pointing=false;marker.waiting=false;marker.completedAt=-Infinity
  marker.mesh.visible=false
 }
 guidedOrder=undefined
}
function drawOrderMarkers(){
 const reduced=reducedOrderMotion.matches
 for(const marker of arrows){
  if(marker.waiting&&!servingActive()){marker.waiting=false;marker.completedAt=markerTime}
  const elapsed=markerTime-marker.completedAt
  const completing=elapsed<680
  const {mesh}=marker
  mesh.visible=marker.pointing||marker.waiting||completing
  if(!mesh.visible)continue
  const morph=completing?(reduced?1:T.MathUtils.smoothstep(elapsed,0,180)):0
  const fade=completing?T.MathUtils.smoothstep(elapsed,300,680):0
  const pulse=completing&&!reduced?Math.sin(Math.PI*T.MathUtils.clamp((elapsed-75)/285,0,1))*.24:0
  mesh.geometry=markerFrames[Math.round(morph*12)]
  mesh.scale.setScalar(.5*(1+pulse)*(reduced?1:1-fade))
  mesh.material.forEach((face,i)=>{
   face.color.copy(arrowColors[i]).lerp(checkColors[i],morph)
  })
 }
}
export function orderArrowFrame(time:number){
 markerTime=time
 orderArrows.position.y=reducedOrderMotion.matches?0:Math.sin(time*.0052)*.027
 if(orderArrows.visible)drawOrderMarkers()
}
export function refreshOrderStation(atCounter:boolean){
 const order=displayedOrder(atCounter)
 const working=order?.fries==='only'?undefined:bestDish(order)
 const contents=working?.contents??[]
 orderDisplay(contents,!!drinkPass,submitted,atCounter,drinkPass?.kind==='water',drinkPass?.kind==='cola',!!friesPass)
 const activeOrder=orderArrowsEnabled()&&!submitted&&mains()?order:undefined
 orderArrows.visible=!!activeOrder
 if(activeOrder!==guidedOrder)clearOrderMarkers()
 guidedOrder=activeOrder
 if(!activeOrder)return
 const wanted=new Map<number,number>()
 for(const id of expectedContents(activeOrder))wanted.set(id,(wanted.get(id)??0)+1)
 for(const id of contents)wanted.set(id,(wanted.get(id)??0)-1)
 const missing=(id:number)=>(wanted.get(id)??0)>0
 function point(slot:number,ingredient:number,available:boolean){
  const marker=arrows[slot]
  const target=available&&missing(ingredient)
  if(target){
   marker.ingredient=ingredient;marker.waiting=false;marker.completedAt=-Infinity
  }else if(marker.ingredient>=0&&!missing(marker.ingredient)){
   marker.waiting=true;marker.ingredient=-1
  }
  marker.pointing=target
  return marker.mesh
 }
 panTypes.forEach((type,slot)=>{
  const arrow=point(slot,vegetableId(type),owned('prep')&&type>=0&&veg[slot]>0)
  arrow.position.set(panX(slot),1.275,vegetableTray.z+.05)
 })
 sauceSlots.forEach((flavor,slot)=>{
  const arrow=point(6+slot,flavor===null?-1:flavor+6,owned('prep')&&flavor!==null&&utensils[flavor+6].visible)
  arrow.position.set(sauceX(slot),1.39,.065)
 })
 const meat=point(9,5,owned('grill')&&meatRemaining>0)
 // The grill frame is fixed while its spit rotates inside it.
 const anchor=meat.position.set(spit.position.x+.34,2.04,spit.position.z)
 spit.parent?.localToWorld(anchor)
 meat.rotation.set(.19,Math.PI,0,'YXZ')
 drawOrderMarkers()
}
function boardItems(){
 for(let i=boardSlots.length-1;i>=0;i--)if(!looseItem(boardSlots[i]))boardSlots.splice(i,1)
 return boardSlots
}
function putOnBoard(item:Item){
 const position=dish.clone()
 if(boardSlots.length)position.x+=.18
 const entry=loose(item,position)
 // The bread opening is local +Z, perpendicular to the front of the prep board.
 item.model.rotation.set(0,0,0)
 boardSlots.push(entry.id)
}
function addBoard(act:boolean){
 const held=equipped() as Portable|null
 if(!held||!['plate','paper','meal'].includes(held.kind))return ''
 const slots=boardItems()
 if(slots.length>=2)return 'Brett voll'
 if(act)putOnBoard(take()!)
 return held.label+' ablegen'
}
export function buildDish(base:string,onPlate:boolean,wrapped:boolean,toppings:readonly number[],yellowSauce=false,durum=false){
 const it=item(base),m=it.model
 const hasYellow=developerContent&&yellowSauce

 if(onPlate&&durum&&wrapped){
  it.kind='meal';it.label='D\u00fcr\u00fcm'
  m.add(rolledDurum(hasYellow?[...toppings,10]:toppings))
 }else if(onPlate){
 const bottom=durum?durumBread():copy(lower)
 if(bottom instanceof T.Mesh){bottom.material.color.setHex(0xe1aa67);bottom.name='durumBase'}
 bottom.position.y=durum?.026:.035;m.add(bottom)
 const layers:T.Object3D[]=[]
 const counts=new Map<number,number>()
 for(const [index,i] of toppings.entries()){
  const count=counts.get(i)??0
  counts.set(i,count+1)
  const part=copy(food[i])
  part.name='layer'+i+(count?'_'+count:'')
  const sauce=i>=6&&i!==9
  part.userData.sauce=sauce
  const angle=index*2.39996323
  // Offset each serving across the bread and press it into the filling below.
  const x=Math.cos(angle)*(durum?.025:.017),z=Math.sin(angle)*(durum?.014:.022)
  part.rotation.y=durum?.14*Math.sin(angle):.45*Math.sin(angle)
  part.scale.set(durum?.93:.91,sauce?.82:durum?.65:.84,durum?.62:.91)
  if(i<5||i===9)arrangeVegetablePortion(part,i===9?5:i,index)
  else if(!sauce)part.children.forEach((piece,j)=>{
   piece.position.x+=.014*Math.sin(j*3.1+angle)
   piece.position.z+=.011*Math.cos(j*2.4+angle)
   piece.position.y+=.004*Math.sin(j*2.9+angle)
  })
  part.position.set(x,durum?.030:.053,(durum?.006:.040)+z)
  m.add(part);layers.push(part)
 }
 if(hasYellow&&yellowSauceLayer){
  const layer=copy(yellowSauceLayer)
  layer.name='yellowSauceLayer';layer.userData.sauce=true
  layer.position.set(0,durum?.03:.053,durum?.006:.026)
  layer.scale.z=durum?.62:.87
  m.add(layer);layers.push(layer)
 }
 const lidAngle=seatFilling(layers,durum)
  if(!durum){
  const top=copy(upper)
  top.position.set(0,.046,-.134)
  top.rotateX(-lidAngle)
  top.translateZ(.134);top.translateY(.004);m.add(top)
  if(toppings.length||hasYellow||wrapped){
  it.kind='meal';it.label=wrapped?'Döner · eingewickelt':'Döner'
  if(wrapped){
  // Lift the food a few millimetres to leave space for the bottom paper.
  for(const part of m.children.slice(1))part.position.y+=.005
  m.add(paperWrap(top))
   }
  }
  }else{
   it.label='D\u00fcr\u00fcm'
   if(toppings.length||hasYellow||wrapped)it.kind='meal'
  }
  }
 const old=it as Dish
 old.recipe={durum,base,onPlate,wrapped,contents:[...toppings],...(hasYellow?{yellowSauce:true}:{})}
 return old
}
type Dish=Item&{recipe?:{durum?:boolean,base:string,onPlate:boolean,wrapped:boolean,contents:number[],yellowSauce?:boolean}}
// A loose plate owns its recipe, independent of the preparation board.
type Portable=Dish&{rawBread?:Item}
let selectedPan=-1
export function cancelPanSelection(){selectedPan=-1}
export const choosingDish=()=>selectedPan>=0
function openBread(it?:Dish){return it?.recipe?.onPlate&&!it.recipe.wrapped}
// Limit portions to keep the dish readable and within the saved recipe limit.
function canAddTopping(contents:readonly number[],i:number){
 return contents.length<12&&contents.filter(ingredient=>ingredient===i).length<2
}
function hasRequiredToppings(contents:readonly number[]){
 const order=currentOrder()
 if(!order)return false
 const remaining=[...contents]
 return expectedContents(order).every(i=>{
  const index=remaining.indexOf(i)
  if(index<0)return false
  remaining.splice(index,1);return true
 })
}
function addTopping(id:string,target:Dish,i:number,slot=-1,scoop?:T.Object3D){
 const r=target.recipe!
 const count=r.contents.filter(ingredient=>ingredient===i).length
 const next=buildDish(r.base,true,false,[...r.contents,i],developerContent&&r.yellowSauce,!!r.durum)
 replaceLoose(id,next)
 const pan=i<5||i===9?utensils[slot>=0?slot:i===9?5:i]:undefined
 animateTopping(next.model,next.model.getObjectByName('layer'+i+(count?'_'+count:''))!,pan??props.tool,slot>=0,scoop)
 if(slot>=0){veg[slot]--;releasePan(slot);showStock()}
}
function usePan(slot:number,act:boolean){
 const type=panTypes[slot]
 if(type<0||!veg[slot])return ''
 const dishes=looseItems().filter(openBread) as Dish[]
 if(!dishes.length)return 'Zuerst Brot auflegen'
 if(dishes.every(it=>!canAddTopping(it.recipe!.contents,vegetableId(type))))return 'Maximale Portionszahl erreicht'
 const only=dishes.length===1&&boardItems().find(id=>looseItem(id)===dishes[0])
 if(only){
  if(act)addTopping(only,dishes[0],vegetableId(type),slot)
 }else{
  if(act)selectedPan=slot
 }
 return vegName(type)+' auflegen'
}
export function useLoose(id:string,act=false){
 if(kitchenBusy())return ''
 const target=looseItem(id) as Portable|undefined
 if(!target)return ''
 if(selectedPan>=0&&openBread(target)){
  const slot=selectedPan,type=panTypes[slot]
  if(type>=0&&veg[slot]){
   if(!canAddTopping(target.recipe!.contents,vegetableId(type)))return 'Maximale Portionszahl erreicht'
   if(act){selectedPan=-1;addTopping(id,target,vegetableId(type),slot)}
   return vegName(type)+' auflegen'
  }
 }
 if(act)selectedPan=-1
 if(supplyBox(target)){
  const label=pickup(id,act)
  if(!target.quantity)return label
  return label+' \u00b7 RMB '+tr('Einzeln entnehmen')
 }
 const r=target.recipe
 if(boardItems().includes(id)&&equipped()?.kind==='plate'&&!(equipped() as Portable).recipe?.onPlate&&!(equipped() as Portable).rawBread)return addBoard(act)
 if(target.kind!=='plate'&&target.kind!=='paper'&&!r)return pickup(id,act)
 const held=equipped()
 const contents=[...(r?.contents??[])]
 const surface=r?.base??target.kind
 if(target.rawBread){
 if(held)return pickup(id,act)
 if(!space())return 'Hotbar voll'
 if(act&&give(target.rawBread))replaceLoose(id,item(surface))
 return 'Brot wieder nehmen'
 }
 if(r?.onPlate&&!r.wrapped){
 const action=season(held,r,act,id)
 if(action)return action
 }
 if(surface==='plate'&&!r?.onPlate&&!target.rawBread&&held?.kind==='meal'&&(held as Dish).recipe?.base==='paper'){
 const recipe=(held as Dish).recipe!
 if(act){take();replaceLoose(id,buildDish('plate',true,recipe.wrapped,recipe.contents,developerContent&&recipe.yellowSauce,!!recipe.durum))}
 return 'Döner auf Teller legen'
 }
 if(!r?.onPlate&&held&&(held.kind==='raw'||held.kind==='toast')){
 if(act){
 const bread=take()!
 if(bread.kind==='toast')replaceLoose(id,buildDish(surface,true,false,contents,false,bread.variant>=2))
 else{
 const tray:Portable=item(surface)
 tray.rawBread=bread
 tray.model.add(bread.model)
 bread.model.position.set(0,surface==='plate'?.022:.008,0);bread.model.rotation.set(0,0,0)
 replaceLoose(id,tray)
 }
 }
 return held.kind==='toast'?'Geröstetes Brot ablegen · '+labels[surface]:held.label+' auf '+labels[surface]+' legen'
 }
 if(r?.onPlate&&!r.wrapped){
 const i=held?.kind==='meat'&&!cut?5:held?.kind==='sliced'||held?.kind==='portion'?vegetableId(held.variant):-1
 if(i>=0){
 if(!canAddTopping(contents,i))return 'Maximale Portionszahl erreicht'
 if(act){
 take();if(i===5)give(item('tool',held!.variant))
 addTopping(id,target,i,-1,i===5?held?.model.getObjectByName('spatulaMeat'):undefined)
 }
 return list[i]+' auflegen'
 }
 if(held?.kind==='paper'&&!(held as Portable).recipe?.onPlate&&!(held as Portable).rawBread&&(contents.length||developerContent&&r.yellowSauce)){
 if(tutorialActive()&&customerIndex()===0&&!hasRequiredToppings(contents))return 'Zuerst die bestellten Zutaten belegen'
 if(act){
 const wrapped=buildDish(surface,true,true,contents,developerContent&&r.yellowSauce,!!r.durum)
 take();replaceLoose(id,wrapped)
 if(r.durum)animateDurum(wrapped.model,target.model)
 else animateWrap(wrapped.model,wrapped.model.children.at(-1) as T.Group)
 }
 return r.durum?'D\u00fcr\u00fcm einwickeln':'Döner einwickeln'
 }
 if(!contents.length&&!(developerContent&&r?.yellowSauce)&&!held){
 if(!space())return 'Hotbar voll'
 if(act&&give(item('toast',r.durum?2:0)))replaceLoose(id,item(surface))
 return 'Brot wieder nehmen'
 }
 }
 return pickup(id,act)
}
// The original printed triangle, with the folds kept clear of the bread.
const wrapMaterial=new T.MeshLambertMaterial({
 map:canvas(256,256,c=>{
 c.fillStyle='#ffebc1';c.fillRect(0,0,256,256)
 c.fillStyle='#bf3520';c.textAlign='center'
 c.font='900 25px Arial';c.fillText('KEBAP SHIFT',128,172,168)
 c.fillRect(48,178,160,3);c.font='bold 14px monospace';c.fillText('D Ö N E R',128,202)
 for(let y=8;y<255;y+=19)for(let x=6;x<255;x+=20){
 if(y>144&&y<212)continue
 c.fillRect(x,y,5,3)
 }
 }),side:T.DoubleSide
})
function paperWrap(top:T.Group){
 const g=new T.Group()
 const positions:number[]=[],uvs:number[]=[]
 const radius=flatbreadRadius+.010
 // Follow the rear arc of the flatbread and leave the front open.
 const start=-Math.asin(.058/radius),end=Math.PI-start,segments=18
 const upperEdge:T.Vector3[]=[],lowerEdge:T.Vector3[]=[]
 const coordinates:{x:number,z:number}[]=[]
 for(let i=0;i<=segments;i++){
 const a=start+(end-start)*i/segments
 const edge=flatbreadRim(-a)+.019
 const x=edge*Math.cos(a),z=i===0||i===segments?.058:-edge*Math.sin(a)
 coordinates.push({x,z})
 upperEdge.push(new T.Vector3(x,.027,z).applyQuaternion(top.quaternion).add(top.position))
 lowerEdge.push(new T.Vector3(x,.024,z))
 }
 function vertex(p:T.Vector3,x:number,z:number,mirror=false){
 positions.push(p.x,p.y,p.z)
 uvs.push(.5+(mirror?-x:x)/.35,.5-(z+.048)/.25)
 }
 const upperCenter=new T.Vector3(0,.027,.058).applyQuaternion(top.quaternion).add(top.position)
 const lowerCenter=new T.Vector3(0,.024,.058)
 for(let i=0;i<segments;i++){
 const a=coordinates[i],b=coordinates[i+1]
 // Matching curved paper panels on both sides of the bread.
 vertex(upperCenter,0,.058);vertex(upperEdge[i],a.x,a.z);vertex(upperEdge[i+1],b.x,b.z)
 vertex(lowerCenter,0,.058,true);vertex(lowerEdge[i+1],b.x,b.z,true);vertex(lowerEdge[i],a.x,a.z,true)
 // Joined side folds, with no gaps or protruding triangular corners.
 vertex(lowerEdge[i],a.x,.078);vertex(lowerEdge[i+1],b.x,.078);vertex(upperEdge[i+1],b.x,b.z)
 vertex(lowerEdge[i],a.x,.078);vertex(upperEdge[i+1],b.x,b.z);vertex(upperEdge[i],a.x,a.z)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
 geo.computeVertexNormals()
 g.add(new T.Mesh(geo,wrapMaterial))
 return g
}
const utensils:T.Group[]=[]
const sauceSlots:(number|null)[]=[0,1,2]
const tongRack=new T.Group()
function positionSauceTubes(){
 sauceSlots.forEach((flavor,slot)=>{
  if(flavor!==null)utensils[flavor+6].position.x=sauceX(slot)
 })
}
function setupUtensils(){
 scene.add(tongRack);tongRack.visible=owned('prep')
 for(let i=0;i<9;i++){
 if(i>=6){utensils.push(props['sauce'+(i-6)]);continue}
 const g=new T.Group();group(g)
 const handles:T.Mesh[]=[];tongHandles.push(handles)
 for(const side of [-1,1]){
 b(0,0,side*.022,.258,.012,.014,'#bbbcbc').rotation.y=side*.128
 const handle=b(.069,0,side*.015,.103,.024,.021,'#9b9d92');handle.rotation.y=side*.128;handles.push(handle)
 b(-.131,0,side*.037,.063,.029,.009,'#dcdedc')
 for(let j=0;j<4;j++)b(-.151+j*.013,-.012,side*.032,.005,.009,.009,'#dedace')
 }
 cy(.124,0,0,.014,.025,'#545755')
 // The handle rests on the front rim, beside the label.
 // The jaws point down into the ingredient tray.
 group(null)
 g.position.set(panX(i)-.04,vegetableTray.tongRest,.092)
 g.rotation.set(0,1.24+Math.PI,.15,'YXZ')
 utensils.push(g);tongRack.add(g)
 }
}
function serving(i:number){
 const it=new Item('sauce',list[i])
 it.variant=i
 const model=copy(utensils[i])
 // During restore the station meshes still show the previous world's levels.
 const level=sauces[i-6]/sauceCapacity,fill=model.getObjectByName('fill')!
 fill.visible=level>0;fill.scale.y=.16*level;fill.position.y=.08*level
 it.label=list[i]+' · '+sauces[i-6]+'/'+sauceCapacity
 it.model.add(model)
 return it
}
class MysteryBottle extends Item{
 constructor(public servings=0){
  super('mysteryBottle','???')
  const shape=serving(6).model.children[0]
  shape.getObjectByName('sauceLabel')?.removeFromParent()
  const shell=shape.getObjectByName('shell') as T.Mesh
  shell.material=new T.MeshLambertMaterial({color:0x151519,transparent:true,opacity:.61,depthWrite:false})
  for(const name of ['cap','nozzle','fill']){
   const mesh=shape.getObjectByName(name) as T.Mesh
   mesh.material=new T.MeshLambertMaterial({color:name==='fill'?0xf1bd23:0x1e1e21})
  }
  this.model.add(shape)
  this.refresh()
 }
 refresh(){
  const fill=this.model.getObjectByName('fill')!
  const level=this.servings/sauceCapacity
  fill.visible=level>0;fill.scale.y=.16*level;fill.position.y=.08*level
  this.label=this.servings?'Gelbe Soße':'???'
  this.png=''
 }
}
function showMysteryBottle(){
 if(mysteryBottleDisplay)mysteryBottleDisplay.model.visible=!mysteryBottleTaken&&owned('cold')
}
function season(current:Item|null,recipe:NonNullable<Dish['recipe']>,act:boolean,id:string){
 if(developerContent&&current instanceof MysteryBottle){
  if(recipe.yellowSauce)return 'Maximale Portionszahl erreicht'
  if(!current.servings)return 'Soßenflasche leer'
  if(act){
   const next=buildDish(recipe.base,true,false,recipe.contents,true,!!recipe.durum)
   replaceLoose(id,next)
   animateSauce(next.model,next.model.getObjectByName('yellowSauceLayer')!,current.model,sauceCapacity)
   current.servings--;current.refresh()
  }
  return 'Gelbe Soße auflegen'
 }
 if(current?.kind!=='sauce')return ''
 const i=current.variant
 if(!canAddTopping(recipe.contents,i))return 'Maximale Portionszahl erreicht'
 if(!sauces[i-6])return 'Soßenflasche leer · an der Tube auffüllen'
 if(act){
 sauces[i-6]--;showStock();take();give(serving(i))
 const next=buildDish(recipe.base,true,false,[...recipe.contents,i],developerContent&&recipe.yellowSauce,!!recipe.durum)
 replaceLoose(id,next)
 const count=recipe.contents.filter(id=>id===i).length
  animateSauce(next.model,next.model.getObjectByName('layer'+i+(count?'_'+count:''))!,current.model,sauceCapacity)
 }
 return list[i]+' auflegen'
}
function initItems(){
 setupUtensils()
 if(developerContent){
  const {x,y,z}=mysteryBottleSpot
  mysteryBottleDisplay=new MysteryBottle()
  mysteryBottleDisplay.model.name='hiddenSauceBottle'
  station(mysteryBottleDisplay,new T.Vector3(x,y,z))
  showMysteryBottle()
 }
 group(plate);cy(0,.009,0,.163,.018,'#fdf5db');cy(0,.020,0,.137,.005,'#e5e0ca')
 setupStains();setupWashRig();setupMarkers()
 group(paper);b(0,.004,0,.284,.008,.346,'#ffeac4')
 group(knife);b(0,-.015,0,.26,.061,.007,'#c8d0ce');b(.19,.012,0,.137,.04,.031,'#412f29')
 group(null)
 for(const {upper,lower,hand} of [choppingArm,steadyArm])cutRig.add(upper,lower,hand)
 scene.add(cutRig,cutPieces);knife.visible=cutRig.visible=false

 for(let i=0;i<rackCapacity;i++){
  const slot=item('dirtyPlate').model
  slot.rotation.z=Math.PI/2
  slot.position.set((i-4.5)*.06+.009,.44,0)
  washerRack.add(slot)
  washerSlots.push(slot)
 }
 for(const g of [plate,paper,props.tool ])g.removeFromParent()
 for(let i=0;i<cleanLimit;i++){
  for(const [side,row] of [dirtyStack,stack].entries()){
   const g=side?copy(plate):item('dirtyPlate').model
   placeInRack(g,side,i,sinkOffsetX)
   row.push(g);scene.add(g);collisionGroups.push(g)
   const spare=copy(plate)
   placeOnShelf(spare,side,i,sinkOffsetX)
   reserveModels[side].push(spare);scene.add(spare);collisionGroups.push(spare)
  }
 }
 resetMeal()
}
export const occupied=()=>!!pass||!!drinkPass
function restoreLooseItem(it:Item){
 const p=it as Portable,r=p.recipe
 // Meals keep their recipe and the original plate/paper, including raw bread.
 if((r?.onPlate||p.rawBread)&&boardItems().length<2){
 putOnBoard(it);return
 }
 if(!r?.onPlate&&!p.rawBread){
 if(it.kind==='knife'&&!knifeHome){putKnife(it);return}
 if(it.kind==='tool'||it.kind==='meat'){
 const slot=tools[it.variant]?tools.slice(0,2).findIndex(t=>!t):it.variant
 if(slot>=0&&slot<2){replaceTool(it,slot);return}
 }
 if(it.home){returnToDrawer(it);return}

 if(it.kind==='plate'&&plates<cleanLimit){plates++;return}
 if(it.kind==='plate'&&reserves.some(n=>n<cleanLimit)){reserves[reserves.findIndex(n=>n<cleanLimit)]++;return}
 if(it.kind==='dirtyPlate'&&dirtyPlates<dirtyStack.length){dirtyPlates++;return}
 if(it.kind==='paper'&&papers<paperStack.length){papers++;return}
 if(it.kind==='sauce'&&it.variant>=6&&it.variant<=8&&!utensils[it.variant].visible){utensils[it.variant].visible=true;return}
 if(it.kind==='raw'&&it.variant>=2){if(wrapStock[it.variant-2]<10)wrapStock[it.variant-2]++;return}
 if(it.kind==='raw'&&stock[it.variant]<4){stock[it.variant]++;return}
 if(it.kind==='fresh'){const slot=availableSlot(freshTypes,freshCounts,it.variant,1,6);if(slot>=0){fillFresh(slot,it.variant,1);return}}
 if(it.kind==='sliced'){const slot=availablePan(it.variant,2);if(slot>=0){fillPan(slot,it.variant,2);return}}
 if(it.kind==='ayran'||it.kind==='water'||it.kind==='cola'){
 const cup=(it.kind==='cola'?colaStock:it.kind==='water'?waterStock:ayranStock).find(c=>!c.visible)
 if(cup){cup.visible=true;return}
 }
 }
 // Anything without a free home stays intact on the dry-storage shelf.
 // Retain references only while it is actually waiting there (not in a hand).
 for(let i=recovered.length-1;i>=0;i--)if(!recovered[i].model.userData.recallId||looseItem(recovered[i].model.userData.recallId)!==recovered[i])recovered.splice(i,1)
 it.model.position.set(0,0,0);it.model.rotation.set(0,0,0)
 const shape=new T.Box3().setFromObject(it.model),height=shape.max.y-shape.min.y
 let spot:T.Vector3|null=null
 for(const shelf of [.705,1.210,1.715]){
 for(const x of [-3.01,-2.61,-2.21]){
 if(x+shape.min.x< -3.225||x+shape.max.x> -1.995)continue
 let top=shelf
 for(const stored of recovered){
 const box=new T.Box3().setFromObject(stored.model)
 if(box.max.x+.025<x+shape.min.x||box.min.x-.025>x+shape.max.x||box.max.y<shelf-.001)continue
 top=Math.max(top,box.max.y+.025)
 }
 if(shelf<1.715&&top+height>shelf+.465)continue
 const p=new T.Vector3(x,top-shape.min.y,3.85)
 if(!spot||p.y<spot.y)spot=p
 }
 if(spot)break
 }
 const o=loose(it,spot!);o.recalled=true
 it.model.userData.recallId=o.id;recovered.push(it)
}
function recallItems(){
 finishRecallTutorial()
 const count=recallLoose(new Set(boardItems()),restoreLooseItem)
 showStock()
 blink=2;message=count?count+' Gegenstände zurückgeholt':'Keine losen Gegenstände'
}
export function resetMeal(){
 fryerApproach=null;player.vx=player.vz=0
 clearShelfFocus()
 stockHoverFrame(1)
 restoreFrying()
 if(developerContent){mysteryBottleTaken=false;showMysteryBottle()}
 resetGuestOil()
 finishServing();selectedPan=-1
 clearOrderMarkers()
 submitted=false;bellTime=recallTime=0;props.recallButton.position.y=.874;review='';carriedFood=null;recovered.length=0
 frozenShelves.flat().forEach(bag=>bag.visible=false)
 resetOrders();resetGuest();resetDelivery();[...ayranStock,...waterStock,...colaStock].forEach(cup=>cup.visible=false)
 spareSpits.forEach(it=>it?.model.removeFromParent());spareSpits.fill(null)
 friesPass?.model.removeFromParent();friesPass=null
 drinkPass?.model.removeFromParent();drinkPass=null
 sauceSlots.splice(0,3,0,1,2);positionSauceTubes()
 utensils.forEach(g=>g.visible=true)
 clearItems();clearBoard();replaceTool(item('tool',0),0);replaceTool(item('tool',1),1);replaceTool(null,2);replaceTool(null,3);putKnife(item('knife'))
 freshCounts.fill(0);freshTypes.fill(-1);panTypes.fill(-1);wasteCounts.fill(0);showWaste();returnNotice.hidden=true;binOpen=closingBin=false;outsideBinLid.rotation.x=0;resetDisposal();incomingWaste.forEach((_,model)=>model.removeFromParent());incomingWaste.clear()
 pass?.model.removeFromParent();pass=null
 clearCutPieces()
 chopping.forEach(it=>it?.model.removeFromParent());chopping.fill(null);chopQueue.length=0;chopTime=0;knife.visible=cutRig.visible=false
 dirtyPass?.model.removeFromParent();dirtyPass=null
 washerMotion=0;positionDishwasher()
 blender=emptyMixer();mixerAudio(false)
 washer=emptyWasher();cancelWash();carvingTool=undefined;blink=cut=stabTime=spatulaTime=0;plates=0;dirtyPlates=0;reserves.fill(0)
 grills.forEach((grill,i)=>{
 grill.placement=0;grill.sheet.position.set(grill.z-4.05,1.103,3);grill.sheet.rotation.x=0;grill.durum=grill.occupied=grill.closed=false;grill.time=breadTime;grill.heat=9;showHeat(i)
 props['lid'+i].rotation.z=1.36;timer(grill)
 })
 wrapStock.fill(0);stock.fill(0);veg.fill(0);sauces.fill(0);bulkSauces.fill(0);papers=0;meatRemaining=0;showStock()
}
function updateCut(dt:number){
 if(!chopTime)return
 let remaining=Math.max(0,dt)
 while(chopTime>0&&remaining>=chopTime){
 remaining-=chopTime
 clearCutPieces()
 const index=chopQueue.shift()!,old=chopping[index]!
 old.model.removeFromParent();setChopping(item('sliced',old.variant),index)
 chopFromX=chopSpots[index].x
 chopTime=chopQueue.length?chopDuration:0
 }
 if(!chopTime){
 knife.visible=cutRig.visible=false
 if(knifeHome)knifeHome.model.visible=true
 return
 }
 chopTime-=remaining
 const index=chopQueue[0],workpiece=chopping[index]!
 const {profile,settle,completed,x,z,lift,roll}=vegetableCutPose(workpiece.variant,chopDuration-chopTime,chopDuration)
 const spot=chopSpots[index]
 if(cuttingItem!==workpiece){
  clearCutPieces()
  cuttingItem=workpiece
  cutPieces.position.copy(spot)
  for(let i=0;i<profile.strokes;i++)cutPieces.add(cutVegetable(workpiece.variant))
 }
 const raw=workpiece.model.children[0]
 raw.rotation.set(0,workpiece.variant===4?Math.PI/2:.17*Math.sin(workpiece.variant),profile.tilt*settle)
 // Keep the remaining piece over the board as slices peel away.
 const remainingSize=Math.max(.20,1-completed/profile.strokes*.83)
 raw.scale.set(workpiece.variant===4?1:remainingSize,1,workpiece.variant===4?remainingSize:1)
 raw.position.set(completed/profile.strokes*.036,profile.tilt>.9?.041*settle:0,0)
 cutPieces.children.forEach((piece,i)=>{
  piece.visible=i<completed
  piece.position.set(-.088+i*.028,.003+i*.003,.059+.017*Math.sin(i*2.7))
  piece.rotation.y=i*.91
 })
 knife.visible=cutRig.visible=true
 knife.position.set(T.MathUtils.lerp(chopFromX,spot.x+x,settle),spot.y+.041+profile.lift*lift+.15*(1-settle),spot.z+z)
 knife.rotation.set(0,Math.PI*.53,roll,'YXZ')
}
function transformCustomer(index:number){
 if(tutorialActive())return false
 const activeCustomer=index===customerIndex()
 const position=transformGuest(index)
 if(!position||!cancelOrder(index))return false
 if(activeCustomer){submitted=false;carriedFood?.removeFromParent();carriedFood=null;review=''}
 const drop=loose(item('replacementSpit'),position.clone().add(new T.Vector3(0,.35,0)))
 drop.fall=true;drop.velocity.y=.6
 blink=2;message='Dönerspieß gedroppt';transformSound(position.x,position.z)
 return true
}
function hitGuestWithSpatula(index:number,source?:T.Vector3,point?:T.Vector3){
 const result=spatulaHitGuest(index,source,point)
 if(!result)return false
 if(result==='waiting-active'){
  submitted=false;submittedCorrect=false;carriedFood?.removeFromParent();carriedFood=null;review=''
 }
 return true
}
export function strikeGuest(index:number,act=false,contact?:T.Vector3){
 const kind=equipped()?.kind
 if(chopTime||tutorialActive())return ''
 if(kind==='knife'){
  if(stabTime)return ''
  if(act){if(!transformCustomer(index))return '';stabTime=.32}
  return 'Zustechen'
 }
 if(kind==='tool'||kind==='meat'){
  if(spatulaTime)return ''
  if(act){
   if(!hitGuestWithSpatula(index,new T.Vector3(player.x,player.y+player.eye,player.z),contact))return ''
   spatulaTime=.38
  }
  return 'Mit dem Spatel schlagen'
 }
 return ''
}
const throwRay=new T.Ray()
const throwDirection=new T.Vector3(),buildArea=new T.Box3(),impactPoint=new T.Vector3()
function projectileImpact(it:Item,id:string,from:T.Vector3,to:T.Vector3,landing:boolean,bounds?:T.Box3,velocity?:T.Vector3){
 if(bounds&&(it.kind==='trashBag'||supplyBox(it))){
  const carton=supplyBox(it)&&it.quantity===0
  if(!carton&&it.kind!=='trashBag')return false
  const hitsBin=(x:number,z:number,width:number,depth:number,top:number)=>
   bounds.max.x>=x-width-.025&&bounds.min.x<=x+width+.025&&
   bounds.max.z>=z-depth-.025&&bounds.min.z<=z+depth+.025&&
   bounds.min.y<=top+.03&&bounds.max.y>=.1
  if(binOpen&&outsideBinLid.rotation.x< -1.2&&it.kind==='trashBag'&&velocity&&velocity.y<0&&
     bounds.min.y<=outsideBin.top+.045&&bounds.min.y>=outsideBin.top-.12&&
     Math.abs(to.x-outsideBin.x)<.94&&Math.abs(to.z-outsideBin.z)<.46&&removeLoose(id)){
   scene.add(it.model)
   incomingWaste.set(it.model,{start:to.clone(),elapsed:0,item:it})
   return true
  }
  if(carton){
   const index=wasteLayers.findIndex((layers,i)=>{
    const {x,z}=layers[0].parent!.position
    return fitsWaste(i,it.kind)&&hitsBin(x,z,.275,.275,.74)
   })
   if(index>=0&&removeLoose(id)){addWaste(index,it.kind);return true}
  }
  return false
 }
 if(it instanceof FurniturePackage&&bounds){
 if(!entered()||!insideShop(to.x,to.z))return false
 const area=furnitureBounds(it.furnitureId)
 if(area.isEmpty()||!area.intersectsBox(bounds))return false
 if(buildArea.copy(area).expandByScalar(.24).containsPoint(impactPoint.set(player.x,.9,player.z)))return false
 if(!installFurniture(it.furnitureId))return false
 removeLoose(id);hideFurniturePreviews();updateFurniture();indexSurfaces()
 registerSound();blink=2;message='Express-Aufbau!'
 return true
 }
 if(!['knife','tool','meat'].includes(it.kind)||landing)return false
 throwDirection.subVectors(to,from)
 const distance=throwDirection.length()
 if(distance<.0001)return false

 throwRay.set(from,throwDirection.divideScalar(distance))
 const spatula=it.kind==='tool'||it.kind==='meat'
 if(spatula){const target=guestTargetSegment(from,to,true,.15);return !!target&&hitGuestWithSpatula(target.index,from,target.point)}
 const target=guestTarget(throwRay,distance+.025,false,false,false)
 return !!target&&transformCustomer(target.index)
}
export function extractUnit(box:SupplyBox){
 if(!box.quantity||!space()||kitchenBusy())return
 if(!give(unitItem(box.productId)))return
 box.quantity--
 box.opened=box.quantity===0
 box.refresh()
}
function unitItem(id:ProductId){
 if(id==='fries')return item('frozenFries')
 if(id==='durum')return item('raw',2)
 if(id==='bread')return item('raw')
 if(id==='ayran')return item('ayran')
 if(id==='cola')return item('cola')
 if(id==='water')return item('water')
 if(id==='paper')return item('paper')
 if(id==='plates')return item('plate')
 if(id==='spit')return item('replacementSpit')
 if(id.startsWith('fresh'))return item('fresh',Number(id.slice(5)))
 return item('sauceSupply',Number(id.slice(5)))
}
const stockBounds=new WeakMap<T.Group,T.Box3>()
const hitPoint=new T.Vector3(),stockCenter=new T.Vector3()
let raised:T.Group|undefined
const floating=new Map<T.Group,{base:number,progress:number,time:number}>()
export function clearShelfFocus(){
 raised=undefined
}
export function stockHoverFrame(dt:number){
 if(raised?.visible&&!floating.has(raised))floating.set(raised,{base:raised.position.y,progress:0,time:0})
 for(const [unit,state] of floating){
  const active=unit===raised&&unit.visible
  state.progress=unit.visible?T.MathUtils.clamp(state.progress+(active?1:-1)*dt/.21,0,1):0
  state.time+=dt
  const lift=T.MathUtils.smoothstep(state.progress,0,1)
  unit.position.y=state.base+lift*(.028+.003*Math.sin(state.time*4.5))
  if(!state.progress)floating.delete(unit)
 }
}
export function aimShelf(id:string,ray:T.Ray){
 if(/^bread[0-3]$/.test(id)){
  const i=Number(id.slice(5))
  const stack=i<2?loaves[i]:wraps[i-2]
  const count=i<2?stock[i]:wrapStock[i-2]
  raised=stack[count-1]
  return raised
 }
 const fresh=/^fresh[0-5]$/.test(id)
 const row=fresh?freshStock[Number(id.slice(5))]:id.startsWith('coldShelf')?frozenShelves[Number(id.slice(9))]:drinkShelf(id)?.items
 if(!row)return
 if(!fresh){
  const door=doors.find(d=>d.id===(id.startsWith('coldShelf')?'cold':'drinks'))!
  if(!door.open||door.t<.85)return
 }
 let nearest=Infinity
 let gap=Infinity
 for(const unit of row){
  if(!unit.visible)continue
  let bounds=stockBounds.get(unit)
  if(!bounds){
   bounds=new T.Box3().setFromObject(unit,true).expandByScalar(.006)
   // Produce can change type on refill. Aim at its resting position even while bobbing.
   if(fresh){
    const offset=(floating.get(unit)?.base??unit.position.y)-unit.position.y
    bounds.translate(stockCenter.set(0,offset,0).applyQuaternion(unit.parent!.quaternion))
   }
   stockBounds.set(unit,bounds)
  }
  if(!ray.intersectBox(bounds,hitPoint)){
   // A narrow gap between packages still selects the closest visible unit.
   if(nearest===Infinity){
    ray.closestPointToPoint(bounds.getCenter(stockCenter),hitPoint)
    const miss=bounds.distanceToPoint(hitPoint)
    if(miss<gap){gap=miss;raised=unit}
   }
   continue
  }
  const distance=hitPoint.distanceToSquared(ray.origin)
  if(distance<nearest){
   nearest=distance
   raised=unit
  }
 }

 return raised
}
function stockDelivery(id:string,act:boolean){
 const held=equipped()
 const box=supplyBox(held)?held:null
 if(id.startsWith('spitRack')){
 const index=Number(id.slice(8)),stored=spareSpits[index]
 if(held?.kind==='replacementSpit'||box?.productId==='spit'&&box.quantity>0){
 if(stored)return 'Haken belegt'
 if(index!==0)return ''
 if(act){const it=box?unitItem('spit'):take()!;if(box){box.quantity--;box.opened=true;box.refresh()}spareSpits[index]=station(it,new T.Vector3(spareSpitRackX,1.43,3.97))}
 return 'Dönerspieß aufhängen'
 }
 if(stored){if(!space())return 'Hotbar voll';if(act&&give(stored))spareSpits[index]=null;return 'Dönerspieß nehmen'}
 return ''
 }
 const frozen=id.startsWith('coldShelf')?frozenShelves[Number(id.slice(9))]:undefined
 const singleBag=held?.kind==='frozenFries'?frozen:undefined
 if(frozen&&!singleBag){
  const door=doors.find(d=>d.id==='cold')!
  if(!door.open||door.t<.85)return ''
  const bag=raised&&frozen.includes(raised)&&raised.visible?raised:undefined
  if(!bag&&frozen.some(it=>it.visible)&&box?.productId!=='fries')return box?'Regalplatz belegt':''
  if(box?.productId!=='fries'&&bag){
   if(box?.quantity)return 'Regalplatz belegt'
   if(!space())return 'Hotbar voll'
   if(act&&give(item('frozenFries')))bag.visible=false
   return 'Pommes-Tüte nehmen'
  }
 }
 if(!box&&!singleBag)return ''
 if(box?.productId==='fries'&&/^(supplyShelf|woodShelf)/.test(id))return 'Im Lagerkühlschrank lagern'
 if(id.startsWith('supplyShelf')||id.startsWith('coldShelf')||id.startsWith('woodShelf')){
 if(id.startsWith('coldShelf')&&(!doors.find(d=>d.id==='cold')!.open||doors.find(d=>d.id==='cold')!.t<.85))return ''
 const cold=id.startsWith('coldShelf'),wood=id.startsWith('woodShelf')
 const suffix=id.slice(cold?9:wood?9:11).split('_')
 const level=Number(suffix[0]),requested=!cold&&suffix.length>1?Number(suffix[1]):undefined
 const y=(cold?.32+level*.37:wood?.16+level*.48:.18+level*.505)+.023
 const z=cold?4:wood?7.23:3.85
 const spots=cold?[-3.85]:wood?[-2.29,-1.65,-1.01,-.37]:[-2.90,-2.36]
 const occupied=looseItems()
 const position=new T.Vector3()
 const free=(x:number)=>!occupied.some(it=>{it.model.getWorldPosition(position);return Math.abs(position.x-x)<.40&&Math.abs(position.y-y)<.27&&Math.abs(position.z-z)<.31})
 const x=requested===undefined?spots.find(free):spots[requested]!==undefined&&free(spots[requested])?spots[requested]:undefined
 if(x===undefined)return 'Regalplatz belegt'
 if(singleBag){
  const spot=singleBag.find(unit=>!unit.visible)
  if(!spot)return 'Vorrat voll'
  if(act){take();spot.visible=true;showStock()}
  return 'Pommes-Tüte zurücklegen'
 }
 if(!box)return ''
 if(frozen&&box.productId==='fries'){
  const freeBags=frozen.filter(bag=>!bag.visible)
  const amount=Math.min(freeBags.length,box.quantity)
  if(!amount)return 'Vorrat voll'
  if(act){
   for(const bag of freeBags.slice(0,amount))bag.visible=true
   box.quantity-=amount
   box.opened=true
   box.refresh()
   showStock()
  }
  return 'Fertig-Pommes einräumen - '+amount
 }
 if(act){
  box.opened=false;box.refresh()
  const stored=take()!,record=loose(stored,new T.Vector3(x,y,z))
  record.item.model.rotation.y=wood?Math.PI:0
 }
 return 'Kiste ins Regal stellen'
 }
 if(!box)return ''
 if(!box.quantity&&id.startsWith('fresh')){
 const slot=Number(id.slice(5)),type=freshTypes[slot],amount=freshCounts[slot]
 if(!amount||type<0)return ''
 if(act){
 box.productId=('fresh'+type) as ProductId;box.quantity=amount;box.opened=true;box.refresh()
 freshCounts[slot]=0;freshTypes[slot]=-1;showStock()
 }
 return vegName(type)+' in Karton zurücklegen · '+amount
 }
 if(!box.quantity)return ''
 const kind=box.productId
 const shelf=drinkShelf(id)
 let amount=0
 let transfer:()=>void=()=>{}
 if(kind==='durum'&&/^bread[23]$/.test(id)){
 const slot=Number(id.slice(5))-2
 amount=Math.min(box.quantity,10-wrapStock[slot])
 transfer=()=>{wrapStock[slot]+=amount}
 }else if(kind==='bread'&&/^bread[01]$/.test(id)){
 const i=Number(id.slice(5));amount=Math.min(box.quantity,4-stock[i]);transfer=()=>{stock[i]+=amount}
 }else if(kind.startsWith('fresh')&&id.startsWith('fresh')){
 const slot=Number(id.slice(5)),type=Number(kind.slice(5))
 if(!accepts(freshTypes,slot,type))return 'Andere Zutat im Fach'
 amount=Math.min(box.quantity,6-freshCounts[slot]);transfer=()=>fillFresh(slot,type,amount)
 }else if(kind.startsWith('sauce')&&id==='sauceRefill'+kind.slice(5)){
 const i=Number(kind.slice(5))
 amount=Math.min(box.quantity,Math.floor((sauceTankCapacity-bulkSauces[i])/sauceCapacity))
 transfer=()=>{bulkSauces[i]+=amount*sauceCapacity}
 }else if(shelf?.kind===kind){
 const door=doors.find(d=>d.id==='drinks')!
 if(!door.open||door.t<.85)return 'Kühlschrank öffnen'
 const empty=shelf.items.filter(c=>!c.visible);amount=Math.min(box.quantity,empty.length);transfer=()=>empty.slice(0,amount).forEach(c=>c.visible=true)
 }else if(kind==='plates'&&(id==='plate'||slotIndex(id)>=0)){
 const slot=slotIndex(id)
 amount=Math.min(box.quantity,cleanLimit-(slot<0?plates:reserves[slot]))
 transfer=()=>{if(slot<0)plates+=amount;else reserves[slot]+=amount}
 }else if(kind==='paper'&&id==='paper'){
 amount=Math.min(box.quantity,paperStack.length-papers);transfer=()=>{papers+=amount}
 }else if(kind==='spit'&&id==='spit'){
 if(meatRemaining)return 'Spieß noch nicht leer'
 amount=1;transfer=()=>{meatRemaining=spitPortions}
 }else return ''
 if(!Number.isSafeInteger(amount)||amount<=0||amount>box.quantity)return 'Vorrat voll'
 if(act){
  const remaining=box.quantity-amount
  transfer()
  box.quantity=remaining
  box.opened=true
  box.refresh()
  showStock()
  if(remaining===0)tutorialMarkStocked(kind)
 }
 return product(kind).name+' einräumen · '+amount
}
function drinkShelf(id:string){
 if(id==='water')return {kind:id,items:waterStock}
 if(id==='cola')return {kind:id,items:colaStock}
 const i=ayranShelfIds.findIndex(shelf=>shelf===id)
 if(i>=0)return {kind:'ayran',items:ayranStock.slice(i*ayranShelfSize,(i+1)*ayranShelfSize)}
}
export function cook(id:string,act=false):string{
 if(kitchenBusy())return ''
 if(!mains()&&['computer','recall','bell'].includes(id))return 'Kein Strom'
 if(act&&id!=='board')selectedPan=-1
 if(!stationAvailable(id)||['pass','drinkPass','bell'].includes(id)&&!shopReady())return ''
 const current=equipped() as Portable|null,held=current?.kind??''
 const receive=(label:string,make:()=>Item)=>{
 if(!space())return 'Hotbar voll'
 if(act)give(make())
 return label
 }
 if(developerContent&&id==='mysteryBottle'){
  const door=doors.find(door=>door.id==='cold')!
  if(mysteryBottleTaken||!door.open||door.t<.85)return ''
  return receive('??? nehmen',()=>{
   mysteryBottleTaken=true;showMysteryBottle();return new MysteryBottle()
  })
 }
 const mystery=developerContent&&current instanceof MysteryBottle?current:null
 if(developerContent&&id==='yardOil'){
  if(!mystery||!yardOilSnapshot())return ''
  if(mystery.servings>=sauceCapacity)return 'Flasche voll'
  if(act){
   const point=takeYardOil()
   if(point){
    const initial=mystery.servings/sauceCapacity
    mystery.servings++;mystery.refresh()
    animateOilScrape(mystery.model,point,initial,mystery.servings/sauceCapacity)
   }
  }
  return 'Pfütze aufschaben'
 }
 if(developerContent&&id==='tap'&&mystery?.servings){
  if(act){mystery.servings=0;mystery.refresh()}
  return 'Flasche ausleeren'
 }
 if(id==='fry0'||id==='fry1'){
  if(!owned('fryer'))return ''
  const index=Number(id.slice(3)),well=wells[index]
  if(!well.loaded){
   if(held!=='frozenFries')return 'Fertig-Pommes benötigt'
   if(act)beginFryerApproach(index,'load')
   return 'Pommes in den Korb geben'
  }
  if(well.down){
   if(act)toggleBasket(index)
   return 'Korb anheben'
  }
  if(well.time>=burnAt){
   return receive('Verbrannte Pommes nehmen',()=>{
    emptyBurntBasket(index)
    return item('burntFries')
   })
  }
  if(well.time>=fryDuration&&held==='plate'&&!current?.recipe&&!current?.rawBread){
   if(act)beginFryerApproach(index,'serve')
   return 'Pommes auf Teller geben'
  }
  if(!mains())return 'Kein Strom'
  if(act)toggleBasket(index)
  return 'Korb absenken'
 }
 const slot=slotIndex(id)
 const supplyAction=stockDelivery(id,act)
 if(supplyAction)return supplyAction
 if(id==='recall'){
 if(act&&recallTime===0){recallTime=.34;recallSound();recallItems()}
 return 'Lose Gegenstände zurückholen'
 }
 if(id.startsWith('sauceRefill')){
 const i=Number(id.slice(11))
 if(held==='sauceSupply'&&current!.variant===i){
  if(bulkSauces[i]+sauceCapacity>sauceTankCapacity)return 'Kein Platz für eine Tankladung'
  if(act){take();bulkSauces[i]+=sauceCapacity;showStock()}
  return 'Hauptbehälter auffüllen'
 }
 if(held!=='sauce'||current!.variant!==i+6)return list[i+6]+' · passende Flasche nehmen'
 if(sauces[i]>=sauceCapacity)return 'Flasche voll'
 if(!bulkSauces[i])return list[i+6]+' · Hauptbehälter leer'
 if(act){
 const before=sauces[i],tankBefore=bulkSauces[i]
 const amount=Math.min(sauceCapacity-before,tankBefore)
 bulkSauces[i]-=amount;sauces[i]+=amount;showStock();take()
 const bottle=serving(i+6);give(bottle)
 animateRefill(bottle.model,props['bulkSauce'+i],before/sauceCapacity,sauces[i]/sauceCapacity,
  bulkSauceLevels[i],tankBefore/sauceTankCapacity,bulkSauces[i]/sauceTankCapacity)
 }
 return list[i+6]+' auffüllen'
 }
 if(id==='bell'){
 if(!guestOrdering())return 'Keine aktive Bestellung'
 if(submitted)return 'Bestellung wird abgeholt'
 const noSeat=!courierOrder(customerIndex())&&!seatAvailable()
 if(noSeat||(pass&&!(pass as Dish).recipe?.wrapped)){
  const reason=noSeat?'Kein freier Platz · Tische abräumen':'Döner zuerst einwickeln'
  if(act&&bellTime<=0){bellTime=.30;showPaymentResult(false,{index:customerIndex(),lines:[reason]})}
  return reason
 }
 if(act&&bellTime<=0){
 if(tutorialActive()&&tutorialStage()!=='bell'&&tutorialStage()!=='serve'){blink=2;message='Schließe zuerst die aktuelle Tutorialaufgabe ab';return 'Einführung abschließen'}
 bellTime=.30;bellSound()
 const order=currentOrder()!
 const contents=(pass as Dish|null)?.recipe?.contents??[]
 const durum=!!(pass as Dish|null)?.recipe?.durum
 const wanted=expectedContents(order)
 const remaining=new Map<number,number>()
 for(const i of contents)remaining.set(i,(remaining.get(i)??0)+1)
 const missing=wanted.filter(i=>{
  const count=remaining.get(i)??0
  if(!count)return true
  remaining.set(i,count-1);return false
 })
 const extra=[...remaining].flatMap(([i,count])=>Array.from({length:count},()=>i))
 const problems:string[]=[]
 if(order.fries&&!friesPass)problems.push('Pommes fehlen')
 if(!order.fries&&friesPass)problems.push('Pommes zurücknehmen')
 if(order.fries==='only'){if(pass)problems.push('Döner zurücknehmen')}
 else if(!pass&&order.durum)problems.push('Dürüm fehlt')
 else if(!pass)problems.push('Döner fehlt')
 else{
 if(!!order.durum!==durum)problems.push(order.durum?'Bestellt: Dürüm':'Bestellt: Döner')
 if(missing.length)problems.push('Fehlt: '+missing.map(i=>ingredients[i]).join(', '))
 if(extra.length)problems.push('Zu viel: '+extra.map(i=>ingredients[i]).join(', '))
 }
 if(order.ayran&&drinkPass?.kind!=='ayran')problems.push('Ayran fehlt')
 if(order.water&&drinkPass?.kind!=='water')problems.push('Wasser fehlt')
 if(order.cola&&drinkPass?.kind!=='cola')problems.push('Cola fehlt')
 if(!order.ayran&&!order.water&&!order.cola&&drinkPass)problems.push('Getränk zurücknehmen')
 const correct=!!(pass||friesPass)&&matches(contents,drinkPass?.kind==='ayran',durum,drinkPass?.kind==='water',drinkPass?.kind==='cola',friesMode())
 if(!correct&&!problems.length)problems.push('Zutaten prüfen')
 showPaymentResult(correct,correct?undefined:{index:customerIndex(),lines:problems})
 if(correct){submitted=true;submittedCorrect=true;review='';message=''}
 else if(pass||friesPass){
  submitted=submittedCorrect=false
  rejectOrder()
  angrySound()
  review=problems[0]??'Zutaten pr\u00fcfen'
  message=review
 }
 else{review=problems[0]??'Zutaten prüfen';message=problems.join(' · ')||review}
 blink=3.4
 }
 return 'Klingeln · Bestellung abgeben'
 }
 const shelf=drinkShelf(id)
 if(shelf){
 const door=doors.find(d=>d.id==='drinks')!
 if(!door.open||door.t<.85)return ''
 const {kind,items:bottles}=shelf
 const empty=bottles.find(c=>!c.visible)
 if(held===kind&&empty){
 if(act){take();empty.visible=true}
 return kind==='cola'?'Cola zurückstellen':kind==='water'?'Wasser zurückstellen':'Ayran zurückstellen'
 }
 const cup=raised&&bottles.includes(raised)&&raised.visible?raised:undefined
 if(!cup&&bottles.some(c=>c.visible))return ''
 if(!cup)return kind==='cola'?'Cola ausverkauft':kind==='water'?'Wasser ausverkauft':'Ayran ausverkauft'
 return receive(kind==='cola'?'Cola nehmen':kind==='water'?'Wasser nehmen':'Ayran nehmen',()=>{cup.visible=false;return item(kind)})
 }
 if(id==='friesPass'){
  if(submitted)return 'Bestellung wird abgeholt'
  if(friesPass)return receive('Pommes wieder nehmen',()=>{const it=friesPass!;friesPass=null;review='';return it})
  if(held!=='friesPlate')return ''
  if(!currentOrder())return 'Schicht fertig'
  if(act){friesPass=station(take()!,new T.Vector3(friesX,1.066,.04));review=''}
  return 'Pommes abstellen'
 }
 if(id==='drinkPass'){
 if(submitted)return 'Bestellung wird abgeholt'
 if(drinkPass)return receive('Ayran wieder nehmen',()=>{const it=drinkPass!;drinkPass=null;review='';return it})
 if(held!=='ayran'&&held!=='water'&&held!=='cola')return ''
 if(!currentOrder())return 'Schicht fertig'
 if(act){drinkPass=station(take()!,new T.Vector3(drinkX,1.066,.04));review=''}
 return held==='cola'?'Cola abstellen':held==='water'?'Wasser abstellen':'Ayran abstellen'
 }
 if(id==='pass'){
 if(dirtyPass)return receive('Dreckigen Teller nehmen',()=>{const it=dirtyPass!;dirtyPass=null;return it})
 if(submitted)return 'Bestellung wird abgeholt'
 if(pass)return receive('Döner wieder nehmen',()=>{const it=pass!;pass=null;review='';return it})
 if(held!=='meal')return ''
 if(!current?.recipe?.wrapped)return 'Döner zuerst einwickeln'
 if((current?.recipe?.base)!=='plate')return 'Döner auf einen Teller legen'
 if(!currentOrder())return 'Schicht fertig'
 if(act){
 pass=station(take()!,new T.Vector3(passX,1.066,.04))
 pass.model.rotation.y=0;review=''
 }
 return 'Döner auf Ausgabefläche stellen'
 }

 if(id.startsWith('fresh')){
 const slot=Number(id.slice(5)),type=freshTypes[slot]
 if(supplyBox(current))return 'Andere Zutat im Fach'
 if(held==='fresh'&&freshCounts[slot]<6&&accepts(freshTypes,slot,current!.variant)){
 if(act){fillFresh(slot,current!.variant,1);take();showStock()}
 return current!.label+' zurücklegen'
 }
 if(!freshCounts[slot])return ''
 return receive(vegName(type)+' nehmen · '+freshCounts[slot],()=>{freshCounts[slot]--;if(!freshCounts[slot])freshTypes[slot]=-1;showStock();return item('fresh',type)})
 }
 if(id==='knifeRack'){
 if(chopTime)return 'Messer wird benutzt'
 if(!knifeHome||!chopping.some(it=>it?.kind==='fresh'))return ''
 if(act)beginCut()
 return 'Gemüse schneiden'
 }
 if(id==='chop'||/^chop[0-2]$/.test(id)){
 if(chopTime)return 'Gemüse schneiden …'
 let index=id==='chop'?-1:Number(id.slice(4))
 if(index<0){
 if(held==='fresh'){
 index=chopping.findIndex(it=>!it)
 if(index<0)index=chopping.findIndex(it=>it?.kind==='sliced')
 }else index=chopping.findIndex(it=>!!it)
 }
 if(index<0)return held==='fresh'?'Schneidebrett voll · erst schneiden':''
 const onBoard=chopping[index]
 if(held==='fresh'){
 if(onBoard?.kind==='fresh')return 'Platz belegt · freien Brettplatz wählen'
 const swap=onBoard?.kind==='sliced'
 if(act){
 setChopping(take()!,index)
 if(onBoard){onBoard.model.scale.setScalar(1);give(onBoard);beginCut()}
 }
 return swap?'Gemüse tauschen und schneiden':'Gemüse aufs Brett legen'
 }
 if(onBoard)return receive(onBoard.label+' nehmen',()=>{chopping[index]=null;onBoard.model.scale.setScalar(1);return onBoard})
 return ''
 }
 if(id==='mixer'||id==='mixerOutput'){
  const {input,output}=blender
  if(id==='mixer'&&held==='fresh'){
   if(input.length+output.length>=mixer.capacity)return 'Mixer voll'
   if(act){
    input.push(take()!.variant)
    if(input.length===1)blender.remaining=chopDuration
   }
   return 'In den Mixer geben'
  }
  if(output.length)return receive(vegName(output[0])+' nehmen',()=>item('sliced',output.shift()!))
  if(input.length)return mains()?'Mixer läuft':'Kein Strom'
  return 'Mixer'
 }
 if(id==='dishwasher'){
  if(washerMotion!==(washer.open?washerTravel:0))return ''
  if(washer.remaining)return mains()?'Spülgang läuft':'Kein Strom'
  if(!washer.open){
   if(act){washer.open=true;dishwasherAudio('off')}
   return 'Spülmaschine öffnen'
  }
  if(held==='dirtyPlate'){
   if(washer.clean)return 'Erst saubere Teller entnehmen'
   if(washer.count>=rackCapacity)return 'Spülmaschine voll'
   if(act){take();washer.count++}
   return 'Teller einräumen'
  }
  if(washer.clean&&washer.count)return receive('Teller nehmen',()=>{
   if(!--washer.count)washer.clean=false
   return item('plate')
  })
  if(act){
   washer.open=false
   if(washer.count)washer.remaining=dishwasher.seconds
  }
  return 'Spülmaschine schließen'
 }
 if(id==='dirtyStack'){
 if(held==='dirtyPlate'){
 if(dirtyPlates>=dirtyStack.length)return 'Ablage voll'
 if(act){take();dirtyPlates++}
 return 'Dreckigen Teller abstellen'
 }
 if(!dirtyPlates)return 'Keine dreckigen Teller'
 return receive('Dreckigen Teller nehmen',()=>{dirtyPlates--;return item('dirtyPlate')})
 }
 if(id==='outdoorTrash'){
  if(binOpen&&held==='trashBag'){
   if(act){
    const sack=take()!
    const start=new T.Vector3(player.x,player.y+1.35,player.z)
    scene.add(sack.model);sack.model.position.copy(start)
    incomingWaste.set(sack.model,{start,elapsed:0,item:sack})
   }
   return 'Müllsack einwerfen'
  }
  const label=binOpen?'Schließen':'Öffnen'
  if(act){
   binOpen=!binOpen
   closingBin=!binOpen
  }
  return label
 }
 if(/^trash[12]?$/.test(id)){
 const index=Number(id.slice(5))
 const count=wasteCounts[index]
 const tooLarge=(supplyBox(current)?!current.quantity:['raw','toast','burnt','burntFries','meat','meal','fresh','sliced','ayran','water','cola'].includes(held))&&!fitsWaste(index,held)
 if(!current&&!count)return ''
 if(count&&(!current||tooLarge||count>=wasteCapacity)){
  if(!space())return 'Hotbar voll'
  if(act&&giveInFreeSlot(item('trashBag'))){wasteCounts[index]=0;showWaste()}
  return 'Sack entnehmen'
 }
 if(supplyBox(current)){if(current.quantity)return 'Kiste zuerst leeren';;if(act){take();addWaste(index,held)}return 'Leere Kiste entsorgen'}
 if(!['raw','toast','burnt','burntFries','meat','meal','fresh','sliced','ayran','water','cola'].includes(held))return ''
 if(tutorialActive()&&tutorialStage()!=='wash'&&held!=='burnt'&&held!=='burntFries')return 'Vorräte für die Einführung behalten'
 
 const label=held==='meat'?'Fleisch':current!.label
 if(act){
 take()
 if(held==='meal'&&current?.recipe?.base==='plate')give(item('dirtyPlate'))
 if(held==='meat'){cut=0;setSpitPortions(meatRemaining);give(item('tool',current!.variant))}
 addWaste(index,held)
 blink=1.2;message=label+' entsorgt'
 }
 return label+' entsorgen'
 }
 if(slot>=0){
  if(held==='plate'&&!current?.recipe?.onPlate&&!current?.rawBread){
   if(reserves[slot]>=cleanLimit)return 'Ablage voll'
   if(act){take();reserves[slot]++;showStock()}
   return 'Teller zurücklegen'
  }
  if(!reserves[slot])return 'Tellerfach leer'
  return receive('Teller nehmen',()=>{reserves[slot]--;showStock();return item('plate')})
 }
 if(id==='plate'||id==='paper'){
 if(id==='plate'&&held==='dirtyPlate')return 'Erst abwaschen · Spülbecken benutzen'
 if(id==='plate'&&!plates&&(held!=='plate'||current?.recipe?.onPlate||current?.rawBread))return 'Tellerständer leer'
 if(id==='paper'&&!papers&&(held!=='paper'||current?.recipe?.onPlate||current?.rawBread)){
 const remaining=inventoryItems().some(it=>it.kind==='paper'&&!(it as Portable).recipe?.onPlate&&!(it as Portable).rawBread)
 return remaining?'Papierstapel leer · übriges Papier holen':'Papier aufgebraucht'
 }
 const stackFull=id==='plate'?plates>=cleanLimit:papers>=paperStack.length
 if(held===id&&stackFull&&!current?.recipe?.onPlate&&!current?.rawBread)return 'Ablage voll'
 if(held===id&&!stackFull&&!current?.recipe?.onPlate&&!current?.rawBread){
 if(act){take();if(id==='plate')plates++;else papers++;showStock()}
 return labels[id]+' zurücklegen'
 }
 return receive(labels[id]+' nehmen',()=>{if(id==='plate')plates--;else papers--;showStock();return item(id)})
 }
 if(id==='board'){
 const slots=boardItems()
 const platedKebab=current?.kind==='meal'&&current.recipe?.onPlate&&current.recipe.base==='plate'
 if(platedKebab)return addBoard(act)
 if(!slots.length||equipped()?.kind==='plate'&&!current?.recipe?.onPlate&&!current?.rawBread&&slots.length<2)return addBoard(act)
 return useLoose(slots[0],act)
 }
 if(id.startsWith('bread')){
 const i=Number(id.slice(5))
 if(i>=2){
  const slot=i-2
  if(held==='raw'&&current!.variant>=2&&wrapStock[slot]<10){
   if(act){wrapStock[slot]++;take();showStock()}
   return 'D\u00fcr\u00fcm'
  }
  if(!wrapStock[slot])return 'Leer'
  return receive('Dürüm nehmen · '+wrapStock[slot],()=>{wrapStock[slot]--;showStock();return item('raw',i)})
 }
 if(held==='raw'&&current!.variant<2&&stock[i]<4){
 if(act){stock[i]++;take();showStock()}
 return 'Brot zurücklegen'
 }
 if(!stock[i])return 'Leer · Brot einkaufen'
 return receive('Fladenbrot nehmen · '+stock[i],()=>{stock[i]--;showStock();return item('raw',i)})
 }
 if(id.startsWith('grillHeat')){
  if(!mains())return 'Kein Strom'
  const i=Number(id[9]),g=grills[i],up=id.endsWith('Up')
  if(!g)return ''
  if(act){
   g.heat=T.MathUtils.clamp(g.heat+(up?1:-1),1,10)
   showHeat(i)
   timer(g)
   grillClick(g.z-4.05,up)
  }
  return up?'Hitze erhöhen':'Hitze reduzieren'
 }
 if(id.startsWith('grill')){
 const i=Number(id.slice(5)),g=grills[i]
 if(g.placement>0)return ''
 if(g.closed){if(act){g.closed=false;grillClick(g.z-4.05,false)}return 'Grill öffnen'}
 if(!g.occupied){
 if(held!=='raw'&&held!=='toast'){if(act){g.closed=true;grillClick(g.z-4.05,true)};return 'Grill schließen'}
 if(props['lid'+i].rotation.z<1.3)return ''
 if(act){g.durum=current!.variant>=2;g.placement=g.durum?.42:0;g.time=held==='raw'?breadTime:0;g.occupied=true;take();timer(g)}
 return 'Brot auflegen'
 }
 if(g.time<=0){
 if(props['lid'+i].rotation.z<1.3)return ''
 const burnt=g.time<=-grace
 return receive(burnt?'Verbranntes Brot entnehmen':'Brot entnehmen',()=>{
 g.occupied=false;timer(g);return item(burnt?'burnt':'toast',g.durum?2:0)
 })
 }
 if(act){g.closed=true;grillClick(g.z-4.05,true)}
 return 'Grill schließen'
 }
 if(id==='tool'||id==='tool2'||id.startsWith('toolBoard')){
 const board=id.startsWith('toolBoard')
 let slot=id==='tool'?0:id==='tool2'?1:id==='toolBoardFar'?2:3
 if(board){
 if(held==='tool'||held==='meat')slot=tools[2]?3:2
 else if(!tools[slot])slot=slot===2?3:2
 }
 const tool=tools[slot]
 if(held==='tool'||held==='meat'){
 if(cut)return ''
 if(tool)return 'Spatelplatz belegt'
 if(act)replaceTool(take(),slot)
 return current!.label+' ablegen'
 }
 if(!tool)return ''
 return receive(tool.label+' nehmen',()=>{const it=tool!;replaceTool(null,slot);return it})
 }
 if(id==='spit'&&held==='replacementSpit'){
 if(meatRemaining>0)return 'Spieß noch nicht leer'
 if(act){take();meatRemaining=spitPortions;showStock();blink=2;message='Neuer Spieß eingesetzt'}
 return 'Dönerspieß aufhängen'
 }
 if(id==='spit'&&held==='tool'){
 if(!spitPowered())return unpoweredSpitHint
 if(!meatRemaining)return 'Spieß leer'
 if(act){
  startCarve()
  take();carvingTool=item('meat',current!.variant);give(carvingTool)
  meatRemaining--;showStock()
 }
 return 'Fleisch abschneiden'
 }
 if(id.startsWith('food')){
 const slot=Number(id.slice(4))
 if(slot<6){
 if(held==='sliced'||held==='portion'){
 const amount=held==='portion'?1:2
 const type=current!.variant
 if(!accepts(panTypes,slot,type))return 'Andere Zutat im Fach'
 if(panTypes[slot]===-1&&panTypes.includes(type))return assignedPanHint
 if(veg[slot]+amount>capacity)return 'Fach voll · direkt aufs Brot legen'
 if(act){fillPan(slot,type,amount);take();showStock()}
 return vegName(type)+' auffüllen'
 }
 return usePan(slot,act)
 }
 const position=slot-6,flavor=sauceSlots[position]
 if(held==='sauce'&&(flavor===null||!space())){
  const carriedFlavor=current!.variant-6
  if(carriedFlavor<0||carriedFlavor>2)return ''
  if(flavor===carriedFlavor)return current!.label+' liegt schon hier'
  if(act){
   take()
   if(flavor!==null){give(serving(flavor+6));utensils[flavor+6].visible=false}
   sauceSlots[position]=carriedFlavor;utensils[carriedFlavor+6].visible=true
   positionSauceTubes();showStock()
  }
  return flavor===null?current!.label+' hier ablegen':current!.label+' mit '+list[flavor+6]+' tauschen'
 }
 if(flavor===null)return 'Freier Soßenplatz'
 if(!utensils[flavor+6].visible)return 'Bereits entnommen'
 if(!space())return 'Hotbar voll'
 if(act){
  const servingItem=serving(flavor+6)
  if(give(servingItem)){sauceSlots[position]=null;utensils[flavor+6].visible=false}
 }
 return list[flavor+6]+' nehmen'
 }
 return ''
}
type SavedItem={
 kind:string;variant:number;tongSlot?:number;tongLoaded?:boolean
 recipe?:NonNullable<Dish['recipe']>;rawBread?:SavedItem
 productId?:ProductId;quantity?:number;opened?:boolean;furnitureId?:FurnitureId
 servings?:number
 home?:{p:SavedPosition;drawer:number}
}
export function saveItem(it:Item):SavedItem{
 const portable=it as Portable
 // Preserve the legacy one-portion encoding if all compatible pans were full on load.
 if(it.kind==='portion')return {kind:'tongs',variant:it.variant,tongSlot:it.variant,tongLoaded:true}
 return {kind:it.kind,variant:it.variant,
 recipe:portable.recipe,rawBread:portable.rawBread?saveItem(portable.rawBread):undefined,
 ...(it instanceof SupplyBox?{productId:it.productId,quantity:it.quantity,opened:it.opened}:{}),
 ...(it instanceof FurniturePackage?{furnitureId:it.furnitureId}:{}),
 ...(developerContent&&it instanceof MysteryBottle?{servings:it.servings}:{}),
 home:it.home?{p:it.home.position.toArray(),drawer:it.home.drawer}:undefined}
}
function loadItem(saved:SavedItem):Item{
 let it:Portable
 if(saved.kind==='supplyBox'&&saved.productId==='fryer')return new FurniturePackage('fryer')
 if(saved.kind==='supplyBox'){
 const box=new SupplyBox(saved.productId!,saved.quantity!);box.opened=!!saved.opened;box.refresh();it=box
 }else if(saved.kind==='furniturePackage')it=new FurniturePackage(saved.furnitureId!)
 else if(developerContent&&saved.kind==='mysteryBottle')it=new MysteryBottle(saved.servings)
 else if(saved.kind==='shopKey')it=makeShopKey()
 else if(saved.recipe){const r=saved.recipe;it=buildDish(r.base,r.onPlate,r.wrapped,r.contents,developerContent&&r.yellowSauce,!!r.durum)}
 else if(saved.kind==='sauce')it=serving(saved.variant)
 else it=item(saved.kind,saved.variant)
 if(saved.rawBread){
 const bread=loadItem(saved.rawBread);it.rawBread=bread;it.model.add(bread.model);bread.model.position.set(0,it.kind==='plate'?.022:.008,0)
 }
 if(saved.home)it.home={position:new T.Vector3(...saved.home.p),drawer:saved.home.drawer}
 return it
}
const encodeOptional=(it:Item|null)=>it?saveItem(it):null
export function tutorialKitchen(){
 const items=inventoryItems() as Portable[]
 const board=boardItems().map(id=>looseItem(id) as Portable).filter(Boolean)
 const dishes=[...board,...items,...(pass?[pass as Portable]:[])]
 const dish=dishes.find(it=>it.recipe?.onPlate&&it.recipe.base==='plate')
 const availableRaw=Array<number>(6).fill(0)
 freshTypes.forEach((type,i)=>{if(type>=0)availableRaw[type]+=freshCounts[i]})
 const prepared=Array<number>(6).fill(0)
 panTypes.forEach((type,i)=>{if(type>=0)prepared[type]+=veg[i]})
 const cutTypes=new Set<number>([...chopping.filter(it=>it?.kind==='sliced').map(it=>it!.variant),...items.filter(it=>it.kind==='sliced'||it.kind==='portion').map(it=>it.variant)])
 const stocked={
 bread:stock.reduce((a,b)=>a+b,0)>0||items.some(it=>it.kind==='raw'||it.kind==='toast')||grills.some(g=>g.occupied)||!!dish,
 spit:meatRemaining>0,plates:cleanTotal()>0||dishes.some(it=>it.kind==='plate'||it.recipe?.base==='plate'),
 paper:papers>0||items.some(it=>it.kind==='paper')||!!dish?.recipe?.wrapped,
 ayran:ayranStock.some(c=>c.visible),water:waterStock.some(c=>c.visible),cola:colaStock.some(c=>c.visible),
 ...Object.fromEntries(availableRaw.map((n,i)=>['fresh'+i,n>0||prepared[i]>0||cutTypes.has(i)||!!dish?.recipe?.contents.includes(vegetableId(i))])),
 ...Object.fromEntries(bulkSauces.map((n,i)=>['sauce'+i,n>0||sauces[i]>0||!!dish?.recipe?.contents.includes(i+6)]))
 } as Record<string,boolean>
 return {eating:diners().length>0,items,board,dish,stocked,stock,meatRemaining,grills,plates,availableRaw,prepared,cutTypes,freshTypes,panTypes,tools,knifeHome,chopping,chopTime,sauces,bulkSauces,utensils,papers,pass,submitted,dirtyPass,dirtyPlates}
}
export function kitchenSnapshot(){
 return {
 mixer:{input:[...blender.input],output:[...blender.output],remaining:blender.remaining},
 washer:{...washer},fryerInstalled:owned('fryer'),fryTimes:wells.map(w=>w.time),
 fryBaskets:wells.map(({loaded,down,depth})=>({loaded,down,depth})),
 wrapStock:[...wrapStock],stock:[...stock],veg:[...veg],saucePortions:true,sauces:[...sauces],bulkSauces:[...bulkSauces],freshCounts:[...freshCounts],...(developerContent?{mysteryBottleTaken}:{}),
 freshTypes:[...freshTypes],panTypes:[...panTypes],wasteVolumeVersion:1,wasteCounts:[...wasteCounts],papers,meatRemaining,plates,dirtyPlates,plateReserves:[...reserves],
 ayran:ayranStock.map(c=>c.visible),utensils:utensils.map((g,i)=>i<6||g.visible),sauceSlots:[...sauceSlots],
 grills:grills.map(({occupied,closed,time,heat,durum})=>({occupied,closed,time,heat,durum})),
 tools:tools.map(encodeOptional),knifeHome:encodeOptional(knifeHome),chopping:chopping.map(encodeOptional),
 chopQueue:[...chopQueue],chopTime,chopFromX,spareSpits:spareSpits.map(encodeOptional),
 frozenStock:frozenShelves.map(row=>row.filter(bag=>bag.visible).length),
 water:waterStock.map(c=>c.visible),cola:colaStock.map(c=>c.visible),diners:diners(),pass:encodeOptional(pass),drinkPass:encodeOptional(drinkPass),friesPass:encodeOptional(friesPass),dirtyPass:encodeOptional(dirtyPass),
 submitted,submittedCorrect,review,boardSlots:[...boardItems()],inventory:inventorySnapshot(saveItem)
 }
}
export function washGuestPlate(){
 if(!canWash())return
 take();give(item('plate'))
}
export function syncGrillTimers(state:ReturnType<typeof kitchenSnapshot>['grills']){
 state.forEach((g,i)=>{grills[i].time=g.time;timer(grills[i])})
}
export function restoreKitchen(state:ReturnType<typeof kitchenSnapshot>){
 clearCutPieces()
 clearShelfFocus()
 stockHoverFrame(1)
 restoreFrying(state.fryTimes,state.fryBaskets)

 if(developerContent){mysteryBottleTaken=state.mysteryBottleTaken===true;showMysteryBottle()}
 finishServing();selectedPan=-1
 for(const it of [pass,drinkPass,friesPass,dirtyPass])it?.model.removeFromParent()
 carriedFood=null
 for(const stations of [chopping,spareSpits]){
  stations.forEach(it=>it?.model.removeFromParent())
  stations.fill(null)
 }
 for(const a of [state.freshCounts,state.veg])if(a.length===5)a.push(0)
 for(const a of [state.panTypes,state.freshTypes])if(a.length===5)a.push(-1)
 wrapStock.splice(0,2,...(state.wrapStock??[0,0]))
 const arrays=[stock,veg,sauces,bulkSauces,freshCounts,freshTypes,panTypes]
 const tankPortions=state.saucePortions?state.bulkSauces:state.bulkSauces.map(n=>n*legacySauceCapacity)
 const values=[state.stock,state.veg,state.sauces,tankPortions,state.freshCounts,state.freshTypes,state.panTypes]
 arrays.forEach((arr,i)=>arr.splice(0,arr.length,...values[i]))
 wasteCounts.forEach((_,i)=>wasteCounts[i]=Math.min(wasteCapacity,(state.wasteCounts[i]??0)*(state.wasteVolumeVersion===1?1:4)))
 blender=state.mixer?{input:[...state.mixer.input],output:[...state.mixer.output],remaining:state.mixer.remaining}:emptyMixer()
 washer={...emptyWasher(),...state.washer}
 washerMotion=washer.open?washerTravel:0
 positionDishwasher()
 ;({papers,meatRemaining,plates,dirtyPlates,submitted,submittedCorrect,review,chopTime,chopFromX}=state)
 reserves.forEach((_,i)=>{
  reserves[i]=state.plateReserves?.[i]??Math.min(cleanLimit,Math.max(0,plates-cleanLimit*(i+1)))
 })
 plates=Math.min(plates,cleanLimit)

 ayranStock.forEach((cup,i)=>cup.visible=state.ayran[i])
 frozenShelves.forEach((row,i)=>row.forEach((bag,j)=>bag.visible=j<(state.frozenStock?.[i]??0)))
 waterStock.forEach((cup,i)=>cup.visible=state.water?.[i]===true)
 colaStock.forEach((cup,i)=>cup.visible=state.cola?.[i]===true)
 const restoredSauceSlots=state.sauceSlots??[0,1,2].map(flavor=>state.utensils[flavor+6]?flavor:null)
 sauceSlots.splice(0,3,...restoredSauceSlots);positionSauceTubes()
 utensils.forEach((g,i)=>g.visible=i<6||state.utensils[i])
 grills.forEach((g,i)=>{g.durum=false;Object.assign(g,state.grills[i]);g.heat=state.grills[i].heat??9;showHeat(i);props['lid'+i].rotation.z=g.closed?0:1.36;timer(g)})
 state.tools.forEach((it,i)=>replaceTool(it?loadItem(it):null,i))
 // Older worlds may still contain the former portable knife.
 putKnife(item('knife'))
 state.chopping.forEach((it,i)=>{if(it)setChopping(loadItem(it),i)})
 chopQueue.splice(0,chopQueue.length,...state.chopQueue)
 state.spareSpits.forEach((it,i)=>{if(it)spareSpits[i]=station(loadItem(it),new T.Vector3(i===0?spareSpitRackX:-5.40,i===0?1.43:.30,3.97))})
 const at=(it:SavedItem|null,p:T.Vector3)=>it?station(loadItem(it),p):null
 pass=at(state.pass,new T.Vector3(passX,1.066,.04));if(pass)pass.model.rotation.y=0
 if(submitted&&!submittedCorrect)submitted=false
 friesPass=at(state.friesPass??null,new T.Vector3(friesX,1.066,.04))
 if(submitted&&!(pass as Dish|null)?.recipe?.wrapped&&!(friesPass&&!pass&&currentOrder()?.fries==='only')){submitted=false;submittedCorrect=false;review='Döner zuerst einwickeln'}
 drinkPass=at(state.drinkPass,new T.Vector3(drinkX,1.066,.04))
 dirtyPass=at(state.dirtyPass,new T.Vector3(passX,1.066,.04))
 resetGuest()
 restoreDiners(state.diners??[],guestMealModels)
 // Old saves could have portable knives and loaded tongs anywhere in the shop.
 for(let i=0;i<6;i++)releasePan(i)
 function migrate(it:SavedItem|null):SavedItem|null{
  if(!it||it.kind==='knife')return null
  if(it.kind!=='tongs')return it
  if(!it.tongLoaded)return null
  const slot=availablePan(it.variant,1)
  if(slot<0)return {kind:'portion',variant:it.variant}
  fillPan(slot,it.variant,1)
  return null
 }
 const inventory={...state.inventory,slots:state.inventory.slots.map(migrate),world:state.inventory.world.flatMap(o=>{
  const item=migrate(o.item)
  return item?[{...o,item}]:[]
 })}
 const ids=restoreInventory(inventory,loadItem)
 for(const saved of state.inventory.world){
  if(saved.item.kind!=='supplyBox'||Math.abs(saved.p[2]-7.23)>.31||saved.p[0]<-2.65||saved.p[0]>-.01)continue
  const id=ids.get(saved.id),stored=id?looseItem(id):undefined
  if(stored)stored.model.rotation.y=Math.PI
 }
 recovered.length=0
 for(const saved of state.inventory.world)if(saved.recalled){const id=ids.get(saved.id),it=id?looseItem(id):undefined;if(it){it.model.userData.recallId=id;recovered.push(it)}}
 // Recover legacy overflow after the inventory and the shelf have been restored.
 while(dirtyPlates>cleanLimit){dirtyPlates--;restoreLooseItem(item('dirtyPlate'))}
 boardSlots.splice(0,boardSlots.length,...state.boardSlots.map(id=>ids.get(id)).filter((id):id is string=>!!id))
 for(const id of boardSlots)looseItem(id)?.model.rotation.set(0,0,0)
 showStock();showWaste()
 return ids
}
// Describe the object itself, independently of what the held item can do to it.
export function itemInfo(id:string):string{
 const count=(label:string,n:number,max:number,unit='')=>tr(label)+' · '+n+'/'+max+(unit?' '+tr(unit):'')
 const bottle=(i:number)=>count(list[i],sauces[i-6],sauceCapacity,'Portionen')
 const describe=(it?:Portable|null)=>{
  if(!it)return ''
  if(developerContent&&it instanceof MysteryBottle)return it.servings?count(it.label,it.servings,sauceCapacity,'Portionen'):it.label
  if(it.kind==='sauce')return bottle(it.variant)
  if(it.rawBread)return tr(labels.raw)
  if(it.recipe?.onPlate&&!it.recipe.contents.length&&!(developerContent&&it.recipe.yellowSauce))return tr(labels.toast)
  return tr(it.label)
 }
 if(id.startsWith('loose'))return describe(looseItem(id))
 if(developerContent&&id==='mysteryBottle')return '???'
 if(id.startsWith('food')){
  const i=Number(id.slice(4))
  if(i>=6){const flavor=sauceSlots[i-6];return flavor!==null&&flavor!==undefined&&utensils[flavor+6].visible?bottle(flavor+6):''}
  return veg[i]?count(vegName(panTypes[i])+' · geschnitten',veg[i],capacity,'Portionen'):''
 }
 if(id.startsWith('fresh')){
  const i=Number(id.slice(5))
  return freshCounts[i]?count(vegName(freshTypes[i]),freshCounts[i],6):''
 }
 if(id.startsWith('sauceRefill')){
  const i=Number(id.slice(11))
  return count(list[i+6],bulkSauces[i],sauceTankCapacity,'Portionen')
 }
 if(id.startsWith('chop'))return describe(chopping[Number(id.slice(4))])
 if(id.startsWith('spitRack'))return describe(spareSpits[Number(id.slice(8))])
 if(/^bread[23]$/.test(id))return count('D\u00fcr\u00fcm',wrapStock[Number(id.slice(5))-2],10)
 if(id.startsWith('bread'))return count(labels.raw,stock[Number(id.slice(5))],4)
 if(id.startsWith('grillHeat')){
  if(!mains())return tr('Kein Strom')
  const grill=grills[Number(id[9])]
  return grill?tr('Grill')+' · '+grill.heat+'/10':''
 }
 if(/^fry[01]$/.test(id)){
  const w=wells[Number(id.slice(3))]
  if(!w.loaded)return ''
  if(w.time>=burnAt)return tr('VERBRANNT')
  if(!w.down&&w.time>=fryDuration)return tr('Pommes')+' · '+tr('Sauberen Teller nehmen')
  return tr('Pommes')
 }
 if(/^grill[01]$/.test(id)){
  const g=grills[Number(id.slice(5))]
  return g.occupied?tr(g.time<=-grace?labels.burnt:g.time<=0?labels.toast:labels.raw):''
 }
 switch(id){
  case 'introCase':return tr('Koffer')
  case 'introKey':return tr('Schlüssel')
  case 'knifeRack':return describe(knifeHome)
  case 'tool':return describe(tools[0])
  case 'tool2':return describe(tools[1])
  case 'toolBoard':return describe(tools[3]??tools[2])
  case 'toolBoardFar':return describe(tools[2]??tools[3])
  case 'spit':return count(labels.replacementSpit,meatRemaining,spitPortions,'Portionen')
  case 'paper':return count('Dönerpapier',papers,paperStack.length)
  case 'sinkSlot0':case 'sinkSlot1':return count(labels.plate,reserves[slotIndex(id)],cleanLimit)
  case 'plate':return count(labels.plate,plates,cleanLimit)
  case 'mixer':return blender.input.map(vegName).join(' + ')
  case 'mixerOutput':return blender.output.map(vegName).join(' + ')
  case 'dishwasher':return count(tr(dishwasher.name),washer.count,rackCapacity)
  case 'dirtyStack':return dirtyPlates?count(labels.dirtyPlate,dirtyPlates,dirtyStack.length):''
  case 'cola':return count('Cola',colaStock.filter(c=>c.visible).length,colaStock.length)
  case 'water':return count('Wasser',waterStock.filter(c=>c.visible).length,waterStock.length)
  case 'ayran':case 'ayran1':case 'ayran2':{
   const {items}=drinkShelf(id)!
   return count(labels.ayran,items.filter(c=>c.visible).length,items.length)
  }
  case 'pass':return describe(dirtyPass??pass)
  case 'friesPass':return describe(friesPass)
  case 'drinkPass':return describe(drinkPass)
  default:return ''
 }
}
export function notice(){return blink?message:['burnt','burntFries'].includes(equipped()?.kind??'')?'Zum Abfall neben der Spüle':''}
export function mealFrame(cam:T.Camera,seconds:number){
 if(developerContent)showMysteryBottle()
 const powered=mains()
 const heating=grills.map((grill,i)=>powered&&grill.occupied&&grill.closed&&grill.time>0&&props['lid'+i].rotation.z===0
  ?grill.z-4.05:undefined)
 basketTimers(powered)
 fryingFrame(cam)
 kitchenAmbience([...heating,...wells.map((w,i)=>w.foam.visible?-.57-i*.32:undefined)])
 grillVapor(heating,seconds)
 reserveModels.forEach((row,j)=>row.forEach((g,i)=>g.visible=owned('sink')&&i<reserves[j]))
 stack.forEach((g,i)=>g.visible=owned('sink')&&i<plates)
 drawDishwasher()
 for(const [index,it] of chopping.entries()){
  if(it)it.model.position.z=chopSpots[index].z
 }
 const motor=mixing()
 mixerAudio(motor)
 if(!motor&&owned('mixer'))animateMixer(blender.input,blender.output,0,false)
 dirtyStack.forEach((g,i)=>g.visible=owned('sink')&&i<dirtyPlates)
 const slots=boardItems()
 slots.forEach((id,i)=>{
 const model=looseItem(id)!.model
 model.position.x=T.MathUtils.lerp(model.position.x,dish.x+(slots.length===2?(i?1:-1)*.18:0),.20)
 model.position.y=dish.y;model.position.z=dish.z
 })
 const spatulas=tools.slice(2).filter((it):it is Item=>!!it)
 spatulas.forEach((it,i)=>{
 const z=.48+(spatulas.length===2?(i===0?-.078:.078):0)
 it.model.position.z=T.MathUtils.lerp(it.model.position.z,z,.22)
 })
 tools.forEach((it,i)=>{if(it)it.model.visible=owned(i<2?'veg':'prep')})
 if(knifeHome)knifeHome.model.visible=owned('veg')&&!chopTime
 tongRack.visible=owned('prep')
 updateMarkers(seconds)
 if(washActive()){washFrame(cam);return}
 if(chopTime){
  const grip=knife.localToWorld(new T.Vector3(.192,.034,.007))
  const across=new T.Vector3(1,0,0).applyQuaternion(cam.quaternion)
  const index=chopQueue[0],food=chopSpots[index]
  const {profile,settle,feed,release}=vegetableCutPose(chopping[index]!.variant,chopDuration-chopTime,chopDuration)
  const brace=settle*release
  const guide=food.clone().add(new T.Vector3(profile.gripX+.024*feed,profile.gripY,profile.gripZ))
  guide.x=T.MathUtils.lerp(chopFromX+.09,guide.x,settle)
  guide.y+=.091*(1-brace)
  guide.z-=.083*(1-brace)
  poseActionArm(steadyArm,cam.position,across,guide,.31+.34*brace,.31,-.12-profile.tilt*.10)
  poseActionArm(choppingArm,cam.position,across,grip,.94,.97,.16*knife.rotation.z)
 }
 const current=equipped()
 if(!current||fryingBusy())return
 const m=current.model
 m.position.set(.177,-.192,-.52).applyQuaternion(cam.quaternion).add(cam.position)
 m.quaternion.copy(cam.quaternion);m.rotateX(current.kind==='meal'?.93:.29)
 if(current.kind==='supplyBox')m.position.set(.35,-.34,-.81).applyQuaternion(cam.quaternion).add(cam.position)
 if(current.bulk){m.position.set(.19,-1.06,-1.13).applyQuaternion(cam.quaternion).add(cam.position);m.rotation.set(0,cam.rotation.y,0)}
 if(current.kind==='replacementSpit'){m.position.set(.25,-.54,-.95).applyQuaternion(cam.quaternion).add(cam.position);m.rotation.set(0,cam.rotation.y,0)}
 if(current.kind==='knife'&&stabTime){const thrust=Math.sin(Math.PI*stabTime/.32);m.translateZ(-.32*thrust);m.rotateY(-.8*thrust)}
 if(current.kind==='friesPlate'||current.kind==='burntFries'||current.kind==='plate'){
  m.position.set(.12,-.235,-.53).applyQuaternion(cam.quaternion).add(cam.position)
  m.rotation.set(0,cam.rotation.y,0)
 }
 if(current.kind==='meal'){m.position.set(.232,-.159,-.69).applyQuaternion(cam.quaternion).add(cam.position);m.rotateY(-.36)}
 if(current.kind==='meat'||current.kind==='tool'){m.rotateY(-.74);if(spatulaTime){const swing=Math.sin(Math.PI*spatulaTime/.38);m.translateZ(-.22*swing);m.rotateX(-.82*swing);m.rotateZ(.34*swing)}}
 
 if(carving())carveFrame(m)
}

