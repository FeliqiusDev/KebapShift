import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'

const app=await build({stdin:{resolveDir:process.cwd()+'/src',contents:`
 import './main'
 import {scene} from './art'
 import {startTestShift,snapshot,apply} from './save'
 import {openComputer,closeComputer} from './computer'
 import {starterProducts,orderSupplies,deliveryTick,deliverySnapshot,deliveryStatus,deliveryVisible,restoreDelivery,truckContact} from './supply'
 import {player,blocked} from './world'
 import {cook} from './cooking'
 import {spitBody} from './environment'
 import {looseItems,looseId,removeLoose} from './inventory'
 window.test={scene,startTestShift,snapshot,apply,openComputer,closeComputer,starterProducts,orderSupplies,deliveryTick,deliverySnapshot,deliveryStatus,deliveryVisible,restoreDelivery,truckContact,player,blocked,looseItems,looseId,removeLoose,cook,spitBody}
`},bundle:true,write:false})
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true})
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 const url='http://localhost:5173/'
 const html=readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,'')
 await page.route(url,route=>route.fulfill({contentType:'text/html',body:html}))
 await page.goto(url)
 await page.addScriptTag({content:app.outputFiles[0].text})
 await page.locator('#skip').tap()
 await page.waitForFunction(()=>document.querySelector('main').hidden)
 await page.evaluate(()=>{
  const state=test.snapshot()
  state.kitchen.grills[0].occupied=true
  state.kitchen.grills[0].closed=true
  test.apply(state)
 })
 assert.deepEqual(await page.evaluate(()=>test.scene.getObjectByName('worldHud').children.map(child=>child.name).sort()),
  ['grillTimer','grillTimer','orderSpeech'])
 await page.keyboard.press('u')
 await page.locator('#cash').waitFor({state:'hidden'})
 assert.ok(await page.evaluate(()=>{
  const hud=test.scene.getObjectByName('worldHud')
  return !hud.visible&&hud.getObjectByName('grillTimer').visible
 }))
 await page.keyboard.press('u')
 await page.locator('#cash').waitFor({state:'visible'})
 assert.ok(await page.evaluate(()=>test.scene.getObjectByName('worldHud').visible))
 assert.deepEqual(await page.evaluate(()=>{
  const {apply,snapshot,cook,spitBody}=window.test
  const state=snapshot()
  const fullPortions=state.kitchen.meatRemaining
  state.kitchen.inventory.slots=[{kind:'tool',variant:0},null,null]
  state.kitchen.inventory.active=0
  apply(state)
  const full=spitBody.scale.clone()
  cook('spit',true)
  const smaller=spitBody.scale.x<full.x&&spitBody.scale.y<full.y&&spitBody.scale.z<full.z
  const usedOne=snapshot().kitchen.meatRemaining===fullPortions-1
  state.kitchen.meatRemaining=1
  apply(state)
  const lastPortion=spitBody.visible&&Math.abs(spitBody.scale.x**3-1/fullPortions)<1e-8
  cook('spit',true)
  return {smaller,usedOne,lastPortion,empty:snapshot().kitchen.meatRemaining===0&&!spitBody.visible}
 }),{smaller:true,usedOne:true,lastPortion:true,empty:true})

 await page.evaluate(()=>{
  const t=window.test,state=t.snapshot()
  state.progression.bought=[];state.progression.installed=[]
  state.tutorial={stage:'furniture',purchased:false,stocked:[],roastSeconds:0}
  state.orders.cents=150000
  t.apply(state)
  return t.openComputer()
 })
 await page.waitForFunction(()=>!document.getElementById('computerUI').hidden)
 await page.getByRole('button',{name:'Supplies',exact:true}).click()
 assert.ok(await page.getByRole('button',{name:'Food supplies',exact:true}).isDisabled())
 await page.getByRole('button',{name:'Equipment',exact:true}).click()
 assert.equal(await page.locator('#computerShop button:enabled').count(),6)
 await page.evaluate(()=>window.test.closeComputer())

 await page.evaluate(()=>{
  const t=window.test
  t.startTestShift()
  const state=t.snapshot()
  state.tutorial={stage:'supplies',purchased:false,stocked:[],roastSeconds:0}
  state.orders.index=0
  t.apply(state)
  return t.openComputer()
 })
 await page.waitForFunction(()=>!document.getElementById('computerUI').hidden)
 await page.getByRole('button',{name:'Supplies',exact:true}).click()
 await page.getByRole('button',{name:'Food supplies',exact:true}).click()
 for(let i=0;i<14;i++){
  await page.locator('#computerShop button[aria-label^="Add "]:enabled').first().click()
  if(i>=3&&i<13)await page.keyboard.press('ArrowDown')
 }
 await page.getByRole('button',{name:'Place order',exact:true}).click()
 assert.deepEqual(await page.evaluate(()=>{
  const {manifest,supplyQueue}=test.deliverySnapshot()
  return [...manifest,...supplyQueue.flat()]
 }),await page.evaluate(()=>test.starterProducts.map(product=>product.id)))
 await page.evaluate(()=>{
  test.closeComputer()
  test.restoreDelivery({manifest:[],supplyQueue:[],furnitureQueue:[],visible:false,departing:0})
 })

 await page.evaluate(()=>{
  const t=window.test
  t.startTestShift()
  const check=(condition,message)=>{if(!condition)throw Error(message)}
  const truck=t.scene.getObjectByName('deliveryTruck'),outgoing=t.scene.getObjectByName('departingDeliveryTruck')
  const stepUntil=(predicate,ordering=false)=>{
   for(let i=0;i<2200&&!predicate();i++)t.deliveryTick(.05,ordering)
   check(predicate(),'truck did not reach expected phase')
  }
  const orders=['bread','paper','ayran','fresh0']
  for(const id of orders)check(t.orderSupplies([id]),'order rejected: '+id)
  check(t.deliveryStatus()==='Bestellung in Auftrag gegeben','queue status')
  stepUntil(()=>truck.visible)
  const saved=t.deliverySnapshot()
  check(saved.manifest[0]===orders[0]&&saved.supplyQueue.length===3,'active order and queue')
  t.restoreDelivery(saved)
  for(const [index,id] of orders.entries()){
   stepUntil(t.deliveryVisible)
   const cargo=t.looseItems().filter(item=>item.kind==='supplyBox')
   check(cargo.length===1&&cargo[0].productId===id,'out of order or duplicated: '+id)
   check(!t.truckContact(),'parked truck caused an impact')
   t.removeLoose(t.looseId(cargo[0]))
   if(index===orders.length-1)break
   stepUntil(()=>outgoing.visible&&truck.visible,true)
   check(truck.position.z<outgoing.position.z-2.5,'trucks share the same lane')
   check(outgoing.position.x>=3&&outgoing.position.x<45,'new truck waited past lane clearance')
   const previous={...t.player}
   Object.assign(t.player,{x:outgoing.position.x,z:outgoing.position.z})
   check(t.truckContact(),'outbound truck did not register contact')
   Object.assign(t.player,previous)
  }
  t.restoreDelivery({manifest:[],supplyQueue:[],furnitureQueue:[],visible:false,departing:0})
  check(t.orderSupplies(['bread']),'collision test order')
  stepUntil(()=>truck.visible)
  check(!t.blocked(truck.position.x,truck.position.z),'moving truck still has a blocking hitbox')
  Object.assign(t.player,{x:truck.position.x,z:truck.position.z,vx:0,vz:0})
 })
 await page.waitForFunction(()=>!document.getElementById('introBlink').hidden)
 await page.waitForFunction(()=>test.player.z===8.24&&document.getElementById('introBlink').style.opacity<1)
 assert.deepEqual(await page.evaluate(()=>[test.player.x,test.player.z]),[1.03,8.24])
 await page.waitForFunction(()=>document.getElementById('introBlink').hidden,null,{timeout:10000})
 assert.deepEqual(await page.evaluate(()=>[test.player.x,test.player.z]),[1.03,8.24])
 assert.deepEqual(errors,[])
 console.log('Developer world HUD, meat portions, PC tutorial route, delivery queue and truck recovery passed')
}finally{
 await browser.close()
}
