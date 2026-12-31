import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const app=await build({stdin:{resolveDir:process.cwd()+'/src',contents:`
 import './main'
 import {scene} from './art'
 import {startTestShift,snapshot,apply} from './save'
 import {orderSupplies,deliveryTick,deliveryVisible,movingDelivery,deliverySnapshot} from './supply'
 import {looseItems} from './inventory'
 import {removeLoose,looseId} from './inventory'
 import {trafficFrame} from './traffic'
 import {player} from './world'
 window.test={removeLoose,looseId,trafficFrame,player,scene,startTestShift,snapshot,apply,orderSupplies,deliveryTick,deliveryVisible,movingDelivery,deliverySnapshot,looseItems}
`},bundle:true,write:false})
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1200,height:800},hasTouch:true})
 const failures=[]
 page.on('pageerror',error=>failures.push(error.message))
 const url='http://localhost:5173/'
 await page.route(url,r=>r.fulfill({contentType:'text/html',body:readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,'')}))
 await page.goto(url)

 await page.addScriptTag({content:app.outputFiles[0].text})
 const result=await page.evaluate(()=>{
  const t=window.test
  t.startTestShift()
  const state=t.snapshot()
  state.orders.xp=100000
  state.orders.cents=100000
  if(!state.progression.installed.includes('fryer')||!state.kitchen.fryerInstalled)throw Error('missing test shift fryer')
  t.apply(state)
  const wait=t.scene.getObjectByName('waitingDeliveryTruck')
  const truck=t.scene.getObjectByName('deliveryTruck')
  function advance(n){
   for(let i=0;i<n;i++){t.trafficFrame(.025);t.deliveryTick(.025)}
  }
  const check=(v,m)=>{if(!v)throw Error(m+JSON.stringify(t.deliverySnapshot()))}
  const unload=id=>{
   for(let i=0;i<3200&&!t.deliveryVisible();i++)advance(1)
   const boxes=t.looseItems().filter(it=>it.kind==='supplyBox')
   check(t.deliveryVisible()&&boxes.length===1&&boxes[0].productId===id,'wrong cargo '+id)
   t.removeLoose(t.looseId(boxes[0]))
   advance(87)
  }
  check(t.orderSupplies(['bread']),'bread')
  advance(1200)
  check(t.deliveryVisible(),'first truck')
  for(const id of ['fries','paper','fries'])check(t.orderSupplies([id]),id)
  advance(800)
  check(wait.visible&&Math.abs(wait.position.x+5)<.2&&t.deliveryVisible(),'waiting '+wait.position.x)
  t.apply(t.snapshot())
  advance(700)
  check(wait.visible&&t.deliveryVisible(),'restore')
  unload('bread')
  Object.assign(t.player,{x:-13,z:-9.6})
  advance(600)
  check(wait.visible&&truck.visible,'pedestrian')
  Object.assign(t.player,{x:2,z:5})
  for(const id of ['fries','paper','fries'])unload(id)
  advance(1800)
  check(!truck.visible&&!wait.visible&&!t.looseItems().some(it=>it.kind==='supplyBox'),'duplicates')
  const fresh=t.snapshot()
  fresh.progression.bought=fresh.progression.bought.filter(id=>id!=='fryer')
  fresh.progression.installed=fresh.progression.installed.filter(id=>id!=='fryer')
  fresh.kitchen.fryerInstalled=false
  t.apply(fresh)
  t.deliveryTick(.025)
  check(t.orderSupplies(['fries']),'fries after unlock')
  advance(1200)
  check(t.deliveryVisible()&&t.looseItems().some(it=>it.furnitureId==='fryer'),'fryer overtaken')
  t.apply(t.snapshot())
  const box=t.looseItems().find(it=>it.furnitureId==='fryer')
  t.removeLoose(t.looseId(box))
  advance(90)
  unload('fries')
  return '4 orders, parked truck, reload, pedestrian, FIFO passed'
 })
 assert.deepEqual(failures,[])
 console.log(result)
}finally{await browser.close()}

