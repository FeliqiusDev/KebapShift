import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.setContent(readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,''))
 const app=await build({stdin:{contents:"import './main';import {player,doors} from './world';import {tick,cook,occupied} from './cooking';import {scene} from './art';import {currentOrder,customerIndex,matches} from './orders';import {ayranStock} from './environment';import {equipped} from './inventory';window.test={player,doors,tick,cook,occupied,scene,currentOrder,customerIndex,matches,ayranStock,equipped}",resolveDir:process.cwd()+'/src'},bundle:true,write:false})
 await page.addScriptTag({content:app.outputFiles[0].text})
 await page.click('#start')
 await page.waitForFunction(()=>!!document.pointerLockElement)
 assert.equal(await page.locator('#moneyTotal').innerText(),'0,00 €')
 assert.equal(await page.evaluate(()=>window.test.scene.children.filter(m=>m.name==='Gast'&&m.visible).length),4)
 async function act(label,point,click=false){
  await page.evaluate(([x,z,tx,y,tz])=>Object.assign(window.test.player,{x,z,yaw:Math.atan2(x-tx,z-tz),pitch:Math.atan2(y-1.65,Math.hypot(tx-x,tz-z))}),point)
  await page.waitForTimeout(260)
  const msg=await page.locator('#hud span').innerText()
  assert.ok(msg.includes(label),label+' / '+msg)
  if(click)await page.mouse.click(640,360)
  else await page.keyboard.press('e')
 }
 const fridge=[2.94,1.55,2.94,1.07,2.60]
 await act('Kühlschrank öffnen',fridge)
 await page.waitForTimeout(900)
 const before=await page.evaluate(()=>window.test.ayranStock.filter(c=>c.visible).length)
 await page.screenshot({path:'ayran-fridge.jpg'})
 await act('Ayran nehmen',[2.94,1.55,2.94,1.02,2.83])
 assert.equal(await page.evaluate(()=>window.test.equipped().kind),'ayran')
 assert.equal(await page.evaluate(()=>window.test.ayranStock.filter(c=>c.visible).length),before-1)
 await act('öffnen',[3.11,.4,4.47,1.46,.4])
 await page.waitForTimeout(900)
 await act('Ayran abstellen',[3.02,.76,4.13,1.14,.76])
 const prepare=async(contents,first=false)=>{
  return page.evaluate(({contents,first})=>{
   const {cook,tick}=window.test
   const action=(id)=>{const label=cook(id,true);if(!label||label==='Hotbar voll')throw Error(id+' '+label)}
   action('plate');action('board')
   if(cook('bread0').includes('Leer'))action('refillBread')
   action('bread0');action('grill0');action('grill0');tick(31)
   action('grill0');tick(.8);action('grill0');action('board')
   for(const i of contents){
    if(i===5){action('tool');action('spit');tick(.8);action('board');continue}
    if(i<5&&cook('food'+i).includes('leer')){
     action('fresh'+i);action('chop');tick(1.3);action('chop');action('food'+i)
    }
    action('food'+i)
    if(i>=6) action('sauceRefill'+(i-6))
    action('board')
   }
   action('paper');action('board');action('board');action('pass')
  },{contents,first})
 }
 const bell=[3.03,-.39,4.09,1.17,-.39]
 await act('Klingeln',bell,true)
 await page.waitForTimeout(350)
 assert.equal(await page.evaluate(()=>window.test.customerIndex()),0)
 await prepare([0])
 await act('Klingeln',bell)
 await page.waitForTimeout(3700)
 assert.equal(await page.evaluate(()=>window.test.customerIndex()),0)
 await page.screenshot({path:'wrong-order.jpg'})
 await act('wieder nehmen',[3.11,.4,4.46,1.1,.4])
 await act('entsorgen',[-3.26,1.94,-3.26,.72,3.09])
 await page.evaluate(()=>window.test.cook('dirtyStack',true))
 const orderList=[[0,1,5,6],[0,2,3,4,5,7],[1,2,4,5,8],[0,1,3,4,8]]
 for(let i=0;i<4;i++){
  if(i===2){
   await act('Ayran nehmen',[2.94,1.55,2.94,1.02,2.83])
   await act('Ayran abstellen',[3.02,.76,4.13,1.14,.76])
  }
  await prepare(orderList[i])
  if(i===0){
   await page.waitForTimeout(3600)
   assert.equal(await page.evaluate(()=>window.test.customerIndex()),0)
   assert.equal(await page.locator('#moneyTotal').innerText(),'0,00 €')
   await page.evaluate(()=>Object.assign(window.test.player,{x:3.11,z:.10,yaw:-Math.PI/2,pitch:-.27}))
   await page.waitForTimeout(200);await page.screenshot({path:'bell-ready.jpg'})
  }
  await act('Klingeln',bell,i%2===0)
  await act('abgeholt',bell)
  assert.equal(await page.evaluate(()=>window.test.cook('pass',true)),'Bestellung wird abgeholt')
  await page.waitForFunction(i=>window.test.customerIndex()===i+1,i,{timeout:10000})
  const amount=i===0||i===2?'9,50 €':'7,50 €'
  assert.equal(await page.locator('#moneyPlus').innerText(),'+'+amount)
  if(i===0){await page.evaluate(()=>Object.assign(window.test.player,{x:3.11,z:.4,yaw:-Math.PI/2,pitch:-.13}));await page.waitForTimeout(330);await page.screenshot({path:'first-payment.jpg'})}
  await act('Dreckigen Teller nehmen',[3.11,.4,4.46,1.085,.4])
 assert.equal(await page.evaluate(()=>window.test.equipped().kind),'dirtyPlate')
 await act('Dreckigen Teller abstellen',[1.44,-1.85,1.44,1.12,-2.93])
 console.log('Order',i+1,'paid',amount)
 }
 await page.waitForTimeout(2300)
 assert.equal(await page.locator('#moneyTotal').innerText(),'34,00 €')
 assert.equal(await page.locator('#servedCount').innerText(),'4 / 4')
 assert.equal(await page.evaluate(()=>window.test.occupied()),false)
 await page.screenshot({path:'shift-finished.jpg'})
 assert.deepEqual(errors,[])
 console.log('Bell validation, no automatic handoff, repeat protection, four orders and 34 EUR total passed')
}finally{await browser.close()}
