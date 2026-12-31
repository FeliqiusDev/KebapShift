import {owned,stationAvailable,entered,type FurnitureId} from './progression'
import {npcBodies} from './npc-collision'
export type Rect={x:number,z:number,w:number,d:number,station?:FurnitureId}
export const walls:Rect[]=[]
export function solid(x:number,z:number,w:number,d:number){walls.push({x,z,w,d})}
export const doors=[
 {id:'back',label:'Personal',x:-4.3,z:7.6,w:1.42,d:.09,y:1.1,h:2.2,hinge:-1}
].map(o=>({...o,t:0,open:false,travel:0,front:1,swingSide:-1}))
export type Door=typeof doors[number]
export const doorLockY=-.17,doorLockDepth=.067
export const doorLockX=(door:Door)=>-door.hinge*(door.w/2-.14)
export function addPanel(id:string,label:string,x:number,z:number,w:number,y:number,h:number,front:number,travel=0){
 const o={id,label,x,z,w,y,h,d:.06,front,travel,hinge:travel?0:-1,t:0,open:false,swingSide:-1}
 doors.push(o)
 return o
}
export function panel(o:Door,t=o.t){
 const u=t*t*(3-2*t),angle=o.id==='back'?o.swingSide*u*Math.PI/2:o.hinge===-1?-o.front*u*Math.PI/2:-o.hinge*u*Math.PI/2
 const arm=o.w*o.hinge/2
 return {x:o.x+arm*(1-Math.cos(angle)),z:o.z+arm*Math.sin(angle)+(o.travel?o.front*o.travel*u:o.hinge?0:-.79*u),angle}
}
function touches(x:number,z:number,o:Door,t=o.t){
 const a=panel(o,t),dx=x-a.x,dz=z-a.z,c=Math.cos(a.angle),s=Math.sin(a.angle)
 if(o.travel)return hit(x,z,{x:o.x,z:(a.z+o.z)/2,w:o.w,d:Math.abs(a.z-o.z)+.06})
 return hit(dx*c-dz*s,dx*s+dz*c,{x:0,z:0,w:o.w,d:o.d})
}
export const player={x:1.55,z:2.06,y:0,yaw:1.19,pitch:-.14,vx:0,vz:0,vy:0,eye:1.65,phase:0}
function hit(x:number,z:number,b:Rect,margin=0){
 return Math.max(0,Math.abs(x-b.x)-b.w/2)**2+Math.max(0,Math.abs(z-b.z)-b.d/2)**2<(.247+margin)**2
}
export const deliveryX=.2,deliveryZ=13.1
// Local truck x/z, with the truck pointing toward the opposite end of the rear boundary.
export const deliveryLocal=(x:number,z:number)=>({x:z-deliveryZ,z:deliveryX-x})
export const truckCab={front:4.25,halfWidth:.99}
const truckShell=[
 {x:0,z:0,w:2.23,d:4.17},
 {x:0,z:-(truckCab.front+2)/2,w:2*truckCab.halfWidth,d:truckCab.front-2},
 {x:0,z:-3.16,w:2.56,d:.20}
]
const parkedTruck=[...truckShell.slice(1),
 {x:-1.04,z:0,w:.12,d:4},{x:1.04,z:0,w:.12,d:4},
 {x:0,z:-2,w:2.1,d:.12}
]
let deliveryPresent=false
export function truckOverlap(x:number,z:number,yaw:number,px:number,pz:number,margin=0){
 const c=Math.cos(yaw),s=Math.sin(yaw),dx=px-x,dz=pz-z
 const lateral=c*dx-s*dz,along=s*dx+c*dz
 return truckShell.some(rect=>hit(lateral,along,rect,margin))
}
export function setDeliveryPresent(present:boolean){deliveryPresent=present}
export function deliveryGround(x:number,z:number){
 const local=deliveryLocal(x,z)
 if(!deliveryPresent||Math.abs(local.x)>.99||local.z< -2||local.z>3.938)return 0
 return local.z<=2?.72:.72*Math.max(0,(3.938-local.z)/1.938)
}
export function blocked(x:number,z:number){
 const local=deliveryLocal(x,z)
 if(deliveryPresent&&parkedTruck.some(rect=>hit(local.x,local.z,rect)))return true
 return walls.some(b=>(!b.station||owned(b.station))&&hit(x,z,b))||doors.some(o=>stationAvailable(o.id)&&touches(x,z,o))
}
export const insideShop=(x:number,z:number)=>Math.abs(x)<5.92&&z>-7.92&&z<7.52
const unlatching=new WeakMap<Door,number>()
export const staffDoorClosing=(door:Door)=>door.id==='back'&&!door.open&&door.t>0
export function interact(id:string){
 if(!stationAvailable(id)||id==='back'&&!entered())return false
 const door=doors.find(d=>d.id===id)
 if(!door||staffDoorClosing(door))return false
 if(door.id==='back'&&!door.open)door.swingSide=player.z<door.z?-1:1
 door.open=!door.open
 if(door.hinge&&door.t===(door.open?0:1))unlatching.set(door,.09)
 else unlatching.delete(door)
 return true
}
export function jump(){
 if(player.y<=deliveryGround(player.x,player.z)+.005&&player.vy===0)player.vy=2.92
}
// Resolve each small swept step on the leading side of the leaf.
// Try tangential offsets too, so the player slides along nearby walls.
function swing(o:Door,t:number){
 const p=player
 if(o.t===t)return
 const prev=o.t
 o.t=t
 if(!touches(p.x,p.z,o))return
 if(o.travel){const z=panel(o).z+o.front*.28;if(!blocked(p.x,z)){p.z=z;p.vz=0}else o.t=prev;return}
 const a=panel(o),side=Math.sign(prev-t)
 const c=Math.cos(a.angle),s=Math.sin(a.angle)
 const along=Math.max(-o.w/2,Math.min(o.w/2,(p.x-a.x)*c-(p.z-a.z)*s))
 const dx=p.x-a.x-along*c,dz=p.z-a.z+along*s
 const length=Math.hypot(dx,dz)
 const nx=length?dx/length:s*side,nz=length?dz/length:c*side
 const distance=.294-length
 for(let i=0;i<=36;i++){
 const offset=Math.ceil(i/2)*(i%2?1:-1)*.005
 const x=p.x+distance*nx-offset*nz,z=p.z+distance*nz+offset*nx
 if(!blocked(x,z)){
 p.x=x;p.z=z
 const into=Math.min(0,p.vx*nx+p.vz*nz)
 p.vx-=into*nx;p.vz-=into*nz
 return
 }
 }
 // Never squeeze through a wall when both sides are obstructed.
 o.t=prev
}
export function stepDoors(dt:number){
 for(const o of doors){
 const delay=o.t===(o.open?0:1)?unlatching.get(o)??0:0
 if(delay>0){unlatching.set(o,Math.max(0,delay-dt));continue}
 const t=o.t+Math.sign(+o.open-o.t)*Math.min(dt*1.65,Math.abs(+o.open-o.t))
 swing(o,t)
 }
}
function npcBlockedMove(x:number,z:number,fromX:number,fromZ:number){
 for(const body of npcBodies()){
  const limit=.247+body.radius,limitSq=limit*limit
  const dx=x-body.x,dz=z-body.z,next=dx*dx+dz*dz
  if(next>=limitSq)continue
  const oldX=fromX-body.x,oldZ=fromZ-body.z,previous=oldX*oldX+oldZ*oldZ
  if(next<=previous+.000001)return true
 }
 return false
}
// Recover only from actual overlaps, such as a newly installed station.
let overlapTime=0,overlapCheck=0
function occupied(x:number,z:number){
 if(blocked(x,z))return true
 return npcBodies().some(b=>Math.hypot(x-b.x,z-b.z)<.247+b.radius)
}
function recoverPlayer(dt:number){
 const p=player
 // Check at a fixed, low frequency even during physics substeps.
 overlapCheck+=dt
 if(overlapCheck<.05)return
 dt=overlapCheck;overlapCheck=0
 if(!blocked(p.x,p.z)){overlapTime=0;return}
 overlapTime+=dt
 if(overlapTime<.18)return
 // Search nearby rings, preferring the smallest displacement. Keep the
 // destination clear of walls, furniture and NPCs.
 let bx=0,bz=0,best=Infinity
 for(let ring=1;ring<=12;ring++){
  const radius=ring*.14
  for(let i=0;i<24;i++){
   const angle=i*Math.PI/12,x=p.x+Math.cos(angle)*radius,z=p.z+Math.sin(angle)*radius
   if(occupied(x,z))continue
   // Avoid crossing a second obstacle on the way out of the overlap.
   let free=false,valid=true
   for(let j=1;j<=ring;j++){
    const t=j/ring,hit=occupied(p.x+(x-p.x)*t,p.z+(z-p.z)*t)
    if(hit&&free){valid=false;break}
    if(!hit)free=true
   }
   if(valid){best=radius;bx=x;bz=z;break}
  }
  if(Number.isFinite(best))break
 }
 if(Number.isFinite(best)){
  p.x=bx;p.z=bz;p.y=deliveryGround(bx,bz);p.vx=p.vz=p.vy=0
  overlapTime=0
 }
}
export function step(dt:number,x:number,z:number,sprint:boolean,crouch:boolean){
 const p=player
 stepDoors(dt)
 recoverPlayer(dt)
 const speed=(crouch?1.7:sprint?5.5:3.5)/Math.max(1,Math.hypot(x,z)),c=Math.cos(p.yaw),s=Math.sin(p.yaw),k=1-Math.exp(-dt*15)
 p.vx+=((x*c+z*s)*speed-p.vx)*k
 p.vz+=((z*c-x*s)*speed-p.vz)*k
 const before=[p.x,p.z]
 const nextX=p.x+p.vx*dt
 if(!blocked(nextX,p.z)&&!npcBlockedMove(nextX,p.z,p.x,p.z))p.x=nextX
 const fromX=p.x,fromZ=p.z,nextZ=p.z+p.vz*dt
 if(!blocked(p.x,nextZ)&&!npcBlockedMove(p.x,nextZ,fromX,fromZ))p.z=nextZ
 const floor=deliveryGround(p.x,p.z)
 p.vy-=9.81*dt;p.y=Math.max(floor,p.y+p.vy*dt);if(p.y===floor)p.vy=0
 p.eye+=((crouch?1.03:1.65)-p.eye)*k
 if(p.y===floor)p.phase+=Math.hypot(before[0]-p.x,before[1]-p.z)*4
}
