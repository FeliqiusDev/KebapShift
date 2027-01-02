export const fryDuration=8,burnAt=fryDuration+6
export const kitchenFurniture=[
 {id:'sink',name:'Spüle',price:25000},
 {id:'prep',name:'Belegstation',price:25000},
 {id:'grill',name:'Doppelgrill + Brot',price:25000},
 {id:'veg',name:'Gemüsestation',price:25000},
 {id:'drinks',name:'Getränkekühlschrank',price:20000},
 {id:'cold',name:'Lagerkühlung +4°C',price:20000}
] as const
export const diningFurnitureGroups=[
 {ids:['table1','table2'],name:'Tische',label:'Tisch',price:4500},
 {ids:['chair1','chair2','chair3','chair4','chair5','chair6','chair7','chair8'],name:'Stühle',label:'Stuhl',price:1500},
 {ids:['planter1','planter2'],name:'Pflanzkübel',label:'Pflanzkübel',price:2000},
 {ids:['poster1','poster2','poster3','poster4','poster5','poster6'],name:'Wandposter',label:'Wandposter',price:500}
] as const
export const diningFurnitureOrders=diningFurnitureGroups.map(group=>({
 name:group.name,
 items:group.ids.map((id,i)=>({id,name:group.label,number:i+1,price:group.price}))
}))
export const diningFurniture=diningFurnitureOrders.flatMap(order=>order.items)
export const furniture=[...kitchenFurniture,...diningFurniture]
export const dishwasher={id:'dishwasher',name:'Spülmaschine',price:100000,seconds:20} as const
export const mixer={id:'mixer',name:'Mixer',price:50000,capacity:3} as const
export const chopDuration=1.6
export const upgrades=[dishwasher,mixer]
export const equipment=[...furniture,...upgrades]
export type FurnitureId=typeof equipment[number]['id']|'fryer'
export type CaptureFurniture=(id:FurnitureId,build:()=>void)=>void
export const startingFunds=180000

export const ayranShelfSize=8
export const ayranShelfIds=['ayran','ayran1','ayran2'] as const
export const legacyAyranCartonSize=12
export const products=[
 {id:'bread',name:'Fladenbrot',units:8,price:480,color:'#dba05d'},
 {id:'durum',name:'D\u00fcr\u00fcm',units:10,price:600,color:'#efcf94'},
 {id:'fresh0',name:'Tomaten',units:6,price:240,color:'#c33f2a'},
 {id:'fresh1',name:'Salat',units:6,price:300,color:'#73a34f'},
 {id:'fresh2',name:'Zwiebeln',units:6,price:180,color:'#dfcec0'},
 {id:'fresh3',name:'Rotkohl',units:6,price:270,color:'#8b416d'},
 {id:'fresh4',name:'Gurken',units:6,price:240,color:'#4b8449'},
 {id:'fresh5',name:'Gelbe Paprika',units:6,price:240,color:'#f9be28'},
 {id:'sauce0',name:'Knoblauchsoße',units:10,price:650,color:'#e6d9ac'},
 {id:'sauce1',name:'Scharfe Soße',units:10,price:650,color:'#cc4d30'},
 {id:'sauce2',name:'Kräutersoße',units:10,price:650,color:'#86a36b'},
 {id:'ayran',name:'Ayran',units:ayranShelfSize,price:720,color:'#b9e2e8'},
 {id:'cola',name:'Cola',units:12,price:840,color:'#b53428'},
 {id:'water',name:'Wasser',units:12,price:480,color:'#70bbd1'},
 {id:'spit',name:'Dönerspieß',units:1,price:3900,color:'#ac6636'},
 {id:'paper',name:'Dönerpapier',units:12,price:120,color:'#f2e7cb'},
 {id:'plates',name:'Teller',units:6,price:600,color:'#e6e1d3'},
 {id:'fries',name:'Fertig-Pommes',units:6,price:540,color:'#efb33d'},
 {id:'fryer',name:'Fritteuse',units:1,price:0,color:'#aeb7b4'},
 {id:'emptyBox',name:'Leerer Karton',units:0,price:100,color:'#b38b55'}
] as const
export type ProductId=typeof products[number]['id']
export const product=(id:ProductId)=>products.find(p=>p.id===id)!
// Closed cartons measure .43 x .36 x .29 m. Keep below the 2.71 m ceiling.
export const cargoLayout={columns:4,rows:9,layers:6,pitchX:.47,pitchZ:.42,pitchY:.30,deck:.72}
export const deliveryLimit=cargoLayout.columns*cargoLayout.rows*cargoLayout.layers
export function supplyCargoPosition(index:number){
 const {columns,rows,pitchX,pitchZ,pitchY,deck}=cargoLayout
 const slot=index%(columns*rows)
 return {x:(slot%columns-(columns-1)/2)*pitchX,z:(Math.floor(slot/columns)-(rows-1)/2)*pitchZ,y:deck+Math.floor(index/(columns*rows))*pitchY}
}
export const morning=7*60,closingTime=20*60
export const openingDelay=10
export const sauceCapacity=10,sauceTankCapacity=100,legacySauceCapacity=8
export type DayTotals={sales:number,expenses:number,served:number,missed:number}
export type DayState=DayTotals&{number:number,minute:number,open:boolean,openingWait?:number}
export const emptyTotals=():DayTotals=>({sales:0,expenses:0,served:0,missed:0})
export const supplyUnlockLevel=(id:string)=>id==='fryer'||id==='fries'?25:id==='cola'?20:id==='ayran'?3:id==='water'?5:id==='durum'?10:1
export const starterProducts=products.filter(p=>p.id!=='emptyBox'&&supplyUnlockLevel(p.id)===1)
export function validSupplyOrder(ids:readonly unknown[],learning:boolean,purchased:boolean){
 if(!ids.length||ids.length>deliveryLimit||ids.some(id=>!products.some(p=>p.id===id)))return false
 if(!learning)return true
 if(purchased)return ids.every(id=>id==='emptyBox')
 return ids.length===starterProducts.length&&starterProducts.every(p=>ids.includes(p.id))
}

