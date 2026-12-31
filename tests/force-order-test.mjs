import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'

const app=await build({stdin:{resolveDir:process.cwd()+'/src',contents:`
 import './main'
 import {frozenShelves} from './environment'
 import {currentOrder} from './orders'
 window.check={frozenShelves,currentOrder}
`},bundle:true,write:false})
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true})
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 await page.route('http://localhost:5173/',route=>route.fulfill({contentType:'text/html',body:readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,'')}))
 await page.goto('http://localhost:5173/')
 await page.addScriptTag({content:app.outputFiles[0].text})
 await page.locator('#skip').tap()
 await page.waitForFunction(()=>document.querySelector('main').hidden)
 await page.evaluate(()=>{check.frozenShelves[0][0].visible=true})
 await page.keyboard.press('k')
 await page.locator('#forceOrder').waitFor({state:'visible'})
 assert.equal(await page.locator('#forceOrderDrinks input[value="cola"]').isDisabled(),true,'unavailable drink is disabled')
 assert.equal(await page.locator('#forceOrderMainOptions input[value="durum"]').isDisabled(),true,'unavailable durum is disabled')
 await page.locator('#forceOrderMainOptions input[value="kebab"]').check()
 await page.locator('#forceOrderIngredients select').first().selectOption('2')
 await page.locator('#forceOrderSauces input[type="checkbox"]').first().check()
 await page.locator('#forceOrderDrinks input[value="ayran"]').check()
 await page.locator('#forceOrderFries input').check()
 await page.locator('#forceOrderApply').click()
 const order=await page.evaluate(()=>check.currentOrder())
 assert.equal(!!order.durum,false)
 assert.equal(order.fries,'side')
 assert.deepEqual(order.contents,[0])
 assert.deepEqual(order.extras,[{ingredient:0,quantity:1}])
 assert.deepEqual(order.sauces,[6])
 assert.equal(order.ayran,true)
 assert.equal(await page.locator('#forceOrder').isHidden(),true,'applying closes the editor')
 await page.keyboard.press('k')
 await page.locator('#forceOrder').waitFor({state:'visible'})
 await page.keyboard.press('Escape')
 assert.equal(await page.locator('#forceOrder').isHidden(),true,'Escape closes the editor')
 await page.setViewportSize({width:390,height:700})
 await page.keyboard.press('k')
 await page.locator('#forceOrder').waitFor({state:'visible'})
 const mobileLayout=await page.evaluate(()=>{
  const panel=document.querySelector('#forceOrderPanel'),body=document.querySelector('#forceOrderBody'),rect=panel.getBoundingClientRect()
  return {bottom:rect.bottom,screen:innerHeight,scrolls:body.scrollHeight>body.clientHeight,columns:getComputedStyle(document.querySelector('#forceOrderIngredients')).gridTemplateColumns}
 })
 assert.ok(mobileLayout.bottom<=mobileLayout.screen,'dialog fits the mobile viewport')
 assert.equal(mobileLayout.scrolls,true,'dialog content scrolls on mobile')
 assert.equal(mobileLayout.columns.split(' ').length,1,'ingredients use a single mobile column')
 await page.keyboard.press('Escape')
 assert.deepEqual(errors,[])
 console.log('Force order editor: current order, stock limits, fries, ingredients, sauces, drink and close controls passed')
}finally{await browser.close()}
