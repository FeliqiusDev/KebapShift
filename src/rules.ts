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

const originalOrders=[
 {name:'Murat',contents:[0,1,5,6],ayran:false},
 {name:'Lisa',contents:[0,2,3,4,5,7],ayran:false},
 {name:'Emre',contents:[1,2,4,5,8],ayran:true},
 {name:'Nina',contents:[0,1,3,4,8],ayran:false},
 {name:'Aylin',contents:[1,3,5,7],ayran:true},
 {name:'Jonas',contents:[0,2,5,8],ayran:false},
 {name:'Leyla',contents:[0,1,4,6],ayran:true},
 {name:'Deniz',contents:[2,3,4,5,6],ayran:false},
 {name:'Sophie',contents:[0,1,2,5,7],ayran:true},
 {name:'Meryem',contents:[1,3,4,5,8],ayran:false}
]
export function generateOrders(){
 const orders=originalOrders.map(order=>({...order,contents:[...order.contents],sauces:[6] as number[],extras:[] as {ingredient:number,quantity:number}[]}))
 const seen=new Set([orders[0].contents.join(',')+'|6|false'])
 for(let i=1;i<orders.length;i++){
 let contents:number[],sauces:number[],extras:{ingredient:number,quantity:number}[],ayran:boolean,key:string
 do{
 extras=[]
 const vegetables=[0,1,2,3,4,9]
 for(let j=vegetables.length-1;j>0;j--){const k=Math.floor(Math.random()*(j+1));[vegetables[j],vegetables[k]]=[vegetables[k],vegetables[j]]}
 contents=vegetables.slice(0,1+Math.floor(Math.random()*vegetables.length)).sort((a,b)=>a-b)
 if(Math.random()<.8)contents.push(5)
 if(Math.random()<.85)contents.push(6+Math.floor(Math.random()*3))
 contents.sort((a,b)=>a-b)
  sauces=[6];while(sauces.length<3&&Math.random()<.28)sauces.push(7+Math.floor(Math.random()*2))
  if(i>=2&&Math.random()<.28){const ingredient=Math.random()<.48?5:Math.floor(Math.random()*5);extras=[{ingredient,quantity:1}]}else extras=[]
  ayran=Math.random()<.5;key=contents.join(',')+'|'+sauces.join(',')+'|'+extras.map(e=>e.ingredient+'x'+e.quantity).join(',')+'|'+ayran
 }while(seen.has(key))
 seen.add(key);orders[i]={name:originalOrders[i].name,contents,sauces,extras,ayran}
 }
 return orders
}
