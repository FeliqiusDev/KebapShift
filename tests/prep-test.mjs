import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:960,height:620}})
 await page.setContent(readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,''))
 const app=await build({stdin:{contents:"import './main';import {player} from './world';import {meatRings,sauceLevels,vegetables} from './environment';import {cook,tick} from './cooking';import {equipped} from './inventory';window.test={player,meatRings,sauceLevels,vegetables,cook,tick,equipped}",resolveDir:process.cwd()+'/src'},bundle:true,write:false})
 await page.addScriptTag({content:app.outputFiles[0].text})
 await page.click('#start');await page.waitForFunction(()=>!!document.pointerLockElement)
 assert.equal(await page.locator('#recipe,#resumeGame').count(),0)
 assert.equal(await page.evaluate(()=>window.test.vegetables.every(g=>!g.visible)&&window.test.sauceLevels.every(g=>!g.visible)),true)
 async function act(label,point){
  await page.evaluate(([x,z,tx,y,tz])=>Object.assign(window.test.player,{x,z,yaw:Math.atan2(x-tx,z-tz),pitch:Math.atan2(y-1.65,Math.hypot(tx-x,tz-z))}),point)
  await page.waitForTimeout(300)
  assert.ok((await page.locator('#hud span').innerText()).includes(label),label+' '+await page.locator('#hud span').innerText())
  await page.keyboard.press('e')
 }
 await act('Knoblauchsoße', [.76,1.46,.76,1.16,.065])
 assert.equal(await page.evaluate(()=>window.test.equipped().kind),'sauce')
 await act('auffüllen',[.96,2.0,.96,1.75,3.2])
 await page.screenshot({path:'refill-sauce.jpg'})
 await act('zurücklegen',[.76,1.46,.76,1.16,.065])
 assert.equal(await page.evaluate(()=>window.test.sauceLevels[0].visible),true)
 await act('Spatel',[.27,1.55,.27,1.04,.48])
 const count=await page.evaluate(()=>window.test.meatRings.filter(g=>g.visible).length)
 await act('abschneiden',[-2.73,-.62,-3.81,1.52,-.62])
 assert.equal(await page.evaluate(()=>window.test.meatRings.filter(g=>g.visible).length),count-1)
 await page.waitForTimeout(600)
 await act('Fleisch entsorgen',[-3.26,1.94,-3.26,.72,3.09])
 assert.equal(await page.evaluate(()=>window.test.equipped().kind),'tool')
 await act('abschneiden',[-2.73,-.62,-3.81,1.52,-.62])
 assert.equal(await page.evaluate(()=>window.test.equipped().kind),'meat')
 await page.waitForTimeout(600)
 await act('Fleisch entsorgen',[3.0,-1.34,3.96,.5,-1.34])
 assert.equal(await page.evaluate(()=>window.test.equipped().kind),'tool')
 console.log('Empty prep, sauce refill, return priority, carving and retaining tool at both bins passed')
}finally{await browser.close()}
