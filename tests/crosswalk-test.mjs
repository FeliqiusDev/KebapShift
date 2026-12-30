import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'

const app=await build({stdin:{resolveDir:process.cwd()+'/src',contents:`
 import './main'
 import {Vector3,Raycaster} from 'three'
 import {scene} from './art'
 import {player} from './world'
 import {startTestShift} from './save'
 import {orderSupplies,deliveryTick,deliveryVisible,movingDelivery} from './supply'
 import {looseItems,looseId,removeLoose} from './inventory'
 import {registerNpcBody} from './npc-collision'
 import {crosswalk,driveway,yardGate} from './layout'
 import {trafficFrame} from './traffic'
 window.check={Vector3,Raycaster,scene,player,startTestShift,orderSupplies,deliveryTick,deliveryVisible,movingDelivery,
  looseItems,looseId,removeLoose,registerNpcBody,crosswalk,driveway,yardGate,trafficFrame}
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
 await page.evaluate(()=>{
  const {scene,Vector3,Raycaster,crosswalk,driveway,yardGate,registerNpcBody,player,trafficFrame,
   startTestShift,orderSupplies,deliveryTick,deliveryVisible,movingDelivery,looseItems,looseId,removeLoose}=check
  const verify=(condition,message)=>{if(!condition)throw Error(message)}
  const runUntil=(step,complete,message)=>{
   for(let i=0;i<2600&&!complete();i++)step(.04)
   verify(complete(),message)
  }
  const stripes=scene.getObjectByName('deliveryCrosswalk')
  const road=scene.getObjectByName('deliveryAccessRoad')
  scene.updateMatrixWorld(true)
  verify(stripes.children.length===7,'Missing crosswalk stripes')
  const near=yardGate.near+yardGate.postRadius,far=yardGate.far-yardGate.postRadius
  for(const [z,expected] of [[near-.01,false],[near+.01,true],[far-.01,true],[far+.01,false]]){
   const ray=new Raycaster(new Vector3(yardGate.x-.01,2,z),new Vector3(0,-1,0))
   verify(Boolean(ray.intersectObject(road).length)===expected,'Asphalt does not line up with the gate')
  }
  for(const stripe of stripes.children){
   for(const z of [crosswalk.far+.01,crosswalk.near-.01]){
    const ray=new Raycaster(new Vector3(stripe.position.x,2,z),new Vector3(0,-1,0))
    verify(ray.intersectObject(stripe).length&&ray.intersectObject(road).length,'Crosswalk stripe extends off asphalt')
   }
  }

  startTestShift()
  Object.assign(player,{x:driveway.x,z:-9.61,y:0})
  verify(orderSupplies(['bread']),'Supply order failed')
  for(let i=0;i<550;i++)deliveryTick(.04)
  const inbound=movingDelivery().active
  verify(inbound&&inbound[1]<crosswalk.far&&!deliveryVisible(),'Inbound truck did not yield')
  for(let i=0;i<100;i++)deliveryTick(.04)
  verify(inbound.every((value,i)=>value===movingDelivery().active[i]),'Inbound truck crept forward')
  Object.assign(player,{x:0,z:0})
  runUntil(deliveryTick,deliveryVisible,'Truck did not resume and unload')

  const unregister=registerNpcBody(()=>({x:driveway.x,z:-10.51,radius:.26}))
  for(const item of looseItems().filter(item=>item.kind==='supplyBox'))removeLoose(looseId(item))
  for(let i=0;i<600;i++)deliveryTick(.04)
  const outbound=movingDelivery().active
  verify(outbound&&outbound[1]>crosswalk.near&&outbound[1]<-3,'Departing truck did not yield to pedestrian')
  for(let i=0;i<100;i++)deliveryTick(.04)
  verify(outbound.every((value,i)=>value===movingDelivery().active[i]),'Outbound truck crept forward')
  unregister()
  runUntil(deliveryTick,()=>!movingDelivery().active&&!movingDelivery().leaving,'Departing truck did not resume')

  const random=Math.random
  try{Math.random=()=>.1;trafficFrame(16)}finally{Math.random=random}
  const car=scene.children.find(o=>o.name==='streetCar'&&o.visible&&o.position.z===-12.65)
  verify(car,'Missing shop-side car')
  Object.assign(player,{x:driveway.x,z:car.position.z})
  for(let i=0;i<155;i++)trafficFrame(.04)
  const stopped=car.position.x
  verify(stopped<driveway.x-2&&stopped>driveway.x-5,'Car did not stop ahead of pedestrian')
  for(let i=0;i<25;i++)trafficFrame(.04)
  verify(car.position.x===stopped,'Car crept into crossing')
  player.z=-9.61
  runUntil(trafficFrame,()=>car.position.x>driveway.x+4,'Car did not resume when its lane cleared')
 })
 assert.deepEqual(errors,[])
 console.log('Crosswalk geometry and yielding in both truck directions and the street lane OK')
}finally{await browser.close()}
