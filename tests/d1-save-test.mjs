import assert from 'node:assert/strict'
import {expectedContents,shiftRecipe,orderTip,orderExperience,recipeTime,orderPrice} from '../src/rules.ts'
import {DatabaseSync} from 'node:sqlite'
import {testApi} from './d1-test-adapter.mjs'

const sqlite=new DatabaseSync(':memory:')
const api=await testApi(sqlite,true),origin='https://kebap.test'
async function post(operation,body,cookie='',requestOrigin=origin,hostOrigin=origin,ip='192.0.2.1'){
 const result=await api(new Request(hostOrigin+'/api/game/'+operation,{
  method:'POST',headers:{Origin:requestOrigin,'Content-Type':'application/json',Cookie:cookie,'CF-Connecting-IP':ip},body:JSON.stringify(body)
 }))
 return {status:result.status,data:await result.json(),cookie:result.headers.get('Set-Cookie')?.split(';')[0]}
}
const start=await post('start',{})
assert.equal(start.status,200)
const {id,recipes,code}=start.data
assert.equal(recipes.length,11)
assert.equal(recipes[7].name,'LieferAli')
const cookie=start.cookie
assert.ok(cookie?.startsWith('__Host-kebap-session='))
const zeros=(n)=>Array(n).fill(0)
const state={
 version:1,player:{x:0,y:0,z:0,yaw:0,pitch:0,eye:1.65,vx:0,vy:0,vz:0,phase:0},doors:[],
 progression:{bought:[],installed:[],key:false,unlocked:false},intro:{collected:false,active:true,openingDoor:false,elapsed:0,doorTime:0},
 orders:{cents:0,index:0,cancelled:[],recipes:recipes.map(({name,contents,sauces,extras,ayran})=>({ayran,extras,sauces,contents,name}))},
 tutorial:{purchased:false,stage:'enter',stocked:[],roastSeconds:0},light:false,delivery:{manifest:[],furnitureQueue:[],visible:false,departing:0},
 kitchen:{stock:zeros(2),freshCounts:zeros(5),veg:zeros(5),freshTypes:Array(5).fill(-1),panTypes:Array(5).fill(-1),
  bulkSauces:zeros(3),sauces:zeros(3),plates:0,dirtyPlates:0,meatRemaining:0,papers:0,ayran:Array(24).fill(false),utensils:Array(9).fill(true),wasteCounts:zeros(2),
  grills:Array.from({length:2},()=>({occupied:false,closed:false,time:15})),inventory:{slots:[null,null,null],active:0,world:[]},
  tools:Array(4).fill(null),chopping:Array(3).fill(null),spareSpits:Array(2).fill(null),knifeHome:null,pass:null,drinkPass:null,dirtyPass:null,boardSlots:[],chopQueue:[],chopTime:0,chopFromX:0,submitted:false,submittedCorrect:false,review:''}
}
const request={id,revision:0,code,actions:[],state}
assert.equal((await post('save',request)).status,403)
assert.equal((await post('save',request,cookie,'https://evil.test')).status,403)
const forged=structuredClone(request);forged.state.orders.cents=99999999
assert.equal((await post('save',forged,cookie)).status,422)
const alteredOrder=structuredClone(request);alteredOrder.state.orders.recipes[0].sauces=[8]
assert.equal((await post('save',alteredOrder,cookie)).status,422)
const fakeStock=structuredClone(request);fakeStock.state.kitchen.plates=5
assert.equal((await post('save',fakeStock,cookie)).status,422)
const fakePurchase=structuredClone(request);fakePurchase.actions=[{type:'furniture',id:'grill'}]
assert.equal((await post('save',fakePurchase,cookie)).status,422)
const basketSave=structuredClone(request)
basketSave.state.kitchen.fryTimes=[0,0]
basketSave.state.kitchen.fryBaskets=Array.from({length:2},()=>({loaded:false,down:false,depth:0}))
const invalidBasket=async(time,loaded,depth)=>{
 const payload=structuredClone(basketSave)
 payload.state.kitchen.fryTimes[0]=time
 Object.assign(payload.state.kitchen.fryBaskets[0],{loaded,depth})
 assert.equal((await post('save',payload,cookie,origin,origin,'192.0.2.77')).status,422)
}
await invalidBasket(0,true,0) // A full basket above the oil still costs one bag.
await invalidBasket(0,false,2)
await invalidBasket(15,true,1)
const first=await post('save',request,cookie)
assert.equal(first.status,200);assert.match(first.data.code,/^[a-f0-9]{32}$/)
assert.deepEqual((await post('save',request,cookie)).data,first.data)
const claimed=structuredClone(request);claimed.revision=1;claimed.actions=[{type:'claim'}];claimed.state.orders.cents=180000;claimed.state.intro.collected=true
const second=await post('save',claimed,cookie)
assert.equal(second.status,200)
assert.equal(second.data.code,first.data.code)
assert.equal((await post('save',{...claimed,revision:2},cookie)).status,422)
const copied=await post('load',{code:second.data.code})
assert.equal(copied.status,200)
assert.notEqual(copied.data.code,code)
assert.notEqual(copied.cookie,cookie)
const loaded=await post('load',{code:second.data.code},cookie)
assert.equal(loaded.status,200);assert.equal(loaded.data.state.orders.cents,180000);assert.notEqual(loaded.data.id,id)
assert.equal(loaded.data.state.orders.xp,0)
assert.equal(loaded.cookie,cookie)
assert.deepEqual(loaded.data.state.orders.recipes,recipes)
assert.equal(loaded.data.code,code)
assert.equal(loaded.data.revision,2)
const resumed={id:loaded.data.id,code,revision:loaded.data.revision,actions:[],state:structuredClone(loaded.data.state)}
resumed.state.player.x=2
resumed.state.kitchen.wasteCounts=[0,0,3]
assert.equal((await post('save',resumed,copied.cookie)).status,403)
assert.equal((await post('save',{...resumed,code:'0'.repeat(32)},loaded.cookie)).status,403)
const third=await post('save',resumed,loaded.cookie)
assert.equal(third.status,200);assert.equal(third.data.code,code)
assert.deepEqual((await post('save',resumed,loaded.cookie)).data,third.data)
assert.equal((await post('save',{...claimed,revision:2,actions:[]},cookie)).status,409)
const latest=await post('load',{code},cookie)
assert.equal(latest.data.state.player.x,2)
assert.deepEqual(latest.data.state.kitchen.wasteCounts,[0,0,3])
assert.equal((await post('load',{code:'123456'})).status,400)
assert.equal((await post('load',{code:'0'.repeat(32)})).status,404)
// Seed the actual old D1 shape, where sauces lived inside contents and names
// were omitted from the snapshot. Include a pepper order without sauce.
const flatRecipes=recipes.slice(0,10).map(({name,contents,sauces,extras,ayran})=>({
 name,contents:[...contents,...sauces,...extras.map(extra=>extra.ingredient)],ayran
}))
flatRecipes[1]={name:'Lisa',contents:[0,9],ayran:false}
flatRecipes[6]={name:'Leyla',contents:[0,5,6],ayran:true}
const legacyRow=sqlite.prepare('SELECT code_hash,ledger,state FROM game_saves').get()
const legacyLedger={...JSON.parse(legacyRow.ledger),recipes:flatRecipes}
const legacyState=JSON.parse(legacyRow.state)
legacyState.orders.recipes=flatRecipes.map(({contents,ayran})=>({contents,ayran}))
delete legacyLedger.stock.fresh5
legacyLedger.stock.ayran=8
legacyState.kitchen.ayran.fill(true,0,8)
delete legacyLedger.saucePortions
legacyLedger.stock.sauce0=32
legacyState.kitchen.bulkSauces[0]=4
sqlite.prepare('UPDATE game_saves SET ledger=?,state=? WHERE code_hash=?').run(
 JSON.stringify(legacyLedger),JSON.stringify(legacyState),legacyRow.code_hash
)
const migrated=await post('load',{code},cookie)
assert.equal(migrated.status,200)
assert.deepEqual(migrated.data.state.orders.recipes[1],{name:'Lisa',contents:[0,9],sauces:[],extras:[],ayran:false})
const modernSauce=structuredClone(migrated.data.state)
Object.assign(modernSauce.kitchen,{saucePortions:true,bulkSauces:[29,0,0],sauces:[3,0,0]})
const savedAgain=await post('save',{
 id:migrated.data.id,code,revision:migrated.data.revision,actions:[],state:modernSauce
},migrated.cookie)
assert.equal(savedAgain.status,200)
const delivered=structuredClone(migrated.data.state)
const furniture=['sink','prep','grill','veg','drinks','cold','table1','table2',
 ...Array.from({length:8},(_,i)=>'chair'+(i+1)),'planter1','planter2',
 ...Array.from({length:6},(_,i)=>'poster'+(i+1))]
