import {passBy} from './audio'
import * as T from 'three'
import {box,cyl,group,shape} from './art'
import {street,crosswalk} from './layout'
import {npcBodies} from './npc-collision'
import {player} from './world'
import {lightVolume,lightVolumeGroup} from './light-volume'

const colors=['#8c4d44','#487565','#8d7643','#596f90','#8d8a82','#664c67']
const carLimit=street.halfLength-3
const cars:{root:T.Group;body:T.MeshLambertMaterial;beams:T.Group;spots:T.SpotLight[];velocity:number;speed:number;halfLength:number}[]=[]
const nextInterval=()=>10+Math.random()*5
const headLens={offset:.012,y:.46,thickness:.043,height:.144,width:.28,color:'#fff0c8'}
const tailLens={offset:.015,y:.45,thickness:.045,height:.111,width:.24,color:'#ed5a44'}
let arrival=nextInterval()

function carLights(root:T.Group,beams:T.Group,end:number,width:number,front:boolean){
 const direction=front?1:-1
 const lens=front?headLens:tailLens
 const color=new T.Color(front?'#fff0c8':'#ed4029')
 const x=direction*(end+lens.offset+lens.thickness/2),y=lens.y
 const distance=front?6.2:1.75,angle=front?.24:.42
 const spot=new T.SpotLight(color,front?19:3.2,distance+2,angle+.12,.8,1.35)
 spot.name=front?'headlight':'taillight'
 spot.userData.power=spot.intensity
 spot.position.set(x,y,0)
 spot.target.position.set(x+direction*distance,.008,0)
 root.add(spot,spot.target)
 for(const side of [-1,1]){
  const z=side*width*.38
  const origin=new T.Vector3(x,y,z),aim=new T.Vector3(x+direction*distance,.008,z)
  const beam=lightVolume(color,origin,aim,angle,front?.46:.36,{width:lens.height,depth:lens.width},beams)
  beam.name=front?'headlightVolume':'taillightVolume'
  beam.userData.strength=beam.material.uniforms.strength.value
 }
 return spot
}

export function buildTraffic(){
 for(const hatchback of [true,false]){
  const root=new T.Group()
  root.name='streetCar';root.visible=false;group(root)
  const length=hatchback?3.5:4.25,width=hatchback?1.54:1.72,end=length/2
  const body=box(0,.39,0,length,.51,width,colors[0]).material as T.MeshLambertMaterial
  box(0,.26,0,length+.06,.13,width+.025,'#2d3237')
  const cabin=new T.BoxGeometry(hatchback?1.96:2.26,.46,width*.89)
  const vertices=cabin.attributes.position
  for(let i=0;i<vertices.count;i++)if(vertices.getY(i)>0){
   vertices.setX(i,vertices.getX(i)*(vertices.getX(i)>0?.64:.84)-.09)
   vertices.setZ(i,vertices.getZ(i)*.83)
  }
  cabin.computeVertexNormals()
  shape(cabin,-.11,.86,0,1,1,1,'#3e4f61')
  box(-.23,1.091,0,hatchback?1.49:1.7,.05,width*.74,'#555c64')
  for(const zSide of [-1,1]){
   const z=zSide*width/2
   for(const xSide of [-1,1]){
    const x=xSide*(end-.61)
    cyl(x,.234,z,.26,.17,'#171a20').rotation.x=Math.PI/2
    cyl(x,.234,z+zSide*.093,.132,.022,'#7c8086').rotation.x=Math.PI/2
   }
   box(.36,.67,z*.92,.17,.07,.14,'#32343c')
   for(const [direction,lens] of [[1,headLens],[-1,tailLens]] as const){
    box(direction*(end+lens.offset),lens.y,z*.76,lens.thickness,lens.height,lens.width,lens.color,'lit')
   }
  }
  box(end+.008,.36,0,.045,.118,width*.41,'#292d34')
  box(-end-.022,.42,0,.041,.087,.33,'#bbb69b')
  group(null)
  const beams=lightVolumeGroup()
  beams.visible=false
  const spots=[carLights(root,beams,end,width,true),carLights(root,beams,end,width,false)]
  root.userData.beams=beams
  cars.push({root,body,beams,spots,velocity:0,speed:0,halfLength:end})
 }
}

