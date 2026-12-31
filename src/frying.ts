import {oilDrop} from './audio'
﻿import * as T from 'three'
import {group,box,scene} from './art'
import {actionArm,poseActionArm,supportPlate} from './held-arm'

export function potatoSticks(raw=false){
 const pile=new T.Group()
 group(pile)
 for(let i=0;i<32;i++){
  const stick=box((i%8-3.5)*.021,.012+Math.floor(i/8)*.017,Math.sin(i*7)*.048,
   .015,.015,.096+.032*Math.sin(i*3),raw?'#f8e0a4':['#ffa932','#ffce53','#e79928','#ffd369'][i%4])
  stick.rotation.set(.15*Math.sin(i),.84*Math.sin(i*2),.08*Math.cos(i))
 }
 group(null)
 return pile
}
export function potatoBag(){
 const bag=new T.Group()
 group(bag)
 box(0,.098,0,.142,.174,.076,'#b52f24')
 for(const y of [.01,.188])box(0,y,0,.155,.018,.02,'#f3dbac')
 box(0,.106,.039,.127,.057,.003,'#fff3d2')
 for(let i=0;i<6;i++)box((i-2.5)*.015,.108,.042,.011,.036+.016*Math.sin(i),.004,'#ef9824').rotation.z=.22*Math.sin(i)
 group(null)
 return bag
}

