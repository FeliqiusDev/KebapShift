import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'

const app=await build({stdin:{resolveDir:process.cwd()+'/src',contents:`
 import './main'
 import {PerspectiveCamera,Vector3} from 'three'
 import {scene} from './art'
 import {player} from './world'
 import {aim,use,lightingSnapshot,restoreLight} from './service'
 import {daySnapshot,sleepActive,presentDay,setClockMinutes,recapPhase} from './day'
 import {openingSign,openingSignHit,shopSignFrame} from './restaurant'
 import {crowdSnapshot,guestsInside} from './customer'
 import {snapshot,apply} from './save'
 import {currentOrder,spend,orderDisplay,syncOrderClock} from './orders'
 import {tick} from './cooking'
 import {pedestrianFrame} from './pedestrians'
 import {recipeAt,expectedContents} from './rules'
 const camera=new PerspectiveCamera()
 const interact=(x,z,pitch=0)=>{
  Object.assign(player,{x,y:0,z,yaw:0,pitch,eye:1.65,vx:0,vz:0})
  camera.position.set(x,1.65,z);camera.rotation.set(pitch,0,0,'YXZ')
  scene.updateMatrixWorld(true)
  if(z===-7)camera.lookAt(openingSignHit.getWorldPosition(new Vector3()))
  camera.updateMatrixWorld(true)
  const label=aim(camera)
  use()
  return label
 }
 window.check={scene,player,daySnapshot,sleepActive,presentDay:()=>presentDay(true,guestsInside()),setClockMinutes,recapPhase,openingSign,shopSignFrame,crowdSnapshot,guestsInside,snapshot,apply,currentOrder,spend,tick,interact,lightingSnapshot,restoreLight,orderDisplay,syncOrderClock,pedestrianFrame,recipeAt,expectedContents}
`},bundle:true,write:false})
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const desktop=process.env.DAY_DESKTOP==='1'
 const page=await browser.newPage({viewport:{width:1366,height:840},hasTouch:!desktop})
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 await page.addInitScript(()=>{
  const connect=AudioNode.prototype.connect
  AudioNode.prototype.connect=function(destination,...args){
   if(this instanceof GainNode&&destination instanceof AudioDestinationNode)window.sleepGain=this.gain
   if(this instanceof GainNode&&destination instanceof GainNode&&destination.gain===window.sleepGain)window.masterGain=this.gain
   return connect.call(this,destination,...args)
  }
 })
 await page.route('http://localhost:5173/',route=>route.fulfill({
  contentType:'text/html',body:readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,'')
 }))
 await page.goto('http://localhost:5173/')
 await page.addScriptTag({content:app.outputFiles[0].text})
 if(desktop)await page.locator('#skip').click()
 else await page.locator('#skip').tap()
 await page.waitForFunction(()=>document.querySelector('main').hidden)
 if(desktop)await page.waitForFunction(()=>document.pointerLockElement===document.querySelector('canvas'))
 await page.locator('#shopStatus').waitFor({state:'visible'})
 const status=await page.locator('#shopStatus').boundingBox()
 assert.ok(status.height<50&&status.y>750&&status.x>=10)
 await page.evaluate(()=>{
  const raf=window.requestAnimationFrame.bind(window),time=performance.now()
  window.requestAnimationFrame=callback=>raf(()=>callback(time))
  document.getElementById('mobileControls').style.display='none'
 })
 assert.deepEqual(await page.evaluate(()=>{
  const {daySnapshot,tick,interact,shopSignFrame,openingSign,crowdSnapshot}=check
  const before=daySnapshot().minute
  tick(1)
  const passed=daySnapshot().minute-before
  const close=interact(4.75,-7)
  shopSignFrame(.6)
  const flipped=openingSign.rotation.y===Math.PI
  const old=crowdSnapshot().find(guest=>guest.visible)?.index
  tick(30)
  return {passed,close,flipped,open:daySnapshot().open,sameGuest:crowdSnapshot().filter(guest=>guest.visible).every(guest=>guest.index===old)}
 }),{passed:1,close:'Laden schließen',flipped:true,open:false,sameGuest:true})
 await page.evaluate(()=>{
  const state=check.snapshot()
  state.orders.index=42
  for(let seed=0;seed<1000;seed++){
   const order=check.recipeAt(state.orders.recipes,42,seed)
   if(order.extras.length&&order.ayran){state.orders.seed=seed;break}
  }
  state.day={number:1,minute:420,open:false,sales:0,expenses:0,served:0,missed:0}
  check.apply(state);check.shopSignFrame(.6)
 })
 assert.equal(await page.evaluate(()=>check.interact(4.75,-7)),'Laden öffnen')
 await page.evaluate(()=>check.tick(6))
 assert.ok(await page.evaluate(()=>check.crowdSnapshot().some(guest=>guest.ordering&&guest.index===42)))
 const notice=await page.evaluate(()=>{
  const order=check.currentOrder()
  const {recipes,seed}=check.snapshot().orders
  let couriers=0
  for(let i=1;i<=10000;i++)if(check.recipeAt(recipes,i,seed).name==='LieferAli')couriers++
  return {name:order.name,couriers}
 })
 assert.ok(notice.couriers>=950&&notice.couriers<=1050,notice.couriers)
 const arrival=page.locator(notice.name==='LieferAli'?'#courierArrival':'#guestArrival')
 assert.ok(await arrival.isVisible())
 assert.equal(await arrival.locator('strong').textContent(),notice.name)
 const toastBox=await arrival.boundingBox()
 assert.equal(toastBox.x,24)
 const card=await page.evaluate(()=>{
  const order=check.currentOrder(),name=order.name,text=[],badgeText=[]
  const proto=CanvasRenderingContext2D.prototype,original=proto.fillText,stroke=proto.stroke
  let checks=0
  proto.fillText=function(value,...args){
   (this.canvas.width===112?badgeText:text).push(value)
   return original.call(this,value,...args)
  }
  proto.stroke=function(...args){if(this.strokeStyle==='#b9ffcf')checks++;return stroke.apply(this,args)}
  let baseChecks
  try{
   check.orderDisplay([...order.contents,...order.sauces],true,false,true)
   baseChecks=checks;checks=0
   check.orderDisplay(check.expectedContents(order),true,false,true)
  }
  finally{proto.fillText=original;proto.stroke=stroke}
  return {name,text,badgeText,checks,baseChecks}
 })
 assert.ok(card.text.includes(card.name))
 assert.equal(card.checks-card.baseChecks,1)
 assert.ok(['Ingredients','Sauces','Extras / Sides','Ayran'].every(label=>card.text.includes(label)))
 assert.ok(card.text.some(label=>label.startsWith('+1 ')))
 assert.ok(card.text.some(value=>/^[$][0-9]+[.][0-9]{2}$/.test(value)))
 assert.ok(card.text.every(value=>!/[0-9] *[/] *[0-9]/.test(value)&&value!=='ORDER OPEN'))
 assert.ok(card.badgeText.length>0&&card.badgeText.every(value=>/^[0-9]:[0-9]{2}$/.test(value)))
 assert.ok(await page.evaluate(()=>check.scene.getObjectByName('orderSpeech').visible))
 await page.evaluate(()=>Object.assign(check.player,{x:3.55,z:1.75,yaw:0,pitch:.16}))
 await page.screenshot({path:'day-order-review.jpg'})
 await page.evaluate(()=>{check.setClockMinutes(1200);check.presentDay()})
 assert.equal(await page.locator('#dayClock').textContent(),'Day 1 · 20:00')
 assert.ok(await page.locator('#closeNotice').isHidden())
 await page.evaluate(()=>{check.syncOrderClock(.03);check.tick(.2);check.tick(9);check.presentDay()})
 assert.equal(await page.evaluate(()=>check.guestsInside()),false)
 assert.ok(await page.locator('#closeNotice').isVisible())
 assert.ok(await page.getByText('Restock the kitchen (optional)').isVisible())
 assert.equal(await page.locator('#closeShopTask').getAttribute('data-done'),'false')
 assert.equal(await page.locator('#lightsOffTask').getAttribute('data-done'),'false')
 assert.ok(await page.evaluate(()=>{
  check.pedestrianFrame(30)
  return check.scene.children.every(model=>model.name!=='sidewalkPedestrian'||!model.visible)
 }))
 assert.equal(await page.evaluate(()=>check.interact(.37,9.65,-.81)),'Erst den Laden schließen')
 assert.equal(await page.evaluate(()=>check.interact(4.75,-7)),'Laden schließen')
 await page.evaluate(()=>check.presentDay())
 assert.equal(await page.locator('#closeShopTask').getAttribute('data-done'),'true')
 assert.equal(await page.evaluate(()=>check.interact(.37,9.65,-.81)),'Licht im Sicherungskasten ausschalten')
 await page.evaluate(()=>{
  const light=check.lightingSnapshot()
  check.restoreLight(true,{...light,breakers:[false,false,false,true]})
  check.spend(480)
  check.presentDay()
 })
 assert.equal(await page.locator('#lightsOffTask').getAttribute('data-done'),'true')
 assert.ok(await page.locator('#closingSleep').isVisible())
 await page.evaluate(()=>{
  const light=check.lightingSnapshot()
  check.restoreLight(true,{...light,breakers:[false,true,false,true]});check.presentDay()
 })
 assert.equal(await page.locator('#lightsOffTask').getAttribute('data-done'),'false')
 assert.ok(await page.locator('#closingSleep').isHidden())
 await page.evaluate(()=>{
  const light=check.lightingSnapshot()
  check.restoreLight(true,{...light,breakers:[true,true,true,false]});check.presentDay()
 })
 assert.equal(await page.locator('#lightsOffTask').getAttribute('data-done'),'true')
 await page.evaluate(()=>Object.assign(check.player,{x:.9,z:9.78,yaw:.33,pitch:-.62}))
 await page.screenshot({path:'day-sleeping-bag-review.jpg'})
 const volume=await page.evaluate(()=>window.masterGain.value)
 assert.ok(volume>0&&await page.evaluate(()=>window.sleepGain.value)===1)
 assert.equal(await page.evaluate(()=>check.interact(.37,9.65,-.81)),'Schlafen')
 assert.ok(await page.evaluate(()=>check.sleepActive()))
 if(desktop)await page.waitForFunction(()=>!document.pointerLockElement)
 assert.equal(await page.locator('#recapPrevious').textContent(),'0')
 assert.equal(await page.locator('#recapCurrent').textContent(),'1')
 assert.ok((await page.locator('#dayRecap').textContent()).includes('$4.80'))
 await page.waitForFunction(()=>getComputedStyle(document.querySelector('#nextDay')).opacity==='1')
 assert.equal(await page.evaluate(()=>window.sleepGain.value),0)
 await page.screenshot({path:'day-recap-review.jpg'})
 await page.evaluate(()=>check.tick(12))
 assert.equal(await page.evaluate(()=>check.daySnapshot().number),1)
 await page.getByRole('button',{name:'Start Next Day'}).click()
 if(desktop)await page.waitForFunction(()=>document.pointerLockElement===document.querySelector('canvas'))
 assert.equal(await page.evaluate(()=>check.recapPhase()),'fade')
 await page.evaluate(()=>check.tick(.9))
 assert.equal(await page.evaluate(()=>check.daySnapshot().number),1)
 assert.equal(await page.evaluate(()=>window.sleepGain.value),0)
 await page.evaluate(()=>check.tick(.4))
 assert.equal(await page.evaluate(()=>check.recapPhase()),'dawn')
 assert.equal(await page.locator('#morningTitle').textContent(),'Day 2')
 await page.waitForFunction(()=>window.sleepGain.value===1)
 assert.equal(await page.evaluate(()=>window.masterGain.value),volume)
 assert.deepEqual(await page.evaluate(()=>{
  check.tick(1.8);check.apply(check.snapshot());return check.daySnapshot()
 }),{number:2,minute:420,open:false,sales:0,expenses:0,served:0,missed:0})
 assert.deepEqual(errors,[])
 console.log('Day cycle: clock, guest departure, live breaker checklist, recap, Start Next Day and next-day restore passed')
}finally{await browser.close()}
