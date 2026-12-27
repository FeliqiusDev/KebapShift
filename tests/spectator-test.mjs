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
