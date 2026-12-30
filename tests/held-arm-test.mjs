import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const app=await build({stdin:{resolveDir:process.cwd()+'/src',contents:`
 import './main'
 import {scene} from './art'
 import {Vector3} from 'three'
 import {snapshot,apply} from './save'
 import {player} from './world'
 import {equipped} from './inventory'
 import {heldGripPoint} from './held-arm'
 import {humanJoints} from './usta'
 window.test={scene,Vector3,snapshot,apply,player,equipped,heldGripPoint,humanJoints}
`},bundle:true,write:false})
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true})
 const failures=[]
 page.on('pageerror',error=>failures.push(error.message))
 const url='http://localhost:5173/'
 await page.route(url,r=>r.fulfill({contentType:'text/html',body:readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,'')}))
 await page.goto(url)
 await page.addScriptTag({content:app.outputFiles[0].text})
 await page.locator('#skip').tap()
 await page.waitForFunction(()=>document.querySelector('main').hidden)
 const results=await page.evaluate(async ()=>{
  const t=window.test,state=t.snapshot()
  const next=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  const products=[
   {kind:'furniturePackage',furnitureId:'chair1',variant:0},
   {kind:'furniturePackage',furnitureId:'veg',variant:0},
   {kind:'supplyBox',productId:'ayran',quantity:8,variant:0},
   {kind:'supplyBox',productId:'emptyBox',quantity:0,opened:true,variant:0},
   {kind:'replacementSpit',variant:0},
   {kind:'water',variant:0},
   {kind:'tool',variant:0},
   {kind:'meal',variant:0,recipe:{base:'plate',onPlate:true,wrapped:true,durum:false,contents:[0,1,5,6]}}
  ]
  const base={x:1.55,y:0,z:-3.04,vx:0,vz:0}
  const gaps=[]
  for(const item of products){
   state.kitchen.inventory.slots=[item,null,null];state.kitchen.inventory.active=0
   Object.assign(state.player,base)
   t.apply(structuredClone(state))
   for(const [yaw,pitch] of [[0,0],[Math.PI/2,-1.47],[-Math.PI/2,1.43],[Math.PI,.40],[2.25,-.54],[-2.2,-.89]]){
    Object.assign(t.player,base,{yaw,pitch})
    await next()
    const {x,z,y,yaw:angle}=t.player
    const avatar=t.scene.children.find(root=>t.humanJoints.has(root)&&Math.abs(root.position.x-x-.269*Math.sin(angle))<.001&&Math.abs(root.position.z-z-.269*Math.cos(angle))<.001&&root.position.y===y)
    if(!avatar)throw Error('Missing local avatar')
    const joints=t.humanJoints.get(avatar),hand=joints.wrists[0]
    const elbow=joints.elbows[0],shoulder=elbow.parent
    if(shoulder.position.distanceTo(new t.Vector3(-.248,1.35,0))>.00001)throw Error('Detached shoulder '+item.kind)
    for(const bone of [shoulder,elbow,hand]){
     if(bone.scale.distanceTo(new t.Vector3(1,1,1))>.00001)throw Error('Stretched arm '+item.kind)
    }
    const held=t.equipped()
    if(!held)throw Error('Missing equipped item '+item.kind)
    const palm=hand.localToWorld(new t.Vector3(0,-.048,.019))
    const contact=held.model.localToWorld(t.heldGripPoint(held,new t.Vector3()))
    gaps.push(palm.distanceTo(contact))
   }
  }
  window.baseline=state
  return gaps
 })
 assert.ok(results.every(gap=>gap<.00001),'Grip alignment drifted')
 if(process.env.KEBAP_ARM_REVIEW){
  for(const [name,item] of [['bulk',{kind:'furniturePackage',furnitureId:'veg',variant:0}],['carton',{kind:'supplyBox',productId:'ayran',quantity:8,variant:0}]]){
   await page.evaluate(item=>{
    const state=structuredClone(window.baseline)
    Object.assign(state.player,{yaw:0,pitch:-.42})
    state.kitchen.inventory.slots=[item,null,null]
    test.apply(state)
   },item)
   await page.screenshot({path:process.env.TEMP+'/kebap-held-'+name+'.png'})
  }
 }
 assert.deepEqual(failures,[])
 console.log('Live right wrist matches held items across 48 item and view combinations')
}finally{await browser.close()}
