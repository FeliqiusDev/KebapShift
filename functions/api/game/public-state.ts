// Keep developer items and effects out of saves and room snapshots sent by the public API.
export function publicState(value:unknown):unknown{
 if(Array.isArray(value)){
  // World items can be removed entirely. Inventory slots must retain their indices.
  return value.filter(entry=>!developerBottle(entry?.item)).map(publicState)
 }
 if(!value||typeof value!=='object')return value
 if(developerBottle(value))return null
 return Object.fromEntries(Object.entries(value).flatMap(([key,entry])=>
  ['mysteryBottleTaken','yellowSauce','yellowHair','yardOil'].includes(key)?[]:[[key,publicState(entry)]]
 ))
}

function developerBottle(value:unknown){
 return !!value&&typeof value==='object'&&'kind' in value&&value.kind==='mysteryBottle'
}
