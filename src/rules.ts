export const furniture=[
 {id:'sink',name:'Spüle',price:25000},
 {id:'prep',name:'Belegstation',price:25000},
 {id:'grill',name:'Doppelgrill + Brot',price:25000},
 {id:'veg',name:'Gemüsestation',price:25000},
 {id:'drinks',name:'Getränkekühlschrank',price:20000},
 {id:'cold',name:'Lagerkühlung +4°C',price:20000}
] as const
export type FurnitureId=typeof furniture[number]['id']

export const products=[
 {id:'bread',name:'Fladenbrot',units:8,price:480,color:'#dba05d'},
 {id:'fresh0',name:'Tomaten',units:6,price:240,color:'#c33f2a'},
 {id:'fresh1',name:'Salat',units:6,price:300,color:'#73a34f'},
 {id:'fresh2',name:'Zwiebeln',units:6,price:180,color:'#dfcec0'},
 {id:'fresh3',name:'Rotkohl',units:6,price:270,color:'#8b416d'},
 {id:'fresh4',name:'Gurken',units:6,price:240,color:'#4b8449'},
 {id:'fresh5',name:'Gelbe Paprika',units:6,price:240,color:'#f9be28'},
 {id:'sauce0',name:'Knoblauchsoße',units:10,price:650,color:'#e6d9ac'},
 {id:'sauce1',name:'Scharfe Soße',units:10,price:650,color:'#cc4d30'},
 {id:'sauce2',name:'Kräutersoße',units:10,price:650,color:'#86a36b'},
 {id:'ayran',name:'Ayran',units:12,price:720,color:'#b9e2e8'},
 {id:'spit',name:'Dönerspieß',units:1,price:3900,color:'#ac6636'},
 {id:'paper',name:'Dönerpapier',units:12,price:120,color:'#f2e7cb'},
 {id:'plates',name:'Teller',units:6,price:600,color:'#e6e1d3'},
 {id:'emptyBox',name:'Leerer Karton',units:0,price:100,color:'#b38b55'}
] as const
export type ProductId=typeof products[number]['id']
export const product=(id:ProductId)=>products.find(p=>p.id===id)!
export const deliveryLimit=14
export const starterProducts=products.filter(p=>p.id!=='emptyBox')
export function validSupplyOrder(ids:readonly unknown[],learning:boolean,purchased:boolean){
 if(!ids.length||ids.length>deliveryLimit||ids.some(id=>!products.some(p=>p.id===id)))return false
 if(!learning)return true
 if(purchased)return ids.every(id=>id==='emptyBox')
 return ids.length===starterProducts.length&&starterProducts.every(p=>ids.includes(p.id))
}

const guestNames=['Murat','Lisa','Emre','Nina','Aylin','Jonas','Leyla','Deniz','Sophie','Meryem']
export const isSauce=(id:number)=>id===6||id===7||id===8
const toppingIds=[0,1,2,3,4,5,9]
export type OrderRecipe={
 name:string
 contents:number[]
 sauces:number[]
 extras:{ingredient:number,quantity:number}[]
 ayran:boolean
}
type StoredOrder=Pick<OrderRecipe,'contents'|'ayran'>&Partial<Omit<OrderRecipe,'contents'|'ayran'>>
export function normalizeOrders(recipes:readonly StoredOrder[]):OrderRecipe[]{
 if(!Array.isArray(recipes)||recipes.length!==guestNames.length)throw Error('Ungültige Bestellungen')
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
  // The kitchen accepts one serving per ingredient, including requested extras.
  const extraIds=[...new Set(extras.map(extra=>extra.ingredient))].filter(id=>!contents.includes(id))
  return {name:guestNames[index],contents,sauces:[...new Set(sauces)].sort((a,b)=>a-b),
   extras:extraIds.sort((a,b)=>a-b).map(ingredient=>({ingredient,quantity:1})),ayran:recipe.ayran}
 })
}
export const expectedContents=(order:OrderRecipe)=>[...order.contents,...order.sauces,...order.extras.map(extra=>extra.ingredient)]
export function matchesOrder(order:OrderRecipe,contents:readonly number[],ayran:boolean){
 const expected=expectedContents(order)
 return order.ayran===ayran&&contents.length===expected.length&&expected.every(id=>contents.includes(id))
}
export function generateOrders(){
 const orders:OrderRecipe[]=[{name:guestNames[0],contents:[0,1,5],sauces:[6],extras:[],ayran:false}]
 const recipeKey=(recipe:OrderRecipe)=>expectedContents(recipe).sort((a,b)=>a-b).join(',')+'|'+recipe.ayran
 const seen=new Set([recipeKey(orders[0])])
 for(let i=1;i<guestNames.length;i++){
  let recipe:OrderRecipe,key:string
  do{
   const vegetables=[0,1,2,3,4,9]
   for(let j=vegetables.length-1;j>0;j--){
    const k=Math.floor(Math.random()*(j+1))
    ;[vegetables[j],vegetables[k]]=[vegetables[k],vegetables[j]]
   }
   const contents=vegetables.slice(0,1+Math.floor(Math.random()*vegetables.length))
   if(Math.random()<.8)contents.push(5)
   const sauces=[6]
   const otherSauces=Math.random()<.5?[7,8]:[8,7]
   for(const id of otherSauces){if(Math.random()>=.28)break;sauces.push(id)}
   const available=toppingIds.filter(id=>!contents.includes(id))
   const extras:OrderRecipe['extras']=[]
   if(i>=2&&available.length&&Math.random()<.28){
    const ingredient=available.includes(5)&&Math.random()<.48?5:available[Math.floor(Math.random()*available.length)]
    extras.push({ingredient,quantity:1})
   }
   recipe={name:guestNames[i],contents:contents.sort((a,b)=>a-b),sauces:sauces.sort((a,b)=>a-b),extras,ayran:Math.random()<.5}
   key=recipeKey(recipe)
  }while(seen.has(key))
  seen.add(key)
  orders.push(recipe)
 }
 return orders
}
