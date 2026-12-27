import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'

const app=await build({stdin:{resolveDir:process.cwd()+'/src',contents:`
 import './main'
 import {daySnapshot,restoreDay} from './day'
 import {scene} from './art'
 import {startTestShift} from './save'
 import {generateOrders} from './rules'
 window.check={daySnapshot,restoreDay,scene,startTestShift,generateOrders}
`},bundle:true,write:false})
const html=readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,'')
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1100,height:720},hasTouch:true})
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 async function open(url){
  await page.route(url,route=>route.fulfill({contentType:'text/html',body:html}))
  await page.route(url+'api/game/start',async route=>{
   const recipes=await page.evaluate(()=>check.generateOrders(true))
   await route.fulfill({json:{id:'test',code:'test',revision:0,recipes,seed:1}})
  })
  await page.goto(url)
  await page.addScriptTag({content:app.outputFiles[0].text})
 }
 await open('http://localhost:5173/')
 await page.locator('#skip').tap()
 await page.waitForFunction(()=>document.querySelector('main').hidden)
 await page.evaluate(()=>{
  const raf=window.requestAnimationFrame.bind(window),time=performance.now()
  let now=time
  window.requestAnimationFrame=callback=>raf(()=>callback(now))
  check.advance=()=>{now+=1000}
  // Keep the keyboard in touch mode and exercise the usual relative mouse input.
  Object.defineProperty(document,'pointerLockElement',{get:()=>document.querySelector('canvas')})
 })
 const move=(movementX,movementY)=>page.evaluate(([movementX,movementY])=>{
  document.dispatchEvent(new MouseEvent('mousemove',{movementX,movementY}))
 },[movementX,movementY])
 const labels=['07:00','12:00','16:00','20:00']
 for(const [index,[x,y]] of [[0,-140],[140,0],[0,140],[-140,0]].entries()){
  await page.keyboard.down('t')
  assert.deepEqual(await page.locator('.emote-slot').allTextContents(),labels)
  await move(x,y)
  assert.equal(await page.locator('#emoteSelection').textContent(),labels[index])
  await page.keyboard.press('f')
  assert.ok(await page.locator('#emoteWheel').isVisible())
  await page.keyboard.up('t')
  assert.ok(await page.locator('#emoteWheel').isHidden())
  assert.equal(await page.evaluate(()=>check.daySnapshot().minute),[420,720,960,1200][index])
 }
 await page.keyboard.press('t')
 assert.equal(await page.evaluate(()=>check.daySnapshot().minute),1200)
 assert.equal(await page.evaluate(()=>check.daySnapshot().number),1)
 await page.evaluate(()=>document.addEventListener('emote-select',event=>{window.emote=event.detail.id},{once:true}))
 await page.keyboard.down('f')
 assert.equal(await page.locator('.emote-slot').count(),8)
 await move(0,-140)
 await page.keyboard.up('f')
 assert.equal(await page.evaluate(()=>window.emote),1)

 const clockStep=async(rate)=>{
  const before=await page.evaluate(()=>{
   const state=check.daySnapshot()
   check.advance()
   return state
  })
  await page.waitForFunction(minute=>check.daySnapshot().minute>minute,before.minute)
  const after=await page.evaluate(()=>check.daySnapshot())
  assert.ok(Math.abs(after.minute-before.minute-rate)<1e-6)
  assert.ok(Math.abs(after.openingWait-before.openingWait+1)<1e-6)
 }
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
 await page.evaluate(()=>{
  check.restoreDay({...check.daySnapshot(),minute:600,open:true,openingWait:10})
 })
 await clockStep(1)
 const sky=()=>page.evaluate(()=>['sunDisc','passingCloud'].map(name=>check.scene.getObjectByName(name).position.x))
 const beforeSky=await sky()
 await page.keyboard.down('p')
 await clockStep(25)
 await clockStep(25)
 await page.waitForFunction(x=>check.scene.getObjectByName('sunDisc').position.x!==x,beforeSky[0])
 const afterSky=await sky()
 assert.notEqual(afterSky[1],beforeSky[1])
 await page.keyboard.up('p')
 await clockStep(1)

 await open('https://kebap-shift.de/')
 assert.ok(await page.locator('#skip').isHidden())
 await page.locator('#start').tap()
 await page.waitForFunction(()=>document.querySelector('main').hidden)
 await page.evaluate(()=>check.startTestShift())
 await page.evaluate(()=>{
  const raf=window.requestAnimationFrame.bind(window),time=performance.now()
  let now=time
  window.requestAnimationFrame=callback=>raf(()=>callback(now))
  check.advance=()=>{now+=1000}
 })
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
 await page.evaluate(()=>check.restoreDay({...check.daySnapshot(),minute:600,open:true,openingWait:10}))
 await page.keyboard.down('p')
 await clockStep(1)
 await page.keyboard.up('p')
 await page.keyboard.down('t')
 assert.ok(await page.locator('#emoteWheel').isHidden())
 await page.keyboard.up('t')
 assert.deepEqual(errors,[])
 console.log('Developer clock: all four times, neutral release, emote shortcut and production restriction passed')
}finally{await browser.close()}
