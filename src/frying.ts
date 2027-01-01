import {oilDrop,grillClick,toastReady} from './audio'
import * as T from 'three'
import {group,box,scene,worldHud,canvas} from './art'
import {tr} from './i18n'
import {fryerOil} from './fryer-oil'
import {fryDuration as duration,burnAt} from './rules'
import {actionArm,poseActionArm,supportPlate} from './held-arm'

import {openPacket,potatoSticks,servingLayoutData} from './potatoes'
export {duration,burnAt}
export {potatoSticks,potatoBag} from './potatoes'

let arm:ReturnType<typeof actionArm>
const rig=new T.Group()
const drops=new T.Group()
const serveDuration=3.45
const dishTarget=new T.Vector3()
const fryPosition=new T.Vector3()
const plateHand= new T.Group()
let support:ReturnType<typeof actionArm>
const homeHeight=1.022,oilHeight=.895
const smooth=T.MathUtils.smoothstep
const moveDuration=.48,gripDuration=.74
type BasketState={loaded:boolean,down:boolean,depth:number}
export const wells=[0,1].map(()=>{
 const foam=new T.Group()
 return {
  basket:new T.Group(),food:potatoSticks(true),foam,oil:fryerOil(foam),time:0,loaded:false,down:false,depth:0,
  clock:new T.Sprite(new T.SpriteMaterial()),lastLabel:'',drips:new T.Group(),drain:0
 }
})
type Motion={index:number,age:number,bag:T.Group|null,plate?:T.Group,foil?:number[],handle?:boolean}
let motion:Motion|undefined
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
  well.clock.name='fryerTimer'
  well.clock.position.copy(well.basket.localToWorld(new T.Vector3(0,.425,0)))
  well.clock.scale.set(.294,.096,1)
  well.clock.visible=false
  worldHud.add(well.clock)
  group(well.drips)
  for(let i=0;i<12;i++)box(.103*Math.sin(i*13),0,.166*Math.cos(i*7),.005,.012,.005,'#ffcb59')
  group(null)
  well.basket.parent!.add(well.drips)
  well.drips.position.x=well.basket.position.x
  well.drips.visible=false
  well.basket.add(well.food)
  well.food.visible=false
  well.oil.mount(well.basket.parent as T.Group,well.basket.position.x)
 }
}
export function startBasket(index:number,bag:T.Group|null,plate?:T.Group){
 const well=wells[index]
 well.drips.visible=false
 well.drain=0
 if(bag){
  well.time=0
  well.loaded=true
  shadeFries(well)
  well.food.visible=false
  well.food.children.forEach(stick=>stick.visible=false)
  bag.visible=true
  bag.scale.setScalar(1)
  rig.add(bag)
 }else{well.time=0;well.loaded=false}
 plateHand.visible=!!plate||!!bag
 // Keep the inventory model intact for thumbnails and first-person visibility.
 if(plate){
  plate=plate.clone()
  plate.children[1].visible=false
  rig.add(plate)
 }
 motion={index,age:0,bag,plate,foil:bag?openPacket(bag):undefined}
 rig.visible=true
}
export function toggleBasket(index:number){
 const well=wells[index]
 if(!well.loaded||motion)return
 well.down=!well.down
 well.foam.visible=false
 well.drips.visible=false
 well.drain=0
 motion={index,age:0,bag:null,handle:true}
 plateHand.visible=false
 rig.visible=true
}
export function emptyBurntBasket(index:number){
 const well=wells[index]
 if(!well.down&&well.time>=burnAt){
  well.loaded=false
  well.time=0
  well.food.visible=well.clock.visible=false
 }
}

