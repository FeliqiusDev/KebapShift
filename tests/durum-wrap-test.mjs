import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const app=await build({stdin:{resolveDir:process.cwd()+'/src',contents:`
 import './main'
 import {scene} from './art'
 import {snapshot,apply} from './save'
 import {player} from './world'
 import {useLoose,buildDish} from './cooking'
 import {equipped,looseItem} from './inventory'
 import {servingActive,finishServing} from './serving-animation'
 import {rolledDurum} from './durum'
 import {Box3,Raycaster,Vector3} from 'three'
 window.test={scene,snapshot,apply,player,useLoose,buildDish,equipped,looseItem,servingActive,finishServing,rolledDurum,Box3,Raycaster,Vector3}
`},bundle:true,write:false})
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true})
 const failures=[]
 page.on('pageerror',error=>failures.push(error.message))
 const url='http://localhost:5173/'
 await page.route(url,r=>r.fulfill({contentType:'text/html',body:readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,'')}))
 await page.goto(url)
 await page.addScriptTag({content:app.outputFiles[0].text})
 await page.locator('#skip').tap()
 await page.waitForFunction(()=>document.querySelector('main').hidden)
 await page.evaluate(()=>{
  const t=window.test,state=t.snapshot()
  state.orders.index=1
  const p={x:-.28,y:0,z:1.04,eye:1.65,yaw:.60,pitch:-.74}
  Object.assign(state.player,p)
  state.kitchen.inventory.slots=[{kind:'paper',variant:0},null,null]
  state.kitchen.inventory.active=0
  state.kitchen.inventory.world=[{
   id:'reviewDurum',item:{kind:'meal',variant:0,recipe:{base:'plate',onPlate:true,wrapped:false,durum:true,contents:[0,1,2,3,4,5,5,6,9]}},
   p:[-.69,.993,.48],r:[0,0,0],v:[0,0,0],drawer:-1,fall:false,settled:true
  }]
  state.kitchen.boardSlots=['reviewDurum']
  t.apply(state)
  t.useLoose(t.snapshot().kitchen.boardSlots[0],true)
  if(!t.servingActive()||t.equipped())throw Error('Paper did not start wrapping')
 })
 await page.waitForFunction(()=>{
  const roll=test.scene.getObjectByName('durumRoll')
  return roll&&!roll.getObjectByName('sleeve').visible&&roll.getObjectByName('flatbreadRoll').geometry.attributes.position.array.some((v,i)=>i%3===1&&v>.03)
 })
 if(process.env.KEBAP_DURUM_REVIEW)await page.screenshot({path:process.env.TEMP+'/kebap-durum-roll.png'})
 await page.waitForFunction(()=>{
  const roll=test.scene.getObjectByName('durumRoll')
  return roll.getObjectByName('sleeve').visible&&roll.getObjectByName('durumFilling').visible
 })
 if(process.env.KEBAP_DURUM_REVIEW)await page.screenshot({path:process.env.TEMP+'/kebap-durum-paper.png'})
 await page.waitForFunction(()=>!test.servingActive())
 if(process.env.KEBAP_DURUM_REVIEW){
  await page.evaluate(()=>{
   const {scene,Vector3}=window.test
   const roll=scene.getObjectByName('durumRoll')
   const eye=roll.localToWorld(new Vector3(-.25,.25,.30))
   const center=roll.localToWorld(new Vector3(-.04,0,0))
   scene.onBeforeRender=(_renderer,_scene,camera)=>{
    if(!camera.isPerspectiveCamera)return
    camera.position.copy(eye);camera.lookAt(center);camera.updateMatrixWorld()
   }
  })
  await page.screenshot({path:process.env.TEMP+'/kebap-durum-final.png'})
 }
 const result=await page.evaluate(()=>{
  const t=window.test,saved=t.snapshot()
  const recipe=saved.kitchen.inventory.world.find(it=>it.item.recipe?.durum).item.recipe
  saved.kitchen.inventory.slots[0]={kind:'meat',variant:0}
  saved.kitchen.inventory.active=0
  t.apply(saved)
  const roll=t.scene.getObjectByName('durumRoll')
  const scoop=t.equipped().model.getObjectByName('spatulaMeat')
  const rollMeat=roll.getObjectByName('durumIngredient5')
  if(rollMeat.geometry!==scoop.children[0].geometry||rollMeat.material!==scoop.children[0].material)throw Error('rolled meat uses a different model')
  for(const durum of [false,true]){
   const layer=t.buildDish('plate',true,false,[5],false,durum).model.getObjectByName('layer5')
   if(layer.children.length!==scoop.children.length||layer.children.some((piece,i)=>
    piece.material!==scoop.children[i].material||piece.geometry!==scoop.children[i].geometry
   ))throw Error('meat changed when transferred to bread')
  }
  const ids=model=>model.getObjectByName('durumFilling').children.filter(piece=>piece.isInstancedMesh).map(piece=>Number(piece.name.slice('durumIngredient'.length)))
  roll.updateWorldMatrix(true,true)
  const hit=(origin,direction)=>new t.Raycaster(
   roll.localToWorld(new t.Vector3(...origin)),
   new t.Vector3(...direction).transformDirection(roll.matrixWorld)
  ).intersectObject(roll,true)[0]?.object.name
  const heel=hit([-.25,.012,.014],[1,0,0])
  const underside=[-.12,-.072,-.025,.04].map(x=>hit([x,-.15,0],[0,1,0]))
  const open=t.buildDish('plate',true,false,[1,0,5],false,false).model
  const stack=open.children.filter(part=>part.name.startsWith('layer'))
  const contents=[5,0,2,1,3,4,9,5,6,0,2,7]
  const full=[false,true].map(durum=>{
   const full=t.buildDish('plate',true,false,contents,false,durum)
   full.model.updateMatrixWorld(true)
   const bounds=new t.Box3()
   let rim=0
   for(const layer of full.model.children.filter(part=>part.name.startsWith('layer'))){
    for(const piece of layer.children){
     const pieceBounds=new t.Box3().setFromObject(piece,true)
     bounds.union(pieceBounds)
     const x=Math.max(Math.abs(pieceBounds.min.x),Math.abs(pieceBounds.max.x))
     const z=Math.max(Math.abs(pieceBounds.min.z-(durum?0:.022)),Math.abs(pieceBounds.max.z-(durum?0:.022)))
     rim=Math.max(rim,Math.hypot(x/(durum?.158:.138),z/(durum?.113:.111)))
    }
   }
   return {rim,contents:full.recipe.contents,height:bounds.max.y-bounds.min.y,width:bounds.max.x-bounds.min.x}
  })
  return {full,recipe,heel,underside,visible:roll.getObjectByName('sleeve').visible,selected:ids(roll),plain:ids(t.rolledDurum([5,5])),sequence:ids(t.rolledDurum([5,1,0])),stack:stack.map(part=>{const bounds=new t.Box3().setFromObject(part);return {name:part.name,min:bounds.min.y,max:bounds.max.y}})}
 })
 assert.equal(result.recipe.wrapped,true)
 assert.deepEqual(result.recipe.contents,[0,1,2,3,4,5,5,6,9])
 assert.equal(result.visible,true)
 assert.equal(result.heel,'durumPaperHeel')
 assert.deepEqual(result.underside,Array(4).fill('sleeve'))
 assert.deepEqual(result.selected,[0,1,2,3,4,5,6,9])
 assert.deepEqual(result.plain,[5])
 assert.deepEqual(result.sequence,[5,1,0])
 assert.deepEqual(result.stack.map(part=>part.name),['layer1','layer0','layer5'])
 assert.ok(result.stack.every(part=>part.min<.071&&part.max<.102),'portions should sit inside the bread pocket')
 for(const dish of result.full){
  assert.deepEqual(dish.contents,[5,0,2,1,3,4,9,5,6,0,2,7])
  assert.ok(dish.rim<=1.001,'ingredients must stay inside the bread: '+dish.rim)
  assert.ok(dish.height<.061,'twelve portions must stay compact: '+dish.height)
  assert.ok(dish.width>.18&&dish.width<.32,'filling spreads across the bread: '+dish.width)
 }
 assert.deepEqual(failures,[])
 console.log('Wrapping phases, actual filling ingredients and restored Dueruem passed')
}finally{await browser.close()}
