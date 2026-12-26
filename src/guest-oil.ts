import * as T from 'three'
import {scene} from './art'

const emitters=new Map<T.Object3D,number>()
const drops=Array.from({length:24},()=>({origin:new T.Vector3(),age:Infinity,fallTime:0,drift:0}))
const yellow=new T.MeshPhongMaterial({color:0xe9b515,specular:0xffe6a3,shininess:63,flatShading:true})
const droplets=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),yellow,drops.length*5)
const stains=new T.InstancedMesh(new T.CircleGeometry(1,8).rotateX(-Math.PI/2),yellow,drops.length)
droplets.name='guestOilDroplets';stains.name='guestOilStains'
for(const mesh of [droplets,stains]){
 mesh.count=0;mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh)
}
const hairTip=new T.Vector3(.076,.153,.192),piece=new T.Object3D()
let nextDrop=0
export function setGuestOil(head:T.Object3D,active:boolean){
 if(active){if(!emitters.has(head))emitters.set(head,0)}
 else emitters.delete(head)
}
export function resetGuestOil(){
 emitters.clear()
 drops.forEach(drop=>drop.age=Infinity)
 droplets.count=stains.count=0
}
export function guestOilFrame(dt:number){
 if(!emitters.size&&!droplets.count&&!stains.count)return
 for(const [head,wait] of emitters){
  if(wait>dt){emitters.set(head,wait-dt);continue}
  const drop=drops[nextDrop++%drops.length]
  head.localToWorld(drop.origin.copy(hairTip))
  drop.age=0;drop.drift=(Math.random()-.5)*.25;drop.fallTime=Math.sqrt(Math.max(.01,drop.origin.y-.012)/4.7)
  emitters.set(head,.95+Math.random()*1.25)
 }
 let flying=0,wet=0
 for(const drop of drops){
  drop.age+=dt
  const age=drop.age-drop.fallTime
  if(age>2.65)continue
  const {x,y,z}=drop.origin
  if(age<0){
   piece.position.set(x+drop.age*drop.drift,y-4.7*drop.age**2,z+drop.age*.11)
   piece.scale.set(.021,.028+drop.age*.032,.021);piece.updateMatrix()
   droplets.setMatrixAt(flying++,piece.matrix)
   continue
  }
  const impactX=x+drop.fallTime*drop.drift,impactZ=z+drop.fallTime*.11
  if(age<.32){
   for(let i=0;i<5;i++){
    const angle=i*2.399+drop.drift*6,spread=age*(.28+i*.065)
    piece.position.set(impactX+Math.cos(angle)*spread,.013+Math.max(0,age*(.61+i*.12)-3.4*age*age),impactZ+Math.sin(angle)*spread)
    piece.scale.setScalar(.021*(1-age/.32));piece.updateMatrix()
    droplets.setMatrixAt(flying++,piece.matrix)
   }
  }
  const radius=(.041+.069*T.MathUtils.smoothstep(age,0,.24))*(1-T.MathUtils.smoothstep(age,1.8,2.65))
  piece.position.set(impactX,.009,impactZ);piece.scale.set(radius,1,radius*.57);piece.updateMatrix()
  stains.setMatrixAt(wet++,piece.matrix)
 }
 droplets.count=flying;stains.count=wet
 if(flying)droplets.instanceMatrix.needsUpdate=true
 if(wet)stains.instanceMatrix.needsUpdate=true
}