function positionBasket(well:typeof wells[number]){
 const t=smooth(well.depth,0,1)
 well.basket.position.y=T.MathUtils.lerp(homeHeight,oilHeight,t)+.025*Math.sin(Math.PI*t)
 well.basket.position.z=.044*Math.sin(Math.PI*t)
 well.basket.rotation.x=-.065*Math.sin(Math.PI*t)
}
const raw=new T.Color('#f8e0a4'),gold=new T.Color('#ffbb35'),char=new T.Color('#170f0b')
export function burntPortion(){
 const pile=potatoSticks()
 // The golden portions share materials. Only darken the discarded portion.
 for(const stick of pile.children){
  const mesh=stick as T.Mesh<T.BufferGeometry,T.MeshLambertMaterial>
  mesh.material=mesh.material.clone()
  mesh.material.color.copy(char)
 }
 return pile
}
function shadeFries(well:typeof wells[number]){
 const browning=smooth(well.time,0,duration)
 const burnt=well.time>=burnAt
 for(const stick of well.food.children){
  const mat=(stick as T.Mesh).material as T.MeshLambertMaterial
  if(burnt)mat.color.copy(char)
  else mat.color.copy(raw).lerp(gold,browning)
 }
}

export function restoreFrying(times:number[]=[],states?:BasketState[],preserveEffects=false){
 motion?.plate?.removeFromParent()
 motion?.bag?.removeFromParent()
 if(motion)wells[motion.index].basket.rotation.x=0
 drops.visible=false
 motion=undefined
 rig.visible=false
 wells.forEach((well,i)=>{
  const state=states?.[i]
  well.time=T.MathUtils.clamp(times[i]||0,0,burnAt)
  // Older saves automatically submerged unfinished portions and raised cooked ones.
  well.loaded=well.time>0||!!state?.loaded
  well.down=well.loaded&&(state?.down??well.time<duration)
  well.depth=well.loaded?T.MathUtils.clamp(state?.depth??Number(well.down),0,1):0
  well.drain=0
  well.drips.visible=well.clock.visible=false
  well.basket.rotation.set(0,0,0)
  positionBasket(well)
  well.food.visible=well.loaded
  shadeFries(well)
  well.food.scale.setScalar(1)
  well.food.children.forEach((stick,j)=>{stick.visible=true;stick.position.x=(j%8-3.5)*.021;stick.position.z=Math.sin(j*7)*.048;stick.position.y=.012+Math.floor(j/8)*.017;stick.rotation.x=.15*Math.sin(j)})
  if(!preserveEffects)well.oil.reset(well.depth)
 })
}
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
const loadDuration=2.48,firstRelease=1.23
const mouth=new T.Vector3(),outlet=new T.Vector3()
const packetRotation=new T.Quaternion(),packetAngles=new T.Euler()
// All coordinates here are basket-local. The stream and the hand follow the same
// seam, including on slow frames where several fries leave in one tick.
function packetPose(age:number,basketX:number){
 const turn=smooth(age,.71,1.32)-smooth(age,1.94,2.34)
 const shake=Math.sin((age-1.39)*25)*(smooth(age,1.39,1.53)-smooth(age,1.83,1.98))
 const reach=smooth(age,.62,1.25)
 packetAngles.set(.2-.49*turn,.08*(1-turn),2.95*turn+.075*shake,'YXZ')
 packetRotation.setFromEuler(packetAngles)
 mouth.set((.022-basketX)*(1-reach)+.012*shake,.438-.213*reach+.013*shake+.054*Math.sin(turn*Math.PI),.268-.26*reach)
}
function pour(age:number,well:typeof wells[number],foil:number[]){
 const pull=smooth(age,.31,.52)
 foil[0]=pull+.08*Math.sin(18*(age-.52))*(pull-smooth(age,.52,.73))
 foil[1]=smooth(age,1.25,1.98)
 well.food.visible=age>=firstRelease
 well.food.children.forEach((stick,j)=>{
  const release=firstRelease+j*.014+.033*Math.sin(j*2.7)
  const seconds=age-release
  stick.visible=seconds>=0
  if(!stick.visible)return
  const x=(j%8-3.5)*.021,y=.012+Math.floor(j/8)*.017,z=Math.sin(j*7)*.048
  const t=Math.min(1,seconds/.211)
  if(t<1){
   packetPose(release,well.basket.position.x)
   outlet.set(x*.62,0,z*.32).applyQuaternion(packetRotation).add(mouth)
   stick.position.set(T.MathUtils.lerp(outlet.x,x,t),T.MathUtils.lerp(outlet.y,y,t*t),T.MathUtils.lerp(outlet.z,z,t))
  }else stick.position.set(x,y,z)
  stick.rotation.x=.15*Math.sin(j)+(1.48+.38*Math.sin(j*5))*(1-t)
  stick.rotation.y=.84*Math.sin(j*2)*t
 })

}

