import * as T from 'three'
import {scene,group,box as b,cyl as cy,sign} from './art'
import {Item,loose,looseItems,space,give,looseItem} from './inventory'
import {balance,spend} from './orders'
import {truckHorn} from './audio'
import {setDeliveryPresent,player} from './world'

export const products=[
 {id:'bread',name:'Fladenbrot',units:8,price:480,color:'#dba05d'},
 {id:'fresh0',name:'Tomaten',units:6,price:240,color:'#c33f2a'},
 {id:'fresh1',name:'Salat',units:6,price:300,color:'#73a34f'},
 {id:'fresh2',name:'Zwiebeln',units:6,price:180,color:'#dfcec0'},
 {id:'fresh3',name:'Rotkohl',units:6,price:270,color:'#8b416d'},
 {id:'fresh4',name:'Gurken',units:6,price:240,color:'#4b8449'},
 {id:'sauce0',name:'Knoblauchsoße',units:10,price:650,color:'#e6d9ac'},
 {id:'sauce1',name:'Scharfe Soße',units:10,price:650,color:'#cc4d30'},
 {id:'sauce2',name:'Kräutersoße',units:10,price:650,color:'#86a36b'},
 {id:'ayran',name:'Ayran',units:12,price:720,color:'#b9e2e8'},
 {id:'spit',name:'Dönerspieß',units:1,price:3900,color:'#ac6636'},
 {id:'paper',name:'Dönerpapier',units:12,price:120,color:'#f2e7cb'}
] as const
export type ProductId=typeof products[number]['id']
export const product=(id:ProductId)=>products.find(p=>p.id===id)!
export const deliveryLimit=12
const truck=new T.Group(),ramp=new T.Group()
let initialized=false,arrival=0,secondHorn=0,departing=0
let manifest:ProductId[]=[]
const cargo=new Set<Item>()
export const deliveryBusy=()=>arrival>0||truck.visible
export function deliveryStatus(){
 if(arrival>0)return 'Lieferung unterwegs'
 if(truck.visible)return cargo.size?'LKW hinten · '+cargo.size+' Pakete':'LKW wird abgeholt'
 return 'Lieferung frei'
}
export class SupplyBox extends Item{
 opened=false
 readonly lid=new T.Group()
 readonly contents=new T.Group()
 constructor(public productId:ProductId,public quantity:number=product(productId).units){
 super('supplyBox','')
 this.radius=.22
 const g=this.model
 group(g)
 b(0,.018,0,.43,.036,.36,'#aa804e','wood')
 for(const side of [-1,1]){
 b(side*.202,.14,0,.026,.26,.36,'#a67e48','wood')
 b(0,.14,side*.17,.38,.26,.022,'#b38b55','wood')
 }
 b(0,.142,.184,.32,.11,.005,'#e4d7b4')
 sign(0,.14,.188,.31,.095,[product(productId).name.toUpperCase()],0,'#e4d7b4','#392d22')
 b(0,.035,.184,.30,.015,.006,product(productId).color)
 group(this.lid)
 b(0,0,.18,.43,.024,.36,'#bd935b','wood')
 b(0,.015,.18,.055,.006,.36,'#dfc99e')
 group(null);g.add(this.lid,this.contents);this.lid.position.set(0,.275,-.18)
 this.refresh()
 }
 refresh(){
 this.label=product(this.productId).name+' · '+this.quantity+' Stück'
 this.png=''
 this.lid.rotation.x=this.opened?-1.42:0
 if(!this.contents.children.length&&this.quantity>0){
 for(let i=0;i<Math.min(6,product(this.productId).units);i++){
 const x=(i%3-1)*.119,z=(Math.floor(i/3)-.5)*.135
 const unit=new T.Group();group(unit)
 if(this.productId==='ayran'){cy(x,.12,z,.045,.17,'#e6f4f0');cy(x,.211,z,.047,.015,'#9cc9d7')}
 else if(this.productId==='bread')cy(x,.10,z,.062,.105,'#dca566')
 else if(this.productId==='spit'){cy(0,.13,0,.118,.21,'#ad693c');cy(0,.25,0,.012,.05,'#b3b6ad')}
 else if(this.productId==='paper')b(0,.025+i*.027,0,.32,.024,.25,'#eee3c5')
 else b(x,.12,z,.095,.16,.11,product(this.productId).color)
 this.contents.add(unit)
 }
 group(null);this.model.add(this.contents)
 }
 this.contents.children.forEach((mesh,i)=>mesh.visible=i<Math.ceil(this.quantity/product(this.productId).units*this.contents.children.length))
 }
}
export function supplyBox(it:Item|null|undefined):it is SupplyBox{return it instanceof SupplyBox}
export function openPackage(id:string){
 const box=looseItem(id)
 if(!supplyBox(box))return false
 box.opened=!box.opened;box.refresh();return true
}
export function orderSupplies(ids:readonly ProductId[]){
 if(deliveryBusy()||!ids.length||ids.length>deliveryLimit||ids.some(id=>!products.some(p=>p.id===id)))return false
 const cost=ids.reduce((sum,id)=>sum+product(id).price,0)
 if(cost>balance()||!spend(cost))return false
 manifest=[...ids];arrival=4;return true
}
export function setupDelivery(){
 if(initialized)return
 initialized=true
 group(truck)
 const gray='#a5aca6',dark='#343b37',white='#e1e3d8'
 b(0,.62,0,2.1,.16,4.0,gray)
 for(const side of [-1,1])b(side*.91,.78,1.08,.24,.14,.81,gray)
 b(0,.39,-.1,2.16,.19,4.1,dark)
 for(const side of [-1,1]){
 b(side*1.04,1.71,0,.10,2.05,4.0,white)
 b(side*1.10,1.63,0,.025,.42,3.8,'#446657')
 sign(side*1.121,1.65,-.05,2.9,.25,['KEBAP SHIFT · LIEFERUNG'],side*Math.PI/2,'#446657','#e9e9d8')
 for(const z of [-2.7,1.08]){
 const wheel=cy(side*.97,.36,z,.35,.25,'#222725');wheel.rotation.z=Math.PI/2
 const hub=cy(side*1.11,.36,z,.19,.04,gray);hub.rotation.z=Math.PI/2
 }
 b(side*.95,.76,2.03,.22,.12,.08,'#b92825','lit')
 }
 b(0,2.77,0,2.18,.12,4.05,white)
 b(0,2.65,.55,.44,.045,.12,'#fcf2d5','lit')
 for(const side of [-1,1]){
 b(side*1.03,1.66,2.02,.16,2.09,.13,gray)
 b(side*1.13,1.72,1.51,.10,1.96,1.02,'#c7ccc2')
 b(side*1.19,1.73,1.48,.025,1.75,.056,gray)
 }
 b(0,1.72,-2.0,2.1,2.06,.12,white)
 b(0,1.17,-2.70,2.11,1.45,1.35,'#52766a')
 b(0,1.93,-2.72,2.09,.14,1.34,'#52766a')
 for(const side of [-1,1]){
 b(side*1.06,1.56,-2.70,.022,.49,.95,'#30434a')
 b(side*1.14,1.16,-2.51,.035,.042,.19,gray)
 b(side*1.18,1.52,-3.22,.25,.055,.052,dark)
 b(side*1.30,1.60,-3.22,.065,.22,.11,dark)
 }
 b(0,1.58,-3.39,1.84,.50,.045,'#263f47')
 b(0,.46,-3.42,2.19,.18,.15,dark)
 for(const x of [-.78,.78])b(x,.80,-3.40,.35,.19,.06,'#fce4a5','lit')
 for(let z=-1.85;z<=1.95;z+=.23)b(0,.708,z,1.94,.014,.026,'#777c73')
 group(ramp)
 b(0,0,.89,2.04,.065,1.81,gray)
 for(let i=0;i<11;i++)b(0,.041,i*.16+.08,1.90,.016,.026,'#717a72')
 for(const x of [-1,1])b(x,.047,.89,.06,.10,1.81,'#52605a')
 group(null);truck.add(ramp)
 ramp.position.set(0,.70,2);ramp.rotation.x=Math.asin(.70/1.81)
 truck.position.set(3.28,0,-8.65);truck.visible=false
}
export function resetDelivery(){
 manifest=[];cargo.clear();arrival=secondHorn=departing=0
 truck.visible=false;setDeliveryPresent(false)
}
export function deliveryTick(dt:number){
 if(arrival>0){
 arrival=Math.max(0,arrival-dt)
 if(!arrival){
 truck.visible=true;setDeliveryPresent(true);ramp.rotation.x=Math.asin(.70/1.81)
 manifest.forEach((id,i)=>{
 const box=new SupplyBox(id)
 loose(box,new T.Vector3(3.28+(i%3-1)*.57,.72,-8.65-1.42+Math.floor(i/3)*.65))
 cargo.add(box)
 })
 manifest=[];truckHorn();secondHorn=.30
 }
 }
 if(secondHorn>0){secondHorn-=dt;if(secondHorn<=0)truckHorn()}
 if(!truck.visible)return
 const looseSet=new Set(looseItems())
 for(const it of cargo)if(!looseSet.has(it)||Math.abs(it.model.position.x-3.28)>1.1||it.model.position.z>-6.55)cargo.delete(it)
 const near=player.x>1.8&&player.x<4.8&&player.z< -4.6&&player.z> -12.3
 const onTruck=[...looseSet].some(it=>Math.abs(it.model.position.x-3.28)<1.1&&it.model.position.z< -6.55&&it.model.position.z> -10.7)
 if(!cargo.size&&!near&&!onTruck){departing+=dt;if(departing>=2){truck.visible=false;setDeliveryPresent(false);departing=0}}
 else departing=0
}
