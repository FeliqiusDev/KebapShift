import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'

const app=await build({stdin:{resolveDir:process.cwd()+'/src',contents:`
 import './main'
 import {Vector3,Raycaster,PerspectiveCamera} from 'three'
 import {scene} from './art'
 import {ceiling,tubes,loaves,panels,ventRotor,wasteLayers,spit,spitHeating} from './environment'
 import {player,doors,interact,step,blocked} from './world'
 import {lightingSnapshot,restoreLight,aim,use,hoverInfo} from './service'
 import {trafficFrame} from './traffic'
 import {pedestrianFrame} from './pedestrians'
 import {yardRegularFrame,yardOilSnapshot} from './yard-regular'
 import {crowdSnapshot,guestOrdering} from './customer'
 import {guestOilFrame} from './guest-oil'
 import {clockMinutes,setClockMinutes} from './day'
 import {street} from './layout'
 import {cook,tick,kitchenBusy} from './cooking'
 import {apply,snapshot} from './save'
 import {equipped,looseItems} from './inventory'
 const beamFace=beam=>{
  const {crossSection,sourceHalf,sourceOffset}=beam.material.uniforms
  const radius=beam.scale.x/crossSection.value.x
  return {width:sourceHalf.value.x*2*radius,depth:sourceHalf.value.y*2*radius,spacing:sourceOffset.value*2*radius}
 }
 const useAt=(origin,target,act=true)=>{
  const camera=new PerspectiveCamera()
  camera.position.set(...origin);camera.lookAt(...target);camera.updateMatrixWorld(true)
  Object.assign(player,{x:origin[0],z:origin[2],y:0,eye:origin[1]})
  const label=aim(camera),info=hoverInfo()
  if(act)use()
  return {label,info}
 }
 window.mapTest={Vector3,Raycaster,scene,ceiling,tubes,beamFace,loaves,panels,player,doors,interact,step,blocked,lightingSnapshot,restoreLight,trafficFrame,pedestrianFrame,yardRegularFrame,yardOilSnapshot,useAt,clockMinutes,setClockMinutes,street,cook,tick,kitchenBusy,apply,snapshot,equipped,looseItems,ventRotor,wasteLayers,spit,spitHeating,crowdSnapshot,guestOrdering,guestOilFrame}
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
 const previousClock=await page.evaluate(()=>{
  const {scene,Vector3,player,blocked,clockMinutes,setClockMinutes,yardRegularFrame}=mapTest
  const regular=scene.getObjectByName('yardRegular')
  const polo=regular.getObjectByName('yardPolo')
  const customer=scene.children.find(object=>object.name==='Gast'&&object.scale.y===1)
  if(!polo||!regular.getObjectByName('yardPoloCollar')||!regular.getObjectByName('slickBlondWave')||
   !blocked(regular.position.x,regular.position.z))throw Error('Missing yard character outfit, hair or collision')
  if(!customer||regular.scale.y!==customer.scale.y)throw Error('Yard character has a different scale from customers')
  if(regular.position.x<=5||regular.position.z<=15)throw Error('Yard character is away from the back corner')
  const before=regular.rotation.y
  yardRegularFrame(.4)
  if(before===regular.rotation.y||Math.cos(regular.rotation.y)>=0)throw Error('Yard character is static or faces the fence')
  const drop=scene.getObjectByName('yardOilDrop'),puddle=scene.getObjectByName('yardOilPuddle'),splash=scene.getObjectByName('yardOilSplash')
  const advance=predicate=>{for(let i=0;i<1200&&!predicate();i++)yardRegularFrame(.025);if(!predicate())throw Error('Yard effect missing')}
  advance(()=>drop.visible)
  const startHeight=drop.position.y
  yardRegularFrame(.2)
  if(!(drop.position.y<startHeight&&drop.position.y>0))throw Error('Oil drop is not falling')
  advance(()=>puddle.visible&&splash.count>0)
  yardRegularFrame(.15)
  const eye=1.39,x=3.67,z=13.53
  const direction=new Vector3(regular.position.x-x,1.05-eye,regular.position.z-z)
  Object.assign(player,{x,z,y:0,eye,yaw:Math.atan2(-direction.x,-direction.z),pitch:Math.atan2(direction.y,Math.hypot(direction.x,direction.z)),vx:0,vz:0})
  const previous=clockMinutes();setClockMinutes(780)
  return previous
 })
 await page.evaluate(()=>renderMap())
 await page.screenshot({path:'map-yard-oil-review.jpg'})
 await page.evaluate(()=>{
  const {scene,Vector3,yardRegularFrame}=mapTest
  const regular=scene.getObjectByName('yardRegular'),head=regular.getObjectByName('head')
  const cigarette=regular.getObjectByName('yardCigarette')
  const lip=()=>head.localToWorld(new Vector3(.029,-.094,.177))
  const distance=()=>lip().distanceTo(cigarette.getWorldPosition(new Vector3()))
  for(let i=0;i<1200&&(!cigarette.visible||distance()>.115);i++)yardRegularFrame(.025)
  if(!cigarette.visible||distance()>.115)throw Error('Cigarette never reaches the face')
  const smoke=scene.children.filter(object=>object.name==='yardSmoke')
  for(let i=0;i<120&&!smoke.some(puff=>puff.visible);i++)yardRegularFrame(.025)
  if(!smoke.some(puff=>puff.visible))throw Error('Smoking produces no smoke')
  return renderMap()
 })
 await page.screenshot({path:'map-yard-smoke-review.jpg'})
 await page.evaluate(()=>{
  const {scene,Vector3,player}=mapTest
  const regular=scene.getObjectByName('yardRegular')
  const x=4.34,z=14.44,eye=1.59,direction=new Vector3(regular.position.x-x,1.54-eye,regular.position.z-z)
  Object.assign(player,{x,z,y:0,eye,yaw:Math.atan2(-direction.x,-direction.z),pitch:Math.atan2(direction.y,Math.hypot(direction.x,direction.z)),vx:0,vz:0})
  return renderMap()
 })
 await page.screenshot({path:'map-yard-portrait-review.jpg'})
 assert.equal(await page.locator('#itemInfo').textContent(),'T')
 await page.evaluate(()=>{mapTest.player.yaw+=Math.PI/2;return renderMap()})
 assert.notEqual(await page.locator('#itemInfo').textContent(),'T')
 await page.evaluate(()=>{
  const {scene,Vector3,yardRegularFrame}=mapTest
  const head=scene.getObjectByName('yardRegular').getObjectByName('head')
  const cigarette=scene.getObjectByName('yardCigarette')
  const ember=scene.getObjectByName('yardEmber')
  const distance=()=>head.localToWorld(new Vector3(.029,-.094,.177)).distanceTo(cigarette.getWorldPosition(new Vector3()))
  const step=()=>{
   yardRegularFrame(.05)
   if(!cigarette.visible||!cigarette.parent)throw Error('T dropped his cigarette between puffs')
  }
  for(let i=0;i<100&&distance()<.28;i++)step()
  if(distance()<.28)throw Error('The cigarette did not return to the idle pose')
  const wisps=scene.children.filter(object=>object.name==='yardCigaretteWisp')
  for(let i=0;i<30&&!wisps.some(wisp=>wisp.visible);i++)step()
  if(!wisps.some(wisp=>wisp.visible))throw Error('No smoke from the resting cigarette')
  const idleGlow=ember.material.color.g
  let rest=0
  while(distance()>.115&&rest<15){step();rest+=.05}
  if(distance()>.115||rest<6.5)throw Error('Unexpected delay between smoke breaks')
  for(let i=0;i<24&&ember.material.color.g<=idleGlow+.1;i++)step()
  if(ember.material.color.g<=idleGlow+.1)throw Error('The ember does not brighten during the draw')
 })
 await page.evaluate(minute=>mapTest.setClockMinutes(minute),previousClock)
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
 await page.evaluate(async()=>{
  const {scene,apply,snapshot,useAt,equipped,tick,cook,kitchenBusy,yardRegularFrame,yardOilSnapshot}=mapTest
  const initial=snapshot(),state=structuredClone(initial),fridge=state.doors.find(door=>door.id==='cold')
  state.kitchen.inventory.slots=[null,null,null]
  state.kitchen.inventory.active=0
  fridge.open=false;fridge.t=0
  apply(state);await renderMap()
  const hidden=scene.getObjectByName('hiddenSauceBottle')
  const bottle=[hidden.position.x,hidden.position.y+.10,hidden.position.z]
  if(useAt([-4.1,1.52,5.25],bottle,false).info==='???')throw Error('Mystery bottle is reachable through closed fridge')
  fridge.open=true;fridge.t=1
  apply(state);await renderMap()
  const shelf=useAt([-4.1,1.52,5.25],bottle)
  if(shelf.info!=='???'||equipped()?.label!=='???'||hidden.visible)throw Error('Mystery bottle could not be collected from top shelf')
  function waitForPuddle(){
   for(let i=0;i<650&&!yardOilSnapshot();i++)yardRegularFrame(.025)
   const oil=yardOilSnapshot()
   if(!oil)throw Error('Missing collectible puddle')
   return oil
  }
  const first=waitForPuddle()
  const action=useAt([first.x-.65,1.58,first.z-.65],[first.x,0,first.z])
  if(action.label!=='Pfütze aufschaben'||!kitchenBusy()||equipped()?.label!=='Gelbe Soße'||equipped()?.servings!==1||yardOilSnapshot())throw Error('Scrape did not transfer one portion')
  tick(.7);await renderMap()
  const rig=scene.getObjectByName('servingHand')
  if(!rig||rig.getObjectByName('cap').rotation.z<1)throw Error('Bottle cap did not open')
  tick(1)
  if(cook('yardOil',true)||equipped()?.servings!==1)throw Error('Puddle could be collected twice')
  const filled=snapshot();apply(filled)
  if(equipped()?.label!=='Gelbe Soße'||equipped()?.servings!==1||hidden.visible)throw Error('Bottle and refill were not restored')
  filled.kitchen.inventory.slots[0].servings=10;apply(filled)
  waitForPuddle()
  if(cook('yardOil',true)!=='Flasche voll'||!yardOilSnapshot())throw Error('Full bottle consumed puddle')
  if(cook('tap',true)!=='Flasche ausleeren'||equipped()?.label!=='???'||equipped()?.servings!==0)throw Error('Empty bottle name did not reset')
  apply(initial)
 })
 const beforeYellowOrder=await page.evaluate(()=>{
  const {scene,apply,snapshot,cook,tick,equipped,looseItems,crowdSnapshot,guestOrdering,guestOilFrame}=mapTest
  const initial=snapshot(),state=structuredClone(initial),k=state.kitchen
  state.day.minute=720;state.day.open=true;state.day.openingWait=0
  state.orders.index=0;state.orders.cancelled=[];delete state.orders.timeLeft
  k.pass=null;k.drinkPass=null;k.dirtyPass=null;k.submitted=false;k.diners=[]
  k.papers=4;k.mysteryBottleTaken=true;k.sauces[0]=10
  k.sauceSlots=[0,1,2];k.utensils[6]=true
  k.inventory.slots=[{kind:'mysteryBottle',variant:0,servings:1},null,null];k.inventory.active=0
  k.inventory.world=[{id:'yellow-board',item:{kind:'meal',variant:0,recipe:{base:'plate',onPlate:true,wrapped:false,contents:[0,1,5]}},
   p:[-.69,.993,.48],r:[0,0,0],v:[0,0,0],drawer:-1,fall:false}]
  k.boardSlots=['yellow-board']
  apply(state)
  if(cook('board',true)!=='Gelbe Soße auflegen'||equipped()?.label!=='???')throw Error('Yellow sauce did not use one serving')
  let dish=looseItems().find(item=>item.recipe?.yellowSauce)
  if(!dish?.model.getObjectByName('yellowSauceLayer')||dish.recipe.contents.join(',')!=='0,1,5')throw Error('Yellow sauce changed the required ingredients')
  apply(snapshot())
  cook('food6',true);cook('board',true);tick(1.5)
  dish=looseItems().find(item=>item.recipe?.yellowSauce)
  if(dish?.recipe.contents.join(',')!=='0,1,5,6')throw Error('Adding ordinary sauce removed the yellow sauce')
  cook('paper',true);cook('board',true);tick(1.5)
  dish=looseItems().find(item=>item.recipe?.yellowSauce)
  if(!dish?.recipe.wrapped)throw Error('Wrapping removed the yellow sauce')
  cook('board',true);cook('pass',true)
  for(let i=0;i<160&&!guestOrdering();i++)tick(.05)
  if(!guestOrdering()||cook('bell',true)!=='Klingeln · Bestellung abgeben'||!snapshot().kitchen.submittedCorrect)throw Error('Yellow sauce made a correct order incorrect')
  for(let i=0;i<60&&snapshot().orders.index===0;i++)tick(.05)
  if(snapshot().orders.cents!==state.orders.cents+750||crowdSnapshot().some(guest=>guest.yellowHair))throw Error('Incorrect payment or transformation before eating')
  if(!snapshot().kitchen.diners.some(diner=>diner.recipe.yellowSauce))throw Error('The guest meal lost the yellow sauce')
  for(let i=0;i<480&&!crowdSnapshot().some(guest=>guest.yellowHair);i++)tick(.05)
  if(!crowdSnapshot().some(guest=>guest.yellowHair&&guest.eating!==null))throw Error('No yellow hair at the first bite')
  apply(snapshot())
  const guest=crowdSnapshot().find(guest=>guest.yellowHair&&guest.eating!==null)
  if(!guest)throw Error('Save did not restore the guest’s yellow hair')
  guestOilFrame(.18)
  if(scene.getObjectByName('guestOilDroplets').count===0)throw Error('Transformed hair is not dripping')
  const x=guest.x+Math.sin(guest.yaw)*1.6,z=guest.z+.32
  Object.assign(mapTest.player,{x,z,y:0,eye:1.28,yaw:Math.atan2(x-guest.x,z-guest.z),pitch:0,vx:0,vz:0})
  return initial
 })
 await page.evaluate(()=>renderMap())
 await page.screenshot({path:'map-yellow-sauce-guest-review.jpg'})
 await page.evaluate(state=>mapTest.apply(state),beforeYellowOrder)
 assert.deepEqual(errors,[])
 console.log('Map: lights, traffic, kitchen, yard character, optional yellow sauce and guest transformation passed')
}finally{await browser.close()}
