import * as T from 'three'
import {scene} from './art'
import {blocked,deliveryGround,player,doors} from './world'

// A floor marker follows a walkable route to the current interaction bounds.
const marker=new T.Group()
const shape=new T.Shape()
shape.moveTo(0,.52);shape.lineTo(.40,.02);shape.lineTo(.17,.02)
shape.lineTo(.17,-.37);shape.lineTo(-.17,-.37);shape.lineTo(-.17,.02)
shape.lineTo(-.40,.02);shape.closePath()
const geometry=new T.ShapeGeometry(shape)
const edge=new T.Mesh(geometry,new T.MeshBasicMaterial({color:0x49310c,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}))
const face=new T.Mesh(geometry,new T.MeshBasicMaterial({color:0xffdc49,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}))
edge.rotation.x=face.rotation.x=-Math.PI/2
edge.scale.setScalar(1.13);face.position.y=.006
marker.add(edge,face);marker.visible=false;marker.renderOrder=2;scene.add(marker)

const spacing=.42, minX=-8.4,minZ=-10.08,cols=41,rows=66
const size=cols*rows
const xs=new Float32Array(size),zs=new Float32Array(size)
for(let i=0;i<size;i++){xs[i]=minX+(i%cols)*spacing;zs[i]=minZ+Math.floor(i/cols)*spacing}
const queue=new Int32Array(size),parent=new Int32Array(size),walk=new Int8Array(size)
const directions=[[1,0],[-1,0],[0,1],[0,-1]]
let route:{x:number,z:number}[]=[],goal=new T.Box3(),lastPlan=-Infinity,lastX=Infinity,lastZ=Infinity,goalKey=''
function plan(bounds:T.Box3,now:number){
 lastPlan=now;lastX=player.x;lastZ=player.z;route=[]
 walk.fill(0);parent.fill(-2)
 const pass=(i:number)=>{
  if(!walk[i])walk[i]=blocked(xs[i],zs[i])?-1:1
  return walk[i]===1
 }
 let start=-1,startDist=Infinity
 const cx=Math.round((player.x-minX)/spacing),cz=Math.round((player.z-minZ)/spacing)
 for(let z=Math.max(0,cz-2);z<=Math.min(rows-1,cz+2);z++)
 for(let x=Math.max(0,cx-2);x<=Math.min(cols-1,cx+2);x++){
  const i=z*cols+x,d=(xs[i]-player.x)**2+(zs[i]-player.z)**2
  if(d<startDist&&pass(i)){start=i;startDist=d}
 }
 if(start<0)return
 const door=doors.find(d=>d.id==='back')
 const destination=bounds.getCenter(new T.Vector3())
 let routeBounds=bounds
 if(door&&door.t<.85&&(player.z-door.z)*(destination.z-door.z)<0){
  const approach=new T.Vector3(door.x,0,door.z+Math.sign(player.z-door.z)*.65)
  routeBounds=new T.Box3(approach.clone().addScalar(-.15),approach.clone().addScalar(.15))
 }
 let head=0,tail=0,best=start,bestScore=Infinity
 queue[tail++]=start;parent[start]=-1
 // Prefer a reachable point near the target surface, including when a door is shut.
 while(head<tail){
  const i=queue[head++],x=xs[i],z=zs[i]
  const dx=Math.max(routeBounds.min.x-x,0,x-routeBounds.max.x)
  const dz=Math.max(routeBounds.min.z-z,0,z-routeBounds.max.z)
  const score=Math.hypot(dx,dz)+head*.00001
  if(score<bestScore){bestScore=score;best=i}
  if(Math.hypot(dx,dz)<.46)break
  const col=i%cols,row=Math.floor(i/cols)
  for(const [ox,oz] of directions){
   const nx=col+ox,nz=row+oz
   if(nx<0||nx>=cols||nz<0||nz>=rows)continue
   const n=nz*cols+nx
   if(parent[n]!==-2||!pass(n))continue
   parent[n]=i;queue[tail++]=n
  }
 }
 for(let i=best;i>=0;i=parent[i])route.push({x:xs[i],z:zs[i]})
 route.reverse()
}

