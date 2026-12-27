import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'

const music=readFileSync('public/audio/kitchen-jazz.wav')
assert.equal(music.toString('ascii',0,4),'RIFF')
assert.ok(music.length>1000000)
assert.deepEqual(readFileSync('dist/audio/kitchen-jazz.wav'),music)
const embedded=readFileSync('Spielen.html','utf8').match(/id="radioTrack">data:audio\/wav;base64,([^<]+)<\/script>/)[1]
assert.deepEqual(Buffer.from(embedded,'base64'),music)

const app=await build({stdin:{resolveDir:process.cwd()+'/src',contents:`
 import './main'
 import {scene} from './art'
 import {player} from './world'
 import {openComputer,closeComputer} from './computer'
 import {electrical} from './electricity'
 window.radioTest={scene,player,openComputer,closeComputer,electrical}
`},bundle:true,write:false})
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true})
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 await page.addInitScript(()=>{
  const createGain=AudioContext.prototype.createGain
  window.gains=[]
  AudioContext.prototype.createGain=function(){
   const gain=createGain.call(this);window.gains.push(gain);return gain
  }
 })
 const url='http://localhost:5173/'
 const html=readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,'')
 await page.route(url,route=>route.fulfill({contentType:'text/html',body:html}))
 await page.route(url+'audio/kitchen-jazz.wav',route=>route.fulfill({contentType:'audio/wav',body:music}))
 await page.goto(url)
 await page.addScriptTag({content:app.outputFiles[0].text})
 await page.locator('#skip').tap()
 await page.waitForFunction(()=>document.querySelector('main').hidden)
 assert.deepEqual(await page.evaluate(()=>{
  const radio=radioTest.scene.getObjectByName('kitchenRadio')
  return {position:radio.position.toArray(),angle:radio.rotation.y,furniture:radio.parent.name}
 }),{position:[3.21,2.1,2.95],angle:Math.PI,furniture:'furniture:drinks'})
 await page.evaluate(()=>Object.assign(radioTest.player,{x:3.21,z:1.65,y:0,yaw:Math.PI,pitch:.43}))
 await page.waitForFunction(()=>document.getElementById('itemInfo').textContent.startsWith('Radio'))
 await page.keyboard.press('e')
 const notes=()=>page.evaluate(()=>radioTest.scene.children.some(node=>node.name==='radioNote'&&node.visible))
 await page.waitForFunction(()=>radioTest.scene.children.some(node=>node.name==='radioNote'&&node.visible))
 if(process.env.KEBAP_RADIO_REVIEW){
  await page.waitForFunction(()=>radioTest.scene.children.some(node=>node.name==='radioNote'&&node.visible&&node.material.opacity>.8))
  await page.screenshot({path:process.env.KEBAP_RADIO_REVIEW+'/kebap-radio.png'})
 }
 await page.evaluate(()=>radioTest.openComputer())
 await page.waitForFunction(()=>!document.getElementById('computerUI').hidden)
 await page.locator('#computerUI').getByRole('button',{name:'Settings',exact:true}).tap()
 await page.locator('#effectsVolume').fill('0')
 await page.waitForFunction(()=>gains[0].gain.value===0&&Math.abs(gains[1].gain.value-.65)<.001)
 await page.locator('#musicVolume').fill('20')
 await page.locator('#effectsVolume').fill('73')
 await page.waitForFunction(()=>Math.abs(gains[0].gain.value-.73)<.001&&Math.abs(gains[1].gain.value-.20)<.001)
 assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('kebap-audio-mix'))),{effectsVolume:73,musicVolume:20})
 await page.evaluate(()=>radioTest.closeComputer())
 await page.waitForFunction(()=>document.getElementById('itemInfo').textContent.includes('Turn radio off'))
 await page.keyboard.press('e')
 await page.waitForFunction(()=>!radioTest.scene.children.some(node=>node.name==='radioNote'&&node.visible))
 assert.equal(await notes(),false)
 assert.deepEqual(errors,[])
}finally{
 await browser.close()
}
console.log('Radio interaction, local track, fading notes and independent Kebab OS audio channels passed')
