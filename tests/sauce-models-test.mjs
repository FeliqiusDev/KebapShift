import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const app=await build({stdin:{resolveDir:process.cwd()+'/src',contents:`
 import './main'
 import {SupplyBox as TestCarton} from './supply'
 import {scene} from './art'
 import {cook,buildDish,kitchenSnapshot} from './cooking'
 import {animateSauce,servingFrame,tickServing,servingActive} from './serving-animation'

 import {props,bulkSauceLevels,sauceLevels} from './environment'
 import {startTestShift,snapshot,apply} from './save'
 import * as T from "three"
 window.test={scene,animateSauce,buildDish,TestCarton,cook,kitchenSnapshot,servingFrame,tickServing,servingActive,props,bulkSauceLevels,sauceLevels,T,startTestShift,snapshot,apply}

`},bundle:true,write:false})
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1200,height:800},hasTouch:true})
 const failures=[]
 page.on('pageerror',error=>failures.push(error.message))
 const url='http://localhost:5173/'
 await page.route(url,r=>r.fulfill({contentType:'text/html',body:readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,'')}))
 await page.goto(url)

 await page.addScriptTag({content:app.outputFiles[0].text})


 await page.evaluate(()=>{
 const t=test,{T}=test
 t.startTestShift()
 const state=t.snapshot()
 state.kitchen.bulkSauces=[100,48,18]
 state.kitchen.sauces=[0,5,2]
 state.kitchen.inventory.slots=[null,null,null]
 t.apply(state)
 const cam=new T.PerspectiveCamera()
 const first=t.props.bulkSauce1.getWorldPosition(new T.Vector3())
 cam.position.set(first.x,1.62,first.z-.88)
 cam.lookAt(first)
 const pos=t.sauceLevels[1].getWorldPosition(new T.Vector3())
 for(const [name,radius] of [['bulkSauce',.126],['sauce',.047]]){
  for(let i=0;i<3;i++){
   const vessel=t.props[name+i]
   const label=vessel.getObjectByName('sauceLabel')
   const print=label.material.map.image.getContext('2d')
   const direct=name==='bulkSauce'
   if(print.getImageData(0,0,1,1).data[3]!== (direct?0:255)||!!label.material.alphaTest!==direct)throw Error('wrong label background')
   const shell=vessel.getObjectByName(name==='sauce'?'shell':'reservoir')
   if(!shell.material.transparent||shell.material.depthWrite)throw Error('opaque shell')
   const p=label.geometry.attributes.position
   for(let j=0;j<p.count;j++){
    const gap=Math.hypot(p.getX(j),p.getZ(j))-radius
    if(gap<=0||gap>.0006)throw Error('label does not follow cylinder')
   }
  }
 }
 if(t.sauceLevels[0].visible||t.sauceLevels[1].scale.y!==.08)throw Error('initial fill')
 t.cook('food6',true)
 t.cook('sauceRefill0',true)
 if(!t.servingActive())throw Error('refill failed')
 t.tickServing(.64);t.servingFrame(cam)
 const flow=t.scene.getObjectByName('sauceStream')
 const end=y=>flow.localToWorld(new T.Vector3(0,y,0))
 const valve=t.props.bulkSauce0.getObjectByName('sauceOutlet')
 if(!flow.visible||end(.5).distanceTo(valve.getWorldPosition(new T.Vector3()))>.00001||flow.scale.x>=valve.scale.x)throw Error('refill stream alignment')
 const level=t.bulkSauceLevels[0].scale.y
 if(!(level>.333&&level<.37))throw Error('tank refill animation')
 t.tickServing(.8)
 if(t.kitchenSnapshot().bulkSauces[0]!==90||t.kitchenSnapshot().sauces[0]!==10)throw Error('wrong amount')
 for(const id of [6,7,8]){
  const item=t.props['sauce'+(id-6)].clone()
  item.position.set(0,0,0)
  const model=new T.Group();model.add(item)
  const dish=t.buildDish('plate',true,false,[5,0,id],false,id===7).model
  dish.position.set(-.69,.99,.48);dish.rotation.y=.47
  t.scene.add(dish)
  const stripes=dish.getObjectByName('layer'+id)
  t.animateSauce(dish,stripes,model,10)
  const rig=t.scene.getObjectByName('servingHand')
  const tip=rig.getObjectByName('sauceOutlet')
  for(const dt of [.45,.17,.22]){
   t.tickServing(dt);t.servingFrame(cam)
   if(!flow.visible||flow.scale.x>.0021||end(.5).distanceTo(tip.getWorldPosition(new T.Vector3()))>.00001)throw Error('nozzle alignment')
   const color=t.sauceLevels[id-6].material.color
   if(!flow.material.color.equals(color)||stripes.children.some(o=>!o.material.color.equals(color)))throw Error('sauce mismatch')
  }
  t.tickServing(.55)
  if(flow.visible||stripes.children.some(o=>!o.visible))throw Error('pour cleanup')
  dish.removeFromParent()
 }
 t.cook('food6',true)
 if(t.props.sauce0.getObjectByName('fill').scale.y!==.16)throw Error('return')
 const swap=t.snapshot()
 swap.kitchen.inventory.slots=[{kind:'sauce',variant:8},{kind:'plate',variant:0},{kind:'plate',variant:0}]
 swap.kitchen.inventory.active=0;swap.kitchen.sauceSlots=[0,1,null];swap.kitchen.utensils[8]=false
 t.apply(swap)
 t.cook('food7',true)
 if(t.kitchenSnapshot().sauceSlots[1]!==2)throw Error('wrong swap')
 if(Math.abs(t.sauceLevels[2].getWorldPosition(new T.Vector3()).x-pos.x)>.0001)throw Error('bottle moved')
 const carton=new t.TestCarton('sauce1')
 if(!carton.contents.children.every(unit=>unit.getObjectByName('sauceLabel')))throw Error('missing refill labels')
 })
 assert.deepEqual(failures,[])
 console.log('Nozzle placement, sauce colours, curved sauce stickers, fill levels, refill motion, bottle swap and delivery bottles passed')
}finally{await browser.close()}
