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
 const app=await build({stdin:{contents:"import './main';import {player} from './world';import {cook,washActive,tick} from './cooking';import {scene} from './art';import {equipped,take,hotkey} from './inventory';import {stream} from './environment';window.test={player,cook,washActive,tick,scene,equipped,take,hotkey,stream}",resolveDir:process.cwd()+'/src'},bundle:true,write:false})
 await page.addScriptTag({content:app.outputFiles[0].text})
 await page.click('#start');await page.waitForFunction(()=>!!document.pointerLockElement)
 async function aim(point){
  await page.evaluate(([x,z,tx,y,tz])=>Object.assign(window.test.player,{x,z,yaw:Math.atan2(x-tx,z-tz),pitch:Math.atan2(y-1.65,Math.hypot(tx-x,tz-z))}),point)
  await page.waitForTimeout(300)
  return page.locator('#hud span').innerText()
 }
 async function act(label,point){assert.ok((await aim(point)).includes(label),label+' '+await page.locator('#hud span').innerText());await page.keyboard.press('e')}
 const board=[-.69,1.52,-.69,1.04,.48]
 await act('Teller nehmen',[2.12,-1.85,2.12,1.12,-2.93]);await act('ablegen',board)
 await act('Teller nehmen',[2.12,-1.85,2.12,1.12,-2.93]);await act('ablegen',board)
 await page.waitForTimeout(350);await page.screenshot({path:'two-plates.jpg'})
 await act('Teller nehmen',[-.87,1.52,-.87,1.025,.48])
 await page.waitForTimeout(500);await page.screenshot({path:'one-plate.jpg'})
 await page.evaluate(()=>{
  const {cook,take,tick}=window.test
  const must=id=>{const label=cook(id,true);if(!label||label.includes('voll'))throw Error(id+' '+label)}
  take()
  must('bread0');must('grill0');must('grill0');tick(31);must('grill0');tick(.8);must('grill0');must('board')
  must('fresh0');must('chop');tick(1.3);must('chop');must('food0');must('food0');must('board');must('board')
  must('trash')
 })
 assert.equal(await page.evaluate(()=>window.test.equipped().kind),'dirtyPlate')
 await act('Dreckigen Teller abstellen',[1.44,-1.85,1.44,1.12,-2.93])
 await act('Dreckigen Teller nehmen',[1.44,-1.85,1.44,1.12,-2.93])
 const tap=[.51,-1.85,.51,1.16,-3]
 await aim(tap)
 await page.mouse.click(480,310,{button:'right'})
 assert.equal(await page.evaluate(()=>window.test.washActive()),false)
 await act('Wasser einschalten',tap)
 assert.ok((await aim(tap)).includes('RMB'))
 await page.mouse.click(480,310,{button:'right'})
 await page.waitForTimeout(1000)
 assert.equal(await page.evaluate(()=>window.test.washActive()),true)
 await page.screenshot({path:'washing.jpg'})
 const opacity=()=>page.evaluate(()=>window.test.equipped().model.children[1].children[0].material.opacity)
 const early=await opacity();assert.ok(early>.55&&early<.95)
 await page.waitForTimeout(1400)
 const middle=await opacity();assert.ok(middle>0&&middle<early)
 assert.equal(await page.evaluate(()=>window.test.equipped().model.children[1].scale.x),1)
 await page.screenshot({path:'washing-fade.jpg'})
 await page.keyboard.press('q')
 await page.keyboard.press('2')
 assert.equal(await page.evaluate(()=>window.test.equipped().kind),'dirtyPlate')
 await page.waitForFunction(()=>window.test.equipped()?.kind==='plate',{},{timeout:6500})
 await page.screenshot({path:'washed.jpg'})
 assert.equal(await page.isVisible('#washProgress'),false)
 await act('zurücklegen',[2.12,-1.85,2.12,1.12,-2.93])
 assert.equal(await page.evaluate(()=>window.test.equipped()),null)
 assert.deepEqual(errors,[])
 console.log('Two plates, dirty stack, five-second washing, locked inventory and clean return passed')
}finally{await browser.close()}
