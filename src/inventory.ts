import {tr} from './i18n'
import * as T from 'three'
import {scene,surfaces} from './art'
import {panels,targets} from './environment'
import {owned,stationAvailable,type FurnitureId} from './progression'
import {doors,panel,deliveryGround} from './world'

export class Item{
 model=new T.Group()
 radius=.14
 bulk=false
 variant=0
 tongSlot?:number
 tongLoaded=false
 png=''
 home?:{position:T.Vector3,drawer:number}
 constructor(public kind:string,public label:string){}
}
const slots:(Item|null)[]=[null,null,null]
let active=0
export const equipped=()=>slots[active]??null
export const canDropHeld=()=>!!equipped()&&equipped()?.kind!=='shopKey'
export const carries=(kind:string)=>slots.some(item=>item?.kind===kind)
const free=()=>active>=0&&!slots[active]?active:slots.indexOf(null)
export const space=()=>free()>=0
export const roomFor=(item:Item)=>item.bulk?slots.every(s=>!s):space()
export const bulkHeld=()=>equipped()?.bulk===true
const cells=slots.map((_,i)=>{
 const cell=document.createElement('div'),image=new Image(),key=document.createElement('small')
 key.textContent=String(i+1);image.hidden=true;cell.append(image,key);document.querySelector('#belt')!.append(cell)
 return {cell,image}
})
function select(i:number){
 equipped()?.model.removeFromParent()
 active=i
 const held=equipped()
 if(held)scene.add(held.model)
 cells.forEach(({cell},j)=>cell.classList.toggle('on',i===j))
}
export function give(item:Item){
 const i=free()
 if(i<0||slots.includes(item)||!roomFor(item))return false
 item.model.visible=true
 item.model.removeFromParent()
 select(i)
 if(item.bulk){slots.fill(item);active=0;cells.forEach(({cell})=>cell.classList.add('on'))}else slots[i]=item
 scene.add(item.model)
 return true
}
export function take(){
 const item=equipped()
 if(item){item.model.removeFromParent();if(item.bulk){slots.fill(null);cells.forEach(({cell},i)=>cell.classList.toggle('on',i===active))}else slots[active]=null}
 return item
}
const iconScene=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,.01,8)
iconScene.add(new T.HemisphereLight(0xfff8ea,0xffcbb0,1.8))
const lamp=new T.DirectionalLight(0xffedd7,2.1)
lamp.position.set(-1,3,2);iconScene.add(lamp)
const target=new T.WebGLRenderTarget(96,96)
target.texture.colorSpace=T.SRGBColorSpace
const pixel=new Uint8Array(96*96*4)
const sheet=document.createElement('canvas')
sheet.width=sheet.height=96
const ctx=sheet.getContext('2d')!
export function thumbnail(renderer:T.WebGLRenderer,item:Item,front=false){
 const model=item.model.clone()
 model.position.set(0,0,0);model.rotation.set(0,0,0)
 const box=new T.Box3().setFromObject(model)
 model.position.sub(box.getCenter(new T.Vector3()))
 iconScene.add(model)
 lens.position.set(front?0:.66,front?.66:item.kind==='meal'?2.45:1.23,1.8);lens.lookAt(0,0,0)
 lens.zoom=1.86/Math.max(.1,box.getSize(new T.Vector3()).length())
 lens.updateProjectionMatrix()
 const old=renderer.getRenderTarget(),alpha=renderer.getClearAlpha(),color=renderer.getClearColor(new T.Color())
 renderer.setRenderTarget(target);renderer.setClearColor(0,0)
 renderer.render(iconScene,lens)
 renderer.readRenderTargetPixels(target,0,0,96,96,pixel)
 renderer.setRenderTarget(old);renderer.setClearColor(color,alpha)
 iconScene.remove(model)
 const data=ctx.createImageData(96,96)
 for(let y=0;y<96;y++)data.data.set(pixel.subarray(y*384,(y+1)*384),(95-y)*384)
 ctx.putImageData(data,0,0)
 return sheet.toDataURL('image/png')
}
function cellBulk(i:number,bulk:boolean){cells[i].cell.classList.toggle('bulk',bulk);cells[i].cell.classList.toggle('bulk-center',bulk&&i===1)}
export function drawBelt(renderer:T.WebGLRenderer){
 slots.forEach((item,i)=>{
 const img=cells[i].image
 cellBulk(i,item?.bulk===true)
 if(!item){if(!img.hidden){img.hidden=true;img.removeAttribute('src')}return}
 if(!item.png)item.png=thumbnail(renderer,item)
 if(img.getAttribute('src')!==item.png){img.src=item.png;img.hidden=false}
 const label=tr(item.label);if(img.alt!==label)img.alt=label
 })
}

