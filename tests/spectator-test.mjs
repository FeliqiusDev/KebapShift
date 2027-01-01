import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'

const app=await build({stdin:{resolveDir:process.cwd()+'/src',contents:`
 import './main'
 import {scene} from './art'
 import {player} from './world'
 import {snapshot,startTestShift} from './save'
 import {generateOrders} from './rules'
 window.check={scene,player,snapshot,startTestShift,generateOrders}
 scene.onBeforeRender=(_renderer,_scene,camera)=>{window.check.camera=camera}
`},bundle:true,write:false})
const html=readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,'')
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const desktop=await browser.newPage({viewport:{width:960,height:620}})
 const desktopErrors=[]
 desktop.on('pageerror',error=>desktopErrors.push(error.message))
 const devUrl='http://localhost:5173/'
 await desktop.route(devUrl,route=>route.fulfill({contentType:'text/html',body:html}))
 await desktop.goto(devUrl)
 await desktop.addScriptTag({content:app.outputFiles[0].text})
 await desktop.locator('#skip').click()
 const waitForPlay=()=>desktop.waitForFunction(()=>document.pointerLockElement===document.querySelector('canvas')&&document.querySelector('main').hidden)
 await waitForPlay()
 await desktop.keyboard.press('o')
 await desktop.keyboard.press('u')
 await desktop.keyboard.down('Space')
 await desktop.waitForFunction(()=>check.camera.position.y>3&&document.body.classList.contains('capture-view'))
 await desktop.keyboard.up('Space')
 const cameraPose=()=>desktop.evaluate(()=>[...check.camera.position.toArray(),...check.camera.quaternion.toArray()])
 for(const pause of [
  ()=>desktop.keyboard.press('Escape'),
  ()=>desktop.evaluate(()=>window.dispatchEvent(new Event('blur'))),
  ()=>desktop.evaluate(()=>document.exitPointerLock())
 ]){
  await pause()
  await desktop.waitForFunction(()=>!document.pointerLockElement&&!document.querySelector('main').hidden)
  assert.ok(await desktop.locator('#start').isVisible())
  assert.ok(!await desktop.evaluate(()=>document.body.classList.contains('capture-view')))
  const pose=await cameraPose()
  await desktop.locator('#start').click()
  await waitForPlay()
  await desktop.waitForFunction(()=>document.body.classList.contains('capture-view'))
  const resumed=await cameraPose()
  assert.deepEqual(resumed.slice(0,3),pose.slice(0,3))
  // The mouse can move a few pixels as the browser restores pointer lock.
  assert.ok(Math.abs(resumed.slice(3).reduce((sum,value,i)=>sum+value*pose[i+3],0))>.9998)
 }
 const flightHeight=(await cameraPose())[1]
 await desktop.keyboard.down('Space')
 await desktop.waitForFunction(y=>check.camera.position.y>y+.3,flightHeight)
 await desktop.keyboard.up('Space')
 await desktop.keyboard.press('u')
 await desktop.keyboard.press('o')
 await desktop.waitForFunction(()=>!document.querySelector('#hud').hidden)
 assert.deepEqual(desktopErrors,[])
 await desktop.close()

 const page=await browser.newPage({viewport:{width:800,height:540},hasTouch:true})
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 async function open(url,dev){
  await page.route(url,route=>route.fulfill({contentType:'text/html',body:html}))
  await page.route(url+'api/game/start',async route=>{
   const recipes=await page.evaluate(()=>check.generateOrders(true))
   await route.fulfill({json:{id:'test',code:'test',revision:0,recipes,seed:1}})
  })
  await page.goto(url)
  await page.addScriptTag({content:app.outputFiles[0].text})
  await page.locator(dev?'#skip':'#start').tap()
  await page.waitForFunction(()=>document.querySelector('main').hidden)
  await page.evaluate(()=>{
   check.startTestShift()
   Object.assign(check.player,{x:0,z:-7,yaw:0,pitch:.32,y:0,vy:0})
  })
  await page.waitForFunction(()=>check.camera.position.z===-7)
 }
 await open('http://localhost:5173/',true)
 await page.keyboard.down('o')
 await page.keyboard.down('o') // Key repeat must not exit the mode.
 await page.keyboard.up('o')
 await page.keyboard.down('w')
 await page.keyboard.down('Space')
 await page.waitForFunction(()=>check.camera.position.z< -11&&check.camera.position.y>3.7)
 await page.keyboard.up('w')
 await page.keyboard.up('Space')
 await page.evaluate(()=>{
  Object.defineProperty(document,'pointerLockElement',{configurable:true,get:()=>document.querySelector('canvas')})
  document.dispatchEvent(new MouseEvent('mousemove',{movementX:250,movementY:120}))
 })
 await page.waitForFunction(()=>Math.abs(check.camera.rotation.y)>.1)
 assert.deepEqual(await page.evaluate(()=>{
  const body=check.scene.children.find(node=>node.visible&&node.getObjectByName('head')&&node.position.z===-7)
  const head=body.getObjectByName('head')
  return [body.position.x,body.rotation.y,head.visible,head.rotation.x,check.player.yaw,check.player.pitch]
 }),[0,Math.PI,true,.32,0,.32])
 const visible=shown=>page.waitForFunction(shown=>check.scene.children.some(node=>
  node.position.z===-7&&node.getObjectByName('head')&&node.visible===shown),shown)
 await page.keyboard.press('i')
 await visible(false)
 await page.keyboard.press('i')
 await visible(true)
 await page.keyboard.press('i')
 await visible(false)
 assert.deepEqual(await page.evaluate(()=>{
  const {x,y,z}=check.snapshot().player
  return [x,y,z]
 }),[0,0,-7])
 await page.keyboard.down('ShiftRight')
 await page.waitForFunction(()=>check.camera.position.y<1.6)
 await page.keyboard.up('ShiftRight')
 await page.keyboard.press('o')
 await page.waitForFunction(()=>check.camera.position.z===-7)
 assert.deepEqual(await page.evaluate(()=>[check.camera.rotation.y,check.camera.rotation.x]),[0,.32])
 await page.keyboard.press('o')
 await visible(true)
 await page.keyboard.press('o')
 await page.waitForFunction(()=>check.camera.position.z===-7&&!document.getElementById('hud').hidden)
 await page.keyboard.down('w')
 await page.keyboard.press('Space')
 await page.waitForFunction(()=>check.player.y>.05)
 await page.waitForFunction(()=>check.player.y===0)
 await page.keyboard.up('w')
 assert.ok(await page.evaluate(()=>check.player.z> -8))
 await open('https://kebap-shift.de/',false)
 await page.keyboard.press('o')
 await page.keyboard.down('Space')
 await page.waitForFunction(()=>check.player.y>.05)
 await page.waitForFunction(()=>check.player.y===0)
 assert.equal(await page.evaluate(()=>check.camera.position.y),1.65)
 await page.keyboard.up('Space')
 assert.deepEqual(errors,[])
 console.log('Free flight through walls, ascent, descent, save safety, normal physics and official host passed')
}finally{await browser.close()}
