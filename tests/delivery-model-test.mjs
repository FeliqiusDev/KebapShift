import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'

const app=await build({stdin:{resolveDir:process.cwd()+'/src',contents:`
 import './main'
 import {scene} from './art'
 import {Vector3,Raycaster} from 'three'
 import {lightVolumeGroup} from './light-volume'
 import {startTestShift} from './save'
 import {orderSupplies,deliveryTick,deliveryVisible,deliverySnapshot,restoreDelivery} from './supply'
 import {deliveryX,deliveryZ,blocked,deliveryGround,truckOverlap} from './world'
 import {looseItems,looseId,removeLoose} from './inventory'
 window.review={scene,startTestShift,Vector3,Raycaster,volumes:lightVolumeGroup().parent,
  orderSupplies,deliveryTick,deliveryVisible,deliverySnapshot,restoreDelivery,deliveryX,deliveryZ,blocked,deliveryGround,truckOverlap,looseItems,looseId,removeLoose}
`},bundle:true,write:false})
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1080,height:630}})
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 await page.route('http://localhost:5173/',route=>route.fulfill({
  contentType:'text/html',body:readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,'')
 }))
 await page.route('http://localhost:5173/posters/*.png',route=>route.fulfill({
  contentType:'image/png',body:readFileSync('public'+new URL(route.request().url()).pathname)
 }))
 await page.goto('http://localhost:5173/')
 await page.addScriptTag({content:app.outputFiles[0].text})
 await page.waitForFunction(()=>review.scene.getObjectByName('deliveryTruck')?.getObjectByName('KS Delivery')?.material.map.version>=2)
 await page.evaluate(()=>{
  const {scene,startTestShift,orderSupplies,deliveryTick,deliveryVisible,deliverySnapshot,restoreDelivery,
   deliveryX,deliveryZ,blocked,deliveryGround,truckOverlap,looseItems,looseId,removeLoose}=review
  const check=(ok,message)=>{if(!ok)throw Error(message)}
  const truck=scene.getObjectByName('deliveryTruck')
  const fog=review.volumes.getObjectByName('cargoLightVolumes')
  const stepUntil=done=>{
   for(let i=0;i<2400&&!done();i++)deliveryTick(.025)
   check(done(),'Truck stalled')
  }
  startTestShift()
  for(const name of ['deliveryTruck','departingDeliveryTruck','waitingDeliveryTruck']){
   const model=scene.getObjectByName(name)
   check(model.getObjectByName('deliveryDriver')&&model.getObjectByName('steeringWheel'),'Cab equipment missing')
   check(model.getObjectByName('driverSeat')&&model.getObjectByName('passengerSeat'),'Missing seats')
   check(model.children.filter(node=>node.name==='cargoCeilingLight').length===2,'Expected two recessed lenses')
   const signs=model.children.filter(node=>node.name==='KS Delivery')
   check(signs.length===2&&signs.every(sign=>sign.rotation.y*sign.position.x>0),'Missing or reversed side print')
  }
  check(orderSupplies(['bread']),'Supply order failed')
  stepUntil(()=>truck.visible)
  check(!fog.visible,'Cargo beams visible through closed ramp')
  const wheel=truck.getObjectByName('deliveryWheel')
  const before=wheel.rotation.x
  stepUntil(deliveryVisible)
  check(wheel.rotation.x!==before,'Wheels did not turn')
  check(truck.getObjectByName('cabGlass').material.opacity<.25,'Fog fade hid the driver')
  check(truckOverlap(0,0,0,0,-4.18)&&!truckOverlap(0,0,0,0,-4.65),'Front bumper collision')
  check(truckOverlap(0,0,Math.PI/2,-3.16,1.29)&&!truckOverlap(0,0,Math.PI/2,-3.9,1.33),'Mirror clearance')
  const verifyParked=()=>{
   check(fog.visible&&fog.children.length===2&&fog.position.distanceTo(truck.position)<.001,'Missing cargo light volumes')
   for(const beam of fog.children){
    check(beam.scale.x<.99&&Math.abs(beam.position.z)+beam.scale.z<1.94,'Haze extends through the cargo walls')
    check(Math.abs(beam.material.uniforms.strength.value-.14)<.001,'Unexpected volumetric brightness')
   }
   const lamps=truck.children.filter(node=>node.name==='cargoDownlight')
   check(lamps.length===2,'Expected two cargo lamps')
   for(const lamp of lamps){
    const radius=lamp.distance*Math.sin(lamp.angle)
    check(radius<.99&&Math.abs(lamp.position.z)+radius<1.94&&lamp.position.y-lamp.distance>=.70,'Light can escape the box')
    check(lamp.target.parent===truck&&lamp.target.position.z===lamp.position.z,'Lamp target not attached to truck')
   }
   truck.updateMatrixWorld(true)
   const {Vector3,Raycaster}=review
   const down=new Vector3(0,-1,0)
   for(const [x,z,top] of [[-.44,-2.57,.852],[.44,-2.57,.852],[-.44,-2.96,.5885],[.44,-2.96,.5885]]){
    const ray=new Raycaster(truck.localToWorld(new Vector3(x,1.14,z)),down,0,.7)
    const surface=ray.intersectObjects(truck.children.filter(o=>o.name!=='deliveryDriver'),true)[0]
    check(surface&&Math.abs(truck.worldToLocal(surface.point).y-top)<.005,'Seat or footwell obstructed')
   }
   check(blocked(deliveryX+4.12,deliveryZ),'Walked through the nose')
   check(blocked(deliveryX,deliveryZ+1.04),'Walked through the box')
   for(const z of [0,1.9,2.4,3.8]){
    check(!blocked(deliveryX-z,deliveryZ)&&deliveryGround(deliveryX-z,deliveryZ)>0,'Ramp or cargo aisle blocked')
   }
  }
  verifyParked()
  restoreDelivery(deliverySnapshot())
  verifyParked()
  const boxes=looseItems().filter(item=>item.kind==='supplyBox')
  check(boxes.length===1,'Missing or duplicated cargo after restore')
  check(orderSupplies(['bread']),'Follow-up delivery failed')
  stepUntil(()=>scene.getObjectByName('waitingDeliveryTruck').visible)
  removeLoose(looseId(boxes[0]))
  stepUntil(()=>!deliveryVisible())
  const ramp=truck.getObjectByName('deliveryRamp')
  stepUntil(()=>ramp.rotation.x<=-Math.PI/2+.001)
  check(!fog.visible,'Haze remained after closing')
  stepUntil(()=>scene.getObjectByName('departingDeliveryTruck').visible)
  stepUntil(deliveryVisible)
  check(looseItems().filter(item=>item.kind==='supplyBox').length===1,'Second delivery lost cargo')
 })
 assert.deepEqual(errors,[])
 console.log('Truck branding, glazing, wheels, rotated collision, unloading, save restoration and departure passed')
}finally{await browser.close()}
