import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const app=await build({stdin:{resolveDir:process.cwd()+'/src',contents:`
 import './main'
 import {scene} from './art'
 import {startTestShift,snapshot,apply} from './save'
 import {orderSupplies,deliveryTick,deliveryVisible,movingDelivery,deliverySnapshot} from './supply'
 import {looseItems} from './inventory'
 import {removeLoose,looseId} from './inventory'
 import {trafficFrame} from './traffic'
 import {player} from './world'
 import {furniturePreview} from "./environment"
 import {fryingFrame,wells,startBasket,fryTick,restoreFrying,potatoBag,potatoSticks} from "./frying"
 import * as T from "three"
 window.test={T,fryingFrame,wells,startBasket,fryTick,restoreFrying,potatoBag,potatoSticks,furniturePreview,removeLoose,looseId,trafficFrame,player,scene,startTestShift,snapshot,apply,orderSupplies,deliveryTick,deliveryVisible,movingDelivery,deliverySnapshot,looseItems}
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
  startBasket(i,potatoBag())
  advance(68)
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
  check(1-i,1.022)
  advance(330)
  check(i,1.022)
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