const guestNames=['Murat','Lisa','Emre','Nina','Aylin','Jonas','LieferAli','Deniz','Sophie','Meryem','Samira']
const shiftGuestSlots=[0,1,2,3,4,5,7,6,8,9,10]
export const courierGuestSlot=6
// One courier slot and nine regular slots. Keep the bucket order stable for saved recipes.
const arrivalSlots=[1,2,3,4,5,courierGuestSlot,7,8,9,10]
export const guestSlot=(index:number,orderCount:number)=>orderCount===guestNames.length?(shiftGuestSlots[index]??index):index
export const orderPrice=(ayran:boolean,courier=false,vip=false,water=false,cola=false,fries?:OrderRecipe['fries'])=>((fries==='only'?0:750)+(fries?300:0)+(ayran?200:0)+(water?150:0)+(cola?250:0))*(courier?2:vip?5:1)
export const isSauce=(id:number)=>id===6||id===7||id===8
const toppingIds=[0,1,2,3,4,5,9]
export type OrderRecipe={
 fries?:'side'|'only'
 durum?:boolean
 name:string
 contents:number[]
 sauces:number[]
 extras:{ingredient:number,quantity:number}[]
 ayran:boolean
 water?:boolean
 cola?:boolean
}
export const aliSpawnAllowed=(level:number,pending:boolean,streamer:boolean,language:string)=>level>=10&&pending&&streamer&&language==='en'
export const aliVipOrder:OrderRecipe={durum:true,name:'Ali',contents:[2,4,5],sauces:[6],extras:[{ingredient:5,quantity:1}],ayran:false,water:true}
type StoredOrder=Pick<OrderRecipe,'contents'|'ayran'>&Partial<Omit<OrderRecipe,'contents'|'ayran'>>
export function normalizeOrders(recipes:readonly StoredOrder[]):OrderRecipe[]{
 if(!Array.isArray(recipes)||![1,guestNames.length-1,guestNames.length].includes(recipes.length))throw Error('Ungültige Bestellungen')
 return recipes.map((recipe:StoredOrder,index:number)=>{
  if(!Array.isArray(recipe?.contents)||typeof recipe.ayran!=='boolean'||
   recipe.contents.some(id=>!toppingIds.includes(id)&&!isSauce(id)))throw Error('Ungültige Bestellungen')
  const contents=[...new Set<number>(recipe.contents.filter((id:number)=>!isSauce(id)))].sort((a,b)=>a-b)
  const legacySauces=recipe.contents.filter(isSauce)
  const sauces=recipe.sauces??legacySauces
  const extras=recipe.extras??[]
  if(!Array.isArray(sauces)||sauces.some(id=>!isSauce(id))||
   !Array.isArray(extras)||extras.some(extra=>!extra||!toppingIds.includes(extra.ingredient)||
    !Number.isInteger(extra.quantity)||extra.quantity<1||extra.quantity>2))throw Error('Ungültige Bestellungen')
  // Extras add more of a topping already present in the base recipe.
  const extra=extras.filter(item=>contents.includes(item.ingredient))
  if(new Set(extra.map(e=>e.ingredient)).size!==extra.length||
   contents.length+new Set(sauces).size+extra.reduce((n,e)=>n+e.quantity,0)>12)throw Error('Ungültige Bestellungen')
  if(recipe.water!==undefined&&typeof recipe.water!=='boolean'||recipe.water&&recipe.ayran)throw Error('Ungültige Bestellungen')
  if(recipe.cola!==undefined&&typeof recipe.cola!=='boolean'||recipe.cola&&(recipe.ayran||recipe.water))throw Error('Ungültige Bestellungen')
  return {name:guestNames[guestSlot(index,recipes.length)],contents,sauces:[...new Set(sauces)].sort((a,b)=>a-b),
   ...(recipe.water?{water:true}:{}),...(recipe.cola?{cola:true}:{}),
   extras:extra.map(e=>({...e})),ayran:recipe.ayran}
 })
}
export const expectedContents=(order:OrderRecipe)=>[
 ...order.contents,...order.sauces,...order.extras.flatMap(extra=>Array.from({length:extra.quantity},()=>extra.ingredient))
]
export function orderExperience(order:OrderRecipe){
 const portions=order.contents.length+order.sauces.length+order.extras.reduce((sum,extra)=>sum+extra.quantity,0)
 return order.fries==='only'?25:30+5*(portions+Number(!!order.fries)+Number(order.ayran)+Number(!!order.water)+Number(!!order.cola))
}
export function experienceProgress(total:number){
 let level=1,remaining=total
 for(;;level++){
  const steps=level-1
  const required=50+steps*20+steps**2*10
  if(remaining<required)return {level,remaining,required}
  remaining-=required
 }
}
export function matchesOrder(order:OrderRecipe,contents:readonly number[],ayran:boolean,water=false,cola=false,fries?:OrderRecipe['fries']){
 if(order.fries!==fries)return false
 const expected=expectedContents(order)
 if(!!order.cola!==cola||order.ayran!==ayran||!!order.water!==water||contents.length!==expected.length)return false
 const remaining=new Map<number,number>()
 for(const id of contents)remaining.set(id,(remaining.get(id)??0)+1)
 for(const id of expected){
  const count=remaining.get(id)??0
  if(!count)return false
  remaining.set(id,count-1)
 }
 return true
}
export function generateOrders(practiceOnly=false){
 const orders:OrderRecipe[]=[{name:guestNames[0],contents:[0,1,5],sauces:[6],extras:[],ayran:false}]
 if(practiceOnly)return orders
 const recipeKey=(recipe:OrderRecipe)=>expectedContents(recipe).sort((a,b)=>a-b).join(',')+'|'+recipe.ayran
 const seen=new Set([recipeKey(orders[0])])
 for(let i=1;i<guestNames.length;i++){
  let recipe:OrderRecipe,key:string
  do{
   recipe=randomRecipe(guestNames[guestSlot(i,guestNames.length)],Math.random,i>=2)
   key=recipeKey(recipe)
  }while(seen.has(key))
  seen.add(key)
  orders.push(recipe)
 }
 return orders
}
function randomRecipe(name:string,random:()=>number,extraAllowed=true):OrderRecipe{
   const vegetables=[0,1,2,3,4,9]
   for(let j=vegetables.length-1;j>0;j--){
    const k=Math.floor(random()*(j+1))
    ;[vegetables[j],vegetables[k]]=[vegetables[k],vegetables[j]]
   }
   const contents=vegetables.slice(0,1+Math.floor(random()*vegetables.length))
   if(random()<.8)contents.push(5)
   const sauces=[6]
   const otherSauces=random()<.5?[7,8]:[8,7]
   for(const id of otherSauces){if(random()>=.28)break;sauces.push(id)}
   const available=[...new Set(contents)].filter(id=>toppingIds.includes(id))
   const extras:OrderRecipe['extras']=[]
   if(extraAllowed&&available.length&&random()<.28){
    const ingredient=available[Math.floor(random()*available.length)]
    extras.push({ingredient,quantity:1})
   }
   return {name,contents:contents.sort((a,b)=>a-b),sauces:sauces.sort((a,b)=>a-b),extras,ayran:random()<.5}
}
// Keep each ingredient at one base and one extra portion, within the shared
// twelve-portion cooking and server validation limit.
function levelRecipe(name:string,random:()=>number,level:number):OrderRecipe{
 const difficulty=Math.min(9,Math.max(0,level-1))/9
 const shuffle=(ids:number[])=>{
  for(let i=ids.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]]}
  return ids
 }
 const packed=level>=10&&random()<.14
 const vegetables=shuffle([0,1,2,3,4,9])
 const maxVegetables=2+Math.floor(difficulty*4)
 const count=packed?6:1+Math.floor(random()*maxVegetables)
 const contents=vegetables.slice(0,count)
 if(random()<.85||packed)contents.push(5)
 const sauces=shuffle([6,7,8]).slice(0,packed?3:1+Math.floor(random()*(1+Math.floor(difficulty*2))))
 const extras:OrderRecipe['extras']=[]
 const candidates=shuffle([...contents])
 const maxExtras=level<3?0:1+Math.floor(difficulty*3)
 const extraCount=packed?2:level>=3&&random()<difficulty*.7?1+Math.floor(random()*maxExtras):0
 for(const ingredient of candidates.slice(0,Math.min(extraCount,12-contents.length-sauces.length))){
  extras.push({ingredient,quantity:1})
 }
 return {name,contents:contents.sort((a,b)=>a-b),sauces:sauces.sort((a,b)=>a-b),extras,ayran:random()<.35}
}
// Use a stable slot so the ticket survives reloads and server replay.
export function shiftRecipe(recipes:readonly OrderRecipe[],index:number,seed:number|undefined,xp:number):OrderRecipe{
 let order=recipeAt(recipes,index,seed)
 if(index>0){
  let state=((seed??1)^Math.imul(index+1,2246822519))>>>0
  const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
  order=levelRecipe(order.name,random,experienceProgress(xp).level)
 }
 if(experienceProgress(xp).level<3)order={...order,ayran:false}
 // Independent roll keeps seeded orders stable across reloads and server replay.
 if(index>0&&experienceProgress(xp).level>=25){
  const roll=((Math.imul(index+1,3266489917)^(seed??1))>>>0)/4294967296
  if(roll<.10)return {name:order.name,contents:[],sauces:[],extras:[],ayran:false,fries:'only'}
  if(roll<.35)order={...order,fries:'side'}
 }
 if(experienceProgress(xp).level>=20){
  const colaRoll=((Math.imul(index+1,1597334677)^(seed??1))>>>0)/4294967296
  if(colaRoll<.25)return shiftBread({...order,ayran:false,water:false,cola:true},index,xp)
 }
 if(experienceProgress(xp).level>=5&&!order.water){
  const roll=((Math.imul(index+1,2654435761)^(seed??1))>>>0)/4294967296
  if(roll<.3)return shiftBread({...order,ayran:false,water:true},index,xp)
 }
 return shiftBread(order,index,xp)
}
function shiftBread(order:OrderRecipe,index:number,xp:number){
 if(experienceProgress(xp).level<10||index%3!==0)return order
 return {...order,durum:true}
}
export function recipeAt(recipes:readonly OrderRecipe[],index:number,seed=1):OrderRecipe{
 if(recipes[index])return recipes[index]
 let state=(seed+Math.imul(index,1664525))>>>0
 const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
 const slot=arrivalSlots[Math.floor(random()*arrivalSlots.length)]
 return randomRecipe(guestNames[slot],random)
}
export const recipeSlot=(recipe:OrderRecipe)=>guestNames.indexOf(recipe.name)
export const courierRecipe=(recipe:OrderRecipe)=>recipeSlot(recipe)===courierGuestSlot
export const recipeTime=(recipe:OrderRecipe,vip=false)=>vip?180:courierRecipe(recipe)?120:240
export function orderTip(cents:number,limit:number,remaining:number|undefined,vipOriginal?:number){
 const pace=remaining===undefined?0:Math.max(0,Math.min(1,remaining/limit))
 if(vipOriginal!==undefined)return Math.round(vipOriginal*(.5+.25*pace))
 return Math.round(cents*.2*pace)
}
