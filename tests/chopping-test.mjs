import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1200,height:800}})
 const errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.setContent(readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,''))
 const app=await build({stdin:{contents:`import './main';import * as T from 'three';import {scene} from './art';
 import {cook,tick,resetMeal,cuttingKnife} from './cooking';import {equipped,take,hotkey} from './inventory';
 import {player} from './world';import {controls,freshStock} from './environment';
 window.test={T,scene,cook,tick,resetMeal,cuttingKnife,equipped,take,hotkey,player,controls,freshStock};`,resolveDir:process.cwd()+'/src'},bundle:true,write:false})
 await page.addScriptTag({content:app.outputFiles[0].text})
 await page.evaluate(()=>{
  const t=window.test,{T,cook,tick,resetMeal,equipped,take,scene,hotkey}=t
  const check=(v,m)=>{if(!v)throw Error(m)}
  const put=(kind,slot)=>{cook('fresh'+kind,true);const it=equipped();check(it?.kind==='fresh','fresh setup');cook('chop'+slot,true);check(!equipped(),'not placed');return it}
  const knife=()=>scene.children.find(o=>o.visible&&Math.abs(o.position.z-2.99)<.001&&o.position.y>1.02&&Math.abs(o.rotation.y-Math.PI/4)<.001)
  resetMeal()
  const a=put(0,0),b=put(1,1),c=put(4,2)
  check(a.model.position.x>b.model.position.x&&b.model.position.x>c.model.position.x,'board order')
  cook('recall',true)
  check(a.model.parent&&b.model.parent&&c.model.parent,'recall removed occupied chopping slots')
  cook('fresh2',true);const overflow=equipped()
  check(cook('chop',true).includes('voll')&&equipped()===overflow,'fourth item lost')
  check(cook('chop1',true).includes('belegt')&&equipped()===overflow,'occupied slot overwritten')
  take();cook('knifeRack',true)
  check(cook('chop1').includes('3 Gemüse'),'batch preview')
  check(!t.cuttingKnife(),'preview started cut')
  cook('chop1',true);check(t.cuttingKnife(),'batch did not start')
  tick(.8);const firstX=knife().position.x
  check(a.model.parent&&b.model.parent&&c.model.parent,'premature cut')
  tick(.8);check(!a.model.parent&&b.model.parent&&c.model.parent,'first slot not cut first')
  tick(.8);check(knife().position.x<firstX,'knife not moving left to right')
  tick(.8);check(!b.model.parent&&c.model.parent,'second slot not cut second')
  tick(1.6);check(!c.model.parent&&!knife()&&!t.cuttingKnife(),'batch not completed')
  cook('knifeRack',true)
  for(const [slot,variant] of [[0,0],[1,1],[2,4]]){
   cook('chop'+slot,true)
   check(equipped()?.kind==='sliced'&&equipped().variant===variant,'wrong sliced item in slot '+slot)
   check(equipped().model.scale.equals(new T.Vector3(1,1,1)),'pickup retained display scale');take()
  }
  check(cook('chop')==='','board not empty')
  // Sparse slots and large time steps still finish in spatial order.
  const sparse=put(2,2);cook('knifeRack',true);cook('chop0',true);tick(2)
  check(!sparse.model.parent&&!t.cuttingKnife(),'sparse slot stuck')
  cook('knifeRack',true);cook('chop2',true);check(equipped()?.variant===2,'sparse variant');take()
  resetMeal();put(2,1);cook('knifeRack',true);cook('chop1',true);tick(2);cook('knifeRack',true)
  const middle=scene.children.find(o=>Math.abs(o.position.x-.32)<.001&&Math.abs(o.position.y-1.005)<.001&&o.scale.x===.82)
  const left=put(0,0),right=put(4,2)
  cook('knifeRack',true);check(cook('chop0').includes('2 Gemüse'),'already sliced item counted again')
  cook('chop0',true);tick(1.6)
  check(!left.model.parent&&right.model.parent&&middle.parent,'mixed queue did not skip finished slot')
  tick(1.6);check(!right.model.parent&&middle.parent,'finished middle item changed')
  resetMeal();const all=[put(0,0),put(1,1),put(2,2)]
  cook('knifeRack',true);cook('chop0',true);tick(20)
  check(all.every(it=>!it.model.parent)&&!t.cuttingKnife(),'large time step lost batch')
  // Automatic swap preserves the old slice in the freed inventory slot.
  cook('knifeRack',true);cook('fresh3',true)
  check(cook('chop1',true).includes('tauschen'),'slice swap unavailable')
  check(equipped()?.kind==='sliced'&&equipped().variant===1,'swap lost old slice')
  tick(2);take();cook('chop1',true);check(equipped()?.kind==='sliced'&&equipped().variant===3,'swap did not cut new item');take()
  // A full hotbar cannot remove a station item or duplicate it.
  cook('paper',true);cook('plate',true);cook('bread0',true)
  check(cook('chop0',true)==='Hotbar voll','full hotbar not protected')
  take();cook('chop0',true);check(equipped()?.kind==='sliced'&&equipped().variant===0,'full-slot refusal lost item')
  resetMeal();const during=put(4,0);cook('knifeRack',true);cook('chop0',true);tick(.5)
  resetMeal();check(!during.model.parent&&!t.cuttingKnife()&&!knife(),'reset left cutting animation/items')
  tick(10);check(cook('chop')==='','reset queue regenerated food')
  cook('knifeRack',true);check(equipped()?.kind==='knife','knife not restored after reset');take()
  // Legacy generic interaction still fills all three slots safely.
  for(let i=0;i<3;i++){cook('fresh'+i,true);cook('chop',true);check(!equipped(),'generic placement failed')}
  t.uiRaw=[];t.check=check
 })

 await page.evaluate(()=>window.test.resetMeal())
 await page.click('#start');await page.waitForFunction(()=>!!document.pointerLockElement)
 async function aimSlot(slot){
  await page.evaluate(slot=>{
   const x=.32,z=1.88,tx=.58-slot*.26,y=1.10,tz=2.97
   Object.assign(window.test.player,{x,z,y:0,vy:0,vx:0,vz:0,yaw:Math.atan2(x-tx,z-tz),pitch:Math.atan2(y-1.65,Math.hypot(tx-x,tz-z))})
  },slot)
 }
 for(let i=0;i<3;i++){
  await page.evaluate(i=>{window.test.cook('fresh'+i,true);window.test.uiRaw.push(window.test.equipped())},i)
  await aimSlot(i)
  await page.waitForFunction(()=>document.querySelector('#hud span').textContent.includes('Gemüse aufs Brett legen'))
  if(i===1){await page.mouse.down();await page.mouse.up()}else await page.keyboard.press('e')
  await page.waitForFunction(()=>!window.test.equipped())
 }
 await page.screenshot({path:'chopping-three-raw.jpg'})
 await page.evaluate(()=>window.test.cook('knifeRack',true))
 await aimSlot(0)
 await page.waitForFunction(()=>document.querySelector('#hud span').textContent.includes('3 Gemüse nacheinander schneiden'))
 await page.keyboard.press('e')
 await page.waitForFunction(()=>window.test.cuttingKnife())
 await page.waitForTimeout(600)
 await page.screenshot({path:'chopping-left.jpg'})
 await page.waitForFunction(()=>!window.test.uiRaw[0].model.parent)
 assert.equal(await page.evaluate(()=>!!window.test.uiRaw[1].model.parent&&!!window.test.uiRaw[2].model.parent),true)
 await page.waitForTimeout(600)
 await page.screenshot({path:'chopping-middle.jpg'})
 await page.waitForFunction(()=>!window.test.cuttingKnife(),{},{timeout:5000})
 await page.screenshot({path:'chopping-three-sliced.jpg'})
 assert.equal(await page.evaluate(()=>window.test.uiRaw.every(it=>!it.model.parent)),true)
 await page.evaluate(()=>window.test.cook('knifeRack',true))
 for(let i=0;i<3;i++){
  await aimSlot(i)
  await page.waitForFunction(()=>document.querySelector('#hud span').textContent.includes('geschnitten nehmen'))
  await page.keyboard.press('e')
  assert.equal(await page.evaluate(()=>window.test.equipped()?.variant),i)
  await page.evaluate(()=>window.test.take())
 }
 assert.deepEqual(errors,[])
 console.log('Three-slot chopping passed: capacity/occupied slots, sequential left-to-right animation, per-slot variants, sparse queues, large time steps, swap, full hotbar, reset, real E/LMB placement and individual pickup.')
}finally{await browser.close()}
