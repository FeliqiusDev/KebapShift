import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const app=await build({stdin:{resolveDir:process.cwd()+'/src',contents:`
 import './main'
 import {PerspectiveCamera,Vector3} from 'three'
 import {aim,use} from './service'
 import {startTestShift,snapshot,apply} from './save'
 import {FurniturePackage} from './supply'
 import {give,drop,equipped} from './inventory'
 import {furnitureBounds} from './environment'
 import {player} from './world'
 import {owned} from './progression'
 import {tick} from './cooking'
 window.test={PerspectiveCamera,Vector3,startTestShift,snapshot,apply,FurniturePackage,give,drop,equipped,furnitureBounds,player,owned,tick,aim,use}
`},bundle:true,write:false})
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage()
 await page.setContent(readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,''))
 await page.addScriptTag({content:app.outputFiles[0].text})
 const result=await page.evaluate(()=>{
  const t=window.test
  t.startTestShift()
  const state=t.snapshot()
  state.progression.installed=state.progression.installed.filter(id=>id!=='veg')
  state.orders.index=0
  state.tutorial={stage:'install',purchased:false,stocked:[],roastSeconds:0}
  const camera=new t.PerspectiveCamera()
  const area=t.furnitureBounds('veg')
  if(!area.containsPoint(new t.Vector3(.38,2.13,3.35))||!area.containsPoint(new t.Vector3(1.95,.93,2.98))){
   throw Error('Vegetable station does not cover both the wall rack and the countertop')
  }
  const prepare=(x,target)=>{
   t.apply(structuredClone(state))
   Object.assign(t.player,{x,z:1.75,y:0,eye:1.65})
   t.give(new t.FurniturePackage('veg'))
   camera.position.set(x,1.65,1.75);camera.lookAt(...target);camera.updateMatrixWorld()
  }
  prepare(.32,[.32,1,2.94])
  const label=t.aim(camera)
  t.use()
  const normal=!!label&&t.owned('veg')&&!t.equipped()
  prepare(1.82,[1.82,.93,2.95])
  t.drop(camera,.5,true)
  for(let i=0;i<100&&!t.owned('veg');i++)t.tick(.02)
  return {normal,quick:t.owned('veg')}
 })
 assert.deepEqual(result,{normal:true,quick:true})
 console.log('Vegetable station click and throw installation work across the countertop')
}finally{await browser.close()}
