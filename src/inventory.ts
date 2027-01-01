import {lookThrowMomentum} from './throw-motion'
import {requestRecallTutorial} from './secondary-tutorials'
import {humanJoints} from './usta'
import {tr} from './i18n'
import * as T from 'three'
import {scene,surfaces,collisionGroups} from './art'
import {panels} from './environment'
import {owned,stationAvailable,type FurnitureId} from './progression'
import {player,doors,panel,deliveryGround} from './world'
import {handoff} from './layout'

export class Item{
 model=new T.Group()
 radius=.14
 bulk=false
 variant=0
 png=''
 home?:{position:T.Vector3,drawer:number}
 constructor(public kind:string,public label:string){}
}
const slots:(Item|null)[]=[null,null,null]
let active=0
export const equipped=()=>slots[active]??null
export const canDropHeld=()=>!!equipped()&&equipped()?.kind!=='shopKey'
export const carries=(kind:string)=>slots.some(item=>item?.kind===kind)
export type Loadout={slots:(Item|null)[],active:number}
export const emptyLoadout=():Loadout=>({slots:[null,null,null],active:0})
export const getLoadout=():Loadout=>({slots:[...slots],active})
export function setLoadout(loadout:Loadout){
 equipped()?.model.removeFromParent()
 slots.splice(0,slots.length,...loadout.slots)
 select(loadout.active)
}
const free=()=>active>=0&&!slots[active]?active:slots.indexOf(null)
export const space=()=>free()>=0
export const roomFor=(item:Item)=>item.bulk?slots.every(s=>!s):space()
export const bulkHeld=()=>equipped()?.bulk===true
const cells=slots.map((_,i)=>{
 const cell=document.createElement('div'),image=new Image(),key=document.createElement('small'),caption=document.createElement('bdi')
 key.textContent=String(i+1);image.hidden=true;cell.append(image,key,caption);document.querySelector('#belt')!.append(cell)
 return {cell,image,caption}
})
function select(i:number){
 equipped()?.model.removeFromParent()
 active=i
 const held=equipped()
 if(held)scene.add(held.model)
 cells.forEach(({cell},j)=>cell.classList.toggle('on',i===j))
}
export function giveInFreeSlot(item:Item){
 const previous=active
 if(!give(item))return false
 if(slots[previous])select(previous)
 return true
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
 model.visible=true
 model.position.set(0,0,0);model.rotation.set(0,0,0)
 const box=new T.Box3().setFromObject(model)
 model.position.sub(box.getCenter(new T.Vector3()))
 iconScene.add(model)
 lens.position.set(front?0:.66,front?.66:(item.kind==='friesPlate'||item.kind==='burntFries')?3.2:item.kind==='meal'?2.45:1.23,1.8);lens.lookAt(0,0,0)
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
 const {image:img,caption}=cells[i]
 cellBulk(i,item?.bulk===true)
 const name=item&&(item.bulk?i===1:i===active)?tr(item.label):''
 if(caption.textContent!==name)caption.textContent=name
 if(!item){if(!img.hidden){img.hidden=true;img.removeAttribute('src')}return}
 if(!item.png)item.png=thumbnail(renderer,item)
 if(img.getAttribute('src')!==item.png){img.src=item.png;img.hidden=false}
 const label=tr(item.label);if(img.alt!==label)img.alt=label
 })
}