const starter=['bread','fresh0','fresh1','fresh2','fresh3','fresh4','fresh5','sauce0','sauce1','sauce2','spit','paper','plates']
delivered.progression={bought:furniture,installed:furniture,key:true,unlocked:true}
delivered.tutorial={purchased:true,stage:'done',stocked:starter,roastSeconds:0}
const secondOrder=shiftRecipe(delivered.orders.recipes,1,undefined,50)
const secondXp=50+orderExperience(secondOrder)
const secondBase=orderPrice(secondOrder.ayran)
delivered.orders={...delivered.orders,index:2,cents:180000-168000-8520+750+secondBase+orderTip(secondBase,recipeTime(secondOrder),120),xp:secondXp}
delivered.kitchen.diners=[{index:1,seat:0,recipe:{contents:[0,9],wrapped:true,ayran:false,yellowSauce:true},remaining:10,yellowHair:true}]
delivered.kitchen.pass={kind:'meal',variant:0,recipe:{base:'plate',onPlate:true,wrapped:true,contents:[0,5,6],yellowSauce:true}}
Object.assign(delivered.kitchen,{freshTypes:[0,1,2,3,4,5],panTypes:[0,1,2,3,4,5],
 freshCounts:[0,0,0,0,0,0],veg:[2,2,2,2,2,2],bulkSauces:[3,3,3],sauces:[0,0,0],
 meatRemaining:4,stock:[2,0],papers:4})
