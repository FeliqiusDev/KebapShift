import * as T from 'three'
import {scene} from './art'
import {createUsta,type Look} from './usta'
import {shopReady} from './progression'
import {customerIndex,orderCancelled,speechAt} from './orders'

const looks:(Look&{female?:number})[]=[
 {skin:2,outfit:2,hair:1,facial:3,glasses:1},
 {skin:0,outfit:3,hair:2,facial:3,glasses:0,female:1},
 {skin:1,outfit:1,hair:2,facial:0,glasses:0},
 {skin:3,outfit:0,hair:3,facial:3,glasses:1,female:2},
 {skin:1,outfit:1,hair:1,facial:3,glasses:0,female:3},
 {skin:0,outfit:2,hair:2,facial:2,glasses:0},
 {skin:2,outfit:3,hair:1,facial:3,glasses:1,female:4},
 {skin:1,outfit:0,hair:1,facial:4,glasses:0},
 {skin:0,outfit:0,hair:2,facial:3,glasses:0,female:5},
 {skin:2,outfit:1,hair:1,facial:3,glasses:0,female:2}
]

import {frontDoor,frontDoorMotion} from './restaurant'
import {seats,counterX,entranceX} from './layout'
import {entryChime} from './audio'
import {looseItems} from './inventory'

type Phase='outside'|'line'|'carry'|'sit'|'eat'|'rise'|'exit'|'gone'
type Point=[number,number]
type Meal={contents:number[],wrapped:boolean,ayran:boolean}
const guests=looks.map(look=>{
 const character=createUsta(look,true,look.female??0)
 scene.add(character.root)
 return {...character,phase:'outside' as Phase,elapsed:0,seat:-1,time:0,duration:0,
 route:[] as Point[],meal:null as T.Group|null,drink:null as T.Group|null,recipe:null as Meal|null}
})
type Guest=typeof guests[number]
const ease=T.MathUtils.smoothstep
let arrival=0,waiting=0,door=0
const mirroredEating=new Set<Guest>()
export const crowdSnapshot=()=>guests.map(g=>({
 visible:g.root.visible,x:g.root.position.x,y:g.root.position.y,z:g.root.position.z,yaw:g.root.rotation.y,
 eating:g.phase==='eat'?g.time:null
}))
export function showCrowd(crowd:ReturnType<typeof crowdSnapshot>){
 mirroredEating.clear()
 crowd.forEach((state,i)=>{
  const g=guests[i]
  g.root.visible=state.visible
  g.root.position.set(state.x,state.y,state.z)
  g.root.rotation.y=state.yaw
  if(state.eating!=null&&g.meal){
   g.time=state.eating
   mirroredEating.add(g)
  }
 })
 const current=guests[customerIndex()]
 speechAt(current?.root.visible&&current.root.position.z> -1.05?current.root.position:undefined)
}
export function animateMirroredDiners(dt:number){
 for(const guest of mirroredEating){
  guest.time+=dt
  seated(guest,1,1)
 }
}
export const diners=()=>guests.flatMap((g,index)=>g.recipe?[{index,seat:g.seat,recipe:g.recipe,remaining:g.phase==='eat'?g.duration-g.time:g.duration}]:[])
export function resetGuest(){
 arrival=waiting=door=0;frontDoor.rotation.y=0;frontDoorMotion.open=false;speechAt()
 mirroredEating.clear()
 for(const g of guests){
  g.meal?.removeFromParent();g.drink?.removeFromParent()
  g.meal=g.drink=g.recipe=null;g.seat=-1;g.phase='outside';g.route=[]
  g.root.visible=false;g.root.position.set(entranceX,0,-9.6);g.root.rotation.y=0
  g.elapsed=g.time=0
  for(const part of [g.head,...g.legs,...g.arms,...g.elbows,...g.knees])part.rotation.set(0,0,0)
 }
}
resetGuest()
export function restoreDiners(saved:ReturnType<typeof diners>,make:(r:Meal)=>[T.Group,T.Group|null]){
 for(const d of saved){
  const g=guests[d.index],s=seats[d.seat]
  if(!g||!s||d.index>=customerIndex()||!d.recipe)continue
  g.seat=d.seat;g.recipe=d.recipe;g.duration=d.remaining;g.time=0
  ;[g.meal,g.drink]=make(d.recipe)
  g.root.visible=true;g.root.position.set(s.x,0,s.z);g.root.rotation.y=-s.side*Math.PI/2
  g.phase='eat';g.root.add(g.meal);if(g.drink)g.root.add(g.drink)
  seated(g,1,1)
 }
}
export function guestTarget(ray:T.Ray,range=1.65){
 let best=-1,distance=range
 const box=new T.Box3(),hit=new T.Vector3()
 guests.forEach((g,i)=>{
  if(g.phase!=='line'||i<customerIndex())return
  const p=g.root.position
  box.min.set(p.x-.28,.12,p.z-.28);box.max.set(p.x+.28,1.79,p.z+.28)
  if(ray.intersectBox(box,hit)&&hit.distanceTo(ray.origin)<distance){best=i;distance=hit.distanceTo(ray.origin)}
 })
 return best<0?null:{index:best,distance}
}
export function transformGuest(i:number){
 const g=guests[i]
 if(!g||g.phase!=='line')return null
 g.phase='gone';g.root.visible=false
 if(i===customerIndex())waiting=0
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
function go(g:Guest,dt:number,x:number,z:number){
 const p=g.root.position,dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)
 const step=Math.min(d,dt*1.72)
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
function advance(dt:number,meal:T.Group|null,drink:T.Group|null,correct:boolean,recipe:Meal|null,dirty:(x:number,z:number)=>void){
 let served=false
 arrival-=dt
 const index=customerIndex()
 const active=guests.filter(g=>g.phase!=='outside'&&g.phase!=='gone')
 const next=guests.findIndex((g,i)=>i>=index&&!orderCancelled(i)&&g.phase==='outside')
 const goingOut=active.some(g=>g.phase==='exit'&&g.root.position.z< -7&&g.root.position.x>3)
 if(next>=0&&arrival<=0&&active.length<8&&!goingOut&&!active.some(g=>g.phase==='line'&&g.root.position.z< -6.9)){
  const g=guests[next];g.phase='line';g.root.visible=true;arrival=2.65
 }
 const opening=guests.some(g=>g.root.visible&&g.root.position.x>3.6&&g.root.position.z< -6.95&&g.root.position.z> -9.14)
 frontDoorMotion.open=opening
 door=T.MathUtils.clamp(door+dt*(opening?2.45:-1.55),0,1)
 frontDoor.rotation.y=ease(door,0,1)*1.51
 let rank=0
 speechAt()
 guests.forEach((g,i)=>{
  if(!g.root.visible)return
  const p=g.root.position
  g.time+=dt;g.elapsed+=dt
  if(g.phase==='line'){
   const first=i===index,place=rank++
   const z=first?-.79:-1.52-(place-1)*.855
   const x=first&&p.z>=-2.44?counterX:entranceX
   const old=p.z
   const reached=go(g,dt,x,first&&x===entranceX?-2.4:z)
   if(old< -8&&p.z>=-8)entryChime()
   if(p.z< -7.25)g.arms[1].rotation.x=-1.17*door
   else hold(g,0)
   if(!first||!reached||x!==counterX)return
   g.root.rotation.y=0;speechAt(p)
   waiting=meal?waiting+dt:0
   const reach=ease(waiting,.22,1.05)
   g.head.rotation.y=meal&&!correct?.34*Math.sin(waiting*13):.04*Math.sin(g.elapsed*2)
   g.head.rotation.x=.18*reach
   reachFor(g,0,-.30,1.035,.74,reach);reachFor(g,1,.30,1.14,.74,drink?reach:0)
   if(meal&&recipe&&waiting>=1.15){
    const seat=chooseSeat()
    if(seat<0)return
    g.seat=seat;g.meal=meal;g.drink=drink;g.recipe=recipe
    g.duration=Math.min(30,10+recipe.contents.length*1.12+(drink?4:0)+Math.random()*7)
    g.root.add(meal);meal.position.set(-.3,1.06,.83);meal.rotation.set(0,0,0)
    if(drink){g.root.add(drink);drink.position.set(.30,1.06,.83);drink.rotation.set(0,0,0)}
    const s=seats[seat]
    g.phase='carry';g.time=waiting=0;served=true;speechAt()
    // Enter from the open side of the chair, never across its back.
    g.route=[[2.46,-1.59],[2.46,-3.25],[3.55,-4.03],[3.55,s.approach],[s.x,s.approach],[s.x,s.z]]
   }
   return
  }
  if(g.phase==='carry'||g.phase==='exit'){
   if(g.meal){
    const pull=ease(g.time,0,.43)
    reachFor(g,0,-.3,1.035+.095*pull,.74-.18*pull,1)
    reachFor(g,1,.32,1.14+.105*pull,.74-.18*pull,g.drink?1:0)
    g.head.rotation.set(0,0,0)
    g.meal.position.set(-.3,(1.06+.12*pull)/g.root.scale.y,.83-.26*pull)
    if(g.drink)g.drink.position.set(.3,(1.06+.12*pull)/g.root.scale.y,.83-.26*pull)
    if(pull<1)return
   }else hold(g,0)
   if(go(g,dt,...g.route[0]))g.route.shift()
   if(g.route.length)return
   if(g.phase==='exit'){g.root.visible=false;g.phase='gone';return}
   g.phase='sit';g.time=0
  }
  if(g.phase==='sit'){
   seated(g,ease(g.time,0,.63),ease(g.time,.12,.76))
   if(g.time>.78){g.phase='eat';g.time=0}
  }else if(g.phase==='eat'){
   seated(g,1,1)
   if(g.time>=g.duration){
    const s=seats[g.seat]
    g.meal?.removeFromParent();g.drink?.removeFromParent()
    g.meal=g.drink=g.recipe=null;g.time=0;g.phase='rise'
    dirty(s.plateX,s.z)
   }
  }else if(g.phase==='rise'){
   hold(g,0);seated(g,1-ease(g.time,0,.65),0)
   if(g.time>.68){
    const s=seats[g.seat]
    g.route=[[s.x,s.approach],[3.55,s.approach],[3.55,-7.39],[4.75,-7.39],[4.75,-9.61]]
    g.phase='exit';g.seat=-1;g.head.rotation.set(0,0,0)
   }
  }
 })
 return served
}
export function customer(dt:number,meal:T.Group|null,drink:T.Group|null,correct:boolean,recipe:Meal|null,dirty:(x:number,z:number)=>void){
 if(!shopReady())return false
 for(let left=Math.min(dt,60);left>0;left-=.055)if(advance(Math.min(left,.055),meal,drink,correct,recipe,dirty))return true
 return false
}
