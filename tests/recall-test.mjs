import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1200,height:800}})
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 await page.setContent(readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,''))
 await page.evaluate(()=>{
  window.recallTones=0
  const create=AudioContext.prototype.createOscillator
  AudioContext.prototype.createOscillator=function(...args){window.recallTones++;return create.apply(this,args)}
 })
 const app=await build({stdin:{contents:`
 import './main';import * as T from 'three';import {scene} from './art';
 import {cook,tick,resetMeal,mealFrame,useLoose} from './cooking';
 import {equipped,take,loose,looseItem,replaceLoose,hotkey,pickup,trace,give} from './inventory';
 import {player,doors,panel} from './world';import {props,controls,panels,meatRings,ayranStock,freshStock,vegetables} from './environment';
 import {currentOrder,customerIndex} from './orders';
 window.test={T,scene,cook,tick,resetMeal,mealFrame,useLoose,equipped,take,loose,looseItem,replaceLoose,hotkey,pickup,trace,give,player,doors,panel,props,controls,panels,meatRings,ayranStock,freshStock,vegetables,currentOrder,customerIndex};`,resolveDir:process.cwd()+'/src'},bundle:true,write:false})
 await page.addScriptTag({content:app.outputFiles[0].text})

 await page.evaluate(()=>{
  const t=window.test,{T,cook,tick,resetMeal,equipped,take,loose,looseItem,props,trace,hotkey,scene}=t
  const check=(v,m)=>{if(!v)throw Error(m)}
  const drop=()=>{const it=take();check(it,'missing item to drop');const o=loose(it,new T.Vector3(1,.08,1.8));o.fall=true;o.velocity.set(7,3,-2);return o}
  resetMeal()
  // Stations are occupied before the recovery, including a plate with raw bread.
  cook('plate',true);cook('board',true)
  cook('bread0',true);cook('board',true)
  const ray=new T.Raycaster(new T.Vector3(-.69,1.8,.48),new T.Vector3(0,-1,0),0,2)
  const boardId=trace(ray).id,board=looseItem(boardId)
  check(board?.rawBread,'board setup')
  cook('bread0',true);cook('grill0',true);cook('grill0',true)
  cook('fresh0',true);cook('chop',true)
  const chop=scene.children.find(o=>Math.abs(o.position.x-.58)<.001&&Math.abs(o.position.y-1.005)<.001&&Math.abs(o.position.z-2.97)<.001)
  check(chop,'chopping board setup')
  cook('tool',true);const spatula=drop()
  cook('tool2',true);cook('spit',true);tick(.8);const meat=drop()
  // Even the inactive hotbar slots must be protected.
  cook('knifeRack',true);const knife=equipped()
  cook('plate',true);const heldPlate=equipped()
  cook('paper',true);const paper=equipped()
  check(cook('recall').includes('zurückholen'),'preview label')
  check(looseItem(spatula.id)===spatula.item,'preview changed state')
  const meatCount=t.meatRings.filter(g=>g.visible).length
  cook('recall',true)
  check(!looseItem(spatula.id)&&!looseItem(meat.id),'loose tools not removed')
  check(spatula.item.model.position.distanceTo(new T.Vector3(.285,1.88,3.28))<.001,'first spatula not on rack')
  check(meat.item.kind==='meat'&&Math.abs(meat.item.model.position.x-.475)<.001,'meat or second spatula lost')
  check(looseItem(boardId)===board&&board.rawBread,'board or raw bread changed')
  check(chop.parent===scene,'chopping station changed')
  check(cook('grill0').includes('öffnen'),'grill changed')
  check(t.meatRings.filter(g=>g.visible).length===meatCount,'spit refilled')
  check(equipped()===paper,'active hand changed')
  hotkey('Digit1',new T.Camera());check(equipped()===knife,'inactive knife changed')
  hotkey('Digit2',new T.Camera());check(equipped()===heldPlate,'inactive plate changed')
  hotkey('Digit3',new T.Camera());check(equipped()===paper,'inactive paper changed')
  for(let i=0;i<8;i++){tick(.5);cook('recall',true)}
  check(t.customerIndex()===0&&document.querySelector('#moneyTotal').textContent==='0,00 €','shift reset')
  t.firstTools={spatula:spatula.item,meat:meat.item}
  t.drop=drop;t.check=check
 })

 await page.evaluate(()=>{
  const t=window.test,{T,cook,tick,resetMeal,equipped,take,loose,looseItem,pickup,replaceLoose,doors,panels,drop,check}=t
  resetMeal()
  const makeDrop=id=>{check(cook(id,true),'cannot obtain '+id);return drop()}
  const knife=makeDrop('knifeRack')
  const plate=makeDrop('plate'),dirty=(()=>{cook('plate',true);const it=take();it.kind='dirtyPlate';it.label='Dreckiger Teller';return loose(it,new T.Vector3(0,.1,1.6))})()
  const paper=makeDrop('paper'),raw=makeDrop('bread0'),fresh=makeDrop('fresh1')
  const drinkDoor=doors.find(d=>d.id==='drinks');drinkDoor.open=true;drinkDoor.t=1
  const drink=makeDrop('ayran'),sauce=makeDrop('food6')
  const drawer=doors.findIndex(d=>d.id==='sink0')
  // A drawer item keeps its home even when its visual item is replaced.
  cook('plate',true);const homePlate=take()
  const original=loose(homePlate,new T.Vector3(0,.385-doors[drawer].y,-doors[drawer].front*.22),drawer)
  const storedId=original.id
  const replacement=Object.assign(Object.create(Object.getPrototypeOf(homePlate)),homePlate,{home:undefined,model:homePlate.model.clone()})
  replaceLoose(storedId,replacement)
  check(replacement.home?.drawer===drawer,'replacement lost home')
  const untouched=looseItem(storedId)
  cook('recall',true)
  check(looseItem(storedId)===untouched&&untouched.model.parent===panels[drawer],'stored drawer contents changed')
  for(const o of [knife,plate,dirty,paper,raw,fresh,drink,sauce])check(!looseItem(o.id),'loose '+o.item.kind+' not recalled')
  check(knife.item.model.parent,'knife not restored')
  check(cook('bread0').includes('4'),'bread supply not restored')
  check(t.freshStock[1].every(p=>p.visible),'fresh supply not restored')
  check(t.ayranStock.every(p=>p.visible),'drink supply not restored')
  cook('dirtyStack',true);check(equipped()?.kind==='dirtyPlate','dirty plate was cleaned or lost');take()
  // A plate taken out of its drawer returns to that drawer, not the clean stack.
  check(pickup(storedId,true),'drawer pickup');check(equipped()===untouched,'wrong drawer item')
  const dropped=drop();tick(.5);cook('recall',true)
  check(!looseItem(dropped.id)&&untouched.model.parent===panels[drawer],'drawer origin not restored')
  check(untouched.model.position.x===homePlate.home.position.x&&untouched.model.position.z===homePlate.home.position.z&&untouched.model.position.y>=homePlate.home.position.y,'wrong local drawer position')
  const returnedBounds=new T.Box3().setFromObject(untouched.model)
  for(const other of panels[drawer].children){
   if(other===untouched.model||!(other instanceof T.Group))continue
   const bounds=new T.Box3().setFromObject(other)
   if(bounds.max.x<returnedBounds.min.x||bounds.min.x>returnedBounds.max.x||bounds.max.z<returnedBounds.min.z||bounds.min.z>returnedBounds.max.z)continue
   check(bounds.max.y<=returnedBounds.min.y+.001,'returned plate intersects drawer stack')
  }
  // Repeated clicks cannot produce additional stock or duplicate tools.
  for(let i=0;i<5;i++){tick(.5);cook('recall',true)}
  check(cook('bread0').includes('4')&&t.ayranStock.every(p=>p.visible),'stock inflated')
  cook('knifeRack',true);check(equipped()===knife.item,'knife identity lost');take()
  check(cook('knifeRack')==='','knife duplicated')
 })

 await page.evaluate(()=>{
  const t=window.test,{T,cook,tick,resetMeal,take,equipped,loose,looseItem,trace,drop,check}=t
  resetMeal()
  // Prepare a real meal through the normal kitchen actions.
  const makeMeal=()=>{
   cook('plate',true);cook('board',true)
   cook('bread0',true);cook('grill1',true);cook('grill1',true);tick(31)
   cook('grill1',true);tick(.8);cook('grill1',true);cook('board',true)
   cook('tool',true);cook('spit',true);tick(.8);cook('board',true);cook('tool',true)
   cook('board',true);check(equipped()?.kind==='meal','meal setup');return take()
  }
  const meal=makeMeal(),recipe=JSON.stringify(meal.recipe)
  const lost=loose(meal,new T.Vector3(8,0,9));lost.fall=true;lost.velocity.set(8,4,0)
  cook('recall',true)
  check(!looseItem(lost.id),'meal left outside')
  check(JSON.stringify(meal.recipe)===recipe,'recipe changed')
  const ray=new T.Raycaster(new T.Vector3(-.69,1.8,.48),new T.Vector3(0,-1,0),0,2)
  check(looseItem(trace(ray).id)===meal,'meal not back on board')
  // Keep the meal at hand while filling both board slots. Recovery must not
  // replace them, refill the spit or delete overflow food/special items.
  t.useLoose(trace(ray).id,true);check(equipped()===meal,'meal pickup')
  const overflow=drop()
  cook('plate',true);cook('board',true);cook('plate',true);cook('board',true)
  tick(.5);cook('recall',true)
  check(!looseItem(overflow.id)&&meal.model.position.z===-3.15,'overflow not on recovery shelf')
  check(JSON.stringify(meal.recipe)===recipe,'overflow meal changed')
  const saved=meal.model.position.clone()
  for(let i=0;i<5;i++){tick(.5);cook('recall',true)}
  check(meal.model.position.equals(saved)&&meal.model.parent===t.scene,'overflow duplicated/moved')
  // Pick up from the recovery shelf and lose it again: the next recall works.
  const origin=new T.Vector3(meal.model.position.x,meal.model.position.y+.25,-2.5)
  const shelfRay=new T.Raycaster(origin,meal.model.position.clone().add(new T.Vector3(0,.06,0)).sub(origin).normalize(),0,2)
  const shelfId=trace(shelfRay).id
  check(looseItem(shelfId)===meal,'overflow not pickable');t.pickup(shelfId,true)
  const again=drop();tick(.5);cook('recall',true)
  check(!looseItem(again.id)&&meal.model.position.equals(saved),'second recovery failed')
  // A filled vegetable tong returns its serving and can be used again once.
  resetMeal();cook('fresh0',true);cook('chop',true);cook('knifeRack',true);cook('chop',true);tick(2);cook('knifeRack',true)
  cook('chop',true);cook('food0',true);cook('food0',true)
  check(equipped()?.kind==='tongs','tong setup');const tong=drop()
  cook('recall',true);check(!looseItem(tong.id),'tong not recalled')
  cook('food0',true);check(equipped()?.kind==='tongs','tong not returned to tray');take()
  check(cook('food0')==='Bereits entnommen','tong duplicated')
 })

 // Real pointer-lock interactions, both E and left click, sound and press travel.
 await page.evaluate(()=>window.test.resetMeal())
 await page.click('#start')
 await page.waitForFunction(()=>!!document.pointerLockElement)
 await page.evaluate(()=>{
  const {player,cook,take,loose,T}=window.test
  cook('knifeRack',true)
  const it=take();window.test.uiKnife=it
  window.test.uiLoose=loose(it,new T.Vector3(.8,.02,1)).id
  const x=-1.04,z=1.86,tx=-1.04,y=.895,tz=2.80
  Object.assign(player,{x,z,yaw:Math.atan2(x-tx,z-tz),pitch:Math.atan2(y-1.65,Math.hypot(tx-x,tz-z))})
  window.recallTones=0
 })
 await page.waitForFunction(()=>document.querySelector('#hud span').textContent.includes('Lose Gegenstände zurückholen'))
 await page.screenshot({path:'recall-button.jpg'})
 await page.keyboard.press('e')
 await page.waitForFunction(()=>!window.test.looseItem(window.test.uiLoose))
 assert.ok(await page.evaluate(()=>window.recallTones>=3),'missing button sound')
 assert.ok(await page.evaluate(()=>window.test.props.recallButton.position.y<.874),'missing press animation')
 await page.waitForTimeout(500)
 await page.evaluate(()=>{
  const {cook,take,loose,T}=window.test
  cook('knifeRack',true);window.test.uiLoose=loose(take(),new T.Vector3(.8,.02,1)).id
 })
 await page.mouse.click(600,400)
 await page.waitForFunction(()=>!window.test.looseItem(window.test.uiLoose))
 assert.ok(await page.evaluate(()=>window.test.uiKnife.model.position.distanceTo(new window.test.T.Vector3(.665,1.865,3.28))<.001))
 await page.keyboard.press('Escape')
 await page.click('#return')
 assert.equal(await page.evaluate(()=>window.test.props.recallButton.position.y),.874)
 assert.deepEqual(errors,[])
 const standalone=await browser.newPage({viewport:{width:1100,height:720}})
 standalone.on('pageerror',error=>errors.push(error.message))
 await standalone.goto(pathToFileURL(resolve('Spielen.html')).href)
 await standalone.click('#start')
 await standalone.waitForFunction(()=>!!document.pointerLockElement)
 assert.equal(await standalone.locator('#hud').isVisible(),true)
 await standalone.keyboard.press('Escape')
 assert.equal(await standalone.locator('#start').isVisible(),true)
 assert.deepEqual(errors,[])
 console.log('Recall passed: airborne tools, all hotbar slots, protected boards/grill/drawers, supplies, dirty plates, original drawer homes, meal recipes, overflow pickup/recovery, tongs, repeated clicks, real E/LMB, sound, press animation and reset.')
 console.log('Built Spielen.html opened directly, started and paused without runtime errors.')
}finally{await browser.close()}
