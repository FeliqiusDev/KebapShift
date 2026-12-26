import {developerContent} from './developer-content'
import * as T from 'three'
import {scene} from './art'
import {createUsta,type Look} from './usta'
import {shopReady} from './progression'
import {customerIndex,recipeForGuest,courierOrder,speechAt,advanceOrderClock,cancelOrder} from './orders'
import {courierGuestSlot,recipeSlot} from './rules'
import {acceptingGuests} from './day'
import {tutorialActive} from './tutorial-state'
import {setGuestOil} from './guest-oil'

const looks:(Look&{female?:number})[]=[
 {skin:2,outfit:2,hair:1,facial:3,glasses:1},
 {skin:0,outfit:3,hair:2,facial:3,glasses:0,female:1},
 {skin:1,outfit:1,hair:2,facial:0,glasses:0},
 {skin:3,outfit:0,hair:3,facial:3,glasses:1,female:2},
 {skin:1,outfit:1,hair:1,facial:3,glasses:0,female:3},
 {skin:0,outfit:2,hair:2,facial:2,glasses:0},
 {skin:2,outfit:3,hair:2,facial:2,glasses:0},
 {skin:1,outfit:0,hair:1,facial:4,glasses:0},
 {skin:0,outfit:0,hair:2,facial:3,glasses:0,female:5},
 {skin:2,outfit:1,hair:1,facial:3,glasses:0,female:2},
 {skin:3,outfit:2,hair:2,facial:3,glasses:0,female:4}
]

import {frontDoor,frontDoorMotion} from './restaurant'
import {seats,counterX,entranceX,street} from './layout'
import {entryChime} from './audio'
import {showArrival} from './arrival-notice'
import {looseItems} from './inventory'