delivered.kitchen.ayran.fill(false)
delivered.kitchen.drinkPass={kind:'ayran',variant:0}
delivered.kitchen.mysteryBottleTaken=true
delivered.kitchen.inventory.slots[0]={kind:'mysteryBottle',variant:0,servings:1}
const restaurantRequest={
 id:migrated.data.id,code,revision:savedAgain.data.revision,state:delivered,
 actions:[{type:'key'},{type:'unlock'},...furniture.map(id=>({type:'furniture',id})),
  ...furniture.map(id=>({type:'install',id})),{type:'supplies',ids:starter},
  {type:'serve',index:0,contents:[0,1,5,6],ayran:false,wrapped:true},{type:'wash'},
  {type:'serve',index:1,contents:expectedContents(secondOrder),ayran:secondOrder.ayran,wrapped:true,timeLeft:120}]
}
const unwrapped=structuredClone(restaurantRequest)
unwrapped.actions.at(-1).wrapped=false
assert.equal((await post('save',unwrapped,migrated.cookie)).status,422)
const doubledBottle=structuredClone(restaurantRequest)
doubledBottle.state.kitchen.inventory.slots[1]=doubledBottle.state.kitchen.inventory.slots[0]
assert.equal((await post('save',doubledBottle,migrated.cookie)).status,422)
const forgedXp=structuredClone(restaurantRequest)
forgedXp.state.orders.xp+=100
assert.equal((await post('save',forgedXp,migrated.cookie,origin,origin,'192.0.2.2')).status,422)
const restaurantSave=await post('save',restaurantRequest,migrated.cookie)
assert.equal(restaurantSave.status,200,JSON.stringify(restaurantSave.data))
assert.equal(migrated.data.state.orders.recipes[6].name,'LieferAli')
const awaitingPickup=structuredClone(delivered)
const expired=[2,3,4,5]
Object.assign(awaitingPickup.orders,{index:6,cancelled:expired,timeLeft:104.5})
const wait={
 id:migrated.data.id,code,revision:restaurantSave.data.revision,state:awaitingPickup,
 actions:expired.map(index=>({type:'expire',index}))
}
const clockSaved=await post('save',wait,migrated.cookie)
assert.equal(clockSaved.status,200,JSON.stringify(clockSaved.data))
const clockLoaded=await post('load',{code},cookie)
assert.equal(clockLoaded.data.state.orders.timeLeft,104.5)
assert.equal(clockLoaded.data.state.orders.cents,delivered.orders.cents)
assert.equal(clockLoaded.data.state.orders.xp,secondXp)
assert.deepEqual(clockLoaded.data.state.kitchen.inventory.slots[0],{kind:'mysteryBottle',variant:0,servings:1})
assert.equal(clockLoaded.data.state.kitchen.diners[0].yellowHair,true)
assert.equal(clockLoaded.data.state.kitchen.pass.recipe.yellowSauce,true)
for(const official of ['https://kebap-shift.de','https://www.kebap-shift.de']){
 const publicLoad=await post('load',{code:clockLoaded.data.code},'',official,official)
 assert.equal(publicLoad.status,200,JSON.stringify(publicLoad.data))
 const {kitchen,orders}=publicLoad.data.state
 assert.equal(kitchen.inventory.slots[0],null)
 assert.equal(kitchen.mysteryBottleTaken,undefined)
 assert.deepEqual(kitchen.diners[0].recipe,{contents:[0,9],wrapped:true,ayran:false})
 assert.equal(kitchen.diners[0].yellowHair,undefined)
 assert.deepEqual(kitchen.pass.recipe.contents,[0,5,6])
 assert.equal(kitchen.pass.recipe.yellowSauce,undefined)
 assert.equal(orders.cents,clockLoaded.data.state.orders.cents)
}
const devRoomState={
 game:clockLoaded.data.state,
 yardOil:{x:1,z:2,age:3},
 crowd:[{visible:true,yellowHair:true,leaving:{recipe:{contents:[0,9],yellowSauce:true}}}]
}
const devRoom=await post('room-open',{id:clockLoaded.data.id,state:devRoomState},clockLoaded.cookie)
if(devRoom.status===503){
 assert.equal(devRoom.data.error,'Coming Soon')
}else{
assert.equal(devRoom.status,200,JSON.stringify(devRoom.data))
const production='https://kebap-shift.de'
const publicGuest=await post('room-join',{code:devRoom.data.code},'',production,production)
assert.equal(publicGuest.status,200,JSON.stringify(publicGuest.data))
const publicRoom=publicGuest.data.state
assert.equal(publicRoom.yardOil,undefined)
assert.deepEqual(publicRoom.crowd,[{visible:true,leaving:{recipe:{contents:[0,9]}}}])
assert.equal(publicRoom.game.kitchen.inventory.slots[0],null)
const polledRoom=await post('room-guest',{code:devRoom.data.code,member:publicGuest.data.id,pose:publicGuest.data.spawn},publicGuest.cookie,production,production)
assert.equal(polledRoom.status,200,JSON.stringify(polledRoom.data))
assert.deepEqual(polledRoom.data.state,publicRoom)
}
const pickupState=structuredClone(clockLoaded.data.state)
const pickupOrder=shiftRecipe(pickupState.orders.recipes,6,undefined,secondXp)
const pickupBase=orderPrice(pickupOrder.ayran,true,false,!!pickupOrder.water,!!pickupOrder.cola)
const pickupAmount=pickupBase+orderTip(pickupBase,recipeTime(pickupOrder),60)
const pickupXp=secondXp+orderExperience(pickupOrder)
Object.assign(pickupState.orders,{index:7,cents:delivered.orders.cents+pickupAmount,xp:pickupXp})
delete pickupState.orders.timeLeft
Object.assign(pickupState.kitchen,{pass:null,drinkPass:null,plates:1,veg:[0,0,0,0,0,0],
 bulkSauces:[0,0,0],meatRemaining:0,stock:[0,0],papers:0})