function enter(car:typeof cars[number],direction:number){
 if(trucksOnRoad.some(t=>Math.abs(t.x+direction*carLimit)<7&&Math.abs(t.z-(direction>0?-12.65:-15.35))<1.6))return
 car.root.position.set(-direction*carLimit,-.022,direction>0?-12.65:-15.35)
 car.root.rotation.y=direction>0?0:Math.PI
 car.body.color.set(colors[Math.floor(Math.random()*colors.length)])
 car.velocity=direction*(8+Math.random()*3)
 car.speed=Math.abs(car.velocity)
 car.root.visible=true
}

const trucksOnRoad=Array.from({length:3},()=>({x:Infinity,z:0}))
export function approachRoad(x=Infinity){
 Object.assign(trucksOnRoad[2],{x,z:-15.35})
}
export function truckRoad(x=Infinity,z=0,departing=false){
 Object.assign(trucksOnRoad[+departing],{x,z})
}
export function clearLane(x:number,z:number,direction:number,seconds:number){
 return !cars.some(car=>{
  if(!car.root.visible||Math.sign(car.velocity)!==direction||Math.abs(car.root.position.z-z)>1.6)return false
  const gap=(x-car.root.position.x)*direction
  return gap>=-6&&gap<6+seconds*Math.abs(car.velocity)
 })
}
export function streetPedestrians(){
 const people=npcBodies()
 if(player.y<1)people.push({x:player.x,z:player.z,radius:.27})
 return people
}
export function trafficFrame(dt:number){
 const people=streetPedestrians()
 for(const [index,car] of cars.entries()){
  const before=car.root.position.x
  if(car.root.visible){
  const {x,z}=car.root.position,direction=Math.sign(car.velocity)
  let gap=Infinity
  for(const truck of trucksOnRoad){
   const ahead=(truck.x-x)*direction
   if(Number.isFinite(ahead)&&Math.abs(truck.z-z)<=2.35&&ahead>=0)gap=Math.min(gap,ahead-6.5)
  }
  for(const person of people){
   if(person.x<crosswalk.left-2||person.x>crosswalk.right+2||Math.abs(person.z-z)>1.12+person.radius)continue
   const ahead=(person.x-x)*direction
   if(ahead>=0)gap=Math.min(gap,ahead-car.halfLength-person.radius-.75)
  }
  const available=Math.max(0,gap)
  const target=Math.min(Math.abs(car.velocity),Math.sqrt(16*available))
  car.speed+=T.MathUtils.clamp(target-car.speed,-8*dt,3.8*dt)
  const distance=Math.min(available,car.speed*dt)
  car.root.position.x+=direction*distance
  if(distance===available)car.speed=0
  if(car.root.position.x*car.velocity>=carLimit*Math.abs(car.velocity))car.root.visible=false
 }
  passBy(index,car.root.position.x,car.root.position.z,car.root.visible&&dt>0?(car.root.position.x-before)/dt:0)
 }
 arrival-=dt
 if(arrival<=0&&cars.length===2){
  arrival=nextInterval()
  const first=Math.random()<.5?0:1,direction=Math.random()<.5?-1:1
  const available=[cars[first],cars[1-first]].filter(car=>!car.root.visible)
  const occupied=cars.find(car=>car.root.visible)
  if(available.length)enter(available[0],occupied?-Math.sign(occupied.velocity):direction)
  if(available.length===2&&Math.random()<.26)enter(available[1],-direction)
 }
 for(const {root,beams,spots} of cars){
  const level=root.visible?1-T.MathUtils.smoothstep(Math.abs(root.position.x),street.fogStart,street.fogEnd-2):0
  for(const spot of spots)spot.intensity=spot.userData.power*level
  beams.visible=level>0
  if(beams.visible){
   beams.position.copy(root.position);beams.quaternion.copy(root.quaternion)
   for(const child of beams.children){
    const beam=child as ReturnType<typeof lightVolume>
    beam.material.uniforms.strength.value=beam.userData.strength*level
   }
  }
 }
}
