export const furniture=[
 {id:'sink',name:'Spüle',price:25000},
 {id:'prep',name:'Belegstation',price:25000},
 {id:'grill',name:'Doppelgrill + Brot',price:25000},
 {id:'veg',name:'Gemüsestation',price:25000},
 {id:'drinks',name:'Getränkekühlschrank',price:20000},
 {id:'cold',name:'Lagerkühlung +4°C',price:20000}
] as const
export type FurnitureId=typeof furniture[number]['id']
const bought=new Set<FurnitureId>(),installed=new Set<FurnitureId>()
let key=false,unlocked=false
export const owned=(id:FurnitureId)=>installed.has(id)
export const ordered=(id:FurnitureId)=>bought.has(id)
export function installFurniture(id:FurnitureId){if(!ordered(id)||owned(id))return false;installed.add(id);return true}
export const shopReady=()=>furniture.every(f=>owned(f.id))
export const hasKey=()=>key
export const entered=()=>unlocked
export function grantKey(){key=true}
export function unlockShop(){if(!key)return false;unlocked=true;return true}
export function buyFurniture(id:FurnitureId,spend:(amount:number)=>boolean){
 const product=furniture.find(f=>f.id===id)
 if(!unlocked||!product||ordered(id)||!spend(product.price))return false
 bought.add(id);return true
}
export function resetProgression(){bought.clear();installed.clear();key=unlocked=false}
export function progressionSnapshot(){return {bought:[...bought],installed:[...installed],key,unlocked}}
export function restoreProgression(state:ReturnType<typeof progressionSnapshot>){
 resetProgression()
 for(const id of state.bought)bought.add(id)
 for(const id of state.installed)installed.add(id)
 key=state.key;unlocked=state.unlocked
}
export function stationFor(id:string):FurnitureId|undefined{
 if(/^(sink|tap$|plate$|dirtyStack$)/.test(id))return 'sink'
 if(/^(prep|food|board$|paper$|toolBoard)/.test(id))return 'prep'
 if(/^(spit$|bread|grill)/.test(id))return 'grill'
 if(/^(veg|fresh|chop|knifeRack$|sauceRefill|tool$|tool2$)/.test(id))return 'veg'
 if(/^(drinks$|ayran$)/.test(id))return 'drinks'
 if(/^(cold$|coldShelf)/.test(id))return 'cold'
}
export const stationAvailable=(id:string)=>{const station=stationFor(id);return !station||owned(station)}
