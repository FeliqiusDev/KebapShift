import {recipeBookPose,mirrorRecipeBook} from './recipe-book'
import {multiplayerEnabled} from './feature-flags'
import {developerContent} from './developer-content'
import * as T from 'three'
import {apply,snapshot,setVisitingInventory,type GameSave} from './save'
import {gameRequest,serverRunId} from './server-game'
import {player,doors,insideShop,blocked} from './world'
import {aim,use,washUse,restoreLight} from './service'
import {canDropHeld,drop,emptyLoadout,getLoadout,hotkey,loose,setLoadout} from './inventory'
import {restoreFrying} from './frying'
import {guestMealModels,kitchenBusy,refreshOrderStation,restoreKitchen,syncGrillTimers,washActive,washGuestPlate} from './cooking'
import {crowdSnapshot,showCrowd,animateMirroredGuests,guestsInside} from './customer'
import {animateMirroredOrderClock,restoreOrders,syncOrderClock} from './orders'
import {mirrorPaymentResult,paymentEvent} from './payment-display'
import {frontDoor,frontDoorMotion} from './restaurant'
import {restoreDelivery,deliverySnapshot,movingDelivery,mirrorMovingDelivery} from './supply'
import {stream} from './environment'
import {scene} from './art'
import {createUsta} from './usta'
import {tutorialActive} from './tutorial-state'
import {restoreDay,sleepActive,mirrorSleep,recapPhase} from './day'
import {arrivalSnapshot,mirrorArrival} from './arrival-notice'
import {yardOilSnapshot,mirrorYardOil} from './yard-regular'
import type {GuestAction,GuestCommand,GuestPresence,Pose} from './room-protocol'

type RoomState={game:GameSave,crowd:ReturnType<typeof crowdSnapshot>,door:number,frontDoorOpen?:boolean,host:Pose,member:string|null,payment?:ReturnType<typeof paymentEvent>,
 ack:string|null,washing:boolean,sleeping?:boolean,recap?:ReturnType<typeof recapPhase>,occupied?:boolean,arrival?:ReturnType<typeof arrivalSnapshot>,yardOil?:ReturnType<typeof yardOilSnapshot>,truckMotion?:ReturnType<typeof movingDelivery>}
