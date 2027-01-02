import {equipment,upgrades} from './rules'
import {developerContent} from './developer-content'
import {recordAction} from './server-game'
import {furniture,type FurnitureId} from './rules'
export {furniture,type FurnitureId} from './rules'
const bought=new Set<FurnitureId>(),installed=new Set<FurnitureId>()
let key=false,unlocked=false
export const owned=(id:FurnitureId)=>installed.has(id)
export const ordered=(id:FurnitureId)=>bought.has(id)
export function installFurniture(id:FurnitureId){if(!ordered(id)||owned(id))return false;installed.add(id);recordAction({type:'install',id});return true}
export const shopReady=()=>furniture.every(f=>owned(f.id))
export const hasKey=()=>key
export const entered=()=>unlocked
export function grantKey(){if(!key)recordAction({type:'key'});key=true}
export function unlockShop(){if(!key)return false;if(!unlocked)recordAction({type:'unlock'});unlocked=true;return true}
export function buyFurniture(ids:readonly FurnitureId[],spend:(amount:number)=>boolean){
 if(!unlocked||!ids.length||new Set(ids).size!==ids.length)return false
 const items=ids.map(id=>equipment.find(f=>f.id===id&&!ordered(id)))
 if(items.some(item=>!item)||!spend(items.reduce((cost,item)=>cost+(item?.price??0),0)))return false
 for(const id of ids){bought.add(id);recordAction({type:'furniture',id})}
 return true
}
export function unlockFryer(){
 if(!ordered('fryer')){
  bought.add('fryer')
  recordAction({type:'furniture',id:'fryer'})
 }
}
export function returnFurniture(id:FurnitureId){
 if(!installed.has(id))bought.delete(id)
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
 if(id==='mixerOutput')return 'mixer'
 if(upgrades.some(entry=>entry.id===id))return id as FurnitureId
 if(id==='fryer')return 'fryer'
 if(/^(spit$|bread|grill)/.test(id))return 'grill'
 if(/^(veg|fresh|chop|knifeRack$|sauceRefill|tool$|tool2$|recipeBook$)/.test(id))return 'veg'
 if(/^(drinks$|ayran[12]?$|water$|cola$|radio$)/.test(id))return 'drinks'
 if(/^(cold$|coldShelf)/.test(id)||developerContent&&id==='mysteryBottle')return 'cold'
}
export const stationAvailable=(id:string)=>{const station=stationFor(id);return !station||owned(station)}
