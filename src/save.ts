import {storeServerGame,fetchServerGame} from './server-game'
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
function apply(state:GameSave){
 resetKitchen()
 restoreTutorial(state.tutorial)
 restoreProgression(state.progression);updateFurniture();indexSurfaces()
 restoreIntro(state.intro);restoreOrders(state.orders);resetGuest()
 const {x,y,z,yaw,pitch,vy,eye,phase}=state.player
 Object.assign(player,{x,y,z,yaw,pitch,vy,eye,phase,vx:0,vz:0})
 for(const door of doors){
  const saved=state.doors.find(d=>d.id===door.id)
  if(saved){door.open=saved.open;door.t=saved.t;door.swingSide=saved.swingSide}
 }
 restoreKitchen(state.kitchen);restoreDelivery(state.delivery);restoreLight(state.light)
}
let saving:Promise<string>|undefined
let saveGeneration=0
let autosaveTimer:number|undefined
let lastAutosaveError=''
let lastAutoSnapshot=''
export function stopAutosave(){
 window.clearInterval(autosaveTimer);autosaveTimer=undefined
 saveGeneration++;saving=undefined;lastAutosaveError='';lastAutoSnapshot=''
}
export function startAutosave(){
 stopAutosave()
 if(location.protocol==='file:')return
 const generation=saveGeneration
 const saveIfDue=()=>{
  if(saving)return
  const serialized=JSON.stringify(snapshot())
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
 const serialized=JSON.stringify(snapshot())
 saving=storeServerGame(JSON.parse(serialized)).then(code=>{
  if(generation===saveGeneration){lastAutosaveError='';lastAutoSnapshot=serialized}
  return code
 }).finally(()=>{if(generation===saveGeneration)saving=undefined})
 return saving
}
export async function loadGame(code:string){
 if(!/^[a-f0-9]{32}$/i.test(code))throw Error('Bitte einen gültigen Speicher-Code eingeben.')
 const {state,activate}=await fetchServerGame<GameSave>(code.toLowerCase())
 if(!state||state.version!==1)throw Error('Dieser Spielstand ist ungültig.')
 const previous=snapshot()
 try{apply(state);activate();startAutosave()}catch{apply(previous);throw Error('Spielstand konnte nicht geladen werden.')}
}
