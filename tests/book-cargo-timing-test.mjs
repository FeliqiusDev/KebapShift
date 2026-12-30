import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const app=await build({stdin:{resolveDir:process.cwd()+'/src',contents:`
 import './main'
 import {scene} from './art'
 import {startTestShift,snapshot,apply} from './save'
 import {orderSupplies,deliveryTick,deliveryVisible,movingDelivery,deliverySnapshot} from './supply'
 import {looseItems} from './inventory'
 import {openRecipeBook,syncRecipeBookExperience,recipeBookFrame,recipeBookPose} from './recipe-book'
 import {PerspectiveCamera} from 'three'
 import {setLanguage} from './i18n'
 window.test={scene,startTestShift,snapshot,apply,orderSupplies,deliveryTick,deliveryVisible,movingDelivery,deliverySnapshot,looseItems,openRecipeBook,syncRecipeBookExperience,recipeBookFrame,recipeBookPose,PerspectiveCamera,setLanguage}
`},bundle:true,write:false})
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1200,height:800},hasTouch:true})
 const failures=[]
 page.on('pageerror',error=>failures.push(error.message))
 const url='http://localhost:5173/'
 await page.route(url,r=>r.fulfill({contentType:'text/html',body:readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,'')}))
 await page.goto(url)
 await page.evaluate(()=>{
  const text=new WeakMap(),{fillRect,fillText}=CanvasRenderingContext2D.prototype
  CanvasRenderingContext2D.prototype.fillRect=function(x,y,w,h){
   if(x===0&&y===0&&w===512&&h===688)text.set(this.canvas,[])
   return fillRect.call(this,x,y,w,h)
  }
  CanvasRenderingContext2D.prototype.fillText=function(...args){
   text.get(this.canvas)?.push(args[0])
   return fillText.apply(this,args)
  }
  window.bookPrinting=text
 })
 await page.addScriptTag({content:app.outputFiles[0].text})
 const result=await page.evaluate(()=>{
  const t=window.test,verify=(value,msg)=>{if(!value)throw Error(msg)}
  const camera=new t.PerspectiveCamera()
  const book=t.scene.getObjectByName('recipeBook')
  t.syncRecipeBookExperience(0)
  t.openRecipeBook()
  window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyD'}))
  t.recipeBookFrame(.8,camera,false)
  const colors=side=>{
   const sheet=book.children[side].material.map.image
   const pixels=sheet.getContext('2d').getImageData(78,56,356,244).data
   const inks=new Set()
   for(let i=0;i<pixels.length;i+=4)inks.add(pixels[i]*65536+pixels[i+1]*256+pixels[i+2])
   return inks
  }
  verify(colors(1).has(0x504238),'locked icon has no silhouette')
  verify(!colors(0).has(0x504238),'starter item has silhouette')
  const printed=i=>bookPrinting.get(book.children[i].material.map.image)
  verify(printed(1)[0]==='Locked','English locked recipe label')
  t.setLanguage('de')
  verify(printed(1)[0]==='Gesperrt','German locked recipe label')
  t.setLanguage('en')
  t.syncRecipeBookExperience(1e6)
  verify(!colors(1).has(0x504238),'silhouette remains after unlock')
  window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyA'}))
  t.recipeBookFrame(.8,camera,false)

  const contents=printed(1).filter((_,i)=>i%2===1)
  const pages=[]
  for(let i=1;i<=3;i++){
   window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyD'}))
   t.recipeBookFrame(.8,camera,false)
   verify(t.recipeBookPose()===i,'wrong book spread')
   pages.push(printed(0)[0],printed(1)[0])
  }

  t.startTestShift()
  verify(t.orderSupplies(['bread','paper']),'could not order cartons')
  const stage=()=>{
   for(let i=0;i<2400&&!t.movingDelivery().active?.[5];i++)t.deliveryTick(.025)
   verify(t.movingDelivery().active?.[5],'truck did not enter opening phase')
   const staged=t.scene.getObjectByName('arrivingCargo')
   verify(staged.children.length===2,'cartons missing behind closed ramp')
   verify(!t.looseItems().some(item=>item.kind==='supplyBox'),'staged cartons already interactive')
   verify(t.deliverySnapshot().manifest.length===2,'pending cartons lost from snapshot')
  }
  stage()
  t.apply(t.snapshot())
  stage()
  const shut=t.movingDelivery().active[4]
  for(let i=0;i<40;i++)t.deliveryTick(.025)
  verify(t.movingDelivery().active[4]===shut,'ramp opened before one second')
  t.deliveryTick(.025)
  verify(t.movingDelivery().active[4]>shut,'ramp did not begin opening after one second')
  for(let i=0;i<110&&!t.deliveryVisible();i++)t.deliveryTick(.025)
  verify(t.deliveryVisible(),'truck did not park')
  verify(t.looseItems().filter(item=>item.kind==='supplyBox').length===2,'cartons missing or duplicated')
  verify(t.scene.getObjectByName('arrivingCargo').children.length===0,'staged copies were not cleared')
  return {contents,pages}
 })
 assert.deepEqual(result.contents,result.pages)
 assert.deepEqual(result.pages.map(name=>name.normalize('NFD').replace(/[\u0300-\u036f]/g,'')),['Doner kebab','Ayran','Water','Durum','Cola','Fries'])
 assert.deepEqual(failures,[])
 console.log('Both book views are sorted, and saved truck cargo appears one second before the ramp')
}finally{await browser.close()}
