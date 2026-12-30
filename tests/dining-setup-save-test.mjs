import {diningFurniture,kitchenFurniture,furniture,startingFunds,starterProducts} from '../src/rules.ts'
import assert from 'node:assert/strict'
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

const items=furniture.map(item=>item.id)
const kitchen=kitchenFurniture.map(item=>item.id)
const actions=[{type:'claim'},{type:'key'},{type:'unlock'},...furniture.map(({id})=>({type:'furniture',id}))]
state.orders.cents=startingFunds-furniture.reduce((n,item)=>n+item.price,0)
Object.assign(state.intro,{active:false,collected:true,elapsed:8.5})
state.progression={bought:items,installed:kitchen,key:true,unlocked:true}
state.tutorial.stage='install'
state.delivery.furnitureQueue=diningFurniture.map(item=>item.id)
request.actions=[...actions,...kitchen.map(id=>({type:'install',id}))]
const bypass=structuredClone(request)
bypass.state.tutorial.stage='supplies'
assert.equal((await post('save',bypass,cookie)).status,422)
const inProgress=await post('save',request,cookie)
assert.equal(inProgress.status,200,JSON.stringify(inProgress.data))
state.tutorial={...state.tutorial,stage:'stock',purchased:true}
state.progression.installed=items
state.delivery.furnitureQueue=[]
state.delivery.supplyQueue=[starterProducts.map(p=>p.id)]
state.orders.cents-=starterProducts.reduce((n,p)=>n+p.price,0)
request.revision=inProgress.data.revision
request.actions=[...diningFurniture.map(({id})=>({type:'install',id})),{type:'supplies',ids:state.delivery.supplyQueue[0]}]
const completed=await post('save',request,cookie)
assert.equal(completed.status,200,JSON.stringify(completed.data))

// Seed the pre-update shop, where the dining room was already furnished.
const row=sqlite.prepare('SELECT code_hash,ledger,state FROM game_saves').get()
const ledger=JSON.parse(row.ledger),legacy=JSON.parse(row.state)
delete ledger.diningSetup
ledger.bought=ledger.installed=kitchen
legacy.progression.bought=legacy.progression.installed=kitchen
ledger.cents=legacy.orders.cents=150000-kitchenFurniture.reduce((n,item)=>n+item.price,0)-starterProducts.reduce((n,p)=>n+p.price,0)
sqlite.prepare('UPDATE game_saves SET ledger=?,state=? WHERE code_hash=?').run(JSON.stringify(ledger),JSON.stringify(legacy),row.code_hash)
const restored=await post('load',{code})
assert.equal(restored.status,200)
assert.deepEqual(restored.data.state.progression.installed,items)
assert.equal(restored.data.state.orders.cents,legacy.orders.cents)
const again=await post('save',{id:restored.data.id,code:restored.data.code,revision:restored.data.revision,actions:[],state:restored.data.state},restored.cookie)
assert.equal(again.status,200,JSON.stringify(again.data))
console.log('Server enforces the dining setup, accepts completed orders and migrates legacy saves')