const pickup={
 id:clockLoaded.data.id,code,revision:clockLoaded.data.revision,state:pickupState,
 actions:[{type:'pickup',index:6,contents:expectedContents(pickupOrder),wrapped:true,ayran:pickupOrder.ayran,timeLeft:60}]
}
const invalidTipTime=structuredClone(pickup)
invalidTipTime.actions[0].timeLeft=121
assert.equal((await post('save',invalidTipTime,clockLoaded.cookie,origin,origin,'192.0.2.2')).status,422)
const lateTip=structuredClone(pickup)
lateTip.actions[0].timeLeft=20
assert.equal((await post('save',lateTip,clockLoaded.cookie,origin,origin,'192.0.2.2')).status,422)
const pickupSaved=await post('save',pickup,clockLoaded.cookie)
assert.equal(pickupSaved.status,200,JSON.stringify(pickupSaved.data))
const pickupLoaded=await post('load',{code})
assert.equal(pickupLoaded.data.state.orders.cents,delivered.orders.cents+pickupAmount)
assert.equal(pickupLoaded.data.state.orders.xp,pickupXp)
assert.deepEqual(pickupLoaded.data.state.orders.cancelled,expired)
const continuous=await post('start',{days:true})
assert.equal(continuous.status,200)
assert.equal(continuous.data.recipes.length,1)
assert.ok(Number.isInteger(continuous.data.seed))
const missed=Array.from({length:18},(_,i)=>i+1)
const night=structuredClone(delivered)
night.kitchen=structuredClone(state.kitchen)
night.orders={index:19,cents:180000-168000-8520+750,cancelled:missed,recipes:continuous.data.recipes,seed:continuous.data.seed}
night.day={number:1,minute:1440,open:false,sales:750,expenses:176520,served:1,missed:18}
const continuousRequest={
 id:continuous.data.id,code:continuous.data.code,revision:0,state:night,
 actions:[{type:'claim'},{type:'key'},{type:'unlock'},...furniture.map(id=>({type:'furniture',id})),
  ...furniture.map(id=>({type:'install',id})),{type:'supplies',ids:starter},
  {type:'serve',index:0,contents:[0,1,5,6],ayran:false,wrapped:true},{type:'wash'},
  ...missed.map(index=>({type:'expire',index}))]
}
const forgedRecap=structuredClone(continuousRequest);forgedRecap.state.day.sales++
assert.equal((await post('save',forgedRecap,continuous.cookie)).status,422)
const firstNight=await post('save',continuousRequest,continuous.cookie)
assert.equal(firstNight.status,200,JSON.stringify(firstNight.data))
const dawn=structuredClone(night)
dawn.day={number:2,minute:420,open:false,sales:0,expenses:0,served:0,missed:0}
const slept=await post('save',{...continuousRequest,revision:firstNight.data.revision,state:dawn,actions:[{type:'sleep'}]},continuous.cookie)
assert.equal(slept.status,200,JSON.stringify(slept.data))
const loadedDawn=await post('load',{code:slept.data.code},continuous.cookie)
assert.deepEqual(loadedDawn.data.state.day,dawn.day)
assert.equal(loadedDawn.data.state.orders.index,19)
assert.equal(loadedDawn.data.state.orders.seed,continuous.data.seed)
assert.equal(loadedDawn.data.state.orders.xp,50)
const queued=structuredClone(loadedDawn.data.state)
queued.orders.cents-=960
queued.day.expenses+=960
queued.delivery.supplyQueue=[['bread'],['bread']]
const queueRequest={
 id:loadedDawn.data.id,code:loadedDawn.data.code,revision:loadedDawn.data.revision,state:queued,
 actions:[{type:'supplies',ids:['bread']},{type:'supplies',ids:['bread']}]
}
const forgedQueue=structuredClone(queueRequest)
forgedQueue.state.delivery.supplyQueue.push(['bread'])
assert.equal((await post('save',forgedQueue,loadedDawn.cookie)).status,422)
const queueSave=await post('save',queueRequest,loadedDawn.cookie)
assert.equal(queueSave.status,200,JSON.stringify(queueSave.data))
assert.deepEqual((await post('load',{code:loadedDawn.data.code})).data.state.delivery.supplyQueue,[['bread'],['bread']])
const wardrobe=await post('start',{})
const buyer=structuredClone(state)
buyer.orders.recipes=wardrobe.data.recipes
buyer.orders.cents=177500;buyer.intro.collected=true
buyer.avatar={look:{skin:1,hair:0,facial:0,glasses:0,eyes:3,outfit:4,colors:{eyes:'#25a9d2'}},owned:[4]}
const purchase={id:wardrobe.data.id,code:wardrobe.data.code,revision:0,state:buyer,actions:[{type:'claim'},{type:'outfit',id:4}]}
assert.equal((await post('save',purchase,wardrobe.cookie)).status,422)
const original=structuredClone(buyer)
original.orders.cents=180000;original.avatar.owned=[];original.avatar.look.outfit=0
assert.equal((await post('save',{...purchase,state:original,actions:[{type:'claim'}]},wardrobe.cookie)).status,200)
purchase.revision=1;purchase.actions.shift()
assert.equal((await post('save',{...purchase,actions:[]},wardrobe.cookie)).status,422)
assert.equal((await post('save',purchase,wardrobe.cookie)).status,200)
const duplicate=structuredClone(purchase);duplicate.revision++;duplicate.state.orders.cents-=2500
assert.equal((await post('save',duplicate,wardrobe.cookie)).status,422)
const owned=await post('load',{code:purchase.code},wardrobe.cookie)
assert.deepEqual(owned.data.state.avatar,buyer.avatar)

