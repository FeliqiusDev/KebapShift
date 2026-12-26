import * as T from 'three'
import {canvas,scene} from './art'

const puffsPerGrill=20
const vapor=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),
 new T.MeshBasicMaterial({color:'#ead9bd',transparent:true,opacity:.31,depthWrite:false}),puffsPerGrill*2)
vapor.name='grillVapor'
vapor.frustumCulled=false
vapor.count=0
vapor.instanceMatrix.setUsage(T.DynamicDrawUsage)
scene.add(vapor)
const puff=new T.Object3D()
const debris=Array.from({length:64},()=>({
 position:new T.Vector3(),velocity:new T.Vector3(),life:0,maxLife:0,size:0,spin:0,color:new T.Color()
}))
const disposalParticles=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),debris.length)
disposalParticles.name='disposalParticles';disposalParticles.count=0;disposalParticles.frustumCulled=false
disposalParticles.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(disposalParticles)
const disposalColors=['#bab294','#697b60','#a28554','#d4c6a9']
let nextDebris=0
export function disposalBurst(x:number,y:number,z:number,large=false){
 for(let i=0;i<(large?20:11);i++){
  const particle=debris[nextDebris++%debris.length],angle=Math.random()*Math.PI*2,speed=.18+Math.random()*.62
  particle.position.set(x+Math.cos(angle)*.06,y,z+Math.sin(angle)*.06)
  particle.velocity.set(Math.cos(angle)*speed, .65+Math.random()*(large?1.18:.82),Math.sin(angle)*speed)
  particle.life=particle.maxLife=.28+Math.random()*.48
  particle.size=(.022+Math.random()*.032)*(large?1.3:1)
  particle.spin=angle
  particle.color.set(disposalColors[i%disposalColors.length])
 }
}
export function disposalFrame(dt:number){
 if(!disposalParticles.count&&!debris.some(particle=>particle.life>0))return
 let count=0
 for(const particle of debris){
  if(particle.life<=0||(particle.life-=dt)<=0)continue
  particle.position.addScaledVector(particle.velocity,dt);particle.velocity.y-=3.5*dt
  particle.spin+=dt*6
  puff.position.copy(particle.position);puff.rotation.set(particle.spin,particle.spin*.6,particle.spin*.84)
  puff.scale.setScalar(particle.size*Math.min(1,particle.life/particle.maxLife*2.6));puff.updateMatrix()
  disposalParticles.setMatrixAt(count,puff.matrix);disposalParticles.setColorAt(count++,particle.color)
 }
 disposalParticles.count=count;disposalParticles.instanceMatrix.needsUpdate=true
 if(disposalParticles.instanceColor)disposalParticles.instanceColor.needsUpdate=true
}
export function resetDisposal(){
 debris.forEach(particle=>particle.life=0)
 disposalParticles.count=0
}
const edgeGeometry=new T.BoxGeometry(.4,.011,.014)
const glowTexture=canvas(64,32,c=>{
 const glow=c.createRadialGradient(32,16,0,32,16,30)
 glow.addColorStop(0,'rgba(255,172,80,.72)')
 glow.addColorStop(.4,'rgba(255,109,40,.28)')
 glow.addColorStop(1,'rgba(255,78,10,0)')
 c.save();c.scale(1,.5);c.translate(0,16);c.fillStyle=glow;c.fillRect(0,-16,64,64);c.restore()
})
const effects=Array.from({length:2},()=>{
 const group=new T.Group()
 const edge=new T.Mesh(edgeGeometry,new T.MeshBasicMaterial({color:'#ff9d51',transparent:true,opacity:0,depthWrite:false}))
 const glow=new T.Sprite(new T.SpriteMaterial({map:glowTexture,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 glow.scale.set(.65,.115,1)
 glow.position.z=.006
 group.add(edge,glow)
 group.name='grillHeat'
 group.visible=false
 scene.add(group)
 return {group,edge,glow,started:0}
})

export function grillVapor(heating:readonly (number|undefined)[]){
 let used=0
 const now=performance.now()/1000
 effects.forEach(({group,edge,glow},index)=>{
  const x=heating[index]
  if(x===undefined){group.visible=false;return}
  const effect=effects[index]
  if(!group.visible)effect.started=now
  group.visible=true
  group.position.set(x,1.158,2.724)
  const age=now-effect.started
  const ignition=Math.sin(Math.PI*T.MathUtils.clamp(age/.48,0,1))
  const warmth=.48+.09*Math.sin(age*12)+.41*ignition
  edge.material.opacity=warmth*T.MathUtils.smoothstep(age,0,.15)
  glow.material.opacity=edge.material.opacity*.57
  for(let i=0;i<puffsPerGrill;i++){
   const delay=i<5?i*.025:.10+(i-4)*.068
   const emitted=age-delay
   if(emitted<0)break
   const phase=emitted/(.96+(i%5)*.094)%1
   const side=i%2===0?-1:1
   const bend=Math.sin(phase*5.2+i*.71)*(.028+.086*phase)
   puff.position.set(x+side*(.067+.12*phase)+bend,1.163+phase*(.59+.09*ignition),
    2.705-phase*.193+.031*Math.sin(i*7.7))
   puff.rotation.set(phase*2+i,phase*3,i)
   const scale=Math.sin(Math.PI*phase)*(.012+.056*phase)
   puff.scale.set(scale*1.1,scale*.77,scale)
   puff.updateMatrix()
   vapor.setMatrixAt(used++,puff.matrix)
  }
 })
 vapor.count=used
 vapor.instanceMatrix.needsUpdate=true
}
