import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'

const app=await build({stdin:{resolveDir:process.cwd()+'/src',contents:`
 import './main'
 import {customer,guestArrivalInterval,guestCapacity,restoreDiners} from './customer'
 import {guestMealModels} from './cooking'
 import {orderSnapshot,restoreOrders} from './orders'
 import {restoreProgression} from './progression'
 import {furniture} from './rules'
 import {scene} from './art'
 window.check={customer,guestArrivalInterval,guestCapacity,restoreDiners,guestMealModels,orderSnapshot,restoreOrders,restoreProgression,furniture,scene}
`},bundle:true,write:false})
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1280,height:800}})
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 await page.route('http://localhost:5173/',route=>route.fulfill({contentType:'text/html',body:readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,'')}))
 await page.goto('http://localhost:5173/')
 await page.addScriptTag({content:app.outputFiles[0].text})
 const cadence=await page.evaluate(()=>[
  check.guestArrivalInterval(1,0),check.guestArrivalInterval(1,.5),check.guestArrivalInterval(1,1),
  check.guestArrivalInterval(25,0),check.guestArrivalInterval(25,.5),check.guestArrivalInterval(25,1)
 ])
 assert.deepEqual(cadence.slice(0,5),[25.5,30,34.5,2.55,3])
 assert.ok(Math.abs(cadence[5]-3.45)<1e-10)
 assert.deepEqual(await page.evaluate(()=>[1,5,6,7,25].map(level=>check.guestCapacity(level))),[2,2,2,3,8])
 await page.evaluate(()=>{
  check.restoreProgression({bought:check.furniture.map(f=>f.id),installed:check.furniture.map(f=>f.id),key:true,unlocked:true})
  check.restoreOrders({...check.orderSnapshot(),index:1})
  const recipe={fries:'side',contents:[0],wrapped:true,ayran:false,cola:true}
  check.restoreDiners([{index:0,slot:0,seat:0,recipe,remaining:20}],r=>{
   const [meal,drink]=check.guestMealModels(r)
   if(drink)drink.name='testCustomerDrink'
   return [meal,drink]
  })
 })
 const step=seconds=>page.evaluate(seconds=>{
  for(let t=0;t<seconds;t+=.05)check.customer(Math.min(.05,seconds-t),null,null,false,null,()=>{})
 },seconds)
 await step(3.2)
 const handFry=await page.evaluate(()=>{
  const held=check.scene.getObjectByName('heldEatingFry')
  return held?.visible===true&&held.children.length===3&&held.children.every(fry=>fry.visible)
 })
 assert.ok(handFry,'customer brings a fry toward the mouth')
 await step(.6)
 const drinkTilt=await page.evaluate(()=>check.scene.getObjectByName('testCustomerDrink')?.rotation.x)
 assert.ok(typeof drinkTilt==='number'&&drinkTilt<-.05,'drink tilts toward the mouth')
 await step(.2)
 const remaining=await page.evaluate(()=>{
  const side=check.scene.getObjectByName('friesSide')
  return side?.children[1]?.children.filter(stick=>stick.visible).length
 })
 assert.equal(remaining,29,'three fries disappear from the side plate')
 assert.deepEqual(errors,[])
 console.log('Customer flow and food animation: level cadence, fry reach/consumption and drink tilt passed')
}finally{await browser.close()}
