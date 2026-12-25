import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'

const app=await build({stdin:{resolveDir:process.cwd()+'/src',contents:`
 import './main'
 import {Vector3,Raycaster} from 'three'
 import {scene} from './art'
 import {ceiling,tubes,loaves,panels,ventRotor,wasteLayers,spit,spitHeating} from './environment'
 import {player,doors,interact,step} from './world'
 import {lightingSnapshot,restoreLight} from './service'
 import {trafficFrame} from './traffic'
 import {pedestrianFrame} from './pedestrians'
 import {street} from './layout'
 import {cook,tick,kitchenBusy} from './cooking'
 import {apply,snapshot} from './save'
 import {equipped,looseItems} from './inventory'
 const beamFace=beam=>{
  const {crossSection,sourceHalf,sourceOffset}=beam.material.uniforms
  const radius=beam.scale.x/crossSection.value.x
  return {width:sourceHalf.value.x*2*radius,depth:sourceHalf.value.y*2*radius,spacing:sourceOffset.value*2*radius}
 }
 window.mapTest={Vector3,Raycaster,scene,ceiling,tubes,beamFace,loaves,panels,player,doors,interact,step,lightingSnapshot,restoreLight,trafficFrame,pedestrianFrame,street,cook,tick,kitchenBusy,apply,snapshot,equipped,looseItems,ventRotor,wasteLayers,spit,spitHeating}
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
 const spitPower=await page.evaluate(async()=>{
  const {apply,snapshot,cook,equipped,spit,spitHeating,lightingSnapshot,restoreLight,ceiling}=mapTest
  const initial=snapshot(),state=structuredClone(initial)
  state.kitchen.inventory.slots=[{kind:'tool',variant:0},null,null]
  state.kitchen.inventory.active=0
  apply(state)
  const lighting=lightingSnapshot(),meat=state.kitchen.meatRemaining
  const frame=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  const blocked=[]
  for(const breakers of [[true,false,true,true],[true,true,true,false]]){
   restoreLight(true,{...lighting,breakers})
   const rotation=spit.rotation.y
   const hint=cook('spit',true)
   await frame()
   blocked.push(hint==='Dönerspieß ohne Strom'&&equipped()?.kind==='tool'&&snapshot().kitchen.meatRemaining===meat&&
    spit.rotation.y===rotation&&!spitHeating.visible)
  }
  restoreLight(true,{...lighting,power:[true,false,true]})
  const rotation=spit.rotation.y
  cook('spit',true)
  await frame()
  const restored=equipped()?.kind==='meat'&&snapshot().kitchen.meatRemaining===meat-1&&
   spit.rotation.y!==rotation&&spitHeating.visible&&ceiling.every(lamp=>lamp.userData.zone!==1||lamp.intensity===0)
  apply(initial)
  return {blocked,restored}
 })
 assert.deepEqual(spitPower,{blocked:[true,true],restored:true})
 const fanAngle=await page.evaluate(()=>mapTest.ventRotor.rotation.z)
 await page.waitForFunction(angle=>mapTest.ventRotor.rotation.z>angle,fanAngle)
 await page.evaluate(()=>{
  const raf=window.requestAnimationFrame.bind(window),time=performance.now()
  window.requestAnimationFrame=callback=>raf(()=>callback(time))
  window.renderMap=()=>new Promise(resolve=>raf(()=>raf(resolve)))
  window.addEventListener('mousemove',event=>event.stopPropagation(),true)
  document.getElementById('mobileControls').style.display='none'
 })
 assert.deepEqual(await page.evaluate(()=>{
  const {player,doors,interact,step}=mapTest
  const door=doors.find(door=>door.id==='back')
  Object.assign(player,{x:0,z:6})
  const initial={...door}
  door.open=true;door.t=1
  const close=interact('back')
  const duringHandle=interact('back')
  step(.10,0,0,false,false)
  step(.10,0,0,false,false)
  const midSwing=door.t>0&&door.t<1
  const duringSwing=interact('back')
  for(let i=0;i<8;i++)step(.10,0,0,false,false)
  const reopen=door.t===0&&interact('back')
  Object.assign(door,initial)
  return {close,duringHandle,midSwing,duringSwing,reopen}
 }),{close:true,duringHandle:false,midSwing:true,duringSwing:false,reopen:true})
 const lighting=await page.evaluate(()=>{
  const {ceiling,tubes,beamFace,lightingSnapshot,restoreLight}=mapTest
  const initial=lightingSnapshot()
  const tube=ceiling.filter(lamp=>lamp.name==='tubeDownlight'),pendants=ceiling.filter(lamp=>lamp.name==='pendantDownlight')
  const downward=ceiling.every(lamp=>lamp.isSpotLight&&lamp.target.position.y===0&&
   lamp.target.position.x===lamp.position.x&&lamp.target.position.z===lamp.position.z&&lamp.penumbra>0)
  const tubesOverTables=tube.filter(lamp=>lamp.position.z < -5.8&&lamp.position.x < 3)
  const tubeFaces=tube.every(lamp=>{
   const sources=tubes.filter(m=>Math.abs(m.position.x-lamp.position.x)<.001&&Math.abs(m.position.z-lamp.position.z)<.1)
   const {width,depth,spacing}=beamFace(lamp.userData.beam)
   return sources.length===2&&sources.every(m=>Math.abs(m.scale.x-width)<.001&&Math.abs(m.scale.z-depth)<.001&&
    Math.abs(m.position.y-m.scale.y/2-lamp.position.y)<.001)&&Math.abs(Math.abs(sources[0].position.z-sources[1].position.z)-spacing)<.001
  })
  const roundUnchanged=pendants.every(lamp=>beamFace(lamp.userData.beam).width===0)
  restoreLight(true,{...initial,brightness:50,breakers:[true,true,false,true]})
  const zoned=ceiling.every(lamp=>lamp.intensity===(lamp.userData.zone===2?0:lamp.userData.power*.5)&&
   lamp.userData.beam.visible===(lamp.userData.zone!==2)&&lamp.userData.beam.material.uniforms.tint.value===lamp.color)
  restoreLight(true,{...initial,brightness:10})
  const clampedLow=lightingSnapshot().brightness===50
  restoreLight(true,{...initial,brightness:160})
  const clampedHigh=lightingSnapshot().brightness===150
  restoreLight(true,{...initial,breakers:[true,true,true,false]})
  const off=ceiling.every(lamp=>lamp.intensity===0&&!lamp.userData.beam.visible)
  restoreLight(true,initial)
  return {tube:tube.length,pendants:pendants.length,downward,overTables:tubesOverTables.length,zoned,off,tubeFaces,roundUnchanged,clampedLow,clampedHigh}
 })
 assert.deepEqual(lighting,{tube:10,pendants:2,downward:true,overTables:0,zoned:true,off:true,tubeFaces:true,roundUnchanged:true,clampedLow:true,clampedHigh:true})
 for(const [name,xs,direction] of [['yardDownlight',[-2.08,1.6,5],1],['facadeDownlight',[-4,0,4.78],-1]]){
  const lamps=await page.evaluate(({name,direction})=>mapTest.scene.children.filter(lamp=>lamp.name===name).map(lamp=>({
   x:lamp.position.x,
   lit:lamp.intensity>0&&lamp.userData.beam.visible&&lamp.target.position.y===0&&
    Math.abs(mapTest.beamFace(lamp.userData.beam).width-.53)<.001&&Math.abs(mapTest.beamFace(lamp.userData.beam).depth-.18)<.001&&
    (lamp.target.position.z-lamp.position.z)*direction>0&&
    lamp.userData.beam.position.distanceTo(lamp.position.clone().lerp(lamp.target.position,.5))<.001
  })),{name,direction})
  assert.deepEqual(lamps,xs.map(x=>({x,lit:true})))
 }
 await page.evaluate(()=>{
  Object.assign(mapTest.player,{x:1.55,z:13,y:0,eye:1.67,yaw:0,pitch:.055})
  return renderMap()
 })
 await page.screenshot({path:'map-yard-lights-review.jpg'})
 await page.evaluate(()=>{
  Object.assign(mapTest.player,{x:-2.7,z:6.9,y:0,eye:1.55,yaw:-.58,pitch:.16})
  return renderMap()
 })
 await page.screenshot({path:'map-tube-lights-review.jpg'})

 const traffic=await page.evaluate(()=>{
  const {scene,trafficFrame,street,beamFace,Vector3}=mapTest
  const cars=scene.children.filter(object=>object.name==='streetCar')
  const before=cars.every(car=>!car.visible),random=Math.random
  let draws=0
  try{Math.random=()=>draws++===0?.9:.1;trafficFrame(15.1)}finally{Math.random=random}
  const start=cars.map(car=>({x:car.position.x,z:car.position.z,hiddenByFog:Math.abs(car.position.x)>street.fogEnd&&!car.userData.beams.visible}))
  trafficFrame(4.65)
  return cars.map((car,i)=>{
   const beams=car.userData.beams
   const head=car.getObjectByName('headlight'),tail=car.getObjectByName('taillight')
   const fitted=beams.children.every(beam=>{
    const front=beam.name==='headlightVolume'
    const {width,depth}=beamFace(beam)
    const origin=new Vector3(0,beam.scale.y/2,0).applyQuaternion(beam.quaternion).add(beam.position)
    return car.children.some(lens=>lens.isMesh&&Math.abs(lens.scale.y-width)<.001&&Math.abs(lens.scale.z-depth)<.001&&
     Math.abs(lens.position.x+(front?1:-1)*lens.scale.x/2-origin.x)<.001&&
     Math.abs(lens.position.y-origin.y)<.001&&Math.abs(lens.position.z-origin.z)<.001)
   })
   const lit=beams.visible&&beams.position.equals(car.position)&&beams.quaternion.equals(car.quaternion)&&
    head.intensity>0&&tail.intensity>0&&head.target.position.x>head.position.x&&tail.target.position.x<tail.position.x&&
    beams.children.filter(beam=>beam.name==='headlightVolume').length===2&&beams.children.filter(beam=>beam.name==='taillightVolume').length===2
   return {before,start:start[i],moving:Math.abs(car.position.x)<10,lit,fitted}
  })
 })
 assert.deepEqual(traffic,[
  {before:true,start:{x:45,z:-15.35,hiddenByFog:true},moving:true,lit:true,fitted:true},
  {before:true,start:{x:-45,z:-12.65,hiddenByFog:true},moving:true,lit:true,fitted:true}
 ])
 await page.evaluate(()=>{
  Object.assign(mapTest.player,{x:-.25,z:-3.52,y:0,eye:1.55,yaw:0,pitch:-.02})
  return renderMap()
 })
 await page.screenshot({path:'map-light-and-traffic-review.jpg'})
 await page.evaluate(()=>mapTest.trafficFrame(6.3))
 assert.ok(await page.evaluate(()=>mapTest.scene.children.filter(object=>object.name==='streetCar').every(car=>!car.visible&&!car.userData.beams.visible&&Math.abs(car.position.x)>mapTest.street.fogEnd)))
 assert.equal(await page.evaluate(()=>mapTest.scene.children.filter(object=>object.name==='streetFog').length),2)

 const pedestrians=await page.evaluate(()=>{
  const {scene,pedestrianFrame,street}=mapTest
  const visible=()=>scene.children.filter(object=>object.name==='sidewalkPedestrian'&&object.visible)
  const before=visible().length
  const random=Math.random
  try{
   Math.random=()=>.1
   pedestrianFrame(21)
   const starts=visible().map(walker=>({walker,x:walker.position.x,z:walker.position.z})).sort((a,b)=>a.x-b.x)
   for(let i=0;i<99;i++)pedestrianFrame(.09)
   return {before,count:visible().length,paths:starts.map(({walker,x,z})=>({
    start:Math.abs(x)>=11&&Math.abs(x)<=16,
    alongShop:z>street.sidewalkZ,
    straight:walker.position.z===z&&walker.rotation.y===-Math.sign(x)*Math.PI/2&&walker.getObjectByName('head').rotation.y===0,
    crossed:Math.sign(walker.position.x)!==Math.sign(x)
   }))}
  }finally{Math.random=random}
 })
 assert.deepEqual(pedestrians,{before:0,count:2,paths:[
  {start:true,alongShop:true,straight:true,crossed:true},
  {start:true,alongShop:false,straight:true,crossed:true}
 ]})
 await page.evaluate(()=>renderMap())
 await page.screenshot({path:'map-pedestrians-review.jpg'})

 const fridge=await page.evaluate(()=>{
  const {panels,doors,loaves}=mapTest
  const fridges=['drinks','cold'].map(id=>{
   const leaf=panels[doors.findIndex(door=>door.id===id)]
   const brackets=leaf.children.filter(object=>Math.abs(object.position.x-.315)<.001&&Math.abs(Math.abs(object.position.y)-.225)<.001)
   return {id,handle:!!leaf.getObjectByName('doorLever'),brackets:brackets.length}
  })
  return {fridges,breadGeometry:loaves[0][0].children[0].geometry.attributes.uv.count}
 })
 assert.deepEqual(fridge.fridges,[{id:'drinks',handle:true,brackets:0},{id:'cold',handle:true,brackets:0}])
 assert.ok(fridge.breadGeometry>200)
 const pans=await page.evaluate(()=>{
  const {cook,snapshot,apply,equipped}=mapTest
  const original=snapshot(),results=[]
  for(let type=0;type<6;type++){
   for(const kind of ['sliced','portion']){
    const state=structuredClone(original)
    state.kitchen.panTypes=[-1,type,-1,-1,-1,-1]
    state.kitchen.veg=[0,2,0,0,0,0]
    state.kitchen.inventory.slots=[{kind,variant:type},null,null]
    state.kitchen.inventory.active=0
    apply(state)
    const rejected=cook('food3',true)==='Diese Zutat hat bereits ein Fach'&&equipped()?.variant===type&&snapshot().kitchen.veg[3]===0
    cook('food1',true)
    const refilled=!equipped()&&snapshot().kitchen.veg[1]===(kind==='portion'?3:4)
    results.push(rejected&&refilled)
   }
  }
  const old=structuredClone(original)
  old.kitchen.panTypes=[-1,0,-1,-1,-1,-1]
  old.kitchen.veg=[0,6,0,0,0,0]
  old.kitchen.inventory.slots=[{kind:'tongs',variant:0,tongLoaded:true},null,null]
  old.kitchen.inventory.active=0
  apply(old)
  const recovered=equipped()?.kind==='portion'&&snapshot().kitchen.panTypes.filter(type=>type===0).length===1
  apply(original)
  return {results,recovered}
 })
 assert.deepEqual(pans,{results:Array(12).fill(true),recovered:true})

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
 const waste=await page.evaluate(()=>{
  const {cook,snapshot,apply,wasteLayers,equipped}=mapTest
  const old=snapshot()
  old.kitchen.wasteCounts=[1,2]
  apply(old)
  const migrated=snapshot().kitchen.wasteCounts
  cook('trash2',true)
  const saved=snapshot()
  apply(saved)
  return {migrated,counts:saved.kitchen.wasteCounts,visible:wasteLayers[2].filter(layer=>layer.visible).length,used:!equipped()}
 })
 assert.deepEqual(waste,{migrated:[1,2,0],counts:[1,2,1],visible:1,used:true})
 await page.evaluate(()=>{
  Object.assign(mapTest.player,{x:-.73,z:1.32,y:0,eye:1.55,yaw:Math.PI,pitch:-.37})
  return renderMap()
 })
 await page.screenshot({path:'map-prep-bin-review.jpg'})
 await page.evaluate(()=>{
  Object.assign(mapTest.player,{x:-3.70,z:5.5,y:0,eye:1.65,yaw:1.93,pitch:.19})
  return renderMap()
 })
 await page.screenshot({path:'map-staff-vent-review.jpg'})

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
 console.log('Map: light beams and switches, exterior fixtures, ventilation, bin migration and disposal, traffic, fridge and bread passed')
}finally{await browser.close()}
