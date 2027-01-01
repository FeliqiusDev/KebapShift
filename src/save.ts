import {furniture,starterProducts,sauceCapacity,sauceTankCapacity} from './rules'
import {spitPortions} from './environment'
import {storeServerGame,fetchServerGame} from './server-game'
import {tutorialSnapshot,restoreTutorial} from './tutorial-state'
import {player,doors} from './world'
import {progressionSnapshot,restoreProgression} from './progression'
import {introSnapshot,restoreIntro} from './intro'
import {orderSnapshot,restoreOrders} from './orders'
import {resetPaymentDisplay} from './payment-display'
import {kitchenSnapshot,restoreKitchen,saveItem} from './cooking'
import {deliverySnapshot,restoreDelivery} from './supply'
import {lightingSnapshot,lightSnapshot,restoreLight,resetKitchen} from './service'
import {updateFurniture} from './environment'
import {indexSurfaces,type Item,type SavedPosition} from './inventory'
import {resetGuest} from './customer'
import {daySnapshot,restoreDay} from './day'
import {avatarSnapshot,restoreAvatar} from './avatar-state'
import type {AvatarSave} from './avatar-catalog'

// Persist gameplay data only. Reconstruct the scene from its existing models.
export function snapshot(){
 return {version:1,lighting:lightingSnapshot(),player:{...player,vx:0,vz:0},doors:doors.map(({id,open,t,swingSide})=>({id,open,t,swingSide})),
 progression:progressionSnapshot(),intro:introSnapshot(),orders:orderSnapshot(),
 kitchen:kitchenSnapshot(),delivery:deliverySnapshot(),light:lightSnapshot(),tutorial:tutorialSnapshot(),day:daySnapshot()}
}
export type GameSave=ReturnType<typeof snapshot>&{avatar?:AvatarSave}
function migrateRemovedCabinetDrawers(state:GameSave){
 const oldDoorIds=state.doors.map(door=>door.id)
 const drawerIndex=(oldIndex:number)=>{
  const id=oldDoorIds[oldIndex]
  return id?doors.findIndex(door=>door.id===id&&door.travel):-1
 }
 let spills=0
 for(const entry of state.kitchen.inventory.world){
  if(entry.drawer<0)continue
  const oldId=oldDoorIds[entry.drawer],current=drawerIndex(entry.drawer)
  if(current>=0){entry.drawer=current;continue}
  const match=oldId?.match(/^(prep|veg|sink)(\d+)$/)
  const slot=Number(match?.[2]??0),kind=match?.[1]
  let x=state.player.x+.45,z=state.player.z+.8
  if(kind==='prep'){x=-4.12+(slot+.5)*(9.98/12);z=-.85}
  else if(kind==='veg'){x=-.30+(slot+.5)*.52;z=1.82}
  else if(kind==='sink'){x=.61*(slot+.5);z=5.20}
  const spread=spills++
  entry.drawer=-1;entry.p=[x+(spread%3-1)*.14,.36+Math.floor(spread/12)*.18,z+Math.floor(spread/3)%3*.14]
  entry.r=[0,0,0];entry.v=[0,0,0];entry.fall=true;entry.settled=false;entry.projectile=false
 }
 const migrateHomes=(value:unknown):void=>{
  if(!value||typeof value!=='object')return
  if(Array.isArray(value)){value.forEach(migrateHomes);return}
  const record=value as Record<string,unknown>,home=record.home
  if(home&&typeof home==='object'){
   const savedHome=home as {drawer?:number}
   if(typeof savedHome.drawer==='number'&&savedHome.drawer>=0){
    const current=drawerIndex(savedHome.drawer)
    if(current<0)delete record.home
    else savedHome.drawer=current
   }
  }
  Object.values(record).forEach(migrateHomes)
 }
 migrateHomes(state.kitchen)
}
export function apply(state:GameSave){
 resetKitchen()
 resetPaymentDisplay()
 restoreDay(state.day)
 migrateRemovedCabinetDrawers(state)
 // Older starter deliveries had no pepper crate. Don't block their stocking task.
 if(state.kitchen.freshCounts.length===5&&state.tutorial?.purchased&&!state.tutorial.stocked.includes('fresh5'))state.tutorial.stocked.push('fresh5')
 restoreTutorial(state.tutorial)
 if(state.kitchen.fryerInstalled&&!state.progression.installed.includes('fryer')){
  state.progression.bought.push('fryer')
  state.progression.installed.push('fryer')
 }
 restoreProgression(state.progression);updateFurniture();indexSurfaces()
 restoreIntro(state.intro);restoreOrders(state.orders);resetGuest()
 const {x,y,z,yaw,pitch,vy,eye,phase}=state.player
 Object.assign(player,{x,y,z,yaw,pitch,vy,eye,phase,vx:0,vz:0})
 for(const door of doors){
  const saved=state.doors.find(d=>d.id===door.id)
  if(saved){door.open=saved.open;door.t=saved.t;door.swingSide=saved.swingSide}
 }
 if(!state.lighting){
  // The former shop used different walls, truck coordinates and drawer indices.
  const inventory=state.kitchen.inventory
  for(const entry of inventory.world){
   if(Math.abs(entry.p[2]+12.35)<1.25)entry.p[2]+=25.45
   else if(entry.p[2]<-1.4)entry.p[2]+=7
  }
  Object.assign(player,state.progression.unlocked?{x:3.85,z:5.7,y:0}:{x:-4.55,z:11.38,y:0})
 }
 const restoredIds=restoreKitchen(state.kitchen)
 restoreDelivery(state.delivery,restoredIds);restoreLight(state.light,state.lighting)
}
// Local test shifts use the normal restore path, without creating a server run.
export function startTestShift(){
 const state=snapshot(),ids:typeof state.progression.installed=[...furniture.map(f=>f.id),'fryer']
 state.progression={bought:ids,installed:ids,key:true,unlocked:true}
 state.intro={active:false,collected:true,openingDoor:false,elapsed:0,doorTime:0}
 state.tutorial={stage:'done',purchased:true,roastSeconds:5,stocked:starterProducts.map(p=>p.id),seenUnlocks:[],guideStep:0}
 state.orders.index=1
 delete state.orders.timeLeft
 state.orders.cents=10000
 state.orders.xp=0
 state.day.open=true;state.day.openingWait=0
 state.light=true;state.lighting.power.fill(true);state.lighting.positions.fill(true)
 state.lighting.breakers.fill(true)
 Object.assign(state.player,{x:-.55,y:0,z:1.55,yaw:0,pitch:-.49,eye:1.65,vy:0})
 for(const door of state.doors)Object.assign(door,{open:false,t:0,swingSide:-1})
 const k=state.kitchen
 k.stock.fill(4);k.plates=6;k.plateReserves=[0,0];k.papers=12;k.meatRemaining=spitPortions
 k.ayran.fill(true);k.bulkSauces.fill(sauceTankCapacity);k.sauces.fill(sauceCapacity)
 k.freshTypes=[0,1,2,3,4,5];k.panTypes=[...k.freshTypes]
 k.freshCounts.fill(6);k.veg.fill(6)
 apply(state)
}
let visitingInventory:()=>{item:Item,position:SavedPosition}[]=()=>[]
export function setVisitingInventory(source:typeof visitingInventory){visitingInventory=source}
function snapshotForStorage(){
 const state=snapshot()
 visitingInventory().forEach(({item,position},i)=>state.kitchen.inventory.world.push({
  id:'visiting-item-'+i,item:saveItem(item),p:position,r:[0,0,0],v:[0,0,0],drawer:-1,fall:true
 }))
 return {...state,avatar:avatarSnapshot()}
}
let saving:Promise<void>|undefined
let saveGeneration=0
let autosaveTimer:number|undefined
let lastAutosaveError=''
let lastAutoSnapshot=''
const saveIndicator=document.getElementById('saveIndicator')!
let hideSaveIndicator:number|undefined
export function stopAutosave(){
 window.clearInterval(autosaveTimer);autosaveTimer=undefined
 saveGeneration++;saving=undefined;lastAutosaveError='';lastAutoSnapshot=''
 window.clearTimeout(hideSaveIndicator);saveIndicator.hidden=true
}
export function startAutosave(){
 stopAutosave()
 if(location.protocol==='file:')return
 const generation=saveGeneration
 const saveIfDue=()=>{
  if(saving)return
  const serialized=JSON.stringify(snapshotForStorage())
  if(serialized===lastAutoSnapshot)return
  void saveGame().then(()=>{if(generation===saveGeneration)lastAutosaveError=''}).catch(error=>{
   if(generation===saveGeneration)lastAutosaveError=error instanceof Error?error.message:'Speichern fehlgeschlagen.'
  })
 }
 autosaveTimer=window.setInterval(saveIfDue,300000)
}
export const autosaveError=()=>lastAutosaveError
export function saveGame(){
 if(saving)return saving
 const generation=saveGeneration
 // Freeze the snapshot before asynchronous requests and retries.
 const serialized=JSON.stringify(snapshotForStorage())
 window.clearTimeout(hideSaveIndicator)
 saveIndicator.hidden=false
 const started=performance.now()
 saving=storeServerGame(JSON.parse(serialized)).then(()=>{
  if(generation===saveGeneration){lastAutosaveError='';lastAutoSnapshot=serialized}
 }).finally(()=>{
  if(generation!==saveGeneration)return
  saving=undefined
  hideSaveIndicator=window.setTimeout(()=>{saveIndicator.hidden=true},Math.max(0,700-(performance.now()-started)))
 })
 return saving
}
export async function saveAfterDay(){
 const generation=saveGeneration
 if(saving)await saving.catch(()=>{})
 if(generation===saveGeneration)return saveGame()
}
export async function loadGame(code:string){
 if(!/^[a-f0-9]{32}$/i.test(code))throw Error('Bitte einen gültigen Speicher-Code eingeben.')
 const {state,activate}=await fetchServerGame<GameSave>(code.toLowerCase())
 if(!state||state.version!==1)throw Error('Dieser Spielstand ist ungültig.')
 const previous=snapshot()
 try{apply(state);activate();restoreAvatar(state.avatar,state.tutorial?.stage==='done',state.day?.number);startAutosave()}catch{apply(previous);throw Error('Spielstand konnte nicht geladen werden.')}
}
