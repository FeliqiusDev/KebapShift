import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'

const app=await build({stdin:{resolveDir:process.cwd()+'/src',contents:`
 import './main'
 import {Vector3} from 'three'
 import {scene} from './art'
 import {player} from './world'
 import {apply,snapshot} from './save'
 import {cook,tick,notice,startWash} from './cooking'
 import {pickup,looseId,looseItems} from './inventory'
 import {crowdSnapshot,seatAvailable} from './customer'
 import {balance,orderSnapshot,syncOrderClock,courierOrder} from './orders'
 import {generateOrders} from './rules'
 import {restoreTutorial} from './tutorial-state'
 import {seats} from './layout'
 window.check={Vector3,scene,player,apply,snapshot,cook,tick,notice,startWash,pickup,looseId,looseItems,crowdSnapshot,seatAvailable,balance,orderSnapshot,syncOrderClock,courierOrder,generateOrders,restoreTutorial,seats}
`},bundle:true,write:false})
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1366,height:840},hasTouch:true})
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 await page.route('http://localhost:5173/',route=>route.fulfill({
  contentType:'text/html',body:readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,'')
 }))
 await page.goto('http://localhost:5173/')
 await page.addScriptTag({content:app.outputFiles[0].text})
 await page.locator('#skip').tap()
 await page.waitForFunction(()=>document.querySelector('main').hidden)
 await page.evaluate(()=>{
  const raf=window.requestAnimationFrame.bind(window)
  let time=performance.now()
  window.requestAnimationFrame=callback=>raf(()=>callback(time))
  window.frame=()=>new Promise(resolve=>raf(()=>raf(resolve)))
  window.addEventListener('mousemove',event=>event.stopPropagation(),true)
  document.getElementById('mobileControls').style.display='none'
  window.initial=check.snapshot()
  window.configure=({index=1,dish=false,ayran=false,full=false,lesson=false,legacy=false}={})=>{
   const state=structuredClone(initial)
   Object.assign(state.orders,{index,cents:10000,cancelled:[],timeLeft:undefined})
   state.orders.recipes=check.generateOrders();delete state.orders.seed
   if(legacy)state.orders.recipes.pop()
   if(lesson){state.tutorial.stage='stock';state.tutorial.stocked=[];state.kitchen.stock.fill(0)}
   if(index===1||index===7)Object.assign(state.orders.recipes[index],{contents:[0,5],sauces:[6],extras:[],ayran})
   if(dish)state.kitchen.pass={kind:'meal',variant:0,recipe:{base:'plate',onPlate:true,wrapped:true,contents:index===0?[0,1,5,6]:[0,5,6]}}
   if(ayran)state.kitchen.drinkPass={kind:'ayran',variant:0}
   if(full)state.kitchen.inventory.world=check.seats.map(({plateX,z},i)=>({
    id:'dirty'+i,item:{kind:'dirtyPlate',variant:0},p:[plateX,.79,z],r:[0,0,0],v:[0,0,0],drawer:-1,fall:false,settled:true
   }))
   check.apply(state)
  }
 })
 const inspect=()=>page.evaluate(()=>{
  const orders=check.orderSnapshot(),models=check.crowdSnapshot()
  const crowd=Array.from({length:Math.max(14,orders.index+2)},(_,i)=>models.find(model=>model.index===i)??{visible:false})
  return {orders,crowd,kitchen:check.snapshot().kitchen,balance:check.balance(),notice:check.notice(),courier:check.courierOrder(orders.index)}
 })
 const step=seconds=>page.evaluate(seconds=>check.tick(seconds),seconds)
 const stepWithRandom=(seconds,value)=>page.evaluate(([seconds,value])=>{
  const random=Math.random
  try{Math.random=()=>value;check.tick(seconds)}finally{Math.random=random}
 },[seconds,value])
 await page.evaluate(()=>configure())
 await step(2)
 assert.equal((await inspect()).orders.timeLeft,undefined)
 await step(4)
 let state=await inspect()
 assert.ok(state.crowd[1].ordering)
 assert.ok(state.orders.timeLeft>238&&state.orders.timeLeft<=240)
 const timerPixels=()=>page.evaluate(()=>{
  const board=check.scene.getObjectByName('orderBoard').material.map.image
  const bubble=check.scene.getObjectByName('orderSpeech').material.map.image
  return [
   Array.from(board.getContext('2d').getImageData(board.width-64,9,50,52).data),
   Array.from(bubble.getContext('2d').getImageData(4,4,104,104).data)
  ]
 })
 const green=await timerPixels()
 const colorCounts=(pixels,channel)=>pixels.filter((value,i)=>i%4===channel&&value>135&&value>pixels[i-channel+(channel===0?1:0)]+20).length
 for(const pixels of green)assert.ok(colorCounts(pixels,1)>10)
 await page.evaluate(()=>check.syncOrderClock(9))
 await step(.1)
 const red=await timerPixels()
 for(const pixels of red)assert.ok(colorCounts(pixels,0)>10)
 assert.notDeepEqual(red,green)
 await page.evaluate(()=>check.syncOrderClock(.13))
 await step(.2)
 state=await inspect()
 assert.deepEqual(state.orders.cancelled,[1])
 assert.equal(state.orders.index,2)
 assert.equal(state.balance,10000)
 assert.ok(state.crowd[1].leaving?.upset)
 assert.equal(state.crowd[2].visible,false)
 assert.match(state.notice,/Zeit abgelaufen/)
 await page.evaluate(()=>{
  const random=Math.random
  try{Math.random=()=>.1;check.tick(10)}finally{Math.random=random}
 })
 state=await inspect()
 assert.ok(state.crowd[1].visible&&state.crowd[1].z===-9.61&&state.crowd[1].x<0)
 await step(26)
 state=await inspect()
 assert.ok(!state.crowd[1].visible&&state.crowd[1].x<=-43)

 await page.evaluate(()=>configure({dish:true}))
 await step(6)
 await page.evaluate(()=>check.cook('bell',true))
 await stepWithRandom(1.3,.999)
 state=await inspect()
 assert.equal(state.balance,10750)
 assert.equal(state.kitchen.diners[0].index,1)
 assert.equal(state.crowd[2].visible,false)
 await step(59)
 assert.equal((await inspect()).crowd[2].visible,false)
 await step(1.2)
 assert.ok((await inspect()).crowd[2].visible)
 assert.equal((await inspect()).kitchen.inventory.world.filter(entry=>entry.item.kind==='dirtyPlate').length,1)

 await page.evaluate(()=>configure({dish:true}))
 await step(6)
 await page.evaluate(()=>check.cook('bell',true))
 await stepWithRandom(1.3,0)
 await step(9.8)
 assert.equal((await inspect()).crowd[2].visible,false)
 await step(.4)
 assert.ok((await inspect()).crowd[2].visible)

 await page.evaluate(()=>configure({index:0,lesson:true,dish:true}))
 await step(6)
 assert.equal((await inspect()).orders.timeLeft,undefined)
 await page.evaluate(()=>check.restoreTutorial({...check.snapshot().tutorial,stage:'bell'}))
 for(let i=0;i<3;i++)await step(50)
 state=await inspect()
 assert.ok(state.crowd[0].ordering)
 assert.equal(state.orders.timeLeft,undefined)
 assert.equal(state.orders.index,0)
 assert.deepEqual(state.orders.cancelled,[])
 assert.ok(state.crowd.slice(1).every(guest=>!guest.visible))
 assert.equal(await page.evaluate(()=>check.scene.getObjectByName('orderSpeech').visible),false)
 await page.evaluate(()=>check.cook('bell',true))
 await step(1.3)
 await step(36)
 assert.equal((await inspect()).orders.index,1)
 assert.ok((await inspect()).crowd.slice(1).every(guest=>!guest.visible))
 assert.equal(await page.locator('#shiftStart').isVisible(),false)
 const washing=await page.evaluate(()=>{
  const plate=check.looseItems().find(item=>item.kind==='dirtyPlate')
  if(!plate)return false
  check.pickup(check.looseId(plate),true)
  return check.startWash()
 })
 assert.ok(washing)
 await step(4.1)
 assert.ok(await page.locator('#shiftStart').isVisible())
 assert.match(await page.locator('#shiftStart').textContent(),/Check out new recipes!/)
 await page.waitForFunction(()=>getComputedStyle(document.querySelector('#shiftStart > div')).opacity==='1')
 await page.screenshot({path:'shift-start-review.jpg'})
 await step(2)
 assert.ok((await inspect()).crowd.slice(1).every(guest=>!guest.visible))
 await step(1)
 assert.equal(await page.locator('#shiftStart').isVisible(),false)
 assert.ok((await inspect()).crowd[1].visible)
 assert.ok((await inspect()).crowd.slice(2).every(guest=>!guest.visible))
 for(let i=1;i<=13;i++){
  for(let second=0;second<80;second++){
   const state=await inspect()
   if(state.crowd[i].ordering&&state.orders.timeLeft!==undefined)break
   await step(1)
  }
  state=await inspect()
  assert.ok(state.crowd[i].ordering,'guest '+i+' reached the counter')
  assert.ok(state.crowd.slice(i+1).every(guest=>!guest.visible))
  assert.ok(state.orders.timeLeft>(state.courier?118:238))
  await page.evaluate(()=>check.syncOrderClock(.04))
  await stepWithRandom(.2,.25)
  assert.equal((await inspect()).orders.index,i+1)
  assert.ok((await inspect()).crowd.slice(i+1).every(guest=>!guest.visible))
 }
 assert.equal(await page.locator('#servedCount').count(),0)

 await page.evaluate(()=>configure({index:7,dish:true,ayran:true,full:true}))
 await step(6)
 state=await inspect()
 assert.equal(state.orders.recipes[7].name,'LieferAli')
 assert.equal(await page.locator('#courierArrival strong').textContent(),'LieferAli')
 assert.ok(await page.locator('#courierArrival').isVisible())
 assert.equal((await page.locator('#courierArrival').boundingBox()).x,24)
 assert.ok(state.crowd[7].ordering)
 assert.ok(state.orders.timeLeft>118&&state.orders.timeLeft<=120)
 assert.equal(await page.evaluate(()=>check.seatAvailable()),false)
 await page.evaluate(()=>{
  check.syncOrderClock(41.3)
  check.apply(check.snapshot())
 })
 assert.equal((await inspect()).orders.timeLeft,41.3)
 await step(6)
 await page.evaluate(()=>{
  Object.assign(check.player,{x:4.23,z:2.15,eye:1.55,y:0,yaw:.06,pitch:-.06})
  return frame()
 })
 await page.screenshot({path:'courier-order-review.jpg'})
 await page.evaluate(()=>{
  Object.assign(check.player,{x:3.85,z:-2.40,yaw:2.96,pitch:-.12})
  return frame()
 })
 await page.screenshot({path:'courier-back-review.jpg'})
 await page.evaluate(()=>{
  check.syncOrderClock(.10)
  check.cook('bell',true)
 })
 await step(.55)
 assert.equal((await inspect()).orders.timeLeft,.10)
 assert.ok((await inspect()).kitchen.submitted)
 await step(.65)
 state=await inspect()
 assert.equal(state.orders.index,8)
 assert.equal(state.balance,11900)
 assert.ok(state.crowd[7].leaving?.recipe.ayran)
 assert.equal(state.kitchen.diners.length,0)
 assert.equal(state.kitchen.pass,null)
 assert.equal(state.kitchen.drinkPass,null)
 assert.equal(state.kitchen.inventory.world.filter(entry=>entry.item.kind==='plate').length,1)
 assert.equal(state.kitchen.inventory.world.filter(entry=>entry.item.kind==='dirtyPlate').length,8)
 await page.evaluate(()=>{
  const random=Math.random
  try{Math.random=()=>.9;check.tick(10)}finally{Math.random=random}
 })
 state=await inspect()
 assert.ok(state.crowd[7].visible&&state.crowd[7].z===-9.61&&state.crowd[7].x>4.75)
 assert.ok(state.crowd[7].leaving?.recipe.ayran)
 await step(23)
 state=await inspect()
 assert.ok(!state.crowd[7].visible&&state.crowd[7].x>=43)

 await page.evaluate(()=>configure({index:7,dish:true,ayran:true}))
 await step(6)
 await page.evaluate(()=>check.syncOrderClock(.04))
 await step(.2)
 state=await inspect()
 assert.deepEqual(state.orders.cancelled,[7])
 assert.ok(state.crowd[7].leaving?.upset)
 assert.equal(state.balance,10000)
 assert.ok(state.kitchen.pass)
 assert.ok(state.kitchen.drinkPass)
 await page.evaluate(()=>configure({index:6,legacy:true}))
 await step(6)
 state=await inspect()
 assert.equal(state.orders.recipes.length,10)
 assert.equal(state.orders.recipes[6].name,'LieferAli')
 assert.ok(state.orders.timeLeft>118&&state.orders.timeLeft<=120)
 assert.ok(await page.evaluate(()=>check.scene.getObjectByName('LieferAli').visible))
 assert.deepEqual(errors,[])
 console.log('Customer orders: unlimited practice, arrivals beyond ten guests, timeout, save/restore and courier pickup passed')
}finally{await browser.close()}
