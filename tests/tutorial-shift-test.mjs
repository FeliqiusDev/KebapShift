import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'

const app=await build({stdin:{resolveDir:process.cwd()+'/src',contents:`
 import './main'
 import {Vector3,PerspectiveCamera} from 'three'
 import {aim,use} from './service'
 import {spit,spitBody} from './environment'
 import {player} from './world'
 import {humanJoints} from './usta'
 import {scene} from './art'
 import {apply,snapshot} from './save'
 import {cook,tick,startWash} from './cooking'
 import {introSnapshot,restoreIntro,introFrame} from './intro'
 import {startTestShift} from './save'
 import {announceShift} from './customer'
 import {setLanguage,tr} from './i18n'
 import {equipped} from './inventory'
 window.check={aim,use,player,humanJoints,spit,spitBody,PerspectiveCamera,equipped,announceShift,setLanguage,tr,introSnapshot,restoreIntro,introFrame,startTestShift,Vector3,scene,apply,snapshot,cook,tick,startWash}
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
  state.kitchen.inventory.slots=[{kind:'toast',variant:2},null,null]
  state.kitchen.inventory.active=0
  check.apply(state)
 })
 const activeCaption=page.locator('#belt bdi').first()
 await page.waitForFunction(()=>document.querySelector('#belt bdi').textContent==='Dürüm · Toasted bread')
 assert.equal(await activeCaption.textContent(),'Dürüm · Toasted bread')
 assert.deepEqual(await page.evaluate(()=>[
  check.tr('Spieß leer'),check.tr('Döner auf Teller legen'),check.tr('Dürüm nehmen · 10'),check.tr('Schlüssel · RMB Öffnen')
 ]),['Spit empty','Place kebab on a plate','Take Dürüm · 10','Key · Alt action to open'])
 await page.evaluate(()=>check.setLanguage('de'))
 await page.waitForFunction(()=>document.querySelector('#belt bdi').textContent==='Dürüm · Geröstetes Brot')
 assert.equal(await activeCaption.textContent(),'Dürüm · Geröstetes Brot')
 assert.equal(await page.evaluate(()=>check.tr('Schlüssel · RMB Öffnen')),'Schlüssel · RMB Öffnen')
 await page.evaluate(()=>check.setLanguage('en'))

 await page.evaluate(()=>{
  const state=structuredClone(initial)
  state.tutorial.stage='wash'
  state.kitchen.inventory.slots=[{kind:'dirtyPlate',variant:0},null,null]
  state.kitchen.inventory.active=0
  check.apply(state)
  if(!check.startWash())throw Error('wash failed')
 })
 for(const dt of [.41,.54,.81,1.02,.71]){
  await step(dt)
  await page.evaluate(async()=>{
   await frame()
   const plate=check.equipped().model
   const watches=[]
   check.scene.traverseVisible(obj=>{if(obj.name==='wristwatch')watches.push(obj)})
   if(watches.length!==1)throw Error('Expected one watch during washing, got '+watches.length)
   const scale=watches[0].getWorldScale(new check.Vector3())
   if(scale.distanceTo(new check.Vector3(1,1,1))>.0001)throw Error('Stretched watch')
   const joints=[]
   check.scene.traverseVisible(obj=>{if(obj.userData.restLength)joints.push(obj)})
   if(joints.length!==4)throw Error('Missing limbs')
   for(const bone of joints){
    const len=bone.userData.restLength
    const a=bone.localToWorld(new check.Vector3())
    const b=bone.localToWorld(new check.Vector3(0,-len,0))
    if(Math.abs(a.distanceTo(b)-len)>.00001||Math.abs(bone.children[0].scale.y-1)>.00001)throw Error('Arm stretched')
   }
   if(!plate.visible||!plate.parent||plate.position.y<1.10||plate.position.y>1.17||Math.abs(plate.position.z-4)>.12)throw Error('Missing plate in sink')
  })
 }
 await step(.61)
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
  const {spit,spitBody,PerspectiveCamera,Vector3}=check
  const center=spit.getWorldPosition(new Vector3())
  for(const [x,z,height,remaining] of [[0,-1,1.52,58],[.87,-.86,1.68,44],[-.81,-.95,1.43,18],[1.29,-.55,1.55,3],[-.35,-.84,1.52,1]]){
   state.kitchen.meatRemaining=remaining
   Object.assign(state.player,{x:center.x+x,z:center.z+z,yaw:Math.atan2(x,z),pitch:0})
   check.apply(structuredClone(state))
   const cam=new PerspectiveCamera()
   cam.position.set(state.player.x,1.65,state.player.z)
   cam.lookAt(center.x,height,center.z)
   check.scene.updateMatrixWorld(true);cam.updateMatrixWorld()
   const label=check.aim(cam)
   check.use()
   if(check.equipped()?.kind!=='meat')throw Error('Spit '+[x,z,label])
   const tool=check.equipped().model
   let last=Infinity
   for(const dt of [.13,.13,.13]){
    check.tick(dt)
    await frame()
    const blade=tool.localToWorld(new Vector3(-.197,.016,0))
    const offset=blade.clone().sub(center)
    if(!tool.visible||blade.y>=last||offset.x*x+offset.z*z<=0)throw Error('Invalid stroke '+blade.toArray())
    const radius=Math.hypot(offset.x,offset.z)/spitBody.scale.x
    if(radius<.135||radius>.275)throw Error('Missed roast '+radius)
    last=blade.y
   }
   check.tick(.14)
   if(check.snapshot().kitchen.meatRemaining!==remaining-1)throw Error('Incorrect serving')
   if(spitBody.visible!==(remaining>1))throw Error('Incorrect roast visibility')
  }
 })
 console.log('Carving from five angles including the final serving OK')
 await page.evaluate(async()=>{
  const state=structuredClone(initial)
  state.kitchen.inventory.slots=[null,null,null]
  check.apply(state)
  for(const i of [0,1,2]){
   check.cook('fresh'+i,true)
   check.cook('chop'+i,true)
  }
  check.cook('knifeRack',true)
  const hands=check.scene.getObjectByName('cuttingHands')
  for(let i=0;i<3;i++){
   check.tick(i===0?.37:1.6)
   await frame()
   if(!hands.visible||hands.children.length!==6)throw Error('Missing chopping hands')
   const watch=hands.getObjectByName('wristwatch')
   if(!watch||!Number.isFinite(watch.matrixWorld.determinant()))throw Error('Invalid watch transform')
  }
  check.tick(1.6)
  if(check.snapshot().kitchen.chopping.some(it=>it?.kind!=='sliced'))throw Error('Ingredient left uncut')
  if(hands.visible)throw Error('Chopping arms still active')
 })
 console.log('Three chopping slots and both hands OK')
 assert.deepEqual(errors,[])
}finally{await browser.close()}
