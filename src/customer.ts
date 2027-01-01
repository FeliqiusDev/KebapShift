import {blocked} from './world'
import {developerContent} from './developer-content'
import * as T from 'three'
import {scene,canvas} from './art'
import {createUsta,type Look} from './usta'
import {shopReady} from './progression'
import {customerIndex,recipeForGuest,courierOrder,speechAt,advanceOrderClock,cancelOrder,setVipCustomer,aliCustomerDue,shopLevel} from './orders'
import {courierGuestSlot,recipeSlot,aliSpawnAllowed} from './rules'
import {acceptingGuests,daySnapshot} from './day'
import {currentLanguage} from './i18n'
import {streamerModeEnabled} from './streamer-mode'
import {streetSpawnPoint} from './street-spawn'
import {tutorialActive} from './tutorial-state'
import {setGuestOil} from './guest-oil'
import {registerNpcBody} from './npc-collision'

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
import {seats,counterX,entranceX,street,passX} from './layout'
import {entryChime,spatulaContactSound} from './audio'
import {showArrival} from './arrival-notice'
import {looseItems} from './inventory'

type Phase='outside'|'line'|'carry'|'sit'|'eat'|'rise'|'returnPlate'|'farewell'|'exit'|'sidewalk'|'gone'
type Point=[number,number]
export type GuestMeal={fries?:'side'|'only',durum?:boolean,contents:number[],wrapped:boolean,ayran:boolean,water?:boolean,cola?:boolean,yellowSauce?:boolean}
type Guest=ReturnType<typeof createUsta>&{phase:Phase;elapsed:number;seat:number;time:number;duration:number;yellowHair?:boolean;route:Point[];meal:T.Group|null;drink:T.Group|null;recipe:GuestMeal|null;upset:boolean;leaveWithMeal?:boolean;index:number;isVip:boolean;thanks:T.Sprite|null;thanksTime:number;hitRun:boolean;hitKick:T.Vector3;hitKickTime:number}
type SlapEffect={burst:T.Group;burstMaterial:T.MeshBasicMaterial;cheeks:T.Mesh[];smoke:{mesh:T.Mesh;side:number;delay:number}[];burstTime:number;reaction:boolean;smokeClock:number}
const slapEffects=new WeakMap<Guest,SlapEffect>()
const eatingFries=new WeakMap<Guest,T.Group>()
function makeSlapEffect(g:Guest){
 const burst=new T.Group();burst.name='spatulaComicBurst';burst.position.set(0,1.18,.31);burst.visible=false;g.root.add(burst)
 const burstMaterial=new T.MeshBasicMaterial({color:0xffd12e,transparent:true,opacity:1,depthWrite:false,side:T.DoubleSide})
 for(let i=0;i<12;i++){const angle=i*Math.PI/6,line=new T.Mesh(new T.BoxGeometry(i%2?.105:.073,.018,.009),burstMaterial);line.position.set(Math.cos(angle)*.145,Math.sin(angle)*.145,0);line.rotation.z=angle;burst.add(line)}
 const starShape=new T.Shape();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,r=i%2?.045:.105,x=Math.cos(a)*r,y=Math.sin(a)*r;if(i===0)starShape.moveTo(x,y);else starShape.lineTo(x,y)}starShape.closePath()
 const starGeometry=new T.ShapeGeometry(starShape)
 for(const [x,y,scale] of [[-.19,.18,.72],[.19,-.16,.58]] as const){const star=new T.Mesh(starGeometry,burstMaterial);star.position.set(x,y,.012);star.scale.setScalar(scale);burst.add(star)}
 const cheeks:T.Mesh[]=[]
 const blushMaterial=new T.MeshBasicMaterial({color:0xc96066,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide})
 for(const side of [-1,1]){const cheek=new T.Mesh(new T.CircleGeometry(.019,8),blushMaterial.clone());cheek.position.set(side*.077,-.046,.164);cheek.visible=false;g.head.add(cheek);cheeks.push(cheek)}
 const smoke:{mesh:T.Mesh;side:number;delay:number}[]=[]
 for(const side of [-1,1])for(let i=0;i<3;i++){const mesh=new T.Mesh(new T.IcosahedronGeometry(.012,0),new T.MeshBasicMaterial({color:0xc6c2bf,transparent:true,opacity:0,depthWrite:false}));mesh.visible=false;g.head.add(mesh);smoke.push({mesh,side,delay:i*.13})}
 slapEffects.set(g,{burst,burstMaterial,cheeks,smoke,burstTime:0,reaction:false,smokeClock:0})
}
function spatulaEffectFrame(g:Guest,dt:number){
 const fx=slapEffects.get(g);if(!fx)return
 fx.burstTime=Math.max(0,fx.burstTime-dt)
 fx.burst.visible=fx.burstTime>0;fx.burst.scale.setScalar(.9+(1-fx.burstTime)*.36);fx.burstMaterial.opacity=Math.min(1,fx.burstTime*3.4)
 for(const cheek of fx.cheeks){const material=cheek.material as T.MeshBasicMaterial;material.opacity=fx.reaction?.55:0;cheek.visible=fx.reaction}
 if(!fx.reaction){for(const puff of fx.smoke){puff.mesh.visible=false;(puff.mesh.material as T.MeshBasicMaterial).opacity=0}return}
 fx.smokeClock+=dt
 for(const puff of fx.smoke){const t=(fx.smokeClock+puff.delay)%1.02,rise=t/.72,active=t<.72;puff.mesh.visible=active;if(!active)continue;puff.mesh.position.set(puff.side*(.155+.04*rise)+Math.sin(t*12)*.008,-.01+rise*.15,.028);puff.mesh.scale.setScalar(.62+rise*.95);(puff.mesh.material as T.MeshBasicMaterial).opacity=.34*(1-rise)}
}
function spatulaEffect(g:Guest,point:T.Vector3,source:T.Vector3){
 const fx=slapEffects.get(g);if(!fx)return
 g.root.updateWorldMatrix(true,false)
 const local=g.root.worldToLocal(point.clone())
 const normal=g.root.worldToLocal(source.clone()).sub(local)
 if(normal.lengthSq()<.001)normal.set(0,0,1)
 normal.normalize()
 fx.burst.position.copy(local).addScaledVector(normal,.009)
 fx.burst.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),normal)
 fx.burst.visible=true;fx.burstTime=.82;fx.reaction=true;fx.smokeClock=0
 spatulaContactSound(point.x,point.z)
}
function thanksBubble(){
 const map=canvas(352,92,c=>{
  c.fillStyle='#33271e';c.fillRect(8,7,336,72);c.fillStyle='#f0e5c8';c.fillRect(12,11,328,64)
  c.fillStyle='#33271e';c.beginPath();c.moveTo(163,74);c.lineTo(181,74);c.lineTo(171,88);c.fill()
  c.fillStyle='#28352e';c.font='bold 22px monospace';c.textAlign='center';c.textBaseline='middle';c.fillText('Thank you for being here',176,42)
 })
 const bubble=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}))
 bubble.position.set(0,2.24,0);bubble.scale.set(.91,.238,1);bubble.visible=false
 return bubble
}
function farewellBubble(lines:string[]){
 const map=canvas(640,lines.length===1?94:140,c=>{
  const h=c.canvas.height
  c.fillStyle='#33271e';c.fillRect(6,5,628,h-19)
  c.beginPath();c.moveTo(290,h-18);c.lineTo(326,h-18);c.lineTo(307,h-2);c.fill()
  c.fillStyle='#f0e5c8';c.fillRect(10,9,620,h-28)
  c.fillStyle='#28352e';c.font='bold 27px monospace';c.textAlign='center';c.textBaseline='middle'
  lines.forEach((line,i)=>c.fillText(line,320,lines.length===1?38:39+i*43,604))
 })
 const bubble=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}))
 bubble.position.set(0,2.29,0);bubble.scale.set(1.48,lines.length===1?.218:.324,1);bubble.visible=false
 return bubble
}
const vipReturnX=passX-.52
let vipFarewell:T.Sprite|null=null,vipKiss:T.Sprite|null=null
const kissMap=canvas(64,40,c=>{
 // Small pixel-art lips, with a dark opening and a light upper edge.
 const rect=(color:string,x:number,y:number,w:number,h:number)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 rect('#76232b',8,17,48,7);rect('#76232b',14,12,36,17)
 rect('#b93544',12,16,40,9);rect('#df4755',17,12,13,7);rect('#df4755',34,12,13,7)
 rect('#f16b70',21,10,7,4);rect('#f16b70',36,10,7,4)
 rect('#681c29',18,19,29,3);rect('#e84e59',19,23,27,5);rect('#ff8990',25,24,13,2)
})
const kissMark=new T.Sprite(new T.SpriteMaterial({map:kissMap,transparent:true,depthWrite:false}))
kissMark.visible=false
scene.add(kissMark)
const kissStart=new T.Vector3(),kissEnd=new T.Vector3()
function hideKiss(){kissMark.visible=false}
function makeGuest(look:Look,female:number,courier=false,isVip=false):Guest{
 const character=createUsta(look,true,female,courier,false,isVip)
 scene.add(character.root)
 registerNpcBody(()=>character.root.visible?{x:character.root.position.x,z:character.root.position.z,radius:female?.255:.27}:null)
 const thanks=isVip?thanksBubble():null
 if(thanks)character.root.add(thanks)
 const guest:Guest={...character,phase:'outside',elapsed:0,seat:-1,time:0,duration:0,...(developerContent?{yellowHair:false}:{}),
  route:[],meal:null,drink:null,recipe:null,upset:false,index:-1,isVip,thanks,thanksTime:0,hitRun:false,hitKick:new T.Vector3(),hitKickTime:0}
 makeSlapEffect(guest)
 return guest
}
const guests:Guest[]=looks.map((look,index)=>makeGuest(look,look.female??0,index===courierGuestSlot))
const vipGuest=makeGuest({skin:2,outfit:7,hair:8,facial:1,glasses:6},0,false,true)
vipFarewell=farewellBubble(['Thank you for spending time with me.','Thank you for letting me spend time with you.'])
vipKiss=farewellBubble(['Muuuuuaaaaaahhhh!'])
vipGuest.root.add(vipFarewell,vipKiss)
guests.push(vipGuest)
const ease=T.MathUtils.smoothstep
export const guestArrivalInterval=(level=shopLevel(),roll=Math.random())=>{
 const progress=T.MathUtils.clamp((level-1)/24,0,1)
 const average=30-27*progress
 return average*(.85+.30*T.MathUtils.clamp(roll,0,1))
}
export const guestCapacity=(level=shopLevel())=>level<=5?2:Math.round(2+6*T.MathUtils.clamp((level-5)/20,0,1))
const guestInterval=()=>guestArrivalInterval()
const announcementDuration=3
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
 eatingFries.get(g)?.removeFromParent();eatingFries.delete(g)
 g.meal?.removeFromParent();g.drink?.removeFromParent()
 g.meal=g.drink=g.recipe=null
}
export function resetGuest(){
 hideKiss()
 if(vipFarewell)vipFarewell.visible=false
 if(vipKiss)vipKiss.visible=false
 shakeTime=0;arrival=waiting=door=announcementTime=0;announcement.hidden=true;setVipCustomer(null)
 frontDoor.rotation.y=0;frontDoorMotion.open=false;speechAt()
 mirroredEating.clear();mirroredExits.clear()
 mirroredOccupancy=undefined
 for(const g of guests){
  setGuestYellow(g,false)
  clearGuestMeal(g);g.seat=-1;g.phase='outside';g.route=[];g.upset=false;g.leaveWithMeal=false;g.index=-1
  g.root.visible=false;g.root.position.set(entranceX,0,-9.6);g.root.rotation.y=0
  g.hitRun=false;g.hitKick.set(0,0,0);g.hitKickTime=0
  const fx=slapEffects.get(g);if(fx){fx.burstTime=0;fx.reaction=false;fx.smokeClock=0}
  g.thanksTime=0;if(g.thanks){g.thanks.visible=false;g.thanks.material.opacity=1}
  g.elapsed=g.time=0
  for(const part of [g.head,...g.legs,...g.arms,...g.elbows,...g.knees])part.rotation.set(0,0,0)
 }
}
resetGuest()
function assignGuest(index:number,preferred=recipeSlot(recipeForGuest(index)),vip=false):Guest|undefined{
 const free=(g:Guest)=>g.phase==='outside'||g.phase==='gone'
 const match=vip?vipGuest:guests[preferred]
 const guest=match&&free(match)?match:!vip&&preferred!==courierGuestSlot?guests.find((g,i)=>i!==courierGuestSlot&&!g.isVip&&free(g)):undefined
 if(!guest)return
 guest.index=index;guest.time=guest.elapsed=0;guest.upset=false;guest.leaveWithMeal=false;guest.isVip=vip;guest.thanksTime=0
 guest.hitRun=false;guest.hitKick.set(0,0,0);guest.hitKickTime=0
 const fx=slapEffects.get(guest);if(fx){fx.burstTime=0;fx.reaction=false;fx.smokeClock=0}
 setGuestYellow(guest,false)
 const spawn=streetSpawnPoint(Math.random()<.5?-1:1)
 guest.root.position.set(spawn.x,0,spawn.z);guest.root.rotation.y=0
 guest.route=vip?[[entranceX,street.sidewalkZ],[entranceX,-7.39],...vipInteriorRoute([entranceX,-7.39],[counterX,-.79])]:[[entranceX,street.sidewalkZ],[entranceX,-2.4]]
 if(guest.thanks){guest.thanks.visible=false;guest.thanks.material.opacity=1}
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
function spatulaTargetAllowed(g:Guest,includeWalking:boolean){
 if(g.phase==='line')return g.index===customerIndex()
 if(g.phase==='eat')return true
 return includeWalking&&['carry','rise','exit','returnPlate','farewell'].includes(g.phase)
}
export function guestTargetSegment(from:T.Vector3,to:T.Vector3,includeWalking=true,radius=.13){
 const delta=to.clone().sub(from),length=delta.length();if(length<.00001)return null
 const ray=new T.Ray(from,delta.multiplyScalar(1/length)),hit=new T.Vector3(),box=new T.Box3()
 let best=-1,bestDistance=Infinity
 for(const g of guests){
  if(!g.root.visible||!spatulaTargetAllowed(g,includeWalking))continue
  const p=g.root.position
  box.min.set(p.x-.34-radius,.04-radius,p.z-.34-radius);box.max.set(p.x+.34+radius,1.9+radius,p.z+.34+radius)
  if(ray.intersectBox(box,hit)){const distance=hit.distanceTo(from);if(distance<=length+.025&&distance<bestDistance){best=g.index;bestDistance=distance}}
 }
 return best<0?null:{index:best,point:ray.at(bestDistance,hit)}
}
function spatulaContact(guest:Guest,source:T.Vector3,probe:T.Vector3){
 guest.root.updateWorldMatrix(true,true)
 const body:T.Mesh[]=[]
 guest.root.traverseVisible(o=>{
  if(!(o instanceof T.Mesh)||o instanceof T.InstancedMesh||guest.meal?.getObjectById(o.id)||guest.drink?.getObjectById(o.id))return
  const materials=Array.isArray(o.material)?o.material:[o.material]
  if(materials.every(material=>!material.transparent))body.push(o)
 })
 const direction=probe.clone().sub(source)
 const limit=direction.length()+.9
 const caster=new T.Raycaster(source,direction.normalize(),0,limit)
 const contact=caster.intersectObjects(body,false)[0]
 if(contact)return contact.point
 // Generous gameplay hitboxes still resolve the burst on the nearest body surface.
 const hit=probe.clone(),candidate=new T.Vector3(),triangle=new T.Triangle()
 let nearest=Infinity
 for(const mesh of body){
  const meshPoints=mesh.geometry.attributes.position,indices=mesh.geometry.index
  for(let i=0;i<(indices?.count??meshPoints.count);i+=3){
   triangle.a.fromBufferAttribute(meshPoints,indices?indices.getX(i):i).applyMatrix4(mesh.matrixWorld)
   triangle.b.fromBufferAttribute(meshPoints,indices?indices.getX(i+1):i+1).applyMatrix4(mesh.matrixWorld)
   triangle.c.fromBufferAttribute(meshPoints,indices?indices.getX(i+2):i+2).applyMatrix4(mesh.matrixWorld)
   triangle.closestPointToPoint(probe,candidate)
   const distance=candidate.distanceToSquared(probe)
   if(distance<nearest){nearest=distance;hit.copy(candidate)}
  }
 }
 return hit
}
export function guestTarget(ray:T.Ray,range=1.65,includeQueued=false,includeEating=false,includeWalking=false){
 let best=-1,distance=range
 const box=new T.Box3(),hit=new T.Vector3()
 guests.forEach(g=>{
  if(g.phase==='line'){if(!includeQueued&&g.index!==customerIndex())return}
  else if(g.phase==='eat'){if(!includeEating)return}
  else if(includeWalking&&['carry','rise','exit'].includes(g.phase)){}
  else return
  const p=g.root.position
  box.min.set(p.x-.28,.12,p.z-.28);box.max.set(p.x+.28,1.79,p.z+.28)
  if(ray.intersectBox(box,hit)&&hit.distanceTo(ray.origin)<distance){best=g.index;distance=hit.distanceTo(ray.origin)}
 })
 return best<0?null:{index:best,distance}
}
export function spatulaHitGuest(i:number,source?:T.Vector3,point?:T.Vector3):'waiting-active'|'waiting'|'eating'|'leaving'|null{
 const g=guests.find(g=>g.index===i&&g.root.visible)
 if(!g)return null
 const phase=g.phase
 if(!['line','eat','carry','rise','exit','returnPlate','farewell'].includes(phase))return null
 const active=phase==='line'&&i===customerIndex()
 if(active&&!cancelOrder(i,'cancel'))return null
 const probe=point??g.root.localToWorld(new T.Vector3(0,1.22,.13))
 const origin=source??g.root.localToWorld(new T.Vector3(0,1.32,.68))
 spatulaEffect(g,spatulaContact(g,origin,probe),origin)
 if(g.thanks)g.thanks.visible=false
 if(g.isVip){hideKiss();if(vipFarewell)vipFarewell.visible=false;if(vipKiss)vipKiss.visible=false}
 g.hitRun=true
 if(source){const away=new T.Vector3(g.root.position.x-source.x,0,g.root.position.z-source.z);if(away.lengthSq()<.0001)away.set(0,0,1);away.normalize();g.hitKick.copy(away).multiplyScalar(1.05);g.hitKickTime=.22}
 if(active){waiting=0;arrival=guestInterval();speechAt()}
 // A seated guest gets up and keeps the meal while leaving.
 if(phase==='eat'){g.leaveWithMeal=true;g.phase='rise';g.time=0;g.upset=true;return 'eating'}
 if(phase==='rise'){g.upset=true;g.leaveWithMeal=!!g.meal;return 'leaving'}
 if(phase==='farewell')clearGuestMeal(g)
 g.phase='exit';g.time=0;g.upset=true
 g.route=g.isVip?vipExitRoute(g.root.position):escapeRoute(g.root.position)
 return phase==='line'?(active?'waiting-active':'waiting'):'leaving'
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
// Plan Ali's interior legs against the same geometry used by player movement.
// The front doorway is crossed explicitly because its wall spans the full facade.
function vipInteriorRoute(from:Point,to:Point):Point[]{
 const clear=(a:Point,b:Point)=>{
  const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.10))
  let escaping=blocked(a[0],a[1])
  for(let i=1;i<=n;i++){
   const hit=blocked(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n)
   if(hit&&(!escaping||Math.hypot(b[0]-a[0],b[1]-a[1])*i/n>.6))return false
   if(!hit)escaping=false
  }
  return true
 }
 if(clear(from,to))return [to]
 const spacing=.28,minX=-5.74,minZ=-7.65,cols=42,rows=55,count=cols*rows
 const point=(i:number):Point=>[minX+i%cols*spacing,minZ+Math.floor(i/cols)*spacing]
 const pass=new Int8Array(count),parent=new Int32Array(count);parent.fill(-2)
 const open=(i:number)=>{if(!pass[i]){const [x,z]=point(i);pass[i]=blocked(x,z)?-1:1}return pass[i]===1}
 let start=-1,startDist=Infinity
 for(let i=0;i<count;i++){
  const p=point(i),d=Math.hypot(p[0]-from[0],p[1]-from[1])
  if(d<startDist&&open(i)&&clear(from,p)){start=i;startDist=d}
 }
 if(start<0)return []
 const queue=new Int32Array(count);let head=0,tail=0,best=-1,bestDist=Infinity
 queue[tail++]=start;parent[start]=-1
 while(head<tail){
  const i=queue[head++],p=point(i),d=Math.hypot(p[0]-to[0],p[1]-to[1])
  if(d<bestDist&&clear(p,to)){best=i;bestDist=d;if(d<spacing*1.5)break}
  const x=i%cols,z=Math.floor(i/cols)
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const nx=x+dx,nz=z+dz,j=nz*cols+nx
   if(nx<0||nx>=cols||nz<0||nz>=rows||parent[j]!==-2||!open(j)||!clear(p,point(j)))continue
   parent[j]=i;queue[tail++]=j
  }
 }
 if(best<0)return []
 const raw:Point[]=[to]
 for(let i=best;i>=0;i=parent[i])raw.push(point(i))
 raw.push(from);raw.reverse()
 const result:Point[]=[];let i=0
 while(i<raw.length-1){
  let j=raw.length-1
  while(j>i+1&&!clear(raw[i],raw[j]))j--
  result.push(raw[j]);i=j
 }
 return result
}
function vipExitRoute(p:T.Vector3):Point[]{
 if(p.z< -8.05)return [[p.x,street.sidewalkZ],[entranceX,street.sidewalkZ]]
 const interior=vipInteriorRoute([p.x,p.z],[entranceX,-7.39])
 return interior.length?[...interior,[entranceX,-8.55],[entranceX,street.sidewalkZ]]:[]
}
// Plan a route to the inside door approach over the same collision map as the player.
function escapeRoute(p:T.Vector3):Point[]{
 const step=.35,minX=-6.1,minZ=-8.1,cols=36,rows=47
 const pos=(i:number):Point=>[minX+(i%cols)*step,minZ+Math.floor(i/cols)*step]
 const index=(x:number,z:number)=>Math.round((z-minZ)/step)*cols+Math.round((x-minX)/step)
 const open=(i:number)=>{const [x,z]=pos(i);return !blocked(x,z)}
 let start=-1,dist=Infinity
 for(let i=0;i<cols*rows;i++){const [x,z]=pos(i),d=Math.hypot(x-p.x,z-p.z);if(d<dist&&open(i)){start=i;dist=d}}
 const goal=index(entranceX,-7.39),parent=new Int32Array(cols*rows);parent.fill(-2)
 const queue=[start];if(start<0)return [[entranceX,-7.39],[entranceX,street.sidewalkZ]]
 parent[start]=-1
 for(let q=0;q<queue.length;q++){
  const i=queue[q];if(i===goal)break
  const x=i%cols,z=Math.floor(i/cols)
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const nx=x+dx,nz=z+dz,n=nz*cols+nx
   if(nx<0||nx>=cols||nz<0||nz>=rows||parent[n]!==-2||!open(n))continue
   parent[n]=i;queue.push(n)
  }
 }
 let end=parent[goal]!==-2?goal:start
 if(end===start){let best=Infinity;for(const i of queue){const [x,z]=pos(i),d=Math.hypot(x-entranceX,z+7.39);if(d<best){best=d;end=i}}}
 const path:Point[]=[]
 for(let i=end;i>=0;i=parent[i])path.push(pos(i))
 path.reverse()
 // Keep turns and the doorway approach. The door opens as the guest approaches.
 const reduced:Point[]=[]
 for(let i=1;i<path.length;i++){
  const prev=path[i-1],cur=path[i],next=path[i+1]
  if(!next||(cur[0]-prev[0])*(next[1]-cur[1])!==(cur[1]-prev[1])*(next[0]-cur[0]))reduced.push(cur)
 }
 reduced.push([entranceX,-7.39],[entranceX,-8.55],[entranceX,street.sidewalkZ])
 return reduced
}
function go(g:Guest,dt:number,x:number,z:number,speed=1.72){
 if(g.hitRun)speed=Math.max(speed,2.18)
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
const fryTarget=new T.Vector3(),fryHand=new T.Vector3(),fryWorld=new T.Vector3()
const fryMouthHand=new T.Vector3()
const fryHandOffset=new T.Vector3(0,.035,.085)
const fryMouthOffset=new T.Vector3(0,-.13,-.02)
const mouthLocal=new T.Vector3(0,-.098,.159)
const openEdgeLocal=new T.Vector3(0,.073,.152)
const up=new T.Vector3(0,1,0)
const faceMouth=new T.Quaternion(),turnAround=new T.Quaternion()
function seated(g:Guest,t:number,setDown:number){
 const s=seats[g.seat]
 const turn=-s.side*Math.PI/2-g.root.rotation.y
 g.root.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*ease(t,0,.62)
 g.root.position.y=-.345*t
 for(let j=0;j<2;j++){
  g.legs[j].rotation.x=-1.52*t;g.knees[j].rotation.x=1.48*t
 }
 if(!g.meal)return
 const combo=g.recipe?.fries==='side',friesOnly=g.recipe?.fries==='only'
 const cycle=g.time%5.2,cycleCount=Math.floor(g.time/5.2)
 const eaten=Math.min(32,cycleCount*3+(cycle>=3.76?Math.min(3,Math.floor((cycle-3.76)/.075)+1):0))
 const snackReach=(combo||friesOnly)&&eaten<32?ease(cycle,2.65,3)*(1-ease(cycle,4.03,4.32))*setDown:0
 const bite=Math.pow(Math.max(0,Math.sin(g.time*2.35)),3)*setDown*(friesOnly?0:1-snackReach)
 if(developerContent&&g.phase==='eat'&&g.seat>=0&&g.recipe?.yellowSauce&&!courierOrder(g.index)&&bite>=.90)setGuestYellow(g,true)
 const sip=g.drink&&Math.sin(g.time*1.1)<-.65?(-Math.sin(g.time*1.1)-.65)/.35*setDown:0
 g.head.rotation.x=.15*t+.035*(bite+snackReach)-.23*sip
 const y=(1.18-.39*setDown-g.root.position.y)/g.root.scale.y
 reachFor(g,1,.34-.19*sip,y+.06+.475*sip,.56-.35*sip,g.drink?1:0)
 g.meal.position.set(-.3*(1-setDown)-(combo?.17*setDown:0),y,.57+.10*setDown)
 const side=g.meal.getObjectByName('friesSide')
 if(side)side.position.set(.35,0,-.17*sip)
 const food=friesOnly?null:g.meal.children[1]
 eatingGrip.set(-.3,1.13,.56)
 if(food){
  biteTarget.copy(mouthLocal)
  g.head.localToWorld(biteTarget)
  g.root.worldToLocal(biteTarget)
  const roll=food.getObjectByName('durumRoll')
  const rim=roll?.getObjectByName('durumRim')
  const yaw=roll?Math.PI/2-roll.rotation.y:Math.PI
  turnAround.setFromAxisAngle(up,yaw)
  faceMouth.copy(g.head.quaternion).multiply(turnAround)
  food.quaternion.setFromAxisAngle(up,yaw*setDown).slerp(faceMouth,bite)
  if(roll&&rim){
   roll.updateMatrix()
   biteEdge.copy(rim.position).applyMatrix4(roll.matrix)
   eatingGrip.set(-.079,-.020,.018).applyMatrix4(roll.matrix)
  }else{
   biteEdge.copy(openEdgeLocal)
   eatingGrip.set(.112,.042,-.042)
  }
  biteEdge.applyQuaternion(food.quaternion)
  food.position.copy(biteTarget).sub(g.meal.position).sub(biteEdge).multiplyScalar(bite)
  eatingGrip.applyQuaternion(food.quaternion)
  eatingGrip.add(food.position).add(g.meal.position)
 }
 const friesGroup=side?.children[1]??(friesOnly?g.meal.children[1]:null)
 const sticks=friesGroup?.children.filter((child):child is T.Mesh=>child instanceof T.Mesh)??[]
 // Take the top fries first so the rest stay supported.
 sticks.reverse()
 const nextStick=sticks[eaten]
 if(nextStick&&snackReach>0){
  g.root.updateMatrixWorld(true)
  nextStick.getWorldPosition(fryWorld);g.root.worldToLocal(fryWorld)
  fryTarget.copy(fryWorld).sub(fryHandOffset)
  g.head.localToWorld(biteTarget);g.root.worldToLocal(biteTarget)
  fryMouthHand.copy(biteTarget).add(fryMouthOffset)
  fryHand.copy(fryTarget).lerp(fryMouthHand,ease(cycle,3.23,3.72))
  let held=eatingFries.get(g)
  if(!held){
   held=new T.Group();held.name='heldEatingFry'
   for(let i=0;i<3;i++){
    const source=sticks[eaten+i]
    if(!source)continue
    const fry=source.clone()
    fry.position.set((i-1)*.023,(i%2)*.012,(i-1)*.009)
    fry.rotation.copy(source.rotation)
    held.add(fry)
   }
   g.root.add(held);eatingFries.set(g,held)
  }
  held.visible=cycle<3.98&&snackReach>.04
  held.position.copy(fryHand).add(fryHandOffset)
  held.rotation.set(.16,0,.12)
  eatingGrip.lerp(fryHand,snackReach)
  reachFor(g,0,eatingGrip.x,eatingGrip.y,eatingGrip.z,friesOnly?snackReach:1)
  sticks.forEach((stick,index)=>{stick.visible=index>=eaten})
 }else{
  const held=eatingFries.get(g);if(held)held.visible=false
  reachFor(g,0,eatingGrip.x,eatingGrip.y,eatingGrip.z,friesOnly?0:1)
  sticks.forEach((stick,index)=>{stick.visible=index>=eaten})
 }
 if(g.drink){
  g.drink.position.set((combo?.45:.30)-.19*sip,y+.475*sip,.60-.35*sip)
  g.drink.rotation.x=-.72*sip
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
function farewellPose(g:Guest){
 const t=g.time
 const toMouth=ease(t,3.8,4.65)*(1-ease(t,5.05,5.75))
 const flourish=ease(t,5.05,5.85)*(1-ease(t,7.5,8.5))
 g.head.rotation.x=-.14*flourish
 g.head.rotation.y=.12*Math.sin(t*3)*flourish
 reachFor(g,1,.12,1.60,.19,toMouth)
 if(flourish>0){
  g.arms[1].rotation.order='YXZ'
  g.arms[1].rotation.x=T.MathUtils.lerp(g.arms[1].rotation.x,-2.62,flourish)
  g.arms[1].rotation.z=-.42*flourish
  g.elbows[1].rotation.x*=1-flourish
 }
 if(vipFarewell)vipFarewell.visible=t<4.2
 if(vipKiss)vipKiss.visible=t>=4.2&&t<8.8
 if(vipFarewell)vipFarewell.material.opacity=1-ease(t,3.9,4.2)
 if(vipKiss)vipKiss.material.opacity=ease(t,4.2,4.4)*(1-ease(t,8.5,8.8))
 const flight=T.MathUtils.clamp((t-5.45)/1.9,0,1)
 kissMark.visible=t>=5.45&&t<7.35
 if(kissMark.visible){
  g.head.updateWorldMatrix(true,false)
  kissStart.set(0,-.055,.18);g.head.localToWorld(kissStart)
  g.root.updateWorldMatrix(true,false)
  kissEnd.set(-.32,1.83,1.45);g.root.localToWorld(kissEnd)
  kissMark.position.copy(kissStart).lerp(kissEnd,1-Math.pow(1-flight,1.7))
  kissMark.position.y+=Math.sin(flight*Math.PI)*.17
  const scale=.19+.06*Math.sin(flight*Math.PI)
  kissMark.scale.set(scale,scale*40/64,1)
  kissMark.material.opacity=1-ease(flight,.65,1)
 }
}
type GuestEvent='served'|'expired'
function advance(dt:number,meal:T.Group|null,drink:T.Group|null,correct:boolean,recipe:GuestMeal|null,dirty:(x:number,z:number,y?:number)=>void){
 let event:GuestEvent|undefined
 const index=customerIndex()
 const levelVip=aliCustomerDue()
 const hasOrder=guests.some(g=>g.index===index&&g.phase==='line')
 const active=guests.filter(g=>g.phase!=='outside'&&g.phase!=='gone'&&g.phase!=='sidewalk')
 const awaitingDeparture=active.some(g=>g.phase==='exit'&&(g.upset||g.recipe))
 if(!awaitingDeparture)arrival=Math.max(0,arrival-dt)
 announcementTime=Math.max(0,announcementTime-dt)
 const goingOut=active.some(g=>g.phase==='exit'&&g.root.position.z< -7&&g.root.position.x>3)
 const vipEligible=aliSpawnAllowed(shopLevel(),levelVip,streamerModeEnabled(),currentLanguage())
 const firstTutorialGuest=index===0&&tutorialActive()
 const canAdmit=acceptingGuests(firstTutorialGuest)&&(index===0||!tutorialActive()&&!announcementTime)
 if(!hasOrder&&canAdmit&&!arrival&&active.length<guestCapacity()&&!awaitingDeparture&&!goingOut){
  const next=assignGuest(index,recipeSlot(recipeForGuest(index)),vipEligible)
  if(next){setVipCustomer(vipEligible?index:null);next.phase='line';next.root.visible=true}
 }
 const opening=guests.some(g=>g.root.visible&&g.root.position.x>3.6&&g.root.position.z< -6.95&&g.root.position.z> -9.14)
 frontDoorMotion.open=opening
 door=T.MathUtils.clamp(door+dt*(opening?2.45:-1.55),0,1)
 frontDoor.rotation.y=ease(door,0,1)*1.51
 speechAt()
 guests.forEach(g=>{
  if(!g.root.visible)return
  const p=g.root.position
  g.time+=dt;g.elapsed+=dt;spatulaEffectFrame(g,dt)
  if(g.hitKickTime>0){const active=Math.min(dt,g.hitKickTime);p.addScaledVector(g.hitKick,active);g.hitKick.multiplyScalar(Math.exp(-active*8));g.hitKickTime=Math.max(0,g.hitKickTime-dt)}
  const sparkle=g.head.getObjectByName('vipSparkles')
  if(sparkle){sparkle.rotation.y+=dt*.85;sparkle.scale.setScalar(.78+.22*(.5+.5*Math.sin(g.elapsed*6.2)))}
  if(g.thanksTime>0&&g.thanks){g.thanksTime=Math.max(0,g.thanksTime-dt);g.thanks.material.opacity=Math.min(1,g.thanksTime/.55);if(!g.thanksTime)g.thanks.visible=false}
  if(g.phase==='line'){
   if(g.route.length){
    const old=p.z,reached=go(g,dt,...g.route[0]);if(reached)g.route.shift()
    if(old< -8&&p.z>=-8){entryChime();const order=recipeForGuest(g.index);showArrival(g.index,g.isVip?'Ali':order.name,courierOrder(g.index),undefined,g.isVip)}
    if(p.z< -7.25)g.arms[1].rotation.x=-1.17*door;else hold(g,0)
    return
   }
   const x=p.z>=-2.44?counterX:entranceX
   const old=p.z
   const reached=go(g,dt,x,x===entranceX?-2.4:-.79)
   if(old< -8&&p.z>=-8){
    entryChime()
    const order=recipeForGuest(g.index)
    showArrival(g.index,g.isVip?'Ali':order.name,courierOrder(g.index),undefined,g.isVip)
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
    if(g.isVip&&g.thanks){g.thanksTime=3.2;g.thanks.material.opacity=1;g.thanks.visible=true}
    if(courier){leaveCounter(g,false);return}
    g.duration=Math.min(30,10+recipe.contents.length*1.12+(drink?4:0)+Math.random()*7)
    const s=seats[seat]
    g.phase='carry'
    // Enter from the open side of the chair, never across its back.
    g.route=g.isVip?[...vipInteriorRoute([p.x,p.z],[s.x,s.approach]),[s.x,s.z]]:[[2.46,-1.59],[2.46,-3.25],[3.55,-4.03],[3.55,s.approach],[s.x,s.approach],[s.x,s.z]]
   }
   return
  }
  if(g.phase==='sidewalk'){
   exitPose(g)
   if(go(g,dt,...g.route[0],2.08)){
    setGuestYellow(g,false)
    g.hitRun=false;const fx=slapEffects.get(g);if(fx)fx.reaction=false
    clearGuestMeal(g);g.root.visible=false;g.phase='gone';g.upset=false
   }
   return
  }
  if(g.phase==='returnPlate'){
   if(g.route.length){
    exitPose(g)
    if(go(g,dt,...g.route[0]))g.route.shift()
    if(!g.route.length)g.time=0
    return
   }
   // Face the counter while lowering the plate onto the return area.
   const turn=Math.atan2(Math.sin(-g.root.rotation.y),Math.cos(-g.root.rotation.y))
   g.root.rotation.y+=turn*Math.min(1,dt*10)
   const lower=ease(g.time,.15,.85)
   reachFor(g,0,-.3,1.12-.06*lower,.60+.23*lower,1)
   if(g.time>=1){
    dirty(vipReturnX,.04,1.066);clearGuestMeal(g)
    g.phase='farewell';g.time=0
   }
   return
  }
  if(g.phase==='farewell'){
   farewellPose(g)
   if(g.time>=9.1){
    hideKiss()
    if(vipFarewell)vipFarewell.visible=false
    if(vipKiss)vipKiss.visible=false
    leaveCounter(g,false)
    if(g.isVip)g.route=vipExitRoute(p)
   }
   return
  }
  if(g.phase==='carry'||g.phase==='exit'){
   if(!g.route.length){if(g.isVip){g.route=vipExitRoute(p);return}leaveCounter(g,false);return}
   if(g.hitRun)hold(g,0);else if(!exitPose(g))return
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
    if(!g.isVip||g.hitRun){
     const combo=g.recipe?.fries==='side'
     clearGuestMeal(g)
     dirty(s.plateX,s.z-(combo?.18:0))
     if(combo)dirty(s.plateX,s.z+.18)
    }
    g.time=0;g.phase='rise'
   }
  }else if(g.phase==='rise'){
   hold(g,0);seated(g,1-ease(g.time,0,.65),0)
   if(g.time>.68){
    const s=seats[g.seat]
    if(g.isVip&&!g.hitRun&&g.recipe){
     // Keep the plate in his hand after the food has been eaten.
     if(g.meal?.children[1])g.meal.children[1].visible=false
     g.route=[[s.x,s.approach],...vipInteriorRoute([s.x,s.approach],[vipReturnX,-.79])]
     g.phase='returnPlate';g.seat=-1;g.time=0;return
    }
    if(g.leaveWithMeal){dirty(s.plateX,s.z);g.leaveWithMeal=false}
    g.route=g.isVip?[[s.x,s.approach],...vipExitRoute(new T.Vector3(s.x,0,s.approach))]:g.hitRun?escapeRoute(g.root.position):[[s.x,s.approach],[3.55,s.approach],[3.55,-7.39],[entranceX,-7.39],[entranceX,street.sidewalkZ]]
    g.phase='exit';g.seat=-1;g.head.rotation.set(0,0,0)
   }
  }
 })
 return event
}
export function customer(dt:number,meal:T.Group|null,drink:T.Group|null,correct:boolean,recipe:GuestMeal|null,dirty:(x:number,z:number,y?:number)=>void){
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
