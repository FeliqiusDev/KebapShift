import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'

const app=await build({stdin:{resolveDir:process.cwd()+'/src',contents:`
 import './main'
 import {PerspectiveCamera,Vector3} from 'three'
 import {scene} from './art'
 import {doors,panel,player} from './world'
 import {aim,use,lightingSnapshot,restoreLight,serviceFrame} from './service'
 import {daySnapshot,sleepActive,presentDay,setClockMinutes,recapPhase} from './day'
 import {openingSign,openingSignHit,shopSignFrame} from './restaurant'
 import {crowdSnapshot,guestsInside} from './customer'
 import {snapshot,apply} from './save'
 import {currentOrder,spend,orderDisplay,syncOrderClock} from './orders'
 import {cook,kitchenBusy,kitchenSnapshot,stockEntries,tick} from './cooking'
 import {bulkSauceLevels,outsideBin,panels,targets} from './environment'
 import {drop,equipped,take} from './inventory'
 import {servingFrame} from './serving-animation'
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
 const lightAt=minute=>{
  setClockMinutes(minute);serviceFrame(camera,0)
  const lamp=scene.getObjectByName('facadeDownlight')
  return {sky:scene.background.getHexString(),fog:scene.fog.color.getHexString(),power:lamp.intensity,
   beam:lamp.userData.beam.visible,tint:lamp.color.getHexString(),
   sunlight:scene.children.find(light=>light.isDirectionalLight).intensity}
 }
 const toggleFridge=(id,x,z)=>{
  const door=doors.find(door=>door.id===id)
  door.t=door.open?1:0
  const pose=panel(door),leaf=panels[doors.indexOf(door)]
  leaf.position.set(pose.x,door.y,pose.z);leaf.rotation.y=pose.angle
  Object.assign(player,{x,y:0,z,yaw:0,pitch:0,eye:1.65,vx:0,vz:0})
  scene.updateMatrixWorld(true)
  const handle=targets.filter(mesh=>mesh.userData.id===id).at(-1)
  camera.position.set(x,1.65,z);camera.lookAt(handle.getWorldPosition(new Vector3()));camera.updateMatrixWorld(true)
  aim(camera);use()
  return door.open
 }
 const throwBag=offset=>{
  camera.position.set(outsideBin.x+offset,1.65,10.55)
  camera.lookAt(outsideBin.x+offset,1.65,outsideBin.z);camera.updateMatrixWorld(true)
  drop(camera,.65,true)
 }
 const stockDrinks=()=>{
  const door=doors.find(door=>door.id==='drinks')
  door.t=1
  const pose=panel(door),leaf=panels[doors.indexOf(door)]
  leaf.position.set(pose.x,door.y,pose.z);leaf.rotation.y=pose.angle
  scene.updateMatrixWorld(true)
  camera.lookAt(3.21,1.03,2.83);camera.updateMatrixWorld(true)
  aim(camera);use()
 }
 window.check={scene,player,daySnapshot,sleepActive,presentDay:()=>presentDay(true,guestsInside()),setClockMinutes,recapPhase,openingSign,shopSignFrame,crowdSnapshot,guestsInside,snapshot,apply,currentOrder,spend,tick,interact,lightingSnapshot,restoreLight,orderDisplay,syncOrderClock,pedestrianFrame,recipeAt,expectedContents,lightAt,toggleFridge,stockDrinks,throwBag,cook,kitchenBusy,kitchenSnapshot,bulkSauceLevels,equipped,take,stockEntries,drawServing:()=>servingFrame(camera)}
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
 const clock=await page.locator('#dayClock').boundingBox()
 assert.ok(status.height<=20&&status.y<90&&status.x>page.viewportSize().width/2)
 assert.ok(status.x+status.width<=clock.x&&Math.abs(status.y+status.height/2-clock.y-clock.height/2)<2)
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
  state.lighting.breakers[3]=false
  check.apply(state);check.shopSignFrame(.6)
 })
 assert.ok(await page.locator('#openNotice').isVisible())
 assert.equal(await page.evaluate(()=>check.interact(4.75,-7)),'Laden öffnen')
 await page.evaluate(()=>check.tick(12))
 assert.equal(await page.locator('#powerOnTask').getAttribute('data-done'),'false')
 assert.equal(await page.evaluate(()=>check.crowdSnapshot().some(guest=>guest.visible)),false)
 await page.evaluate(()=>{
  const lighting=check.lightingSnapshot();lighting.breakers[3]=true
  check.restoreLight(true,lighting);check.tick(9.9);check.presentDay()
 })
 assert.equal(await page.locator('#powerOnTask').getAttribute('data-done'),'true')
 assert.equal(await page.locator('#openShopTask').getAttribute('data-done'),'true')
 assert.equal(await page.evaluate(()=>check.crowdSnapshot().some(guest=>guest.visible)),false)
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
 }),{number:2,minute:420,open:false,openingWait:10,sales:0,expenses:0,served:0,missed:0})
 assert.equal(await page.evaluate(()=>check.lightingSnapshot().breakers[3]),false)
 await page.evaluate(()=>{
  const {lightingSnapshot,restoreLight,lightAt}=check
  const before=lightingSnapshot()
  restoreLight(true,{...before,breakers:[true,true,true,true],brightness:75,warmth:20})
  const night=lightAt(0),peak=lightAt(13*60)
  for(const time of [7*60,8*60,20*60,1440]){
   const sample=lightAt(time)
   if(sample.sky!==night.sky||sample.sunlight!==night.sunlight||sample.power!==night.power)throw Error('Night lighting at '+time)
  }
  const morning=[480,481,540,660,720,780].map(lightAt)
  const evening=[780,840,960,1080,1140,1199,1200].map(lightAt)
  if(morning.some((sample,i)=>i>0&&sample.sunlight<=morning[i-1].sunlight)||
   evening.some((sample,i)=>i>0&&sample.sunlight>=evening[i-1].sunlight))throw Error('Daylight progression')
  if(peak.power!==0||peak.beam||night.power!==8.5*.75||!night.beam||
   new Set([night.sky,morning[2].sky,peak.sky,evening[4].sky]).size!==4||
   [...morning,...evening].some(sample=>sample.sky!==sample.fog))throw Error('Daylight and exterior lamps')
  restoreLight(true,{...before,breakers:[true,true,true,true],brightness:150,warmth:90})
  const adjusted=lightAt(0)
  if(adjusted.power!==night.power*2||adjusted.tint===night.tint)throw Error('Exterior lighting settings')
  restoreLight(true,before)
  if(lightAt(0).power!==0)throw Error('Exterior main breaker')
 })
 for(const [minute,name] of [[420,'07-night'],[540,'09-dawn'],[780,'13-peak'],[1140,'19-sunset'],[1200,'20-night'],[1440,'midnight']]){
  await page.evaluate(minute=>{
   check.restoreLight(true)
   Object.assign(check.player,{x:4.7,y:0,z:-10.3,eye:1.65,yaw:Math.PI,pitch:.06,vx:0,vz:0})
   check.setClockMinutes(minute)
  },minute)
  await page.screenshot({path:'day-light-'+name+'.jpg'})
 }
 assert.equal(await page.locator('#dayClock').textContent(),'Day 2 · 00:00')
 await page.evaluate(()=>{
  const {snapshot,apply,cook,tick,kitchenSnapshot,kitchenBusy,bulkSauceLevels,equipped,take,toggleFridge}=check
  const state=snapshot(),k=state.kitchen
  state.day.minute=720;state.day.open=true;state.day.openingWait=0
  state.lighting.breakers.fill(true)
  k.inventory.active=0
  for(const item of [null,{kind:'raw',variant:0},{kind:'supplyBox',productId:'emptyBox',quantity:0,variant:0},
   {kind:'supplyBox',productId:'ayran',quantity:6,variant:0}]){
   k.inventory.slots=[item,null,null];apply(state)
   for(const [id,x,z] of [['drinks',3.21,1.65],['cold',-3.85,5.25]]){
    if(!toggleFridge(id,x,z)||toggleFridge(id,x,z)||equipped()?.kind!==item?.kind||
     equipped()?.quantity!==item?.quantity)throw Error('Fridge door blocked by '+item?.kind+' at '+id)
   }
  }
  k.ayran.fill(false);apply(state)
  if(!toggleFridge('drinks',3.21,1.65))throw Error('Filled Ayran carton blocks opening')
  check.stockDrinks()
  if(equipped()?.quantity!==0||kitchenSnapshot().ayran.filter(Boolean).length!==6)throw Error('Open fridge blocks stocking')

  k.inventory.slots=[null,null,null]
  k.sauces=[7,4,0];k.bulkSauces=[100,2,0]
  apply(state)
  cook('food6',true);cook('sauceRefill0',true)
  if(!kitchenBusy()||kitchenSnapshot().bulkSauces[0]!==97||kitchenSnapshot().sauces[0]!==10)throw Error('7/10 refill')
  if(check.stockEntries().find(row=>row.id==='sauce0').count!==107)throw Error('Sauce stock count')
  tick(.64);check.drawServing()
  const height=bulkSauceLevels[0].scale.y
  if(height<=.37*.97||height>=.37)throw Error('Tank level did not animate')
  tick(1)
  cook('food7',true)
  if(equipped()?.variant!==7||kitchenSnapshot().sauceSlots[1]!==null||
   !kitchenSnapshot().inventory.slots.some(item=>item?.kind==='sauce'&&item.variant===6))throw Error('Second bottle pickup')
  cook('sauceRefill1',true);tick(1.4)
  if(kitchenSnapshot().bulkSauces[1]!==0||kitchenSnapshot().sauces[1]!==6)throw Error('Nearly empty tank refill')
  take()
  apply(state);cook('food6',true);cook('food7',true);cook('food8',true)
  cook('food8',true)
  if(kitchenSnapshot().sauceSlots[2]!==2)throw Error('Bottle return')
  const full=kitchenSnapshot()
  full.inventory.slots=[{kind:'raw',variant:0},{kind:'sauce',variant:7},{kind:'raw',variant:0}]
  full.inventory.active=1;full.sauceSlots=[0,null,2];full.utensils[6]=true
  check.apply({...state,kitchen:full})
  cook('food8',true)
  if(equipped()?.variant!==8||kitchenSnapshot().sauceSlots[2]!==1)throw Error('Full hotbar bottle swap')

  k.inventory.slots=[{kind:'raw',variant:0},null,null];k.wasteCounts=[7,0,0]
  apply(state);cook('trash',true);tick(.04)
  const particles=check.scene.getObjectByName('disposalParticles')
  if(particles.count===0||kitchenSnapshot().wasteCounts[0]!==8)throw Error('Indoor disposal particles')
  cook('trash',true)
  if(equipped()?.kind!=='trashBag')throw Error('Missing trash bag')
  check.throwBag(0)
  for(let i=0;i<16;i++)tick(.05)
  if(kitchenSnapshot().inventory.world.some(entry=>entry.item.kind==='trashBag')||particles.count===0)throw Error('Throw into dumpster')
  k.inventory.slots=[{kind:'trashBag',variant:0},null,null];apply(state)
  check.throwBag(2.5)
  for(let i=0;i<22;i++)tick(.05)
  if(!kitchenSnapshot().inventory.world.some(entry=>entry.item.kind==='trashBag'))throw Error('Missed throw consumed bag')
  k.wasteCounts=[0,0,0]

  const meal={kind:'meal',variant:0,recipe:{base:'plate',wrapped:false,onPlate:true,contents:[0,1,5,6]}}
  k.inventory.slots=[meal,null,null]
  apply(state)
  if(cook('pass',true)!=='Döner zuerst einwickeln'||!equipped()||kitchenSnapshot().pass)throw Error('Unwrapped meal accepted')
  meal.recipe.wrapped=true
  apply(state);cook('pass',true)
  if(!kitchenSnapshot().pass?.recipe?.wrapped||equipped())throw Error('Wrapped meal rejected')
 })
 assert.deepEqual(errors,[])
 console.log('Day cycle and kitchen: opening, outdoor light, fridge doors and stocking, sauce pickup and swap, trash throws, and wrapped handoff passed')
}finally{await browser.close()}
