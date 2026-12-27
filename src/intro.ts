import {accessX} from './delivery-route'
import {street} from './layout'
import {localized} from './i18n'
import * as T from 'three'
import {scene,group,box as b,lump} from './art'
import {createUsta} from './usta'
import {grantKey,hasKey,resetProgression,entered,unlockShop} from './progression'
import {grantStartingFunds} from './orders'
import {entranceBoards,resetEntranceBoards,updateFurniture} from './environment'
import {player,interact,doors,doorLockX,doorLockY,doorLockDepth} from './world'
import {Item,equipped,give,take,space} from './inventory'

const camp=new T.Group(),caseModel=new T.Group(),keyModel=new T.Group(),suit=createUsta({skin:0,outfit:2,hair:2,facial:3,glasses:0},true)
const blink=document.getElementById('introBlink')!
const prompt=document.getElementById('introPrompt')!
suit.root.name='Investor'
const start=new T.Vector3(1.03,0,8.24)
const casePosition=new T.Vector3(.22,.02,9.03)
const wakeView=new T.Vector3(-6.42,1.3,13.1)
const standView=casePosition.clone().add(new T.Vector3(0,.15,0))
function wakeCamera(cam:T.PerspectiveCamera,rise:number,look:T.Vector3,roll:number){
 cam.position.set(start.x,.36+1.29*rise,start.z)
 cam.lookAt(look)
 cam.rotateZ(roll)
}
function faceCase(){
 player.yaw=Math.atan2(start.x-casePosition.x,start.z-casePosition.z)
 player.pitch=Math.atan2(.15-1.65,Math.hypot(start.x-casePosition.x,start.z-casePosition.z))
}
const recoveryLook=new T.Vector3()
const keyOnCase=new T.Vector3(-.12,.255,.065)
const keyOnGround=new T.Vector3(-.12,.005,.065)
function placeIntroKey(){
 keyModel.position.copy(casePosition).add(collected?keyOnGround:keyOnCase)
 keyModel.rotation.set(0,0,0);keyModel.scale.setScalar(1.65)
}
let elapsed=0,active=true,collected=false,doorTime=0,openingDoor=false
let recoveryTime=-1,recoveryPitch=0,recoveryYaw=0
export const truckRecoveryActive=()=>recoveryTime>=0

export function beginTruckRecovery(){
 recoveryTime=0;recoveryPitch=player.pitch;recoveryYaw=player.yaw
 player.vx=player.vy=player.vz=0
}

