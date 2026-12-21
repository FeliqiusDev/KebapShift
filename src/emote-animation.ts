import * as T from 'three'
import {blocked,player} from './world'
import {scene,surfaces} from './art'
import type {createUsta} from './usta'

type Character = ReturnType<typeof createUsta>
const durations = [2,2.1,5.4,3.8,2.5,5.8,3.2,4.6]
let active = 0, elapsed = 0, cooldown = 0
let cameraAngle = 0
let compactDance = false
const smooth = T.MathUtils.smoothstep
const ray = new T.Raycaster()
const focus = new T.Vector3(), direction = new T.Vector3()
const obstacles = new T.Vector3(), pivot = new T.Vector3()
const characterBounds=new T.Box3()
const cigarette=new T.Group()
const paper=new T.Mesh(new T.CylinderGeometry(.008,.008,.085,7),new T.MeshLambertMaterial({color:0xe9e3ce}))
paper.rotation.x=Math.PI/2;cigarette.add(paper)
const filter=new T.Mesh(new T.CylinderGeometry(.008,.008,.022,7),new T.MeshLambertMaterial({color:0xb98042}))
filter.rotation.x=Math.PI/2;filter.position.z=-.031;cigarette.add(filter)
const ember=new T.Mesh(new T.SphereGeometry(.008,7,5),new T.MeshBasicMaterial({color:0xff7931}))
ember.position.z=.044;cigarette.add(ember)
scene.add(cigarette);cigarette.visible=false
const smoke=Array.from({length:18},()=>{
 const mesh=new T.Mesh(new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial({color:0xcecdd0,transparent:true,opacity:0,depthWrite:false}))
 mesh.visible=false;scene.add(mesh);return mesh
})
function hideSmoke(){
 cigarette.visible=false
 smoke.forEach(puff=>puff.visible=false)
}
const upperArm=new T.Vector3(),lowerArm=new T.Vector3(),toTarget=new T.Vector3(),bend=new T.Vector3()
const joint=new T.Vector3(),localTarget=new T.Vector3(),palm=new T.Vector3()
function reachHand(character:Character,index:number,target:T.Vector3){
 const arm=character.arms[index],elbow=character.elbows[index]
 const side=index?1:-1
 upperArm.set(side*.065,-.348,.027)
 lowerArm.set(side*.001,-.267,.126)
 const a=upperArm.length(),b=lowerArm.length()
 character.root.updateMatrixWorld(true)
 toTarget.copy(target);character.root.localToWorld(toTarget);arm.parent!.worldToLocal(toTarget);toTarget.sub(arm.position)
 const length=THREEClamp(toTarget.length(),.10,a+b-.006)
 toTarget.normalize()
 bend.set(side*.8,-.4,.15)
 bend.addScaledVector(toTarget,-bend.dot(toTarget)).normalize()
 const along=(a*a+length*length-b*b)/(2*length)
 joint.copy(toTarget).multiplyScalar(along).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-along*along)))
 arm.quaternion.setFromUnitVectors(upperArm.normalize(),joint.clone().normalize())
 localTarget.copy(toTarget).multiplyScalar(length).sub(joint).applyQuaternion(arm.quaternion.clone().invert())
 elbow.quaternion.setFromUnitVectors(lowerArm.normalize(),localTarget.normalize())
}
const THREEClamp=T.MathUtils.clamp
function smokeFrame(character:Character,t:number){
 const elbow=character.wrists[0]
 character.root.updateMatrixWorld(true)
 palm.set(0,-.033,.037)
 elbow.localToWorld(palm)
 cigarette.visible=t>.48&&t<5.4
 cigarette.position.copy(palm)
 cigarette.quaternion.copy(character.root.quaternion)
 cigarette.rotateY(.95)
 const mouth=character.head.localToWorld(new T.Vector3(0,-.077,.17))
 smoke.forEach((puff,i)=>{
 const age=t-2.85-i*.105
 puff.visible=age>=0&&age<1.6
 if(!puff.visible)return
 puff.position.copy(mouth).add(new T.Vector3(.07*Math.sin(age*3+i),.055+age*.52,.065+age*.18))
 puff.scale.setScalar(.036+age*.095)
 puff.material.opacity=.48*(1-age/1.6)
 })
}
export const emotePlaying = () => active !== 0
export const emoteReady = () => !active && cooldown <= 0
export const thirdPerson = () => active >= 3

