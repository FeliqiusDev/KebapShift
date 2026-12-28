import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const app=await build({stdin:{resolveDir:process.cwd()+'/src',contents:`
 import './main';import {scene} from './art'
 import {startTestShift,snapshot,apply} from './save'
 import {currentOrder,displayedOrder,orderDisplay} from './orders'
 import {restoreTutorial} from './tutorial-state'
 import {guestOrdering} from './customer'
 import {tick} from './cooking'
 window.test={scene,startTestShift,snapshot,apply,currentOrder,displayedOrder,orderDisplay,restoreTutorial,guestOrdering,tick}
`},write:false,bundle:true})
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage()
 await page.setContent(readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,''))
 await page.addScriptTag({content:app.outputFiles[0].text})
 const result=await page.evaluate(()=>{
  const t=window.test
  t.startTestShift()
  const state=t.snapshot()
  state.orders.index=0
  state.tutorial={stage:'supplies',purchased:false,stocked:[],roastSeconds:0}
  state.day.open=false
  t.apply(state)
  const isBlank=()=>{
   const image=t.scene.getObjectByName('orderBoard').material.map.image
   const pixels=image.getContext('2d').getImageData(0,0,image.width,image.height).data
   return !pixels.some((value,i)=>value!==pixels[i%4])
  }
  const prep=[]
  for(const stage of ['supplies','stock','openShop']){
   t.restoreTutorial({...state.tutorial,stage})
   t.orderDisplay(undefined,false,false,true)
   prep.push(isBlank()&&!t.displayedOrder(true)&&!!t.currentOrder())
  }
  state.tutorial.stage='bread'
  state.day.open=true
  state.day.openingWait=0
  t.apply(state)
  t.tick(.025)
  const waiting=isBlank()&&!t.guestOrdering()
  for(let i=0;i<120&&!t.guestOrdering();i++)t.tick(.25)
  t.tick(.025)
  return {prep,waiting,arrived:t.guestOrdering(),ticket:!isBlank()&&!!t.displayedOrder(true)}
 })
 assert.deepEqual(result,{prep:[true,true,true],waiting:true,arrived:true,ticket:true})
 console.log('The tutorial order board is blank during setup and shows the first order on arrival')
}finally{await browser.close()}
