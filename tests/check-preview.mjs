import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const app=await build({stdin:{resolveDir:process.cwd()+'/src',contents:`
 import './main'
 import {aim,use} from './service'
 import {cook,mealFrame} from './cooking'
 import {scene} from './art'
 import {startTestShift,snapshot,apply} from './save'
 import {orderSupplies,deliveryTick,deliveryVisible,movingDelivery,deliverySnapshot} from './supply'
 import {equipped,take,looseItems} from './inventory'
 import {removeLoose,looseId} from './inventory'
 import {trafficFrame} from './traffic'
 import {player} from './world'
 import {furniturePreview} from "./environment"
 import {fryingFrame,wells,startBasket,fryTick,restoreFrying,potatoBag,potatoSticks} from "./frying"
 import * as T from "three"
 window.test={equipped,take,aim,use,cook,mealFrame,T,fryingFrame,wells,startBasket,fryTick,restoreFrying,potatoBag,potatoSticks,furniturePreview,removeLoose,looseId,trafficFrame,player,scene,startTestShift,snapshot,apply,orderSupplies,deliveryTick,deliveryVisible,movingDelivery,deliverySnapshot,looseItems}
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

 console.log(await page.evaluate(()=>{
 const {T,wells,startBasket,fryTick,restoreFrying,potatoBag,potatoSticks}=test
 test.startTestShift()
 const state=test.snapshot()
  if(!state.progression.installed.includes('fryer')||!state.kitchen.fryerInstalled)throw Error('missing test shift fryer')
 test.apply(state)
 const check=(index,y)=>{
  const basket=wells[index].basket
  const p=basket.getWorldPosition(new T.Vector3())
  if(Math.abs(p.x-(-.89+index*.32))>.001||Math.abs(p.z-3.1)>.001||Math.abs(p.y-y)>.002)throw Error(p.toArray())
  if(!test.scene.getObjectByName('furniture:fryer').getObjectById(basket.id))throw Error('detached')
  for(const part of [...basket.children,...wells[index].food.children]){
   const point=part.getWorldPosition(new T.Vector3())
   if(Math.abs(point.x-p.x)>.14||Math.abs(point.z-p.z)>.47||point.y<y-.02||point.y>y+.27)throw Error('part '+point.toArray())
  }
 }
 const advance=n=>{for(let i=0;i<n;i++)fryTick(.025,true)}
 for(const i of [0,1]){
  restoreFrying()
  check(i,1.022)
  const bag=potatoBag(),sealed=potatoBag()
  const foil=bag.getObjectByName('friesFoil')
  const camera=new T.PerspectiveCamera()
  camera.position.set(-.73,1.62,2.38)
  camera.lookAt(-.73,1.16,3.1)
  startBasket(i,bag)
  const frame=n=>{advance(n);test.fryingFrame(camera);test.scene.updateMatrixWorld(true)}
  frame(9)
  if(foil.morphTargetInfluences[0]||wells[i].food.visible)throw Error('early opening')
  frame(14)
  if(foil.morphTargetInfluences[0]<.95||bag.up.clone().applyQuaternion(bag.quaternion).y<.9||wells[i].food.visible)throw Error('open upright')
  if(sealed.children[0].morphTargetInfluences[0])throw Error('opened stock')
  frame(28)
  const falling=wells[i].food.children.filter(o=>o.visible)
  if(!falling.length||falling.length===32||bag.up.clone().applyQuaternion(bag.quaternion).y>-.8)throw Error('pour')
  const lip=bag.localToWorld(new T.Vector3(0,.202,0))
  if(falling.at(-1).getWorldPosition(new T.Vector3()).distanceTo(lip)>.066)throw Error('stream misses bag')
  frame(28)
  if(foil.morphTargetInfluences[1]<.98||wells[i].food.children.some(o=>!o.visible))throw Error('empty packet')
  frame(22)
  if(bag.parent)throw Error('packet still attached')
  check(i,1.022)
  const well=wells[i],id='fry'+i
  advance(80)
  test.mealFrame(camera,0)
  if(well.time||well.foam.visible||!well.clock.visible||!well.loaded)throw Error('automatic cooking or missing progress')
  Object.assign(test.player,{x:-.73,z:2.38})
  const clickHandle=()=>{
   const p=well.basket.localToWorld(new T.Vector3(0,.222,.45))
   camera.lookAt(p);camera.updateMatrixWorld(true)
   const hint=test.aim(camera)
   test.use()
   if(well.down===(well.depth===1))throw Error('handle click '+hint)
  }
  const gripPoint=()=>well.basket.localToWorld(new T.Vector3(0,.222,.45))
  clickHandle()
  frame(10)
  const gripMesh=test.scene.getObjectByName('fryerGrip')
  if(gripMesh.position.distanceTo(gripPoint())>.001)throw Error('handle grip')
  if(well.time||well.foam.visible||well.basket.position.y>=1.022)throw Error('partial immersion')
  frame(21)
  check(i,.895)
  const size=new T.Vector3(),bounds=new T.Box3()
  for(let n=0;n<40;n++){
   advance(1)
   const foam=wells[i].foam
   if(!foam.visible)throw Error('missing oil bubbles')
   for(const bubble of foam.children){
    bounds.setFromObject(bubble).getSize(size)
    if(size.length()>.025)throw Error('oversize bubble '+size.toArray())
   }
   for(const stick of wells[i].food.children){
    if(bounds.setFromObject(stick).getSize(size).length()>.15)throw Error('oversize fry')
   }
  }
  const steam=well.foam.parent.children.filter(o=>o.name==='fryerSteam')
  if(!steam[i].visible||steam[1-i].visible)throw Error('steam should only rise from the cooking basket')
  check(1-i,1.022)
  const before=well.time
  if(Math.abs(before-(71*.025-.48))>.00001)throw Error('wrong immersion time')
  fryTick(1,false)
  if(well.time!==before||well.foam.visible)throw Error('power loss')
  clickHandle()
  frame(10)
  if(gripMesh.position.distanceTo(gripPoint())>.001)throw Error('lift grip')
  frame(21)
  if(!well.drips.visible)throw Error('missing drain animation')
  advance(24)
  check(i,1.022)
  if(well.time!==before||well.foam.visible)throw Error('failed pause')
  advance(100)
  if(steam[i].visible)throw Error('steam should dissipate')
  const paused=test.snapshot()
  test.apply(paused)
  check(i,1.022)
  if(well.time!==before||well.down)throw Error('paused save')
  test.cook(id,true)
  advance(300)
  check(i,.895)
  if(well.time<8||well.time>=14||!well.foam.visible)throw Error('ready but not in oil')
  test.cook(id,true)
  advance(31)
  check(i,1.022)
  const ready=well.time
  advance(500)
  if(well.time!==ready)throw Error('burnt out of oil')
  const plate=new T.Group();test.scene.add(plate)
  plate.add(new T.Group(),potatoSticks())
  startBasket(i,null,plate)
  plate.visible=false
  const animated=test.scene.getObjectByName('fryerGrip').parent.children.find(o=>o.isGroup&&o.children[1]?.children.length===32)
  if(!animated||animated===plate||!animated.visible||!plate.children[1].visible)throw Error('missing serving plate or incomplete icon')
  const cam=new T.PerspectiveCamera()
  cam.position.set(-.73,1.6,2.1)
  cam.lookAt(-.73,1.1,3.1)
  const grip=new T.Vector3()
  for(let j=0;j<126;j++){
   advance(1)
   test.fryingFrame(cam)
   const palm=test.scene.getObjectByName('fryerPalm')
   const bounds=new T.Box3().setFromObject(palm,true)
   if(bounds.max.y>animated.position.y+.002||bounds.max.y<animated.position.y-.02)throw Error('palm gap '+(bounds.max.y-animated.position.y))
   if(j===36&&!wells[i].foam.parent.children.some(o=>o.visible&&o.children.length===24))throw Error('drips')
   if(j===92){
    if(wells[i].basket.rotation.z<1.6)throw Error('side tilt')
    const count=animated.children[1].children.filter(o=>o.visible).length
    if(!count||count===32)throw Error('no falling sticks')
   }
   if(j<9)continue
   const hand=plate.parent.getObjectByName('fryerGrip')
   const point=wells[i].basket.localToWorld(grip.set(0,.222,.45))
   if(!hand||hand.position.distanceTo(point)>.001)throw Error('grip')
  }
  if(!animated.children[1].children.every(o=>o.visible))throw Error('plate')
  advance(39)
  check(i,1.022)
 }
 restoreFrying([8,13.99],[{loaded:true,down:false,depth:0},{loaded:true,down:true,depth:1}])
 for(const w of wells)if(w.food.children.some(f=>f.material.color.getHex()!==0xffbb35))throw Error('ready fries must stay golden')
 fryTick(.02,true)
 if(wells[1].food.children.some(f=>f.material.color.getHex()!==0x170f0b))throw Error('burn threshold')
 restoreFrying([7,3],[{loaded:true,down:true,depth:1},{loaded:true,down:false,depth:0}])
 advance(290)
 if(wells[0].time!==14||wells[1].time!==3)throw Error('separate timers')
 const saved=test.snapshot()
 saved.kitchen.inventory.slots=[null,null,null]
 saved.kitchen.inventory.active=0
 test.apply(saved)
 if(wells[0].food.children.some(f=>f.material.color.r>.02))throw Error('charred colour')
 test.cook('fry0',true)
 advance(32)
 check(0,1.022)
 test.cook('fry0',true)
 if(wells[0].loaded||wells[0].food.visible||wells[1].time!==3)throw Error('pickup')
 if(test.equipped()?.kind!=='burntFries')throw Error('missing burnt fries')
 const carried=test.snapshot()
 if(carried.kitchen.wasteCounts.some((n,i)=>n!==saved.kitchen.wasteCounts[i]))throw Error('automatic disposal')
 test.apply(carried)
 const burnt=test.equipped()
 if(burnt?.kind!=='burntFries'||burnt.model.children[0].children.some(o=>o.material.color.r>.02))throw Error('burnt item restore')
 if(test.cook('friesPass',true))throw Error('burnt portion served')
 test.cook('trash1',true)
 if(test.equipped()||test.snapshot().kitchen.wasteCounts[1]!==carried.kitchen.wasteCounts[1]+1)throw Error('trash')
 restoreFrying([3,8])
 check(0,.895);check(1,1.022)
 restoreFrying()
 const p=test.furniturePreview('fryer')
 const a=p.placeholder.geometry.attributes.position
 if(p.bounds.max.y<1.52||p.bounds.isEmpty()||p.bounds.max.z-p.bounds.min.z>1||p.bounds.max.x-p.bounds.min.x>.75)throw Error('empty')
 for(let i=0;i<a.count;i++){
 if(Math.abs(a.getX(i)+.73)>.36||a.getY(i)>1.54||Math.abs(a.getZ(i)-3.10)>.59)throw Error('oversize')
 }
 return [a.count,p.bounds.min.toArray(),p.bounds.max.toArray()]
 }))
 assert.deepEqual(failures,[])
}finally{await browser.close()}
