import * as T from 'three'
import {scene} from './art'
import {createUsta,type Look} from './usta'
import {shopReady} from './progression'
import {customerIndex,orderCancelled} from './orders'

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
const guests=looks.map(look=>{
 const character=createUsta(look,true,look.female??0)
 scene.add(character.root)
 return { ...character,elapsed:0,leaving:0,meal:null as T.Group|null,drink:null as T.Group|null }
})
let waiting=0
const hitBox=new T.Box3(),hitPoint=new T.Vector3()
export function guestTarget(ray:T.Ray,range=1.65){
 let best=-1,distance=range
 guests.forEach((g,i)=>{
 if(!g.root.visible||g.meal||i<customerIndex()||orderCancelled(i))return
 const p=g.root.position
 hitBox.min.set(p.x-.28,.12,p.z-.28);hitBox.max.set(p.x+.28,1.79,p.z+.28)
 if(!ray.intersectBox(hitBox,hitPoint))return
 const d=hitPoint.distanceTo(ray.origin)
 if(d<distance){best=i;distance=d}
 })
 return best<0?null:{index:best,distance}
}
export function transformGuest(i:number){
 const g=guests[i]
 if(!g||!g.root.visible||g.meal||i<customerIndex()||orderCancelled(i))return null
 g.root.visible=false
 if(i===customerIndex())waiting=0
 return g.root.position.clone()
}
const ease=T.MathUtils.smoothstep
export function resetGuest(){
 waiting=0
 guests.forEach((g,i)=>{
  g.meal?.removeFromParent();g.drink?.removeFromParent();g.meal=g.drink=null
  g.elapsed=g.leaving=0
  g.root.visible=shopReady();g.root.position.set(5.32,0,.39-i*.88);g.root.rotation.y=i?0:-Math.PI/2
  g.head.rotation.set(0,0,0)
  for(const part of [...g.legs,...g.arms,...g.elbows,...g.knees])part.rotation.set(0,0,0)
 })
}
resetGuest()
export function customer(dt:number,meal:T.Group|null,drink:T.Group|null,correct=true){
 if(!shopReady()){guests.forEach(g=>g.root.visible=false);return false}
 const step=Math.min(.12,dt),index=customerIndex()
 let ready=false
 guests.forEach((g,i)=>{
  const {root,head,arms,legs}=g
  g.elapsed+=step
  if(g.meal){
   g.leaving+=step
   const walk=ease(g.leaving,.85,1.35)
   root.rotation.y=-Math.PI/2+ease(g.leaving,.7,1.45)*Math.PI/2
   root.position.x=5.17+.54*ease(g.leaving,0,1.5)
   root.position.z=.39+Math.max(0,g.leaving-1)*1.48
   for(let j=0;j<2;j++)legs[j].rotation.x=(j?1:-1)*walk*.43*Math.sin(g.leaving*9)
   const pull=ease(g.leaving,0,.72)
   arms[0].rotation.x=-1.1-.09*pull;arms[1].rotation.x=-1.1-.09*pull
   g.meal.position.set(0,1.094+.15*pull,.71-.111*pull)
   if(g.drink)g.drink.position.set(.27,1.04+.12*pull,.54)
   if(g.leaving>6.8){root.visible=false;g.meal.removeFromParent();g.drink?.removeFromParent();g.meal=g.drink=null}
   return
  }
  if(i<index||orderCancelled(i)){root.visible=false;return}
 root.visible=true
  const advancing=guests.some(g=>g.meal&&g.leaving<1.38)?1:0
  let ahead=0
  for(let j=index;j<i;j++)if(!orderCancelled(j))ahead++
  const targetZ=.39-(ahead+advancing)*.88
  const gap=targetZ-root.position.z
  const walking=Math.abs(gap)>.035
  if(walking){
   root.position.z+=Math.sign(gap)*Math.min(Math.abs(gap),step*1.08)
   root.rotation.y=0
   legs.forEach((leg,j)=>leg.rotation.x=(j?1:-1)*.34*Math.sin(g.elapsed*11))
  }else{
   root.position.z=targetZ;root.rotation.y=i===index?-Math.PI/2:0
   legs.forEach(leg=>leg.rotation.x=0)
  }
  const front=i===index&&!walking&&!advancing
  if(front)waiting=meal?waiting+step:0
  const reach=front?ease(waiting,2.4,3.2):0
  root.position.x=5.32-.15*reach
  head.rotation.x=.035*Math.sin(g.elapsed*2.7)+.27*reach
  head.rotation.y=front&&meal&&!correct?.36*Math.sin(waiting*13):.09*Math.sin(g.elapsed*1.1)
  arms.forEach((a,j)=>{
   a.rotation.x=-.15-.95*reach+.03*Math.sin(g.elapsed*2+j)
   a.rotation.z=(j?1:-1)*(-.16-.24*reach)
  })
  if(front&&meal&&waiting>=3.2){
   g.meal=meal;root.add(meal)
   meal.position.set(0,1.094,.71);meal.rotation.set(0,Math.PI,0)
   if(drink){g.drink=drink;root.add(drink);drink.position.set(.27,1.04,.54);drink.rotation.set(0,0,0)}
   waiting=0;ready=true
  }
 })
 return ready
}
