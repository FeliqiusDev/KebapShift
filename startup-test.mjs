import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1100,height:720}})
 const errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.setContent(readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,''))
 const app=await build({stdin:{contents:"import './main';import {player,blocked,doors} from './world';import {cook,tick,stockEntries,returnHeldTong} from './cooking';import {openComputer} from './computer';import {orderSupplies,SupplyBox} from './supply';import {balance} from './orders';import {equipped,take,pickup,looseId,looseItems} from './inventory';import {scene} from './art';import {introActive,collectCase,entranceActive,collectKey} from './intro';import {entered,owned,ordered,shopReady,furniture,stationFor} from './progression';import {ceiling,furniturePreview,updateFurniture} from './environment';window.test={player,blocked,doors,cook,tick,stockEntries,returnHeldTong,openComputer,orderSupplies,SupplyBox,balance,equipped,take,pickup,looseId,looseItems,scene,introActive,collectCase,entranceActive,collectKey,entered,owned,ordered,shopReady,furniture,stationFor,ceiling,furniturePreview,updateFurniture}",resolveDir:process.cwd()},bundle:true,write:false})
 await page.addScriptTag({content:app.outputFiles[0].text})
 await page.evaluate(()=>{
 const t=window.test
 if(t.balance()||t.ceiling.some(l=>l.intensity)||t.blocked(.02,.23)||t.stockEntries().find(r=>r.id==='plates').count)throw Error('initial empty shop')
 if(t.orderSupplies(['bread']))throw Error('early purchase')
 })
 await page.waitForTimeout(3000);await page.screenshot({path:'intro-investor.jpg'})
 await page.waitForFunction(()=>!window.test.introActive(),null,{timeout:20000})
 await page.click('#start');await page.waitForFunction(()=>!!document.pointerLockElement);await page.waitForTimeout(900)
 async function aim(x,z,tx,y,tz){
 for(let i=0;i<3;i++){await page.evaluate(([x,z,tx,y,tz])=>Object.assign(window.test.player,{x,z,y:0,yaw:Math.atan2(x-tx,z-tz),pitch:Math.atan2(y-1.65,Math.hypot(tx-x,tz-z)),vx:0,vz:0}),[x,z,tx,y,tz]);await page.waitForTimeout(250)}
 return page.locator('#hud').getAttribute('data-action')
 }
 await aim(-11.1,-10.65,-10.56,.16,-10.92)
 await page.mouse.down({button:'right'});await page.mouse.up({button:'right'})
 assert.equal(await page.evaluate(()=>window.test.balance()),150000)
 assert.equal(await page.evaluate(()=>window.test.collectCase()),false)
 assert.equal(await page.evaluate(()=>window.test.entered()),false)
 await aim(-10.74,-10.65,-10.30,.04,-10.81)
 await page.keyboard.press('e')
 await aim(3.28,-4.85,3.28,1.3,-3.5)
 await page.keyboard.press('e')
 await page.waitForFunction(()=>window.test.entranceActive(),null,{timeout:2000})
 await page.waitForTimeout(1000);await page.screenshot({path:'entrance-animation.jpg'})
 await page.waitForFunction(()=>window.test.entered()&&window.test.ceiling.every(l=>l.intensity>0),null,{timeout:7000})
 await page.evaluate(()=>Object.assign(window.test.player,{x:-1.58,z:1.75,yaw:Math.PI,pitch:-.2}))
 await page.waitForTimeout(250);await page.screenshot({path:'empty-shop.jpg'})
 await page.evaluate(()=>window.test.openComputer());await page.waitForFunction(()=>!document.getElementById('computerUI').hidden)
 assert.equal(await page.getByRole('button',{name:'Bestand',exact:true}).isDisabled(),true)
 await page.getByRole('button',{name:'Einkauf',exact:true}).click()
 assert.equal(await page.getByRole('button',{name:'Lebensmittel',exact:true}).isDisabled(),true)
 await page.getByRole('button',{name:'Möbel',exact:true}).click()
 await page.screenshot({path:'furniture-shop.jpg'})
 const furniture=await page.evaluate(()=>window.test.furniture.map(f=>f.name))
 for(const name of furniture)await page.getByRole('button',{name,exact:true}).click()
 assert.equal(await page.evaluate(()=>window.test.balance()),10000)
 assert.ok(await page.evaluate(()=>!window.test.shopReady()&&!window.test.blocked(.02,.23)))
 await page.evaluate(()=>{
 const t=window.test,back=t.doors.find(d=>d.id==='back'),boxes=()=>t.looseItems().filter(x=>x.kind==='furniturePackage')
 const none=msg=>{if(boxes().length)throw Error(msg)}
 Object.assign(t.player,{x:0,z:0,yaw:Math.PI})
 back.open=false;back.t=0;t.tick(10,true);none('spawned during shopping')
 Object.assign(t.player,{x:0,z:-11});t.tick(10);none('spawned outside near truck')
 Object.assign(t.player,{x:0,z:-4});t.tick(10);none('spawned outside shop')
 Object.assign(t.player,{x:0,z:0});back.open=true;back.t=1;t.tick(10);none('spawned with door open')
 back.open=false;back.t=.5;t.tick(10);none('spawned with door closing')
 back.t=0;t.player.yaw=0;t.tick(10);none('spawned in view')
 t.player.yaw=Math.PI
 if(t.stationFor('sauceRefill0')!=='veg'||t.stationFor('sauceRefill2')!=='veg')throw Error('sauce ownership')
 })
 await page.keyboard.press('Escape');await page.keyboard.press('Escape');await page.keyboard.press('Escape')
 await page.waitForFunction(()=>!!document.pointerLockElement,null,{timeout:5000})
 await page.waitForFunction(()=>window.test.looseItems().filter(x=>x.kind==='furniturePackage').length===6,null,{timeout:3000})
 await page.evaluate(()=>{
 const boxes=window.test.looseItems().filter(x=>x.kind==='furniturePackage')
 for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){
 const a=boxes[i].model.position,b=boxes[j].model.position
 if(Math.abs(a.x-b.x)<.70&&Math.abs(a.z-b.z)<.79)throw Error('overlapping furniture cartons')
 }
 })
 const sites={sink:[1.22,-1.80,1.22,.75,-3],prep:[.02,1.5,.02,.65,.23],grill:[-2.7,.1,-3.95,.75,.1],veg:[1,1.75,1,.65,3],drinks:[2.94,1.6,2.94,.85,3],cold:[-3.85,-1.95,-3.85,.85,-3]}
 for(const id of ['sink','prep','grill','veg','drinks','cold']){
 await page.evaluate(id=>{const t=window.test;const box=t.looseItems().find(x=>x.furnitureId===id);if(!box)throw Error('delivery '+id);t.pickup(t.looseId(box),true);if(t.equipped()!==box)throw Error('pickup '+id)},id)
 let icon=await aim(...sites[id]);if(icon!=='place')icon=await aim(...sites[id]);assert.equal(icon,'place',id)
 if(id==='prep')await page.screenshot({path:'furniture-outline.jpg'})
 assert.equal(await page.locator('#belt .bulk').count(),3)
 await page.keyboard.press('e');await page.waitForFunction(id=>window.test.owned(id),id,{timeout:2000})
 assert.equal(await page.evaluate(()=>window.test.equipped()?.kind??null),null)
 }
 assert.ok(await page.evaluate(()=>window.test.shopReady()&&window.test.blocked(.02,.23)))
 await page.evaluate(()=>window.test.openComputer());await page.waitForFunction(()=>!document.getElementById('computerUI').hidden)
 await page.getByRole('button',{name:'Einkauf',exact:true}).click()
 await page.getByRole('button',{name:'Lebensmittel',exact:true}).click()
 assert.ok(await page.getByRole('button',{name:'Fladenbrot hinzufügen'}).isVisible())
 await page.evaluate(()=>{
 const t=window.test,check=(v,m)=>{if(!v)throw Error(m)}
 Object.assign(t.player,{x:0,z:0,yaw:Math.PI});t.tick(2.2);check(t.orderSupplies(['bread','fresh0','fresh2','sauce0','plates','paper']),'paid supplies')
 t.tick(4)
 const boxes=t.looseItems().filter(x=>x.kind==='supplyBox')
 const fill=(id,station)=>{const box=boxes.find(x=>x.productId===id);t.pickup(t.looseId(box),true);t.cook(station,true);if(t.equipped()?.quantity===0)t.take()}
 fill('bread','bread0');t.cook('bread1',true);t.take()
 fill('fresh0','fresh0');fill('fresh2','fresh2');fill('sauce0','sauceRefill0');fill('plates','plate');fill('paper','paper')
 check(t.stockEntries().find(r=>r.id==='plates').count===6,'purchased plates')
 const act=id=>{const label=t.cook(id,true);check(!!label,id+' '+t.equipped()?.kind)}
 for(const i of [0,2]){act('fresh'+i);act('chop');act('knifeRack');act('chop');t.tick(1.7);act('knifeRack');act('chop');act('food'+i)}
 act('plate');act('board');act('bread0');act('grill0');act('grill0');t.tick(31);act('grill0');t.tick(.8);act('grill0');act('board')
 act('food0');act('board');check(t.equipped()?.kind==='tongs'&&!t.equipped().tongLoaded,'empty tongs remain')
 act('food2');check(t.equipped().variant===2&&t.equipped().tongLoaded,'same tongs other vegetable')
 act('board');check(!t.equipped().tongLoaded,'tongs empty again');check(t.returnHeldTong(),'return tong')
 act('food6');act('sauceRefill0');act('board');check(t.equipped()?.kind==='sauce','sauce stays')
 act('food6');act('board');check(t.equipped().recipe.contents.includes(0)&&t.equipped().recipe.contents.includes(2)&&t.equipped().recipe.contents.includes(6),'recipe correct')
 })
 assert.deepEqual(errors,[])
 console.log('Intro, key and cash, hidden furniture, gated shop, six simultaneous non-overlapping deliveries, safety gates, plates and reusable tongs/sauce passed')
}finally{await browser.close()}
