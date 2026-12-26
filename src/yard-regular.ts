import * as T from 'three'
import {scene} from './art'
import {createYardRegular} from './usta'
import {solid} from './world'

const x=5.22,z=15.28
const nameBounds=new T.Box3(new T.Vector3(x-.28,0,z-.25),new T.Vector3(x+.28,1.83,z+.25))
const nameHit=new T.Vector3()
const regular=createYardRegular()
const {root,head,hips,arms,elbows,wrists}=regular
const cigarette=new T.Group()
cigarette.name='yardCigarette'
function cigarettePart(color:number,radius:number,height:number,y:number,glow=false){
 const material=glow?new T.MeshBasicMaterial({color}):new T.MeshLambertMaterial({color})
 const mesh=new T.Mesh(new T.CylinderGeometry(radius,radius,height,6),material)
 mesh.position.y=y;cigarette.add(mesh)
 return mesh
}
cigarettePart(0xcb9b61,.005,.021,0)
cigarettePart(0xe4ddca,.005,.051,.035)
cigarettePart(0x81796e,.0048,.007,.063)
const ember=cigarettePart(0xb24b28,.0041,.004,.067,true)
ember.name='yardEmber'
cigarette.position.set(-.016,-.052,.046)
wrists[1].add(cigarette)

const oil=new T.MeshPhongMaterial({color:0xe9b515,specular:0xfff0a3,shininess:77,flatShading:true})
const dropGeometry=new T.IcosahedronGeometry(1,0)
const drop=new T.Mesh(dropGeometry,oil)
drop.name='yardOilDrop';drop.visible=false
const puddle=new T.Mesh(new T.CircleGeometry(1,9),new T.MeshPhongMaterial({
 color:0xca9619,specular:0xffdc61,shininess:52,transparent:true,opacity:.85,depthWrite:false
}))
puddle.name='yardOilPuddle';puddle.rotation.x=-Math.PI/2;puddle.visible=false
const splash=new T.InstancedMesh(dropGeometry,oil,11)
splash.name='yardOilSplash';splash.count=0;splash.frustumCulled=false
splash.instanceMatrix.setUsage(T.DynamicDrawUsage)
const puffGeometry=new T.IcosahedronGeometry(1,0)
function makeSmoke(name:string){
 const mesh=new T.Mesh(puffGeometry,new T.MeshBasicMaterial({
  color:0xcfcbc0,transparent:true,opacity:0,depthWrite:false
 }))
 mesh.name=name;mesh.visible=false
 return mesh
}
const smoke=Array.from({length:5},()=>makeSmoke('yardSmoke'))
const wisps=Array.from({length:6},()=>({mesh:makeSmoke('yardCigaretteWisp'),origin:new T.Vector3(),age:Infinity}))
const ash=new T.Mesh(new T.IcosahedronGeometry(.007,0),new T.MeshBasicMaterial({color:0x958579}))
ash.name='yardCigaretteAsh';ash.visible=false

export function setupYardRegular(){
 root.name='yardRegular'
 root.position.set(x,0,z)
 solid(x,z,.42,.38)
 scene.add(root,drop,puddle,splash,ash,...smoke,...wisps.map(wisp=>wisp.mesh))
}
export function yardRegularTarget(ray:T.Ray,reach:number){
 const {x,z}=ray.origin
 if(Math.abs(x)>=6||z<=7.6||z>=16||!ray.intersectBox(nameBounds,nameHit))return
 const distance=ray.origin.distanceTo(nameHit)
 return distance<=reach?distance:undefined
}