const publicOrigin='https://kebap-shift.de'
const publicPost=(op,body,session='',ip='192.0.2.3')=>post(op,body,session,publicOrigin,publicOrigin,ip)
const privateRun=await publicPost('start',{days:true})
assert.equal(privateRun.status,200)
assert.equal(privateRun.data.code,undefined)
const activeState=structuredClone(state)
Object.assign(activeState.orders,{recipes:privateRun.data.recipes,seed:privateRun.data.seed})
activeState.day={number:1,minute:420,open:false,sales:0,expenses:0,served:0,missed:0}
const commit={id:privateRun.data.id,revision:0,actions:[],state:activeState}
assert.equal((await publicPost('save-code',{id:commit.id,revision:0},privateRun.cookie)).status,403)
const valid=await publicPost('save',commit,privateRun.cookie)
assert.deepEqual(valid.data,{revision:1})
const ask={id:commit.id,revision:1}
assert.equal((await publicPost('save-code',ask,copied.cookie)).status,403)
const exported=await publicPost('save-code',ask,privateRun.cookie)
assert.match(exported.data.code,/^[a-f0-9]{32}$/)
const importRun=await publicPost('load',{code:exported.data.code})
assert.equal(importRun.status,200)
assert.equal(importRun.data.code,undefined)
assert.equal((await publicPost('save',{...commit,revision:1},importRun.cookie)).status,403)
const changed=structuredClone(importRun.data.state);changed.player.x=3
const importedSave=await publicPost('save',{id:importRun.data.id,revision:1,actions:[],state:changed},importRun.cookie)
assert.deepEqual(importedSave.data,{revision:2})
const importCode=await publicPost('save-code',{id:importRun.data.id,revision:2},importRun.cookie)
assert.notEqual(importCode.data.code,exported.data.code)
assert.equal((await publicPost('load',{code:exported.data.code},privateRun.cookie)).data.state.player.x,0)
const publicUnauthorized=structuredClone(commit)
publicUnauthorized.revision=1;publicUnauthorized.state.orders.cents=100000
assert.equal((await publicPost('save',publicUnauthorized,privateRun.cookie)).status,422)
assert.equal((await publicPost('save',{...commit,revision:1,actions:[{type:'levelBoost'}]},privateRun.cookie)).status,422)
const burstRun=await publicPost('load',{code:slept.data.code})
const burstState=structuredClone(burstRun.data.state)
const burstIndexes=Array.from({length:64},(_,i)=>burstState.orders.index+i)
burstState.orders.index+=burstIndexes.length
burstState.orders.cancelled.push(...burstIndexes)
burstState.day.missed+=burstIndexes.length
assert.equal((await publicPost('save',{id:burstRun.data.id,revision:burstRun.data.revision,state:burstState,
 actions:burstIndexes.map(index=>({type:'expire',index}))},burstRun.cookie)).status,422)


assert.equal(owned.data.state.orders.cents,177500)
console.log('D1 save: legacy migration, courier payout, unlimited orders, validated day totals and next-day recovery passed')
