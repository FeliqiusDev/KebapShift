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
const start=new T.Vector3(-11.1,0,-10.65)
const casePosition=new T.Vector3(-10.56,.02,-10.92)
const keyOnCase=new T.Vector3(-.12,.255,.065)
const keyOnGround=new T.Vector3(-.12,.005,.065)
function placeIntroKey(){
 keyModel.position.copy(casePosition).add(collected?keyOnGround:keyOnCase)
 keyModel.rotation.set(0,0,0);keyModel.scale.setScalar(1.65)
}
let elapsed=0,active=true,collected=false,doorTime=0,openingDoor=false
export const entranceActive=()=>openingDoor
const doorRig=new T.Group(),doorHands=[new T.Group(),new T.Group()]
const skin=new T.MeshLambertMaterial({color:0xc58a68,flatShading:true}),sleeve=new T.MeshLambertMaterial({color:0x952429,flatShading:true})
const limbs:T.Mesh<T.CylinderGeometry,T.MeshLambertMaterial>[][]=[]
export const introActive=()=>active
export const caseAvailable=()=>!active&&!collected
export function setupIntro(){
 group(camp);b(0,.012,0,.82,.024,1.72,'#536260','wood')
 for(let i=0;i<8;i++)b(0,.026,-.75+i*.20,.79,.006,.04,'#6f8278')
 group(null);camp.position.copy(start)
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
 resetProgression();resetEntranceBoards();elapsed=0;active=true;collected=false;openingDoor=false;doorTime=0;doorRig.visible=false;camp.visible=true;caseModel.visible=false;keyModel.visible=false;suit.root.visible=true
 suit.root.position.set(start.x+5.0,0,start.z-1.6);suit.root.rotation.y=0
 prompt.hidden=true;blink.style.opacity='1'
 Object.assign(player,{x:start.x,z:start.z,y:0,yaw:0,pitch:-.42,vx:0,vz:0,vy:0,eye:1.65})
}
export function introFrame(dt:number,cam:T.PerspectiveCamera){
 if(!active)return
 elapsed+=Math.min(.1,dt)
 const t=elapsed
 const approach=T.MathUtils.smoothstep(t,0,3.8)
 const leave=T.MathUtils.smoothstep(t,5.1,7.8)
 suit.root.position.set(start.x+4.8-approach*3.6+leave*3.1,0,start.z-1.9+approach*1.0-leave*1.35)
 suit.root.rotation.y=leave>0?Math.PI*.65:Math.atan2(start.x-suit.root.position.x,start.z-suit.root.position.z)
 const walking=t<3.8||t>5.1
 suit.legs.forEach((leg,i)=>leg.rotation.x=walking?Math.sin(t*9+i*Math.PI)*.34:0)
 suit.arms[0].rotation.x=-.25-1.0*Math.sin(Math.PI*T.MathUtils.clamp((t-3.7)/1.4,0,1))
 caseModel.visible=t>=3.9;keyModel.visible=t>=4.7
 if(t<4.7){caseModel.position.set(suit.root.position.x-.32,.45-(t-3.9)*.54,suit.root.position.z+.15);if(t>=3.9)caseModel.position.y=Math.max(.02,caseModel.position.y)}
 else caseModel.position.copy(casePosition)
 if(t>=4.7)placeIntroKey()
 cam.position.set(start.x,.23+1.42*T.MathUtils.smoothstep(t,6.6,8.5),start.z)
 cam.lookAt(t<6.5?suit.root.position.clone().add(new T.Vector3(0,1.25,0)):casePosition.clone().add(new T.Vector3(0,.15,0)))
 const flashes=[.25,1.17,2.1,5.4,6.3,7.0]
 blink.style.opacity=String(Math.max(0,1-t*3,...flashes.map(x=>Math.max(0,1-Math.abs(t-x)*7))))
 if(t>=8.5)finishIntro()
}
function finishIntro(){
 active=false;camp.visible=false;suit.root.visible=false;blink.style.opacity='0';caseModel.position.copy(casePosition);caseModel.visible=true;keyModel.visible=true;placeIntroKey()
 player.yaw=Math.atan2(start.x-casePosition.x,start.z-casePosition.z)
 player.pitch=Math.atan2(.15-1.65,Math.hypot(start.x-casePosition.x,start.z-casePosition.z))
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
 localized(prompt,hasKey()?'Personaleingang · Schlüssel + Rechtsklick':'Schlüssel aufnehmen');prompt.hidden=false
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
 localized(prompt,collected?'Personaleingang · Schlüssel + Rechtsklick':'Koffer · Linksklick')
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
 const lock=new T.Vector3(back.x+doorLockX(back),back.y+doorLockY,back.z-doorLockDepth)
 const focus=new T.Vector3(3.28,1.18,-3.60).lerp(lock,T.MathUtils.smoothstep(time,2.04,2.48))
 cam.position.set(3.28,1.62,-4.58);cam.lookAt(focus)
 doorHands.forEach(hand=>hand.rotation.set(0,0,0))
 const stage=Math.min(2,Math.floor(time/.68)),f=T.MathUtils.clamp((time-stage*.68)/.68,0,1)
 const hands=[new T.Vector3(3.06,1.13,-3.68),new T.Vector3(3.48,1.13,-3.68)]
 if(time<2.04){
 const board=entranceBoards.children[stage],y=.6+stage*.48,pull=Math.sin(Math.PI*f)
 for(let i=0;i<2;i++)hands[i].set(3.10+i*.36,y+.025,-3.64-.24*pull)
 board.position.set(3.28+(f>.55?(f-.55)*1.5:0),y-Math.max(0,f-.48)*.7,-3.59-.32*pull);board.rotation.x=f*.75;board.rotation.z=(stage%2?.13:-.13)+f*.8
 if(f>.87)board.visible=false
 for(let i=0;i<stage;i++)entranceBoards.children[i].visible=false
 }else{
 entranceBoards.children.forEach(b=>b.visible=false)
 const f=T.MathUtils.clamp((time-2.04)/1.31,0,1)
 const reach=T.MathUtils.smoothstep(f,0,.38),withdraw=T.MathUtils.smoothstep(f,.76,.98)
 const turn=(T.MathUtils.smoothstep(f,.38,.57)-T.MathUtils.smoothstep(f,.60,.76))*Math.PI*.42
 keyModel.position.copy(lock).add(new T.Vector3(0,-.01,-.045-.28*(1-reach)-.22*withdraw))
 keyModel.rotation.set(turn,-Math.PI/2,0,'YXZ');keyModel.visible=true
 hands[0].copy(keyModel.position).add(new T.Vector3(0,-.025,-.03));hands[1].set(3.63,.93,-4.10)
 doorHands[0].rotation.set(0,Math.PI,-turn);doorHands[1].rotation.y=Math.PI
 }
 hands.forEach((tip,i)=>{const shoulder=new T.Vector3(3.28+(i?.34:-.34),1.46,-4.66),elbow=shoulder.clone().lerp(tip,.5).add(new T.Vector3(i?.07:-.07,-.10,0));doorHands[i].position.copy(tip);const points=[shoulder,elbow,tip];limbs[i].forEach((limb,j)=>{const a=points[j],b=points[j+1],dir=b.clone().sub(a);limb.position.copy(a).lerp(b,.5);limb.scale.y=dir.length()+.018;limb.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize())})})
 if(time<3.35)return false
 openingDoor=false;doorRig.visible=false;keyModel.visible=false;unlockShop();updateFurniture();interact('back');player.yaw=Math.PI;player.pitch=-.12;return true
}
export function hideIntroPrompt(){prompt.hidden=true}
export function introSnapshot(){return {elapsed,active,collected,doorTime,openingDoor}}
export function restoreIntro(state:ReturnType<typeof introSnapshot>){
 elapsed=state.elapsed;active=state.active;collected=state.collected;doorTime=state.doorTime;openingDoor=state.openingDoor
 camp.visible=active;suit.root.visible=active;doorRig.visible=openingDoor
 caseModel.position.copy(casePosition);caseModel.visible=!active&&!collected
 placeIntroKey();keyModel.visible=!active&&!hasKey();if(openingDoor){keyModel.scale.setScalar(1);keyModel.visible=false}
 blink.style.opacity=active?'1':'0'
 prompt.hidden=active||entered()||openingDoor
 localized(prompt,!collected?'Koffer · Linksklick':!hasKey()?'Schlüssel aufnehmen':'Personaleingang · Schlüssel + Rechtsklick')
}
