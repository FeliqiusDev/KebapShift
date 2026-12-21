import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await b.newPage({viewport:{width:960,height:620}})
 await page.setContent(readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,''))
 const app=await build({stdin:{contents:"import './main';import {player as p} from './world';import {scene} from './art';import {emotePlaying,thirdPerson,startEmote} from './emote-animation';window.test={p,root:scene.getObjectByName('Hasan Usta'),emotePlaying,thirdPerson,startEmote}",resolveDir:process.cwd()+'/src'},bundle:true,write:false})
 await page.addScriptTag({content:app.outputFiles[0].text})
 await page.click('#start')
 await page.waitForFunction(()=>!!document.pointerLockElement)
 await page.waitForTimeout(510)
 await page.evaluate(()=>Object.assign(window.test.p,{x:6.4,z:5.5,yaw:0,pitch:0}))
 assert.equal(await page.evaluate(()=>window.test.startEmote(3)),true)
 await page.waitForTimeout(1800)
 assert.equal(await page.evaluate(()=>window.test.thirdPerson()),true)
 await page.screenshot({path:'free-spin.jpg'})
 assert.equal(await page.evaluate(()=>window.test.startEmote(4)),false)
 await page.waitForFunction(()=>!window.test.emotePlaying(),{},{timeout:6500})
 assert.equal(await page.evaluate(()=>window.test.root.rotation.x),0)
 assert.equal(await page.evaluate(()=>window.test.root.getObjectByName('head').visible),false)
 assert.equal(await page.evaluate(()=>window.test.p.x),6.4)
 assert.equal(await page.evaluate(()=>window.test.p.z),5.5)
 await page.waitForTimeout(500)
 assert.equal(await page.evaluate(()=>window.test.startEmote(4)),true)
 await page.keyboard.press('Escape')
 await page.waitForFunction(()=>!window.test.emotePlaying())
 console.log('Free floor spin, position, spam guard and camera reset passed')
}finally{await b.close()}
