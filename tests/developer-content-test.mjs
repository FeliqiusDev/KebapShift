import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {chromium} from 'playwright-core'

const release=readFileSync('dist/index.html','utf8')
const appPath=release.match(/<script[^>]+type="module"[^>]+src="([^"]+)"/)[1]
const app=readFileSync('dist'+appPath,'utf8')
const standalone=readFileSync('Spielen.html','utf8')
for(const marker of ['yardPolo','slickBlondWave','yardCigarette','hiddenSauceBottle','mysteryBottle','yardOil','guestOilDroplets','yellowHair','yellowSauce','Yellow sauce']){
 assert.ok(!app.includes(marker),`Public build contains ${marker}`)
 assert.ok(standalone.includes(marker),`Developer build is missing ${marker}`)
}

const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage()
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 await page.route('https://kebap-shift.de/**',route=>{
  const path=new URL(route.request().url()).pathname
  if(path==='/')return route.fulfill({contentType:'text/html',body:release})
  if(path===appPath)return route.fulfill({contentType:'text/javascript',body:app})
  return route.fulfill({status:404})
 })
 await page.goto('https://kebap-shift.de/')
 await page.locator('#options').click()
 await page.locator('#language').selectOption('de')
 await page.locator('aside > button').click()
 assert.equal(await page.locator('#start').textContent(),'Neues Spiel')
 assert.deepEqual(errors,[])
}finally{
 await browser.close()
}
console.log('Public bundle contains no developer content and starts on the official origin')
