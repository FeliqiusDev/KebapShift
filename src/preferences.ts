const duration=30*24*60*60*1000

export function readPreference<T>(key:string):T|undefined{
 try{
  const raw=localStorage.getItem(key)
  if(raw===null)return
  const entry=JSON.parse(raw) as {value:T;expiresAt:number}|null
  if(entry&&typeof entry==='object'&&Number.isFinite(entry.expiresAt)&&entry.expiresAt>Date.now())
   return entry.value
  localStorage.removeItem(key)
 }catch{
  // Legacy entries are not used as permission to remember a preference.
  try{localStorage.removeItem(key)}catch{}
 }
}

export function rememberPreference<T>(key:string,value?:T){
 try{
  if(value===undefined)localStorage.removeItem(key)
  else localStorage.setItem(key,JSON.stringify({value,expiresAt:Date.now()+duration}))
  return true
 }catch{return false}
}