const smooth=T.MathUtils.smoothstep,up=new T.Vector3(0,1,0)
const lipPoint=new T.Vector3(.029,-.094,.177),dripPoint=new T.Vector3(.079,.163,.180)
const lip=new T.Vector3(),hand=new T.Vector3(),goal=new T.Vector3()
const a=new T.Vector3(),b=new T.Vector3(),rotation=new T.Quaternion(),restCigarette=new T.Quaternion().setFromEuler(new T.Euler(1.05,0,-.67))
const drawAxis=new T.Vector3(.26,.12,1).normalize(),worldDrawAxis=new T.Vector3(),headRotation=new T.Quaternion()
const emberColor=new T.Color(0xaa4125),drawColor=new T.Color(0xffa448)
const chip=new T.Object3D(),impact=new T.Vector3(),smokeOrigin=new T.Vector3()
let age=0,nextSmoke=5,smokeAge=Infinity,exhaled=false
let nextWisp=.2,nextWispSlot=0,ashFlicked=false,ashSpeed=0
let nextDrop=4.8,fallSpeed=0,splashAge=Infinity
const turn=Math.atan2(-x,11-z)
export type YardOil={x:number,z:number,age:number}
export const yardOilSnapshot=():YardOil|null=>puddle.visible?{x:puddle.position.x,z:puddle.position.z,age:splashAge}:null
export function mirrorYardOil(state?:YardOil|null){
 drop.visible=false;splash.count=0
 puddle.visible=!!state
 if(state){puddle.position.set(state.x,.006,state.z);splashAge=state.age}
}
export function yardOilTarget(ray:T.Ray,reach:number){
 if(!puddle.visible||ray.direction.y>=-.008)return
 const distance=(puddle.position.y-ray.origin.y)/ray.direction.y
 if(distance<0||distance>reach)return
 ray.at(distance,nameHit)
 const radius=Math.max(.15,puddle.scale.x)
 if(((nameHit.x-puddle.position.x)/radius)**2+((nameHit.z-puddle.position.z)/(radius*.8))**2<=1)return distance
}
export function takeYardOil(){
 if(!puddle.visible)return
 const point=puddle.position.clone()
 puddle.visible=false;splash.count=0;splashAge=Infinity
 return point
}

function bringCigaretteToMouth(weight:number){
 head.localToWorld(lip.copy(lipPoint))
 worldDrawAxis.copy(drawAxis).applyQuaternion(head.getWorldQuaternion(headRotation))
 cigarette.getWorldPosition(hand)
 goal.copy(hand).lerp(a.copy(lip).addScaledVector(worldDrawAxis,.009),weight)
 // Solve the wrist position with the same shoulder and elbow pivots as the player rig.
 for(let i=0;i<5;i++){
  for(const joint of [elbows[1],arms[1]]){
   joint.worldToLocal(a.copy(cigarette.getWorldPosition(hand))).normalize()
   joint.worldToLocal(b.copy(goal)).normalize()
   joint.quaternion.multiply(rotation.setFromUnitVectors(a,b))
  }
 }
 cigarette.getWorldPosition(hand)
 wrists[1].worldToLocal(a.copy(hand).add(worldDrawAxis)).sub(cigarette.position)
 cigarette.quaternion.copy(restCigarette).slerp(rotation.setFromUnitVectors(up,a.normalize()),weight)
}

function cigaretteFrame(dt:number,draw:number,flick:boolean){
 ember.material.color.copy(emberColor).lerp(drawColor,Math.max(draw,.055+.05*Math.sin(age*12)))
 ember.scale.setScalar(1+draw*.3)
 if(age>=nextWisp){
  const wisp=wisps[nextWispSlot++%wisps.length]
  ember.getWorldPosition(wisp.origin);wisp.age=0
  nextWisp=age+(draw>.6?.22:.41)+Math.random()*.14
 }
 for(const [i,wisp] of wisps.entries()){
  wisp.age+=dt
  const t=wisp.age
  wisp.mesh.visible=t<1.6
  if(!wisp.mesh.visible)continue
  wisp.mesh.position.copy(wisp.origin)
  wisp.mesh.position.x+=t*.081+Math.sin(i+t*2)*t*.031
  wisp.mesh.position.y+=t*.24
  wisp.mesh.position.z+=t*.034
  wisp.mesh.scale.setScalar(.008+t*.036)
  wisp.mesh.material.opacity=.19*(1-t/1.6)
 }
 if(flick&&!ashFlicked){
  ashFlicked=true;ash.visible=true;ashSpeed=.55
  ember.getWorldPosition(ash.position)
 }
 if(ash.visible){
  ashSpeed+=dt*8;ash.position.y-=ashSpeed*dt;ash.position.x+=dt*.10
  if(ash.position.y<.03)ash.visible=false
 }
}

