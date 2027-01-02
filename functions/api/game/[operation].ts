import {equipment,dishwasher,upgrades,mixer,chopDuration} from '../../../src/rules'
import {aliSpawnAllowed} from '../../../src/rules'
import {supplyUnlockLevel,deliveryLimit,burnAt} from '../../../src/rules'
import {shiftRecipe,experienceProgress} from '../../../src/rules'
import {multiplayerEnabled} from '../../../src/feature-flags'
import type {Pose,GuestCommand} from '../../../src/room-protocol'
import {isLocalDeveloperHost,isOfficialHost} from '../../../src/developer-host'
import {publicState} from './public-state'
import {tutorialStages, normalizeTutorialStage} from '../../../src/tutorial-state'
import {isLook,outfitAvailable,outfitPrice} from '../../../src/avatar-catalog'
import {furniture,kitchenFurniture,diningFurniture,startingFunds,products,legacyAyranCartonSize,generateOrders,normalizeOrders,matchesOrder,validSupplyOrder,courierRecipe,orderPrice,orderExperience,orderTip,recipeAt,recipeTime,aliVipOrder,emptyTotals,morning,openingDelay,sauceCapacity,sauceTankCapacity,legacySauceCapacity,type DayTotals} from '../../../src/rules'

// Minimal structural D1 interfaces keep the Pages build independent of Wrangler.
interface Statement {
 bind(...values:unknown[]):Statement
 first<T>():Promise<T|null>
 run():Promise<{meta:{changes:number}}>
}
interface Database {
 prepare(sql:string):Statement
 batch(statements:Statement[]):Promise<unknown[]>
}
type Context={request:Request,env:{DB?:Database,DEVELOPER_CONTENT?:string},params:{operation:string}}
type Json=Record<string,any>
const MAX_BYTES=256*1024
const cookieName='__Host-kebap-session'