function cameraDistance(angle:number) {
 direction.set(Math.sin(angle),.22,Math.cos(angle)).normalize()
 focus.set(player.x,player.y+1.05,player.z)
 ray.set(focus,direction);ray.far=3.15
 // Static room geometry exists as individual raycastable surfaces.
 const hit=ray.intersectObjects(surfaces,false)[0]
 return hit ? Math.max(.18,hit.distance-.14) : 3.15
}
export function startEmote(id:number) {
 if(!emoteReady()||!durations[id-1]||player.y>.02)return false
 active=id;elapsed=0
 player.vx=player.vz=0
 if(thirdPerson()){
  cameraAngle=player.yaw+Math.PI
  let best=-1
  for(let i=0;i<16;i++){
   const angle=player.yaw+Math.PI+i*Math.PI/8
   const score=cameraDistance(angle)-Math.min(i,16-i)*.024
   if(score>best){best=score;cameraAngle=angle}
  }
 }
 compactDance=false
 if(id===3){
  for(let i=0;i<12;i++){
   const angle=i*Math.PI/6
   if(blocked(player.x+Math.sin(angle)*.72,player.z+Math.cos(angle)*.72))compactDance=true
  }
 }
 return true
}
export function cancelAnimation(){
 active=0;elapsed=0;cooldown=.4;hideSmoke()
}
export function updateAnimation(dt:number){
 cooldown=Math.max(0,cooldown-dt)
 if(!active)return
 elapsed+=dt
 if(elapsed>=durations[active-1])cancelAnimation()
}
function envelope(){
 return active?smooth(elapsed,0,.32)*(1-smooth(elapsed,durations[active-1]-.42,durations[active-1])):0
}

