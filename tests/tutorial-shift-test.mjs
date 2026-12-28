import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'

const app=await build({stdin:{resolveDir:process.cwd()+'/src',contents:`
 import './main'
 import {Vector3} from 'three'
 import {scene} from './art'
 import {apply,snapshot} from './save'
 import {cook,tick,startWash} from './cooking'
 import {introSnapshot,restoreIntro,introFrame} from './intro'
 import {startTestShift} from './save'
 import {announceShift} from './customer'
 import {setLanguage} from './i18n'
 import {equipped} from './inventory'
 window.check={equipped,announceShift,setLanguage,introSnapshot,restoreIntro,introFrame,startTestShift,Vector3,scene,apply,snapshot,cook,tick,startWash}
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
  check.startTestShift();window.initial=check.snapshot()
 })
 const step=seconds=>page.evaluate(seconds=>check.tick(seconds),seconds)
 await page.evaluate(async ()=>{
  check.restoreIntro({...check.introSnapshot(),elapsed:8.51,active:false,collected:false})
  const npc=check.scene.getObjectByName('Investor')
  const before=check.introSnapshot().elapsed
  await frame();await frame()
  if(check.introSnapshot().elapsed<=before)throw Error('Frozen exit')
  let street=false
  for(let i=0;i<300&&npc.visible;i++){
   check.introFrame(.1)
   if(npc.position.x<-20&&npc.position.z<0)street=true
  }
  if(!street||npc.visible)throw Error('Route failed')

  check.setLanguage('de');check.announceShift()
 })
 assert.match(await page.locator('#shiftStart').textContent(),/Rezepte/)
 await step(3.01)
 assert.equal(await page.locator('#shiftStart').isVisible(),false)
 await page.evaluate(()=>check.setLanguage('en'))

 await page.evaluate(()=>{
  const state=structuredClone(initial)
  state.tutorial.stage='wash'
  state.kitchen.inventory.slots=[{kind:'dirtyPlate',variant:0},null,null]
  state.kitchen.inventory.active=0
  check.apply(state)
  if(!check.startWash())throw Error('wash failed')
 })
 await step(4.1)
 assert.equal(await page.locator('#shiftStart').textContent(),'Check out new recipes!')
 await step(2.99)
 assert.ok(await page.locator('#shiftStart').isVisible())
 await step(.02)
 assert.ok(await page.locator('#shiftStart').isHidden())
 await page.evaluate(async()=>{await frame();await frame()})
 assert.ok(await page.locator('#tutorial').isHidden())
 console.log('Final tutorial wash + 3s OK')
 await page.evaluate(async()=>{
  const state=structuredClone(initial)
  state.kitchen.inventory.slots=[{kind:'tool',variant:0},null,null]
  state.kitchen.inventory.active=0
  state.kitchen.meatRemaining=5
  Object.assign(state.player,{x:-4.6,z:1.55,yaw:Math.PI,pitch:0})
  check.apply(state)
  const result=check.cook('spit',true)
  if(check.equipped()?.kind!=='meat')throw Error(result)
  check.tick(.26)
  await frame();await frame()
  const tool=check.equipped().model
  if(!tool.visible||tool.position.distanceTo(new check.Vector3(-4.67,1.505,2.47))>.03)throw Error('carve '+tool.position.toArray())
 })
 console.log('Spit path OK')
 assert.deepEqual(errors,[])
}finally{await browser.close()}