function oilFrame(dt:number,mirrored:boolean){
 if(!mirrored&&age>=nextDrop){
  head.localToWorld(drop.position.copy(dripPoint))
  drop.visible=true;fallSpeed=.22;nextDrop=age+7.5+Math.random()*4.6
 }
 if(drop.visible){
  fallSpeed+=dt*8.6
  drop.position.y-=fallSpeed*dt
  drop.position.x+=Math.sin(turn)*.24*dt
  drop.position.z+=Math.cos(turn)*.24*dt
  drop.scale.set(.022,.032+fallSpeed*.010,.022)
  if(drop.position.y<=.013){
   drop.visible=false;splashAge=0;impact.copy(drop.position).setY(.012)
   puddle.position.copy(impact);puddle.position.y=.006;puddle.visible=true
  }
 }
 splashAge+=dt
 splash.count=!mirrored&&splashAge<.42?11:0
 for(let i=0;i<splash.count;i++){
  const angle=i*2.399,travel=splashAge*(.30+(i%4)*.11)
  chip.position.set(impact.x+Math.cos(angle)*travel,
   impact.y+Math.max(0,splashAge*(.6+(i%3)*.35)-3.5*splashAge*splashAge),
   impact.z+Math.sin(angle)*travel)
  chip.scale.setScalar((.021+(i%3)*.004)*(1-splashAge/.42));chip.updateMatrix()
  splash.setMatrixAt(i,chip.matrix)
 }
 if(splash.count)splash.instanceMatrix.needsUpdate=true
 if(puddle.visible){
  const radius=.07+smooth(splashAge,0,.34)*.13
  puddle.scale.set(radius,radius*.61,1)
  puddle.material.opacity=.86*(1-smooth(splashAge,3.8,6.6))
  if(splashAge>=6.6)puddle.visible=false
 }
}

export function yardRegularFrame(dt:number,mirrored=false){
 age+=dt
 let action=age-nextSmoke
 if(action>=4.2){nextSmoke=age+7+Math.random()*5;action=-1;exhaled=false;ashFlicked=false}
 const lift=smooth(action,0,.8)*(1-smooth(action,2.1,3.15))
 const draw=smooth(action,.78,1.08)*(1-smooth(action,1.95,2.28))
 const flick=smooth(action,3.38,3.55)*(1-smooth(action,3.56,3.78))
 root.rotation.y=turn+Math.sin(age*.49)*.13
 hips.rotation.z=Math.sin(age*1.1)*.025
 head.rotation.set(.027+Math.sin(age*.9)*.055,-Math.sin(age*.79)*.20,.029*Math.sin(age*.6))
 arms[0].rotation.set(-.08+Math.sin(age*1.3)*.038,0,.04)
 arms[1].rotation.set(-.17-.6*lift,-.24*lift,.082*(1-lift))
 elbows[1].rotation.x=-.19-1.19*lift
 wrists[1].rotation.set(.08-flick*.32,Math.sin(age*1.35)*.09*(1-lift),-.07+flick*.18)
 cigarette.quaternion.copy(restCigarette)
 if(lift>0)bringCigaretteToMouth(lift)
 if(action>2.32&&!exhaled){
  head.localToWorld(smokeOrigin.copy(lipPoint));smokeAge=0;exhaled=true
 }
 cigaretteFrame(dt,draw,action>=3.55)
 smokeAge+=dt
 smoke.forEach((mesh,i)=>{
  const t=smokeAge-i*.10
  mesh.visible=t>=0&&t<1.6
  if(!mesh.visible)return
  mesh.position.set(smokeOrigin.x+Math.sin(turn)*t*.16+Math.sin(i+t*2)*t*.025,
   smokeOrigin.y+.11+t*.22,smokeOrigin.z+Math.cos(turn)*t*.16)
  mesh.scale.setScalar(.011+.057*t)
  mesh.material.opacity=.28*(1-t/1.6)
 })
 oilFrame(dt,mirrored)
}
