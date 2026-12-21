import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1200,height:800}})
 const errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.setContent(readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,''))
 const app=await build({stdin:{contents:`import './main';
 import * as T from 'three';import {player} from './world';import {cook} from './cooking';import {equipped} from './inventory';
 import {pcScreen} from './environment';import {openComputer,closeComputer,computerActive,computerOpening,setComputerAccess} from './computer';
 import {LocalComputerAccess} from './computer-access';
 window.test={T,player,cook,equipped,pcScreen,openComputer,closeComputer,computerActive,computerOpening,setComputerAccess,LocalComputerAccess};`,resolveDir:process.cwd()+'/src'},bundle:true,write:false})
 await page.addScriptTag({content:app.outputFiles[0].text})
 await page.evaluate(async()=>{
  const {LocalComputerAccess}=window.test
  const lock=new LocalComputerAccess()
  const [a,b]=await Promise.all([lock.acquire('a'),lock.acquire('b')])
  if(!a||b)throw Error('multiple PC owners')
  lock.release({...a,ownerId:'b'});if(await lock.acquire('b'))throw Error('foreign release')
  lock.release(a);const next=await lock.acquire('b');if(!next)throw Error('release failed')
  lock.release(a);if(await lock.acquire('a'))throw Error('stale release')
  lock.release(next)
 })
 await page.click('#start');await page.waitForFunction(()=>!!document.pointerLockElement)
 await page.evaluate(()=>window.test.cook('knifeRack',true))
 async function aimPC(){
  await page.evaluate(()=>{
   const {player}=window.test,x=-1.58,z=1.94
   Object.assign(player,{x,z,yaw:Math.PI,pitch:Math.atan2(1.168-1.65,2.872-z),y:0,vy:0,vx:0,vz:0})
  })
  await page.waitForFunction(()=>document.querySelector('#hud span').textContent.includes('PC benutzen'))
 }
 const ui=page.locator('#computerUI'),title=page.locator('#computerPageTitle')
 const stock=ui.getByRole('button',{name:'Bestand',exact:true})
 const shop=ui.getByRole('button',{name:'Einkauf',exact:true})
 await aimPC();await page.keyboard.press('e');await ui.waitFor({state:'visible'})
 assert.equal(await page.evaluate(()=>!!document.pointerLockElement),false)
 assert.equal(await title.innerText(),'Kebab OS')
 assert.equal(await stock.getAttribute('aria-current'),'true')
 await page.screenshot({path:'computer-home.jpg'})
 const position=await page.evaluate(()=>({...window.test.player}))
 assert.equal(await page.locator('#hud').isVisible(),false)
 assert.equal(await page.evaluate(()=>window.test.equipped().model.visible),false)
 await page.keyboard.press('w');await page.keyboard.press('Space');await page.keyboard.press('Digit2');await page.keyboard.press('q')
 await page.waitForTimeout(100)
 assert.deepEqual(await page.evaluate(()=>({...window.test.player})),position)
 assert.equal(await page.evaluate(()=>window.test.equipped().kind),'knife')
 await page.keyboard.press('ArrowDown');assert.equal(await shop.getAttribute('aria-current'),'true')
 await page.keyboard.press('Enter');assert.equal(await title.innerText(),'Einkauf')
 assert.equal(await stock.isVisible(),false)
 await page.screenshot({path:'computer-shop.jpg'})
 await page.keyboard.down('Escape');await page.keyboard.down('Escape')
 assert.equal(await title.innerText(),'Kebab OS')
 assert.equal(await ui.isVisible(),true,'held submenu Escape closed PC')
 await page.keyboard.up('Escape')
 assert.equal(await shop.getAttribute('aria-current'),'true')
 await page.keyboard.press('ArrowUp');await page.keyboard.press('Enter')
 assert.equal(await title.innerText(),'Bestand')
 await page.keyboard.press('Escape');assert.equal(await title.innerText(),'Kebab OS')
 await shop.click();assert.equal(await title.innerText(),'Einkauf')
 await page.keyboard.press('Escape');await stock.click();assert.equal(await title.innerText(),'Bestand')
 await page.keyboard.press('Escape')
 for(const [width,height] of [[390,844],[844,390],[1200,800]]){
  await page.setViewportSize({width,height});await page.waitForTimeout(300)
  assert.equal(await ui.isVisible(),true)
  const rect=await stock.boundingBox()
  assert.ok(rect.x>=0&&rect.y>=0&&rect.x+rect.width<=width&&rect.y+rect.height<=height,'PC menu exceeds viewport')
 }
 await page.evaluate(()=>{
  window.pcPauseOpened=false
  window.pcPauseObserver=new MutationObserver(()=>{if(!document.querySelector('main').hidden)window.pcPauseOpened=true})
  window.pcPauseObserver.observe(document.querySelector('main'),{attributes:true,attributeFilter:['hidden']})
 })
 await page.keyboard.down('Escape');await ui.waitFor({state:'hidden'})
 await page.waitForTimeout(100)
 await page.keyboard.down('Escape') // OS repeat from the same held key.
 await page.waitForTimeout(200)
 assert.equal(await page.locator('main').isVisible(),false,'held PC Escape opened game menu')
 assert.equal(await page.evaluate(()=>!!document.pointerLockElement),false,'mouse rebound before Escape release')
 await page.keyboard.down('Escape')
 await page.keyboard.up('Escape')
 await page.waitForFunction(()=>!!document.pointerLockElement)
 await page.waitForFunction(()=>!document.querySelector('#hud').hidden)
 await page.waitForTimeout(300)
 assert.equal(await page.evaluate(()=>!!document.pointerLockElement),true)
 assert.equal(await page.locator('main').isVisible(),false)
 assert.equal(await page.evaluate(()=>window.pcPauseOpened),false,'PC exit flashed game menu')
 await page.evaluate(()=>window.pcPauseObserver.disconnect())
 // A genuinely new Escape outside the PC still opens the normal pause menu.
 await page.keyboard.press('Escape')
 await page.waitForFunction(()=>!document.querySelector('main').hidden)
 await page.waitForTimeout(1200)
 await page.click('#start');await page.waitForFunction(()=>!!document.pointerLockElement)
 assert.equal(await page.evaluate(()=>window.test.equipped().kind),'knife')
 // Open the same PC with a real left click, without opening a submenu through it.
 await aimPC();await page.mouse.down();await page.mouse.up();await ui.waitFor({state:'visible'})
 assert.equal(await title.innerText(),'Kebab OS')
 await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
 await ui.waitFor({state:'hidden'});assert.equal(await page.locator('main').isVisible(),true)
 await page.click('#start');await page.waitForFunction(()=>!!document.pointerLockElement)
 await aimPC();await page.keyboard.press('e');await ui.waitFor({state:'visible'})
 await page.keyboard.press('Escape');await page.waitForFunction(()=>!!document.pointerLockElement)
 await page.waitForFunction(()=>!document.querySelector('#hud').hidden)
 // Denied and late grants: no modal opens and a late grant is released once.
 await page.evaluate(()=>{
  window.test.setComputerAccess({acquire:async()=>null,release:()=>{}},'other-player')
 })
 await aimPC();await page.keyboard.press('e')
 await page.waitForFunction(()=>document.querySelector('#hud span').textContent.includes('bereits benutzt'))
 assert.equal(await ui.isVisible(),false)
 await page.evaluate(async()=>{
  const t=window.test
  let resolveGrant
  window.released=0
  t.setComputerAccess({acquire:()=>new Promise(resolve=>resolveGrant=resolve),release:()=>window.released++},'late-player')
  const opening=t.openComputer()
  if(!t.computerOpening())throw Error('no pending grant')
  t.closeComputer(false)
  resolveGrant({ownerId:'late-player',token:'late'})
  await opening
  if(t.computerActive()||t.computerOpening()||window.released!==1)throw Error('late grant leaked')
  t.setComputerAccess(new t.LocalComputerAccess(),'local-player')
 })
 await page.evaluate(async()=>{await window.test.openComputer();window.test.closeComputer()})
 await page.waitForTimeout(1000)
 await page.waitForFunction(()=>!!document.pointerLockElement,{},{timeout:2500})
 assert.equal(await page.locator('main').isVisible(),false,'immediate PC close opened pause menu')
 assert.deepEqual(errors,[])
 console.log('PC passed: real E/LMB, camera view, arrows/Enter/click, nested and held/repeating Escape without pause-menu flashes, new outside Escape pauses, game control/held item protection, resize, pointer-lock return, blur/reopen, exclusive owners, stale releases, denial and cancelled async grants.')
}finally{await browser.close()}
