import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1100,height:720}})
 const errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.setContent(readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,''))
 const app=await build({stdin:{contents:"import './main';import {player} from './world';import {cook,tick,resetMeal,washActive,startWash,cancelWash} from './cooking';import {scene} from './art';import {equipped,take,Item,give} from './inventory';import {stream,props,targets} from './environment';window.test={player,cook,tick,resetMeal,washActive,startWash,cancelWash,scene,equipped,take,Item,give,stream,props,targets}",resolveDir:process.cwd()+'/src'},bundle:true,write:false})
 await page.addScriptTag({content:app.outputFiles[0].text})
 await page.evaluate(()=>{
 const {cook,tick,resetMeal,equipped,props,take}=window.test
 const check=(v,m)=>{if(!v)throw Error(m)}
 for(let i=0;i<2;i++){
 check(cook('grill'+i,true).includes('schließen'),'empty close');tick(.8)
 check(props['lid'+i].rotation.z===0,'closed')
 tick(40);check(cook('grill'+i,true).includes('öffnen'),'empty open');tick(.8)
 check(props['lid'+i].rotation.z>1.3,'opened')
 }
 cook('tool',true);const first=equipped();cook('toolBoard',true)
 cook('tool2',true);cook('spit',true);tick(.8);const second=equipped();cook('toolBoard',true)
 check(!equipped()&&first.model.parent&&second.model.parent,'two spatulas')
 window.test.first=first;window.test.second=second
 })
 await page.click('#start');await page.waitForFunction(()=>!!document.pointerLockElement);await page.waitForTimeout(1000)
 async function aim(x,z,tx,y,tz){
  for(let i=0;i<2;i++){await page.evaluate(([x,z,tx,y,tz])=>Object.assign(window.test.player,{x,z,yaw:Math.atan2(x-tx,z-tz),pitch:Math.atan2(y-1.65,Math.hypot(tx-x,tz-z))}),[x,z,tx,y,tz]);await page.waitForTimeout(420)}
  return page.locator('#hud span').innerText()
 }
 await aim(.45,1.56,.45,1.04,.48)
 await page.screenshot({path:'new-spatulas.jpg'})
 assert.ok(await page.evaluate(()=>window.test.first.model.position.z<.43&&window.test.second.model.position.z>.53))
 await page.evaluate(()=>{
 const {cook,take,equipped}=window.test
 cook('toolBoardFar',true)
 if(equipped()!==window.test.first)throw Error('wrong far spatula')
 cook('tool',true);cook('toolBoard',true)
 if(equipped()!==window.test.second||equipped().kind!=='meat')throw Error('wrong second spatula')
 cook('tool2',true)
 cook('plate',true);cook('board',true);cook('bread0',true);cook('grill0',true);cook('grill0',true);window.test.tick(31);cook('grill0',true);window.test.tick(.8);cook('grill0',true);cook('board',true)
 cook('tool',true);cook('spit',true);window.test.tick(.8);cook('board',true)
 if(equipped()?.kind!=='tool'||equipped().variant!==0)throw Error('empty spatula must stay in hand')
 cook('tool',true);cook('board',true);cook('trash',true)
 if(equipped()?.kind!=='dirtyPlate')throw Error('dirty plate setup')
 })
 {const hint=await aim(.51,-1.85,.51,1.16,-3);assert.ok(hint.includes('Teller spülen'),hint)}
 await page.keyboard.press('e')
 assert.equal(await page.evaluate(()=>window.test.washActive()),true)
 assert.equal(await page.evaluate(()=>window.test.stream.visible),true)
 await page.waitForTimeout(1450)
 await page.screenshot({path:'new-wash-brush.jpg'})
 assert.equal(await page.locator('#washLabel').innerText(),'SCHRUBBEN')
 assert.equal(await page.evaluate(()=>window.test.stream.visible),false)
 await page.keyboard.down('w');await page.waitForTimeout(100);await page.keyboard.up('w')
 assert.equal(await page.evaluate(()=>window.test.washActive()),false)
 assert.equal(await page.evaluate(()=>window.test.equipped().kind),'dirtyPlate')
 assert.equal(await page.evaluate(()=>window.test.equipped().model.children[1].children[0].material.opacity),1)
 assert.equal(await page.evaluate(()=>window.test.stream.visible),false)
 {let hint=await aim(.51,-1.85,.51,1.16,-3);if(!hint.includes('Teller spülen')){await page.waitForTimeout(600);hint=await aim(.51,-1.85,.51,1.16,-3)}assert.ok(hint.includes('Teller spülen'),hint+' '+JSON.stringify(await page.evaluate(()=>window.test.player)))}
 await page.keyboard.press('e')
 await page.waitForFunction(()=>window.test.washActive(),{},{timeout:2000})
 await page.waitForTimeout(2800)
 await page.screenshot({path:'new-wash-rinse.jpg'})
 await page.waitForTimeout(500)
 await page.screenshot({path:'new-wash-dry.jpg'})
 await page.waitForFunction(()=>window.test.equipped()?.kind==='plate',{},{timeout:4000})
 assert.equal(await page.locator('#washProgress').isVisible(),false)
 assert.equal(await page.evaluate(()=>window.test.stream.visible),false)
 assert.deepEqual(errors,[])
 console.log('Both empty grills, two spatulas and automatic washing, movement cancellation and retry passed')
}finally{await browser.close()}
