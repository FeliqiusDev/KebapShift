import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:960,height:620}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(pathToFileURL('Spielen.html').href)
 const locked=()=>page.evaluate(()=>document.pointerLockElement===document.querySelector('canvas'))
 async function start(){
  await page.click('#start')
  await page.waitForFunction(()=>document.pointerLockElement===document.querySelector('canvas')&&document.querySelector('main').hidden)
 }
 async function paused(){
  await page.waitForFunction(()=>!document.pointerLockElement&&!document.querySelector('main').hidden)
  assert.equal(await page.isVisible('#cash'),false)
 }
 await start()
 assert.equal(await locked(),true)
 await page.keyboard.press('Escape');await paused()
 await page.waitForTimeout(1200)
 await start()
 await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
 await paused()
 await page.waitForTimeout(1200)
 await start()
 await page.setViewportSize({width:840,height:550})
 await paused()
 const rect=await page.locator('body > canvas').first().boundingBox()
 assert.equal(rect.width,840);assert.equal(rect.height,550)
 await page.waitForTimeout(1200)
 await start()
 await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'))})
 await paused()
 await page.evaluate(()=>delete document.hidden)
 await page.waitForTimeout(1200)
 await start()
 await page.keyboard.press('Escape');await paused()
 await page.waitForTimeout(1200)
 await start()
 await page.evaluate(()=>{
  document.getElementById('recipeBook').hidden=false
  document.dispatchEvent(new Event('recipe-book-open'))
 })
 await page.waitForFunction(()=>!document.pointerLockElement)
 await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
 await paused()
 assert.equal(await page.locator('#recipeBook').isHidden(),true)
 await page.waitForTimeout(1200)
 await start()
 await page.evaluate(()=>document.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyS',shiftKey:true,metaKey:true,bubbles:true})))
 await paused()
 assert.deepEqual(errors,[])
 console.log('Start, Escape, blur, resize, hidden tab and repeated resume passed')
}finally{await browser.close()}
