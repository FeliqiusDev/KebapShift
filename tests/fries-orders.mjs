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
 import {player} from './world'
 import {apply,snapshot} from './save'
 import {cook,tick,notice,startWash} from './cooking'
 import {pickup,looseId,looseItems} from './inventory'
 import {crowdSnapshot,seatAvailable} from './customer'
 import {balance,orderSnapshot,syncOrderClock,courierOrder} from './orders'
 import {currentOrder,price} from './orders'
 import {experienceProgress,shiftRecipe,expectedContents,matchesOrder,generateOrders} from './rules'
 import {restoreTutorial} from './tutorial-state'
 import {seats} from './layout'
 window.check={PerspectiveCamera,aim,use,passX,drinkX,friesX,currentOrder,price,experienceProgress,shiftRecipe,expectedContents,matchesOrder,Vector3,scene,player,apply,snapshot,cook,tick,notice,startWash,pickup,looseId,looseItems,crowdSnapshot,seatAvailable,balance,orderSnapshot,syncOrderClock,courierOrder,generateOrders,restoreTutorial,seats}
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

 console.log(await page.evaluate(()=>{
  const t=window.check,base=t.snapshot()
  const check=(v,m)=>{if(!v)throw Error(m)}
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
   for(let j=0;j<9;j++)t.tick(.05)
   t.cook('friesPass',true)
   const before=t.balance()
   const hint=t.cook('bell',true)
   check(t.snapshot().kitchen.submittedCorrect,'bell '+hint+' '+t.notice())
   for(let i=0;i<40;i++)t.tick(.05)
   check(t.balance()>before&&!t.snapshot().kitchen.friesPass,'payment')
  }
  return seen
 }))
 assert.deepEqual(errors,[])
}finally{await browser.close()}