export function animateCharacter(character:Character) {
 const {root,head,hips,chest,arms,elbows,legs,knees,wrists,ankles}=character
 hips.rotation.set(0,0,0);chest.rotation.set(0,0,0)
 root.rotation.x=root.rotation.z=0
 root.rotation.order="YXZ"
 for(let i=0;i<2;i++){
  arms[i].rotation.y=arms[i].rotation.z=0
  arms[i].position.set(i?.248:-.248,1.35,0)
  elbows[i].rotation.set(0,0,0)
  legs[i].rotation.y=legs[i].rotation.z=0
  knees[i].rotation.set(0,0,0)
  wrists[i].rotation.set(0,0,0);ankles[i].rotation.set(0,0,0)
 }
 if(!active)return
 const weight=envelope(),t=elapsed
 const blend=(value:number)=>value*weight
 if(active===1){
  arms[0].position.z=.22*weight
  arms[0].position.x=-.248+.075*weight
  arms[0].rotation.x=blend(-1.45)
  elbows[0].rotation.x=blend(-1.04)
  elbows[0].rotation.z=blend(.25*Math.sin(t*15))
  elbows[0].rotation.y=blend(.13*Math.sin(t*15))
  wrists[0].rotation.z=blend(.32*Math.sin(t*15+.8))
  chest.rotation.z=blend(.045*Math.sin(t*7))
 }else if(active===2){
  const shake=Math.sin(t*16)
  arms[0].position.z=.065*weight
  arms[0].rotation.x=blend(-.34-.16*shake)
  arms[0].rotation.z=blend(.26)
  elbows[0].rotation.x=blend(-.34-.19*shake)
  elbows[0].rotation.z=blend(.14)
  wrists[0].rotation.x=blend(.12*Math.sin(t*16+.6))
 }else if(active===3){
  // Drop into footwork, alternate a hand plant while sweeping the legs, then stand.
  const down=smooth(t,.35,1.05)*(1-smooth(t,4.20,5.08))
  const spin=smooth(t,1.05,4.2)*Math.PI*4
  root.rotation.y+=spin
  root.position.y-=.72*down
  root.rotation.x=.82*down
  chest.rotation.x=.24*down
  hips.rotation.y=.17*down*Math.sin(t*7.7)
  const phase=t*7.7
  for(let i=0;i<2;i++){
   const side=i?1:-1
   const cycle=phase+i*Math.PI
   const sweep=compactDance?.34:.86
   legs[i].rotation.x=blend(down*(-.80+sweep*Math.cos(cycle)))
   legs[i].rotation.z=blend(down*side*(.21+(compactDance?.18:.57)*Math.abs(Math.sin(cycle))))
   knees[i].rotation.x=blend(down*(.76+.55*Math.sin(cycle)))
   ankles[i].rotation.x=blend(-.28*down*Math.cos(cycle))
   const planted=(1+Math.cos(cycle))*.5
   reachHand(character,i,new T.Vector3(side*(.29+.17*down),1.35-.72*down-.15*(1-down),.15+.22*planted*down))
  }
 }else if(active===4){
  // Passing a wave from one hand, through the shoulders, to the other.
  const wave=Math.sin(t*4.4)
  arms[0].rotation.z=blend(-Math.PI/2+.24*wave)
  arms[1].rotation.z=blend(Math.PI/2+.24*wave)
  arms[0].rotation.x=blend(.13*Math.sin(t*4.4-.7))
  arms[1].rotation.x=blend(.13*Math.sin(t*4.4+1.5))
  elbows[0].rotation.z=blend(.69*Math.sin(t*4.4-1.2))
  elbows[1].rotation.z=blend(.69*Math.sin(t*4.4+1.2))
  chest.rotation.z=blend(.14*Math.sin(t*4.4-.3))
  hips.rotation.y=blend(.08*wave)
  wrists[0].rotation.z=blend(.48*Math.sin(t*4.4-2))
  wrists[1].rotation.z=blend(.48*Math.sin(t*4.4+2))
  knees[0].rotation.x=blend(.12*(1+wave))
  knees[1].rotation.x=blend(.12*(1-wave))
  root.position.y-=weight*.054
 }else if(active===5){
  const crouch=smooth(t,0,.42)*(1-smooth(t,.42,.64))
  const flight=THREEClamp((t-.52)/1.18,0,1)
  const tuck=Math.sin(Math.PI*flight)
  const landing=smooth(t,1.64,1.85)*(1-smooth(t,1.85,2.32))
  root.rotation.x=-2*Math.PI*smooth(flight,0,1)
  root.position.y+=.82*4*flight*(1-flight)-.20*crouch-.18*landing
  pivot.set(0,.88,0).applyEuler(root.rotation)
  root.position.add(new T.Vector3(0,.88,0)).sub(pivot)
  for(let i=0;i<2;i++){
   arms[i].rotation.x=-1.65*tuck+.42*crouch
   legs[i].rotation.x=-.8*tuck-.30*(crouch+landing)
   knees[i].rotation.x=1.28*tuck+.64*(crouch+landing)
   elbows[i].rotation.x=-.62*tuck
   ankles[i].rotation.x=.20*tuck-.14*landing
  }
 }else if(active===6){
  const lift=smooth(t,.55,1.45)*(1-smooth(t,2.65,3.25))
  const rest=new T.Vector3(-.25,.78,.26)
  const mouth=new T.Vector3(-.045,1.51,.238)
  reachHand(character,0,rest.lerp(mouth,lift*weight))
  wrists[0].rotation.y=.14*lift
  chest.rotation.y=-.06*lift
  head.rotation.x=.09*lift
  smokeFrame(character,t)
 }else if(active===7){
  const pulse=.5+.5*Math.sin(t*13)
  const amount=weight*(.10+.90*pulse)
  reachHand(character,0,new T.Vector3(-.22+.17*weight,.76+.77*weight,.19+.27*amount))
  wrists[0].rotation.x=.14*weight*Math.sin(t*13+.4)
  chest.rotation.y=.07*weight
  head.rotation.x=.08*weight
 }else if(active===8){
  const turn=smooth(t,0,.62)
  const crouch=smooth(t,.52,1.05)*(1-smooth(t,3.95,4.5))
  const shake=crouch*(.78*Math.sin(t*26)+.22*Math.sin(t*43))
  const bounce=crouch*(.72*Math.sin(t*34+.6)+.28*Math.sin(t*17))
  // Face away from the selected third-person camera.
  const facing=cameraAngle+Math.PI
  const difference=Math.atan2(Math.sin(facing-root.rotation.y),Math.cos(facing-root.rotation.y))
  root.rotation.y+=difference*turn
  hips.rotation.y=.32*shake
  hips.rotation.x=.17*bounce
  hips.rotation.z=.15*shake
  chest.rotation.x=.48*crouch-.14*bounce
  chest.rotation.y=-.23*shake
  chest.rotation.z=-.12*shake
  root.rotation.x=.20*crouch
  root.position.y-=.46*crouch
  root.translateZ(-.23*crouch+.075*bounce)
  root.translateX(.045*shake)
  for(let i=0;i<2;i++){
   const side=i?1:-1
   legs[i].rotation.x=-1.38*crouch+.16*side*shake
   legs[i].rotation.z=side*.29*crouch
   knees[i].rotation.x=1.64*crouch+.20*bounce
   ankles[i].rotation.x=-.28*crouch-.10*bounce
   reachHand(character,i,new T.Vector3(side*.36,.84-.10*crouch,.19+.035*side*shake))
  }
 }
 if(thirdPerson()){
  head.visible=true
  head.rotation.set(active===6?.09:0,0,0)
  if(active===3||active===8){
   root.updateMatrixWorld(true)
   characterBounds.setFromObject(root,true)
   root.position.y+=player.y-characterBounds.min.y+.008
   // Keep the alternating support hand near floor level during the low spin.
   const down=smooth(t,.35,1.05)*(1-smooth(t,4.20,5.08))
   if(active===3&&down>.8){
    const support=Math.sin(t*7.7)>0?0:1
    root.updateMatrixWorld(true)
    const target=new T.Vector3((support?1:-1)*.43,1.10,.28)
    root.localToWorld(target);target.y=player.y+.065
    root.worldToLocal(target);reachHand(character,support,target)
   }
  }
 }
}

export function animateCamera(cam:T.PerspectiveCamera){
 if(active===2){
  cam.rotation.x=T.MathUtils.lerp(cam.rotation.x,-1.34,envelope())
  cam.updateMatrixWorld()
 }
 if(!thirdPerson())return
 const distance=cameraDistance(cameraAngle)
 focus.set(player.x,player.y+(active===3?.80:active===5?1.38:active===8?.83:1.04),player.z)
 direction.set(Math.sin(cameraAngle),.22,Math.cos(cameraAngle)).normalize()
 obstacles.copy(focus).addScaledVector(direction,distance)
 cam.position.copy(obstacles)
 cam.lookAt(focus)
 cam.updateMatrixWorld()
}