export function fryTick(dt:number,power:boolean){
 if(motion){
  motion.age+=dt
  const {age,index,bag}=motion,well=wells[index]
  if(motion.handle){
   if(age>=gripDuration){rig.visible=false;motion=undefined}
  }else if(bag){
   pour(age,well,motion.foil!)
  }else{
   servePose(index,age,dt)
  }
  if(motion&&age>=(bag?loadDuration:serveDuration)){
   if(motion.plate){
    motion.plate.visible=true
    motion.plate.children[1].visible=true
    motion.plate.children[1].children.forEach((stick,j)=>{
     stick.visible=true
     stick.position.copy(servingLayoutData[j].center)
    })
   }
   motion.plate?.removeFromParent()
   bag?.removeFromParent()
   rig.visible=false
   motion=undefined
  }
 }
 wells.forEach((well,i)=>{
  if(motion?.index===i&&!motion.handle){updateOil(well,dt,power);return}
  const remaining=well.down?(1-well.depth)*moveDuration:0
  if(well.depth!==Number(well.down)){
   const before=well.depth
   well.depth=T.MathUtils.clamp(well.depth+(well.down?1:-1)*dt/moveDuration,0,1)
   positionBasket(well)
   if(before<=.31&&well.depth>.31&&well.loaded)oilDrop(-.73-well.basket.position.x)
   if(well.depth===Number(well.down)){
    grillClick(-.73-well.basket.position.x,well.down)
    if(!well.down){well.drain=.55;oilDrop(-.73-well.basket.position.x)}
   }
  }
  if(well.drain>0){
   well.drain=Math.max(0,well.drain-dt)
   well.drips.visible=well.drain>0
   well.drips.children.forEach((drop,j)=>{
    const t=(.55-well.drain-.032*j)/.095
    drop.visible=t>=0&&t<1
    drop.position.y=homeHeight-.041*t*t
   })
  }
  const heating=power&&well.loaded&&well.down&&well.depth===1&&well.time<burnAt
  if(heating){
   const before=well.time
   well.time=Math.min(burnAt,before+Math.max(0,dt-remaining))
   if(before<duration&&well.time>=duration)toastReady(-.73-well.basket.position.x)
   shadeFries(well)
  }
  updateOil(well,dt,power)
 })
}
function updateOil(well:typeof wells[number],dt:number,power:boolean){
 const active=power&&well.loaded&&well.down&&well.depth===1&&well.time<burnAt
 well.oil.update(dt,well.depth,power,active,well.time)
}
export function guestFryerEffects(dt:number,power:boolean){
 for(const well of wells)updateOil(well,dt,power)
}
// Small world-space displays share the grill palette and hide during capture.
export function basketTimers(power:boolean){
 wells.forEach((w,i)=>{
  const {clock,time}=w
  clock.visible=w.loaded&&!(motion?.index===i&&motion.bag)
  if(!clock.visible)return
  const burnt=time>=burnAt,ready=time>=duration,active=power&&w.down&&w.depth===1
  const fraction=ready?(burnAt-time)/(burnAt-duration):time/duration
  const width=Math.round(144*fraction)
  const seconds=Math.ceil((ready?burnAt:duration)-time)
  const paused=!active&&!burnt
  const label=burnt?tr('VERBRANNT'):(ready?tr('FERTIG')+' ':'')+seconds+'s'
  const ink=burnt?'#ff7051':ready?(seconds<=2?'#ff9955':'#b0ff8c'):'#ffcd70'
  const key=label+':'+width+':'+paused
  if(w.lastLabel===key)return
  w.lastLabel=key
  const map=clock.material.map??canvas(160,52,()=>{})
  const c=map.image.getContext('2d')
  c.fillStyle='#192820';c.fillRect(0,0,160,52)
  c.fillStyle=ink;c.font='bold 21px monospace';c.textAlign='center';c.fillText(label,paused?90:80,27,paused?120:148)
  if(paused){c.fillRect(10,11,5,16);c.fillRect(19,11,5,16)}
  c.fillStyle='#523c32';c.fillRect(8,35,144,10)
  c.fillStyle=ink;c.fillRect(8,35,width,10)
  map.needsUpdate=true
  if(!clock.material.map){clock.material.map=map;clock.material.needsUpdate=true}
 })
}