type Hosting={id:string,code:string}
type Visiting={id:string,code:string,command?:GuestCommand}
let hosting:Hosting|undefined,visiting:Visiting|undefined
let timer:number|undefined,exchange=false,generation=0
let member:string|null=null,ack:string|null=null
let guestPose:Pose|null=null
let guestPack=emptyLoadout()
let guestWashing=0
let incoming='',ordersKey='',deliveryKey='',lightingKey=''
let lastSuccess=0
const camera=new T.PerspectiveCamera()
const remote=createUsta({skin:2,outfit:1,hair:1,facial:0,glasses:0})
remote.root.name='onlinePlayer'
scene.add(remote.root)
remote.root.visible=false
let target:Pose|null=null
const spawn:Pose={x:3.88,y:0,z:5.82,yaw:0,pitch:0,eye:1.65}
function notify(){document.dispatchEvent(new Event('multiplayer-change'))}
export const inviteCode=()=>hosting?.code
export const hasRoom=()=>!!hosting
export const isGuest=()=>!!visiting
export const canHost=()=>multiplayerEnabled&&!!serverRunId()&&!visiting&&!tutorialActive()
function playerPose():Pose{
 const {x,y,z,yaw,pitch,eye}=player
 return {x,y,z,yaw,pitch,eye,bookPage:recipeBookPose()}
}
function withGuest<T>(action:()=>T){
 const original=getLoadout()
 setLoadout(guestPack)
 try{return action()}finally{guestPack=getLoadout();setLoadout(original)}
}
function guestItems(){
 if(!hosting)return []
 const pose=guestPose&&insideShop(guestPose.x,guestPose.z)&&!blocked(guestPose.x,guestPose.z)?guestPose:spawn
 return [...new Set(guestPack.slots)].flatMap((item,i)=>item?[{item,position:[pose.x+.13*i,.46,pose.z] as [number,number,number]}]:[])
}
setVisitingInventory(guestItems)
function releaseItems(){
 if(guestWashing&&!washActive())stream.visible=false
 for(const {item,position} of guestItems()){
  const entry=loose(item,new T.Vector3(...position));entry.fall=true
 }
 guestPack=emptyLoadout();guestWashing=0;member=null;guestPose=null;ack=null;mirrorRecipeBook(undefined)
}
function remotePose(pose:Pose|null){
 if(pose&&!target)remote.root.position.set(pose.x,pose.y,pose.z)
 target=pose
 remote.root.visible=!!pose
}
export function multiplayerFrame(dt:number,now:number){
 if(visiting){animateMirroredGuests(dt);animateMirroredOrderClock(dt)}
 if(guestWashing)stream.visible=true
 if(!target)return
 const p=remote.root.position,dx=target.x-p.x,dz=target.z-p.z
 const blend=1-Math.exp(-dt*12)
 p.set(p.x+dx*blend,T.MathUtils.lerp(p.y,target.y,blend),p.z+dz*blend)
 const yaw=Math.PI+target.yaw-remote.root.rotation.y
 remote.root.rotation.y+=Math.atan2(Math.sin(yaw),Math.cos(yaw))*blend
 const stride=Math.min(1,Math.hypot(dx,dz)*5)*Math.sin(now*.012)*.46
 remote.legs.forEach((leg,i)=>leg.rotation.x=(i===0?1:-1)*stride)
 remote.arms.forEach((arm,i)=>arm.rotation.x=(i===0?-1:1)*stride*.65)
}
function roomState():RoomState{
 return {
  game:withGuest(snapshot),crowd:crowdSnapshot(),door:frontDoor.rotation.y,frontDoorOpen:frontDoorMotion.open,host:playerPose(),sleeping:sleepActive(),truckMotion:movingDelivery(),payment:paymentEvent(),
  member,ack,washing:washActive()||guestWashing>0,arrival:arrivalSnapshot(),recap:recapPhase(),occupied:guestsInside(),...(developerContent?{yardOil:yardOilSnapshot()}:{})
 }
}
function applyMirror(state:RoomState,first=false){
 const game=state.game
 if(first){
  const copy=structuredClone(game)
  copy.kitchen.inventory.slots=[null,null,null]
  apply(copy);incoming=ordersKey=deliveryKey=lightingKey=''
 }
 const {timeLeft,...order}=game.orders
 const orders=JSON.stringify(order)
 if(orders!==ordersKey){ordersKey=orders;restoreOrders(game.orders)}
 syncOrderClock(timeLeft)
 restoreDay(game.day,true)
 mirrorSleep(state.recap??(state.sleeping?'review':null))
 const kitchen=structuredClone(game.kitchen)
 if(visiting?.id!==state.member)kitchen.inventory.slots=[null,null,null]
 const kitchenKey=JSON.stringify({
  ...kitchen,mixer:kitchen.mixer&&{...kitchen.mixer,remaining:undefined},
  fryTimes:undefined,fryBaskets:undefined,chopTime:Number(kitchen.chopTime>0),grills:kitchen.grills.map(g=>({...g,time:0})),
  diners:kitchen.diners.map(d=>({...d,remaining:0}))
 })
 if(incoming!==kitchenKey){incoming=kitchenKey;restoreKitchen(kitchen)}
 else{
  syncGrillTimers(kitchen.grills)
  restoreFrying(kitchen.fryTimes,kitchen.fryBaskets,true)
 }
 const delivery=JSON.stringify(game.delivery)
 if(delivery!==deliveryKey||deliverySnapshot().visible!==game.delivery.visible){deliveryKey=delivery;restoreDelivery(game.delivery)}
 mirrorMovingDelivery(state.truckMotion)
 mirrorRecipeBook(state.host.bookPage)
 const lighting=JSON.stringify(game.lighting)
 if(lighting!==lightingKey){lightingKey=lighting;restoreLight(game.light,game.lighting)}
 for(const door of doors){
  const saved=game.doors.find(d=>d.id===door.id)
  if(saved)Object.assign(door,saved)
 }
 frontDoor.rotation.y=state.door
 frontDoorMotion.open=state.frontDoorOpen??state.door>.001
 stream.visible=state.washing
 mirrorPaymentResult(state.payment??null)
 refreshOrderStation(state.crowd.some(guest=>guest.ordering))
 showCrowd(state.crowd,recipe=>guestMealModels(recipe,true),state.occupied)
 mirrorArrival(state.arrival)
 if(developerContent)mirrorYardOil(state.yardOil)
 remotePose(state.host)
}
function execute(command:GuestCommand){
 const {pose,action}=command
 if(!insideShop(pose.x,pose.z)&&pose.z<7.4||blocked(pose.x,pose.z)||washActive()||kitchenBusy()||guestWashing)return
 const original={...player}
 const startGuestWash=()=>{guestWashing=performance.now()+4000;stream.visible=true}
 Object.assign(player,pose,{vx:0,vy:0,vz:0})
 camera.position.set(pose.x,pose.y+pose.eye,pose.z)
 camera.rotation.set(pose.pitch,pose.yaw,0,'YXZ')
 camera.updateMatrixWorld()
 try{
  withGuest(()=>{
   if(action==='use'){aim(camera);use(startGuestWash)}
   else if(action==='alt'){aim(camera);washUse(startGuestWash)}
   else if(action==='drop'){if(canDropHeld())drop(camera)}
   else hotkey(action,camera)
  })
 }finally{Object.assign(player,original)}
}
function receiveGuest(guest:GuestPresence|null){
 const prior=member
 if(prior&&prior!==guest?.id)releaseItems()
 member=guest?.id??null
 guestPose=guest?.pose??null
 remotePose(guestPose)
 mirrorRecipeBook(guestPose?.bookPage)
 if(guestWashing&&performance.now()>=guestWashing){
  withGuest(washGuestPlate)
  guestWashing=0
  if(!washActive())stream.visible=false
 }
 if(guest?.command&&guest.command.id!==ack){
  ack=guest.command.id
  execute(guest.command)
 }
 if(member!==prior)notify()
}
async function poll(){
 if(exchange)return
 const version=generation
 exchange=true
 try{
  if(hosting){
   const {guest}=await gameRequest<{guest:GuestPresence|null}>('room-host',{id:hosting.id,state:roomState(),ack})
   if(version===generation)receiveGuest(guest)
  }else if(visiting){
   const {state}=await gameRequest<{state:RoomState}>('room-guest',{
    code:visiting.code,member:visiting.id,pose:playerPose(),command:visiting.command
   })
   if(version!==generation||!visiting)return
   if(state.ack===visiting.command?.id)visiting.command=undefined
   applyMirror(state)
  }
  if(version===generation)lastSuccess=performance.now()
 }catch(error){
  if(version===generation&&(performance.now()-lastSuccess>6000||
   error instanceof Error&&error.message==='Die Mehrspielerrunde ist beendet.')){
   const disconnected=!!visiting
   stopMultiplayer(false)
   if(disconnected)document.dispatchEvent(new Event('multiplayer-ended'))
  }
 }finally{if(version===generation)exchange=false}
}
function startPolling(){
 lastSuccess=performance.now()
 window.clearInterval(timer)
 timer=window.setInterval(()=>void poll(),850)
 notify()
}
export async function toggleHosting(){
 if(!multiplayerEnabled)throw new Error('Coming Soon')
 if(hosting){
  const closed=hosting
  stopMultiplayer(false)
  await gameRequest('room-close',closed)
  return
 }
 const id=serverRunId()
 if(!id||!canHost())throw Error('Mehrspieler ist nach dem Tutorial in der Online-Version verfügbar.')
 const version=generation
 const room=await gameRequest<{code:string}>('room-open',{id,state:roomState()})
 if(version!==generation){void gameRequest('room-close',{id,code:room.code}).catch(()=>{});return}
 hosting={id,code:room.code}
 startPolling()
}
export async function joinRoom(code:string){
 if(!multiplayerEnabled)throw new Error('Coming Soon')
 const version=generation
 const room=await gameRequest<{id:string,state:RoomState,spawn:Pose}>('room-join',{code})
 if(version!==generation){void gameRequest('room-leave',{code,member:room.id}).catch(()=>{});return}
 visiting={id:room.id,code}
 try{applyMirror(room.state,true)}catch{
  stopMultiplayer()
  throw Error('Runde nicht verfügbar oder bereits voll.')
 }
 Object.assign(player,{...room.spawn,vx:0,vy:0,vz:0,phase:0})
 startPolling()
}
export function guestAction(action:GuestAction){
 if(!visiting)return false
 if(!visiting.command){visiting.command={id:crypto.randomUUID(),pose:playerPose(),action};void poll()}
 return true
}
export function stopMultiplayer(tellServer=true){
 generation++;exchange=false
 window.clearInterval(timer);timer=undefined
 if(hosting){
  releaseItems()
  if(tellServer)void gameRequest('room-close',hosting).catch(()=>{})
 }
 if(visiting&&tellServer)void gameRequest('room-leave',{code:visiting.code,member:visiting.id}).catch(()=>{})
 hosting=visiting=undefined
 remotePose(null)
 notify()
}