export function truckRecoveryFrame(dt:number,cam:T.PerspectiveCamera){
 if(recoveryTime<0)return
 const previous=recoveryTime
 recoveryTime+=Math.min(.1,dt)
 const t=recoveryTime,smooth=T.MathUtils.smoothstep
 if(t<.32){
  const fall=smooth(t,0,.32)
  cam.rotation.set(recoveryPitch-.25*fall,recoveryYaw,.22*fall,'YXZ')
  blink.style.opacity=String(fall)
  return
 }
 if(previous<.32){
  Object.assign(player,{x:start.x,y:start.y,z:start.z,eye:1.65,vx:0,vy:0,vz:0})
  faceCase()
 }
 const rise=smooth(t,2.95,4.35)
 wakeCamera(cam,rise,recoveryLook.lerpVectors(wakeView,standView,smooth(t,2.45,3.55)),.18*(1-smooth(t,2.05,3.45)))
 const flashes=[2.09,2.62,3.03]
 blink.style.opacity=String(Math.max(1-smooth(t,1.65,2.06),...flashes.map(peak=>Math.max(0,1-Math.abs(t-peak)*8))))
 if(t>=4.35)recoveryTime=-1
}
export const entranceActive=()=>openingDoor
const doorRig=new T.Group(),doorHands=[new T.Group(),new T.Group()]
const skin=new T.MeshLambertMaterial({color:0xc58a68,flatShading:true}),sleeve=new T.MeshLambertMaterial({color:0x952429,flatShading:true})
const limbs:T.Mesh<T.CylinderGeometry,T.MeshLambertMaterial>[][]=[]
export const introActive=()=>active
export const caseAvailable=()=>!active&&!collected
export function setupIntro(){

 scene.add(doorRig);doorRig.visible=false
 for(const hand of doorHands){
 group(hand);lump(0,0,0,.085,.045,.075,'#c58a68');for(let i=0;i<4;i++)lump(-.027+i*.017,-.005,-.044,.018,.026,.057,'#c58a68');group(null);doorRig.add(hand)
 hand.traverse(m=>{if(m instanceof T.Mesh)m.material=skin})
 limbs.push([sleeve,skin].map((material,i)=>{const limb=new T.Mesh(new T.CylinderGeometry(i?.046:.072,i?.065:.085,1,8),material);doorRig.add(limb);return limb}))
 }
 group(caseModel)
 b(0,.13,0,.43,.24,.31,'#29282a','wood')
 b(0,.13,.159,.42,.014,.013,'#a29276')
 for(const x of [-.14,.14])b(x,.145,.164,.053,.045,.02,'#c7aa72')
 b(0,.282,0,.16,.025,.048,'#9b8b73');for(const x of [-.07,.07])b(x,.255,0,.025,.06,.048,'#a89b81')
 group(null);caseModel.position.copy(casePosition)
 group(keyModel)
 // Brass bow with an open centre, shaft and two teeth.
 for(const z of [-.018,.018])b(0,.01,z,.040,.016,.009,'#e1bd62')
 for(const x of [-.018,.018])b(x,.01,0,.009,.016,.038,'#e1bd62')
 b(.038,.01,0,.064,.014,.017,'#f3d37e');for(let i=0;i<2;i++)b(.053+i*.018,.01,.014,.012,.014,.021,'#f3d37e')
 group(null)
 placeIntroKey();keyModel.visible=false
 // Dark tailored jacket, white shirt and tie over the original jointed rig.
 const jacket=new T.MeshLambertMaterial({color:0x242a2e,flatShading:true})
 const make=(w:number,h:number,d:number,x:number,y:number,z:number,color:number)=>{
 const m=new T.Mesh(new T.BoxGeometry(w,h,d),color===0x242a2e?jacket:new T.MeshLambertMaterial({color,flatShading:true}))
 m.position.set(x,y,z);return m
 }
 suit.chest.add(make(.50,.47,.44,0,.19,.018,0x242a2e))
 suit.chest.add(make(.18,.27,.014,0,.27,.247,0xe9e5d6))
 suit.chest.add(make(.045,.23,.015,0,.245,.260,0x843d36))
 for(const side of [-1,1]){
 const lapel=make(.09,.27,.025,side*.12,.25,.26,0x343b40);lapel.rotation.z=side*.22;suit.chest.add(lapel)
 }
 suit.hips.add(make(.47,.19,.41,0,.01,0,0x242a2e))
 for(const arm of suit.arms)arm.add(make(.18,.32,.18,0,-.14,0,0x242a2e))
 suit.wrists[0].add(make(.095,.035,.086,0,.033,0,0xbca16d));suit.wrists[0].add(make(.043,.008,.040,0,.054,.032,0xf0dfb6))
 scene.add(suit.root)
 resetIntro()
}
export function resetIntro(){
 recoveryTime=-1
 resetProgression();resetEntranceBoards();elapsed=0;active=true;collected=false;openingDoor=false;doorTime=0;doorRig.visible=false;camp.visible=true;caseModel.visible=false;keyModel.visible=false;suit.root.visible=true
 suit.root.position.set(-6.42,0,13.1);suit.root.rotation.y=0
 prompt.hidden=true;blink.style.opacity='1'
 Object.assign(player,{x:start.x,z:start.z,y:0,yaw:0,pitch:-.42,vx:0,vz:0,vy:0,eye:1.65})
}
// Follow the truck lane, then turn left onto the pavement beyond the junction.
const exitPath=new T.CatmullRomCurve3([
 [-6.42,13.1],[-9,13.1],[-11.8,12.4],[accessX,10],[accessX,0],
 [accessX,-7.8],[-13.65,street.sidewalkZ],[-17,street.sidewalkZ],[-38,street.sidewalkZ]
].map(([x,z])=>new T.Vector3(x,0,z)))
const exitDuration=exitPath.getLength()/2.65
export function introFrame(dt:number,cam:T.PerspectiveCamera){
 if(!active&&!suit.root.visible)return
 elapsed+=Math.min(.1,dt)
 if(elapsed>=8.5){
  if(active)finishIntro()
  const u=Math.min(1,(elapsed-8.5)/exitDuration)
  suit.root.position.copy(exitPath.getPointAt(u))
  const direction=exitPath.getTangentAt(u)
  suit.root.rotation.y=Math.atan2(direction.x,direction.z)
  suit.legs.forEach((leg,i)=>leg.rotation.x=Math.sin(elapsed*9+i*Math.PI)*.34)
  suit.root.visible=u<1
  return
 }
 const t=elapsed
 const approach=T.MathUtils.smoothstep(t,0,3.8)
 // Walk through the gate and clear the dumpster before approaching the pillow.
 const turn=T.MathUtils.smoothstep(t,4.85,5.55)
 const leave=T.MathUtils.clamp((t-5.55)/2.95,0,1)
 const path=approach-leave
 suit.root.position.set(-6.42+path*6.95,0,13.1-path*3.54)
 const facing=Math.atan2(start.x-suit.root.position.x,start.z-suit.root.position.z)
 suit.root.rotation.y=T.MathUtils.lerp(facing,Math.atan2(-6.95,3.54),turn)
 const walking=t<3.8||t>5.55
 suit.legs.forEach((leg,i)=>leg.rotation.x=walking?Math.sin(t*9+i*Math.PI)*.34:0)
 suit.arms[0].rotation.x=-.25-1.0*Math.sin(Math.PI*T.MathUtils.clamp((t-3.7)/1.4,0,1))
 caseModel.visible=t>.48;keyModel.visible=t>=4.7
 if(t<4.7){
  const put=T.MathUtils.smoothstep(t,3.55,4.7)
  const wrist=suit.wrists[1].getWorldPosition(new T.Vector3())
  caseModel.position.copy(wrist).add(new T.Vector3(0,-.29,0)).lerp(casePosition,put)
  suit.chest.rotation.x=.44*Math.sin(put*Math.PI)
  caseModel.rotation.z=.055*Math.sin(t*9)*(1-put)
 }
 else caseModel.position.copy(casePosition)
 if(t>=4.7)placeIntroKey()
 const rise=T.MathUtils.smoothstep(t,6.6,8.5)
 const look=suit.root.position.clone().add(new T.Vector3(0,1.3,0))
 wakeCamera(cam,rise,look.lerp(standView,T.MathUtils.smoothstep(t,4.9,6.45)),.18*(1-T.MathUtils.smoothstep(t,.3,3.9)))
 const flashes=[2.1,6.64]
 blink.style.opacity=String(Math.max(0,...flashes.map(x=>Math.max(0,1-Math.abs(t-x)*7))))

}
function finishIntro(){
 active=false;camp.visible=false;blink.style.opacity='0';caseModel.position.copy(casePosition);caseModel.visible=true;keyModel.visible=true;placeIntroKey()
 faceCase()
 localized(prompt,'Koffer · Linksklick');prompt.hidden=false
}
export function caseTarget(ray:T.Ray){
 if(!caseAvailable())return false
 const box=new T.Box3().setFromObject(caseModel),point=ray.intersectBox(box,new T.Vector3())
 return !!point&&point.distanceTo(ray.origin)<2.16
}
export function collectCase(){
 if(!caseAvailable())return false
 collected=true;grantStartingFunds();caseModel.visible=false
 if(!hasKey())placeIntroKey()
 localized(prompt,hasKey()?'Personaleingang · Schlüssel + E/LMB':'Schlüssel aufnehmen');prompt.hidden=false
 return true
}
export function keyTarget(ray:T.Ray){
 if(active||hasKey()||!keyModel.visible)return false
 const box=new T.Box3().setFromObject(keyModel).expandByScalar(.018),point=ray.intersectBox(box,new T.Vector3())
 return !!point&&point.distanceTo(ray.origin)<2.16
}
export function makeShopKey(){
 const key=new Item('shopKey','Schlüssel')
 key.radius=.075
 const model=keyModel.clone();model.position.set(0,0,0);model.rotation.set(0,0,0);model.scale.setScalar(1.65);model.visible=true;key.model.add(model)
 return key
}
export function collectKey(){
 if(active||hasKey()||!keyModel.visible||!space())return false
 const key=makeShopKey()
 if(!give(key))return false
 grantKey();keyModel.visible=false
 localized(prompt,collected?'Personaleingang · Schlüssel + E/LMB':'Koffer · Linksklick')
 return true
}
export function beginEntrance(){
 if(!hasKey()||equipped()?.kind!=='shopKey'||entered()||openingDoor)return false
 take();keyModel.scale.setScalar(1)
 openingDoor=true;doorTime=0;doorRig.visible=true;camp.visible=false;player.vx=player.vz=0
 keyModel.visible=false;prompt.hidden=true;return true
}
export function entranceFrame(dt:number,cam:T.PerspectiveCamera,skinColor:number,sleeveColor:number){
 if(!openingDoor)return false
 doorTime+=Math.min(.1,dt);const time=doorTime
 skin.color.setHex(skinColor);sleeve.color.setHex(sleeveColor)
 const back=doors.find(d=>d.id==='back')!
 const lock=new T.Vector3(back.x+doorLockX(back),back.y+doorLockY,back.z+doorLockDepth)
 const focus=new T.Vector3(-4.3,1.18,7.7).lerp(lock,T.MathUtils.smoothstep(time,2.04,2.48))
 cam.position.set(-4.3,1.62+.03*T.MathUtils.smoothstep(time,2.7,3.35),8.75);cam.lookAt(focus)
 doorHands.forEach(hand=>hand.rotation.set(0,0,0))
 const stage=Math.min(2,Math.floor(time/.68)),f=T.MathUtils.clamp((time-stage*.68)/.68,0,1)
 const hands=[new T.Vector3(-4.52,1.13,7.78),new T.Vector3(-4.1,1.13,7.78)]
 if(time<2.04){
 const board=entranceBoards.children[stage],y=.6+stage*.48,pull=Math.sin(Math.PI*f)
 for(let i=0;i<2;i++)hands[i].set(-4.48+i*.36,y+.025,7.74+.24*pull)
 board.position.set(-4.3+(f>.55?(f-.55)*1.5:0),y-Math.max(0,f-.48)*.7,7.69+.32*pull);board.rotation.x=f*.75;board.rotation.z=(stage%2?.13:-.13)+f*.8
 if(f>.87)board.visible=false
 for(let i=0;i<stage;i++)entranceBoards.children[i].visible=false
 }else{
 entranceBoards.children.forEach(b=>b.visible=false)
 const f=T.MathUtils.clamp((time-2.04)/1.31,0,1)
 const reach=T.MathUtils.smoothstep(f,0,.38),withdraw=T.MathUtils.smoothstep(f,.76,.98)
 const turn=(T.MathUtils.smoothstep(f,.38,.57)-T.MathUtils.smoothstep(f,.60,.76))*Math.PI*.42
 keyModel.position.copy(lock).add(new T.Vector3(0,-.01,.045+.28*(1-reach)+.22*withdraw))
 keyModel.rotation.set(turn,Math.PI/2,0,'YXZ');keyModel.visible=true
 hands[0].copy(keyModel.position).add(new T.Vector3(0,-.025,.03));hands[1].set(-3.95,.93,8.2)
 doorHands[0].rotation.set(0,Math.PI,-turn);doorHands[1].rotation.y=Math.PI
 }
 hands.forEach((tip,i)=>{const shoulder=new T.Vector3(-4.3+(i?.34:-.34),1.46,8.81),elbow=shoulder.clone().lerp(tip,.5).add(new T.Vector3(i?.07:-.07,-.10,0));doorHands[i].position.copy(tip);const points=[shoulder,elbow,tip];limbs[i].forEach((limb,j)=>{const a=points[j],b=points[j+1],dir=b.clone().sub(a);limb.position.copy(a).lerp(b,.5);limb.scale.y=dir.length()+.018;limb.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize())})})
 if(time<3.35)return false
 openingDoor=false;doorRig.visible=false;keyModel.visible=false;unlockShop();updateFurniture();interact('back')
 // Resume from the last cinematic frame using the gameplay camera convention.
 const view=new T.Euler().setFromQuaternion(cam.quaternion,'YXZ')
 Object.assign(player,{x:cam.position.x,y:0,z:cam.position.z,eye:cam.position.y,
  yaw:view.y,pitch:view.x,vx:0,vy:0,vz:0})
 return true
}
export function hideIntroPrompt(){prompt.hidden=true}
export function introItemPosition(){
 return collected?keyModel.position:caseModel.position
}
export function introSnapshot(){return {elapsed,active,collected,doorTime,openingDoor}}
export function restoreIntro(state:ReturnType<typeof introSnapshot>){
 recoveryTime=-1
 elapsed=state.elapsed;active=state.active;collected=state.collected;doorTime=state.doorTime;openingDoor=state.openingDoor
 camp.visible=active;suit.root.visible=active||elapsed>=8.5&&elapsed<8.5+exitDuration;doorRig.visible=openingDoor
 caseModel.position.copy(casePosition);caseModel.visible=!active&&!collected
 placeIntroKey();keyModel.visible=!active&&!hasKey();if(openingDoor){keyModel.scale.setScalar(1);keyModel.visible=false}
 blink.style.opacity=active?'1':'0'
 prompt.hidden=active||entered()||openingDoor
 localized(prompt,!collected?'Koffer · Linksklick':!hasKey()?'Schlüssel aufnehmen':'Personaleingang · Schlüssel + E/LMB')
}
