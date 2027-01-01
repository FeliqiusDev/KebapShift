import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'

const app=await build({stdin:{resolveDir:process.cwd()+'/src',contents:`
 import './main'
 import {PerspectiveCamera,Vector3} from 'three'
 import {aim,use} from './service'
 import {passX,drinkX,friesX} from './layout'
 import {scene} from './art'
 import {spit} from './environment'
 import {player} from './world'
 import {apply,snapshot} from './save'
 import {cook,tick,notice,startWash,refreshOrderStation,orderArrowFrame} from './cooking'
 import {pickup,looseId,looseItems} from './inventory'
 import {crowdSnapshot,seatAvailable} from './customer'
 import {balance,orderSnapshot,syncOrderClock,courierOrder} from './orders'
 import {currentOrder,price,forceCurrentOrder,customerIndex} from './orders'
 import {experienceProgress,shiftRecipe,expectedContents,matchesOrder,generateOrders} from './rules'
 import {restoreTutorial} from './tutorial-state'
 import {seats} from './layout'
 import {paymentResult,updatePaymentDisplay,orderFeedback} from './payment-display'
 import {electrical} from './electricity'
 import {finishServing} from './serving-animation'
 window.check={PerspectiveCamera,aim,use,passX,drinkX,friesX,currentOrder,price,experienceProgress,shiftRecipe,expectedContents,matchesOrder,Vector3,scene,player,apply,snapshot,cook,tick,notice,startWash,pickup,looseId,looseItems,crowdSnapshot,seatAvailable,balance,orderSnapshot,syncOrderClock,courierOrder,generateOrders,restoreTutorial,seats}
 Object.assign(window.check,{paymentResult,updatePaymentDisplay,electrical,orderFeedback,forceCurrentOrder,customerIndex,refreshOrderStation,orderArrowFrame,spit,finishServing})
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
 await page.locator('#options').tap()
 const toggle=page.locator('#order-arrows')
 const remember=page.locator('#remember-settings')
 const volume=page.locator('[data-setting="Volume"]')
 const quality=page.locator('#high-quality')
 assert.equal(await page.locator('#game input[type="checkbox"]').count(),0)
 assert.equal(await toggle.getAttribute('aria-pressed'),'false')
 await toggle.tap()
 await volume.fill('83')
 await quality.tap()
 assert.equal(await page.evaluate(()=>localStorage.getItem('kebap.game-settings')),null)
 await remember.tap()
 assert.equal(await page.locator('#settings-status').textContent(),'Settings remembered')
 await page.reload()
 await page.addScriptTag({content:app.outputFiles[0].text})
 await page.locator('#options').tap()
 assert.equal(await toggle.getAttribute('aria-pressed'),'true')
 assert.equal(await volume.inputValue(),'83')
 assert.equal(await quality.getAttribute('aria-pressed'),'false')
 await page.locator('aside > button').tap()
 await page.locator('#skip').tap()
 await page.waitForFunction(()=>document.querySelector('main').hidden)
 await page.locator('#mobilePause').tap()
 await page.locator('#options').tap()
 await toggle.tap()
 assert.equal(await toggle.getAttribute('aria-pressed'),'false')
 await toggle.tap()
 assert.equal(await toggle.getAttribute('aria-pressed'),'true')
 await page.locator('aside > button').tap()
 await page.locator('#start').tap()
 await page.waitForFunction(()=>document.querySelector('main').hidden)

 console.log(await page.evaluate(()=>{
  const t=window.check,base=t.snapshot()
  const check=(v,m)=>{if(!v)throw Error(m)}
  const display=t.scene.getObjectByName('paymentDisplay')
  const receipt=t.scene.getObjectByName('paymentReceipt')
  check(display&&t.scene.getObjectByName('paymentLogo')&&t.scene.getObjectByName('orderBoard'),'register models')
  const screen=display.material.map.image.getContext('2d')
  const colorAt=(x,y)=>Array.from(screen.getImageData(x,y,1,1).data).slice(0,3).join(',')
  const arrowState=structuredClone(base)
  arrowState.kitchen.panTypes[0]=0
  arrowState.kitchen.veg[0]=6
  const wanted={contents:[0],sauces:[6],extras:[{ingredient:0,quantity:1}],ayran:false}
  const arrows=t.scene.getObjectByName('orderArrows')
  const visible=()=>arrows.children.filter(arrow=>arrow.visible).map(arrow=>arrow.name)
  for(const contents of [[],[0],[0,0,6],[]]){
   arrowState.kitchen.inventory.world=[{
    id:'testBread',item:{kind:'meal',variant:0,recipe:{base:'plate',wrapped:false,onPlate:true,contents}},
    p:[-.69,.993,.48],r:[0,0,0],v:[0,0,0],drawer:-1,fall:false,settled:true
   }]
   arrowState.kitchen.boardSlots=['testBread']
   t.apply(structuredClone(arrowState))
   t.forceCurrentOrder(wanted)
   t.refreshOrderStation(true)
   check(arrows.visible&&arrows.children.filter(arrow=>arrow.visible).every(arrow=>
    arrow.scale.x===.5&&arrow.material.every(material=>material.transparent&&material.opacity===.2)
   ),'arrow size and visibility preferences')
   check(JSON.stringify(visible())===JSON.stringify(contents.length===3?[]:['orderArrow0','orderArrow6']),'ingredient arrows follow quantities')
  }
  const tomato=arrows.children[0],arrowShape=tomato.geometry
  t.orderArrowFrame(1000)
  t.cook('food0',true)
  t.finishServing()
  t.refreshOrderStation(true)
  check(tomato.visible&&tomato.geometry===arrowShape,'extra tomato still required')
  t.cook('food0',true)
  t.refreshOrderStation(true)
  check(tomato.visible&&tomato.geometry===arrowShape,'keeps arrow until the serving animation lands')
  t.finishServing()
  t.refreshOrderStation(true)
  t.orderArrowFrame(1210)
  check(tomato.visible&&tomato.geometry!==arrowShape&&tomato.material[0].color.getHexString()==='77f2a0','completed tomato morphs into a green check')
  check(tomato.scale.x>.5&&tomato.material[0].opacity===.2,'check pulses at the configured opacity')
  t.orderArrowFrame(1540)
  check(tomato.scale.x<.5&&tomato.material[0].opacity===.2,'check shrinks at a constant opacity')
  t.orderArrowFrame(1700)
  check(!tomato.visible,'check disappears')
  t.forceCurrentOrder({contents:[5],sauces:[],extras:[],ayran:false})
  t.refreshOrderStation(true)
  check(visible().join(',')==='orderArrow9','meat order shows one arrow')
  const meat=arrows.children[9]
  const original=meat.getWorldPosition(new t.Vector3())
  const marker=t.spit.parent.worldToLocal(original.clone())
  check(Math.abs(marker.x-t.spit.position.x-.34)<.001&&Math.abs(marker.z-t.spit.position.z)<.001&&marker.y>2&&marker.y<2.1,'meat arrow is centered at the grill front')
  t.spit.rotation.y+=Math.PI/2
  t.refreshOrderStation(true)
  check(meat.getWorldPosition(new t.Vector3()).distanceTo(original)<.00001,'spit rotation does not move the arrow')
  t.orderArrowFrame(0)
  const height=arrows.position.y
  t.orderArrowFrame(300)
  check(arrows.position.y>height,'ingredient arrows bob')
  t.refreshOrderStation(false)
  check(!visible().length,'arrows hide when there is no guest')
  const levels=[0]
  for(let n=0;n<24;n++)levels.push(levels.at(-1)+50+20*n+10*n*n)
  const xp=levels.at(-1)
  check(t.experienceProgress(xp).level===25,'level')
  const seen={}
  for(let i=1;i<=1000;i++){
   const recipe=t.shiftRecipe(base.orders.recipes,i,123,xp)
   check(!t.shiftRecipe(base.orders.recipes,i,123,xp-1).fries,'early unlock')
   const ids=t.expectedContents(recipe)
   check(t.matchesOrder(recipe,ids,recipe.ayran,!!recipe.water,!!recipe.cola,recipe.fries),'match')
   if(recipe.fries){
    check(!t.matchesOrder(recipe,ids,recipe.ayran,!!recipe.water,!!recipe.cola),'missing fries')
    seen[recipe.fries]??=i
   }
  }
  for(const mode of ['only','side']){
   const state=structuredClone(base)
   Object.assign(state.orders,{index:seen[mode],xp,seed:123,aliDue:false,vipIndex:-1})
   state.progression.bought.push('fryer')
   state.progression.installed.push('fryer')
   state.kitchen.inventory.slots=[{kind:'friesPlate',variant:0},null,null]
   state.kitchen.inventory.active=0
   t.apply(state)
   const r=t.currentOrder()
   check(r.fries===mode,'generation '+JSON.stringify(r))
   check(Math.abs(t.passX-t.friesX-(t.drinkX-t.passX))<1e-6,'spacing')
   Object.assign(t.player,{x:t.friesX,z:1.28})
   const camera=new t.PerspectiveCamera()
   camera.position.set(t.friesX,1.62,1.28)
   camera.lookAt(t.friesX,1.08,.04)
   camera.updateMatrixWorld()
   t.scene.updateMatrixWorld(true)
   const action=t.aim(camera)
   check(action.includes('Pommes')||action.includes('Fries'),'place '+action)
   t.use()
   const saved=t.snapshot()
   check(saved.kitchen.friesPass?.kind==='friesPlate','save')
   if(mode==='side')saved.kitchen.pass={kind:'meal',variant:0,recipe:{base:'plate',wrapped:true,onPlate:true,durum:!!r.durum,contents:t.expectedContents(r)}}
   const drink=r.ayran?'ayran':r.cola?'cola':r.water?'water':null
   if(drink)saved.kitchen.drinkPass={kind:drink,variant:0}
   t.apply(saved)
   check(t.snapshot().kitchen.friesPass?.kind==='friesPlate','load')
   for(let i=0;i<1800&&!t.crowdSnapshot().some(g=>g.ordering);i++)t.tick(.05)
   t.cook('friesPass',true)
   t.cook('bell',true)
   check(!t.snapshot().kitchen.submitted,'accepted missing portion')
   check(t.paymentResult()?.accepted===false,'missing portion must show rejection')
   t.refreshOrderStation(true)
   const board=t.scene.getObjectByName('orderBoard')
   const boardColor=()=>Array.from(board.material.map.image.getContext('2d').getImageData(21,300,1,1).data).slice(0,3).join(',')
   check(t.orderFeedback(t.customerIndex()).includes('Pommes fehlen')&&boardColor()==='255,148,115','fries rejection appears on the register')
   t.updatePaymentDisplay(.09)
   check(colorAt(72,114)==='255,119,114','red rejection mark')
   check(!receipt.visible,'rejected order must not print')
   for(let j=0;j<9;j++)t.tick(.05)
   t.cook('friesPass',true)
   const before=t.balance()
   const hint=t.cook('bell',true)
   check(t.snapshot().kitchen.submittedCorrect,'bell '+hint+' '+t.notice())
   check(t.paymentResult()?.accepted===true,'correct order must show approval')
   t.refreshOrderStation(true)
   check(!t.orderFeedback(t.customerIndex()).length&&boardColor()!=='255,148,115','successful order clears rejection')
   t.updatePaymentDisplay(.09)
   check(colorAt(72,120)==='140,255,179','green approval mark')
   t.updatePaymentDisplay(.25)
   const length=receipt.geometry.attributes.position.getY(0)
   t.updatePaymentDisplay(.50)
   check(receipt.visible&&length>0&&receipt.geometry.attributes.position.getY(0)>length,'receipt feeds out through top slot')
   const powered=t.electrical.breakers[3]
   t.electrical.breakers[3]=false
   t.updatePaymentDisplay(0)
   check(colorAt(72,120)==='16,20,22','terminal turns off with the mains')
   t.electrical.breakers[3]=powered
   t.updatePaymentDisplay(1)
   check(receipt.visible&&receipt.material.opacity>0&&receipt.material.opacity<1,'receipt fades out')
   t.updatePaymentDisplay(2.2)
   check(!receipt.visible&&!t.paymentResult()&&colorAt(72,120)==='16,36,42','terminal returns to idle')
   for(let i=0;i<40;i++)t.tick(.05)
   check(t.balance()>before&&!t.snapshot().kitchen.friesPass,'payment')
  }
  return seen
 }))
 assert.deepEqual(errors,[])
}finally{await browser.close()}