let drawn=false,stamp=-Infinity,routeIndex=0,missingSince=-Infinity,headingReady=false
const desired=new T.Vector3(),center=new T.Vector3()
// Sample the same collision map used by the player before cutting a corner.
function clearLine(ax:number,az:number,bx:number,bz:number){
 const steps=Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)/.12))
 for(let i=1;i<=steps;i++){
  const t=i/steps
  if(blocked(ax+(bx-ax)*t,az+(bz-az)*t))return false
 }
 return true
}
function smoothRoute(){
 if(route.length<3)return
 const result=[route[0]]
 for(let i=0;i<route.length-1;){
  let next=i+1
  for(let j=Math.min(route.length-1,i+12);j>i+1;j--){
   if(clearLine(route[i].x,route[i].z,route[j].x,route[j].z)){next=j;break}
  }
  result.push(route[next]);i=next
 }
 route=result
}
export function updateTutorialArrow(bounds:T.Box3|null,now:number,throughEntrance=false){
 if(!bounds||bounds.isEmpty()){marker.visible=false;drawn=false;headingReady=false;route=[];stamp=missingSince=-Infinity;return}
 if(throughEntrance){
  const door=doors.find(d=>d.id==='back')!
  const z=door.t>.85?door.z-1.05:door.z+.8
  goal.min.set(door.x,0,z);goal.max.set(door.x,0,z)
 }else goal.copy(bounds)
 const key=[goal.min.x,goal.min.z,goal.max.x,goal.max.z].map(v=>Math.round(v*3)).join(',')
 const dt=Number.isFinite(stamp)?Math.min(.05,Math.max(0,(now-stamp)/1000)):0
 stamp=now
 if((!route.length&&now-lastPlan>250)||key!==goalKey||Math.hypot(player.x-lastX,player.z-lastZ)>1.1||now-lastPlan>1800){
  const previous=route;goalKey=key;plan(goal,now);smoothRoute();routeIndex=0
  if(!route.length&&previous.length)route=previous
 }
 if(!route.length){
  if(missingSince===-Infinity)missingSince=now
  if(!drawn||now-missingSince>350){marker.visible=false;drawn=false;headingReady=false}
  return
 }
 missingSince=-Infinity
 let nearest=0,dist=Infinity
 for(let i=0;i<route.length;i++){
  const d=(route[i].x-player.x)**2+(route[i].z-player.z)**2
  if(d<dist){dist=d;nearest=i}
 }
 routeIndex=nearest
 let ahead=routeIndex
 while(ahead<route.length-1&&Math.hypot(route[ahead].x-player.x,route[ahead].z-player.z)<1.15&&
       clearLine(player.x,player.z,route[ahead+1].x,route[ahead+1].z))ahead++
 // Interpolate along segments at a fixed look-ahead distance, avoiding grid-cell jumps.
 let ax=player.x,az=player.z,remaining=1.05
 for(let i=ahead;i<route.length;i++){
  const b=route[i],dx=b.x-ax,dz=b.z-az,len=Math.hypot(dx,dz)
  if(len>remaining&&len>0){ax+=dx*remaining/len;az+=dz*remaining/len;remaining=0;break}
  ax=b.x;az=b.z;remaining-=len
 }
 desired.set(ax,0,az)
 if(!drawn){marker.position.set(ax,deliveryGround(ax,az)+.055,az);drawn=true}
 else{
  const alpha=1-Math.exp(-dt*12)
  const nx=T.MathUtils.lerp(marker.position.x,ax,alpha),nz=T.MathUtils.lerp(marker.position.z,az,alpha)
  if(Math.hypot(marker.position.x-player.x,marker.position.z-player.z)>3||
     !clearLine(marker.position.x,marker.position.z,nx,nz)){
   marker.position.x=ax;marker.position.z=az
  }else{marker.position.x=nx;marker.position.z=nz}
  marker.position.y=deliveryGround(marker.position.x,marker.position.z)+.055
 }
 // Aim ahead along the path from the marker itself. Near the end retain the last
 // heading when the direction vector is too short to be reliable.
 goal.getCenter(center)
 let vx=0,vz=0
 for(let i=ahead;i<route.length;i++){
  const dx=route[i].x-marker.position.x,dz=route[i].z-marker.position.z
  if(Math.hypot(dx,dz)>.38&&clearLine(marker.position.x,marker.position.z,route[i].x,route[i].z)){
   vx=dx;vz=dz;break
  }
 }
 if(Math.hypot(vx,vz)<.12){vx=center.x-marker.position.x;vz=center.z-marker.position.z}
 if(throughEntrance){
  const door=doors.find(d=>d.id==='back')!
  if(door.t>.85&&Math.abs(player.x-door.x)<.65&&Math.abs(player.z-door.z)<2){vx=0;vz=-1}
 }
 if(Math.hypot(vx,vz)>.12){
  const angle=Math.atan2(-vx,-vz)
  if(!headingReady){marker.rotation.y=angle;headingReady=true}
  else{
   const diff=Math.atan2(Math.sin(angle-marker.rotation.y),Math.cos(angle-marker.rotation.y))
   marker.rotation.y+=T.MathUtils.clamp(diff*(1-Math.exp(-dt*8)),-dt*5,dt*5)
  }
 }
 marker.visible=true
}