type Loose={id:string,item:Item,velocity:T.Vector3,fall:boolean,drawer:number,recalled?:boolean,projectile?:boolean}
const world=new Map<string,Loose>()
let next=0
export function loose(item:Item,p:T.Vector3,drawer=-1){
 const id='loose'+next++
 const m=item.model
 if(drawer>=0&&!item.home)item.home={position:p.clone(),drawer}
 m.position.copy(p);m.rotation.set(0,0,0)
 ;(drawer<0?scene:panels[drawer]).add(m)
 world.set(id,{id,item,velocity:new T.Vector3(),fall:false,drawer})
 return world.get(id)!
}
export const looseItem=(id:string)=>world.get(id)?.item
export const looseId=(item:Item)=>[...world.values()].find(o=>o.item===item)?.id
export function removeLoose(id:string){const o=world.get(id);if(o){o.item.model.removeFromParent();world.delete(id)}return o?.item}
export const looseItems=()=>[...world.values()].map(o=>o.item)
export type SavedPosition=[number,number,number]
type SavedLoose<S>={id:string,item:S,p:SavedPosition,r:SavedPosition,v:SavedPosition,drawer:number,fall:boolean,recalled?:boolean,projectile?:boolean}
export type InventorySnapshot<S>={active:number,slots:(S|null)[],world:SavedLoose<S>[]}
export function inventorySnapshot<S>(encode:(item:Item)=>S):InventorySnapshot<S>{
 return {active,slots:slots.map((it,i)=>it&&(!it.bulk||i===0)?encode(it):null),
 world:[...world.values()].map(o=>({id:o.id,item:encode(o.item),p:o.item.model.position.toArray(),r:[o.item.model.rotation.x,o.item.model.rotation.y,o.item.model.rotation.z],v:o.velocity.toArray(),drawer:o.drawer,fall:o.fall,recalled:o.recalled,projectile:o.projectile}))}
}
export function restoreInventory<S>(state:InventorySnapshot<S>,decode:(item:S)=>Item){
 clearItems()
 state.slots.forEach((value,i)=>{
 if(!value)return
 const it=decode(value)
 it.model.removeFromParent()
 if(it.bulk)slots.fill(it);else slots[i]=it
 })
 select(state.active)
 const ids=new Map<string,string>()
 for(const saved of state.world){
 const it=decode(saved.item),o=loose(it,new T.Vector3(...saved.p),saved.drawer)
 it.model.rotation.set(...saved.r);o.velocity.set(...saved.v);o.fall=saved.fall;o.recalled=saved.recalled;o.projectile=saved.projectile
 ids.set(saved.id,o.id)
 }
 return ids
}
export const inventoryItems=()=>[...new Set([...slots.filter((it):it is Item=>!!it),...looseItems()])]
export function returnToDrawer(item:Item){
 const home=item.home!
 const position=home.position.clone(),drawer=home.drawer
 // The rest of a stack may have settled after this item was taken out.
 // Restore above its current neighbours instead of intersecting them.
 item.model.position.set(0,0,0);item.model.rotation.set(0,0,0)
 const bottom=new T.Box3().setFromObject(item.model).min.y
 for(const o of world.values()){
 if(o.drawer!==drawer||Math.hypot(o.item.model.position.x-position.x,o.item.model.position.z-position.z)>=o.item.radius+item.radius)continue
 const top=new T.Box3().setFromObject(o.item.model).max.y-doors[drawer].y
 position.y=Math.max(position.y,top-bottom+.002)
 }
 const o=loose(item,position,drawer);o.fall=true
}
export function replaceLoose(id:string,item:Item){
 const o=world.get(id)
 if(!o||o.item===item)return
 const old=o.item.model
 item.model.visible=true
 item.model.position.copy(old.position)
 item.model.quaternion.copy(old.quaternion)
 old.parent?.add(item.model)
 old.removeFromParent()
 item.home??=o.item.home
 o.item=item
 if(o.drawer>=0)settleStack(o.drawer)
}
export function clearItems(){
 cancelThrow()
 for(const o of world.values())o.item.model.removeFromParent()
 world.clear();for(const item of slots)item?.model.removeFromParent()
 slots.fill(null);select(0)
}
// Station items never enter this map. Keep board slots and intentionally stored
// drawer contents in place, and never touch any of the player's hotbar slots.
export function recallLoose(protectedIds:ReadonlySet<string>,restore:(item:Item)=>void){
 let count=0
 for(const o of [...world.values()]){
 if(o.drawer>=0||o.recalled||(o.item.kind==='supplyBox'||o.item.bulk)||protectedIds.has(o.id))continue
 world.delete(o.id);o.item.model.removeFromParent()
 restore(o.item);count++
 }
 return count
}
export function pickup(id:string,act=false){
 const o=world.get(id)
 if(!o)return ''
 if(!roomFor(o.item))return o.item.bulk?'Alle drei Slots leeren':'Hotbar voll'
 if(act&&give(o.item)){
 world.delete(id)
 if(o.drawer>=0)settleStack(o.drawer)
 }
 return o.item.label+' nehmen'
}
const grid=new Map<string,T.Mesh[]>()
export function indexSurfaces(){
 grid.clear()
 for(const mesh of surfaces){
 if(mesh.userData.station&&!owned(mesh.userData.station as FurnitureId))continue
 mesh.updateMatrixWorld()
 const {min,max}=new T.Box3().setFromObject(mesh)
 for(let x=Math.floor(min.x);x<=max.x;x++)for(let z=Math.floor(min.z);z<=max.z;z++){
 const key=x+','+z
 if(!grid.has(key))grid.set(key,[])
 grid.get(key)!.push(mesh)
 }
 }
}
const down=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
function support(p:T.Vector3){
 down.ray.origin.copy(p);down.ray.origin.y+=.018
 return down.intersectObjects(grid.get(Math.floor(p.x)+','+Math.floor(p.z))??[],false)[0]
}
const normal=new T.Vector3()
function up(hit:T.Intersection){
 return hit.face&&normal.copy(hit.face.normal).transformDirection(hit.object.matrixWorld).y>.56
}
let placeAt:T.Vector3|null=null
const bounds=new T.Box3(),point=new T.Vector3()
export function trace(ray:T.Raycaster){
 let id='',distance=ray.far
 placeAt=null
 for(const [key,o] of world){
 if(o.fall||o.drawer>=0&&doors[o.drawer].t<.5)continue
 const m=o.item.model
 m.getWorldPosition(point)
 if(point.distanceToSquared(ray.ray.origin)>6.25)continue
 if(Math.abs(point.x+3.85)<.40&&Math.abs(point.z+3)<.32&&point.y>.26&&point.y<1.94){
 const cold=doors.find(d=>d.id==='cold')!
 if(!cold.open||cold.t<.85)continue
 }
 bounds.setFromObject(m).expandByScalar(.012)
 if(!ray.ray.intersectBox(bounds,point))continue
 const d=point.distanceTo(ray.ray.origin)
 if(d<distance){distance=d;id=key}
 }
 if(!id&&!equipped())return {id,distance}
 const meshes=new Set<T.Mesh>()
 for(let t=0;t<ray.far+.2;t+=.2){
 ray.ray.at(t,point)
 for(const m of grid.get(Math.floor(point.x)+','+Math.floor(point.z))??[])meshes.add(m)
 }
 if(id){
 for(let i=0;i<doors.length;i++){
 const d=doors[i]
 if(d.travel&&Math.abs(d.x-ray.ray.origin.x)<2.6){
 for(const child of panels[i].children)if(child instanceof T.Mesh&&child.material.visible)meshes.add(child)
 }
 }
 }
 const hit=ray.intersectObjects([...meshes],false)[0]
 if(hit){
 if(hit.distance+.035<distance)id=''
 if(up(hit)&&!(hit.point.x>4.17&&hit.point.x<4.73&&Math.abs(hit.point.z)<.95))placeAt=hit.point
 }
 if(equipped()&&ray.ray.direction.y<-.01){
 for(let t=.05;t<=ray.far;t+=.035){
 const p=ray.ray.at(t,new T.Vector3()),floor=deliveryGround(p.x,p.z)
 if(floor>0&&p.y<=floor){if(!hit||t<hit.distance){p.y=floor;placeAt=p}break}
 }
 }
 return {id,distance}
}
export const canPlace=()=>!!placeAt&&canDropHeld()
export function place(){
 if(!placeAt||!canDropHeld())return
 const item=take()
 if(!item)return
 const p=placeAt.clone(),o=loose(item,p)
 const r=item.radius*.8
 for(const [x,z] of [[r,0],[-r,0],[0,r],[0,-r]]){
 const q=p.clone().add(new T.Vector3(x,0,z))
 if(Math.max(support(q)?.point.y??-10,deliveryGround(q.x,q.z))<p.y-.03){
 o.velocity.set(x*10,.14,z*10);o.fall=true;break
 }
 }
}
const drawers=()=>doors.flatMap((d,i)=>d.travel&&stationAvailable(d.id)&&d.t>.1?[{d,i}]:[])
const shelf=.383
function compartment(i:number,p:T.Vector3,margin=0){
 const d=doors[i],depth=(panel(d).z-p.z)*d.front
 return Math.abs(p.x-d.x)<d.w/2-.05+margin&&depth>.021-margin&&depth<.59+margin
}
// Use the opening, not the solid front, to direct a drop into a drawer.
function drawerAt(ray:T.Ray){
 if(ray.direction.y>=-.01)return
 for(const {d,i} of drawers()){
 const top=d.y+d.h/2,t=(top-ray.origin.y)/ray.direction.y
 if(t<=0||t>2.16||d.t<.55)continue
 const q=ray.at(t,new T.Vector3())
 if(!compartment(i,q,.015)||(q.z-d.z)*d.front<.01)continue
 const p=ray.at((shelf-ray.origin.y)/ray.direction.y,new T.Vector3())
 const z=panel(d).z
 p.z=z-d.front*T.MathUtils.clamp((z-p.z)*d.front,.09,.38)
 p.x=T.MathUtils.clamp(p.x,d.x-d.w/2+.1,d.x+d.w/2-.1)
 return {i,p,top}
 }
}
export function drawerTarget(ray:T.Raycaster){return canDropHeld()&&!!drawerAt(ray.ray)}
function sendToDrawer(item:Item,hit:NonNullable<ReturnType<typeof drawerAt>>){
 const {i,p,top}=hit
 p.y=top+.31
 const o=loose(item,p)
 o.fall=true;o.velocity.y=-.35
 // Once through the rim the body follows the moving drawer in local space.
 capture(o,i)
}
export function storeInDrawer(ray:T.Raycaster){
 if(!canDropHeld())return
 const hit=drawerAt(ray.ray)
 if(hit&&equipped())sendToDrawer(take()!,hit)
}
function capture(o:Loose,i:number){
 const d=doors[i],p=o.item.model.position
 p.x-=d.x;p.y-=d.y;p.z-=panel(d).z
 panels[i].add(o.item.model);o.drawer=i;o.projectile=false
 const long=['tool','meat'].includes(o.item.kind)
 if(long)o.item.model.rotation.y=Math.PI/2
 const r=long?.069:Math.min(o.item.radius,d.w/2-.052)
 const w=d.w/2-.052-r
 p.x=T.MathUtils.clamp(p.x,-w,w)
 const depth=long?.227:r
 p.z=-d.front*T.MathUtils.clamp(-d.front*p.z,.027+depth,.56-depth)
 o.velocity.x=o.velocity.z=0
}
function settleStack(i:number){
 const stack=[...world.values()].filter(o=>o.drawer===i&&!o.fall)
 stack.sort((a,b)=>a.item.model.position.y-b.item.model.position.y)
 for(const o of stack){
 const p=o.item.model.position
 const y=drawerFloor(o)
 if(p.y>y+.004)o.fall=true
 else if(p.y<y)p.y=y
 }
}
function drawerFloor(o:Loose){
 const d=doors[o.drawer],p=o.item.model.position
 let floor=shelf-d.y
 for(const other of world.values()){
 if(other===o||other.drawer!==o.drawer)continue
 const q=other.item.model.position
 if(q.y>=p.y)continue
 if(Math.hypot(q.x-p.x,q.z-p.z)>=other.item.radius+o.item.radius-.012)continue
 const box=new T.Box3().setFromObject(other.item.model)
 floor=Math.max(floor,box.max.y-d.y)
 }
 return floor
}
const throwMeter=document.getElementById('throwMeter')!
const throwFill=document.getElementById('throwFill')!
const holdDelay=160,chargeTime=720,maxThrowSpeed=9.5
let charging:{item:Item,start:number,source:'q'|'mouse'}|null=null
const strength=(elapsed:number)=>{
 const phase=Math.max(0,elapsed-holdDelay)/chargeTime%2
 return phase<=1?phase:2-phase
}
export function cancelThrow(){
 charging=null;throwMeter.hidden=true
}
export function updateThrow(now:number){
 if(!charging)return
 if(charging.item!==equipped()){cancelThrow();return}
 const elapsed=now-charging.start
 if(elapsed<holdDelay)return
 const power=strength(elapsed)
 throwMeter.hidden=false
 throwFill.style.transform='scaleX('+power+')'
 throwFill.style.backgroundColor='hsl('+Math.round(115*(1-power))+' 78% 53%)'
}
function drop(cam:T.Camera,power=0,charged=false){
 if(!canDropHeld())return
 const item=take()
 if(!item)return
 const dir=cam.getWorldDirection(new T.Vector3())
 if(item.bulk&&!charged){dir.y=0;dir.normalize();const p=cam.position.clone().addScaledVector(dir,.90);p.y=Math.max(0,deliveryGround(p.x,p.z));loose(item,p).fall=true;return}
 const hit=charged?null:drawerAt(new T.Ray(cam.position,dir))
 if(hit){sendToDrawer(item,hit);return}
 const start=cam.position.clone().addScaledVector(dir,item.bulk?.42:.18)
 if(item.bulk)start.y-=.40
 if(start.x>4.33&&cam.position.x<4.33&&Math.abs(start.z)<.94)start.x=4.32
 const o=loose(item,start)
 o.velocity.copy(dir).multiplyScalar(T.MathUtils.lerp(1.45,item.bulk?7:maxThrowSpeed,power));o.fall=true;o.projectile=charged
}
export function beginThrow(source:'q'|'mouse'){
 if(!canDropHeld())return
 const item=equipped()
 if(item&&!charging)charging={item,start:performance.now(),source}
}
export function finishThrow(source:'q'|'mouse',cam:T.Camera,onClick?:()=>void){
 if(!charging||charging.source!==source)return
 const {item,start}=charging,elapsed=performance.now()-start
 cancelThrow()
 if(equipped()!==item)return
 if(elapsed<holdDelay&&onClick){onClick();return}
 drop(cam,strength(elapsed),elapsed>=holdDelay)
}
export function hotkey(key:string,cam:T.Camera){
 if(key==='KeyQ'){beginThrow('q');return}
 if(key==='ReleaseQ'){finishThrow('q',cam);return}
 if(bulkHeld())return
 cancelThrow()
 if(key.startsWith('Digit')){
 const i=Number(key.slice(-1))-1
 select(active===i?-1:i)
 }else select(active<0?(key==='next'?0:2):(active+(key==='next'?1:2))%3)
}
function land(o:Loose,floor:number){
 const m=o.item.model,v=o.velocity
 m.position.y=floor
 const speed=-v.y
 if(speed>1.3){
 v.y=speed*(o.item.kind==='paper'?.04:.18)
 v.x*=.52;v.z*=.52
 m.rotation.x*=.32;m.rotation.z*=.32
 return
 }
 v.y=0
 if(Math.hypot(v.x,v.z)>.1){
 v.x*=.94;v.z*=.94
 m.rotation.x*=.6;m.rotation.z*=.6
 return
 }
 v.set(0,0,0);m.rotation.set(0,o.drawer>=0?m.rotation.y:0,0);o.fall=false;o.projectile=false
}
// The front, sides, back and bottom move together. Expand each wall by
// the item's footprint before sweeping its origin through a physics step.
const drawerWalls=new Map<number,T.Box3[]>()
function wallsOf(i:number){
 let boxes=drawerWalls.get(i)
 if(!boxes){
 boxes=[]
 for(const m of panels[i].children){
 if(!(m instanceof T.Mesh)||!m.material.visible||m.geometry.type!=='BoxGeometry')continue
 m.updateMatrix();m.geometry.computeBoundingBox()
 boxes.push(m.geometry.boundingBox!.clone().applyMatrix4(m.matrix))
 }
 drawerWalls.set(i,boxes)
 }
 return boxes
}
const wall=new T.Box3(),local=new T.Vector3(),push=new T.Vector3()
function collideDrawers(o:Loose,step:number){
 const pos=o.item.model.position,v=o.velocity
 const long=o.item.kind==='tool'||o.item.kind==='meat'
 const rx=long?.227:o.item.radius,rz=long?.066:o.item.radius
 const height=long?.062:o.item.kind==='jar'?.17:.065
 if(pos.y>1.02)return
 for(let i=0;i<doors.length;i++){
 const d=doors[i]
 if(!d.travel||!stationAvailable(d.id)||Math.abs(pos.x-d.x)>d.w/2+rx+.04)continue
 const z=panel(d).z
 if(Math.abs(pos.z-z)>.64+rz)continue
 for(const box of wallsOf(i)){
 wall.copy(box)
 wall.min.x-=rx;wall.max.x+=rx;wall.min.z-=rz;wall.max.z+=rz
 wall.min.y-=height
 local.set(pos.x-d.x,pos.y-d.y,pos.z-z)
 const next=push.copy(local).addScaledVector(v,step)
 if(!wall.containsPoint(next))continue
 let axis:'x'|'y'|'z'='z',offset=Infinity
 for(const k of ['z','x','y'] as const){
 const delta=next[k]<(wall.min[k]+wall.max[k])*.5?wall.min[k]-next[k]:wall.max[k]-next[k]
 if(Math.abs(delta)<Math.abs(offset)){offset=delta;axis=k}
 }
 const sign=Math.sign(offset)||1
 pos[axis]+=offset-v[axis]*step+sign*.001
 if(sign*v[axis]<0)v[axis]*=-.18
 if(axis==='y'&&sign>0&&Math.abs(v.y)<.2){v.y=0;pos.y=wall.max.y+d.y+.001}
 o.fall=true
 }
 }
}
type ProjectileImpact=(item:Item,id:string,from:T.Vector3,to:T.Vector3,landing:boolean)=>boolean
const projectileRay=new T.Raycaster()
const projectileFrom=new T.Vector3(),projectileTo=new T.Vector3()
function hitsDoor(from:T.Vector3,to:T.Vector3){
 const direction=projectileRay.ray.direction.copy(to).sub(from)
 projectileRay.far=direction.length();if(!projectileRay.far)return false
 direction.normalize();projectileRay.ray.origin.copy(from)
 return projectileRay.intersectObjects(targets.filter(target=>['back','store','hatch'].includes(target.userData.id)),false).length>0
}
export function physics(dt:number,impact?:ProjectileImpact){
 for(const o of world.values()){
 if(!o.fall&&o.drawer<0)collideDrawers(o,0)
 if(!o.fall)continue
 const m=o.item.model,p=m.position,v=o.velocity
 for(let t=Math.min(dt,.2);t>0&&o.fall;){
 // Fast throws need smaller collision steps to avoid skipping thin walls.
 const step=Math.min(t,.01,.025/Math.max(1,v.length()))
 t-=step
 if(o.drawer>=0){
 const floor=drawerFloor(o)
 v.y-=9.81*step;p.y+=v.y*step
 if(p.y<=floor&&v.y<0)land(o,floor)
 continue
 }
 if(o.projectile)projectileFrom.copy(p)
 const ahead=point.copy(p).addScaledVector(v,step)
 for(const mesh of grid.get(Math.floor(ahead.x)+','+Math.floor(ahead.z))??[]){
 if(mesh.geometry.type!=='BoxGeometry')continue
 bounds.setFromObject(mesh)
 if(ahead.y>bounds.min.y&&ahead.y<bounds.max.y&&bounds.containsPoint(ahead)&&!bounds.containsPoint(p)){
 if(p.y>=bounds.max.y-.001)continue
 if(o.projectile&&o.item.kind==='knife')o.projectile=false
 v.x*=-.23;v.z*=-.23;break
 }
 }
 if(o.projectile&&(o.item.bulk||o.item.kind==='knife')){
 projectileTo.copy(p).addScaledVector(v,step)
 if(hitsDoor(projectileFrom,projectileTo)){v.x*=-.23;v.z*=-.23;if(o.item.kind==='knife')o.projectile=false}
 }
 collideDrawers(o,step)
 p.x+=v.x*step;p.z+=v.z*step
 const floor=Math.max(support(p)?.point.y??0,deliveryGround(p.x,p.z))
 const prev=p.y
 v.y-=9.81*step;p.y+=v.y*step
 if(o.item.bulk){m.rotation.z+=step*v.x*.5;m.rotation.x-=step*v.z*.5}else{m.rotation.z+=step*v.x*3;m.rotation.x-=step*v.z*3}
 if(o.projectile&&o.item.kind==='knife'&&impact?.(o.item,o.id,projectileFrom,p,false)){o.projectile=false;v.set(0,.12,0)}
 for(const {d,i} of drawers()){
 const top=d.y+d.h/2
 if(prev>=top&&p.y<=top&&compartment(i,p)&&d.t>.55&&(p.z-d.z)*d.front>.025){
 capture(o,i);break
 }
 }
 if(o.drawer<0&&p.y<=floor&&v.y<0){
 if(o.projectile&&o.item.bulk&&impact?.(o.item,o.id,projectileFrom,p,true))break
 if(o.item.kind==='knife')o.projectile=false
 land(o,floor)
 }
 }
 }
}

