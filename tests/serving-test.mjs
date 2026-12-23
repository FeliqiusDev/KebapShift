import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1024,height:690}})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
 await page.goto(pathToFileURL('Spielen.html').href)
 assert.equal(await page.locator('.menu-version').textContent(),'Version 0.9.2')
 await page.waitForTimeout(330);await page.screenshot({path:'serve-facade.jpg'})
 await page.click('#skip')
 await page.waitForFunction(()=>!!document.pointerLockElement&&document.querySelector('main').hidden)
 assert.equal(await page.locator('#tutorial').isVisible(),false)
 await page.screenshot({path:'test-shift.jpg'})
 await page.keyboard.press('Escape')
 await page.waitForSelector('#return')
 assert.equal(await page.locator('#save').isVisible(),false)
 assert.equal(await page.locator('#skip').isVisible(),false)
 await page.click('#return')
 await page.waitForSelector('#skip')

 const html=readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,'')
 await page.route('http://localhost:5173/',route=>route.fulfill({contentType:'text/html',body:html}))
 await page.goto('http://localhost:5173/')
 const app=await build({stdin:{contents:`
 import './main'
 import {player,blocked} from './world'
 import {cook,tick,restoreKitchen,kitchenSnapshot,tutorialKitchen,kitchenBusy,useLoose} from './cooking'
 import {SupplyBox,openPackage} from './supply'
 import {clockHands,spit,ceiling,electricLoads,bulkSauceLevels} from './environment'
 import {lightingSnapshot,restoreLight} from './service'
 import {give,take,loose,removeLoose,looseItems,equipped} from './inventory'
 import {tutorialActive} from './tutorial-state'
 import {shopReady,entered} from './progression'
 import {scene} from './art'
 import {balance,customerIndex} from './orders'
 import {setLanguage} from './i18n'
 window.lang=setLanguage
 window.t={SupplyBox,openPackage,loose,removeLoose,clockHands,spit,ceiling,electricLoads,bulkSauceLevels,lightingSnapshot,restoreLight,give,take,looseItems,player,blocked,cook,tick,restoreKitchen,kitchenSnapshot,tutorialKitchen,kitchenBusy,useLoose,equipped,tutorialActive,shopReady,entered,scene,balance,customerIndex}
 `,resolveDir:process.cwd()+'/src'},bundle:true,write:false,plugins:[{name:'dining-test',setup(b){b.onLoad({filter:/(customer|cooking)\.ts$/},({path})=>({loader:'ts',contents:readFileSync(path,'utf8')+(path.endsWith('customer.ts')?'\nwindow.guests=guests;window.poseDinner=g=>seated(g,1,1)':'\nwindow.meal=()=>buildDish("plate",true,true,new Set([0,1,5,6]));window.cup=()=>item("ayran")')}))}}]})
 await page.addScriptTag({content:app.outputFiles[0].text})
 await page.click('#skip')
 await page.waitForFunction(()=>!!document.pointerLockElement)
 // Freeze the game clock between explicit steps, while Edge still renders each frame.
 await page.evaluate(()=>{
  // The test sets camera angles directly. Edge can send relative pointer
  // movement when Playwright moves to a click coordinate under pointer lock.
  window.addEventListener('mousemove',e=>e.stopPropagation(),true)
  const raf=window.requestAnimationFrame.bind(window)
  let time=performance.now()
  window.requestAnimationFrame=fn=>raf(()=>fn(time))
  window.frame=async(dt=0)=>{time+=dt*1000;await new Promise(r=>raf(()=>raf(r)))}
 })
 const frame=dt=>page.evaluate(dt=>window.frame(dt),dt)
 const aim=async(x,z,a,y,b)=>{
  await page.evaluate(([x,z,a,y,b])=>Object.assign(t.player,{x,z,yaw:Math.atan2(x-a,z-b),pitch:Math.atan2(y-1.65,Math.hypot(x-a,z-b))}),[x,z,a,y,b])
  await frame();await frame()
 }
 const shot=async(name,dt)=>{await frame(dt);await page.screenshot({path:'serve-'+name+'.jpg'})}
 const info=()=>page.locator('#itemInfo').textContent()
 const heldLabel=()=>page.locator('#belt bdi').allTextContents()
 await frame()
 await frame(8)
 await aim(3.55,1.72,3.55,1.55,-1)
 await shot('counter',0)
 await aim(-5,1.5,0,1,-5)
 await shot('dining',0)
 await aim(4,1.5,-2,1.12,2.1)
 await shot('kitchen',0)
 await aim(-4,6,2,1.1,5.6)
 await shot('staff',0)
 assert.ok(await page.evaluate(()=>t.blocked(1.54,3.5)))
 const plateCount=await page.evaluate(()=>t.kitchenSnapshot().plates)
 await page.evaluate(()=>t.cook('plate',true))
 for(const [from,to] of [[6.83,-.75],[-.75,6.83]]){
  await aim(1.73,from,1.73,1.13,3.46)
  assert.equal(await page.locator('#hud').getAttribute('data-action'),'place')
  await page.keyboard.press('e');await frame(.22)
  assert.ok(await page.evaluate(()=>!t.equipped()&&t.looseItems().some(item=>item.kind==='plate'&&
   Math.abs(item.model.position.z-3.46)<.12&&Math.abs(item.model.position.y-1.13)<.055)))
  if(to>3.5){
   await aim(1.73,-1.62,1.73,1.148,3.46)
   assert.notEqual(await page.locator('#hud').getAttribute('data-action'),'grab')
  }
  await aim(1.73,to,1.73,1.148,3.46)
  await shot(to<3.5?'handoff-kitchen':'handoff-sink',0)
  assert.equal(await page.locator('#hud').getAttribute('data-action'),'grab')
  await page.keyboard.press('e');await frame()
  assert.equal(await page.evaluate(()=>t.equipped()?.kind),'plate')
 }
 await page.evaluate(()=>t.cook('plate',true))
 assert.equal(await page.evaluate(()=>t.kitchenSnapshot().plates),plateCount)
 await aim(3.35,2.30,2.12,1.14,4.07)
 assert.notEqual(await page.locator('#hud').getAttribute('data-action'),'grab','wall blocks the plate stack')
 await aim(2.12,-.65,2.12,1.14,4.07)
 assert.equal(await page.locator('#hud').getAttribute('data-action'),'grab','plate stack reachable through opening')
 await page.keyboard.press('e');await frame()
 assert.equal(await page.evaluate(()=>t.equipped()?.kind),'plate')
 await page.evaluate(()=>t.cook('plate',true))
 assert.equal(await page.evaluate(()=>t.kitchenSnapshot().plates),plateCount)
 for(const [x,z,a,b,label,state] of [
  [-5.36,6.17,-5.36,7.47,'Staff room lights',[false,true,true]],
  [4.67,4.18,5.87,4.18,'Staff room lights',[true,true,true]],
  [4.67,2.65,5.87,2.65,'Kitchen lights',[true,false,true]],
  [4.67,2.29,5.87,2.29,'Dining room lights',[true,false,false]]
 ]){
  await aim(x,z,a,1.43,b)
  assert.ok((await info()).startsWith(label),label+' '+await info())
  await page.keyboard.press('e');await frame(.2)
  assert.deepEqual(await page.evaluate(()=>t.lightingSnapshot().power),state)
 }
 for(const z of [2.65,2.29]){await aim(4.67,z,5.87,1.43,z);await page.keyboard.press('e');await frame(.2)}
 await aim(-4.3,5.64,-5.55,1.46,5.64)
 assert.match(await info(),/Breaker box/)
 await page.keyboard.press('e');await shot('fuses',.6)
 const flip=async i=>{
  await aim(-4.3,5.64,-5.62,1.795-i*.225,5.35)
  await page.keyboard.press('e');await frame(.22)
 }
 await flip(0)
 await aim(4.67,4.18,5.87,1.43,4.18)
 assert.match(await info(),/Breaker off/)
 await page.keyboard.press('e');await frame()
 assert.equal(await page.evaluate(()=>t.ceiling[0].intensity),0)
 await flip(0);await flip(3)
 const stopped=await page.evaluate(()=>t.spit.rotation.y)
 await frame(.6)
 assert.ok(await page.evaluate(a=>a===t.spit.rotation.y&&t.ceiling.every(l=>!l.intensity)&&t.electricLoads.every(l=>!l.visible),stopped))
 await flip(3)
 assert.ok(await page.evaluate(a=>a!==t.spit.rotation.y&&t.ceiling.every(l=>l.intensity>0),stopped))
 await aim(1.77,5.08,1.77,1.22,7.18);await shot('crates',0)
 await aim(2.205,6,2.205,1.792,7.18)
 assert.match(await info(),/Yellow pepper/)
 await page.evaluate(()=>{
  t.cook('fresh5',true);t.cook('chop0',true);t.cook('knifeRack',true);t.tick(2);t.cook('chop0',true)
  if(t.equipped()?.kind!=='sliced'||t.equipped()?.variant!==5)throw Error('pepper cutting')
  t.take()
  const k=t.kitchenSnapshot();k.freshCounts[5]++;t.restoreKitchen(k)
 })
 await aim(2.94,5.33,2.94,.52,4.02)
 assert.match(await info(),/Bin · Left click · Discard/)
 assert.ok(await page.evaluate(()=>t.clockHands.length===6&&t.clockHands.every(hand=>Number.isFinite(hand.rotation.z))))
 await aim(-4,12.5,-3,1.5,7.6);await shot('yard',0)
 await aim(-4.67,1.58,-4.67,1.5,2.9)
 assert.ok((await info()).includes('58'),await info())
 await aim(1.335,6,1.335,.46,7.18)
 assert.equal(await info(),'Tomato · 6/6')
 await aim(-3.87,1.33,-3.87,1.13,.065)
 assert.equal(await info(),'Garlic sauce · 8/8 servings')
 await page.evaluate(async()=>{
  const crate=new t.SupplyBox('fresh0')
  const item=t.loose(crate,new crate.model.position.constructor(4,0,6))
  if(!t.openPackage(item.id)||!crate.opened||crate.lid.rotation.x!==0)throw Error('carton jumps')
  t.tick(.12)
  if(crate.lid.rotation.x>=0||crate.lid.rotation.x<=-1.98)throw Error('carton interpolation')
  t.tick(.4)
  if(Math.abs(crate.lid.rotation.x+1.98)>.001)throw Error('carton open')
  t.openPackage(item.id);t.tick(.4)
  if(crate.lid.rotation.x!==0||crate.opened)throw Error('carton close')
  t.removeLoose(item.id)
 })
 await page.evaluate(()=>{
  const k=t.kitchenSnapshot()
  if(t.blocked(t.player.x,t.player.z)||!t.entered()||!t.shopReady()||t.tutorialActive()||t.customerIndex()||t.balance()!==10000)throw Error('test shift')
  if(k.stock.some(n=>n!==4)||k.freshCounts.some(n=>n!==6)||k.veg.some(n=>n!==6)||k.sauces.some(n=>n!==8)||k.ayran.some(v=>!v)||!k.meatRemaining||!k.plates||!k.papers)throw Error('test stock')
  t.cook('food1',true)
  if(t.equipped()||t.kitchenBusy()||t.kitchenSnapshot().veg[1]!==6)throw Error('missing bread')
  k.sauces[0]=0
  t.restoreKitchen(k)
  t.cook('food6',true)
 })
 const heat=()=>page.evaluate(()=>t.scene.getObjectByName('grillHeat').visible)
 assert.equal(await heat(),false)
 const beforeGrill=await page.evaluate(()=>t.kitchenSnapshot())
 await page.evaluate(()=>{
  t.restoreKitchen({...t.kitchenSnapshot(),inventory:{active:0,slots:[null,null,null],world:[]}})
  t.cook('grill0',true);t.tick(.6)
 })
 await frame()
 assert.equal(await heat(),false,'empty closed grill')
 await page.evaluate(()=>{t.cook('grill0',true);t.tick(.6);t.cook('bread0',true);t.cook('grill0',true)})
 await frame()
 assert.equal(await heat(),false,'bread on open grill')
 await page.evaluate(()=>{t.cook('grill0',true);t.tick(.15)})
 await frame()
 assert.equal(await heat(),false,'lid still closing')
 await page.evaluate(()=>t.tick(.4))
 await aim(-3.75,1.62,-3.81,1.28,2.78)
 await page.waitForTimeout(300)
 await shot('grill-heating',0)
 assert.equal(await heat(),true,'active heating')
 assert.ok(await page.evaluate(()=>t.scene.getObjectByName('grillVapor').count>0))
 await page.evaluate(()=>{window.grillLights=t.lightingSnapshot();t.restoreLight(true,{...window.grillLights,breakers:[true,true,true,false]})})
 await frame()
 assert.equal(await heat(),false,'main breaker off')
 await page.evaluate(()=>t.restoreLight(true,window.grillLights))
 await frame()
 assert.equal(await heat(),true,'heat resumes when powered')
 await page.evaluate(()=>t.cook('grill0',true))
 await frame()
 assert.equal(await heat(),false,'heating interrupted by opening the lid')
 await page.evaluate(()=>{t.tick(.6);t.cook('grill0',true);t.tick(16)})
 await frame()
 assert.equal(await heat(),false,'toast ready')
 assert.equal(await page.evaluate(()=>t.scene.getObjectByName('grillVapor').count),0)
 await page.evaluate(state=>t.restoreKitchen(state),beforeGrill)
 await aim(.96,2.1,.96,1.76,3.2)
 await shot('tank',0)
 assert.equal(await info(),'Garlic sauce · 9/10 refills')
 assert.deepEqual(await heldLabel(),['Garlic sauce · 0/8','',''])
 await page.keyboard.press('e')
 await shot('bottle',.64)
 await page.evaluate(()=>{
  const k=t.kitchenSnapshot()
  const level=t.bulkSauceLevels[0].scale.y/.37
  if(level<=.8||level>=.9)throw Error('tank animation '+level)
  if(!t.kitchenBusy()||k.bulkSauces[0]!==8||k.sauces[0]!==8||t.equipped().kind!=='sauce')throw Error('refill')
 })
 await frame(1)
 assert.equal(await info(),'Garlic sauce · 8/10 refills')
 assert.deepEqual(await heldLabel(),['Garlic sauce · 8/8','',''])
 await page.evaluate(()=>{
  if(t.cook('sauceRefill0',true)!=='Flasche voll'||t.kitchenSnapshot().bulkSauces[0]!==8)throw Error('full')
  t.cook('food6',true)
  window.bread=()=>{
   for(const id of ['plate','board','bread0','grill0','grill0'])t.cook(id,true)
   t.tick(16);t.cook('grill0',true);t.tick(.6);t.cook('grill0',true)
   t.useLoose(t.kitchenSnapshot().boardSlots.at(-1),true)
  }
  bread()
  t.cook('food5',true);t.tick(1.5)
  if(!t.tutorialKitchen().dish.recipe.contents.includes(9)||t.kitchenSnapshot().veg[5]!==5)throw Error('pepper')
  t.cook('tool',true);t.cook('spit',true);t.tick(.6)
  if(t.equipped()?.kind!=='meat')throw Error('carve')
 })
 await aim(-.69,1.35,-.69,1.04,.48)
 await page.mouse.click(512,345)
 await shot('meat',.43)
 await page.evaluate(()=>{
  if(!t.kitchenBusy()||t.equipped()?.kind!=='tool'||!t.tutorialKitchen().dish.recipe.contents.includes(5))throw Error('spatula')
 })
 await frame(.6)
 await aim(-1.545,1.36,-1.545,1.065,.086)
 assert.equal(await info(),'Chopped lettuce · 6/6 servings')
 await page.keyboard.press('e')
 await page.keyboard.press('2');await page.keyboard.press('e')
 await shot('lettuce',.37)
 await shot('release',.23)
 await page.evaluate(()=>{
  const k=t.kitchenSnapshot()
  if(!t.kitchenBusy()||t.equipped()?.kind!=='tool'||k.veg[1]!==5||!k.utensils[1]||t.tutorialKitchen().utensils[1].visible)throw Error('pan or animation lock')
 })
 await frame(.6)
 await page.evaluate(()=>{
  if(!t.tutorialKitchen().utensils[1].visible||t.cook('food1',true)!=='Zutat bereits vorhanden'||t.kitchenSnapshot().veg[1]!==5)throw Error('duplicate or missing tongs')
  t.cook('toolBoard',true)
  window.beforeSauce=t.kitchenSnapshot()
  t.cook('food6',true)
  lang('de')
 })
 await aim(-2.295,1.3,-2.295,1.065,.086)
 assert.equal(await info(),'Tomate · geschnitten · 6/6 Portionen')
 await shot('tray',0)
 await page.keyboard.press('2');await frame()
 assert.deepEqual(await heldLabel(),['','',''])
 await page.keyboard.press('1');await frame()
 assert.deepEqual(await heldLabel(),['Knoblauchsoße · 8/8','',''])
 await aim(-.69,1.35,-.69,1.04,.48)
 await page.keyboard.press('e')
 await shot('sauce',.68)
 assert.equal(await info(),'')
 await page.keyboard.press('e')
 await shot('sauce-end',.22)
 await frame(.6)
 assert.deepEqual(await heldLabel(),['Knoblauchsoße · 7/8','',''])
 await page.evaluate(()=>{
  if(t.cook('board',true)!=='Zutat bereits vorhanden'||t.kitchenSnapshot().sauces[0]!==7)throw Error('extra sauce')
  t.cook('food6',true);t.cook('paper',true)
 })
 await frame()
 await page.mouse.click(512,345)
 await shot('wrap-start',.49)
 await shot('wrap-fold',.29)
 await shot('wrap-end',.35)
 await page.evaluate(()=>{
  const k=t.kitchenSnapshot()
  if(!t.kitchenBusy()||t.equipped()||k.papers!==11||!t.tutorialKitchen().dish.recipe.wrapped)throw Error('wrapping')
  window.midWrap=k
 })
 await frame(.5)
 await aim(-.69,1.35,-.69,1.04,.48)
 await shot('wrapped',0)
 assert.equal(await info(),'Döner · eingewickelt')
 await page.evaluate(()=>{
  t.restoreKitchen(window.midWrap)
  if(!t.tutorialKitchen().dish.recipe.wrapped||t.kitchenSnapshot().papers!==11||t.kitchenBusy())throw Error('reloaded wrapper')
  for(const i of [1,2]){
   const k=structuredClone(window.beforeSauce)
   k.sauces[i]=1
   t.restoreKitchen(k)
   t.cook('food'+(i+6),true);t.cook('board',true)
   if(!t.kitchenBusy()||t.kitchenSnapshot().sauces[i]!==0)throw Error('last sauce serving')
   t.restoreKitchen(t.kitchenSnapshot())
   if(t.equipped().variant!==i+6||!t.tutorialKitchen().dish.recipe.contents.includes(i+6)||t.kitchenBusy())throw Error('sauce reload')
  }
  t.restoreKitchen(window.beforeSauce)
  bread()
  const k=t.kitchenSnapshot()
  if(k.boardSlots.length!==2)throw Error('second plate')
  t.cook('food0',true)
  if(t.kitchenBusy()||t.kitchenSnapshot().veg[0]!==6)throw Error('choose first')
  t.useLoose(k.boardSlots[1],true);t.tick(2)
  const [a,b]=t.tutorialKitchen().board
  if(a.recipe.contents.includes(0)||!b.recipe.contents.includes(0))throw Error('plate selection')
  const old=t.kitchenSnapshot()
  for(const key of ['freshTypes','freshCounts','panTypes','veg'])old[key].length=5
  old.inventory.slots[0]={kind:'tongs',variant:0,tongSlot:0,tongLoaded:true}
  old.utensils[0]=false
  t.restoreKitchen(old)
  const restored=t.kitchenSnapshot()
  if(restored.veg.length!==6||restored.panTypes[5]!==-1||restored.veg[5]!==0||restored.veg[0]!==6||!restored.utensils[0]||restored.inventory.slots[0])throw Error('legacy save')
  restored.veg[3]=1
  restored.inventory.slots=[{kind:'tool',variant:0},{kind:'raw',variant:0},{kind:'paper',variant:0}]
  restored.inventory.active=0
  t.restoreKitchen(restored)
  t.cook('food3',true)
  t.useLoose(t.kitchenSnapshot().boardSlots[0],true)
  const during=t.kitchenSnapshot()
  if(!t.kitchenBusy()||during.veg[3]||during.panTypes[3]!==-1||!during.inventory.slots.every(Boolean))throw Error('last portion or full inventory')
  t.restoreKitchen(during)
  if(t.kitchenBusy()||!t.tutorialKitchen().board[0].recipe.contents.includes(3)||!t.tutorialKitchen().utensils[3].visible)throw Error('mid-transfer reload')
  const refill=t.kitchenSnapshot()
  refill.inventory.slots=[{kind:'sauce',variant:7},null,null]
  refill.utensils[7]=false;refill.bulkSauces[1]=0;refill.sauces[1]=3
  t.restoreKitchen(refill)
  t.cook('sauceRefill1',true);t.cook('sauceRefill2',true)
  if(t.kitchenBusy()||t.kitchenSnapshot().sauces[1]!==3)throw Error('empty or wrong tank')
  refill.bulkSauces[1]=1;t.restoreKitchen(refill)
  t.cook('sauceRefill1',true)
  const filled=t.kitchenSnapshot()
  t.restoreKitchen(filled)
  if(filled.bulkSauces[1]||filled.sauces[1]!==8||t.equipped().model.getObjectByName('fill').scale.y!==.16)throw Error('refill reload')
 })
 await page.evaluate(()=>{
  t.tick(26)
  if(guests.filter(g=>g.root.visible).length!==8||!t.blocked(4.75,-8)||t.blocked(-5,0))throw Error('capacity or passage')
  while(t.equipped())t.take()
  const seats=new Set()
  for(let i=0;i<8;i++){
   if(!t.give(meal()))throw Error('plate')
   t.cook('pass',true)
   if(i%2===0){t.give(cup());t.cook('drinkPass',true)}
   t.cook('bell',true)
   for(let j=0;j<90&&t.customerIndex()===i;j++)t.tick(.05)
   const g=guests[i]
   if(g.phase!=='carry'||seats.has(g.seat)||g.duration<10||g.duration>30||!!g.drink!==(i%2===0))throw Error('pickup '+i+' '+g.phase+' '+g.seat)
   seats.add(g.seat)
   if(i===1&&Math.floor(g.seat/4)===Math.floor(guests[0].seat/4))throw Error('did not spread across tables')
  }
  t.tick(9)
  if(guests.filter(g=>g.root.visible).length>8)throw Error('capacity')
 })
 await aim(-1.5,-3,-1.5,1.04,-6);await shot('eating',0)
 const bitePose=await page.evaluate(()=>{
  const guest=guests.find(g=>g.phase==='eat'&&g.duration-g.time>3)
  if(!guest)throw Error('missing active diner')
  const food=guest.meal.children[1],savedTime=guest.time
  const peak=Math.PI/(2*2.35),period=2*Math.PI/2.35
  for(const time of [peak,peak+period*Math.floor((guest.duration-.05-peak)/period)]){
   guest.time=time;poseDinner(guest)
   const Vector=food.position.constructor
   const face=new Vector(0,0,1).applyQuaternion(food.quaternion)
   const lips=guest.head.localToWorld(new Vector(0,-.098,.135))
   const edge=food.localToWorld(new Vector(0,.073,.152))
   const gap=edge.distanceTo(lips)
   if(face.z>-.88||gap<.019||gap>.027||food.scale.toArray().some(axis=>Math.abs(axis-1)>.0001))
    throw Error('kebab should face the mouth at full size')
   if(guest.meal.children[0].position.y!==0)throw Error('plate moved with the bite')
  }
  guest.time=peak;poseDinner(guest)
  const {x,z}=guest.root.position
  return {x,z,cameraX:x+Math.sin(guest.root.rotation.y)*1.05,savedTime,index:guests.indexOf(guest)}
 })
 await aim(bitePose.cameraX,bitePose.z+1.18,bitePose.x,1.20,bitePose.z)
 await shot('bite',0)
 await aim(bitePose.cameraX,bitePose.z-1.10,bitePose.x,1.20,bitePose.z)
 await shot('bite-other-side',0)
 await page.evaluate(({index,savedTime})=>{guests[index].time=savedTime;poseDinner(guests[index])},bitePose)
 await page.evaluate(()=>{
  t.tick(44)
  const dirty=t.looseItems().filter(i=>i.kind==='dirtyPlate')
  if(dirty.length!==8||dirty.some(i=>Math.abs(i.model.position.y-.79)>.06))throw Error('table plates '+JSON.stringify(dirty.map(i=>i.model.position.toArray())))
  if(!t.cook('bell').includes('freier Platz'))throw Error('dirty seat reuse')
 })
 await aim(-3.89,-4.02,-3.89,.81,-5.27)
 await page.keyboard.press('e');await frame(.1)
 assert.equal(await page.evaluate(()=>t.equipped()?.kind),'dirtyPlate')
 await page.evaluate(()=>{
  if(t.cook('bell').includes('freier Platz'))throw Error('cleared seat unavailable')
  t.take()
  for(let i=0;i<8;i++){t.give(cup());t.cook('trash',true)}
  t.cook('trash',true)
  if(t.equipped()?.kind!=='trashBag')throw Error('trash bag')
 })
 await aim(-2,10.15,-2,.83,8.24);await page.keyboard.press('e');await frame(.4)
 assert.equal(await page.evaluate(()=>t.equipped()?.kind),undefined)
 await aim(4.87,5.76,4.87,1.15,6.91)
 await page.keyboard.press('e');for(let i=0;i<10;i++)await frame(.1)
 await page.locator('#computerHitArea > button').nth(2).click({timeout:3000})
 await page.locator('#brightness').click({position:{x:50,y:10}})
 await page.keyboard.press('ArrowDown');await page.keyboard.press('ArrowRight')
 await shot('settings',.3)
 assert.ok(await page.evaluate(()=>t.lightingSnapshot().brightness<70&&t.lightingSnapshot().warmth===73))
 assert.deepEqual(errors,[])
 console.log('Standalone skip, stock, hover, hotbar, refill, meat, tongs, sauce, wrapping, two plates legacy migration, switches, eight seats, cleanup and trash passed')
}finally{await browser.close()}
