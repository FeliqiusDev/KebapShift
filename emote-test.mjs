import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser = await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try {
 const page = await browser.newPage({viewport:{width:960,height:620}})
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 await page.goto(pathToFileURL('Spielen.html').href)
 await page.evaluate(()=>{
  window.selectedEmotes=[]
  document.addEventListener('emote-select',e=>window.selectedEmotes.push(e.detail.id))
 })
 await page.keyboard.press('f')
 assert.equal(await page.isVisible('#emoteWheel'),false)
 await page.click('#start')
 await page.waitForFunction(()=>!!document.pointerLockElement)
 // Relative mouse events are used by the game while pointer lock is active.
 async function move(dx,dy){
  await page.evaluate(([movementX,movementY])=>document.dispatchEvent(new MouseEvent('mousemove',{movementX,movementY})),[dx,dy])
 }
 const names=['Winken','Handshake','Breakdance','Armwelle','Backflip','Rauchen','Hand am Mund','Twerk']
 const durations=[2000,2100,5400,3800,2500,5800,3200,4600]
 await page.waitForTimeout(500)
 for(let i=0;i<names.length;i++){
  await page.keyboard.down('f')
  assert.equal(await page.isVisible('#emoteWheel'),true)
  const angle=i*2*Math.PI/names.length
  await move(145*Math.sin(angle),-145*Math.cos(angle))
  assert.equal(await page.locator('#emoteSelection').innerText(),names[i])
  assert.equal(await page.locator('.emote-slot.selected').count(),1)
  if(i===2)await page.screenshot({path:'emote-wheel.jpg'})
  await page.keyboard.up('f')
  assert.equal(await page.isVisible('#emoteWheel'),false)
  await page.waitForTimeout(i===5?1500:i===4?1000:650)
  await page.screenshot({path:'animation'+i+'.jpg'})
  await page.keyboard.down('f')
  assert.equal(await page.isVisible('#emoteWheel'),false)
  await page.keyboard.up('f')
  if(i===2){await page.waitForTimeout(1500);await page.screenshot({path:'dance-spin.jpg'})}
  if(i===5){await page.waitForTimeout(1900);await page.screenshot({path:'smoke.jpg'})}
  await page.waitForTimeout(durations[i]+500)
 }
 assert.deepEqual(await page.evaluate(()=>window.selectedEmotes),[1,2,3,4,5,6,7,8])
 await page.keyboard.press('f')
 await page.keyboard.down('f')
 await move(100,0)
 await move(-100,0)
 assert.equal(await page.locator('#emoteSelection').innerText(),'Emotes')
 await page.keyboard.up('f')
 assert.equal(await page.evaluate(()=>window.selectedEmotes.length),8)
 await page.keyboard.down('f')
 await move(100,0)
 await page.keyboard.press('Escape')
 await page.keyboard.up('f')
 assert.equal(await page.isVisible('#emoteWheel'),false)
 assert.equal(await page.evaluate(()=>window.selectedEmotes.length),8)
 assert.deepEqual(errors,[])
 console.log('Eight emotes, cooldown, neutral center and cancellation passed')
}finally{await browser.close()}
