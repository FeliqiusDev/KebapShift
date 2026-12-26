import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {testApi} from './d1-test-adapter.mjs'

const api=await testApi()
const template=readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,'')
const app=await build({stdin:{resolveDir:process.cwd()+'/src',contents:`
 import './main'
 import {startTestShift,apply,snapshot} from './save'
 import {player} from './world'
 import {openComputer} from './computer'
 import {inviteCode,isGuest,guestAction} from './multiplayer'
 import {lightingSnapshot} from './service'
 import {scene} from './art'
 import {equipped,looseItems} from './inventory'
 import {orderSnapshot} from './orders'
 import {cook,tick} from './cooking'
 import {generateOrders} from './rules'
 function prepareCourier(){
  startTestShift()
  const state=snapshot()
  state.orders.index=7
  state.orders.recipes=generateOrders();delete state.orders.seed
  Object.assign(state.orders.recipes[7],{contents:[0,5],sauces:[6],extras:[],ayran:true})
  state.kitchen.mysteryBottleTaken=true
  state.kitchen.pass={kind:'meal',variant:0,recipe:{base:'plate',onPlate:true,wrapped:true,contents:[0,5,6],yellowSauce:true}}
  state.kitchen.drinkPass={kind:'ayran',variant:0}
  apply(state)
  tick(6)
 }
 window.check={prepareCourier,player,openComputer,inviteCode,isGuest,guestAction,lightingSnapshot,scene,equipped,looseItems,orderSnapshot,cook,tick}
`},bundle:true,write:false})
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
const errors=[]
async function open(){
 const page=await browser.newPage({viewport:{width:980,height:680},hasTouch:true})
 page.on('pageerror',error=>errors.push(error.message))
 await page.route('https://kebap.test/',route=>route.fulfill({contentType:'text/html',body:template}))
 await page.route('https://kebap.test/api/game/*',async route=>{
  const req=route.request()
  const response=await api(new Request(req.url(),{
   method:req.method(),headers:await req.allHeaders(),body:req.postData()
  }))
  await route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:await response.text()})
 })
 await page.goto('https://kebap.test/')
 await page.addScriptTag({content:app.outputFiles[0].text})
 return page
}
try{
 const host=await open()
 await host.locator('#start').click()
 await host.waitForFunction(()=>document.querySelector('main').hidden)
 await host.evaluate(()=>{check.prepareCourier();return check.openComputer()})
 await host.locator('#computerUI').getByRole('button',{name:'Settings',exact:true}).click()
 const brightness=host.locator('#brightness')
 assert.equal(await brightness.getAttribute('min'),'50')
 assert.equal(await brightness.getAttribute('max'),'150')
 for(const [input,expected] of [[10,50],[160,150],[100,100]]){
  await brightness.evaluate((slider,value)=>{slider.value=String(value);slider.dispatchEvent(new Event('input',{bubbles:true}))},input)
  assert.equal(await host.evaluate(()=>check.lightingSnapshot().brightness),expected)
 }
 await host.locator('#pcBack').tap()
 await host.getByRole('button',{name:'Multiplayer',exact:true}).click()
 await host.getByRole('button',{name:'Enable multiplayer',exact:true}).click()
 await host.waitForFunction(()=>/^\d{6}$/.test(check.inviteCode()))
 const code=await host.evaluate(()=>check.inviteCode())

 const guest=await open()
 await guest.locator('#load').click()
 await guest.locator('#saveCode').fill(code)
 await guest.locator('#saveAction').click()
 await guest.waitForFunction(()=>check.isGuest()&&document.querySelector('main').hidden)
 await host.waitForFunction(()=>check.scene.getObjectByName('onlinePlayer').visible)
 await guest.waitForFunction(()=>check.orderSnapshot().index===7&&check.scene.getObjectByName('orderSpeech').visible)
 const hostClock=await host.evaluate(()=>check.orderSnapshot().timeLeft)
 const guestClock=await guest.evaluate(()=>check.orderSnapshot().timeLeft)
 assert.ok(guestClock>100&&guestClock<=120&&Math.abs(hostClock-guestClock)<3)
 await host.evaluate(()=>{check.cook('bell',true);check.tick(1.3)})
 await guest.waitForFunction(()=>check.orderSnapshot().index===8&&check.orderSnapshot().cents===11900&&
  check.scene.getObjectByName('LieferAli').children.length>=3)
 assert.equal(await host.evaluate(()=>!!check.scene.getObjectByName('LieferAli').getObjectByName('slickBlondWave')),false)
 assert.equal(await guest.evaluate(()=>!!check.scene.getObjectByName('LieferAli').getObjectByName('slickBlondWave')),false)
 await guest.locator('#mobilePause').tap()
 await guest.locator('#privacyButton').tap()
 assert.ok(await guest.locator('#legalPanel').isVisible())
 await guest.keyboard.press('Escape')
 assert.ok(await guest.evaluate(()=>check.isGuest()&&!document.querySelector('main').hidden))
 assert.equal(await host.evaluate(()=>check.inviteCode()),code)
 await guest.locator('#start').tap()
 await guest.waitForFunction(()=>check.isGuest()&&document.querySelector('main').hidden)
 await guest.evaluate(()=>{
  Object.assign(check.player,{x:-5.36,y:0,z:6.11,yaw:Math.PI,pitch:Math.atan2(-.22,1.36),eye:1.65})
  check.guestAction('use')
 })
 await host.waitForFunction(()=>!check.lightingSnapshot().power[0])
 await guest.waitForFunction(()=>!check.lightingSnapshot().power[0])
 await guest.evaluate(()=>{
  Object.assign(check.player,{x:1.335,y:0,z:5.95,yaw:Math.PI,pitch:Math.atan2(.46-1.65,7.18-5.95),eye:1.65})
  check.guestAction('use')
 })
 await guest.waitForFunction(()=>check.equipped()?.kind==='fresh')
 assert.equal(await host.evaluate(()=>check.equipped()?.kind),undefined)

 await host.getByRole('button',{name:'Disable multiplayer',exact:true}).click()
 assert.ok(await host.evaluate(()=>check.looseItems().some(item=>item.kind==='fresh')))
 await guest.waitForFunction(()=>!check.isGuest()&&!document.querySelector('main').hidden)
 await guest.locator('#load').click()
 await guest.locator('#saveCode').fill(code)
 await guest.locator('#saveAction').click()
 await guest.waitForFunction(()=>document.querySelector('#saveMessage').textContent.includes('unavailable'))
 assert.deepEqual(errors,[])
 console.log('Multiplayer: invite, mirrored courier clock and pickup, guest hotbar and room closure passed')
}finally{await browser.close()}
