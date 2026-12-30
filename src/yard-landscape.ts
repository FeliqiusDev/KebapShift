import * as T from 'three'
import {box,canvas,cyl,lump,scene,shape} from './art'
import {accessX,deliveryInbound,deliveryExitRoad,deliveryReverse} from './delivery-route'
import {street,driveway,crosswalk,yardGate} from './layout'
import {solid} from './world'

// Pole position and arm offset towards the asphalt, shared with the tree clearance check.
export const accessLamps=[
 {x:-16.2,z:-6.4,dx:.68,dz:0},
 {x:-9.65,z:.8,dx:-.68,dz:0},
 {x:-16.3,z:8.4,dx:1.28,dz:0},
 {x:-9.35,z:17.1,dx:0,dz:-1.28}
]
const samples=(count:number)=>Array.from({length:count+1},(_,i)=>i/count)
const arrival=deliveryInbound.getSpacedPoints(170).filter(p=>p.x< -6.7)
const departure=deliveryExitRoad.getSpacedPoints(170).filter(p=>p.x< -6.7)
const turning=samples(44).map(u=>deliveryReverse.getPointAt(u,new T.Vector3())).filter(p=>p.x< -5.9)
const routePoints=[...arrival,...departure,...turning]

function paving(plan:T.Shape){
 const geo=new T.ShapeGeometry(plan,24)
 geo.rotateX(-Math.PI/2)
 return geo
}

function accessRoad(asphalt:T.Material){
 const left=crosswalk.left,right=crosswalk.right
 const curb=-driveway.sidewalkFar,back=-driveway.sidewalkNear,corner=9.25,flare=curb-corner
 const inner=yardGate.near+yardGate.postRadius,outer=yardGate.far-yardGate.postRadius
 // Use the very same rounded edges for the pavement cut-outs and asphalt.
 const west=new T.Shape()
 west.moveTo(left,corner)
 west.quadraticCurveTo(left,curb,left-flare,curb)
 const east=new T.Shape()
 east.moveTo(right+flare,curb)
 east.quadraticCurveTo(right,curb,right,corner)
 const road=new T.Shape()
 road.moveTo(left,-8)
 road.lineTo(left,corner)
 for(const p of west.getPoints(24))road.lineTo(p.x,p.y)
 road.lineTo(right+flare,curb)
 for(const p of east.getPoints(24))road.lineTo(p.x,p.y)
 road.lineTo(right,-8)
 road.bezierCurveTo(right,-10.9,-9.6,-inner,-8,-inner)
 road.lineTo(yardGate.x,-inner)
 road.lineTo(yardGate.x,-outer)
 road.lineTo(-8,-outer)
 road.bezierCurveTo(-12.4,-outer,left,-15.4,left,-8)
 const surface=paving(road),uv=surface.getAttribute('uv')
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*.29,-uv.getY(i)*.29)
 const mesh=new T.Mesh(surface,asphalt)
 mesh.position.y=-.022;mesh.name='deliveryAccessRoad';scene.add(mesh)

 west.lineTo(-street.halfLength,curb);west.lineTo(-street.halfLength,back);west.lineTo(left,back)
 east.lineTo(right,back);east.lineTo(street.halfLength,back);east.lineTo(street.halfLength,curb)
 // Keep the pavement a continuous surface on both sides of the crossing.
 for(const side of [west,east]){
  const pavement=paving(side),uv=pavement.getAttribute('uv')
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*.45,-uv.getY(i)*.45)
  shape(pavement,0,-.002,0,1,1,1,'#59595a')
 }
 const stripes=new T.Group()
 stripes.name='deliveryCrosswalk'
 const paint=new T.MeshLambertMaterial({color:'#d8d6ca'})
 const stripe=new T.PlaneGeometry(.31,crosswalk.near-crosswalk.far)
 stripe.rotateX(-Math.PI/2)
 for(let i=0;i<7;i++){
  const mark=new T.Mesh(stripe,paint)
  mark.position.set(accessX+(i-3)*.59,-.017,(crosswalk.near+crosswalk.far)/2)
  stripes.add(mark)
 }
 scene.add(stripes)
}

