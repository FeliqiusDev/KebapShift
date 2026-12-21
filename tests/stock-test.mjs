import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1200,height:800}})
 const errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.setContent(readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,''))
 const app=await build({stdin:{contents:`import './main';import * as T from 'three';import {scene} from './art';
 import {cook,tick,resetMeal,stockEntries,startWash} from './cooking';import {equipped,take,loose,pickup,trace,looseItems} from './inventory';
 import {player,doors,panel} from './world';import {bulkSauceLevels,paperStack,panels,meatRings} from './environment';
 import {customerIndex} from './orders';
 window.test={T,scene,cook,tick,resetMeal,stockEntries,startWash,equipped,take,loose,pickup,trace,looseItems,player,doors,panel,panels,bulkSauceLevels,paperStack,meatRings,customerIndex};`,resolveDir:process.cwd()+'/src'},bundle:true,write:false})
 await page.addScriptTag({content:app.outputFiles[0].text})
 await page.evaluate(()=>{
  const t=window.test,{T,cook,tick,resetMeal,stockEntries,equipped,take,loose}=t
  const check=(v,m)=>{if(!v)throw Error(m)}
  const row=id=>stockEntries().find(r=>r.id===id)
  const count=id=>row(id).count
  const drop=()=>loose(take(),new T.Vector3(1,.02,1.8))
  const base=()=>{
   if(cook('bread0').startsWith('Leer'))cook('refillBread',true)
   cook('plate',true);cook('board',true);cook('bread0',true)
   cook('grill0',true);cook('grill0',true);tick(31);cook('grill0',true);tick(.8);cook('grill0',true);cook('board',true)
  }
  const discard=()=>{
   if(cook('trash').startsWith('Müll voll')){cook('trash',true);cook('outdoorTrash',true)}
   cook('board',true);check(equipped()?.kind==='meal','no meal to dispose')
   cook('trash',true)
   check(equipped()?.kind==='dirtyPlate','plate not retained')
   t.startWash();tick(4.1);check(equipped()?.kind==='plate','wash failed');cook('plate',true)
  }
  const oneSauceMeal=()=>{
   base();cook('food6',true);cook('board',true);discard()
  }
  resetMeal()
  check(stockEntries().length===19,'missing stock rows')
  for(const [id,n] of Object.entries({sauce0:80,sauce1:80,sauce2:80,bread:8,spit:1,fridge:0,plates:22,paper:12,ayran:24,fresh0:6,fresh1:6,fresh2:6,fresh3:6,fresh4:6,sliced0:0}))check(count(id)===n,id+' initial '+count(id)+' expected '+n)
  check(stockEntries().every(r=>r.icon.startsWith('data:image/png;base64,')),'stock PNGs missing')
  for(let i=0;i<100;i++)stockEntries()
  check(count('sauce0')===80&&row('sauce0').detail.includes('10/10'),'reading stock consumed sauce')
  for(const [station,id] of [['fresh0','fresh0'],['paper','paper'],['plate','plates'],['bread0','bread']]){
   const before=count(id);cook(station,true);check(count(id)===before,id+' pickup double counted')
   drop();check(count(id)===before,id+' loose item not counted')
   tick(.4);cook('recall',true);check(count(id)===before,id+' recall changed stock')
  }
  cook('paper',true);const refrigerated=loose(take(),new T.Vector3(-3.85,.705,-3))
  check(count('fridge')===1&&count('paper')===12,'cold storage count')
  t.pickup(refrigerated.id,true);check(count('fridge')===0&&count('paper')===12,'cold storage pickup');cook('paper',true)
  cook('fresh0',true);cook('chop0',true);check(count('fresh0')===6,'chop placement consumed raw')
  cook('knifeRack',true);cook('chop0',true);tick(2);cook('knifeRack',true)
  check(count('fresh0')===5&&count('sliced0')===2,'cut quantities')
  cook('chop0',true);check(count('sliced0')===2,'cut pickup changed quantity')
  cook('food0',true);check(count('sliced0')===2,'filling ingredient tray changed quantity')
  base();check(count('bread')===7,'allocated bread counted as free stock')
  cook('food0',true);check(count('sliced0')===2,'tong pickup changed quantity')
  cook('board',true);check(count('sliced0')===1,'vegetable portion not consumed')
  cook('paper',true);check(count('paper')===12,'paper pickup consumed paper')
  cook('board',true);check(count('paper')===11,'wrapping did not consume paper')
  discard();check(count('plates')===22&&row('plates').detail.includes('0 schmutzig'),'washing lost plate')
  // Every refill costs exactly one of ten tank units; full bottles cost none.
  resetMeal();cook('food6',true)
  const before=t.bulkSauceLevels[0].scale.y
  cook('sauceRefill0');check(t.bulkSauceLevels[0].scale.y===before,'preview drained tank')
  cook('sauceRefill0',true)
  check(row('sauce0').detail.includes('9/10')&&count('sauce0')===80,'refill accounting')
  check(Math.abs(t.bulkSauceLevels[0].scale.y-.333)<.00001,'tank did not shrink')
  cook('sauceRefill0',true);check(row('sauce0').detail.includes('9/10'),'full bottle drained tank')
  cook('food6',true);oneSauceMeal();check(count('sauce0')===79,'portion not consumed')
  cook('food6',true);cook('sauceRefill0',true)
  check(row('sauce0').detail.includes('8/10')&&count('sauce0')===72,'partial refill must cost one unit')
  cook('food6',true)
  resetMeal()
  for(let refill=0;refill<10;refill++){
   cook('food6',true);cook('sauceRefill0',true);cook('food6',true)
   check(row('sauce0').detail.includes((9-refill)+'/10'),'refill durability '+refill)
   for(let portion=0;portion<8;portion++)oneSauceMeal()
   check(count('sauce0')===(9-refill)*8,'remaining sauce portions '+refill)
  }
  check(!t.bulkSauceLevels[0].visible&&count('sauce0')===0,'empty tank still filled')
  cook('food6',true);check(cook('sauceRefill0',true).includes('leer'),'empty tank refilled')
  check(count('sauce0')===0&&row('sauce1').detail.includes('10/10'),'tank cross-contamination')
  resetMeal()
  t.check=check;t.count=count;t.row=row;t.base=base;t.discard=discard
 })

 // Consume all real paper sheets, including drawer stock, without creating any.
 await page.evaluate(()=>{
  const t=window.test,{T,cook,tick,stockEntries,equipped,looseItems,doors,panels,panel,trace,pickup,check,count,base,discard}=t
  function paper(){
   cook('paper',true)
   if(equipped()?.kind==='paper')return
   const sheet=looseItems().find(it=>it.kind==='paper'),i=sheet.home.drawer,d=doors[i]
   d.open=true;d.t=1;const transform=panel(d);panels[i].position.set(transform.x,d.y,transform.z);panels[i].rotation.y=transform.angle;panels[i].updateMatrixWorld(true)
   const candidates=looseItems().filter(it=>it.kind==='paper'&&it.home.drawer===i)
   const top=candidates.sort((a,b)=>b.model.position.y-a.model.position.y)[0]
   const origin=top.model.getWorldPosition(new T.Vector3()).add(new T.Vector3(0,.035,0))
   const hit=trace(new T.Raycaster(origin,new T.Vector3(0,-1,0),0,.1))
   check(hit.id,'paper drawer not reachable');pickup(hit.id,true)
   check(equipped()?.kind==='paper','drawer paper pickup failed')
  }
  for(let i=0;i<12;i++){
   base();cook('food6',true)
   if(cook('sauceRefill0')!=='Flasche voll')cook('sauceRefill0',true)
   cook('board',true);paper();cook('board',true)
   check(count('paper')===11-i,'paper count after wrap '+i)
   discard()
  }
  check(count('paper')===0&&t.paperStack.every(g=>!g.visible),'paper did not run out visibly')
  check(cook('paper',true).includes('aufgebraucht'),'empty paper hint points to nonexistent stock')
  check(!equipped()&&count('paper')===0,'empty paper stack generated paper')
  t.resetMeal();check(count('paper')===12&&count('plates')===22&&count('sauce0')===80,'reset did not restore supplies')
 })

 await page.evaluate(()=>{
  const t=window.test,{cook,tick,count,row,base,doors,check}=t
  for(let i=0;i<2;i++){cook('fresh'+i,true);cook('chop'+i,true)}
  cook('knifeRack',true);cook('chop0',true);tick(3.3);cook('knifeRack',true)
  for(let i=0;i<2;i++){cook('chop'+i,true);cook('food'+i,true)}
  base()
  for(const i of [0,1]){cook('food'+i,true);cook('board',true)}
  cook('tool',true);cook('spit',true);tick(.8);cook('board',true);cook('tool',true)
  cook('food6',true);cook('sauceRefill0',true);cook('board',true)
  check(row('spit').detail.includes('57'),'carved portion not reflected')
  cook('paper',true);cook('board',true)
  const hatch=doors.find(d=>d.id==='hatch');hatch.open=true;hatch.t=1
  cook('board',true);cook('pass',true)
  const drinks=doors.find(d=>d.id==='drinks');drinks.open=true;drinks.t=1
  cook('ayran',true);check(count('ayran')===24,'Ayran pickup reduced total')
  cook('drinkPass',true);check(count('ayran')===24,'Ayran pass lost item')
  cook('bell',true)
  for(let i=0;i<80&&t.customerIndex()===0;i++)tick(.1)
  check(t.customerIndex()===1,'customer handoff did not complete')
  check(count('ayran')===23,'served Ayran not consumed')
  check(count('plates')===22&&row('plates').detail.includes('1 schmutzig'),'served plate lost/cleaned')
  check(count('bread')===7&&count('paper')===11,'served food counted again')
  t.resetMeal()
 })

 await page.click('#start');await page.waitForFunction(()=>!!document.pointerLockElement)
 await page.evaluate(()=>{
  const x=-1.58,z=1.94
  Object.assign(window.test.player,{x,z,yaw:Math.PI,pitch:Math.atan2(1.168-1.65,2.872-z),y:0,vy:0,vx:0,vz:0})
 })
 await page.waitForFunction(()=>document.querySelector('#hud span').textContent.includes('PC benutzen'))
 await page.keyboard.press('e');await page.locator('#computerUI').waitFor({state:'visible'})
 await page.keyboard.press('Enter')
 const table=page.locator('#computerStock')
 await table.waitFor({state:'visible'})
 await page.waitForFunction(()=>document.querySelector('#computerStock').querySelectorAll('[data-stock-id]').length===19)
 await page.waitForTimeout(150)
 await page.screenshot({path:'stock-first-page.jpg'})
 assert.equal(await table.locator('[data-stock-id="bread"]').getAttribute('data-count'),'8')
 await page.evaluate(()=>{window.test.cook('bread0',true);window.test.cook('trash',true)})
 await page.waitForFunction(()=>document.querySelector('[data-stock-id="bread"]').dataset.count==='7')
 await page.keyboard.press('ArrowDown');assert.equal(await table.getAttribute('data-offset'),'1')
 await page.keyboard.press('End');assert.equal(await table.getAttribute('data-offset'),'15')
 await page.screenshot({path:'stock-last-page.jpg'})
 await page.keyboard.press('Home');assert.equal(await table.getAttribute('data-offset'),'0')
 const rect=await table.boundingBox();await page.mouse.move(rect.x+rect.width/2,rect.y+rect.height/2)
 await page.mouse.wheel(0,120)
 await page.waitForFunction(()=>document.querySelector('#computerStock').dataset.offset==='1')
 await page.keyboard.press('PageDown');assert.equal(await table.getAttribute('data-offset'),'5')
 await page.keyboard.press('Escape');assert.equal(await page.locator('#computerPageTitle').innerText(),'Kebab OS')
 await page.keyboard.press('Escape');await page.waitForFunction(()=>!!document.pointerLockElement&&!document.querySelector('#hud').hidden)
 assert.equal(await page.locator('main').isVisible(),false)
 assert.deepEqual(errors,[])
 console.log('Stock passed: initial totals/PNGs, storage/hotbar/loose conservation, fridge detection, raw/prepared vegetables, bread allocation, wrapping, plate reuse, ten sauce refills/80 portions, partial/full/empty tank rules and visuals, twelve finite paper sheets, customer handoff/Ayran consumption, reset, live PC updates and keyboard/wheel scrolling.')
}finally{await browser.close()}
