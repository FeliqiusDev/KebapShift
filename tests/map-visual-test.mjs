import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'

const app=await build({stdin:{resolveDir:process.cwd()+'/src',contents:`
 import './main'
 import {Vector3,Raycaster} from 'three'
 import {scene} from './art'
 import {ceiling,loaves,panels} from './environment'
 import {player,doors} from './world'
 import {lightingSnapshot,restoreLight} from './service'
 import {trafficFrame} from './traffic'
 import {cook,tick,kitchenBusy} from './cooking'
 import {apply,snapshot} from './save'
 import {equipped,looseItems} from './inventory'
 window.mapTest={Vector3,Raycaster,scene,ceiling,loaves,panels,player,doors,lightingSnapshot,restoreLight,trafficFrame,cook,tick,kitchenBusy,apply,snapshot,equipped,looseItems}
`},bundle:true,write:false})
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1366,height:840},hasTouch:true})
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 page.on('console',message=>{if(message.text().includes('THREE.WebGLProgram: Shader Error'))errors.push(message.text())})
 await page.route('http://localhost:5173/',route=>route.fulfill({
  contentType:'text/html',body:readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,'')
 }))
 await page.goto('http://localhost:5173/')
 await page.addScriptTag({content:app.outputFiles[0].text})
 await page.locator('#skip').tap()
 await page.waitForFunction(()=>document.querySelector('main').hidden)
 await page.evaluate(()=>{
  const raf=window.requestAnimationFrame.bind(window),time=performance.now()
  window.requestAnimationFrame=callback=>raf(()=>callback(time))
  window.renderMap=()=>new Promise(resolve=>raf(()=>raf(resolve)))
  window.addEventListener('mousemove',event=>event.stopPropagation(),true)
  document.getElementById('mobileControls').style.display='none'
 })
 const lighting=await page.evaluate(()=>{
  const {ceiling,lightingSnapshot,restoreLight}=mapTest
  const initial=lightingSnapshot()
  const tube=ceiling.filter(lamp=>lamp.name==='tubeDownlight'),pendants=ceiling.filter(lamp=>lamp.name==='pendantDownlight')
  const downward=ceiling.every(lamp=>lamp.isSpotLight&&lamp.target.position.y===0&&
   lamp.target.position.x===lamp.position.x&&lamp.target.position.z===lamp.position.z&&lamp.penumbra>0)
  const tubesOverTables=tube.filter(lamp=>lamp.position.z < -5.8&&lamp.position.x < 3)
  restoreLight(true,{...initial,brightness:50,breakers:[true,true,false,true]})
  const zoned=ceiling.every(lamp=>lamp.intensity===(lamp.userData.zone===2?0:lamp.userData.power*.5))
  restoreLight(true,{...initial,breakers:[true,true,true,false]})
  const off=ceiling.every(lamp=>lamp.intensity===0)
  restoreLight(true,initial)
  return {tube:tube.length,pendants:pendants.length,downward,overTables:tubesOverTables.length,zoned,off}
 })
 assert.deepEqual(lighting,{tube:10,pendants:2,downward:true,overTables:0,zoned:true,off:true})

 const traffic=await page.evaluate(()=>{
  const {scene,trafficFrame}=mapTest
  const cars=scene.children.filter(object=>object.name==='streetCar')
  const before=cars.every(car=>!car.visible),random=Math.random
  try{Math.random=()=>.1;trafficFrame(15.1)}finally{Math.random=random}
  const start=cars.map(car=>({x:car.position.x,z:car.position.z,visible:car.visible}))
  trafficFrame(2.85)
  return cars.map((car,i)=>({before,start:start[i],moving:Math.abs(car.position.x)<10}))
 })
 assert.deepEqual(traffic,[
  {before:true,start:{x:28,z:-15.35,visible:true},moving:true},
  {before:true,start:{x:-28,z:-12.65,visible:true},moving:true}
 ])
 await page.evaluate(()=>{
  Object.assign(mapTest.player,{x:-.25,z:-3.52,y:0,eye:1.55,yaw:0,pitch:-.02})
  return renderMap()
 })
 await page.screenshot({path:'map-light-and-traffic-review.jpg'})
 await page.evaluate(()=>mapTest.trafficFrame(5))
 assert.ok(await page.evaluate(()=>mapTest.scene.children.filter(object=>object.name==='streetCar').every(car=>!car.visible)))
 assert.equal(await page.evaluate(()=>mapTest.scene.children.filter(object=>object.name==='streetFog').length),2)

 const fridge=await page.evaluate(()=>{
  const {panels,doors,loaves}=mapTest
  const leaf=panels[doors.findIndex(door=>door.id==='drinks')]
  const brackets=leaf.children.filter(object=>Math.abs(object.position.x-.315)<.001&&Math.abs(Math.abs(object.position.y)-.225)<.001)
  return {handle:!!leaf.getObjectByName('doorLever'),brackets:brackets.length,breadGeometry:loaves[0][0].children[0].geometry.attributes.uv.count}
 })
 assert.equal(fridge.handle,true)
 assert.equal(fridge.brackets,0)
 assert.ok(fridge.breadGeometry>200)
 const toast=await page.evaluate(()=>{
  const {cook,tick,equipped}=mapTest
  cook('bread0',true)
  const raw=equipped()?.model.children[0].children[0]
  cook('grill0',true);cook('grill0',true);tick(15.6)
  cook('grill0',true);tick(.5);cook('grill0',true)
  const cooked=equipped(),model=cooked?.model.children[0]
  return {kind:cooked?.kind,sameGeometry:raw.geometry===model?.children[0].geometry,
   browning:raw.material.color.getHex()!==model?.children[0].material.color.getHex(),marks:cooked?.model.children[1]?.visible}
 })
 assert.deepEqual(toast,{kind:'toast',sameGeometry:true,browning:true,marks:true})

 await page.evaluate(()=>{
  const state=mapTest.snapshot()
  state.kitchen.inventory.slots=[{kind:'paper',variant:0},null,null]
  state.kitchen.inventory.active=0
  state.kitchen.inventory.world=[{
   id:'testBread',item:{kind:'meal',variant:0,recipe:{base:'plate',onPlate:true,wrapped:false,contents:[0,1,2,3,4,5,5,6,7,8,9]}},
   p:[-.69,1.008,.48],r:[0,0,0],v:[0,0,0],drawer:-1,fall:false,settled:true
  }]
  state.kitchen.boardSlots=['testBread'];mapTest.apply(state)
  Object.assign(mapTest.player,{x:-.69,z:1.05,y:0,eye:1.55,yaw:0,pitch:-.70})
  return renderMap()
 })
 await page.screenshot({path:'map-flatbread-review.jpg'})
 assert.match(await page.evaluate(()=>mapTest.cook('board',true)),/einwickeln/)
 assert.equal(await page.evaluate(()=>mapTest.kitchenBusy()),true)
 await page.evaluate(()=>{mapTest.tick(1.6);return renderMap()})
 const coverage=await page.evaluate(()=>{
  const {Vector3,Raycaster,kitchenBusy,looseItems}=mapTest
  const meal=looseItems().find(item=>item.kind==='meal'),dish=meal.model
  const wrapper=dish.children.at(-1),lid=dish.children.at(-2)
  dish.updateWorldMatrix(true,true)
  const up=new Vector3(0,1,0).transformDirection(lid.matrixWorld)
  const ray=new Raycaster(),point=new Vector3()
  let tested=0,uncovered=0
  for(const mesh of lid.children){
   const positions=mesh.geometry.attributes.position
   for(let i=0;i<positions.count;i++){
    point.fromBufferAttribute(positions,i)
    if(point.y<0||point.z>.045)continue
    mesh.localToWorld(point);tested++
    ray.set(point.clone().addScaledVector(up,.04),up.clone().negate())
    if(!ray.intersectObject(wrapper,true).some(hit=>hit.distance<.0398))uncovered++
   }
  }
  return {busy:kitchenBusy(),wrapped:meal.recipe.wrapped,tested,uncovered}
 })
 assert.ok(coverage.tested>100)
 assert.deepEqual({busy:coverage.busy,wrapped:coverage.wrapped,uncovered:coverage.uncovered},{busy:false,wrapped:true,uncovered:0})
 await page.evaluate(()=>{
  Object.assign(mapTest.player,{x:-1.07,z:.78,y:0,eye:1.55,yaw:-.89,pitch:-.90})
  return renderMap()
 })
 await page.screenshot({path:'map-wrapped-flatbread-review.jpg'})
 assert.deepEqual(errors,[])
 console.log('Map: directional lighting and switches, both traffic lanes, fridge handle and flatbread wrap coverage passed')
}finally{await browser.close()}
