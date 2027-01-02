
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {basename} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {testApi} from './d1-test-adapter.mjs'

const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
const api=await testApi()
const origin='https://kebap.test'
const errors=[],unexpected=[]
function observe(page){
 page.on('pageerror',error=>errors.push(error.message))
 page.on('request',request=>{
  const url=new URL(request.url())
  if(url.origin!==origin&&url.protocol!=='file:'&&url.protocol!=='data:')unexpected.push(url.toString())
 })
}
async function pages(viewport,options={}){
 const page=await browser.newPage({viewport,...options})
 observe(page)
 await page.addInitScript(()=>{
  const setInterval=window.setInterval.bind(window)
  window.setInterval=(callback,delay,...args)=>{
   if(delay===300000)window.tickAutosave=()=>callback(...args)
   return setInterval(callback,delay,...args)
  }
 })
 await page.route(origin+'/**',async route=>{
  const request=route.request()
  const {pathname}=new URL(request.url())
  if(pathname.startsWith('/api/game/')){
   const response=await api(new Request(request.url(),{method:request.method(),headers:await request.allHeaders(),body:request.postData()}))
   await route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:await response.text()})
  }else if(pathname.startsWith('/assets/')&&pathname.endsWith('.js')){
   await route.fulfill({contentType:'text/javascript',body:readFileSync('dist/assets/'+basename(pathname))})
  }else if(pathname==='/'){
   await route.fulfill({contentType:'text/html',body:readFileSync('dist/index.html')})
  }else await route.fulfill({status:404,body:''})
 })
 await page.goto(origin)
 await page.waitForFunction(()=>document.getElementById('load').textContent==='Load / Join Game')
 return page
}
async function checkSettings(page){
 await page.locator('#options').click()
 for(const tab of ['gameTab','editTab','gameTab']){
  await page.locator('#'+tab).click()
  assert.equal(await page.locator('main>section button:visible,#legalFooter :visible,main>h1:visible').count(),0)
  assert.ok(await page.locator('.menu-version').isVisible())
 }
 await page.locator('aside > button').click()
 assert.ok(await page.locator('#options').isVisible())
 assert.ok(await page.locator('#legalFooter').isVisible())
}
async function language(page,lang){
 await checkSettings(page)
 await page.locator('#options').click()
 await page.locator('#language').selectOption(lang)
 await page.locator('aside > button').click()
}
async function open(page,id,title){
 await page.locator('#'+id+'Button').click()
 const panel=page.getByRole('dialog',{name:title,exact:true})
 assert.ok(await panel.isVisible())
 assert.equal(await page.locator('main > h1').isVisible(),false)
 assert.equal(await page.locator('.menu-version').isVisible(),false)
 assert.equal(await page.locator('#start').isVisible(),false)
 assert.equal(await page.evaluate(()=>document.activeElement.id),'legalContent')
 assert.equal(await page.locator('#legalContent').evaluate(el=>el.scrollTop),0)
}
async function layout(page){
 const result=await page.evaluate(()=>{
  const box=id=>document.getElementById(id).getBoundingClientRect()
  const showing=!document.getElementById('legalPanel').hidden
  if(!showing){
   const footer=box('legalFooter'),a=box('privacyButton'),b=box('imprintButton')
   const version=document.querySelector('.menu-version').getBoundingClientRect()
   const menu=document.querySelector('main > section').getBoundingClientRect()
   const youtube=box('youtubeChannel')
   const overlap=(x,y)=>x.left<y.right&&x.right>y.left&&x.top<y.bottom&&x.bottom>y.top
   return {ok:footer.top>=menu.bottom&&Math.abs((a.left+b.right)/2-innerWidth/2)<1&&
    !overlap(a,version)&&!overlap(b,version)&&(!youtube.width||youtube.top>=0&&youtube.right<=innerWidth&&!overlap(youtube,menu))}
  }
  const panel=box('legalPanel'),back=box('legalBack'),scroll=document.getElementById('legalContent')
  return {ok:panel.left>=0&&panel.right<=innerWidth+.02&&panel.top>=0&&back.bottom<=innerHeight+.02&&
   scroll.clientHeight>70&&scroll.scrollWidth===scroll.clientWidth}
 })
 assert.ok(result.ok,'layout at '+JSON.stringify(page.viewportSize()))
}
function verifyProvider(content){
 assert.match(content,/rezan works\s*Rezan Yalcin\s*Acherstraße 22/)
 assert.doesNotMatch(content,/Einzelunternehmen|Sole proprietorship|Handelsregistereintrag|Commercial register entry|\be\.K\.|Registergericht|Registernummer|Register Court|Registration Number|\bHRA\b/i)
}
const taxNumberPattern=/^\d{3}\/\d{4}\/\d{4}$/
async function privacy(page,lang){
 const en=lang==='en'
 await open(page,'privacy',en?'Privacy Policy':'Datenschutzerklärung')
 assert.equal(await page.locator('#legalContent h3').count(),21)
 assert.equal(await page.locator('#legalContent h4').count(),11)
 assert.equal(await page.locator('.legal-callout h3').textContent(),en?'16. Right to Object':'16. Widerspruchsrecht')
 const content=await page.locator('#legalContent').textContent()
 assert.match(content,/Felix Mertens/)
 assert.match(content,lang==='en'?/Technical Development and Maintenance/:/Technische Entwicklung und Betreuung/)
 verifyProvider(content)
 assert.equal(await page.locator('#legalContent p').filter({hasText:taxNumberPattern}).count(),0)
 for(const value of ['__Host-kebap-session','kebap.language','kebap.look.1','SameSite=Strict','Cloudflare D1','25','30','poststelle@ldi.nrw.de','LieferAli'])
  assert.ok(content.includes(value),value)
 await layout(page)
 await page.keyboard.press('End')
 assert.ok(await page.locator('#legalContent').evaluate(el=>el.scrollHeight-el.scrollTop-el.clientHeight<2))
 assert.ok(await page.locator('#legalBack').isVisible())
 await page.keyboard.press('Home')
 assert.equal(await page.locator('#legalContent').evaluate(el=>el.scrollTop),0)
}
async function imprint(page,lang){
 await open(page,'imprint',lang==='en'?'Legal Notice':'Impressum')
 const license=await page.locator('#legalContent pre').textContent()
 assert.equal(license,readFileSync('node_modules/three/LICENSE','utf8').replace(/\r\n/g,'\n'))
 assert.equal(await page.locator('#legalContent a[href="tel:+491727791861"]').count(),1)
 assert.equal(await page.locator('#legalContent a[href="mailto:Work@rezan.me"]').count(),1)
 const support=page.locator('#legalContent a[href="mailto:kebapshift@gmx.de"]')
 assert.equal(await support.textContent(),'kebapshift@gmx.de')
 assert.match(await support.locator('..').textContent(),lang==='en'?/Support and feedback/:/Support und Feedback/)
 const content=await page.locator('#legalContent').textContent()
 assert.match(content,/Felix Mertens/)
 assert.match(content,lang==='en'?/Technical Development and Maintenance/:/Technische Entwicklung und Betreuung/)
 verifyProvider(content)
 assert.match(content,/LieferAli.*Lieferando/)
 const taxHeading=page.getByRole('heading',{name:lang==='en'?'Tax number':'Steuernummer',exact:true})
 assert.match(await taxHeading.locator('xpath=following-sibling::p').textContent(),taxNumberPattern)
 assert.ok(await page.locator('#legalContent a[href^="https:"]').evaluateAll(links=>links.every(link=>link.target==='_blank'&&link.rel==='noopener noreferrer')))
}
try{
 for(const path of ['dist/impressum.html','dist/legal-notice.html'])
  assert.match(readFileSync(path,'utf8'),/href="mailto:kebapshift@gmx\.de"/)
 const page=await pages({width:1920,height:1080})
 assert.equal(await page.locator('.menu-version').textContent(),'Version 1.0.5')
 const patchNotes=page.locator('#patchNotesButton')
 assert.equal(await patchNotes.textContent(),'Patch Notes')
 assert.equal(await page.locator('main>section>button:visible').last().getAttribute('id'),'patchNotesButton')
 const [patchSize,settingsSize]=await Promise.all([patchNotes.boundingBox(),page.locator('#options').boundingBox()])
 assert.deepEqual([patchSize.width,patchSize.height],[settingsSize.width,settingsSize.height])
 await patchNotes.click()
 assert.equal(await page.locator('#legalTitle').textContent(),'Patch Notes')
 assert.ok(await page.locator('main>h1').isHidden())
 assert.equal(await page.locator('.release-entry h3').first().textContent(),'Version 1.0.5')
 assert.equal(await page.locator('.release-entry h4').first().textContent(),'Dishwasher and Blender')
 assert.deepEqual(await page.locator('.release-entry').evaluateAll(entries=>entries.map(entry=>entry.querySelectorAll('li').length)),[3,5,8,5,2,9])
 assert.doesNotMatch(await page.locator('.release-entry').allTextContents().then(entries=>entries.join(' ')),/spectator mode|skip to game|start test shift|developer mode|entwicklermodus/i)
 assert.doesNotMatch(await page.locator('.release-entry').first().textContent(),/arrow|checkmark|Pfeil|Haken/i)
 if(process.env.KEBAP_PATCH_REVIEW)await page.screenshot({path:process.env.KEBAP_PATCH_REVIEW+'/kebap-patch-notes.jpg'})
 await page.keyboard.press('Escape')
 assert.equal(await page.evaluate(()=>document.activeElement.id),'patchNotesButton')
 const channel='https://www.youtube.com/@KebapShift'
 const youtube=page.getByRole('link',{name:'Kebap Shift on YouTube'})
 assert.equal(await youtube.getAttribute('href'),channel)
 await page.context().route(channel,route=>route.fulfill({contentType:'text/html',body:'<p>Channel link test</p>'}))
 const [channelTab]=await Promise.all([page.waitForEvent('popup'),youtube.click()])
 await channelTab.waitForURL(channel)
 await channelTab.close()
 await layout(page)
 const logo=await page.locator('main>h1').evaluate(el=>el.offsetTop)
 const menu=await page.locator('main>section').evaluate(el=>el.offsetTop)
 await page.locator('#legalFooter').evaluate(el=>el.style.display='none')
 assert.equal(await page.locator('main>h1').evaluate(el=>el.offsetTop),logo)
 assert.equal(await page.locator('main>section').evaluate(el=>el.offsetTop),menu)
 await page.locator('#legalFooter').evaluate(el=>el.style.removeProperty('display'))
 await page.screenshot({path:'legal-menu-en.jpg'})
 await page.locator('#privacyButton').focus()
 await page.keyboard.press('Enter')
 await page.getByRole('dialog',{name:'Privacy Policy',exact:true}).waitFor()
 await page.locator('#legalContent').hover()
 await page.mouse.wheel(0,480)
 await page.waitForFunction(()=>document.getElementById('legalContent').scrollTop>0)
 await page.locator('#legalBack').focus()
 await page.keyboard.press('Enter')
 assert.equal(await page.locator('#legalPanel').isVisible(),false)
 await privacy(page,'en')
 await page.screenshot({path:'legal-privacy-en.jpg'})
 await page.keyboard.press('Shift+Tab')
 assert.equal(await page.evaluate(()=>document.activeElement.id),'legalBack')
 await page.keyboard.press('Tab')
 assert.equal(await page.evaluate(()=>document.activeElement.id),'legalContent')
 await page.locator('#legalBack').click()
 assert.equal(await page.evaluate(()=>document.activeElement.id),'privacyButton')
 await imprint(page,'en')
 await page.screenshot({path:'legal-imprint-en.jpg'})
 await page.locator('#legalContent .legal-inline').click()
 assert.equal(await page.locator('#legalTitle').textContent(),'Privacy Policy')
 assert.equal(await page.locator('#legalContent').evaluate(el=>el.scrollTop),0)
 await page.keyboard.press('Escape')
 assert.equal(await page.evaluate(()=>document.activeElement.id),'imprintButton')
 await language(page,'de')
 assert.equal(await patchNotes.textContent(),'Versionshinweise')
 await page.screenshot({path:'legal-menu-de.jpg'})
 await privacy(page,'de')
 await page.screenshot({path:'legal-privacy-de.jpg'})
 await page.locator('#legalBack').click()
 await imprint(page,'de')
 await page.screenshot({path:'legal-imprint-de.jpg'})
 const other=await browser.newPage()
 await other.bringToFront()
 await page.bringToFront()
 await other.close()
 await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
 assert.ok(await page.locator('#legalPanel').isVisible())
 await page.keyboard.press('Escape')
 assert.equal(await page.locator('#legalPanel').isVisible(),false)

 await page.locator('#load').click()
 assert.equal(await page.locator('#legalFooter').isVisible(),false)
 await page.locator('#saveBack').click()
 await page.locator('#start').click()
 await page.waitForFunction(()=>document.pointerLockElement&&document.querySelector('main').hidden)
 assert.equal(await page.locator('#legalFooter').isVisible(),false)
 const autoSave=page.waitForResponse(response=>response.url().endsWith('/api/game/save'))
 await page.evaluate(()=>window.tickAutosave())
 await page.locator('#saveIndicator').waitFor({state:'visible'})
 assert.equal((await autoSave).status(),200)
 await page.locator('#saveIndicator').waitFor({state:'hidden'})
 await page.keyboard.press('Escape')
 await page.waitForFunction(()=>!document.querySelector('main').hidden&&!document.pointerLockElement)
 assert.deepEqual(await page.locator('main>section>button:visible').evaluateAll(buttons=>buttons.slice(-3).map(button=>button.id)),
  ['options','patchNotesButton','return'])
 await checkSettings(page)
 assert.equal(await patchNotes.textContent(),'Versionshinweise')
 await patchNotes.click()
 assert.equal(await page.locator('#legalTitle').textContent(),'Versionshinweise')
 assert.equal(await page.locator('.release-entry h4').first().textContent(),'Spülmaschine und Mixer')
 await page.locator('#legalBack').click()
 assert.equal(await page.locator('#start').textContent(),'Fortsetzen')
 assert.equal(await page.evaluate(()=>document.pointerLockElement),null)
 await page.setViewportSize({width:844,height:390})
 await layout(page)
 await page.setViewportSize({width:1920,height:1080})
 assert.ok(await page.locator('#legalFooter').isVisible())
 assert.ok(await page.locator('#privacyButton').isVisible())
 assert.ok(await page.locator('#imprintButton').isVisible())
 const pausedYouTube=page.locator('#youtubeChannel')
 assert.ok(await pausedYouTube.isVisible())
 const [pausedChannelTab]=await Promise.all([page.waitForEvent('popup'),pausedYouTube.click()])
 await pausedChannelTab.waitForURL(channel)
 await pausedChannelTab.close()
 await layout(page)
 await page.screenshot({path:'legal-pause-de.jpg'})
 const save=async()=>{
  const response=page.waitForResponse(response=>response.url().endsWith('/api/game/save'))
  await page.locator('#save').click()
  await page.locator('#saveIndicator').waitFor({state:'visible'})
  assert.equal(await page.locator('#legalFooter').isVisible(),false)
  const result=await response
  assert.equal(result.status(),200)
  await page.locator('#saveBack').click()
  return result.request().postDataJSON().state
 }
 const before=await save()
 await privacy(page,'de')
 await page.locator('#legalBack').click()
 await imprint(page,'de')
 await page.keyboard.press('Escape')
 assert.equal(await page.locator('#start').textContent(),'Fortsetzen')
 assert.equal(await page.evaluate(()=>document.pointerLockElement),null)
 const after=await save()
 for(const key of ['player','intro','tutorial','orders','kitchen'])assert.deepEqual(after[key],before[key])
 await page.locator('#start').click()
 await page.waitForFunction(()=>document.pointerLockElement&&document.querySelector('main').hidden)
 await page.close()

 const sizing=await pages({width:1366,height:768})
 for(const [width,height] of [[1366,768],[1280,720],[960,540],[844,390],[390,844],[360,800],[320,568]]){
  await sizing.setViewportSize({width,height})
  await layout(sizing)
  await open(sizing,'privacy','Privacy Policy')
  await layout(sizing)
  await sizing.keyboard.press('Escape')
 }
 await sizing.close()
 const mobile=await pages({width:390,height:844},{isMobile:true,hasTouch:true,deviceScaleFactor:2})
 await layout(mobile)
 await mobile.locator('#privacyButton').tap()
 await layout(mobile)
 const client=await mobile.context().newCDPSession(mobile)
 const box=await mobile.locator('#legalContent').boundingBox()
 const x=Math.round(box.x+box.width/2),y=Math.round(box.y+box.height*.8)
 await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
 for(let i=1;i<=8;i++)await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-i*20}]})
 await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 assert.ok(await mobile.locator('#legalContent').evaluate(el=>el.scrollTop>0))
 await mobile.locator('#legalContent').evaluate(async el=>{
  let position=el.scrollTop
  for(let stable=0;stable<3;){
   await new Promise(resolve=>requestAnimationFrame(resolve))
   stable=position===el.scrollTop?stable+1:0
   position=el.scrollTop
  }
 })
 await mobile.screenshot({path:'legal-mobile.jpg'})
 await mobile.locator('#legalBack').tap()
 assert.equal(await mobile.locator('#legalPanel').isVisible(),false)
 await mobile.locator('#patchNotesButton').tap()
 await layout(mobile)
 assert.ok(await mobile.locator('#legalContent').evaluate(el=>el.scrollHeight>el.clientHeight))
 await mobile.locator('#legalContent').evaluate(el=>{el.scrollTop=el.scrollHeight})
 assert.ok(await mobile.locator('#legalContent').evaluate(el=>el.scrollTop>0))
 await mobile.locator('#legalBack').tap()
 await mobile.close()
 const landscape=await pages({width:844,height:390},{isMobile:true,hasTouch:true,deviceScaleFactor:2})
 await layout(landscape)
 await landscape.locator('#imprintButton').tap()
 await layout(landscape)
 await landscape.screenshot({path:'legal-mobile-landscape.jpg'})
 await landscape.close()

 const standalone=await browser.newPage()
 observe(standalone)
 await standalone.goto(pathToFileURL('Spielen.html').href)
 assert.equal(await standalone.locator('.menu-version').textContent(),'Version 1.0.5')
 await standalone.locator('#patchNotesButton').click()
 assert.equal(await standalone.locator('.release-entry h3').first().textContent(),'Version 1.0.5')
 await standalone.keyboard.press('Escape')
 await open(standalone,'privacy','Privacy Policy')
 await standalone.keyboard.press('Escape')
 await imprint(standalone,'en')
 assert.deepEqual(errors,[])
 assert.deepEqual(unexpected,[])
 console.log('Legal UI: both languages and builds, focus, scroll, settings, save/load, pause, touch, tab changes, responsive layout and MIT license passed')
}finally{await browser.close()}
