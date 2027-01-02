import {equipment,upgrades} from './rules'
import {refillBottle} from './sauce-models'
import {potatoBag,friesPrint,foilReady} from './potatoes'
import {retryDelivery} from './tutorial-state'
import {returnFurniture} from './progression'
import {refundDelivery,shopLevel} from './orders'
import {attachCargoLighting,buildDeliveryModel,rollTruck} from './delivery-truck'
import {lightVolume,lightVolumeGroup} from './light-volume'
import {approachRoad,clearLane,streetPedestrians,truckRoad} from './traffic'
import {street,crosswalk} from './layout'
import {deliveryInbound,deliveryExitRoad,deliveryReverse} from './delivery-route'
import {truckAudio} from './audio'
import {cartonSound} from './audio'
import * as T from 'three'
import {scene,group,box as b,cyl as cy,sign,canvas,forgetSign,collisionGroups} from './art'
import {Item,looseId,removeLoose,loose,looseItems,space,give,looseItem,invalidateItemShape} from './inventory'
import {balance,spend} from './orders'
import {unlockFryer,shopReady,entered,furniture,buyFurniture,ordered,type FurnitureId} from './progression'
import {tutorialActive,tutorialPurchased,tutorialPurchase} from './tutorial-state'
import {truckHorn} from './audio'
import {insideShop,setDeliveryPresent,player,deliveryX,deliveryZ,deliveryLocal,truckOverlap,truckCab} from './world'

