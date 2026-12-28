import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1280,height:800}})
 const errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.setContent(readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,''))
 const app=await build({stdin:{contents:"import './main';import {player,doors,deliveryGround,deliveryX,deliveryZ,step} from './world';import {cook,tick,stockEntries,resetMeal,useLoose} from './cooking';import {openComputer} from './computer';import {products,orderSupplies,deliveryBusy,openPackage,SupplyBox} from './supply';import {balance} from './orders';import {equipped,take,give,loose,looseItems,looseId,pickup,hotkey} from './inventory';import {ayranStock,meatRings,freshStock,loaves,paperStack,bulkSauceLevels} from './environment';import * as T from 'three';window.test={player,doors,deliveryGround,step,cook,tick,stockEntries,resetMeal,useLoose,openComputer,products,orderSupplies,deliveryBusy,openPackage,SupplyBox,balance,equipped,take,give,loose,looseItems,looseId,pickup,hotkey,ayranStock,meatRings,freshStock,loaves,paperStack,bulkSauceLevels,T}",resolveDir:process.cwd()+'/src'},bundle:true,write:false})
 await page.addScriptTag({content:app.outputFiles[0].text})
 await page.evaluate(()=>{
 const t=window.test
 const check=(v,m)=>{if(!v)throw Error(m)}
 check(t.balance()===10000,'start balance')
 check([...t.ayranStock,...t.meatRings,...t.freshStock.flat(),...t.loaves.flat(),...t.paperStack,...t.bulkSauceLevels].every(o=>!o.visible),'all supplies empty')
 check(!t.orderSupplies([]),'empty basket')
 check(!t.orderSupplies(Array(13).fill('bread')),'delivery limit')
 })
 await page.click('#start');await page.waitForFunction(()=>!!document.pointerLockElement);await page.waitForTimeout(900)
 await page.evaluate(()=>window.test.openComputer())
 await page.waitForFunction(()=>!document.getElementById('computerUI').hidden)
 await page.getByRole('button',{name:'Einkauf',exact:true}).click()
 await page.getByRole('button',{name:'Fladenbrot hinzufügen'}).click()
 await page.getByRole('button',{name:'Tomaten hinzufügen'}).click()
 await page.getByRole('button',{name:'Tomaten entfernen'}).click()
 await page.getByRole('button',{name:'Tomaten hinzufügen'}).click()
 await page.screenshot({path:'supply-shop.jpg'})
 await page.getByRole('button',{name:'Bestellen',exact:true}).click()
 assert.equal(await page.evaluate(()=>window.test.balance()),9280)
 await page.keyboard.press('Escape');await page.keyboard.press('Escape')
 await page.waitForTimeout(1200)
 await page.evaluate(()=>{
 const t=window.test
 if(!t.deliveryGround(t.deliveryX,t.deliveryZ))t.tick(4)
 if(t.looseItems().filter(x=>x.kind==='supplyBox').length!==2)throw Error('delivery')
 Object.assign(t.player,{x:t.deliveryX+4,z:t.deliveryZ,y:0,yaw:Math.PI/2,vx:0,vz:0})
 for(let i=0;i<120;i++)t.step(.008,0,-1,false,false)
 if(t.player.y<.65||t.player.x>t.deliveryX+2)throw Error('ramp '+JSON.stringify(t.player))
 })
 await page.evaluate(()=>Object.assign(window.test.player,{x:4.7,z:-9.8,y:0,yaw:1.04,pitch:.08,vx:0,vz:0}))
 await page.waitForTimeout(350);await page.screenshot({path:'supply-truck.jpg'})
 await page.waitForFunction(()=>!!document.pointerLockElement,null,{timeout:5000})
 async function aim(x,z,y,tx,ty,tz){
 for(let i=0;i<3;i++){await page.evaluate(([x,z,y,tx,ty,tz])=>Object.assign(window.test.player,{x,z,y,yaw:Math.atan2(x-tx,z-tz),pitch:Math.atan2(ty-y-1.65,Math.hypot(tx-x,tz-z)),vx:0,vz:0,vy:0}),[x,z,y,tx,ty,tz]);await page.waitForTimeout(350)}
 return page.locator('#hud').getAttribute('data-action')
 }
 const pos=await page.evaluate(()=>window.test.looseItems().find(x=>x.productId==='bread').model.position.toArray())
 let pickupHint='';for(let n=0;n<3&&pickupHint!=='grab';n++)pickupHint=await aim(pos[0]+1.25,pos[2],.72,pos[0],.85,pos[2]);assert.equal(pickupHint,'grab')
 await page.keyboard.press('e');assert.equal(await page.evaluate(()=>window.test.equipped()?.kind),'supplyBox')
 let placeHint='';for(let n=0;n<3&&placeHint!=='place';n++)placeHint=await aim(.8,-4.5,0,.8,0,-5.35);assert.equal(placeHint,'place');await page.keyboard.press('e');assert.equal(await page.evaluate(()=>window.test.equipped()?.kind??null),null)
 await page.waitForTimeout(800)
 const dropped=await page.evaluate(()=>{const b=window.test.looseItems().find(it=>it.productId==='bread');return b.model.position.toArray()})
 let openHint='';for(let n=0;n<4&&openHint!=='grab';n++)openHint=await aim(.8,-4.5,0,dropped[0],dropped[1]+.14,dropped[2]);assert.ok(openHint==='grab',openHint)
 await page.mouse.down({button:'right'});await page.mouse.up({button:'right'})
 assert.ok(await page.evaluate(()=>window.test.looseItems().find(x=>x.productId==='bread').opened))
 await page.keyboard.press('e');assert.equal(await page.evaluate(()=>window.test.equipped()?.kind),'raw')
 await page.evaluate(()=>{
 const t=window.test,check=(v,m)=>{if(!v)throw Error(m)}
 t.resetMeal()
 const ids=t.products.map(p=>p.id)
 check(t.orderSupplies(ids),'full order');check(!t.orderSupplies(['bread']),'duplicate delivery')
 t.tick(4)
 const boxes=t.looseItems().filter(x=>x.kind==='supplyBox')
 check(boxes.length===12,'manifest')
 // Move purchased boxes through their actual inventory ownership.
 const find=id=>boxes.find(x=>x.productId===id)
 // Fresh supplies can be opened and extracted separately from the package.
 const tomato=find('fresh0');const stored=t.looseItems().find(x=>x===tomato)
 check(stored.quantity===6,'initial package quantity')
 // Actual boxes are extracted through the same loose item route via IDs below.
 const fresh=tomato;const o={id:t.looseId(fresh)}
 check(t.openPackage(o.id)&&fresh.opened,'open package')
 t.useLoose(o.id,true)
 check(t.equipped().kind==='fresh'&&fresh.quantity===5,'one unit')
 t.cook('fresh0',true)
 check(t.freshStock[0].filter(x=>x.visible).length===1,'return raw produce')
 const fill=(id,station)=>{const box=find(id);const key=t.looseId(box);check(key,'delivery box '+id);t.pickup(key,true);check(t.equipped()===box,'pickup '+id);t.cook(station,true);return box}
 let bread=fill('bread','bread0');check(bread.quantity===4&&t.equipped()===bread,'partial transfer')
 t.cook('bread1',true);check(t.equipped()?.quantity===0&&t.loaves.flat().every(x=>x.visible),'both bread crates');t.take()
 fill('fresh1','fresh1');check(t.freshStock[1].every(x=>x.visible),'bulk vegetables');t.take()
 fill('sauce0','sauceRefill0');check(t.bulkSauceLevels[0].visible,'bulk sauce');t.take()
 fill('paper','paper');check(t.paperStack.every(x=>x.visible),'paper');t.take()
 const door=t.doors.find(d=>d.id==='drinks');door.open=true;door.t=1
 fill('ayran','ayran');check(t.ayranStock.filter(x=>x.visible).length===t.products.find(p=>p.id==='ayran').units,'ayran');t.take()
 fill('spit','spitRack0');check(t.equipped()?.quantity===0,'hang spare');t.take()
 t.cook('spitRack0',true);check(t.equipped().kind==='replacementSpit','retrieve spare');t.cook('spit',true)
 check(t.meatRings.every(x=>x.visible),'install meat')
 const cold=t.doors.find(d=>d.id==='cold');cold.open=true;cold.t=1
 let box=fill('fresh4','coldShelf0');check(!t.equipped()&&box.model.position.x===-3.85,'align cold shelf')
 box=fill('fresh3','supplyShelf1');check(!t.equipped()&&box.model.position.z===-3.15,'align dry shelf')
 // Cook a real order using only paid stock, including the remaining tomato box.
 t.openPackage(t.looseId(tomato));t.pickup(t.looseId(tomato),true);t.cook('fresh0',true);t.take()
 const hatch=t.doors.find(d=>d.id==='hatch');hatch.open=true;hatch.t=1
 const act=id=>{const label=t.cook(id,true);check(label&&!label.includes('voll'),id+' '+label+' held '+t.equipped()?.kind)}
 act('ayran');act('drinkPass');act('plate');act('board');act('bread0');act('grill0');act('grill0');t.tick(31);act('grill0');t.tick(.8);act('grill0');act('board')
 for(const i of [0,1]){act('fresh'+i);act('chop');act('knifeRack');act('chop');t.tick(1.7);act('knifeRack');act('chop');act('food'+i);act('food'+i);act('board')}
 act('tool');act('spit');t.tick(.8);act('board');act('tool');act('food6');act('sauceRefill0');act('board');act('paper');act('board');act('board');act('pass');act('bell')
 const before=t.balance();for(let i=0;i<80;i++)t.tick(.12)
 check(t.balance()===before+950,'paid order from bought stock')
 })
 assert.deepEqual(errors,[])
 console.log('Balance, empty stocks, checkout, delivery, ramp, box opening, refrigerator, racks and replenishment passed')
}finally{await browser.close()}
