import * as T from 'three'
import {sinkOffsetX,stream} from './environment'
import {tapTurn,waterFlowing} from './audio'

// Coordinates are relative to the underside of the nozzle.
const height=.60
const waterMaterial=new T.MeshLambertMaterial({
 color:0xb9e8ef,transparent:true,opacity:.66,depthWrite:false
})
const jet=new T.Mesh(new T.CylinderGeometry(.017,.010,height,9,10),waterMaterial)
jet.position.y=-height/2
stream.add(jet)
const streak=new T.Mesh(new T.CylinderGeometry(.004,.002,height,6),new T.MeshBasicMaterial({
 color:0xe9fcff,transparent:true,opacity:.49,depthWrite:false
}))
streak.position.set(.009,-height/2,.006);stream.add(streak)
const droplets=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshLambertMaterial({
 color:0xbbefff,transparent:true,opacity:.87,depthWrite:false
}),66)
droplets.instanceMatrix.setUsage(T.DynamicDrawUsage)
droplets.frustumCulled=false
stream.add(droplets)
const rings=Array.from({length:3},()=>{
 const ring=new T.Mesh(new T.RingGeometry(.84,1,18),new T.MeshBasicMaterial({
 color:0xd9faff,transparent:true,opacity:.25,side:T.DoubleSide,depthWrite:false
 }))
 ring.rotation.x=-Math.PI/2;ring.position.y=-height+.005;stream.add(ring)
 return ring
})
const spray=new T.InstancedMesh(new T.CylinderGeometry(.0025,.0015,1,5),streak.material,8)
spray.frustumCulled=false
stream.add(spray)
const dummy=new T.Object3D()
let lastFlowing=false
export function waterFrame(now:number,washing=false){
 const flowing=stream.visible
 if(flowing!==lastFlowing){tapTurn(flowing,.43+sinkOffsetX,4);lastFlowing=flowing}
 waterFlowing(flowing,.43+sinkOffsetX,4)
 if(!flowing)return
 const time=now/1000
 const dropHeight=washing?(stream.userData.impact??.196):height
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,r=.027+.04*dropHeight+.002*Math.cos(time*21+i)
  const dx=r*Math.cos(a),dz=r*Math.sin(a)
  dummy.position.set(dx/2,-dropHeight/2,dz/2)
  dummy.scale.set(1,Math.hypot(dropHeight,r-.027),1)
  dummy.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(dx*.4,-dropHeight,dz*.4).normalize())
  dummy.updateMatrix();spray.setMatrixAt(i,dummy.matrix)
 }
 spray.instanceMatrix.needsUpdate=true
 const duration=Math.sqrt(2*dropHeight/9.81)
 jet.position.y=streak.position.y=-dropHeight/2
 streak.scale.y=dropHeight/height
 jet.scale.set(1+.055*Math.sin(time*26),dropHeight/height,1+.065*Math.cos(time*21))
 streak.scale.x=.8+.24*Math.sin(time*33)
 for(let i=0;i<66;i++){
 const seed=i*2.39996
 if(i<30){
 const age=(time+i*duration/30)%duration
 const drift=.003+.012*(age/duration)**2
 dummy.position.set(Math.sin(seed)*drift,-.5*9.81*age*age,Math.cos(seed)*drift)
 const size=.0035+.0025*(.5+.5*Math.sin(seed*5))
 dummy.scale.set(size,size*(1.4+age*7),size)
 }else{
 const age=(time*.95+(i-30)/36)%1*.37
 const speed=.18+.22*(.5+.5*Math.sin(seed))
 const radial=age*speed
 const vertical=Math.max(0,age*(.65+.55*Math.abs(Math.cos(seed)))-4.905*age*age)
 dummy.position.set(radial*Math.cos(seed),-dropHeight+.009+vertical,radial*Math.sin(seed))
 const size=.0042*(1-age/.42)
 dummy.scale.set(size,size*1.35,size)
 }
 dummy.rotation.set(0,0,0);dummy.updateMatrix()
 droplets.setMatrixAt(i,dummy.matrix)
 }
 droplets.instanceMatrix.needsUpdate=true
 rings.forEach((ring,i)=>{
 const f=(time*2.8+i/3)%1
 ring.position.y=-dropHeight+.005
 ring.scale.setScalar(.018+f*.100)
 ring.material.opacity=.33*(1-f)
 })
}
