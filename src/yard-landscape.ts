import * as T from 'three'
import {box,canvas,cyl,lump,scene,shape} from './art'
import {deliveryInbound,deliveryExitRoad,deliveryReverse} from './delivery-route'
import {street} from './layout'
import {solid} from './world'

const asphaltWidth=4.45
const samples=(count:number)=>Array.from({length:count+1},(_,i)=>i/count)
const arrival=deliveryInbound.getSpacedPoints(170).filter(p=>p.x< -6.7)
const departure=deliveryExitRoad.getSpacedPoints(170).filter(p=>p.x< -6.7)
const turning=samples(44).map(u=>deliveryReverse.getPointAt(u,new T.Vector3())).filter(p=>p.x< -5.9)
const routePoints=[...arrival,...departure,...turning]

function roadRibbon(path:T.Vector3[],height:number,material:T.Material,width=asphaltWidth,name='deliveryAccessRoad'){
 const vertices:number[]=[],uv:number[]=[],indices:number[]=[]
 path.forEach((point,i)=>{
  const before=path[Math.max(0,i-1)],after=path[Math.min(path.length-1,i+1)]
  const dx=after.x-before.x,dz=after.z-before.z,half=width/2/Math.hypot(dx,dz)
  for(const side of [-1,1]){
   const x=point.x-dz*half*side,z=point.z+dx*half*side
   vertices.push(x,height,z);uv.push(x*.29,z*.29)
  }
  if(i){const start=(i-1)*2;indices.push(start,start+1,start+2,start+1,start+3,start+2)}
 })
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geometry.setIndex(indices);geometry.computeVertexNormals()
 const road=new T.Mesh(geometry,material)
 road.name=name;scene.add(road)
}

const firGeometry=new T.ConeGeometry(1,1,7)
const canopy=['#243e31','#2d4936','#37543b','#425a43']
let seed=5247
function random(){seed=seed*16807%2147483647;return seed/2147483647}
function tree(x:number,z:number){
 const size=.72+random()*.8,shade=Math.floor(random()*canopy.length),pine=random()<.62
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
 box(0,-.116,1,130,.18,103,'#293b31')
 const map=canvas(64,64,c=>{
  c.fillStyle='#eeeeef';c.fillRect(0,0,64,64)
  for(let i=0;i<1400;i++){
   c.fillStyle=i%4?'#aab0b45c':'#fff8'
   c.fillRect(random()*64,random()*64,1,1)
  }
 })
 const asphalt=new T.MeshLambertMaterial({color:'#1d242c',map})
 roadRibbon([new T.Vector3(-street.halfLength,0,-14),new T.Vector3(street.halfLength,0,-14)],-.022,asphalt,5.5,'mainStreet')
 roadRibbon(arrival,.003,asphalt)
 roadRibbon(departure,.004,asphalt)
 roadRibbon(turning,.005,asphalt)
 for(let row=0;row<14;row++){
  for(let col=0;col<21;col++){
   const x=(col-10)*5.25+(random()-.5)*3.5,z=-23+row*4.65+(random()-.5)*3.3
   if(z>-18&&z<19&&Math.abs(x)<7.8||z>=-18&&z< -8.3)continue
   if(routePoints.some(p=>(p.x-x)**2+(p.z-z)**2<3.6**2))continue
   if(z<17&&x>-18&&x< -6&&random()<.38)continue
   if(random()<.18)continue
   tree(x,z)
  }
 }
}
