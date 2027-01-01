import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import {testApi} from './d1-test-adapter.mjs'

const api=await testApi()
const origin='https://kebap.test'
const app=await build({entryPoints:['src/main.ts'],bundle:true,write:false,plugins:[{
 name:'avatar-test',
 setup(builder){
  builder.onLoad({filter:/[\\/]src[\\/]main\.ts$/},({path})=>({
   loader:'ts',contents:readFileSync(path,'utf8')+`
    import {grantStartingFunds} from './orders'
    import {introSnapshot,restoreIntro} from './intro'
    window.avatarTest={
     claim(){grantStartingFunds();restoreIntro({...introSnapshot(),collected:true})},
     get appearance(){return look},
     get angle(){return usta.root.rotation.y},
     get zoom(){return avatarZoom},
     get avatarLayer(){return usta.root.parent===portrait?'preview':usta.root.parent===scene?'world':'detached'},
     get apron(){
      const mesh=usta.root.getObjectByName('apronBib')?.children[0]
      return mesh?{
       shape:Array.from(mesh.geometry.attributes.position.array),
       color:Array.from(mesh.geometry.attributes.color.array.slice(0,3))
      }:null
     },
     get outfit(){return renderedOutfit},
     get frames(){return usta.root.getObjectByName('glasses')?.children.length??0},
     get balance(){return balance()}
    }
   `
  }))
 }
}]})
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
const errors=[]
async function openPage(options){
 const page=await browser.newPage(options)
 page.on('pageerror',error=>errors.push(error.message))
 await page.addInitScript(()=>{
  const raf=window.requestAnimationFrame.bind(window)
  window.frameOffset=0
  window.requestAnimationFrame=callback=>raf(now=>callback(now+window.frameOffset))
 })
 await page.route(origin+'/**',async route=>{
  const request=route.request()
  if(request.url().includes('/api/game/')){
   const response=await api(new Request(request.url(),{method:'POST',headers:await request.allHeaders(),body:request.postData()}))
   await route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:await response.text()})
  }else if(request.url()===origin+'/'){
   await route.fulfill({contentType:'text/html',body:readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,'')})
  }else await route.fulfill({status:404,body:''})
 })
 await page.goto(origin)
 await page.addScriptTag({content:app.outputFiles[0].text})
 return page
}
async function openEditor(page,category){
 await page.locator('#options').click()
 await page.locator('#editTab').click()
 if(category)await page.locator('[data-category="'+category+'"]').click()
}
async function checkColorLayout(page){
 const panel=await page.locator('.avatar-colors').boundingBox()
 const back=await page.locator('aside > button').boundingBox()
 const slider=await page.locator('.avatar-colors input').first().boundingBox()
 assert.ok(Math.abs((panel.x+panel.width/2)-(back.x+back.width/2))<2)
 assert.ok(slider.width>=44&&slider.height>=96)
 assert.ok(panel.y+panel.height<=back.y)
}
try{
 const page=await openPage({viewport:{width:1280,height:800}})
 await page.locator('#options').click()
 assert.equal(await page.locator('#language').inputValue(),'en')
 for(const [name,value] of [['Sensitivity','15'],['FOV','90'],['Volume','100'],['Resolution','100']]){
  assert.equal(await page.locator('[data-setting="'+name+'"]').inputValue(),value)
 }
 const drag=page.locator('#avatarDrag')
 assert.ok(await drag.isVisible())
 assert.equal(await drag.getAttribute('data-hint'),'Drag to rotate')
 await page.mouse.move(840,230)
 await page.mouse.down()
 await page.mouse.move(955,230,{steps:4})
 await page.mouse.up()
 await page.waitForFunction(()=>avatarTest.angle>1)
 const gameTabAngle=await page.evaluate(()=>avatarTest.angle)
 await page.locator('#editTab').click()
 assert.equal(await page.evaluate(()=>avatarTest.angle),gameTabAngle)
 await page.locator('aside > button').click()
 await page.locator('#options').click()
 let savedEyeColor
 for(const category of ['outfit','skin','hair','facial','glasses','eyes']){
  await page.locator('[data-category="'+category+'"]').click()
  if(category==='outfit'||category==='skin')assert.ok(await page.evaluate(()=>avatarTest.zoom<.03))
  else await page.waitForFunction(()=>avatarTest.zoom>.92)
  assert.equal(await page.locator('#editor [data-option]').count(),category==='skin'?0:10)
  assert.equal(await page.locator('#editor [data-category]').count(),0)
  if(['hair','facial','glasses','eyes'].includes(category)){
   const icons=page.locator('#editor [data-option] img')
   assert.equal(await icons.count(),10)
   assert.ok(await icons.evaluateAll(images=>new Set(images.map(image=>image.src)).size>=9))
   await page.locator('#editor [data-option="5"]').click()
  }
  if(category==='glasses')await page.waitForFunction(()=>avatarTest.frames===2)
  if(category==='outfit'){
   const classic=await page.evaluate(()=>avatarTest.apron)
   for(const id of [2,3,6]){
    await page.locator('#editor [data-option="'+id+'"]').click()
    await page.waitForFunction(id=>avatarTest.outfit===id&&avatarTest.apron,id)
    const apron=await page.evaluate(()=>avatarTest.apron)
    assert.deepEqual(apron.shape,classic.shape)
    assert.notDeepEqual(apron.color,classic.color)
   }
   await page.screenshot({path:'avatar-chef-apron-review.jpg'})
   await page.locator('#editor [data-option="0"]').click()
  }
  if(['skin','hair','facial','eyes'].includes(category)){
   const sliders=page.locator('#editor input[type=range]')
   assert.equal(await sliders.count(),2)
   assert.ok(await sliders.evaluateAll(inputs=>inputs.every(input=>getComputedStyle(input).writingMode==='vertical-lr')))
   await checkColorLayout(page)
   const natural=sliders.first(),rgb=sliders.last()
   await natural.focus();await page.keyboard.press('Home')
   const light=await page.evaluate(key=>avatarTest.appearance.colors[key],category)
   await page.keyboard.press('End')
   const dark=await page.evaluate(key=>avatarTest.appearance.colors[key],category)
   assert.notEqual(dark,light)
   if(category==='skin'){
    assert.equal(light,'#f5cdb4');assert.equal(dark,'#49302a')
    await page.screenshot({path:'avatar-skin-layout-review.jpg'})
   }
   await rgb.focus();await page.keyboard.press('Home')
   const rainbow=await page.evaluate(key=>avatarTest.appearance.colors[key],category)
   assert.notEqual(rainbow,dark)
   if(category==='eyes'){
    savedEyeColor=rainbow
    await page.screenshot({path:'avatar-eyes-review.jpg'})
   }
  }
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('#editor [data-category]').count(),6)
  await page.waitForFunction(()=>avatarTest.zoom<.03)
 }
 await page.mouse.move(840,230)
 await page.mouse.down()
 await page.mouse.move(955,230,{steps:4})
 await page.mouse.up()
 await page.waitForFunction(()=>avatarTest.angle>1)
 const manual=await page.evaluate(()=>avatarTest.angle)
 await page.waitForTimeout(120)
 assert.equal(await page.evaluate(()=>avatarTest.angle),manual)
 await page.evaluate(()=>{window.frameOffset=2000})
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(resolve)))
 assert.equal(await page.evaluate(()=>avatarTest.angle),manual)
 await page.evaluate(()=>{window.frameOffset=3100})
 await page.waitForFunction(()=>Math.abs(avatarTest.angle)<.4)
 await page.keyboard.press('Escape')

 await page.locator('#start').click()
 await page.waitForFunction(()=>document.pointerLockElement)
 await page.evaluate(()=>avatarTest.claim())
 await page.keyboard.press('Escape')
 await page.locator('#options').click()
 await page.locator('#gameTab').click()
 assert.ok(await drag.isVisible())
 await drag.focus()
 const angleBeforeKey=await page.evaluate(()=>avatarTest.angle)
 await page.keyboard.press('ArrowRight')
 await page.waitForFunction(before=>avatarTest.angle>before+.1,angleBeforeKey)
 await page.locator('aside > button').click()
 await openEditor(page,'outfit')
 assert.equal(await page.locator('#editor canvas').count(),10)
 await page.locator('[data-option="4"]').click()
 assert.ok(await page.getByText('You’ll lose the outfit', {exact:false}).isVisible())
 assert.ok(await page.getByRole('button',{name:'Buy · $25.00'}).isDisabled())
 assert.equal(await page.evaluate(()=>avatarTest.appearance.outfit),0)
 await page.screenshot({path:'avatar-outfit-review.jpg'})
 assert.equal(await page.evaluate(()=>avatarTest.avatarLayer),'preview')
 await page.locator('aside > button').click()
 assert.equal(await page.locator('[data-category]').count(),6)
 await page.locator('aside > button').click()
 assert.equal(await page.evaluate(()=>avatarTest.avatarLayer),'detached')
 await page.locator('#start').click()
 await page.waitForFunction(()=>document.pointerLockElement&&avatarTest.avatarLayer==='world')
 await page.keyboard.press('Escape')
 await page.locator('#save').waitFor({state:'visible'})
 const save=async()=>{
  await page.locator('#save').click()
  await page.getByText('Game saved',{exact:true}).waitFor()
  assert.equal(await page.locator('#saveCode').inputValue(),'')
  const revealing=page.waitForResponse(r=>r.url().endsWith('/api/game/save-code'))
  await page.locator('#saveAction').click()
  const {code}=await (await revealing).json()
  await page.locator('#saveBack').click()
  return code
 }
 const code=await save()
 await openEditor(page,'outfit')
 await page.locator('[data-option="4"]').click()
 await page.getByRole('button',{name:'Buy · $25.00'}).click()
 assert.equal(await page.evaluate(()=>avatarTest.appearance.outfit),4)
 assert.equal(await page.evaluate(()=>avatarTest.balance),177500)
 await page.keyboard.press('Escape');await page.keyboard.press('Escape')
 assert.equal(await save(),code)
 await page.locator('#return').click()
 assert.equal(await page.evaluate(()=>avatarTest.appearance.outfit),0)
 await page.locator('#load').click()
 await page.locator('#saveCode').fill(code)
 await page.locator('#saveAction').click()
 await page.waitForFunction(()=>document.pointerLockElement&&avatarTest.appearance.outfit===4)
 assert.equal(await page.evaluate(()=>avatarTest.appearance.colors.eyes),savedEyeColor)
 assert.equal(await page.evaluate(()=>avatarTest.balance),177500)
 await page.close()

 const touch=await openPage({viewport:{width:420,height:800},hasTouch:true,isMobile:true})
 await openEditor(touch)
 await touch.locator('[data-category="skin"]').tap()
 await touch.locator('.avatar-colors').waitFor({state:'visible',timeout:3000})
 await touch.locator('aside > button').tap()
 const cdp=await touch.context().newCDPSession(touch)
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:120,y:190}]})
 await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:245,y:190}]})
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 await touch.waitForFunction(()=>avatarTest.angle>1)
 await touch.screenshot({path:'avatar-touch-review.jpg'})
 for(const category of ['skin','hair','facial','eyes']){
  await touch.locator('[data-category="'+category+'"]').click()
  if(category!=='skin')await touch.waitForFunction(()=>avatarTest.zoom>.92)
  await touch.locator('.avatar-colors').scrollIntoViewIfNeeded()
  await checkColorLayout(touch)
  if(category==='hair')await touch.screenshot({path:'avatar-mobile-layout-review.jpg'})
  await touch.locator('aside > button').click()
 }
 assert.deepEqual(errors,[])
 console.log('Avatar: fresh defaults, all presets, custom colors, mouse and touch rotation, idle return, outfit purchase and save recovery passed')
}finally{await browser.close()}