const firGeometry=new T.ConeGeometry(1,1,7)
const canopy=['#243e31','#2d4936','#37543b','#425a43']
let seed=5247
function random(){seed=seed*16807%2147483647;return seed/2147483647}
function tree(x:number,z:number){
 const size=.72+random()*.8,shade=Math.floor(random()*canopy.length),pine=random()<.62
 // Include the offset outer lobes of the broadleaf crown, not just its trunk.
 const crown=size*(pine?1.34:1.92)
 if(accessLamps.some(p=>Math.hypot(x-p.x,z-p.z)<crown+Math.hypot(p.dx,p.dz)+.65))return
 cyl(x,1.08*size,z,.15*size,2.18*size,pine?'#453a2b':'#4c3b2e')
 if(pine){
  for(let i=0;i<3;i++){
   const spread=(1.34-i*.27)*size
   const tier=shape(firGeometry,x,(2.14+i*.7)*size,z,spread,(2.1-i*.27)*size,spread,canopy[(shade+i)%canopy.length])
   tier.rotation.y=(z+x)*.43+i*.28
  }
 }else{
  for(let i=0;i<3;i++){
   const offset=(i-1)*.52*size
   lump(x+offset,(2.47+(i===1?.7:0))*size,z+offset*.55,1.32*size,1.16*size,1.29*size,canopy[(shade+i)%canopy.length])
  }
 }
 if(Math.abs(x)<34&&Math.abs(z)<31)solid(x,z,.29*size,.29*size)
}

export function buildYardLandscape(){
 // Ground extends into the distance fog on every side of the junction.
 box(0,-.116,-7,130,.18,119,'#293b31')
 const map=canvas(64,64,c=>{
  c.fillStyle='#eeeeef';c.fillRect(0,0,64,64)
  for(let i=0;i<1400;i++){
   c.fillStyle=i%4?'#aab0b45c':'#fff8'
   c.fillRect(random()*64,random()*64,1,1)
  }
 })
 const asphalt=new T.MeshLambertMaterial({color:'#1d242c',map})
 const main=new T.Mesh(new T.PlaneGeometry(street.halfLength*2,5.5),asphalt)
 main.rotation.x=-Math.PI/2;main.position.set(0,-.022,-14);main.name='mainStreet'
 const uv=main.geometry.getAttribute('uv')
 for(let i=0;i<uv.count;i++)uv.setXY(i,(uv.getX(i)-.5)*street.halfLength*2*.29,(2.75-uv.getY(i)*5.5-14)*.29)
 scene.add(main)
 accessRoad(asphalt)
 const farTrees:{x:number,z:number}[]=[]
 for(let row=0;row<14;row++){
  for(let col=0;col<21;col++){
   const x=(col-10)*5.25+(random()-.5)*3.5,z=-23+row*4.65+(random()-.5)*3.3
   if(z>-18&&z<19&&Math.abs(x)<7.8||z>=-18&&z< -8.3)continue
   if(routePoints.some(p=>(p.x-x)**2+(p.z-z)**2<3.6**2))continue
   if(z<17&&x>-18&&x< -6&&random()<.38)continue
   if(random()<.18)continue
   tree(x,z)
   if(z<-18)farTrees.push({x,z})
  }
 }
 // Fill the opposite verge and stagger the treeline into the haze.
 for(const depth of [19.6,26,29.8,33]){
  for(let col=-9;col<=9;col++){
   const x=col*5+(random()-.5)*3,z=-depth+(random()-.5)*1.6
   if(depth===19.6&&random()<.45)continue
   if(farTrees.some(p=>(p.x-x)**2+(p.z-z)**2<3.2**2))continue
   tree(x,z)
   farTrees.push({x,z})
  }
 }
}