const schema=[
 'CREATE TABLE IF NOT EXISTS game_runs (id TEXT PRIMARY KEY, owner TEXT NOT NULL, revision INTEGER NOT NULL, ledger TEXT NOT NULL, updated INTEGER NOT NULL, last_request TEXT)',
 'CREATE TABLE IF NOT EXISTS game_saves (code_hash TEXT PRIMARY KEY, run_id TEXT NOT NULL, revision INTEGER NOT NULL, ledger TEXT NOT NULL, state TEXT NOT NULL, created INTEGER NOT NULL)',
 'CREATE TABLE IF NOT EXISTS game_run_slots (run_id TEXT PRIMARY KEY, code_hash TEXT NOT NULL)',
 'CREATE TABLE IF NOT EXISTS game_private_codes (run_id TEXT PRIMARY KEY, seed TEXT NOT NULL)',
 'CREATE TABLE IF NOT EXISTS game_rates (bucket TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL)',
 'CREATE INDEX IF NOT EXISTS game_rates_expiry ON game_rates(expires)',
 'CREATE INDEX IF NOT EXISTS game_runs_updated ON game_runs(updated)',
 'CREATE TABLE IF NOT EXISTS game_rooms (code TEXT PRIMARY KEY, run_id TEXT NOT NULL UNIQUE, expires INTEGER NOT NULL, state TEXT NOT NULL, guest_owner TEXT, guest_id TEXT, guest_expires INTEGER, pose TEXT, command TEXT, command_id TEXT)'
]
let initialized:Promise<unknown>|undefined
function init(db:Database){
 if(!initialized)initialized=db.batch(schema.map(sql=>db.prepare(sql))).catch(error=>{initialized=undefined;throw error})
 return initialized
}
class Invalid extends Error{constructor(public status:number,message:string){super(message)}}
const invalid=()=>{throw new Invalid(422,'Spielstand konnte nicht verifiziert werden.')}
const assert=(condition:unknown)=>{if(!condition)invalid()}
const integer=(n:unknown,min:number,max:number)=>Number.isInteger(n)&&Number(n)>=min&&Number(n)<=max
const object=(o:unknown):o is Json=>!!o&&typeof o==='object'&&!Array.isArray(o)
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b)
const hex=(bytes:Uint8Array)=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
const random=()=>hex(crypto.getRandomValues(new Uint8Array(32)))
async function hash(value:string){return hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))))}
async function privateCode(session:string,seed:string){
 const encoder=new TextEncoder()
 const key=await crypto.subtle.importKey('raw',encoder.encode(session),{name:'HMAC',hash:'SHA-256'},false,['sign'])
 const digest=await crypto.subtle.sign('HMAC',key,encoder.encode('kebap-save:'+seed))
 return hex(new Uint8Array(digest).subarray(0,16))
}
const token=(request:Request)=>request.headers.get('Cookie')?.split(';').map(s=>s.trim()).find(s=>s.startsWith(cookieName+'='))?.slice(cookieName.length+1)
function response(data:unknown,status=200,session?:string){
 const headers=new Headers({'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',
  'Referrer-Policy':'no-referrer','Cross-Origin-Resource-Policy':'same-origin','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'"})
 if(session)headers.set('Set-Cookie',cookieName+'='+session+'; Path=/; Secure; HttpOnly; SameSite=Strict')
 return new Response(JSON.stringify(data),{status,headers})
}
async function read(request:Request){
 if(request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()!=='application/json')throw new Invalid(415,'Ungültige Anfrage.')
 if(Number(request.headers.get('Content-Length'))>MAX_BYTES)throw new Invalid(413,'Spielstand zu groß.')
 const reader=request.body?.getReader()
 if(!reader)throw new Invalid(400,'Ungültige Anfrage.')
 const decoder=new TextDecoder('utf-8',{fatal:true})
 let size=0,text=''
 try{
  for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length
   if(size>MAX_BYTES){await reader.cancel();throw new Invalid(413,'Spielstand zu groß.')}
   text+=decoder.decode(value,{stream:true})
  }
  const parsed=JSON.parse(text+decoder.decode(),(key,value)=>{
   if(key==='__proto__'||key==='constructor'||key==='prototype')throw Error()
   return value
  })
  if(!object(parsed))throw Error()
  return parsed
 }catch(e){if(e instanceof Invalid)throw e;throw new Invalid(400,'Ungültige Anfrage.')}
}
async function rate(db:Database,operation:string,identity:string,limit=30){
 const now=Math.floor(Date.now()/1000),window=Math.floor(now/60)
 const bucket=await hash(operation+'|'+identity+'|'+window)
 const hit=await db.prepare('INSERT INTO game_rates (bucket,count,expires) VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET count=count+1 RETURNING count').bind(bucket,(window+2)*60).first<{count:number}>()
 if(!hit||hit.count>limit)throw new Invalid(429,'Zu viele Anfragen. Bitte kurz warten.')
 // Expired buckets and abandoned unsaved sessions are cheap to prune occasionally.
 if(Math.random()<.03){
  await db.batch([db.prepare('DELETE FROM game_rates WHERE expires<?').bind(now),db.prepare('DELETE FROM game_runs WHERE updated<?').bind(now-30*86400),db.prepare('DELETE FROM game_run_slots WHERE run_id NOT IN (SELECT id FROM game_runs)'),db.prepare('DELETE FROM game_private_codes WHERE run_id NOT IN (SELECT id FROM game_runs)')])
 }
}
function newLedger(days=false){return {diningSetup:true,pendingCargo:{} as Record<string,number[]>,cents:0,xp:0,aliDue:false,claimed:false,key:false,unlocked:false,bought:[] as string[],installed:[] as string[],
 index:0,cancelled:[] as number[],recipes:generateOrders(days),seed:days?Math.floor(Math.random()*4294967296):undefined,
 daily:undefined as (DayTotals&{number:number})|undefined,purchased:false,washed:false,ownedOutfits:[] as number[],streamerMode:false,language:'en' as 'en'|'de',vipArrival:-1,saucePortions:true,stock:Object.fromEntries(products.map(p=>[p.id,0])) as Record<string,number>}}
type Ledger=ReturnType<typeof newLedger> & {orderEventAt?:number,developerProgress?:boolean}
function migrateSauceLedger(l:Ledger){
 if(l.saucePortions)return
 for(const id of ['sauce0','sauce1','sauce2'])l.stock[id]=Math.floor((l.stock[id]??0)*sauceCapacity/legacySauceCapacity)
 l.saucePortions=true
}
function migrateDiningRoom(ledger:Ledger,state:Json){
 if(ledger.diningSetup)return
 const decor=diningFurniture.map(item=>item.id)
 for(const key of ['bought','installed'] as const){
  ledger[key]=[...new Set([...ledger[key],...decor])]
  state.progression[key]=ledger[key]
 }
 ledger.diningSetup=true
}
const allFurniture=(ledger:Ledger,items:string[])=>(ledger.diningSetup?furniture:kitchenFurniture).every(item=>items.includes(item.id))
const ingredientProduct=(i:number)=>i===9?'fresh5':i===5?'spit':i<5?'fresh'+i:'sauce'+(i-6)
const portions=(id:string)=>id==='spit'?58:id.startsWith('fresh')?2:id.startsWith('sauce')?sauceCapacity:1
function spend(l:Ledger,cost:number){assert(cost>0&&l.cents>=cost);l.cents-=cost;l.daily!.expenses+=cost}
function use(l:Ledger,id:string,amount=1){assert(l.stock[id]>=amount);l.stock[id]-=amount}
function advance(l:Ledger){while(l.cancelled.includes(l.index))l.index++;l.cancelled=l.cancelled.filter(i=>i>=l.index-128)}
function replay(l:Ledger,actions:unknown,hasSave:boolean,previousUpdate:number,developer:boolean){
 assert(Array.isArray(actions)&&actions.length<=1000)
 l.daily??={number:1,...emptyTotals()}
 l.pendingCargo??={}
 const now=Date.now()
 const orderInterval=2000
 function orderEvent(){
  if(developer)return
  // Bound rewards and free replacements by server time, including batched saves.
  l.orderEventAt=Math.max(l.orderEventAt??0,previousUpdate*1000-orderInterval)+orderInterval
  assert(l.orderEventAt<=now)
 }
 function ordered(id:string){
  const timestamps=l.pendingCargo[id]??=[]
  if(timestamps.length>=100)timestamps.shift()
  timestamps.push(Math.min(now,previousUpdate*1000))
 }
 l.ownedOutfits??=[]
 l.xp??=0;l.aliDue??=false
 for(const a of actions as Json[]){
  assert(object(a))
  switch(a.type){
   case 'claim': assert(!l.claimed);l.claimed=true;l.cents+=l.diningSetup?startingFunds:150000;break
   case 'key': assert(!l.key);l.key=true;break
   case 'unlock': assert(l.key&&!l.unlocked);l.unlocked=true;break
   case 'furniture':{
    if(upgrades.some(entry=>entry.id===a.id))assert(experienceProgress(l.xp).level>=15)
    if(a.id==='fryer'){
     assert(experienceProgress(l.xp).level>=25&&!l.bought.includes(a.id))
     l.bought.push(a.id)
     ordered(a.id)
     break
    }
    const f=equipment.find(f=>f.id===a.id);assert(f&&l.unlocked&&!l.bought.includes(a.id));spend(l,f!.price);l.bought.push(a.id);ordered(a.id);break
   }
   case 'install': assert(l.bought.includes(a.id)&&!l.installed.includes(a.id));l.installed.push(a.id);break
   case 'language': assert(a.language==='en'||a.language==='de');l.language=a.language;break
   case 'vipArrival':
    assert(a.index===l.index&&l.vipArrival!==l.index&&aliSpawnAllowed(experienceProgress(l.xp).level,!!l.aliDue,!!l.streamerMode,l.language??'en'));l.vipArrival=l.index;break
   case 'streamer': assert(typeof a.enabled==='boolean');l.streamerMode=a.enabled;break
   case 'levelBoost':{
    assert(developer)
    l.developerProgress=true
    const progress=experienceProgress(l.xp),previousLevel=progress.level
    l.xp+=progress.required-progress.remaining
    if(previousLevel<10&&experienceProgress(l.xp).level>=10)l.aliDue=true
    break
   }
   case 'outfit':{
    const price=outfitPrice(a.id)
    assert(hasSave&&Number.isInteger(a.id)&&price!==undefined&&!l.ownedOutfits.includes(a.id))
    spend(l,price!);l.ownedOutfits.push(a.id)
    break
   }
   case 'collectCargo':
   case 'returnCargo':{
    const p=products.find(p=>p.id===a.id),f=equipment.find(f=>f.id===a.id)
    assert(p||f)
    const stamp=l.pendingCargo[a.id]?.shift()
    if(a.type==='collectCargo')break
    assert(stamp!==undefined&&now-stamp>=600000)
    if(f||a.id==='fryer'){
     assert(l.bought.includes(a.id)&&!l.installed.includes(a.id))
     l.bought=l.bought.filter(id=>id!==a.id)
    }else if(p){
     use(l,p.id,p.units*portions(p.id))
     if(!l.washed&&p.id!=='emptyBox')l.purchased=false
    }
    const refund=(p??f)!.price
    l.cents+=refund
    l.daily.expenses-=refund
    break
   }
   case 'supplies':{
    assert(allFurniture(l,l.installed)&&Array.isArray(a.ids)&&validSupplyOrder(a.ids,!l.washed,l.purchased))
    for(const id of a.ids){const p=products.find(p=>p.id===id);assert(p);assert(experienceProgress(l.xp).level>=supplyUnlockLevel(id));spend(l,p!.price);ordered(id);l.stock[id]??=0;l.stock[id]+=p!.units*portions(id)}
    l.purchased=true;break
   }
   case 'cancel': assert(l.washed&&a.index===l.index&&!l.cancelled.includes(a.index));orderEvent();if(l.aliDue)l.aliDue=false;l.cancelled.push(a.index);l.daily.missed++;l.stock.spit+=58;advance(l);break
   case 'expire': assert(l.washed&&a.index===l.index);orderEvent();if(l.aliDue)l.aliDue=false;l.cancelled.push(l.index);l.daily.missed++;advance(l);break
   case 'pickup':
   case 'serve':{
    // Older clients still submit regular counter sales at this position.
    const pickup=a.type==='pickup'
    assert(a.vip===undefined||typeof a.vip==='boolean')
    const vip=a.vip===true
    assert(!vip||!pickup&&l.vipArrival===l.index&&experienceProgress(l.xp).level>=10)
    const r=vip?aliVipOrder:shiftRecipe(l.recipes,l.index,l.seed,l.xp)
    const limit=recipeTime(r,vip)
    assert(!pickup||courierRecipe(r))
    assert(a.timeLeft===undefined||l.index>0&&Number.isFinite(a.timeLeft)&&a.timeLeft>=0&&a.timeLeft<=limit)
    assert(l.purchased&&allFurniture(l,l.installed)&&a.index===l.index&&Array.isArray(a.contents)&&a.contents.length<=12&&a.contents.every((i:unknown)=>integer(i,0,9))&&typeof a.ayran==='boolean'&&typeof a.wrapped==='boolean')
    assert(a.fries===undefined||a.fries==='only'||a.fries==='side')
    assert(l.stock.plates>=(a.fries==='side'?2:1))
    assert(a.durum===undefined||typeof a.durum==='boolean')
    if(a.fries){
     assert(experienceProgress(l.xp).level>=25&&l.installed.includes('fryer'))
     use(l,'fries')
    }
    if(a.fries==='only')assert(!a.wrapped&&!a.durum&&!a.contents.length)
    else{
     assert(a.wrapped)
     use(l,a.durum?'durum':'bread')
     use(l,'paper')
    }
    for(const i of a.contents)use(l,ingredientProduct(i))
    assert(a.water===undefined||typeof a.water==='boolean');assert(a.cola===undefined||typeof a.cola==='boolean');assert(Number(!!a.water)+Number(!!a.ayran)+Number(!!a.cola)<=1)
    if(a.ayran)use(l,'ayran')
    if(a.water)use(l,'water');if(a.cola)use(l,'cola')
    const correct=!!r.durum===!!a.durum&&matchesOrder(r,a.contents,a.ayran,!!a.water,!!a.cola,a.fries)
    assert(l.washed||correct)
    orderEvent()
    if(vip&&l.aliDue)l.aliDue=false
    if(correct){
     const original=orderPrice(r.ayran,false,false,!!r.water,!!r.cola,r.fries),base=orderPrice(r.ayran,pickup,vip,!!r.water,!!r.cola,r.fries),amount=base+(vip?orderTip(base,limit,a.timeLeft,original):orderTip(base,limit,a.timeLeft)),previousLevel=experienceProgress(l.xp).level
     l.cents+=amount;l.xp+=orderExperience(r);if(!vip&&previousLevel<10&&experienceProgress(l.xp).level>=10)l.aliDue=true;l.daily.sales+=amount;l.daily.served++
    }
    else l.daily.missed++
    l.index++;advance(l);break
   }
   case 'wash': assert(l.index>=1&&!l.washed);l.washed=true;break
   case 'sleep': l.daily={number:l.daily.number+1,...emptyTotals()};break
   default: invalid()
  }
 }
}
function validateState(s:Json,l:Ledger){
 assert(object(s)&&s.version===1&&object(s.player)&&Array.isArray(s.doors)&&object(s.progression)&&object(s.intro)&&object(s.orders)&&object(s.kitchen)&&object(s.delivery)&&typeof s.light==='boolean'&&object(s.tutorial))
 const o=s.orders,p=s.progression,t=s.tutorial,k=s.kitchen
 if(s.avatar!==undefined){
  assert(object(s.avatar))
  const {look,owned}=s.avatar
  assert(same(owned,l.ownedOutfits)&&isLook(look)&&
   outfitAvailable(look.outfit,l.ownedOutfits,l.washed,l.daily?.number??1))
 }else assert(!l.ownedOutfits.length)
 assert(o.cents===l.cents&&o.index===l.index&&o.seed===l.seed&&same(o.cancelled,l.cancelled)&&same(normalizeOrders(o.recipes),l.recipes))
 assert(o.xp===undefined||o.xp===l.xp)
 assert(o.aliDue===undefined||o.aliDue===l.aliDue)
 assert(o.vipIndex===undefined||o.vipIndex===-1||o.vipIndex===l.index)
 if(o.vipIndex===l.index)assert(aliSpawnAllowed(experienceProgress(l.xp).level,l.vipArrival===l.index||!!l.aliDue,!!l.streamerMode,l.language??'en'))
 if(o.timeLeft!==undefined)assert(Number.isFinite(o.timeLeft)&&o.timeLeft>=0&&o.timeLeft<=recipeTime(shiftRecipe(l.recipes,l.index,l.seed,l.xp)))
 if(s.day!==undefined){
  assert(object(s.day)&&typeof s.day.open==='boolean'&&Number.isFinite(s.day.minute)&&s.day.minute>=morning&&s.day.minute<=1440)
  assert(s.day.openingWait===undefined||Number.isFinite(s.day.openingWait)&&s.day.openingWait>=0&&s.day.openingWait<=openingDelay)
  const {number,sales,expenses,served,missed}=s.day
  assert(same({number,sales,expenses,served,missed},l.daily))
 }else{
  assert(l.seed===undefined)
  l.daily=undefined
 }
 assert(same(p.bought,l.bought)&&same(p.installed,l.installed)&&p.key===l.key&&p.unlocked===l.unlocked&&s.intro.collected===l.claimed)
 const stage=normalizeTutorialStage(t.stage)
 assert(t.purchased===l.purchased&&stage!==undefined&&(stage==='done')===l.washed)
 const step=tutorialStages.indexOf(stage!)
 assert(step===0||l.unlocked);assert(step<tutorialStages.indexOf('install')||allFurniture(l,l.bought))
 assert(step<tutorialStages.indexOf('supplies')||allFurniture(l,l.installed));assert(step<tutorialStages.indexOf('stock')||l.purchased);assert(step<tutorialStages.indexOf('wash')||l.index>=1)
 for(const field of ['x','y','z','yaw','pitch','eye','vx','vy','vz','phase'])assert(typeof s.player[field]==='number'&&Number.isFinite(s.player[field])&&Math.abs(s.player[field])<100000)
 if(s.lighting!==undefined){
  assert(object(s.lighting))
  const {power,positions,breakers,brightness,warmth}=s.lighting
  if(breakers!==undefined)assert(Array.isArray(breakers)&&breakers.length===4&&breakers.every(v=>typeof v==='boolean')&&integer(brightness,10,160)&&integer(warmth,0,100))
  assert(Array.isArray(power)&&power.length===3&&power.every(v=>typeof v==='boolean')&&power[0]===s.light)
  assert(Array.isArray(positions)&&positions.length===4&&positions.every(v=>typeof v==='boolean'))
 }
 assert(s.doors.length<=100&&s.doors.every((d:Json)=>object(d)&&typeof d.id==='string'&&typeof d.open==='boolean'&&typeof d.t==='number'&&d.t>=0&&d.t<=1&&[-1,1].includes(d.swingSide)))
 assert(typeof s.intro.active==='boolean'&&typeof s.intro.openingDoor==='boolean'&&Number.isFinite(s.intro.elapsed)&&Number.isFinite(s.intro.doorTime))
 assert(Array.isArray(t.stocked)&&t.stocked.length<=products.length&&t.stocked.every((id:unknown)=>products.some(p=>p.id===id))&&Number.isFinite(t.roastSeconds)&&t.roastSeconds>=0&&t.roastSeconds<=5)
 const count:Record<string,number>=Object.fromEntries(products.map(p=>[p.id,0]))
 const add=(id:string,n:number)=>{assert(Object.hasOwn(count,id)&&integer(n,0,100000));count[id]+=n}
 if(k.diners!==undefined){
  assert(Array.isArray(k.diners)&&k.diners.length<=8)
  const seats=new Set(),guests=new Set(),slots=new Set()
  for(const d of k.diners){
   assert(object(d)&&integer(d.index,0,l.index-1)&&!l.cancelled.includes(d.index)&&!guests.has(d.index)&&integer(d.seat,0,7)&&!seats.has(d.seat))
   seats.add(d.seat);guests.add(d.index)
   if(d.slot!==undefined){assert(integer(d.slot,0,10)&&!slots.has(d.slot));slots.add(d.slot)}
   const r=d.recipe
   assert(Number.isFinite(d.remaining)&&d.remaining>=0&&d.remaining<=30&&object(r)&&typeof r.wrapped==='boolean'&&typeof r.ayran==='boolean'&&Array.isArray(r.contents)&&r.contents.length<=12&&r.contents.every((i:unknown)=>integer(i,0,9)))
   assert(r.yellowSauce===undefined||typeof r.yellowSauce==='boolean'&&(!r.yellowSauce||k.mysteryBottleTaken===true))
   assert(d.yellowHair===undefined||typeof d.yellowHair==='boolean'&&(!d.yellowHair||r.yellowSauce===true&&!courierRecipe(recipeAt(l.recipes,d.index,l.seed))))
  }
  for(const d of k.diners){
   const mode=d.recipe.fries
   assert(mode===undefined||mode==='only'||mode==='side')
   if(mode)assert(experienceProgress(l.xp).level>=25)
   add('plates',mode==='side'?2:1)
  }
 }
 const array=(value:unknown,length:number,min=0,max=10000):number[]=>{
  assert(Array.isArray(value)&&value.length===length&&value.every(n=>integer(n,min,max)));return value as number[]
 }
 if(s.delivery.waitingSeconds!==undefined)assert(Number.isFinite(s.delivery.waitingSeconds)&&s.delivery.waitingSeconds>=0&&s.delivery.waitingSeconds<=600)
 if(s.delivery.cargoIds!==undefined)assert(Array.isArray(s.delivery.cargoIds)&&s.delivery.cargoIds.length<=deliveryLimit+furniture.length&&s.delivery.cargoIds.every((id:unknown)=>typeof id==='string'&&id.length<=80))
 if(k.wrapStock!==undefined)array(k.wrapStock,2,0,10).forEach(n=>add('durum',n))
 array(k.stock,2,0,4).forEach(n=>add('bread',n))
 array(k.wasteCounts,k.wasteCounts?.length===2?2:3,0,k.wasteVolumeVersion===1?32:8)
 const size=k.freshCounts?.length===5?5:6
 const raw=array(k.freshCounts,size,0,6),veg=array(k.veg,size,0,6),fresh=array(k.freshTypes,size,-1,size-1),pans=array(k.panTypes,size,-1,size-1)
 raw.forEach((n,i)=>{if(n)add('fresh'+fresh[i],n*2)})
 veg.forEach((n,i)=>{if(n)add('fresh'+pans[i],n)})
 assert(k.saucePortions===undefined||k.saucePortions===true)
 const bulk=array(k.bulkSauces,3,0,k.saucePortions?sauceTankCapacity:10)
 const sauce=array(k.sauces,3,0,k.saucePortions?sauceCapacity:legacySauceCapacity)
 bulk.forEach((n,i)=>add('sauce'+i,n*(k.saucePortions?1:legacySauceCapacity)+sauce[i]))
 if(k.frozenStock!==undefined){
  const portions=array(k.frozenStock,4,0,6)
  if(portions.some(Boolean))assert(l.installed.includes('cold'))
  for(const n of portions)add('fries',n)
 }
 if(k.fryTimes!==undefined||k.fryBaskets!==undefined){
  assert(Array.isArray(k.fryTimes)&&k.fryTimes.length===2)
  const baskets=k.fryBaskets
  if(baskets!==undefined)assert(Array.isArray(baskets)&&baskets.length===2)
  for(const [index,time] of k.fryTimes.entries()){
   assert(Number.isFinite(time)&&time>=0&&time<=burnAt)
   const basket=baskets?.[index]
   if(baskets!==undefined){
    assert(basket&&typeof basket.loaded==='boolean'&&typeof basket.down==='boolean')
    assert(Number.isFinite(basket.depth)&&basket.depth>=0&&basket.depth<=1)
    assert(basket.loaded||(!time&&!basket.down&&!basket.depth))
   }
   if(time||basket?.loaded){assert(l.installed.includes('fryer'));add('fries',1)}
  }
 }
 if(k.mixer){
  const {input,output,remaining}=k.mixer
  assert(Array.isArray(input)&&Array.isArray(output)&&input.length+output.length<=mixer.capacity)
  assert(Number.isFinite(remaining)&&remaining>=0&&remaining<=chopDuration&&!!input.length===!!remaining)
  if(input.length||output.length)assert(l.installed.includes('mixer'))
  for(const type of [...input,...output]){
   assert(integer(type,0,5))
   add('fresh'+type,2)
  }
 }
 if(k.washer){
  const {count,open,remaining,clean}=k.washer
  assert(integer(count,0,10)&&typeof open==='boolean'&&typeof clean==='boolean'&&Number.isFinite(remaining)&&remaining>=0&&remaining<=dishwasher.seconds)
  if(count||open)assert(l.installed.includes('dishwasher'))
  if(remaining)assert(count&&!open&&!clean)
  add('plates',count)
 }
 add('plates',k.plates);add('plates',k.dirtyPlates);add('spit',k.meatRemaining);add('paper',k.papers)
 if(k.plateReserves!==undefined){
  assert(Array.isArray(k.plateReserves)&&k.plateReserves.length===2&&integer(k.plates,0,10)&&integer(k.dirtyPlates,0,10))
  for(const n of k.plateReserves){assert(integer(n,0,10));add('plates',n)}
 }
 assert(integer(k.plates,0,22)&&integer(k.papers,0,12)&&integer(k.meatRemaining,0,58))
 assert(Array.isArray(k.ayran)&&k.ayran.length===24&&k.ayran.every((v:unknown)=>typeof v==='boolean'))
 assert(Array.isArray(k.utensils)&&k.utensils.length===9&&k.utensils.every((v:unknown)=>typeof v==='boolean'))
 add('ayran',k.ayran.filter(Boolean).length)
 if(k.cola!==undefined){assert(Array.isArray(k.cola)&&k.cola.length===12&&k.cola.every((v:unknown)=>typeof v==='boolean'));add('cola',k.cola.filter(Boolean).length)}
 if(k.water!==undefined){assert(Array.isArray(k.water)&&k.water.length===12&&k.water.every((v:unknown)=>typeof v==='boolean'));add('water',k.water.filter(Boolean).length)}
 assert(Array.isArray(k.grills)&&k.grills.length===2)
 k.grills.forEach((g:Json)=>{assert(object(g)&&typeof g.occupied==='boolean'&&typeof g.closed==='boolean'&&Number.isFinite(g.time)&&g.time>=-10&&g.time<=15);if(g.heat!==undefined)assert(Number.isInteger(g.heat)&&g.heat>=1&&g.heat<=10);if(g.occupied)add(g.durum===true?'durum':'bread',1)})
 const seenFurniture=new Set<string>()
 assert(k.mysteryBottleTaken===undefined||typeof k.mysteryBottleTaken==='boolean')
 let seenMysteryBottle=false
 function item(it:unknown,depth=0){
  if(it===null)return
  assert(object(it)&&depth<2)
  const v=it as Json
  assert(integer(v.variant,-1,8))
  switch(v.kind){
   case 'supplyBox':{
    const p=products.find(p=>p.id===v.productId);assert(p&&integer(v.quantity,0,p!.id==='ayran'?legacyAyranCartonSize:p!.units));add(v.productId,v.quantity*portions(v.productId));break
   }
   case 'furniturePackage': assert(l.bought.includes(v.furnitureId)&&!l.installed.includes(v.furnitureId)&&!seenFurniture.has(v.furnitureId));seenFurniture.add(v.furnitureId);break
   case 'raw':case 'toast':case 'burnt': add(v.variant===2||v.variant===3?'durum':'bread',1);break
   case 'fresh': add('fresh'+v.variant,2);break
   case 'sliced': add('fresh'+v.variant,2);break
   case 'sauceSupply': add('sauce'+v.variant,sauceCapacity);break
   case 'tongs': assert(integer(v.tongSlot,0,4)&&integer(v.variant,0,4));if(v.tongLoaded)add('fresh'+v.variant,1);break
   case 'meat': add('spit',1);break
   case 'replacementSpit': add('spit',58);break
   case 'frozenFries':case 'burntFries':add('fries',1);break
   case 'friesPlate':add('fries',1);add('plates',1);break
   case 'plate':case 'dirtyPlate': add('plates',1);break
   case 'paper': add('paper',1);break
   case 'ayran':case 'water':case 'cola': add(v.kind,1);break
   case 'sauce': assert(integer(v.variant,6,8));break
   case 'mysteryBottle':
    assert(!seenMysteryBottle&&k.mysteryBottleTaken===true&&l.installed.includes('cold')&&v.variant===0&&integer(v.servings,0,sauceCapacity)&&!v.recipe&&!v.rawBread)
    seenMysteryBottle=true;break
   case 'meal':case 'tool':case 'knife':case 'shopKey':case 'trashBag':case 'jar':break
   default: invalid()
  }
  if(v.recipe){
   const r=v.recipe;assert(object(r)&&['plate','paper'].includes(r.base)&&Array.isArray(r.contents)&&r.contents.length<=12&&r.contents.every((i:unknown)=>integer(i,0,9)))
   assert(typeof r.onPlate==='boolean'&&typeof r.wrapped==='boolean')
   assert(r.yellowSauce===undefined||typeof r.yellowSauce==='boolean'&&(!r.yellowSauce||r.onPlate&&k.mysteryBottleTaken===true))
   if(r.onPlate)add(r.durum===true?'durum':'bread',1)
   if(v.kind==='meal')add(r.base==='plate'?'plates':'paper',1)
   if(r.wrapped)add('paper',1)
   for(const i of r.contents)add(ingredientProduct(i),1)
  }
  if(v.rawBread)item(v.rawBread,depth+1)
 }
 assert(object(k.inventory)&&Array.isArray(k.inventory.slots)&&k.inventory.slots.length===3&&integer(k.inventory.active,-1,2)&&Array.isArray(k.inventory.world)&&k.inventory.world.length<=1000)
 k.inventory.slots.forEach((v:unknown)=>item(v))
 const vector=(v:unknown)=>Array.isArray(v)&&v.length===3&&v.every(n=>Number.isFinite(n)&&Math.abs(n)<100000)
 const ids=new Set<string>()
 k.inventory.world.forEach((v:Json)=>{assert(object(v)&&typeof v.id==='string'&&!ids.has(v.id)&&vector(v.p)&&vector(v.r)&&vector(v.v)&&integer(v.drawer,-1,s.doors.length-1)&&typeof v.fall==='boolean');ids.add(v.id);item(v.item)})
 for(const [a,n] of [[k.tools,4],[k.chopping,3],[k.spareSpits,2]] as const){assert(Array.isArray(a)&&a.length===n);a.forEach((v:unknown)=>item(v))}
 assert(Array.isArray(k.boardSlots)&&k.boardSlots.length<=2&&k.boardSlots.every((id:string)=>ids.has(id)))
 assert(Array.isArray(k.chopQueue)&&k.chopQueue.length<=3&&k.chopQueue.every((i:unknown)=>integer(i,0,2))&&Number.isFinite(k.chopTime)&&Number.isFinite(k.chopFromX))
 if(k.friesPass!=null){
  assert(k.friesPass.kind==='friesPlate')
  item(k.friesPass)
 }
 for(const v of [k.knifeHome,k.pass,k.drinkPass,k.dirtyPass])item(v)
 assert(Array.isArray(s.delivery.manifest)&&s.delivery.manifest.length<=deliveryLimit&&Array.isArray(s.delivery.furnitureQueue)&&typeof s.delivery.visible==='boolean'&&Number.isFinite(s.delivery.departing))
 for(const id of s.delivery.manifest){const p=products.find(p=>p.id===id);assert(p);add(id,p!.units*portions(id))}
 if(s.delivery.supplyQueue!==undefined){
  assert(Array.isArray(s.delivery.supplyQueue))
  for(const order of s.delivery.supplyQueue){
   assert(Array.isArray(order)&&order.length>0&&order.length<=deliveryLimit)
   for(const id of order){const p=products.find(p=>p.id===id);assert(p);add(id,p!.units*portions(id))}
  }
 }
 for(const id of s.delivery.furnitureQueue){assert(l.bought.includes(id)&&!l.installed.includes(id)&&!seenFurniture.has(id));seenFurniture.add(id)}
 for(const [id,n] of Object.entries(count))assert(n<=(l.stock[id]??0))
 // Never reload a client-provided payment verdict.
 assert(typeof k.submitted==='boolean'&&typeof k.submittedCorrect==='boolean'&&typeof k.review==='string')
 if(k.submitted){
  const r=shiftRecipe(l.recipes,l.index,l.seed,l.xp),contents=k.pass?.recipe?.contents
  const fries=k.friesPass?(k.pass?'side':'only'):undefined
  assert(r&&(fries==='only'||Array.isArray(contents)&&k.pass.recipe.wrapped))
  k.submittedCorrect=!!r.durum===!!k.pass?.recipe?.durum&&matchesOrder(r,contents??[],k.drinkPass?.kind==='ayran',k.drinkPass?.kind==='water',k.drinkPass?.kind==='cola',fries)
 }else k.submittedCorrect=false
 // Discarded and otherwise consumed items cannot reappear in a later revision.
 for(const p of products){
  const pending=l.pendingCargo?.[p.id]
  if(pending&&p.units)pending.splice(Math.floor((count[p.id]??0)/(p.units*portions(p.id))))
 }
 l.stock=count
}
type RunRow={updated:number,revision:number,ledger:string,last_request:string|null}
type SaveRow={ledger:string,state:string,revision:number,owner:string|null,seed:string|null}
const roomLease=25
const guestLease=12
const guestActions=['use','alt','drop','Digit1','Digit2','Digit3','next','prev']
function validPose(p:unknown):p is Pose{
 return object(p)&&['x','y','z','yaw','pitch','eye'].every(key=>Number.isFinite(p[key]))&&
  Math.abs(p.x)<32&&Math.abs(p.z)<32&&p.y>=0&&p.y<=4&&Math.abs(p.pitch)<=1.58&&p.eye>=.8&&p.eye<=1.8
}
type RoomRow={code:string,state:string,guest_id:string|null,pose:string|null,command:string|null,guest_expires:number|null}
const roomProjection='code,state,guest_id,pose,command,guest_expires'
async function roomRequest(db:Database,op:string,data:Json,owner:string,session:string,now:number,developer:boolean){
 const readState=(state:string)=>developer?JSON.parse(state):publicState(JSON.parse(state))
 if(!developer&&data.state!==undefined)data.state=publicState(data.state)
 if(op==='room-open'){
  const run=await db.prepare('SELECT id FROM game_runs WHERE id=? AND owner=?').bind(data.id??null,owner).first()
  if(!run)throw new Invalid(403,'Ungültige Spielsitzung.')
  if(!object(data.state))throw new Invalid(400,'Ungültige Anfrage.')
  const previous=await db.prepare('UPDATE game_rooms SET expires=?,state=? WHERE run_id=? AND expires>? RETURNING code').bind(now+roomLease,JSON.stringify(data.state),data.id,now).first<{code:string}>()
  if(previous)return response(previous)
  await db.prepare('DELETE FROM game_rooms WHERE expires<=?').bind(now).run()
  for(let i=0;i<8;i++){
   const code=String(crypto.getRandomValues(new Uint32Array(1))[0]%1000000).padStart(6,'0')
   const created=await db.prepare('INSERT INTO game_rooms (code,run_id,expires,state) VALUES (?,?,?,?) ON CONFLICT DO NOTHING RETURNING code').bind(code,data.id,now+roomLease,JSON.stringify(data.state)).first<{code:string}>()
   if(created)return response(created)
  }
  throw new Invalid(503,'Mehrspieler ist gerade nicht verfügbar.')
 }
 if(op==='room-host'||op==='room-close'){
  const run=await db.prepare('SELECT id FROM game_runs WHERE id=? AND owner=?').bind(data.id??null,owner).first()
  if(!run)throw new Invalid(403,'Ungültige Spielsitzung.')
  if(op==='room-close'){
   await db.prepare('DELETE FROM game_rooms WHERE run_id=? AND code=?').bind(data.id,data.code??null).run()
   return response({})
  }
  if(!object(data.state))throw new Invalid(400,'Ungültige Anfrage.')
  const room=await db.prepare(`UPDATE game_rooms SET expires=?,state=?,
   command=CASE WHEN command_id=? THEN NULL ELSE command END,
   command_id=CASE WHEN command_id=? THEN NULL ELSE command_id END
   WHERE run_id=? AND expires>? RETURNING ${roomProjection}`)
   .bind(now+roomLease,JSON.stringify(data.state),data.ack??null,data.ack??null,data.id,now).first<RoomRow>()
  if(!room)throw new Invalid(404,'Die Mehrspielerrunde ist beendet.')
  const guest=room.guest_id&&room.pose&&Number(room.guest_expires)>now
   ?{id:room.guest_id,pose:JSON.parse(room.pose),command:room.command?JSON.parse(room.command):null}:null
  return response({guest})
 }
 if(typeof data.code!=='string'||!/^\d{6}$/.test(data.code))throw new Invalid(400,'Bitte einen sechsstelligen Beitrittscode eingeben.')
 if(op==='room-join'){
  const id=crypto.randomUUID()
  const spawn={x:3.88,y:0,z:5.82,yaw:0,pitch:0,eye:1.65}
  const room=await db.prepare(`UPDATE game_rooms SET guest_owner=?,guest_id=?,guest_expires=?,pose=?,command=NULL,command_id=NULL
   WHERE code=? AND expires>? AND (guest_expires IS NULL OR guest_expires<=?)
   AND run_id NOT IN (SELECT id FROM game_runs WHERE owner=?) RETURNING state`)
   .bind(owner,id,now+guestLease,JSON.stringify(spawn),data.code,now,now,owner).first<RoomRow>()
  if(!room)throw new Invalid(404,'Runde nicht verfügbar oder bereits voll.')
  return response({id,state:readState(room.state),spawn},200,session)
 }
 if(typeof data.member!=='string'||!(/^[a-f0-9-]{36}$/).test(data.member))throw new Invalid(403,'Ungültige Spielsitzung.')
 if(op==='room-leave'){
  await db.prepare('UPDATE game_rooms SET guest_expires=0,command=NULL,command_id=NULL WHERE code=? AND guest_owner=? AND guest_id=?')
   .bind(data.code,owner,data.member).run()
  return response({})
 }
 if(!validPose(data.pose))throw new Invalid(400,'Ungültige Anfrage.')
 let command:GuestCommand|null=null
 if(data.command!==undefined){
  const c=data.command
  if(!object(c)||typeof c.id!=='string'||!/^[a-f0-9-]{36}$/.test(c.id)||!guestActions.includes(c.action)||!validPose(c.pose))
   throw new Invalid(400,'Ungültige Anfrage.')
  command={id:c.id,action:c.action,pose:c.pose}
 }
 const room=await db.prepare(`UPDATE game_rooms SET guest_expires=?,pose=?,
  command=COALESCE(command,?),command_id=COALESCE(command_id,?)
  WHERE code=? AND guest_owner=? AND guest_id=? AND expires>? AND guest_expires>?
  RETURNING state,command_id`)
  .bind(now+guestLease,JSON.stringify(data.pose),command?JSON.stringify(command):null,command?.id??null,
   data.code,owner,data.member,now,now).first<{state:string,command_id:string|null}>()
 if(!room)throw new Invalid(404,'Die Mehrspielerrunde ist beendet.')
 return response({state:readState(room.state),queued:!!command&&room.command_id===command.id})
}
export async function onRequest({request,env,params}:Context){
 try{
  if(request.method!=='POST')throw new Invalid(405,'Ungültige Anfrage.')
  const url=new URL(request.url)
  if(request.headers.get('Origin')!==url.origin)throw new Invalid(403,'Ungültige Anfrage.')
  const developer=!isOfficialHost(url.hostname)&&(isLocalDeveloperHost(url.hostname)||env.DEVELOPER_CONTENT==='1')
  const op=params.operation
  const roomOps=['room-open','room-close','room-host','room-join','room-guest','room-leave']
  const multiplayer=roomOps.includes(op)
  if(multiplayer&&!multiplayerEnabled)throw new Invalid(503,'Coming Soon')
  if(!multiplayer&&!['start','save','save-code','load'].includes(op))throw new Invalid(404,'Ungültige Anfrage.')
  const db=env.DB;if(!db)throw new Invalid(503,'Spielserver nicht verfügbar.')
  await init(db)
  const ip=request.headers.get('CF-Connecting-IP')??'unknown'
  if(op!=='room-host'&&op!=='room-guest')await rate(db,op,ip)
  const data=await read(request)
  const previous=token(request),session=previous&&/^[a-f0-9]{64}$/.test(previous)?previous:random(),owner=await hash(session)
  const now=Math.floor(Date.now()/1000)
  if(multiplayer){
   if(op==='room-host'||op==='room-guest'){
    if(!previous||session!==previous)throw new Invalid(403,'Ungültige Spielsitzung.')
    await rate(db,op,owner,180)
   }
   return await roomRequest(db,op,data,owner,session,now,developer)
  }
  if(op==='start'||op==='load'){
   const privateSlot=!developer||data.privateCodes===true
   let ledger:Ledger=newLedger(!developer||data.days===true),state:unknown,revision=0
   const id=crypto.randomUUID()
   let seed=random(),code=await privateCode(session,seed),fork=false
   if(op==='load'){
    if(typeof data.code!=='string'||!/^[a-f0-9]{32}$/.test(data.code))throw new Invalid(400,'Bitte einen gültigen Speicher-Code eingeben.')
    const saved=await db.prepare(`SELECT s.ledger,s.state,s.revision,r.owner,p.seed FROM game_saves s
     LEFT JOIN game_runs r ON r.id=s.run_id LEFT JOIN game_private_codes p ON p.run_id=s.run_id WHERE s.code_hash=?`)
     .bind(await hash(data.code)).first<SaveRow>()
    if(!saved)throw new Invalid(404,'Spielstand nicht gefunden.')
    ledger=JSON.parse(saved.ledger)
    if(!developer&&ledger.developerProgress)throw new Invalid(404,'Spielstand nicht gefunden.')
    ledger.recipes=normalizeOrders(ledger.recipes);migrateSauceLedger(ledger)
    if(!ledger.pendingCargo){
     ledger.pendingCargo={}
     const previous=JSON.parse(saved.state)
     if(previous.delivery?.visible){
      for(const entry of previous.kitchen.inventory.world){
       const box=entry.item
       if(box.kind!=='supplyBox'&&box.kind!=='furniturePackage')continue
       const id=box.furnitureId??box.productId
       const p=products.find(p=>p.id===id)
       if(!p&&!equipment.some(f=>f.id===id))continue
       if(p&&box.quantity!==p.units&&!(p.id==='ayran'&&box.quantity===legacyAyranCartonSize))continue
       const [x,,z]=entry.p
       if(Math.abs(x-.2)>2||Math.abs(z-13.1)>=1.1)continue
       ;(ledger.pendingCargo[id]??=[]).push(Date.now())
      }
     }
    }
    ledger.xp??=0;ledger.aliDue??=false
    if(experienceProgress(ledger.xp).level<10){ledger.aliDue=false;ledger.vipArrival=-1}
    const savedState=JSON.parse(saved.state);migrateDiningRoom(ledger,savedState);if(experienceProgress(ledger.xp).level<10)savedState.orders.vipIndex=-1;savedState.orders.recipes=ledger.recipes;savedState.orders.xp=ledger.xp;savedState.orders.aliDue=ledger.aliDue
    state=developer?savedState:publicState(savedState)
    revision=saved.revision
    // A code grants import. Only its existing browser session can replace that save.
    fork=saved.owner!==owner||(privateSlot&&!saved.seed)
    if(!fork){code=data.code;seed=saved.seed??seed}
   }
   const ledgerJson=JSON.stringify(ledger),codeHash=await hash(code)
   const statements=[
    db.prepare('INSERT INTO game_runs (id,owner,revision,ledger,updated) VALUES (?,?,?,?,?)').bind(id,owner,revision,ledgerJson,now),
    db.prepare('INSERT INTO game_run_slots (run_id,code_hash) VALUES (?,?)').bind(id,codeHash)
   ]
   if(privateSlot)statements.push(db.prepare('INSERT INTO game_private_codes (run_id,seed) VALUES (?,?)').bind(id,seed))
   if(fork)statements.push(db.prepare('INSERT INTO game_saves (code_hash,run_id,revision,ledger,state,created) VALUES (?,?,?,?,?,?)')
    .bind(codeHash,id,revision,ledgerJson,JSON.stringify(state),now))
   await db.batch(statements)
   return response({id,revision,...(privateSlot?{}:{code}),recipes:ledger.recipes,seed:ledger.seed,state},200,session)
  }
  if(!previous||session!==previous||typeof data.id!=='string'||!/^[a-f0-9-]{36}$/.test(data.id)||!integer(data.revision,0,1000000))throw new Invalid(403,'Ungültige Spielsitzung.')
  const row=await db.prepare('SELECT updated,revision,ledger,last_request FROM game_runs WHERE id=? AND owner=?').bind(data.id,owner).first<RunRow>()
  if(!row)throw new Invalid(403,'Ungültige Spielsitzung.')
  const requestHash=await hash(JSON.stringify(data)),revision=data.revision+1
  const slot=await db.prepare('SELECT code_hash FROM game_run_slots WHERE run_id=?').bind(data.id).first<{code_hash:string}>()
  const privateSlot=await db.prepare('SELECT seed FROM game_private_codes WHERE run_id=?').bind(data.id).first<{seed:string}>()
  if(!slot)throw new Invalid(403,'Ungültige Spielsitzung.')
  if(op==='save-code'){
   if(!privateSlot||row.revision<1||row.revision!==data.revision)throw new Invalid(403,'Ungültige Spielsitzung.')
   const code=await privateCode(session,privateSlot.seed)
   if(await hash(code)!==slot.code_hash)throw new Invalid(403,'Ungültige Spielsitzung.')
   const saved=await db.prepare('SELECT revision FROM game_saves WHERE code_hash=?').bind(slot.code_hash).first<{revision:number}>()
   if(saved?.revision!==row.revision)throw new Invalid(409,'Spielstand wurde bereits geändert.')
   return response({code})
  }
  const code=data.code,codeHash=slot.code_hash
  if(privateSlot?code!==undefined:!developer||typeof code!=='string'||!/^[a-f0-9]{32}$/.test(code)||await hash(code)!==codeHash)
   throw new Invalid(403,'Ungültige Spielsitzung.')
  if(row.revision===revision&&row.last_request===requestHash)return response({...(!privateSlot?{code}:{}),revision})
  if(row.revision!==data.revision)throw new Invalid(409,'Spielstand wurde bereits geändert.')
  const ledger:Ledger=JSON.parse(row.ledger)
  try{
   ledger.recipes=normalizeOrders(ledger.recipes);migrateSauceLedger(ledger)
   replay(ledger,data.actions,row.revision>0,row.updated,developer)
   if(!developer)data.state=publicState(data.state)
   validateState(data.state,ledger)
   data.state.orders.recipes=ledger.recipes
   data.state.orders.xp=ledger.xp
   data.state.orders.aliDue=ledger.aliDue
  }
  catch(error){if(error instanceof Invalid)throw error;invalid()}
  const ledgerJson=JSON.stringify(ledger),stateJson=JSON.stringify(data.state)
  await db.batch([
   db.prepare('UPDATE game_runs SET revision=?,ledger=?,updated=?,last_request=? WHERE id=? AND owner=? AND revision=? AND (EXISTS (SELECT 1 FROM game_saves WHERE code_hash=? AND revision=?) OR (?=0 AND NOT EXISTS (SELECT 1 FROM game_saves WHERE code_hash=?)))').bind(revision,ledgerJson,now,requestHash,data.id,owner,data.revision,codeHash,data.revision,data.revision,codeHash),
   db.prepare('INSERT INTO game_saves (code_hash,run_id,revision,ledger,state,created) SELECT ?,id,revision,ledger,?,? FROM game_runs WHERE id=? AND owner=? AND revision=? AND last_request=? ON CONFLICT(code_hash) DO UPDATE SET run_id=excluded.run_id,revision=excluded.revision,ledger=excluded.ledger,state=excluded.state WHERE game_saves.revision=excluded.revision-1').bind(codeHash,stateJson,now,data.id,owner,revision,requestHash)
  ])
  const committed=await db.prepare('SELECT revision,last_request FROM game_runs WHERE id=? AND owner=?').bind(data.id,owner).first<RunRow>()
  if(committed?.revision!==revision||committed?.last_request!==requestHash)throw new Invalid(409,'Spielstand wurde bereits geändert.')
  return response({...(!privateSlot?{code}:{}),revision})
 }catch(e){
  if(e instanceof Invalid)return response({error:e.message},e.status)
  return response({error:'Spielserver nicht verfügbar.'},503)
 }
}