type Loose={spin?:T.Vector3,id:string,item:Item,velocity:T.Vector3,fall:boolean,drawer:number,recalled?:boolean,projectile?:boolean,settled?:boolean}
const world=new Map<string,Loose>()
let next=0
export function loose(item:Item,p:T.Vector3,drawer=-1){
 const id='loose'+next++
 const m=item.model
 if(drawer>=0&&!item.home)item.home={position:p.clone(),drawer}
 m.position.copy(p)
 // The serving edge is local +Z, including plates prepared after placement.
 const food=item.kind==='meal'||item.kind==='plate'||item.kind==='paper'
 m.rotation.set(0,food?player.yaw:0,0)
 ;(drawer<0?scene:panels[drawer]).add(m)
 measure(item)
 world.set(id,{id,item,velocity:new T.Vector3(),fall:false,drawer})
 return world.get(id)!
}
export const looseItem=(id:string)=>world.get(id)?.item
export const looseId=(item:Item)=>[...world.values()].find(o=>o.item===item)?.id
export function emptyContainer(x:number,z:number,top:number,onRemove:(item:Item)=>void){
 for(const o of [...world.values()]){
  if(o.drawer>=0)continue
  const center=shapeAt(o.item).getCenter(worldBox.min).add(o.item.model.position)
  if(Math.abs(center.x-x)<.94&&Math.abs(center.z-z)<.46&&center.y>.1&&center.y<top){removeLoose(o.id);onRemove(o.item)}
 }
}
export function removeLoose(id:string){const o=world.get(id);if(o){o.item.model.removeFromParent();world.delete(id)}return o?.item}
export function* flyingFurniture(){
 for(const o of world.values()){
  if(o.projectile&&o.fall&&o.item.kind==='furniturePackage')yield o.item
 }
}
export const looseItems=()=>[...world.values()].map(o=>o.item)
export type SavedPosition=[number,number,number]
type SavedLoose<S>={id:string,item:S,p:SavedPosition,r:SavedPosition,v:SavedPosition,drawer:number,fall:boolean,recalled?:boolean,projectile?:boolean,settled?:boolean}
export type InventorySnapshot<S>={active:number,slots:(S|null)[],world:SavedLoose<S>[]}
export function inventorySnapshot<S>(encode:(item:Item)=>S):InventorySnapshot<S>{
 return {active,slots:slots.map((it,i)=>it&&(!it.bulk||i===0)?encode(it):null),
 world:[...world.values()].map(o=>({id:o.id,item:encode(o.item),p:o.item.model.position.toArray(),r:[o.item.model.rotation.x,o.item.model.rotation.y,o.item.model.rotation.z],v:o.velocity.toArray(),drawer:o.drawer,fall:o.fall,recalled:o.recalled,projectile:o.projectile,settled:o.settled}))}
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
 it.model.rotation.set(...saved.r);o.velocity.set(...saved.v);o.fall=saved.fall;o.recalled=saved.recalled;o.projectile=saved.projectile;o.settled=saved.settled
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
 measure(item)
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
// Yard fences, rear boundary, street side and inaccessible roof surfaces.
export function itemOutOfBounds(p:{x:number;y:number;z:number},settled=false){
 const driveway=p.x>=-14&&p.x<=-6&&p.z>=9.5&&p.z<=14.5
 return p.y< -2||p.z>16.5||p.z< -8.65||Math.abs(p.x)>18||
  Math.abs(p.x)>6.3&&p.z> -7.9&&p.z<16.5&&!driveway||settled&&p.y>3.1
}
export function recallLoose(protectedIds:ReadonlySet<string>,restore:(item:Item)=>void){
 let count=0
 for(const o of [...world.values()]){
 if(o.drawer>=0||o.recalled||((o.item.kind==='supplyBox'||o.item.bulk)&&!itemOutOfBounds(o.item.model.position,!!o.settled))||protectedIds.has(o.id))continue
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
type Collider={mesh:T.Mesh,box:T.Box3}
const grid=new Map<string,Collider[]>()
const movingGrid=new Map<string,Collider[]>()
function addToGrid(index:Map<string,Collider[]>,collider:Collider){
 const {min,max}=collider.box
 for(let x=Math.floor(min.x);x<=Math.floor(max.x);x++)for(let z=Math.floor(min.z);z<=Math.floor(max.z);z++){
  const key=x+','+z
  let cell=index.get(key)
  if(!cell){cell=[];index.set(key,cell)}
  cell.push(collider)
 }
}
const localShape=new T.Box3()
const shapeMatrix=new T.Matrix4()
const bodyShapes=new WeakMap<Item,T.Box3>()
export function invalidateItemShape(item:Item){bodyShapes.delete(item)}
export function itemLocalBounds(item:Item){return bodyShapes.get(item)??measure(item)}
// Use the rendered geometry, including instanced meat rings and composite models.
function measure(item:Item){
 item.model.updateMatrixWorld(true)
 const inverse=item.model.matrixWorld.clone().invert(),box=new T.Box3()
 item.model.traverseVisible(object=>{
  if(!(object instanceof T.Mesh)||object.geometry.type==='PlaneGeometry')return
  if(object instanceof T.InstancedMesh){object.computeBoundingBox();localShape.copy(object.boundingBox!)}
  else{object.geometry.computeBoundingBox();localShape.copy(object.geometry.boundingBox!)}
  box.union(localShape.applyMatrix4(shapeMatrix.multiplyMatrices(inverse,object.matrixWorld)))
 })
 if(box.isEmpty())box.setFromCenterAndSize(new T.Vector3(),new T.Vector3(item.radius*2,.05,item.radius*2))
 bodyShapes.set(item,box);return box
}
const discs=new Set(['plate','dirtyPlate','raw','toast','burnt','burntFries'])
const cylinders=new Set([...discs,'ayran','water','cola','replacementSpit'])
const profileCenter=new T.Vector3(),halfSize=new T.Vector3(),extent=new T.Vector3()
const profileMatrix=new T.Matrix4(),origin=new T.Vector3()

// Project each elliptical cylinder onto the world axes without rotating its enclosing cube.
function cylinderBounds(item:Item,local:T.Box3){
 const m=item.model
 profileMatrix.compose(origin,m.quaternion,m.scale)
 local.getCenter(profileCenter).applyMatrix4(profileMatrix)
 local.getSize(halfSize).multiplyScalar(.5)
 const a=profileMatrix.elements
 for(let i=0;i<3;i++){
  extent.setComponent(i,Math.hypot(a[i]*halfSize.x,a[i+8]*halfSize.z)+Math.abs(a[i+4])*halfSize.y)
 }
 bodyBox.min.copy(profileCenter).sub(extent)
 bodyBox.max.copy(profileCenter).add(extent)
 return bodyBox
}
const bodyBox=new T.Box3()
function shapeAt(item:Item){
 const model=item.model
 if(cylinders.has(item.kind))return cylinderBounds(item,bodyShapes.get(item)??measure(item))
 return bodyBox.copy(bodyShapes.get(item)??measure(item)).applyMatrix4(shapeMatrix.compose(new T.Vector3(),model.quaternion,model.scale))
}
function dropStart(item:Item,cam:T.Camera,dir:T.Vector3){
 const initial=cam.position.clone()
 const shape=shapeAt(item).clone()
 const offset=item.bulk?.46:item.kind==='replacementSpit'?.42:.24
 if(item.bulk||item.kind==='replacementSpit')initial.y-=.38
 const end=initial.clone().addScaledVector(dir,offset)
 const delta=end.clone().sub(initial)
 // Sweep the release point so even the front edge of a large parcel cannot
 // spawn on the far side of a wall when standing directly against it.
 const ray=new T.Ray(initial,delta.clone().normalize()),distance=delta.length()
 const hit=new T.Vector3(),expanded=new T.Box3()
 let travel=distance
 for(const {box} of nearby(Math.min(initial.x,end.x)+shape.min.x,Math.max(initial.x,end.x)+shape.max.x,Math.min(initial.z,end.z)+shape.min.z,Math.max(initial.z,end.z)+shape.max.z)){
  expanded.min.copy(box.min).sub(shape.max);expanded.max.copy(box.max).sub(shape.min)
  if(expanded.containsPoint(initial))continue
  if(ray.intersectBox(expanded,hit))travel=Math.min(travel,initial.distanceTo(hit)-.005)
 }
 const release=ray.at(Math.max(0,travel),new T.Vector3())
 // If the player is closer to a solid surface than the held object's width,
 // keep the entire release volume on the player's side.
 for(const {box} of nearby(release.x+shape.min.x,release.x+shape.max.x,release.z+shape.min.z,release.z+shape.max.z)){
  expanded.min.copy(box.min).sub(shape.max);expanded.max.copy(box.max).sub(shape.min)
  if(!expanded.containsPoint(release))continue
  for(const axis of ['x','z','y'] as const){
   if(initial[axis]<box.min[axis]){release[axis]=expanded.min[axis]-.003;break}
   if(initial[axis]>box.max[axis]){release[axis]=expanded.max[axis]+.003;break}
  }
 }
 return release
}
function visibleMesh(mesh:T.Mesh){
 if(Array.isArray(mesh.material)||!mesh.material.visible||mesh.geometry.type==='PlaneGeometry')return false
 for(let obj:T.Object3D|null=mesh;obj;obj=obj.parent)if(!obj.visible)return false
 return true
}
let movingElapsed=1
function refreshMoving(extra:readonly T.Object3D[]=[]){
 movingGrid.clear()
 for(const group of [...collisionGroups,...extra]){
  const i=panels.indexOf(group as T.Group)
  if(i>=0&&!stationAvailable(doors[i].id))continue
  if(!group.visible)continue
  if(i>=0){const d=doors[i],a=panel(d);group.position.set(a.x,d.y,a.z);group.rotation.y=a.angle}
  group.updateWorldMatrix(true,true)
  group.traverseVisible(object=>{
   if(!(object instanceof T.Mesh)||!visibleMesh(object))return
   if(object instanceof T.InstancedMesh&&object.count===0)return
   // Items attached to drawers are handled by their own physics.
   if(i>=0&&object.parent!==group)return
   // Instanced meat rings are represented by their world-space bounds.
   const box=new T.Box3()
   if(object instanceof T.InstancedMesh){if(!object.boundingBox)object.computeBoundingBox();box.copy(object.boundingBox!)}
   else{if(!object.geometry.boundingBox)object.geometry.computeBoundingBox();box.copy(object.geometry.boundingBox!)}
   const collider={mesh:object,box:box.applyMatrix4(object.matrixWorld)}
   addToGrid(movingGrid,collider)
  })
 }
}
const surfaceBounds=new WeakMap<T.Mesh,Collider>()
const indexedSurfaces=new Set<T.Mesh>()
export function indexSurfaces(){
 const enabled=new Set<T.Mesh>()
 for(const mesh of surfaces){
  let collider=surfaceBounds.get(mesh)
  if(!collider){
   mesh.updateMatrixWorld()
   collider={mesh,box:new T.Box3().setFromObject(mesh)}
   surfaceBounds.set(mesh,collider)
  }
  if(!mesh.userData.station||owned(mesh.userData.station as FurnitureId))enabled.add(mesh)
 }
 // Most installs only add a station. Rebuild the grid when a reset removes one.
 if([...indexedSurfaces].some(mesh=>!enabled.has(mesh))){
  grid.clear();indexedSurfaces.clear()
 }
 for(const mesh of enabled)if(!indexedSurfaces.has(mesh)){
  addToGrid(grid,surfaceBounds.get(mesh)!)
  indexedSurfaces.add(mesh)
 }
 refreshMoving();movingElapsed=0
}
function nearby(minX:number,maxX:number,minZ:number,maxZ:number){
 const found=new Set<Collider>()
 for(let x=Math.floor(minX);x<=Math.floor(maxX);x++)for(let z=Math.floor(minZ);z<=Math.floor(maxZ);z++){
  for(const collider of grid.get(x+','+z)??[])found.add(collider)
  for(const collider of movingGrid.get(x+','+z)??[])found.add(collider)
 }
 return found
}
const normal=new T.Vector3()
function up(hit:T.Intersection){
 return hit.face&&normal.copy(hit.face.normal).transformDirection(hit.object.matrixWorld).y>.56
}
let placeAt:T.Vector3|null=null
const bounds=new T.Box3(),point=new T.Vector3()
const handoffBounds=new T.Box3(
 new T.Vector3(handoff.left-.03,handoff.top-.06,handoff.z-handoff.depth/2-.02),
 new T.Vector3(handoff.right+.03,handoff.top+.41,handoff.z+handoff.depth/2+.02)
)
const handoffRay=new T.Raycaster()
const canPass=(item:Item|null)=>item?.kind==='plate'||item?.kind==='dirtyPlate'||item?.kind==='meal'
function crossesHandoff(ray:T.Ray){
 if(Math.abs(ray.direction.z)<.001)return false
 const distance=(handoff.wallZ-ray.origin.z)/ray.direction.z
 if(distance<0||distance>handoff.reach)return false
 const x=ray.origin.x+distance*ray.direction.x,y=ray.origin.y+distance*ray.direction.y
 return x>handoff.left+.025&&x<handoff.right-.025&&y>handoff.top&&y<handoff.lintel-.026
}
export function trace(ray:T.Raycaster,allowHandoffReach=false,checkObstruction=false){
 const throughOpening=allowHandoffReach&&crossesHandoff(ray.ray)
 const towardsShelf=allowHandoffReach&&ray.ray.intersectsBox(handoffBounds)
 const reach=throughOpening||towardsShelf?handoff.reach:ray.far
 let id='',distance=reach
 placeAt=null
 for(const [key,o] of world){
 if((o.fall&&o.velocity.lengthSq()>.12)||(o.drawer>=0&&doors[o.drawer].t<.5))continue
 const m=o.item.model
 m.getWorldPosition(point)
 if(point.distanceToSquared(ray.ray.origin)>(reach+.45)**2)continue
 const beyondOpening=throughOpening&&point.y>=.88&&Math.abs(point.z-handoff.wallZ)<1&&
  (point.z-handoff.wallZ)*(ray.ray.origin.z-handoff.wallZ)<0
 const plateReach=o.drawer<0&&canPass(o.item)&&(beyondOpening||towardsShelf&&handoffBounds.containsPoint(point))
 if(Math.abs(point.x+3.85)<.40&&Math.abs(point.z-4)<.32&&point.y>.26&&point.y<1.94){
 const cold=doors.find(d=>d.id==='cold')!
 if(!cold.open||cold.t<.85)continue
 }
 bounds.copy(bodyShapes.get(o.item)??measure(o.item)).applyMatrix4(m.matrixWorld).expandByScalar(.012)
 if(!ray.ray.intersectBox(bounds,point))continue
 const d=point.distanceTo(ray.ray.origin)
 if(d<distance&&(d<=ray.far||plateReach)){distance=d;id=key}
 }
 if(!id&&!equipped()&&!throughOpening&&!checkObstruction)return {id,distance,throughOpening,obstruction:Infinity}
 const meshes=new Set<T.Mesh>()
 const end=ray.ray.at(reach,new T.Vector3()),origin=ray.ray.origin
 for(const collider of nearby(Math.min(end.x,origin.x),Math.max(end.x,origin.x),Math.min(end.z,origin.z),Math.max(end.z,origin.z)))meshes.add(collider.mesh)
 handoffRay.ray.copy(ray.ray);handoffRay.near=ray.near;handoffRay.far=reach
 const hit=handoffRay.intersectObjects([...meshes],false)[0]
 if(hit){
 if(hit.distance+.035<distance)id=''
 if(up(hit)){
  const normalSurface=hit.distance<=ray.far&&!(hit.point.x>2.2&&hit.point.z>-.32&&hit.point.z<.7)
  const extendedShelf=towardsShelf&&hit.object.userData.handoffShelf&&canPass(equipped())
  if(normalSurface||extendedShelf)placeAt=hit.point
 }
 }
 if(equipped()&&ray.ray.direction.y<-.01){
 for(let t=.05;t<=ray.far;t+=.035){
 const p=ray.ray.at(t,new T.Vector3()),floor=deliveryGround(p.x,p.z)
 if(floor>0&&p.y<=floor){if(!hit||t<hit.distance){p.y=floor;placeAt=p}break}
 }
 }
 return {id,distance,throughOpening,obstruction:hit?.distance??Infinity}
}
export const canPlace=()=>!!placeAt&&canDropHeld()
export function place(){
 if(!placeAt||!canDropHeld())return
 const item=take()
 if(!item)return
 const p=placeAt.clone(),o=loose(item,p)
 p.y-=shapeAt(item).min.y
 o.item.model.position.copy(p);o.fall=true
}
const drawers=()=>doors.flatMap((d,i)=>d.travel&&stationAvailable(d.id)&&d.t>.1?[{d,i}]:[])
const shelf=.383
function compartment(i:number,p:T.Vector3,margin=0){
 const d=doors[i],depth=(panel(d).z-p.z)*d.front
 return Math.abs(p.x-d.x)<d.w/2-.05+margin&&depth>.021-margin&&depth<.59+margin
}
// Use the opening, not the solid front, to direct a drop into a drawer.
function drawerAt(ray:T.Ray){
 const held=equipped()
 if(!held)return
 if(ray.direction.y>=-.01)return
 for(const {d,i} of drawers()){
 const top=d.y+d.h/2,t=(top-ray.origin.y)/ray.direction.y
 if(t<=0||t>2.16||d.t<.55)continue
 if(!fitsDrawer(held,d))continue
 const q=ray.at(t,new T.Vector3())
 if(!compartment(i,q,.015)||(q.z-d.z)*d.front<.01)continue
 const p=ray.at((shelf-ray.origin.y)/ray.direction.y,new T.Vector3())
 const z=panel(d).z
 p.z=z-d.front*T.MathUtils.clamp((z-p.z)*d.front,.09,.38)
 p.x=T.MathUtils.clamp(p.x,d.x-d.w/2+.1,d.x+d.w/2-.1)
 return {i,p,top}
 }
}
function fitsDrawer(item:Item,d:typeof doors[number]){
 const box=bodyShapes.get(item)??measure(item),size=box.getSize(new T.Vector3())
 if(['tool','meat','knife'].includes(item.kind)){const x=size.x;size.x=size.z;size.z=x}
 return size.x<=d.w-.095&&size.z<=.54&&size.y<=d.h-.03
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
 o.item.model.rotation.set(0,['tool','meat','knife'].includes(o.item.kind)?Math.PI/2:0,0)
 const box=shapeAt(o.item)
 const minX=-d.w/2+.052-box.min.x,maxX=d.w/2-.052-box.max.x
 p.x=minX<=maxX?T.MathUtils.clamp(p.x,minX,maxX):0
 const minZ=.027+(d.front>0?box.max.z:-box.min.z),maxZ=.56+(d.front>0?box.min.z:-box.max.z)
 p.z=-d.front*(minZ<=maxZ?T.MathUtils.clamp(-d.front*p.z,minZ,maxZ):.29)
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
 const shape=shapeAt(o.item).clone()
 let floor=shelf-d.y-shape.min.y
 for(const other of world.values()){
 if(other===o||other.drawer!==o.drawer)continue
 const q=other.item.model.position
 if(q.y>=p.y)continue
 const box=shapeAt(other.item)
 if(q.x+box.max.x<=p.x+shape.min.x||q.x+box.min.x>=p.x+shape.max.x||q.z+box.max.z<=p.z+shape.min.z||q.z+box.min.z>=p.z+shape.max.z)continue
 floor=Math.max(floor,q.y+box.max.y-shape.min.y)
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
export function drop(cam:T.Camera,power=0,charged=false){
 if(!canDropHeld())return
 const dir=cam.getWorldDirection(new T.Vector3())
 const hit=charged?null:drawerAt(new T.Ray(cam.position,dir))
 const item=take()
 if(!item)return
 if(hit){sendToDrawer(item,hit);return}
 item.model.rotation.set(0,0,0)
 const start=dropStart(item,cam,dir)
 const o=loose(item,start)
 const max=item.bulk?12:item.kind==='supplyBox'?14:item.kind==='replacementSpit'?11:maxThrowSpeed
 o.velocity.copy(dir).multiplyScalar(charged?T.MathUtils.lerp(1.45,max,power):item.bulk?.7:1.15)
 if(charged)o.velocity.y+=.75*power
 const motion=lookThrowMomentum(cam.getWorldQuaternion(new T.Quaternion()))
 o.velocity.add(new T.Vector3(player.vx,player.vy,player.vz).clampLength(0,9))
 o.velocity.add(motion.velocity)
 const turn=discs.has(item.kind)?.75:item.bulk?.4:item.kind==='replacementSpit'?.8:item.kind==='knife'?.18:1.55
 const flick=motion.angular.lengthSq()>.04
 o.spin=new T.Vector3(dir.z,0,-dir.x).multiplyScalar((charged?T.MathUtils.lerp(1.45,max,power):1.15)*turn*(flick?.15:1))
 o.spin.addScaledVector(motion.angular,item.bulk?.7:1).clampLength(0,22)
 o.fall=true;o.projectile=charged||item.kind==='furniturePackage'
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
function land(o:Loose,floor:number,step:number){
 const m=o.item.model,v=o.velocity
 m.position.y=floor
 const speed=-v.y
 if(speed>1.3){
 v.y=speed*(o.item.kind==='ayran'||o.item.kind==='water'||o.item.kind==='cola'?.30:o.item.kind==='paper'?.04:.15)
 v.x*=.72;v.z*=.72
 return
 }
 v.y=0
 if(Math.hypot(v.x,v.z)>.07){
 const drag=Math.exp(-9*step);v.x*=drag;v.z*=drag
 return
 }
 o.spin=undefined;v.set(0,0,0);o.fall=false;o.projectile=false;o.settled=true
}
type ProjectileImpact=(item:Item,id:string,from:T.Vector3,to:T.Vector3,landing:boolean,bounds?:T.Box3,velocity?:T.Vector3)=>boolean
const projectileFrom=new T.Vector3()
const worldBox=new T.Box3()
const skin=.0015
type Obstacle={box:T.Box3,loose?:Loose}
function obstacles(o:Loose,shape:T.Box3,step:number){
 const p=o.item.model.position,v=o.velocity
 const margin=.06
 const minX=p.x+shape.min.x+Math.min(0,v.x*step)-margin,maxX=p.x+shape.max.x+Math.max(0,v.x*step)+margin
 const minZ=p.z+shape.min.z+Math.min(0,v.z*step)-margin,maxZ=p.z+shape.max.z+Math.max(0,v.z*step)+margin
 const list:Obstacle[]=[...nearby(minX,maxX,minZ,maxZ)]
 for(const other of world.values()){
  if(other===o)continue
  const q=other.drawer>=0?other.item.model.getWorldPosition(new T.Vector3()):other.item.model.position
  // The cheap origin test avoids rebuilding distant item bounds.
  if(Math.abs(q.x-p.x)>2||Math.abs(q.z-p.z)>2||Math.abs(q.y-p.y)>2)continue
  const box=shapeAt(other.item).clone().translate(q)
  if(box.max.x>=minX&&box.min.x<=maxX&&box.max.z>=minZ&&box.min.z<=maxZ)list.push({box,loose:other})
 }
 return list
}
function overlap(a:T.Box3,b:T.Box3,axis:'x'|'y'|'z'){
 return a.max[axis]>b.min[axis]+skin&&a.min[axis]<b.max[axis]-skin
}
function moveHorizontal(o:Loose,shape:T.Box3,axis:'x'|'z',step:number,list:Obstacle[]){
 const p=o.item.model.position,v=o.velocity,side=axis==='x'?'z':'x'
 const old=p[axis],delta=v[axis]*step
 if(!delta)return
 p[axis]+=delta
 let hit:Obstacle|undefined
 let edge=p[axis]
 for(const obstacle of list){
  const b=obstacle.box
  worldBox.copy(shape).translate(p)
  if(!overlap(worldBox,b,'y')||!overlap(worldBox,b,side)||!overlap(worldBox,b,axis))continue
  const boundary=delta>0?b.min[axis]-shape.max[axis]-skin:b.max[axis]-shape.min[axis]+skin
  // Let a body already embedded in something move out without teleporting.
  if(delta>0&&boundary<old-.035||delta<0&&boundary>old+.035)continue
  if(delta>0?boundary<edge:boundary>edge){hit=obstacle;edge=boundary}
 }
 if(hit){
  p[axis]=edge
  if(hit.loose&&hit.loose.drawer<0&&Math.abs(v[axis])>.6){
   const other=hit.loose
   other.velocity[axis]+=v[axis]*.35;other.fall=true
  }
  if(o.spin){
   const torque=axis==='x'?'z':'x'
   o.spin[torque]=T.MathUtils.clamp(o.spin[torque]*.38+(axis==='x'?1:-1)*v[axis]*.55,-12,12)
  }
  v[axis]*=-.19
  if(o.item.kind==='knife')o.projectile=false
 }
}
function pushFromMoving(o:Loose){
 const p=o.item.model.position,shape=shapeAt(o.item).clone()
 worldBox.copy(shape).translate(p)
 for(const obstacle of nearby(worldBox.min.x,worldBox.max.x,worldBox.min.z,worldBox.max.z)){
  if(!panels.includes(obstacle.mesh.parent as T.Group)||!overlap(worldBox,obstacle.box,'x')||!overlap(worldBox,obstacle.box,'y')||!overlap(worldBox,obstacle.box,'z'))continue
  const b=obstacle.box
  // Only moving vertical faces push a resting item. The horizontal rim or
  // supporting surface is handled by the normal support test.
  if(b.max.y-b.min.y<.10)continue
  let axis:'x'|'z'='x',offset=Infinity
  for(const a of ['x','z'] as const){
   const left=b.min[a]-worldBox.max[a],right=b.max[a]-worldBox.min[a]
   const displacement=Math.abs(left)<Math.abs(right)?left:right
   if(Math.abs(displacement)<Math.abs(offset)){axis=a;offset=displacement}
  }
  if(Math.abs(offset)>.08)continue
  p[axis]+=offset+Math.sign(offset)*skin
  o.velocity[axis]=Math.sign(offset)*.35;o.fall=true
  return
 }
}
// Box corners share three local axes. Align the nearest face with the
// floor, or rotate around the support edge when the centre overhangs.
const upAxis=new T.Vector3(0,1,0)
const boxAxes=[new T.Vector3(1,0,0),upAxis,new T.Vector3(0,0,1)]
const faceNormal=new T.Vector3(),axis=new T.Vector3(),pivot=new T.Vector3()
const rotationStep=new T.Quaternion(),oldOrientation=new T.Quaternion()
const bodySpin=new WeakMap<Item,number>()
function tipBody(o:Loose,shape:T.Box3,list:Obstacle[],dx:number,dz:number,dt:number){
 const model=o.item.model,p=model.position
 const overhang=Math.hypot(dx,dz)
 let angle=0
 if(overhang>.002){
  axis.set(dz,0,-dx).normalize()
  angle=Math.PI/2
 }else{
  // A thin disc cannot stand on its curved rim. Tall cylinders can rest on their side.
  let best=-1
  for(const local of discs.has(o.item.kind)?[upAxis]:boxAxes){
   axis.copy(local).applyQuaternion(model.quaternion)
   if(Math.abs(axis.y)>best){
    best=Math.abs(axis.y)
    faceNormal.copy(axis).multiplyScalar(Math.sign(axis.y))
   }
  }
  angle=Math.acos(Math.min(1,best))
  if(angle<.0001){bodySpin.delete(o.item);return false}
  axis.crossVectors(faceNormal,upAxis).normalize()
 }
 const size=shape.getSize(new T.Vector3())
 const radius=Math.max(.05,Math.hypot(size.x,size.y,size.z)*.5)
 const acceleration=(2.5+9.81*overhang/radius)/radius
 const initial=Math.min(6,Math.abs(o.spin?.dot(axis)??0)+Math.abs(o.velocity.y)*.65)
 const speed=Math.min(10,(bodySpin.get(o.item)??initial)+dt*(acceleration+22))
 o.spin=undefined
 rotationStep.setFromAxisAngle(axis,Math.min(angle,speed*dt))
 oldOrientation.copy(model.quaternion)
 const oldPosition=p.clone()
 const center=shape.getCenter(new T.Vector3()).add(p)
 pivot.set(center.x-dx,p.y+shape.min.y,center.z-dz)
 model.quaternion.premultiply(rotationStep).normalize()
 const rotated=shapeAt(o.item)
 p.copy(center.sub(pivot).applyQuaternion(rotationStep).add(pivot)).sub(rotated.getCenter(new T.Vector3()))
 p.y=Math.max(p.y,-rotated.min.y)
 // Lift the lowest corner only over surfaces already under the body.
 for(const {box} of list){
  worldBox.copy(rotated).translate(p)
  if(box.max.y<=pivot.y+.005&&overlap(worldBox,box,'x')&&overlap(worldBox,box,'z')){
   p.y=Math.max(p.y,box.max.y-rotated.min.y)
  }
 }
 worldBox.copy(rotated).translate(p)
 if(list.some(({box})=>overlap(worldBox,box,'x')&&overlap(worldBox,box,'y')&&overlap(worldBox,box,'z'))){
  model.quaternion.copy(oldOrientation)
  p.copy(oldPosition)
  bodySpin.delete(o.item)
  return false
 }
 // Slide down the tilted face until the trailing edge clears the support.
 if(overhang>.002){
  const slide=Math.min(.012,dt*speed*radius*.55)
  const sx=dx/overhang*slide,sz=dz/overhang*slide
  worldBox.translate(extent.set(sx,0,sz))
  if(!list.some(({box})=>overlap(worldBox,box,'x')&&overlap(worldBox,box,'y')&&overlap(worldBox,box,'z'))){
   p.x+=sx;p.z+=sz
  }
  o.spin=axis.clone().multiplyScalar(speed)
 }
 bodySpin.set(o.item,speed)
 o.velocity.y=0
 o.velocity.x*=Math.exp(-8*dt)
 o.velocity.z*=Math.exp(-8*dt)
 return true
}
function fallFloor(o:Loose,shape:T.Box3,list:Obstacle[],nextY:number){
 const p=o.item.model.position
 const bottom=p.y+shape.min.y,nextBottom=nextY+shape.min.y
 let height=0
 const contacts=new T.Box3()
 // Clip the support to the actual footprint. Keep separate patches for narrow rims.
 const patches:number[]=[]
 const centerX=p.x+(shape.min.x+shape.max.x)*.5,centerZ=p.z+(shape.min.z+shape.max.z)*.5
 const round=cylinders.has(o.item.kind)&&1-2*(o.item.model.quaternion.x**2+o.item.model.quaternion.z**2)>.98
 const contact=(x0:number,x1:number,z0:number,z1:number,y:number)=>{
  if(round){
   const rx=(shape.max.x-shape.min.x)*.5,rz=(shape.max.z-shape.min.z)*.5
   const x=p.x+shape.min.x+rx,z=p.z+shape.min.z+rz
   if(rx>0&&rz>0&&((x-T.MathUtils.clamp(x,x0,x1))/rx)**2+((z-T.MathUtils.clamp(z,z0,z1))/rz)**2>1)return
  }
  if(y>bottom+.015||y<nextBottom-.004||y<height-.004)return
  if(y>height+.004){height=y;contacts.makeEmpty();patches.length=0}
  patches.push(x0,x1,z0,z1)
  contacts.expandByPoint(new T.Vector3(x0,y,z0));contacts.expandByPoint(new T.Vector3(x1,y,z1))
 }
 worldBox.copy(shape).translate(p)
 for(const {box:b} of list){
  if(!overlap(worldBox,b,'x')||!overlap(worldBox,b,'z'))continue
  contact(Math.max(worldBox.min.x,b.min.x),Math.min(worldBox.max.x,b.max.x),Math.max(worldBox.min.z,b.min.z),Math.min(worldBox.max.z,b.max.z),b.max.y)
 }
 const ramp=deliveryGround(p.x,p.z)
 if(ramp>0)contact(p.x,p.x,p.z,p.z,ramp)
 if(nextBottom<=0&&height===0)contact(worldBox.min.x,worldBox.max.x,worldBox.min.z,worldBox.max.z,0)
 if(contacts.isEmpty())return undefined
 // A body balances if its centre of mass lies over its contact region.
 // Otherwise gravity tips/slides it towards the unsupported side.
 const cx=p.x+(shape.min.x+shape.max.x)*.5,cz=p.z+(shape.min.z+shape.max.z)*.5
 let dx=cx-T.MathUtils.clamp(cx,contacts.min.x,contacts.max.x),dz=cz-T.MathUtils.clamp(cz,contacts.min.z,contacts.max.z)
 // Test separating axes through the corners of each contact rectangle.
 if(patches.length>4&&dx===0&&dz===0){
  let gap=0
  for(let i=0;i<patches.length;i+=4){
   for(const x of [patches[i],patches[i+1]])for(const z of [patches[i+2],patches[i+3]]){
    const len=Math.hypot(x-centerX,z-centerZ)
    if(len<.00001)continue
    const nx=(z-centerZ)/len,nz=(centerX-x)/len
    let low=Infinity,high=-Infinity
    for(let j=0;j<patches.length;j+=4){
     const x0=(patches[j]-cx)*nx,x1=(patches[j+1]-cx)*nx
     const z0=(patches[j+2]-cz)*nz,z1=(patches[j+3]-cz)*nz
     low=Math.min(low,Math.min(x0,x1)+Math.min(z0,z1))
     high=Math.max(high,Math.max(x0,x1)+Math.max(z0,z1))
    }
    const distance=Math.max(low,-high)
    if(distance>gap){gap=distance;dx=nx*(low>0?-low:-high);dz=nz*(low>0?-low:-high)}
   }
  }
 }
 return {floor:height-shape.min.y,dx,dz}
}
type BodyPart={point:T.Vector3,radius:number,velocity:T.Vector3}
const people:BodyPart[]=[]
const previousBody=new WeakMap<T.Object3D,T.Vector3>()
const jointPosition=new T.Vector3(),bodyCenter=new T.Vector3(),hitNormal=new T.Vector3()
function samplePeople(dt:number){
 people.length=0
 for(const root of scene.children){
  if(!root.visible)continue
  const body=humanJoints.get(root)
  if(!body||root.name==='Hasan Usta')continue
  root.updateWorldMatrix(true,true)
  const point=root.position.clone()
  const velocity=new T.Vector3()
  const old=previousBody.get(root)
  if(old&&dt>0&&old.distanceToSquared(point)<.64)velocity.subVectors(point,old).multiplyScalar(1/dt).clampLength(0,4)
  previousBody.set(root,point)
  const joint=(node:T.Object3D)=>new T.Vector3().setFromMatrixPosition(node.matrixWorld)
  const add=(point:T.Vector3,radius:number)=>people.push({point,radius,velocity})
  const hip=joint(body.hips),neck=joint(body.head)
  add(neck,.17);add(hip,.20)
  for(const t of [.29,.55,.73])add(hip.clone().lerp(neck,t),.205)
  body.knees.forEach((knee,i)=>{
   const k=joint(knee),foot=joint(body.ankles[i]),elbow=joint(body.elbows[i])
   add(k,.11);add(k.clone().lerp(hip,.5),.135)
   add(foot,.105);add(foot.clone().lerp(k,.5),.11)
   add(elbow,.09);add(joint(body.wrists[i]),.083)
  })
 }
}
function bouncePerson(o:Loose,shape:T.Box3){
 const pos=o.item.model.position,v=o.velocity
 shape.getCenter(bodyCenter).add(pos)
 let depth=0,person:BodyPart|undefined
 for(const part of people){
  const q=part.point
  if(Math.abs(q.x-bodyCenter.x)>1.4||Math.abs(q.z-bodyCenter.z)>1.4)continue
  jointPosition.copy(q).sub(pos).clamp(shape.min,shape.max).add(pos).sub(q)
  const d=jointPosition.length()
  if(d>=part.radius-depth)continue
  depth=part.radius-d;person=part
  if(d>.0001)hitNormal.copy(jointPosition).divideScalar(d)
  else hitNormal.subVectors(bodyCenter,q).normalize()
 }
 if(!person)return
 const inward=v.dot(hitNormal)-person.velocity.dot(hitNormal)
 if(inward>=0)return
 const bounce=o.item.kind==='plate'||o.item.kind==='dirtyPlate'?.29:discs.has(o.item.kind)?.16:.22
 v.addScaledVector(hitNormal,-(1+bounce)*inward)
 if(Math.abs(hitNormal.y)<.65&&inward<-.8)v.y=Math.max(v.y,.12+Math.min(.46,-inward*.05))
 if(o.spin)o.spin.multiplyScalar(.52)
}
export function physics(dt:number,impact?:ProjectileImpact,stationModels:readonly T.Object3D[]=[]){
 if(!world.size&&!canDropHeld())return
 if([...world.values()].some(o=>o.fall))samplePeople(dt)
 else people.length=0
 movingElapsed+=Math.min(dt,.1)
 if(movingElapsed>=1/30){refreshMoving(stationModels);movingElapsed=0}
 for(const o of world.values()){
 if(o.drawer<0&&!o.recalled&&itemOutOfBounds(o.item.model.position,!!o.settled))requestRecallTutorial()
 if(!o.fall&&o.drawer<0)pushFromMoving(o)
 if(!o.fall&&o.settled&&o.drawer<0){
  const shape=shapeAt(o.item).clone(),p=o.item.model.position
  const contact=fallFloor(o,shape,obstacles(o,shape,0),p.y-.025)
  if(!contact||Math.abs(contact.floor-p.y)>.025||Math.hypot(contact.dx,contact.dz)>.002)o.fall=true
 }
 if(!o.fall)continue
 const m=o.item.model,p=m.position,v=o.velocity
 for(let t=Math.min(dt,.5);t>0&&o.fall;){
 // Fast throws need smaller collision steps to avoid skipping thin walls.
 const step=Math.min(t,.012,.035/Math.max(1,v.length()))
 t-=step
 if(o.drawer>=0){
 const floor=drawerFloor(o)
 v.y-=9.81*step;p.y+=v.y*step
 if(p.y<=floor&&v.y<0)land(o,floor,step)
 continue
 }
 if(o.projectile)projectileFrom.copy(p)
 const shape=shapeAt(o.item).clone(),list=obstacles(o,shape,step)
 if((o.item.kind==='trashBag'||o.item.kind==='supplyBox')&&impact?.(o.item,o.id,p,p,false,worldBox.copy(shape).translate(p),v))break
 if(o.projectile&&o.item.kind==='furniturePackage'&&impact?.(o.item,o.id,projectileFrom,p,false,worldBox.copy(shape).translate(p)))break
 if(people.length)bouncePerson(o,shape)
 moveHorizontal(o,shape,'x',step,list);moveHorizontal(o,shape,'z',step,list)
 const prev=p.y
 v.y-=9.81*step
 const nextY=p.y+v.y*step
 const contact=v.y<=0?fallFloor(o,shape,list,nextY):undefined
 if(v.y>0){
  worldBox.copy(shape).translate(p)
  for(const {box:b} of list)if(overlap(worldBox,b,'x')&&overlap(worldBox,b,'z')&&p.y+shape.max.y<=b.min.y+.005&&nextY+shape.max.y>=b.min.y){v.y*=-.22;p.y=b.min.y-shape.max.y-skin;break}
 }
 if(contact)p.y=contact.floor
 else{
  p.y+=v.y*step
  bodySpin.delete(o.item)
  // Keep the pivot near the centre of mass while tumbling through the air.
  const oldCenter=shape.getCenter(new T.Vector3()),previousRotation=m.quaternion.clone()
  const spin=o.spin
  if(spin&&spin.lengthSq()>.0001){
   const speed=spin.length()
   rotationStep.setFromAxisAngle(axis.copy(spin).normalize(),speed*step)
   m.quaternion.premultiply(rotationStep).normalize()
  }
  const rotated=shapeAt(o.item)
  const newCenter=rotated.getCenter(new T.Vector3())
  const correction=oldCenter.sub(newCenter)
  p.add(correction)
  worldBox.copy(rotated).translate(p)
  // Prevent a rotating end from sweeping through a solid wall.
  if(list.some(({box})=>overlap(worldBox,box,'x')&&overlap(worldBox,box,'y')&&overlap(worldBox,box,'z'))){
   p.sub(correction);m.quaternion.copy(previousRotation);spin?.multiplyScalar(-.28)
  }
  // Rotation can move a corner below the contact surface, so clamp on the
  // next step before it enters the floor or a shelf.
  const currentShape=shapeAt(o.item)
  const rotationFloor=v.y<=0?fallFloor(o,currentShape,list,p.y):undefined
  if(rotationFloor){p.y=rotationFloor.floor}
  if(p.y+currentShape.min.y<0&&prev+shape.min.y>=0){
   p.y=-currentShape.min.y
   if(o.projectile&&o.item.bulk&&impact?.(o.item,o.id,projectileFrom,p,true,worldBox.copy(shapeAt(o.item)).translate(p)))break
   if(!tipBody(o,currentShape,list,0,0,step))land(o,p.y,step)
  }
 }
 if(o.projectile&&['knife','tool','meat'].includes(o.item.kind)&&impact?.(o.item,o.id,projectileFrom,p,false)){o.projectile=false;v.set(0,.12,0)}

 for(const {d,i} of drawers()){
 const top=d.y+d.h/2
 if(prev+shape.min.y>=top&&p.y+shape.min.y<=top&&compartment(i,p)&&d.t>.55&&(p.z-d.z)*d.front>.025&&fitsDrawer(o.item,d)){
 capture(o,i);break
 }
 }
 if(o.drawer<0&&contact){
 if(o.projectile&&o.item.bulk&&impact?.(o.item,o.id,projectileFrom,p,true,worldBox.copy(shapeAt(o.item)).translate(p)))break
 if(o.item.kind==='knife')o.projectile=false
 if(tipBody(o,shape,list,contact.dx,contact.dz,step))continue
 if(Math.hypot(contact.dx,contact.dz)>.012){
  v.y=0;v.x+=contact.dx*24*step;v.z+=contact.dz*24*step
  const drag=Math.exp(-2*step);v.x*=drag;v.z*=drag
 }else land(o,contact.floor,step)
 }
 }
 }
}