import {recordAction} from './server-game'
import {products,product,kitchenFurniture,diningFurniture,legacyAyranCartonSize,validSupplyOrder,supplyCargoPosition,cargoLayout,supplyUnlockLevel,type ProductId} from './rules'
export {products,product,starterProducts,deliveryLimit,type ProductId} from './rules'
const packageIcons=new Map<string,T.Texture>()
function packageIcon(id:ProductId|FurnitureId){
 let map=packageIcons.get(id)
 if(map)return new T.Mesh(new T.PlaneGeometry(.14,.14),new T.MeshBasicMaterial({map}))
 const print=id==='fries'?friesPrint():undefined
 const size=print?192:48
 map=canvas(size,size,c=>{
 c.scale(size/48,size/48)
 const rect=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 const oval=(x:number,y:number,rx:number,ry:number,color:string)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill()}
 rect(0,0,48,48,'#ede2c5');rect(2,2,44,44,'#423c32');rect(4,4,40,40,'#e4d7b4')
 const p=products.find(p=>p.id===id)
 if(id==='emptyBox'){rect(12,17,24,18,'#b18d55');rect(10,12,28,6,'#916843');rect(22,12,4,22,'#d7bc83')}
 else if(id==='fresh0'){oval(24,27,15,12,'#c33f2a');rect(21,12,6,9,'#467339');rect(16,18,16,4,'#467339')}
 else if(id==='fresh1'||id==='fresh3'){for(let i=0;i<6;i++)oval(24+Math.cos(i)*8,24+Math.sin(i)*8,9,10,i%2?p!.color:id==='fresh1'?'#477842':'#623351');oval(24,24,7,8,p!.color)}
 else if(id==='fresh2'){oval(24,26,13,14,'#916779');oval(24,26,10,11,'#ebd7ca');oval(24,26,5,7,'#cda5b3')}
 else if(id==='fresh5'){for(const x of [16,32,24])oval(x,26,8,13,x===24?'#ffd643':'#eca022');rect(22,9,5,9,'#457640')}
 else if(id==='fresh4'){c.save();c.translate(24,24);c.rotate(-.64);oval(0,0,9,18,'#4b8449');oval(0,9,8,6,'#b6d79a');c.restore()}
 else if(id==='cola'){rect(14,9,20,32,'#b53428');rect(14,8,20,4,'#c9ccc5');rect(14,39,20,4,'#c9ccc5');rect(16,21,16,6,'#f5e4bd')}
 else if(id==='water'){rect(19,7,10,6,'#28578a');rect(17,13,14,6,'#70bbd1');rect(14,19,20,20,'#70bbd1');rect(14,24,20,9,'#d5eff0');rect(17,20,3,18,'#b7e7e9')}
 else if(id.startsWith('sauce')||id==='ayran'){rect(15,14,18,23,p!.color);rect(19,8,10,6,'#6a7067');rect(15,22,18,5,'#fff5df')}
 else if(id==='durum'){oval(24,25,19,10,'#aa6633');oval(24,22,19,10,'#efcf94');for(let i=0;i<9;i++)rect(12+i*3,19+i*7%8,2,2,'#ac6937')}
 else if(id==='bread'){oval(24,25,17,12,'#bc7a3a');oval(24,21,15,9,'#dba05d');for(let i=0;i<5;i++)rect(13+i*5,18+(i%2)*5,3,2,'#f3d9a2')}
 else if(id==='plates'){oval(24,26,17,12,'#a5a79a');oval(24,23,17,12,'#f5f0d9');oval(24,23,12,8,'#ded9c8')}
 else if(id==='paper'){rect(12,10,24,30,'#ae966d');rect(9,8,24,30,'#fff0cf');for(let i=0;i<4;i++)rect(13,15+i*5,15,2,'#c37f66')}
 else if(id==='fries')friesPrint()
 else if(id==='mixer'){
  rect(13,25,22,17,'#232828');rect(14,24,20,5,'#c7cdcc')
  rect(15,9,18,15,'#c9e6e5');rect(13,6,22,4,'#232828')
  rect(33,12,5,9,'#667575');rect(21,32,6,6,'#ced2cc')
 }
 else if(id==='dishwasher'){rect(9,5,30,38,'#eee');rect(10,6,28,5,'#687477');rect(14,14,20,3,'#93999a')}
 else if(id==='fryer'){rect(11,17,26,23,'#9ca5a1');rect(14,9,20,11,'#303836');rect(16,12,6,7,'#c38d45');rect(26,12,6,7,'#c38d45');rect(16,25,16,7,'#363d3a');rect(16,34,4,6,'#303431');rect(29,34,4,6,'#303431')}
 else if(id==='spit'){rect(22,7,4,35,'#757773');for(let i=0;i<6;i++)rect(12+i,10+i*4,24-i*2,4,i%2?'#a96735':'#c48c4e')}
 else if(id==='sink'){rect(10,18,28,18,'#939d99');rect(14,21,20,11,'#3b4544');rect(23,9,4,14,'#697c79');rect(23,9,10,4,'#697c79')}
 else if(id==='drinks'||id==='cold'){rect(13,7,22,33,'#697d7a');rect(16,10,16,12,'#b5c8be');rect(16,25,16,12,'#a4b8af');rect(28,16,3,5,'#43524f')}
 else if(id.startsWith('table')){rect(8,16,32,7,'#ad7547');rect(12,23,4,16,'#4e4235');rect(32,23,4,16,'#4e4235')}
 else if(id.startsWith('chair')){rect(13,7,6,21,'#ad7547');rect(13,23,23,7,'#47735e');rect(14,30,4,11,'#4e4235');rect(31,30,4,11,'#4e4235')}
 else if(id.startsWith('planter')){rect(13,25,22,14,'#ad7547');rect(17,11,7,15,'#527f52');rect(24,7,8,19,'#729853')}
 else if(id.startsWith('poster')){rect(12,6,24,36,'#a67447');rect(15,9,18,30,'#482b20');rect(18,16,12,6,'#ffd27a');rect(18,27,12,6,'#d49132')}
 else if(id==='grill'){rect(9,16,30,20,'#67736c');rect(11,10,26,9,'#aeb6a7');for(let i=0;i<5;i++)rect(13+i*5,22,3,10,'#343c37')}
 else if(!print){rect(8,15,32,8,'#a4a9a0');rect(11,23,26,15,'#92663f');for(let i=0;i<3;i++)rect(13+i*8,26,5,2,'#e3d8bd');if(id==='veg')rect(15,11,18,5,'#689352')}
 })
 if(print){
  const label=map
  foilReady(()=>{
   const c=label.image.getContext('2d') as CanvasRenderingContext2D
   c.drawImage(print.image,9,5,30,38)
   label.needsUpdate=true
  })
 }
 packageIcons.set(id,map)
 return new T.Mesh(new T.PlaneGeometry(.14,.14),new T.MeshBasicMaterial({map}))
}
export const deliveryVisible=()=>truck.visible&&phase==='parked'
const truck=new T.Group(),ramp=new T.Group()
const arrivingCargo=new T.Group()
arrivingCargo.name='arrivingCargo'
const stagedCargo:{item:Item;x:number;z:number;y:number}[]=[]
const rampOpeningDelay=1
let roadTruck:T.Group
let initialized=false,secondHorn=0,departing=0
let manifest:ProductId[]=[]
let supplyQueue:ProductId[][]=[]
// Each entry counts furniture boxes still ahead of the corresponding order.
let furnitureAhead:number[]=[]
let approaching:T.Group
let approachDistance=0,approachSpeed=0
const holdingDistance=50
function queueSupplies(ids:readonly ProductId[]){
 supplyQueue.push([...ids])
 furnitureAhead.push(furnitureQueue.length)
}
let fryerScheduled=false
let furnitureQueue:FurnitureId[]=[]
const isDiningFurniture=(id:FurnitureId)=>diningFurniture.some(item=>item.id===id)
const diningPackageScale=.76
const diningPackagePitch=.72*diningPackageScale+.005
const cargoRoof=2.71
function packageLabel(id:FurnitureId){
 if(id==='fryer')return 'Fritteuse'
 const furnitureItem=equipment.find(f=>f.id===id)!
 return 'number' in furnitureItem?furnitureItem.name+' '+furnitureItem.number:furnitureItem.name
}
export class FurniturePackage extends Item{
 constructor(public furnitureId:FurnitureId){super('furniturePackage',packageLabel(furnitureId));this.bulk=true;this.radius=.37;group(this.model)
 b(0,.35,0,.79,.70,.70,'#ad8550','wood');
 for(const y of [.026,.678])b(0,y,.354,.782,.022,.012,'#8e6539');b(0,.704,0,.11,.015,.71,'#e1c99a')
 for(const x of [-.25,.25])b(x,.35,.358,.055,.70,.02,'#dfc99e')
 sign(0,.40,.366,.63,.24,[this.label.toUpperCase(),'MÖBEL'],0,'#e8dbc1','#342d25');group(null)
 const icon=packageIcon(furnitureId);icon.position.set(.19,.708,0);icon.rotation.x=-Math.PI/2;icon.scale.setScalar(1.65);this.model.add(icon)
 if(isDiningFurniture(furnitureId)){this.model.scale.setScalar(diningPackageScale);this.radius*=diningPackageScale}
 }
}
export function orderFurniture(section:'kitchen'|'dining'|typeof upgrades[number]['id']){
 const upgrade=upgrades.find(entry=>entry.id===section)
 if(upgrade&&shopLevel()<15)return false
 const items=upgrade?[upgrade]:section==='kitchen'?kitchenFurniture:diningFurniture
 const ids=items.filter(item=>!ordered(item.id)).map(item=>item.id)
 if(!buyFurniture(ids,spend))return false
 furnitureQueue.push(...ids)
 return true
}
const cargo=new Map<Item,ProductId|FurnitureId>()
const warningTimes=[120,120.4,120.8]
let waitingSeconds=0
function cargoType(item:Item){
 return item instanceof FurniturePackage?item.furnitureId:(item as SupplyBox).productId
}
function remainingCargo(loose:Set<Item>){
 for(const [item,id] of cargo){
  if(loose.has(item)&&aboard(item.model.position.x,item.model.position.z)&&
     (!(item instanceof SupplyBox)||item.productId===id&&(item.quantity===product(item.productId).units||id==='ayran'&&item.quantity===legacyAyranCartonSize)))continue
  recordAction({type:'collectCargo',id})
  cargo.delete(item)
 }
}
function expireCargo(){
 let refund=0
 for(const [item,id] of cargo){
  const key=looseId(item)
  if(!key)continue
  removeLoose(key)
  recordAction({type:'returnCargo',id})
  if(item instanceof FurniturePackage){
   returnFurniture(item.furnitureId)
   if(item.furnitureId==='fryer')fryerScheduled=false
   if(item.furnitureId!=='fryer')refund+=equipment.find(f=>f.id===item.furnitureId)!.price
   retryDelivery(true)
  }else if(item instanceof SupplyBox){
   refund+=product(item.productId).price
   if(item.productId!=='emptyBox')retryDelivery(false)
  }
 }
 refundDelivery(refund)
 cargo.clear()
 waitingSeconds=0
}
const pending=()=>manifest.length>0||supplyQueue.length>0||furnitureQueue.length>0
export const deliveryBusy=()=>pending()||truck.visible||roadTruck.visible
function deliveryBlock(){
 if(!entered())return 'Für die Lieferung in den Laden gehen'
 return ''
}
export function deliveryHint(){return phase==='idle'&&pending()?deliveryBlock():''}
export function deliveryStatus(){
 if(approaching.visible&&approachDistance>=holdingDistance)return 'LKW wartet vor der Einfahrt'
 if(phase==='idle'&&supplyQueue.length)return 'Bestellung in Auftrag gegeben'
 if(phase==='inbound'||phase==='lowering')return 'Lieferung unterwegs'
 if(phase==='parked'&&pending())return 'LKW hinten ? '+cargo.size+' Pakete'
 if(pending())return 'Lieferung wartet · '+(manifest.length+furnitureQueue.length+supplyQueue.reduce((n,ids)=>n+ids.length,0))+' Pakete'
 if(truck.visible)return cargo.size?'LKW hinten · '+cargo.size+' Pakete':'LKW wird abgeholt'
 return 'Lieferung frei'
}
const movingLids=new Set<SupplyBox>()
export function cartonFrame(dt:number){
 for(const box of movingLids)if(box.advanceLid(dt))movingLids.delete(box)
}
export class SupplyBox extends Item{
 private lidTime=1
 private lidStart=0
 private openness=0
 private readonly flaps=[new T.Group(),new T.Group()]
 private poseLid(amount:number){
  this.openness=amount
  this.lid.visible=this.quantity>0
  this.lid.rotation.x=0
  this.flaps.forEach((flap,i)=>{
   flap.visible=this.quantity===0
   flap.rotation.x=(i===0?-1:1)*.39*amount
  })
 }
 toggle(){
  if(this.quantity>0)return
  this.opened=!this.opened
  this.lidStart=this.openness
  this.lidTime=0
  movingLids.add(this)
  cartonSound(this.model.position.x,this.model.position.z,this.opened)
 }
 advanceLid(dt:number){
  this.lidTime=Math.min(1,this.lidTime+dt/.34)
  const ease=T.MathUtils.smoothstep(this.lidTime,0,1)
  this.poseLid(T.MathUtils.lerp(this.lidStart,this.opened?1:0,ease))
  if(this.lidTime===1)invalidateItemShape(this)
  return this.lidTime===1
 }
 opened=false
 readonly lid=new T.Group()
 readonly contents=new T.Group()
 readonly labelPanel=new T.Group()
 private frontIcon:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>|undefined
 private topIcon:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>|undefined
 private displayedProduct:ProductId|undefined
 constructor(public productId:ProductId,public quantity:number=product(productId).units){
 super('supplyBox','')
 this.radius=.22
 const g=this.model
 group(g)
 b(0,.018,0,.43,.036,.36,'#aa804e','wood')
 for(const x of [-.194,.194])b(x,.132,.183,.017,.24,.007,'#d5a974')
 for(const y of [.041,.256])b(0,y,.183,.414,.012,.007,'#906a3f')
 for(const side of [-1,1]){
 b(side*.202,.14,0,.026,.26,.36,'#a67e48','wood')
 b(0,.14,side*.17,.38,.26,.022,'#b38b55','wood')
 }
 this.flaps.forEach((flap,i)=>{
  const side=i===0?-1:1
  group(flap)
  b(0,0,-side*.0895,.43,.012,.179,'#bd935b','wood')
  b(0,.007,-side*.0895,.055,.003,.179,'#dfc99e')
  group(null)
  flap.position.set(0,.276,side*.18)
  g.add(flap)
 })
 group(this.lid)
 b(0,0,.18,.43,.024,.36,'#bd935b','wood')
 b(0,.015,.18,.055,.006,.36,'#dfc99e')
 group(null);g.add(this.lid,this.contents,this.labelPanel);this.lid.position.set(0,.275,-.18)
 this.refresh()
 }
 refresh(){
 if(this.quantity>0){
  this.opened=false
  this.lidTime=1
  movingLids.delete(this)
 }else this.productId='emptyBox'
 this.label=this.quantity?product(this.productId).name+' · '+this.quantity+' Stück':'Leerer Karton'
 this.png=''
 this.poseLid(this.lidTime===1?Number(this.opened):this.openness)
 if(this.displayedProduct!==this.productId){
 this.displayedProduct=this.productId
 // Icons share the cached product texture. Only dispose the instance.
 if(this.frontIcon){
  this.frontIcon.removeFromParent()
  this.frontIcon.material.dispose()
  this.frontIcon.geometry.dispose()
  this.frontIcon=undefined
 }
 if(this.topIcon){this.topIcon.removeFromParent();this.topIcon.material.dispose();this.topIcon.geometry.dispose()}
 this.topIcon=undefined
 if(this.quantity>0){
  this.topIcon=packageIcon(this.productId);this.topIcon.position.set(.11,.020,.18);this.topIcon.rotation.x=-Math.PI/2;this.lid.add(this.topIcon)
 }
 this.labelPanel.traverse(mesh=>{if(mesh instanceof T.Mesh){forgetSign(mesh);if(mesh.material instanceof T.MeshBasicMaterial)mesh.material.map?.dispose();mesh.material.dispose()}})
 this.contents.traverse(mesh=>{if(mesh instanceof T.Mesh)mesh.material.dispose()})
 this.labelPanel.clear();this.contents.clear()
 if(this.quantity>0){
 group(this.labelPanel)
 const stock=product(this.productId)
 b(0,.142,.184,.354,.144,.005,'#e4d7b4')
 b(-.106,.142,.188,.128,.128,.002,'#392d22')
 this.frontIcon=packageIcon(this.productId)
 this.frontIcon.position.set(-.106,.142,.191)
 this.frontIcon.scale.setScalar(.85)
 this.labelPanel.add(this.frontIcon)
 sign(.066,.151,.188,.208,.084,[stock.name.toUpperCase()],0,'#e4d7b4','#392d22')
 b(.066,.092,.188,.202,.012,.003,stock.color)
 group(null);this.model.add(this.labelPanel)
 for(let i=0;i<Math.min(6,product(this.productId).units);i++){
 const x=(i%3-1)*.119,z=(Math.floor(i/3)-.5)*.135
 const unit=new T.Group();group(unit)
 if(this.productId==='water'){cy(x,.115,z,.042,.20,'#70bbd1');cy(x,.224,z,.019,.038,'#245d88')}
 else if(this.productId==='ayran'){cy(x,.12,z,.045,.17,'#e6f4f0');cy(x,.211,z,.047,.015,'#9cc9d7')}
 else if(this.productId==='durum')cy(x,.10,z,.07,.009,'#efcf94')
 else if(this.productId==='bread')cy(x,.10,z,.062,.105,'#dca566')
 else if(this.productId==='spit'){cy(0,.13,0,.118,.21,'#ad693c');cy(0,.25,0,.012,.05,'#b3b6ad')}
 else if(this.productId==='plates')cy(0,.035+i*.028,0,.142,.024,'#eee8d7')
 else if(this.productId==='paper')b(0,.025+i*.027,0,.32,.024,.25,'#eee3c5')
 else if(this.productId.startsWith('sauce')){
  const bottle=refillBottle(Number(this.productId.slice(5)))
  bottle.position.set(x,.03,z)
  unit.add(bottle)
 }
 else if(this.productId==='fries'){
  const pack=potatoBag()
  pack.scale.set(.7,.94,1)
  pack.position.set(x,.03,z)
  unit.add(pack)
 }
 else if(this.productId==='fryer'){
  b(x,.12,z,.15,.19,.15,'#aeb5b1');b(x,.22,z,.17,.025,.17,'#292e2d')
  b(x,.14,z+.078,.11,.08,.008,'#343a38');b(x,.185,z+.085,.075,.035,.008,'#79827e')
  for(const side of [-1,1]){b(x+side*.045,.245,z,.045,.045,.05,'#ad7c3e');b(x+side*.045,.28,z-.045,.035,.055,.01,'#aeb5b1')}
 }
 else b(x,.12,z,.095,.16,.11,product(this.productId).color)
 this.contents.add(unit)
 }
 group(null);this.model.add(this.contents)
 }
 }
 this.contents.children.forEach((mesh,i)=>mesh.visible=i<Math.ceil(this.quantity/product(this.productId).units*this.contents.children.length))
 invalidateItemShape(this)
 }
}
export function supplyBox(it:Item|null|undefined):it is SupplyBox{return it instanceof SupplyBox}
export function openPackage(id:string){
 const box=looseItem(id)
 if(!supplyBox(box))return false
 box.toggle();return true
}
export function orderSupplies(ids:readonly ProductId[]){
 if(ids.some(id=>shopLevel()<supplyUnlockLevel(id)))return false
 if(!shopReady()||!validSupplyOrder(ids,tutorialActive(),tutorialPurchased()))return false
 const cost=ids.reduce((sum,id)=>sum+product(id).price,0)
 if(cost>balance()||!spend(cost))return false
 recordAction({type:'supplies',ids:[...ids]});queueSupplies(ids);if(tutorialActive())tutorialPurchase();return true
}
export function setupDelivery(){
 if(initialized)return
 initialized=true
 scene.add(truck)
 buildDeliveryModel(truck,ramp,cargoRoof)
 truck.traverse(o=>{if(o instanceof T.Mesh){o.material=o.material.clone();paint.add(o.material)}})
 scene.add(exhaust)
 addTruckBeams(truckBeams,deliveryBeams)
 addTruckBeams(roadBeams,roadLights)
 ramp.position.set(0,.70,2);ramp.rotation.x=Math.asin(.70/2.06)
 truck.position.set(deliveryX,0,deliveryZ);truck.rotation.y=-Math.PI/2;truck.visible=false;collisionGroups.push(truck)
 truck.name='deliveryTruck'
 roadTruck=truck.clone();roadTruck.name='departingDeliveryTruck'
 roadTruck.children[truck.children.indexOf(ramp)].rotation.x=-Math.PI/2
 roadTruck.traverse(o=>{if(o instanceof T.Mesh){o.material=o.material.clone();roadPaint.add(o.material)}})
 scene.add(roadTruck);collisionGroups.push(roadTruck)
 approaching=roadTruck.clone()
 approaching.name='waitingDeliveryTruck'
 approaching.traverse(o=>{
  if(o instanceof T.Mesh){
   o.material=o.material.clone()
   approachPaint.add(o.material)
  }
 })
 scene.add(approaching)
 collisionGroups.push(approaching)
 // Only the active truck opens its ramp. The two road copies stay sealed.
 cargoBeams=attachCargoLighting(truck,cargoRoof)
}
function addTruckBeams(group:T.Group,lights:ReturnType<typeof lightVolume>[]){
 group.visible=false
 for(const side of [-1,1]){
  for(const front of [true,false]){
   const x=side*(front?.766:.95),y=front?.932:.50,z=front?-4.21:2.11
   const beam=lightVolume(new T.Color(front?'#fff0c8':'#ed4029'),
    new T.Vector3(x,y,z),new T.Vector3(x,.008,z+(front?-6.2:1.75)),
    front?.24:.42,front?.46:.36,front?{width:.35,depth:.19}:{width:.22,depth:.12},group)
   beam.userData.base=beam.material.uniforms.strength.value
   lights.push(beam)
  }
 }
}
type Phase='idle'|'inbound'|'lowering'|'parked'|'raising'|'outbound'
let phase:Phase='idle',travel=0,speed=0,beepTime=0
const routes=[deliveryReverse,deliveryExitRoad]
function crossingDistances(route:T.Curve<T.Vector3>){
 const length=route.getLength()
 const step=.08,point=new T.Vector3()
 let entry=Infinity,exit=0
 for(let d=0;d<length;d+=step){
  route.getPointAt(d/length,point)
  if(point.z<crosswalk.far||point.z>crosswalk.near)continue
  entry=Math.min(entry,d);exit=d
 }
 // Leave room for the cab before the first stripe, and for the tail after the last.
 return {stopAt:entry-truckCab.front-.35,clearAt:exit+2.5}
}
const inboundCrossing=crossingDistances(deliveryInbound)
const outboundCrossing=crossingDistances(deliveryExitRoad)
let leg=0
const heading=new T.Vector3(),location=new T.Vector3()
const exhaust=new T.Group()
let cargoBeams:T.Group
const truckBeams=lightVolumeGroup()
const deliveryBeams:ReturnType<typeof lightVolume>[]=[]
const roadBeams=lightVolumeGroup()
const roadLights:ReturnType<typeof lightVolume>[]=[]
const smokeGeometry=new T.BoxGeometry(1,1,1)
const fumes=Array.from({length:18},()=>{
 const puff=new T.Mesh(smokeGeometry,new T.MeshBasicMaterial({color:'#3c3b39',transparent:true,depthWrite:false}))
 puff.visible=false
 exhaust.add(puff)
 return {puff,age:2,drift:new T.Vector3(),life:1}
})
let emission=0
function syncCargoBeams(){
 cargoBeams.visible=truck.visible&&ramp.rotation.x> -Math.PI/2+.001
 if(cargoBeams.visible){
  cargoBeams.position.copy(truck.position)
  cargoBeams.quaternion.copy(truck.quaternion)
 }
}
function truckEffects(dt:number){
 const alpha=1-T.MathUtils.smoothstep(Math.abs(truck.position.x),street.fogStart,street.fogEnd-2)
 truckBeams.visible=truck.visible&&phase!=='parked'&&alpha>0
 if(truckBeams.visible){
  truckBeams.position.copy(truck.position)
  truckBeams.quaternion.copy(truck.quaternion)
  const braking=phase==='lowering'||phase==='inbound'&&speed<2
  deliveryBeams.forEach((beam,i)=>beam.material.uniforms.strength.value=beam.userData.base*alpha*(i%2&&braking?1.8:1))
 }
 const running=phase==='inbound'||phase==='outbound'||phase==='lowering'&&travel<.65
 emission=running?emission+dt:0
 for(const particle of fumes){
  const {puff,drift}=particle
  if(particle.age>=particle.life){
   if(emission<.075||!running)continue
   emission-=.075
   particle.age=0;particle.life=1.05+Math.random()*.26
   puff.visible=true
   puff.position.set(.9,.24,2.01).applyQuaternion(truck.quaternion).add(truck.position)
   drift.set((Math.random()-.5)*.44,.45+Math.random()*.34,.72+Math.random()*.54).applyQuaternion(truck.quaternion)
  }
  particle.age+=dt
  const t=particle.age/particle.life
  puff.position.addScaledVector(drift,dt)
  puff.position.y+=dt*t*.72
  puff.rotation.z+=dt*.88
  puff.scale.setScalar(.055+t*.28)
  puff.material.opacity=Math.max(0,1-t)*.48*alpha
  puff.visible=t<1
 }
}
const paint=new Set<T.Material>()
const roadPaint=new Set<T.Material>()
const approachPaint=new Set<T.Material>()
function fadeTruck(alpha:number,materials=paint){
 for(const mat of materials){
  const opacity=alpha*(mat.userData.glassOpacity??1)
  if(mat.opacity===opacity)continue
  if(mat.transparent!==(opacity<1)){mat.transparent=opacity<1;mat.needsUpdate=true}
  mat.opacity=opacity
 }
}
function drive(dt:number){
 const arrival=phase==='inbound',route=arrival?deliveryInbound:routes[leg]
 const backwards=!arrival&&leg===0
 const p=truck.position
 const direction=arrival?-1:1
 const onRoad=p.z< -11
 const waiting=arrival&&p.x<=-6.5&&p.z< -14.9&&!clearLane(-13,-12.65,1,1.35)
 const merging=!arrival&&leg===1&&p.z< -5.4&&p.z> -11&&!clearLane(-9,-12.65,1,1.7)
 const blocked=onRoad&&!waiting&&(arrival?p.x> -7:p.x> -9)&&!clearLane(p.x+direction*6,p.z,direction,.35)
 const distance=route.getLength()-travel
 const limit=backwards?1.95:onRoad&&p.x>0?9:4.7
 const following=!arrival&&leg===1&&roadTruck.visible&&roadTruck.position.x-p.x<9&&p.z< -10
 const crossing=arrival?inboundCrossing:outboundCrossing
 const pedestrianWaiting=!backwards&&travel<crossing.clearAt&&streetPedestrians().some(({x,z,radius})=>
  x+radius>=crosswalk.left-.95&&x-radius<=crosswalk.right+.95&&z+radius>=crosswalk.far&&z-radius<=crosswalk.near)
 const crossingGap=pedestrianWaiting?Math.max(0,crossing.stopAt-travel):Infinity
 const stop=waiting||merging||blocked||following
 const target=stop?0:Math.min(limit,Math.sqrt(9*Math.max(0,distance)),Math.sqrt(18*crossingGap))
 speed+=T.MathUtils.clamp(target-speed,-12*dt,4*dt)
 const advance=Math.min(crossingGap,speed*dt)
 if(advance===crossingGap)speed=0
 travel=Math.min(route.getLength(),travel+advance)
 const u=travel/route.getLength()
 route.getPointAt(u,location);route.getTangentAt(u,heading)

 const yaw=Math.atan2(-heading.x,-heading.z)+(backwards?Math.PI:0)
 const nextYaw=truck.rotation.y+T.MathUtils.clamp(Math.atan2(Math.sin(yaw-truck.rotation.y),Math.cos(yaw-truck.rotation.y)),-1.7*dt,1.7*dt)
 const signedAdvance=backwards?-advance:advance
 const steering=advance>.0001?Math.atan(4.26*(nextYaw-truck.rotation.y)/signedAdvance):0
 rollTruck(truck,signedAdvance,T.MathUtils.clamp(steering,-.44,.44))
 p.copy(location)
 truck.rotation.y=nextYaw
 truckRoad(p.x,waiting?-15.35:merging?-8:p.z)
 fadeTruck(1-T.MathUtils.smoothstep(Math.abs(p.x),street.fogStart,street.fogEnd-2))
 if(backwards)beepTime-=dt
 const beep=backwards&&beepTime<=0
 if(beep)beepTime+=1
 truckAudio(p.x,p.z,true,speed,beep,false,p.x+2*Math.sin(truck.rotation.y),p.z+2*Math.cos(truck.rotation.y))

 // The whole truck has cleared the turn and is pointing along the shop-side lane.
 if(!arrival&&leg===1&&p.x>=3&&Math.abs(p.z+12.65)<.12&&heading.x>.99&&!roadTruck.visible){
  roadTruck.position.set(p.x,0,-12.65);roadTruck.rotation.y=-Math.PI/2;roadTruck.visible=true
  roadSpeed=speed;updateRoadLights()
  finishTruck()
  return
 }
 if(u<1)return
 travel=speed=0
 if(arrival){
  phase='lowering';truck.rotation.y=-Math.PI/2
  stageArrivalCargo()
  truckAudio(p.x,p.z,true,0,false,true)
  truckHorn();secondHorn=.19
 }else if(++leg===routes.length)finishTruck()
}
let roadSpeed=0
function updateRoadLights(){
 const alpha=1-T.MathUtils.smoothstep(roadTruck.position.x,street.fogStart,street.fogEnd-2)
 roadBeams.visible=roadTruck.visible&&alpha>0
 if(!roadTruck.visible)return
 fadeTruck(alpha,roadPaint)
 roadBeams.position.copy(roadTruck.position);roadBeams.quaternion.copy(roadTruck.quaternion)
 for(const beam of roadLights)beam.material.uniforms.strength.value=beam.userData.base*alpha
}
function driveRoadTruck(dt:number){
 if(roadTruck.visible){
  const p=roadTruck.position
  const limit=clearLane(p.x+6,p.z,1,0)?9:0
  roadSpeed+=T.MathUtils.clamp(limit-roadSpeed,-12*dt,4*dt)
  rollTruck(roadTruck,roadSpeed*dt)
  p.x+=roadSpeed*dt
  roadTruck.visible=p.x<45
  updateRoadLights()
  if(phase==='idle')truckAudio(p.x,p.z,roadTruck.visible,roadSpeed)
 }
 truckRoad(roadTruck.visible?roadTruck.position.x:Infinity,-12.65,true)
}
// The next order stays in the queue until the truck takes the driveway.
function approach(dt:number){
 if(!approaching.visible){
  if(!clearLane(45,-15.35,-1,0))return
  approaching.visible=true
  approachDistance=approachSpeed=0
 }
 const gap=Math.max(0,holdingDistance-approachDistance)
 const x=approaching.position.x
 const obstructed=approachDistance>0&&!clearLane(x-6,-15.35,-1,.35)
 const target=obstructed?0:Math.min(9,Math.sqrt(18*gap))
 approachSpeed+=T.MathUtils.clamp(target-approachSpeed,-12*dt,4*dt)
 const advance=Math.min(gap,approachSpeed*dt)
 rollTruck(approaching,advance)
 approachDistance+=advance
 if(approachDistance>=holdingDistance)approachSpeed=0
 const u=approachDistance/deliveryInbound.getLength()
 deliveryInbound.getPointAt(u,approaching.position)
 deliveryInbound.getTangentAt(u,heading)
 approaching.rotation.y=Math.atan2(-heading.x,-heading.z)
 fadeTruck(1-T.MathUtils.smoothstep(approaching.position.x,street.fogStart,street.fogEnd-2),approachPaint)
 approachRoad(approaching.position.x)
}
function finishTruck(){
 phase='idle';travel=speed=leg=beepTime=0;truckRoad();truckAudio(0,0,false,0)
 truckBeams.visible=false;for(const f of fumes){f.age=2;f.puff.visible=false}truck.rotation.z=0;fadeTruck(1)
 waitingSeconds=0;cargo.clear();clearStagedCargo();secondHorn=departing=0
 truck.visible=cargoBeams.visible=false;setDeliveryPresent(false)
}
export function resetDelivery(){
 finishTruck();roadTruck.visible=roadBeams.visible=false;truckRoad(Infinity,0,true)
 approaching.visible=false
 approachRoad()
 manifest=[];supplyQueue=[];furnitureQueue=[];furnitureAhead=[];fryerScheduled=false
}
export function deliverySnapshot(){return {waitingSeconds,cargoIds:[...cargo.keys()].map(looseId),manifest:[...manifest],supplyQueue:supplyQueue.map(ids=>[...ids]),furnitureAhead:[...furnitureAhead],furnitureQueue:[...furnitureQueue],fryerScheduled,visible:phase==='parked',departing}}
export function restoreDelivery(state:ReturnType<typeof deliverySnapshot>,restoredIds?:ReadonlyMap<string,string>){
 resetDelivery();manifest=[...state.manifest];furnitureQueue=[...state.furnitureQueue]

 fryerScheduled=ordered('fryer')
 supplyQueue=(state.supplyQueue??[]).map(ids=>ids.filter(id=>id!=='fryer')).filter(ids=>ids.length)
 furnitureAhead=(state.supplyQueue??[]).flatMap((ids,i)=>{
  if(!ids.some(id=>id!=='fryer'))return []
  const count=state.furnitureAhead?.[i]
  return [Number.isSafeInteger(count)?T.MathUtils.clamp(count,0,furnitureQueue.length):0]
 })
 manifest=manifest.filter(id=>id!=='fryer')
 if(!fryerScheduled&&looseItems().some(it=>it instanceof FurniturePackage&&it.furnitureId==='fryer')){
  unlockFryer()
  fryerScheduled=true
 }
 waitingSeconds=state.visible?T.MathUtils.clamp(state.waitingSeconds??0,0,600):0
 phase=state.visible?'parked':'idle';truck.position.set(deliveryX,0,deliveryZ);truck.rotation.y=-Math.PI/2;ramp.rotation.x=Math.asin(.70/2.06);truck.visible=state.visible;setDeliveryPresent(state.visible);departing=state.departing
 syncCargoBeams()
 const cargoIds=state.cargoIds?.map(id=>id&&restoredIds?restoredIds.get(id):id)
 if(truck.visible)for(const it of looseItems())if((!cargoIds||cargoIds.includes(looseId(it)))&&aboard(it.model.position.x,it.model.position.z)&&(it.kind==='furniturePackage'||it.kind==='supplyBox'))cargo.set(it,cargoType(it))
}
type TruckPose=[x:number,z:number,yaw:number,roll:number,ramp:number]
function truckPose(model:T.Group,rampAngle:number):TruckPose{
 return [model.position.x,model.position.z,model.rotation.y,model.rotation.z,rampAngle]
}
export function movingDelivery(){
 const active:[...TruckPose,boolean?]|null=truck.visible&&phase!=='parked'?[...truckPose(truck,ramp.rotation.x),phase==='lowering']:null
 return {active,leaving:roadTruck.visible?truckPose(roadTruck,-Math.PI/2):null}
}
export function mirrorMovingDelivery(motion:ReturnType<typeof movingDelivery>|undefined){
 if(phase!=='parked'){
  truck.visible=!!motion?.active
  if(motion?.active){
   const [x,z,yaw,roll,angle,loading]=motion.active
   truck.position.set(x,0,z);truck.rotation.set(0,yaw,roll);ramp.rotation.x=angle
   fadeTruck(1-T.MathUtils.smoothstep(Math.abs(x),street.fogStart,street.fogEnd-2))
   if(loading)stageArrivalCargo();else clearStagedCargo()
  }else clearStagedCargo()
 }
 roadTruck.visible=!!motion?.leaving
 if(motion?.leaving){
  const [x,z,yaw]=motion.leaving
  roadTruck.position.set(x,0,z);roadTruck.rotation.set(0,yaw,0)
 }
 syncCargoBeams()
 updateRoadLights()
}
export function truckContact(){
 const overlaps=(model:T.Group)=>model.visible&&truckOverlap(model.position.x,model.position.z,model.rotation.y,player.x,player.z)
 return phase!=='parked'&&overlaps(truck)||overlaps(roadTruck)||overlaps(approaching)
}
const aboard=(x:number,z:number)=>{
 const p=deliveryLocal(x,z)
 return Math.abs(p.x)<1.1&&p.z>=-2&&p.z<=2
}
function addCargo(item:Item,x:number,z:number,y=.72){
 loose(item,new T.Vector3(deliveryX-z,y,deliveryZ+x))
 item.model.rotation.y=-Math.PI/2
 cargo.set(item,cargoType(item))
}
function clearStagedCargo(){
 arrivingCargo.clear()
 stagedCargo.length=0
}
function stageCargo(item:Item,x:number,z:number,y=.72){
 item.model.position.set(x,y,z)
 arrivingCargo.add(item.model)
 stagedCargo.push({item,x,z,y})
}
function stageArrivalCargo(){
 if(stagedCargo.length)return
 // Keep the manifest intact until the ramp is down so saving mid-arrival can retry it.
 truck.add(arrivingCargo)
 manifest.forEach((id,i)=>{
  const {x,z,y}=supplyCargoPosition(i)
  stageCargo(new SupplyBox(id),x,z,y)
 })
 if(!manifest.length)stageFurniture()
}
function registerArrivalCargo(){
 let furnitureCount=0
 for(const {item,x,z,y} of stagedCargo){
  addCargo(item,x,z,y)
  if(item instanceof FurniturePackage)furnitureCount++
 }
 manifest=[]
 furnitureQueue.splice(0,furnitureCount)
 furnitureAhead=furnitureAhead.map(n=>Math.max(0,n-furnitureCount))
 clearStagedCargo()
}
function stageFurniture(){
 if(!furnitureQueue.length)return
 // Keep an aisle down the middle of the dining load, filling each stack before using another slot.
 const dining=isDiningFurniture(furnitureQueue[0])
 const columns=dining?[-.65,.65]:[-.47,.47]
 const rows=[-1.42,-.50,.42,1.34]
 const layers=dining?Math.floor((cargoRoof-cargoLayout.deck)/diningPackagePitch):1
 const scale=dining?diningPackageScale:1
 const occupied=looseItems().filter(item=>item.model.position.y>.55)
  .map(item=>({...deliveryLocal(item.model.position.x,item.model.position.z),radius:item.radius}))
 let count=0
 for(const z of rows){
  for(const x of columns){
   if(occupied.some(p=>Math.abs(p.x-x)<.42*scale+p.radius&&Math.abs(p.z-z)<.38*scale+p.radius))continue
   for(let layer=0;layer<layers;layer++){
    if(count===(furnitureAhead[0]??Infinity))return
    const id=furnitureQueue[count]
    if(!id||isDiningFurniture(id)!==dining)return
    stageCargo(new FurniturePackage(id),x,z,cargoLayout.deck+layer*diningPackagePitch)
    count++
   }
  }
 }
}
function cargoStackPitch(item:Item){
 if(item instanceof SupplyBox)return cargoLayout.pitchY
 if(item instanceof FurniturePackage&&isDiningFurniture(item.furnitureId))return diningPackagePitch
 return 0
}
function settleCargo(dt:number,looseSet:Set<Item>){
 for(const item of cargo.keys()){
  const pitch=cargoStackPitch(item),pos=item.model.position
  if(!pitch||pos.y<=cargoLayout.deck+.001)continue
  let floor=cargoLayout.deck
  for(const other of looseSet){
   const below=other.model.position,support=cargoStackPitch(other)
   if(support&&below.y<pos.y-pitch/2&&Math.abs(below.x-pos.x)<.12&&Math.abs(below.z-pos.z)<.12){
    floor=Math.max(floor,below.y+support)
   }
  }
  pos.y=Math.max(floor,pos.y-dt*1.6)
 }
}
export function deliveryTick(dt:number){
 driveRoadTruck(dt)
 if(truck.visible)truckEffects(dt)
 if(secondHorn>0){secondHorn-=dt;if(secondHorn<=0)truckHorn()}
 if(!fryerScheduled&&shopLevel()>=25){
  unlockFryer()
  fryerScheduled=true
  furnitureQueue.push('fryer')
 }
 if(phase==='idle'&&pending()&&!deliveryBlock()&&(approaching.visible||clearLane(45,-15.35,-1,0))){
  if(!manifest.length&&supplyQueue.length&&furnitureAhead[0]===0){
   manifest=supplyQueue.shift()!
   furnitureAhead.shift()
  }
  phase='inbound'
  travel=approaching.visible?approachDistance:0
  speed=approaching.visible?approachSpeed:0
  leg=0
  truck.visible=true
  truck.rotation.y=approaching.visible?approaching.rotation.y:Math.PI/2
  deliveryInbound.getPointAt(travel/deliveryInbound.getLength(),truck.position)
  approaching.visible=false
  approachRoad()
  ramp.rotation.x=-Math.PI/2;fadeTruck(1-T.MathUtils.smoothstep(truck.position.x,street.fogStart,street.fogEnd-2))
 }
 const returning=phase==='parked'||phase==='raising'||phase==='outbound'
 if((returning&&pending())||approaching.visible)approach(dt)
 if(phase==='inbound'||phase==='outbound'){drive(dt);return}
 if(phase==='lowering'||phase==='raising'){
  const down=phase==='lowering'
  travel+=dt
  const start=down?rampOpeningDelay:.85
  const t=T.MathUtils.smoothstep(travel,start,start+1.25)
  truck.rotation.z=-.035*(down?1-t:t)*Math.sin(Math.min(1,travel/.85)*Math.PI)
  if(down&&travel>=.65)truckAudio(0,0,false,0)
  if(!down)truckAudio(deliveryX,deliveryZ,true,0,false,false,deliveryX-2,deliveryZ,travel)
  ramp.rotation.x=T.MathUtils.lerp(-Math.PI/2,Math.asin(.70/2.06),down?t:1-t)
  syncCargoBeams()
  if(t<1)return
  travel=0
  if(!down){phase='outbound';return}
  phase='parked';waitingSeconds=0;setDeliveryPresent(true)
  registerArrivalCargo()
  departing=0
 }
 if(!truck.visible)return
 const looseSet=new Set(looseItems())
 remainingCargo(looseSet)
 if(phase==='parked'&&cargo.size){
  const previous=waitingSeconds
  waitingSeconds+=dt
  if(!tutorialActive()){
   for(const time of warningTimes){
    if(previous<time&&waitingSeconds>=time)truckHorn()
   }
   if(waitingSeconds>=140&&waitingSeconds<600&&Math.floor(previous/4)<Math.floor(waitingSeconds/4))truckHorn()
  }
  if(waitingSeconds>=600){
   expireCargo()
   departing=2
  }
 }
 const p=deliveryLocal(player.x,player.z),near=Math.abs(p.x)<1.55&&p.z> -truckCab.front-.25&&p.z<4.1
 const onTruck=[...looseSet].some(it=>!!it.model.parent&&aboard(it.model.position.x,it.model.position.z))
 settleCargo(dt,looseSet)
 if(!cargo.size)waitingSeconds=0
 if(!cargo.size&&!near&&!onTruck){
 departing+=dt
 if(departing>=2){truckHorn();secondHorn=.19;phase='raising';setDeliveryPresent(false);departing=0}
 }else departing=0
}

