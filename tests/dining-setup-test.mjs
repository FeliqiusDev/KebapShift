import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const app=await build({stdin:{resolveDir:process.cwd()+'/src',contents:`
 import './main'
 import {scene} from './art'
 import {Box3,PerspectiveCamera,Vector3} from 'three'
 import {snapshot,apply} from './save'
 import {openComputer,closeComputer} from './computer'
 import {deliveryTick,deliveryVisible,FurniturePackage} from './supply'
 import {trafficFrame} from './traffic'
 import {electrical,mains} from './electricity'
 import {player,blocked} from './world'
 import {equipped,take,give,looseItems,pickup,looseId,removeLoose,roomFor} from './inventory'
 import {controls,furnitureBounds,fuseCover,updateFurniture} from './environment'
 import {installFurniture,owned,shopReady} from './progression'
 import {tutorialFrame} from './tutorial'
 import {tutorialStage,restoreTutorial} from './tutorial-state'
 import {aim,use} from './service'
 import {diningFurniture,furniture,startingFunds,starterProducts} from './rules'
 import {balance} from './orders'
 window.test={scene,Box3,PerspectiveCamera,Vector3,trafficFrame,electrical,mains,controls,fuseCover,updateFurniture,installFurniture,removeLoose,snapshot,apply,openComputer,closeComputer,deliveryTick,deliveryVisible,FurniturePackage,player,blocked,equipped,take,give,looseItems,pickup,looseId,roomFor,furnitureBounds,owned,shopReady,tutorialFrame,tutorialStage,restoreTutorial,aim,use,diningFurniture,furniture,startingFunds,starterProducts,balance}
`},bundle:true,write:false})
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1200,height:800},hasTouch:true})
 const failures=[]
 page.on('pageerror',error=>failures.push(error.message))
 const url='http://localhost:5173/'
 await page.route(url,r=>r.fulfill({contentType:'text/html',body:readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,'')}))
 await page.goto(url)
 await page.evaluate(()=>{
  const play=OscillatorNode.prototype.setPeriodicWave
  window.truckHornNotes=0
  OscillatorNode.prototype.setPeriodicWave=function(wave){window.truckHornNotes++;return play.call(this,wave)}
 })
 await page.addScriptTag({content:app.outputFiles[0].text})
 await page.locator('#skip').tap()
 await page.waitForFunction(()=>document.querySelector('main').hidden)
 await page.evaluate(()=>{
  const t=window.test,state=t.snapshot()
  state.progression.bought=[]
  state.progression.installed=[]
  state.tutorial={stage:'furniture',purchased:false,stocked:[],roastSeconds:0}
  state.orders.index=0
  state.orders.cents=t.startingFunds
  t.apply(state)
  const camera=new t.PerspectiveCamera()
  const cover=t.controls.find(hit=>hit.parent===t.fuseCover)
  t.electrical.open=true
  t.fuseCover.rotation.y=-1.77
  t.fuseCover.updateMatrixWorld(true)
  const center=cover.getWorldPosition(new t.Vector3())
  Object.assign(t.player,{x:center.x+.40,z:center.z-.65})
  camera.position.set(t.player.x,1.65,t.player.z)
  camera.lookAt(center);camera.updateMatrixWorld()
  if(!t.aim(camera))throw Error('Open fuse cover was blocked after the power stage')
  t.use()
  if(t.electrical.open||!t.mains()||t.tutorialStage()!=='furniture')throw Error('Closing the cover changed power or tutorial state')
  Object.assign(t.player,{x:4.7,z:5.7})
  void t.openComputer()
 })
 await page.waitForFunction(()=>!document.getElementById('computerUI').hidden)
 await page.getByRole('button',{name:'Order supplies',exact:true}).tap()
 assert.ok(await page.getByRole('button',{name:'Food Supplies',exact:true}).isDisabled())
 await page.getByRole('button',{name:'Equipment',exact:true}).tap()
 await page.getByRole('button',{name:'Order kitchen equipment',exact:true}).tap()
 assert.equal(await page.evaluate(()=>test.snapshot().progression.bought.length),6)
 await page.getByRole('button',{name:'Dining Room',exact:true}).tap()
 await page.getByRole('button',{name:'Order dining room and decor',exact:true}).tap()
 const result=await page.evaluate(()=>{
  const t=window.test
  const verify=(value,message)=>{if(!value)throw Error(message)}
  const camera=new t.PerspectiveCamera()
  const bought=t.snapshot().progression.bought
  verify(bought.length===t.furniture.length,'group purchases did not cover all furniture')
  verify(t.balance()>=t.starterProducts.reduce((n,p)=>n+p.price,0),'tutorial funds cannot pay for starter supplies')
  verify(!t.shopReady(),'supplies unlocked before setup')
  t.closeComputer(false)
  t.tutorialFrame(1e6,true)
  verify(t.tutorialStage()==='install','tutorial did not advance to placement')
  const tick=()=>{t.trafficFrame(.05);t.deliveryTick(.05)}
  const finishPhase=predicate=>{
   for(let i=0;i<2400&&!predicate();i++)tick()
   verify(predicate(),'truck did not reach expected phase')
  }
  const packages=()=>t.looseItems().filter(item=>item instanceof t.FurniturePackage)
  finishPhase(t.deliveryVisible)
  const kitchen=packages()
  verify(kitchen.length===6&&kitchen.every(item=>!t.diningFurniture.some(f=>f.id===item.furnitureId)),'Kitchen truck had mixed cargo')
  for(const item of kitchen){t.installFurniture(item.furnitureId);t.removeLoose(t.looseId(item))}
  t.updateFurniture()
  finishPhase(()=>!t.deliveryVisible())
  finishPhase(t.deliveryVisible)
  const quiet=window.truckHornNotes
  t.deliveryTick(139.98-t.snapshot().delivery.waitingSeconds)
  verify(window.truckHornNotes===quiet,'Tutorial waiting triggered a horn')
  const tutorial=t.snapshot().tutorial
  t.restoreTutorial({...tutorial,stage:'done'})
  t.deliveryTick(.05)
  verify(window.truckHornNotes>quiet,'Regular delivery warning should still sound')
  t.restoreTutorial(tutorial)
  t.apply(t.snapshot())
  const dining=packages()
  verify(dining.length===18,'Dining truck did not contain exactly 18 flat packs')
  const bounds=dining.map(item=>new t.Box3().setFromObject(item.model))
  verify(bounds.every(box=>box.max.y<2.71),'A package poked through the cargo roof')
  for(let i=0;i<bounds.length;i++)for(let j=i+1;j<bounds.length;j++){
   verify(!bounds[i].intersectsBox(bounds[j]),'Delivery packages overlap')
  }
  const ids=new Set()
  for(let i=0;i<t.diningFurniture.length;i++){
   const box=t.looseItems().find(item=>item instanceof t.FurniturePackage)
   verify(box,'missing package '+i)
   const id=box.furnitureId,bounds=t.furnitureBounds(id)
   verify(!bounds.isEmpty()&&!ids.has(id),'invalid placement '+id)
   verify(!t.scene.getObjectByName('furniture:'+id).visible,'already visible '+id)
   const base=box.model.position.clone()
   const above=i===0?packages().filter(item=>{
    const pos=item.model.position
    return pos.x===base.x&&pos.z===base.z&&pos.y>base.y
   }).sort((a,b)=>a.model.position.y-b.model.position.y):[]
   t.pickup(t.looseId(box),true)
   if(i===0){
    verify(above.length===2,'Dining boxes should be packed three high')
    const notes=window.truckHornNotes
    const start=above[0].model.position.y
    t.deliveryTick(.05)
    verify(above[0].model.position.y<start&&above[0].model.position.y>base.y,'Top box did not begin falling after pickup')
    for(let i=0;i<80;i++)t.deliveryTick(.05)
    verify(Math.abs(above[0].model.position.y-base.y)<.001,'Box did not land on the newly free space')
    verify(above[1].model.position.y>base.y+.50&&above[1].model.position.y<start+.001,'Second box did not settle on top')
    verify(window.truckHornNotes===notes,'Tutorial unloading triggered a horn')
   }
   verify(t.equipped()===box&&box.bulk&&!t.roomFor(new t.FurniturePackage(id)),'hotbar package size '+id)
   const center=bounds.getCenter(new t.Vector3())
   const spots=[[0,1.3],[0,-1.3],[1.3,0],[-1.3,0],[.9,.9],[-.9,.9],[.9,-.9],[-.9,-.9]]
   let placed=false
   for(const [x,z] of spots){
    Object.assign(t.player,{x:center.x+x,z:center.z+z})
    if(t.blocked(t.player.x,t.player.z))continue
    camera.position.set(t.player.x,1.65,t.player.z)
    camera.lookAt(center);camera.updateMatrixWorld()
    if(t.aim(camera)!=='M\u00f6bel ablegen')continue
    t.use();placed=t.owned(id)
    if(placed)break
   }
   verify(placed&&!t.equipped()&&t.scene.getObjectByName('furniture:'+id).visible,'could not place '+id)
   ids.add(id)
   t.deliveryTick(.05)
  }
  verify(t.shopReady(),'supplies remained locked')
  t.tutorialFrame(1e6+500,true)
  verify(t.tutorialStage()==='supplies','tutorial did not advance to supplies')
  const state=t.snapshot()
  t.apply(state)
  verify(t.shopReady()&&[...ids].every(id=>t.scene.getObjectByName('furniture:'+id).visible),'restore lost dining furniture')
  return ids.size
 })
 assert.equal(result,18)
 assert.deepEqual(failures,[])
 console.log('Separate trucks, stacked-package clearance and settling after reload, tutorial and placement passed')
}finally{await browser.close()}
