import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:960,height:620}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.setContent(readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,''))
 const app=await build({stdin:{contents:"import './main';import {player} from './world';import {stream} from './environment';window.test={player,stream}",resolveDir:process.cwd()+'/src'},bundle:true,write:false})
 await page.addScriptTag({content:app.outputFiles[0].text})
 await page.click('#start')
 await page.waitForFunction(()=>!!document.pointerLockElement)
 await page.evaluate(()=>Object.assign(window.test.player,{x:.51,z:-1.85,yaw:0,pitch:-.39}))
 await page.waitForTimeout(330)
 assert.equal(await page.evaluate(()=>window.test.stream.visible),false)
 assert.match(await page.locator('#hud span').innerText(),/Wasser einschalten/)
 await page.keyboard.press('e')
 await page.waitForTimeout(400)
 assert.equal(await page.evaluate(()=>window.test.stream.visible),true)
 const before=await page.evaluate(()=>Array.from(window.test.stream.children[2].instanceMatrix.array))
 await page.screenshot({path:'water-on.jpg'})
 await page.waitForTimeout(250)
 const after=await page.evaluate(()=>Array.from(window.test.stream.children[2].instanceMatrix.array))
 assert.notDeepEqual(before,after)
 await page.mouse.click(480,310)
 await page.waitForTimeout(200)
 assert.equal(await page.evaluate(()=>window.test.stream.visible),false)
 await page.screenshot({path:'water-off.jpg'})
 assert.deepEqual(errors,[])
 console.log('Water geometry, particles, E and left click passed')
}finally{await browser.close()}