export function fryingFrame(cam:T.Camera){
 if(!motion)return
 const {age,index,bag}=motion
 const basket=wells[index].basket

 const right=new T.Vector3(1,0,0).applyQuaternion(cam.quaternion)
 const hand=basket.localToWorld(new T.Vector3(0,.222,.45))
 if(motion.handle){
  const grip=smooth(age,0,.13)-smooth(age,moveDuration,gripDuration)
  const rest=new T.Vector3(.2,-.31,-.42).applyQuaternion(cam.quaternion).add(cam.position)
  hand.lerp(rest,1-grip)
  poseActionArm(arm,cam.position,right,hand,.32+.61*grip,.31,-.12-.12*wells[index].depth)
  return
 }
 if(bag){
  packetPose(age,basket.position.x)
  const enter=smooth(age,0,.24),exit=smooth(age,2.08,loadDuration)
  const pinch=smooth(age,.04,.27)-smooth(age,.52,.79)
  const pull=smooth(age,.31,.52)
  bag.quaternion.copy(basket.getWorldQuaternion(new T.Quaternion())).multiply(packetRotation)
  bag.position.copy(mouth)
  basket.localToWorld(bag.position)
  bag.position.sub(new T.Vector3(0,.202,0).applyQuaternion(bag.quaternion))
  bag.position.addScaledVector(right,.15*(1-enter)+.32*exit)
  bag.position.y-=.14*(1-enter)+.45*exit
  // One hand holds the body while the other pulls the front lip towards the player.
  hand.set(.061-.108*smooth(age,.76,1.31),.064,.004).applyQuaternion(bag.quaternion).add(bag.position)
  const fingers=new T.Vector3(-.049+.031*pull,.199,.037*pull).applyQuaternion(bag.quaternion).add(bag.position)
  const rest=new T.Vector3(-.29,-.45,-.32).applyQuaternion(cam.quaternion).add(cam.position)
  plateHand.visible=pinch>0
  if(plateHand.visible)poseActionArm(support,cam.position,right,rest.lerp(fingers,pinch),.22+.6*pinch,-.25,.25)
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
   fryPosition.copy(servingLayoutData[j].center)
   if(t<1){
    const lip=basket.localToWorld(new T.Vector3(-.13,.1,Math.sin(j*7)*.048))
    pile.worldToLocal(lip)
    const height=fryPosition.y
    fryPosition.lerpVectors(lip,fryPosition.clone(),t)
    fryPosition.y=T.MathUtils.lerp(lip.y,height,t*t)
   }
   stick.position.copy(fryPosition)
   stick.rotation.z=.45*Math.cos(j)+1.85*(1-t)*Math.sin(j*4)
  })
 }
 if(!bag){
  const reach=smooth(age,0,.22)-smooth(age,3.24,serveDuration)
  hand.lerp(new T.Vector3(.2,-.26,-.46).applyQuaternion(cam.quaternion).add(cam.position),1-reach)
 }
 poseActionArm(arm,cam.position,right,hand,.86,.35-.54*basket.rotation.z,-.12)
}
