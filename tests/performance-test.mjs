import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage()
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 await page.route('https://performance.test/',route=>route.fulfill({contentType:'text/html',body:readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,'')}))
 await page.goto('https://performance.test/')
 const app=await build({stdin:{contents:"import './main';import {furnitureBounds,furniturePreview,updateFurniture,hideFurniturePreviews} from './environment';import {furniture,restoreProgression} from './progression';import {indexSurfaces} from './inventory';window.perfTest={furnitureBounds,furniturePreview,updateFurniture,hideFurniturePreviews,furniture,restoreProgression,indexSurfaces}",resolveDir:process.cwd()+'/src'},bundle:true,write:false})
 await page.addScriptTag({content:app.outputFiles[0].text})
 const result=await page.evaluate(()=>{
  const t=window.perfTest
  const stats=[]
  for(const entry of t.furniture){
   const bounds=t.furnitureBounds(entry.id)
   if(bounds.isEmpty())throw Error('Missing bounds '+entry.id)
   const start=performance.now(),preview=t.furniturePreview(entry.id)
   if(preview.bounds!==bounds||preview.root.children.length>2)throw Error('Invalid preview '+entry.id)
   if(t.furniturePreview(entry.id)!==preview)throw Error('Preview not cached')
   t.restoreProgression({bought:[entry.id],installed:[entry.id],key:true,unlocked:true})
   t.updateFurniture()
   const installStart=performance.now()
   t.indexSurfaces()
   stats.push({id:entry.id,previewMs:Math.round((installStart-start)*10)/10,indexMs:Math.round((performance.now()-installStart)*10)/10})
  }
  t.hideFurniturePreviews()
  return {stats,locked:!!document.pointerLockElement}
 })
 assert.equal(result.locked,false)
 assert.deepEqual(errors,[])
 console.log('Furniture preview and collision indexing',result.stats)
}finally{await browser.close()}