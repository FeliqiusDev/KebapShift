import {tutorialSnapshot,restoreTutorial} from './tutorial-state'
import {player,doors} from './world'
import {progressionSnapshot,restoreProgression} from './progression'
import {introSnapshot,restoreIntro} from './intro'
import {orderSnapshot,restoreOrders} from './orders'
import {kitchenSnapshot,restoreKitchen} from './cooking'
import {deliverySnapshot,restoreDelivery} from './supply'
import {lightSnapshot,restoreLight,resetKitchen} from './service'
import {updateFurniture} from './environment'
import {indexSurfaces} from './inventory'
import {resetGuest} from './customer'

// Persist gameplay data only. Reconstruct the scene from its existing models.
function snapshot(){
 return {version:1,player:{...player,vx:0,vz:0},doors:doors.map(({id,open,t,swingSide})=>({id,open,t,swingSide})),
 progression:progressionSnapshot(),intro:introSnapshot(),orders:orderSnapshot(),
 kitchen:kitchenSnapshot(),delivery:deliverySnapshot(),light:lightSnapshot(),tutorial:tutorialSnapshot()}
}
type GameSave=ReturnType<typeof snapshot>
const prefix='kebap.save.1.'
const validCode=(code:string)=>/^\d{6}$/.test(code)
function apply(state:GameSave){
 resetKitchen()
 restoreTutorial(state.tutorial)
 restoreProgression(state.progression);updateFurniture();indexSurfaces()
 restoreIntro(state.intro);restoreOrders(state.orders);resetGuest()
 Object.assign(player,state.player,{vx:0,vz:0})
 for(const door of doors){
  const saved=state.doors.find(d=>d.id===door.id)
  if(saved){door.open=saved.open;door.t=saved.t;door.swingSide=saved.swingSide}
 }
 restoreKitchen(state.kitchen);restoreDelivery(state.delivery);restoreLight(state.light)
}
export function saveGame(){
 const data=JSON.stringify(snapshot())
 // Reuse a code for an identical state; never overwrite another world.
 for(let i=0;i<localStorage.length;i++){
  const key=localStorage.key(i)
  if(key?.startsWith(prefix)&&localStorage.getItem(key)===data)return key.slice(prefix.length)
 }
 for(let attempt=0;attempt<100;attempt++){
  const random=crypto.getRandomValues(new Uint32Array(1))[0]
  const code=String(random%1000000).padStart(6,'0')
  const key=prefix+code
  if(localStorage.getItem(key)!==null)continue
  localStorage.setItem(key,data)
  return code
 }
 throw Error('Kein freier Speicher-Code gefunden.')
}
export function loadGame(code:string){
 if(!validCode(code))throw Error('Bitte einen sechsstelligen Code eingeben.')
 const data=localStorage.getItem(prefix+code)
 if(!data)throw Error('Spielstand in diesem Browser nicht gefunden.')
 const state=JSON.parse(data) as GameSave
 if(!state||state.version!==1||!state.player||!Array.isArray(state.doors)||!state.progression||!state.intro||!state.orders||!state.kitchen||!state.delivery)throw Error('Dieser Spielstand ist ungültig.')
 const previous=snapshot()
 try{apply(state)}catch{apply(previous);throw Error('Spielstand konnte nicht geladen werden.')}
}