type Phase='outside'|'line'|'carry'|'sit'|'eat'|'rise'|'exit'|'sidewalk'|'gone'
type Point=[number,number]
export type GuestMeal={contents:number[],wrapped:boolean,ayran:boolean,yellowSauce?:boolean}
const guestModels=looks.map((look,index)=>{
 const character=createUsta(look,true,look.female??0,index===courierGuestSlot)
 scene.add(character.root)
 return {...character,phase:'outside' as Phase,elapsed:0,seat:-1,time:0,duration:0,...(developerContent?{yellowHair:false}:{}),
 route:[] as Point[],meal:null as T.Group|null,drink:null as T.Group|null,recipe:null as GuestMeal|null,
 upset:false,index:-1}
})
const guests=guestModels
type Guest=typeof guests[number]
const ease=T.MathUtils.smoothstep
const guestInterval=()=>10+Math.random()*50
const announcementDuration=3.2
const announcement=document.getElementById('shiftStart')!
let shakeTime=0
export function rejectOrder(){shakeTime=.95}
let arrival=0,waiting=0,door=0,announcementTime=0
export function announceShift(){
 announcementTime=announcementDuration
 announcement.style.setProperty('--shift-progress','1')
 announcement.hidden=false
}
const mirroredEating=new Set<Guest>()
const mirroredExits=new Set<Guest>()
let mirroredOccupancy:boolean|undefined
const atCounter=(g:Guest)=>g.phase==='line'&&Math.abs(g.root.position.x-counterX)<.015&&Math.abs(g.root.position.z+.79)<.015
export const guestOrdering=()=>guests.some(g=>g.index===customerIndex()&&atCounter(g))
export const guestsInside=()=>mirroredOccupancy??guests.some(g=>
 g.root.visible&&g.phase!=='sidewalk'&&(g.phase!=='exit'||g.root.position.z>=-8)
)
const speechHeight=(index:number)=>courierOrder(index)?1.94:1.87
export const crowdSnapshot=()=>guests.map(g=>({
 index:g.index,visible:g.root.visible,x:g.root.position.x,y:g.root.position.y,z:g.root.position.z,yaw:g.root.rotation.y,
 eating:g.phase==='eat'?g.time:null,ordering:atCounter(g),
 ...(developerContent&&g.yellowHair?{yellowHair:true}:{}),
 leaving:g.phase==='exit'||g.phase==='sidewalk'?{time:g.time,upset:g.upset,recipe:g.recipe}:undefined
}))
export function showCrowd(crowd:ReturnType<typeof crowdSnapshot>,makeTakeaway:(r:GuestMeal)=>[T.Group,T.Group|null],occupied?:boolean){
 mirroredOccupancy=occupied??crowd.some(g=>g.visible&&g.z>=-8)
 mirroredEating.clear()
 crowd.forEach((state,i)=>{
  const g=guests[i]
  if(!g)return
  g.root.visible=state.visible
  g.root.position.set(state.x,state.y,state.z)
  g.root.rotation.y=state.yaw
  if(developerContent)setGuestYellow(g,state.visible&&state.yellowHair===true)
  if(state.eating!=null&&g.meal){
   g.time=state.eating
   mirroredEating.add(g)
  }
  if(state.leaving){
   const {time,upset,recipe}=state.leaving
   if(recipe&&!g.meal){
    ;[g.meal,g.drink]=makeTakeaway(recipe)
    g.root.add(g.meal);if(g.drink)g.root.add(g.drink)
   }
   g.time=time;g.upset=upset
   mirroredExits.add(g)
  }else if(mirroredExits.delete(g)){
   clearGuestMeal(g);g.upset=false;g.head.rotation.set(0,0,0);hold(g,0)
   for(const leg of g.legs)leg.rotation.x=0
  }
 })
 const index=customerIndex(),slot=crowd.findIndex(state=>state.index===index&&state.ordering)
 speechAt(slot>=0?guests[slot].root.position:undefined,speechHeight(index))
}
export function animateMirroredGuests(dt:number){
 for(const guest of mirroredEating){
  guest.time+=dt
  seated(guest,1,1)
 }
 for(const guest of mirroredExits){
  guest.time+=dt
  if(exitPose(guest))guest.legs.forEach((leg,j)=>leg.rotation.x=(j?1:-1)*.34*Math.sin(guest.time*11))
 }
}
export const diners=()=>guests.flatMap((g,slot)=>g.recipe&&g.seat>=0?[{index:g.index,slot,seat:g.seat,recipe:g.recipe,remaining:Math.max(0,g.phase==='eat'?g.duration-g.time:g.duration),...(developerContent&&g.yellowHair?{yellowHair:true}:{})}]:[])
function setGuestYellow(g:Guest,active:boolean){
 if(g.root.name==='LieferAli')active=false
 if(!developerContent||!!g.yellowHair===active)return
 g.yellowHair=active;g.setYellowHair(active);setGuestOil(g.head,active)
}
function clearGuestMeal(g:Guest){
 g.meal?.removeFromParent();g.drink?.removeFromParent()
 g.meal=g.drink=g.recipe=null
}
export function resetGuest(){
 shakeTime=0;arrival=waiting=door=announcementTime=0;announcement.hidden=true
 frontDoor.rotation.y=0;frontDoorMotion.open=false;speechAt()
 mirroredEating.clear();mirroredExits.clear()
 mirroredOccupancy=undefined
 for(const g of guestModels){
  setGuestYellow(g,false)
  clearGuestMeal(g);g.seat=-1;g.phase='outside';g.route=[];g.upset=false;g.index=-1
  g.root.visible=false;g.root.position.set(entranceX,0,-9.6);g.root.rotation.y=0
  g.elapsed=g.time=0
  for(const part of [g.head,...g.legs,...g.arms,...g.elbows,...g.knees])part.rotation.set(0,0,0)
 }
}
resetGuest()
function assignGuest(index:number,preferred=recipeSlot(recipeForGuest(index))){
 const free=(g:Guest)=>g.phase==='outside'||g.phase==='gone'
 const match=guests[preferred]
 const guest=match&&free(match)?match:preferred!==courierGuestSlot?guests.find((g,i)=>i!==courierGuestSlot&&free(g)):undefined
 if(!guest)return
 guest.index=index;guest.time=guest.elapsed=0;guest.upset=false
 setGuestYellow(guest,false)
 guest.root.position.set(entranceX,0,-9.6);guest.root.rotation.y=0
 for(const part of [guest.head,...guest.legs,...guest.arms,...guest.elbows,...guest.knees])part.rotation.set(0,0,0)
 return guest
}
export function restoreDiners(saved:ReturnType<typeof diners>,make:(r:GuestMeal)=>[T.Group,T.Group|null]){
 for(const d of saved){
  const s=seats[d.seat]
  if(!s||d.index>=customerIndex()||!d.recipe)continue
  const g=assignGuest(d.index,d.slot)
  if(!g)continue
  g.seat=d.seat;g.recipe=d.recipe;g.duration=d.remaining;g.time=0
  ;[g.meal,g.drink]=make(d.recipe)
  g.root.visible=true;g.root.position.set(s.x,0,s.z);g.root.rotation.y=-s.side*Math.PI/2
  g.phase='eat';g.root.add(g.meal);if(g.drink)g.root.add(g.drink)
  if(developerContent&&d.yellowHair&&d.recipe.yellowSauce&&!courierOrder(d.index))setGuestYellow(g,true)
  seated(g,1,1)
 }
}
export function guestTarget(ray:T.Ray,range=1.65){
 let best=-1,distance=range
 const box=new T.Box3(),hit=new T.Vector3()
 guests.forEach(g=>{
  if(g.phase!=='line'||g.index!==customerIndex())return
  const p=g.root.position
  box.min.set(p.x-.28,.12,p.z-.28);box.max.set(p.x+.28,1.79,p.z+.28)
  if(ray.intersectBox(box,hit)&&hit.distanceTo(ray.origin)<distance){best=g.index;distance=hit.distanceTo(ray.origin)}
 })
 return best<0?null:{index:best,distance}
}
export function transformGuest(i:number){
 const g=guests.find(g=>g.index===i&&g.phase==='line')
 if(!g||g.phase!=='line')return null
 g.phase='gone';g.root.visible=false
 if(i===customerIndex()){waiting=0;arrival=guestInterval()}
 return g.root.position.clone()
}
function chooseSeat(){
 const items=looseItems()
 let best=-1,score=-Infinity
 seats.forEach((s,i)=>{
  if(guests.some(g=>g.seat===i)||items.some(it=>Math.hypot(it.model.position.x-s.plateX,it.model.position.z-s.z)<.34))return
  let value=Math.random()*.2
  for(const g of guests)if(g.seat>=0){
   const other=seats[g.seat]
   if(other.table===s.table)value-=other.side===s.side?5:3
  }
  if(value>score){score=value;best=i}
 })
 return best
}
export const seatAvailable=()=>chooseSeat()>=0
function go(g:Guest,dt:number,x:number,z:number,speed=1.72){
 const p=g.root.position,dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)
 const step=Math.min(d,dt*speed)
 if(d>.001){
  p.x+=dx*step/d;p.z+=dz*step/d
  const diff=Math.atan2(dx,dz)-g.root.rotation.y
  g.root.rotation.y+=Math.atan2(Math.sin(diff),Math.cos(diff))*Math.min(1,dt*13)
 }
 g.legs.forEach((leg,j)=>leg.rotation.x=d>.04?(j?1:-1)*.34*Math.sin(g.elapsed*11):0)
 return d<=step+.001
}
// Two-link reach in the shoulder's vertical plane, including the rig's neutral wrist bend.
function reachFor(g:Guest,j:number,x:number,y:number,z:number,weight:number){
 const side=j?1:-1,arm=g.arms[j],elbow=g.elbows[j]
 const dx=x-side*.248,down=1.35-y
 const forward=Math.sqrt(Math.max(.001,z*z+dx*dx-.066**2))
 const bend=Math.acos(T.MathUtils.clamp((down*down+forward*forward-.349**2-.296**2)/(2*.349*.296),-1,1))
 const angle=Math.atan2(forward,down)-Math.atan2(.296*Math.sin(bend),.349+.296*Math.cos(bend))
 arm.rotation.order='YXZ'
 arm.rotation.y=weight*(Math.atan2(dx,z)-Math.atan2(side*.066,forward))
 arm.rotation.x=T.MathUtils.lerp(-.12,.077-angle,weight)
 elbow.rotation.x=(.365-bend)*weight
}
function hold(g:Guest,amount:number){
 for(let j=0;j<2;j++){
  reachFor(g,j,j?.32:-.3,j?1.245:1.13,.56,j===0||g.drink?amount:0)
 }
}
const eatingGrip=new T.Vector3()
const biteTarget=new T.Vector3(),biteEdge=new T.Vector3()
const mouthLocal=new T.Vector3(0,-.098,.159)
const openEdgeLocal=new T.Vector3(0,.073,.152)
const up=new T.Vector3(0,1,0)
const faceMouth=new T.Quaternion(),turnAround=new T.Quaternion().setFromAxisAngle(up,Math.PI)
function seated(g:Guest,t:number,setDown:number){
 const s=seats[g.seat]
 const turn=-s.side*Math.PI/2-g.root.rotation.y
 g.root.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*ease(t,0,.62)
 g.root.position.y=-.345*t
 for(let j=0;j<2;j++){
  g.legs[j].rotation.x=-1.52*t;g.knees[j].rotation.x=1.48*t
 }
 if(!g.meal)return
 const bite=Math.pow(Math.max(0,Math.sin(g.time*2.35)),3)*setDown
 if(developerContent&&g.phase==='eat'&&g.seat>=0&&g.recipe?.yellowSauce&&!courierOrder(g.index)&&bite>=.90)setGuestYellow(g,true)
 const sip=g.drink&&Math.sin(g.time*1.1)<-.65?(-Math.sin(g.time*1.1)-.65)/.35*setDown:0
 g.head.rotation.x=.15*t+.035*bite-.23*sip
 const y=(1.18-.39*setDown-g.root.position.y)/g.root.scale.y
 reachFor(g,1,.34-.19*sip,y+.06+.475*sip,.56-.35*sip,g.drink?1:0)
 g.meal.position.set(-.3*(1-setDown),y,.57+.10*setDown)
 const food=g.meal.children[1]
 if(food){
  // Match the exposed bread edge to a point just in front of the lips,
  // using the animated head instead of a fixed lift height.
  biteTarget.copy(mouthLocal)
  g.head.localToWorld(biteTarget)
  g.root.worldToLocal(biteTarget)
  faceMouth.copy(g.head.quaternion).multiply(turnAround)
  food.quaternion.setFromAxisAngle(up,Math.PI*setDown).slerp(faceMouth,bite)
  biteEdge.copy(openEdgeLocal).applyQuaternion(food.quaternion)
  food.position.copy(biteTarget).sub(g.meal.position).sub(biteEdge).multiplyScalar(bite)
  // Grip the wrapped side and keep the hand aligned as the food tilts.
  eatingGrip.set(.112,.042,-.042).applyQuaternion(food.quaternion)
  eatingGrip.add(food.position).add(g.meal.position)
  reachFor(g,0,eatingGrip.x,eatingGrip.y,eatingGrip.z,1)
 }
 if(g.drink){
  g.drink.position.set(.30-.19*sip,y+.475*sip,.60-.35*sip)
  g.drink.rotation.x=-.86*sip
 }
}
function leaveCounter(g:Guest,upset:boolean){
 g.phase='exit';g.time=0;g.upset=upset
 g.route=[[2.46,-1.59],[2.46,-3.25],[3.55,-4.03],[3.55,-7.39],[entranceX,-7.39],[entranceX,street.sidewalkZ]]
}
function exitPose(g:Guest){
 if(g.meal){
  const pull=ease(g.time,0,.43)
  reachFor(g,0,-.3,1.035+.095*pull,.74-.18*pull,1)
  reachFor(g,1,.32,1.14+.105*pull,.74-.18*pull,g.drink?1:0)
  g.head.rotation.set(0,0,0)
  g.meal.position.set(-.3,(1.06+.12*pull)/g.root.scale.y,.83-.26*pull)
  if(g.drink)g.drink.position.set(.3,(1.06+.12*pull)/g.root.scale.y,.83-.26*pull)
  return pull>=1
 }
 hold(g,0)
 const anger=g.upset?Math.max(0,1-g.time/.54):0
 g.head.rotation.set(-.19*anger,.46*Math.sin(g.time*23)*anger,0)
 if(anger>0){
  for(let j=0;j<2;j++)reachFor(g,j,j?.38:-.38,1.25,.44,Math.sin(anger*Math.PI)*.82)
 }
 return !anger
}
type GuestEvent='served'|'expired'
function advance(dt:number,meal:T.Group|null,drink:T.Group|null,correct:boolean,recipe:GuestMeal|null,dirty:(x:number,z:number)=>void){
 let event:GuestEvent|undefined
 const index=customerIndex()
 const hasOrder=guests.some(g=>g.index===index&&g.phase==='line')
 const active=guests.filter(g=>g.phase!=='outside'&&g.phase!=='gone'&&g.phase!=='sidewalk')
 const awaitingDeparture=active.some(g=>g.phase==='exit'&&(g.upset||g.recipe))
 if(!awaitingDeparture)arrival=Math.max(0,arrival-dt)
 announcementTime=Math.max(0,announcementTime-dt)
 const goingOut=active.some(g=>g.phase==='exit'&&g.root.position.z< -7&&g.root.position.x>3)
 const canAdmit=acceptingGuests()&&(index===0||!tutorialActive()&&!announcementTime)
 if(!hasOrder&&canAdmit&&!arrival&&active.length<8&&!awaitingDeparture&&!goingOut){
  const next=assignGuest(index)
  if(next){next.phase='line';next.root.visible=true}
 }
 const opening=guests.some(g=>g.root.visible&&g.root.position.x>3.6&&g.root.position.z< -6.95&&g.root.position.z> -9.14)
 frontDoorMotion.open=opening
 door=T.MathUtils.clamp(door+dt*(opening?2.45:-1.55),0,1)
 frontDoor.rotation.y=ease(door,0,1)*1.51
 speechAt()
 guests.forEach(g=>{
  if(!g.root.visible)return
  const p=g.root.position
  g.time+=dt;g.elapsed+=dt
  if(g.phase==='line'){
   const x=p.z>=-2.44?counterX:entranceX
   const old=p.z
   const reached=go(g,dt,x,x===entranceX?-2.4:-.79)
   if(old< -8&&p.z>=-8){
    entryChime()
    const order=recipeForGuest(g.index)
    showArrival(g.index,order.name,courierOrder(g.index))
   }
   if(p.z< -7.25)g.arms[1].rotation.x=-1.17*door
   else hold(g,0)
   if(g.index!==index||!reached||x!==counterX)return
   g.root.rotation.y=0;speechAt(p,speechHeight(index))
   if(!meal&&index>0&&advanceOrderClock(dt)){
    cancelOrder(index,'expire')
    leaveCounter(g,true);waiting=0;arrival=guestInterval();speechAt();event='expired';return
   }
   shakeTime=Math.max(0,shakeTime-dt)
   waiting=meal&&correct?waiting+dt:0
   const reach=ease(waiting,.22,1.05)
   g.head.rotation.y=shakeTime>0?.49*Math.sin(shakeTime*4*Math.PI/.95)*Math.sin(Math.PI*shakeTime/.95):.04*Math.sin(g.elapsed*2)
   g.head.rotation.x=.18*reach
   reachFor(g,0,-.30,1.035,.74,reach);reachFor(g,1,.30,1.14,.74,drink?reach:0)
   if(correct&&meal&&recipe&&waiting>=1.15){
    const courier=courierOrder(index),seat=courier?-1:chooseSeat()
    if(!courier&&seat<0)return
    g.seat=seat;g.meal=meal;g.drink=drink;g.recipe=recipe
    g.root.add(meal);meal.position.set(-.3,1.06,.83);meal.rotation.set(0,0,0)
    if(drink){g.root.add(drink);drink.position.set(.30,1.06,.83);drink.rotation.set(0,0,0)}
    g.time=waiting=0;arrival=guestInterval();event='served';speechAt()
    if(courier){leaveCounter(g,false);return}
    g.duration=Math.min(30,10+recipe.contents.length*1.12+(drink?4:0)+Math.random()*7)
    const s=seats[seat]
    g.phase='carry'
    // Enter from the open side of the chair, never across its back.
    g.route=[[2.46,-1.59],[2.46,-3.25],[3.55,-4.03],[3.55,s.approach],[s.x,s.approach],[s.x,s.z]]
   }
   return
  }
  if(g.phase==='sidewalk'){
   exitPose(g)
   if(go(g,dt,...g.route[0],2.08)){
    setGuestYellow(g,false)
    clearGuestMeal(g);g.root.visible=false;g.phase='gone';g.upset=false
   }
   return
  }
  if(g.phase==='carry'||g.phase==='exit'){
   if(!exitPose(g))return
   if(go(g,dt,...g.route[0]))g.route.shift()
   if(g.route.length)return
   if(g.phase==='exit'){
    const direction=Math.random()<.5?-1:1
    g.route=[[direction*(street.fogEnd+.5),street.sidewalkZ]]
    g.phase='sidewalk'
    return
   }
   g.phase='sit';g.time=0
  }
  if(g.phase==='sit'){
   seated(g,ease(g.time,0,.63),ease(g.time,.12,.76))
   if(g.time>.78){g.phase='eat';g.time=0}
  }else if(g.phase==='eat'){
   seated(g,1,1)
   if(g.time>=g.duration){
    const s=seats[g.seat]
    clearGuestMeal(g);g.time=0;g.phase='rise'
    dirty(s.plateX,s.z)
   }
  }else if(g.phase==='rise'){
   hold(g,0);seated(g,1-ease(g.time,0,.65),0)
   if(g.time>.68){
    const s=seats[g.seat]
    g.route=[[s.x,s.approach],[3.55,s.approach],[3.55,-7.39],[entranceX,-7.39],[entranceX,street.sidewalkZ]]
    g.phase='exit';g.seat=-1;g.head.rotation.set(0,0,0)
   }
  }
 })
 return event
}
export function customer(dt:number,meal:T.Group|null,drink:T.Group|null,correct:boolean,recipe:GuestMeal|null,dirty:(x:number,z:number)=>void){
 if(!shopReady())return
 let event:GuestEvent|undefined
 for(let left=Math.min(dt,60);left>0;left-=.055){
  event=advance(Math.min(left,.055),meal,drink,correct,recipe,dirty)
  if(event)break
 }
 if(!announcement.hidden){
  announcement.hidden=announcementTime<=0
  announcement.style.setProperty('--shift-progress',String(announcementTime/announcementDuration))
 }
 return event
}