let arm:ReturnType<typeof actionArm>
const rig=new T.Group()
const drops=new T.Group()
const serveDuration=3.45
const dishTarget=new T.Vector3()
const fryPosition=new T.Vector3()
const plateHand= new T.Group()
let support:ReturnType<typeof actionArm>
export const duration=8
export const wells=[0,1].map(()=>({
 basket:new T.Group(),food:potatoSticks(true),foam:new T.Group(),time:0
}))
let motion:{index:number,age:number,bag:T.Group|null,plate?:T.Group}|undefined
export const fryingBusy=()=>!!motion
export function setupFrying(){
 arm=actionArm(0)
 arm.hand.name="fryerGrip"
 rig.add(arm.upper,arm.lower,arm.hand)
 support=actionArm(1)
 support.hand.name="fryerPalm"
 plateHand.add(support.upper,support.lower,support.hand)
 rig.add(plateHand)
 group(drops)
 for(let i=0;i<24;i++)box(0,0,0,.005,.014,.005,'#ffcb59')
 group(null)
 drops.visible=false
 scene.add(rig)
 rig.visible=false
 for(const well of wells){
  well.basket.add(well.food)
  well.food.visible=false
  group(well.foam)
  for(let i=0;i<32;i++){
   const bubble=box(Math.sin(i*17)*.112,0,Math.cos(i*13)*.177,.011,.011,.011,'#fff0ae')
   bubble.userData.size=bubble.scale.x
  }
  group(null)
  well.basket.parent!.add(well.foam)
  well.foam.position.set(well.basket.position.x,.981,0)
  well.foam.visible=false
 }
}
export function startBasket(index:number,bag:T.Group|null,plate?:T.Group){
 const well=wells[index]
 if(bag){
  well.time=.001
  bag.visible=true
  bag.scale.setScalar(1)
  rig.add(bag)
 }else well.time=0
 plateHand.visible=!!plate
 // Keep the inventory model intact for thumbnails and first-person visibility.
 if(plate){
  plate=plate.clone()
  plate.children[1].visible=false
  rig.add(plate)
 }
 motion={index,age:0,bag,plate}
 rig.visible=true
}
export function restoreFrying(times:number[]=[]){
 motion?.plate?.removeFromParent()
 motion?.bag?.removeFromParent()
 if(motion)wells[motion.index].basket.rotation.x=0
 drops.visible=false
 motion=undefined
 rig.visible=false
 wells.forEach((well,i)=>{
  well.time=T.MathUtils.clamp(times[i]||0,0,duration)
  well.basket.position.z=0
  well.basket.rotation.set(0,0,0)
  well.basket.position.y=well.time&&well.time<duration ? .895 : 1.022
  well.food.visible=!!well.time
  well.food.scale.setScalar(1)
  well.food.children.forEach((stick,j)=>{stick.visible=true;stick.position.x=(j%8-3.5)*.021;stick.position.z=Math.sin(j*7)*.048;stick.position.y=.012+Math.floor(j/8)*.017;stick.rotation.x=.15*Math.sin(j)})
  well.foam.visible=false
 })
}
const smooth=T.MathUtils.smoothstep
const homeHeight=1.022
function servePose(index:number,age:number,dt:number){
 const {basket,food}=wells[index]
 const lift=smooth(age,.22,.62)-smooth(age,2.88,3.24)
 const shake=Math.sin(27*age)*(smooth(age,.54,.73)-smooth(age,1.31,1.55))
 const forward=smooth(age,1.51,2.01)-smooth(age,2.58,3.01)
 const tip=smooth(age,1.88,2.26)-smooth(age,2.5,2.86)
 basket.position.set(index===0?.16:-.16,homeHeight+.14*lift+.23*forward+.014*shake,.51*forward+.019*shake)
 basket.rotation.set(.067*shake,0,1.96*tip+.035*shake)
 food.children.forEach((stick,j)=>{
  const slide=smooth(age,1.94+j*.009,2.17+j*.009)
  stick.visible=slide<1
  stick.position.x=(j%8-3.5)*.021*(1-slide)-.13*slide
  stick.position.y=.012+Math.floor(j/8)*.017+.1*slide+.012*Math.abs(shake)*(.5+.5*Math.sin(j))
  stick.position.z=Math.sin(j*7)*.048-.022*shake*Math.cos(j*.8)
  stick.rotation.x=.15*Math.sin(j)+.21*shake*Math.sin(j*5)
 })
 food.visible=age<2.46
 drops.visible=age>.43&&age<1.73
 if(drops.visible){
  basket.parent!.add(drops)
  drops.position.x=basket.position.x
  drops.children.forEach((drop,j)=>{
   const start=.43+j*.046
   const fall=(age-start)/.19
   drop.visible=fall>=0&&fall<1
   if(!drop.visible)return
   const h=homeHeight+.14*smooth(start,.22,.62)
   drop.position.set(.103*Math.sin(j*13),h-(h-.981)*fall*fall,.166*Math.cos(j*7))
   if(j%5===0&&age-dt<start+.17&&age>=start+.17)oilDrop(-.73-basket.position.x)
  })
 }
}
export function fryTick(dt:number,power:boolean){
 if(motion){
  motion.age+=dt
  const {age,index,bag}=motion,well=wells[index]
  if(bag){
   well.food.scale.setScalar(1)
   well.food.visible=age>.37
   well.food.children.forEach((stick,j)=>{
    const fall=smooth(age,.37+j*.012,.63+j*.012)
    stick.visible=fall>0
    stick.position.x=(j%8-3.5)*.021
    stick.position.z=Math.sin(j*7)*.048
    stick.position.y=.012+Math.floor(j/8)*.017+.22*(1-fall*fall)
    stick.rotation.x=.15*Math.sin(j)+1.4*(1-fall)
   })
   well.basket.position.y=homeHeight-.127*smooth(age,.98,1.53)
  }else{
   servePose(index,age,dt)
  }
  if(age>=(bag?1.55:serveDuration)){
   if(motion.plate){
    motion.plate.visible=true
    motion.plate.children[1].visible=true
    motion.plate.children[1].children.forEach((stick,j)=>{
     stick.visible=true
     stick.position.set((j%8-3.5)*.021,.012+Math.floor(j/8)*.017,Math.sin(j*7)*.048)
    })
   }
   motion.plate?.removeFromParent()
   bag?.removeFromParent()
   rig.visible=false
   motion=undefined
  }
 }
 wells.forEach((well,i)=>{
  if(motion?.index===i)return
  const cooking=power&&well.time>0&&well.time<duration
  well.foam.visible=cooking
  if(!cooking)return
  well.time=Math.min(duration,well.time+dt)
  well.basket.position.y=.895+.127*smooth(well.time,7.15,duration)
  const gold=smooth(well.time,1,duration)
  for(const stick of well.food.children){
   const mat=(stick as T.Mesh).material as T.MeshLambertMaterial
   mat.color.setRGB(.95,.74-.24*gold,.37-.31*gold)
  }
  well.foam.children.forEach((bubble,j)=>{
   const t=(well.time*3+j*.317)%1
   bubble.position.y=t*t*(.04+j%5*.017)
   bubble.scale.setScalar(bubble.userData.size*Math.sin(Math.PI*t)*1.24)
  })
  if(well.time===duration)well.foam.visible=false
 })
}
export function fryingFrame(cam:T.Camera){
 if(!motion)return
 const {age,index,bag}=motion
 const basket=wells[index].basket

 const right=new T.Vector3(1,0,0).applyQuaternion(cam.quaternion)
 const hand=basket.localToWorld(new T.Vector3(0,.222,.45))
 if(bag){
  const tilt=smooth(age,.09,.38)-smooth(age,.98,1.32)
  const reach=smooth(age,0,.35)-smooth(age,1.02,1.38)
  hand.set(.18,-.21,-.5).applyQuaternion(cam.quaternion).add(cam.position)
  hand.lerp(basket.localToWorld(new T.Vector3(0,.37,.03)),reach)
  bag.rotation.set(2.85*tilt,Math.PI,.05*Math.sin(age*27)*tilt,'YXZ')
  bag.scale.setScalar(1-.94*smooth(age,1.24,1.51))
  bag.position.copy(hand).sub(new T.Vector3(0,.1*bag.scale.y,0).applyQuaternion(bag.quaternion))
 }
 if(motion.plate){
  const dish=motion.plate
  dish.visible=true
  const rest=new T.Vector3(-.14,-.24,-.56).applyQuaternion(cam.quaternion).add(cam.position)
  const reach=smooth(age,1.25,1.95)-smooth(age,2.72,serveDuration)
  dishTarget.set(basket.position.x-.16,1.04,.51)
  basket.parent!.localToWorld(dishTarget)
  dish.position.copy(rest).lerp(dishTarget,reach)
  dish.rotation.set(0,Math.PI,0)
  supportPlate(support,cam.position,right,dish)
  const pile=dish.children[1]
  pile.visible=true
  pile.children.forEach((stick,j)=>{
   const release=2.17+j*.009
   const t=T.MathUtils.clamp((age-release)/.185,0,1)
   stick.visible=age>=release
   if(!stick.visible)return
   fryPosition.set((j%8-3.5)*.021,.012+Math.floor(j/8)*.017,Math.sin(j*7)*.048)
   if(t<1){
    const lip=basket.localToWorld(new T.Vector3(-.13,.1,Math.sin(j*7)*.048))
    dish.worldToLocal(lip)
    const height=fryPosition.y
    fryPosition.lerpVectors(lip,fryPosition.clone(),t)
    fryPosition.y=T.MathUtils.lerp(lip.y,height,t*t)
   }
   stick.position.copy(fryPosition)
   stick.rotation.z=.08*Math.cos(j)+1.85*(1-t)*Math.sin(j*4)
  })
 }
 if(!bag){
  const reach=smooth(age,0,.22)-smooth(age,3.24,serveDuration)
  hand.lerp(new T.Vector3(.2,-.26,-.46).applyQuaternion(cam.quaternion).add(cam.position),1-reach)
 }
 poseActionArm(arm,cam.position,right,hand,.86,.35-.54*basket.rotation.z,-.12)
}
