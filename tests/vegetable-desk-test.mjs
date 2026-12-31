import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1200,height:800}})
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 await page.route('http://localhost/**',route=>route.fulfill({contentType:'text/html',body:'<html></html>'}))
 await page.goto('http://localhost/')
 await page.unroute('http://localhost/**')
 await page.setContent(readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,''))
 const app=await build({stdin:{contents:`
 import './main';import * as T from 'three';import {scene} from './art'
 import {cook,tick,mealFrame,kitchenSnapshot,restoreKitchen} from './cooking'
 import {equipped} from './inventory';import {player} from './world'
 import {aim} from './service';import {pcScreen,vegetables,freshStock} from './environment'
 import {orderSnapshot,restoreOrders,finishOrder} from './orders';import {experienceProgress} from './rules'
 import {deskDisplay} from './desk-computer';import {vegetableCutPose} from './vegetable-cut'
 window.test={T,scene,cook,tick,mealFrame,kitchenSnapshot,restoreKitchen,equipped,player,aim,pcScreen,vegetables,freshStock,deskDisplay,vegetableCutPose,orderSnapshot,restoreOrders,finishOrder,experienceProgress}
 `,resolveDir:process.cwd()+'/src'},bundle:true,write:false})
 await page.addScriptTag({content:app.outputFiles[0].text})
 await page.locator('#skip').click()
 await page.waitForFunction(()=>document.querySelector('main').hidden)
 await page.evaluate(()=>{
  const {T,scene,cook,tick,mealFrame,equipped,kitchenSnapshot,restoreKitchen,vegetables,freshStock,vegetableCutPose}=window.test
  const camera=new T.PerspectiveCamera(60,1.5,.02,50)
  camera.position.set(.32,1.68,2.19);camera.lookAt(.32,1.03,2.97)
  const check=(condition,message)=>{if(!condition)throw Error(message)}
  const initial=kitchenSnapshot();initial.veg.fill(2);restoreKitchen(initial)
  const paths=new Set()
  for(let batch=0;batch<2;batch++){
   for(let slot=0;slot<3;slot++){
    const type=batch*3+slot
    check(freshStock[type][0].children.length===1,'missing whole vegetable '+type)
    check(vegetables[type].children.some(mesh=>mesh.isInstancedMesh),'missing counter model '+type)
    cook('fresh'+type,true);check(equipped()?.variant===type,'take '+type)
    cook('chop'+slot,true)
   }
   cook('knifeRack',true)
   check(!equipped()&&kitchenSnapshot().chopTime>0,'start cut')
   for(let slot=0;slot<3;slot++){
    const type=batch*3+slot
    tick(.7);mealFrame(camera,0)
    check(scene.getObjectByName('cuttingHands').visible,'hands hidden')
    paths.add(JSON.stringify([.42,.63,.94,1.10].map(time=>vegetableCutPose(type,time,1.6))))
    tick(.90001);mealFrame(camera,0)
    check(kitchenSnapshot().chopping[slot]?.kind==='sliced','processed '+type)
   }
   for(let slot=0;slot<3;slot++){
    const type=batch*3+slot
    cook('chop'+slot,true);check(equipped()?.variant===type,'take cut '+type)
    const previous=kitchenSnapshot().veg[type]
    cook('food'+type,true);check(!equipped()&&kitchenSnapshot().veg[type]===previous+2,'stock pan '+type)
   }
  }
  check(paths.size===6,'duplicate cutting paths')
  check(!scene.getObjectByName('cuttingHands').visible,'hands linger')
 })
 await page.evaluate(()=>{
  const {player,deskDisplay:{x,y,z}}=window.test
  Object.assign(player,{x,y:0,z:z-1.08,eye:1.65,yaw:Math.PI,pitch:Math.atan2(y-1.65,1.08),vx:0,vz:0,vy:0})
 })
 await page.waitForFunction(()=>document.querySelector('#itemInfo')?.textContent.includes('Kebab OS'))
 await page.keyboard.press('e')
 const ui=page.locator('#computerUI')
 await ui.waitFor({state:'visible'})
 const area=page.locator('#computerHitArea')
 const upgrades=area.getByRole('button',{name:'Store upgrades',exact:true})
 assert.equal(await upgrades.isDisabled(),true)
 const bounds=await area.boundingBox()
 assert.ok(bounds.width>500&&bounds.height>350)
 await area.getByRole('button',{name:'Settings',exact:true}).click()
 const brightness=area.getByRole('slider',{name:'Brightness',exact:true})
 const value=Number(await brightness.inputValue())
 await page.keyboard.press('ArrowRight')
 assert.equal(Number(await brightness.inputValue()),Math.min(150,value+5))
 const slider=await brightness.boundingBox()
 await page.mouse.click(slider.x+slider.width*.23,slider.y+slider.height*.5)
 assert.ok(Number(await brightness.inputValue())<value)
 await page.keyboard.press('Escape')
 await area.getByRole('button',{name:'Order supplies',exact:true}).click()
 await area.getByRole('button',{name:'Equipment',exact:true}).click()
 await area.getByRole('button',{name:'Dining Room',exact:true}).click()
 assert.equal(await area.getByRole('button',{name:'Order dining room and decor',exact:true}).isDisabled(),true)
 await page.keyboard.press('Escape')
 await area.getByRole('button',{name:'Food Supplies',exact:true}).click()
 const rows=area.locator('.shop-row'),purchase=area.getByRole('button',{name:'PLACE ORDER',exact:true})
 assert.equal(await rows.count(),7)
 const centered=await purchase.boundingBox()
 assert.ok(Math.abs((centered.x+centered.width/2)-(bounds.x+bounds.width/2))<2)
 const first=await rows.first().getAttribute('aria-label')
 await page.keyboard.press('ArrowDown')
 assert.notEqual(await rows.first().getAttribute('aria-label'),first)
 await area.getByRole('button',{name:'Drinks',exact:true}).click()
 assert.equal(await area.getByRole('button',{name:'Drinks',exact:true}).getAttribute('aria-pressed'),'true')
 await area.getByRole('button',{name:'Food',exact:true}).click()
 const add=area.getByRole('button',{name:first,exact:true})
 await add.click()
 assert.equal(await purchase.isEnabled(),true)
 await area.getByRole('button',{name:first.slice(0,-1)+'−',exact:true}).click()
 assert.equal(await purchase.isDisabled(),true)
 const orderStatus=ui.getByRole('status')
 assert.equal(await orderStatus.textContent(),'')
 await add.click()
 await purchase.click()
 assert.equal(await orderStatus.textContent(),'Order confirmed')
 await add.click()
 await purchase.click()
 assert.equal(await orderStatus.textContent(),'Order queued')
 await page.waitForFunction(()=>document.getElementById('computerOrderStatus').textContent==='',null,{timeout:6500})
 await page.keyboard.press('Escape')
 await page.keyboard.press('Escape')
 const saved=await page.evaluate(()=>{
  const t=window.test
  let xp=0
  while(t.experienceProgress(xp).level<15)xp+=t.experienceProgress(xp).required
  t.restoreOrders({...t.orderSnapshot(),xp:xp-1})
  t.finishOrder()
  return t.orderSnapshot()
 })
 await upgrades.waitFor({state:'visible'})
 await page.waitForFunction(()=>!Array.from(document.querySelectorAll('#computerHitArea>button')).at(-1).disabled)
 await upgrades.click()
 assert.equal(await ui.getAttribute('data-page'),'upgrades')
 await page.keyboard.press('Escape')
 await page.evaluate(saved=>window.test.restoreOrders(saved),saved)
 assert.equal(await upgrades.isEnabled(),true)
 await upgrades.click()
 await page.keyboard.press('Escape')
 await page.keyboard.press('Escape')
 await ui.waitFor({state:'hidden'})
 assert.deepEqual(errors,[])
 console.log('Six cutting paths and a mixed queue, tray stocking, desk hit targets and Kebab OS passed')
}finally{await browser.close()}
