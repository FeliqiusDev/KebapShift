import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'

const app=await build({stdin:{resolveDir:process.cwd()+'/src',contents:`
 import './main'
 import {cook,tick,kitchenBusy} from './cooking'
 import {startTestShift} from './save'
 import {player} from './world'
 import {Item,give,equipped} from './inventory'
 import {duration,restoreFrying,wells,fryingBusy,potatoBag} from './frying'
 window.check={cook,tick,kitchenBusy,startTestShift,player,Item,give,equipped,potatoBag,duration,restoreFrying,wells,fryingBusy}
`},bundle:true,write:false})
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1200,height:800}})
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 await page.route('http://localhost:5173/',route=>route.fulfill({contentType:'text/html',body:readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,'')}))
 await page.goto('http://localhost:5173/')
 await page.addScriptTag({content:app.outputFiles[0].text})
 await page.evaluate(()=>{
  check.startTestShift()
  Object.assign(check.player,{x:-2,z:2.38,yaw:1.6,vx:0,vz:0})
  const bag=new check.Item('frozenFries','Frozen fries')
  bag.model.add(check.potatoBag())
  check.give(bag)
  check.cook('fry0',true)
 })
 const heldDuringApproach=await page.evaluate(()=>check.equipped()?.kind)
 assert.equal(heldDuringApproach,'frozenFries')
 await page.evaluate(()=>{for(let i=0;i<60&&!check.fryingBusy();i++)check.tick(.016)})
 let pose=await page.evaluate(()=>({x:check.player.x,z:check.player.z,yaw:check.player.yaw,busy:check.fryingBusy()}))
 assert.ok(pose.busy,'loading starts after the approach')
 assert.ok(Math.abs(pose.x+.73)<.13&&Math.abs(pose.z-2.38)<.13,'loading stops centered in front of the fryer')
 assert.ok(Math.abs(Math.atan2(Math.sin(pose.yaw-Math.PI),Math.cos(pose.yaw-Math.PI)))<.04,'loading faces the fryer')
 await page.evaluate(()=>{
  check.restoreFrying([check.duration,0])
  Object.assign(check.player,{x:-2,z:2.06,yaw:1.6,vx:0,vz:0})
  check.give(new check.Item('plate','Teller'))
  check.cook('fry0',true)
 })
 assert.equal(await page.evaluate(()=>check.equipped()?.kind),'plate')
 await page.evaluate(()=>{for(let i=0;i<60&&!check.fryingBusy();i++)check.tick(.016)})
 pose=await page.evaluate(()=>({x:check.player.x,z:check.player.z,yaw:check.player.yaw,busy:check.fryingBusy(),held:check.equipped()?.kind}))
 assert.ok(pose.busy,'serving starts after the approach')
 assert.ok(Math.abs(pose.x+.73)<.13&&Math.abs(pose.z-2.06)<.13,'serving stops in the gap between fryer and prep board')
 assert.ok(Math.abs(Math.atan2(Math.sin(pose.yaw-Math.PI),Math.cos(pose.yaw-Math.PI)))<.04,'serving faces the fryer')
 assert.equal(pose.held,'friesPlate')
 assert.deepEqual(errors,[])
 console.log('Fryer auto-position: centered loading, gap-side serving and facing alignment passed')
}finally{await browser.close()}
