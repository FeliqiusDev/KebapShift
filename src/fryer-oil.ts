import * as T from 'three'
import {canvas} from './art'

const oilSurfaceY=.981
const smooth=T.MathUtils.smoothstep
const bubblesGeo=new T.IcosahedronGeometry(1,1)
const sprayGeo=new T.IcosahedronGeometry(1,0)
const bubbleMaterial=new T.MeshPhongMaterial({color:0xeac88b,specular:0xffe6af,shininess:54})
const crestMaterial=new T.MeshLambertMaterial({color:0xf1dfae})
const sprayMaterial=new T.MeshPhongMaterial({color:0xecb95b,shininess:58})
const rippleGeo=new T.RingGeometry(.87,1,16).rotateX(-Math.PI/2)
const steamMap=canvas(32,32,c=>{
 for(let y=0;y<32;y+=2)for(let x=0;x<32;x+=2){
  const u=(x-15)/15,v=(y-15)/15
  const shape=1-Math.hypot(u,v)+.14*Math.sin(x*.45+y*.37)
  if(shape<=0)continue
  c.fillStyle='rgba(255,255,255,'+Math.min(1,shape*.82)**1.62+')'
  c.fillRect(x,y,2,2)
 }
})
steamMap.magFilter=T.LinearFilter

export function fryerOil(foam:T.Group){
 const material=new T.MeshPhongMaterial({color:0xbb7c28,transparent:true,opacity:.61,depthWrite:false,
  specular:0xffd491,shininess:72})
 const surface=new T.Mesh(new T.PlaneGeometry(.293,.608,13,22).rotateX(-Math.PI/2),material)
 surface.name='fryerOilSurface'
 // The transparent surface reveals the basket under the oil. The basin provides its darker base.
 const positions=surface.geometry.attributes.position
 const steam=new T.Group();steam.name='fryerSteam'
 const vapor=Array.from({length:10},()=>{
  const puff=new T.Sprite(new T.SpriteMaterial({map:steamMap,color:0xefeeee,transparent:true,depthWrite:false,opacity:0}))
  puff.renderOrder=2
  steam.add(puff)
  return puff
 })
 const bubbles=Array.from({length:36},(_,i)=>{
  const bead=new T.Mesh(bubblesGeo,i%2===0?crestMaterial:bubbleMaterial)
  foam.add(bead)
  return bead
 })
 const splashGroup=new T.Group();splashGroup.name='fryerSplashes'
 const spray=Array.from({length:14},()=>{
  const drop=new T.Mesh(sprayGeo,sprayMaterial);splashGroup.add(drop);return drop
 })
 const ripples=Array.from({length:6},()=>{
  const ring=new T.Mesh(rippleGeo,new T.MeshBasicMaterial({color:0xffdda0,transparent:true,depthWrite:false,opacity:0}))
  ring.renderOrder=1
  splashGroup.add(ring)
  return ring
 })
 let age=0,activity=0,plume=0,dip=0,lastDepth=0
 function mount(frame:T.Group,x:number){
  for(const obj of [surface,foam,steam,splashGroup]){
   obj.position.set(x,oilSurfaceY,0)
   frame.add(obj)
  }
  reset(0)
 }
 function reset(depth:number){
  age=activity=plume=dip=0
  lastDepth=depth
  foam.visible=steam.visible=splashGroup.visible=false
 }
 function update(dt:number,depth:number,hot:boolean,frying:boolean,time:number){
  if(!surface.parent)return
  age+=dt
  if(depth>.31&&lastDepth<=.31)dip=1
  lastDepth=depth
  dip=Math.max(0,dip-dt*1.65)
  const vigorous=frying?1-.57*smooth(time,0,8):0
  activity=T.MathUtils.damp(activity,Math.max(vigorous,dip*.67),8,dt)
  plume=T.MathUtils.damp(plume,vigorous,frying?4:2.6,dt)
  const energy=activity+(hot ? .14 : .035)
  for(let i=0;i<positions.count;i++){
   const x=positions.getX(i),z=positions.getZ(i)
   const edge=(1-Math.abs(x)/.148)*(1-Math.abs(z)/.307)
   const wave=Math.sin(x*63+z*28-age*5.8)+.53*Math.cos(z*71-x*19+age*7)
   positions.setY(i,wave*edge*.007*energy)
  }
  positions.needsUpdate=true
  surface.geometry.computeVertexNormals()

  foam.visible=frying
  if(frying)bubbles.forEach((bead,i)=>{
   const life=(age*(1.9+(i%7)*.23)+i*.437)%1
   const x=Math.sin(i*17.73+Math.floor(age*.83+i*.31)*1.6)*.116
   const z=Math.cos(i*8.21+Math.floor(age*.97+i*.17)*.7)*.187
   const radius=Math.min(.007,(.0028+(i%6)*.0008)*(.76+activity*.55)*Math.sin(Math.PI*life))
   bead.position.set(x,life*life*.022,z)
   bead.scale.set(radius,radius*(.55+life*.45),radius)
  })

  splashGroup.visible=activity>.05
  if(splashGroup.visible){
   spray.forEach((drop,i)=>{
    const phase=(age*(2.1+(i%4)*.26)+i*.193)%1,flight=phase/.51
    drop.visible=flight<1&&i<(frying?10:0)+dip*8
    if(!drop.visible)return
    const a=2.4*i+Math.floor(age*(2.1+(i%4)*.26)+i*.193)
    const x=Math.sin(a)*(.035+.068*flight)
    const z=Math.cos(a)*(.061+.097*flight)
    const y=4*flight*(1-flight)*(.015+activity*.044+(i%5)*.003)
    drop.position.set(x,y,z)
    drop.scale.set(.0021,.0032*(1+flight),.0021)
    drop.rotation.z=flight*Math.sin(a)*.9
   })
   ripples.forEach((ring,i)=>{
    const t=(age*1.8+i*.371)%1
    ring.position.set(.085*Math.sin(i*7.9),.005+i*.00012,.147*Math.cos(i*4.3))
    ring.scale.setScalar(.006+.024*t)
    ring.material.opacity=.29*activity*Math.sin(t*Math.PI)*(1-t)
   })
  }
  steam.visible=plume>.012
  if(steam.visible)vapor.forEach((puff,i)=>{
   const t=(age*(.69+(i%3)*.035)+i*.137)%1
   const size=.03+t*.104
   const fade=Math.sin(Math.PI*t)*plume*.94
   puff.position.set(Math.sin(i*7.1)*.067+Math.sin(4*t+i*.53)*t*.066,
    .015+t*(.26+(i%3)*.023),.145*Math.cos(i*5.1)-t*.044)
   puff.scale.set(size*.94,size*1.19,1)
   puff.material.opacity=fade
   puff.material.rotation=-.25+t*.5+(i%4)*.39
  })
 }
 return {mount,reset,update}
}
