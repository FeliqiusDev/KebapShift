import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {testApi} from './d1-test-adapter.mjs'

const api=await testApi()
const template=readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,'')
const app=await build({stdin:{resolveDir:process.cwd()+'/src',contents:`
 import './main'
 import {startTestShift} from './save'
 import {player} from './world'
 import {openComputer} from './computer'
 import {inviteCode,isGuest,guestAction} from './multiplayer'
 import {lightingSnapshot} from './service'
 import {scene} from './art'
 import {equipped,looseItems} from './inventory'
 window.check={startTestShift,player,openComputer,inviteCode,isGuest,guestAction,lightingSnapshot,scene,equipped,looseItems}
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
 await host.evaluate(()=>{check.startTestShift();return check.openComputer()})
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
 console.log('Multiplayer: PC invite, two browser sessions, shared light, guest hotbar and room closure passed')
}finally{await browser.close()}
