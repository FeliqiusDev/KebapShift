import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const app=await build({stdin:{resolveDir:process.cwd()+'/src',contents:`
 import './main'
 import {PerspectiveCamera} from 'three'
 import {stockHoverFrame} from './cooking'
 import {aim,use,hoverInfo} from './service'
 import {player,doors} from './world'
 import {snapshot,apply} from './save'
 import {give,take,equipped} from './inventory'
 import {SupplyBox} from './supply'
 import {ayranStock,waterStock,colaStock} from './environment'
 window.test={stockHoverFrame,PerspectiveCamera,aim,use,hoverInfo,player,doors,snapshot,apply,give,take,equipped,SupplyBox,ayranStock,waterStock,colaStock}
`},bundle:true,write:false})
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({hasTouch:true})
 const failures=[]
 page.on('pageerror',error=>failures.push(error.message))
 const url='http://localhost:5173/'
 await page.route(url,r=>r.fulfill({contentType:'text/html',body:readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,'')}))
 await page.goto(url)
 await page.addScriptTag({content:app.outputFiles[0].text})
 await page.locator('#skip').tap()
 await page.waitForFunction(()=>document.querySelector('main').hidden)
 await page.evaluate(()=>{
  const t=window.test,state=t.snapshot()
  for(const name of ['ayran','water','cola'])state.kitchen[name].fill(false)
  t.apply(state)
  Object.assign(t.player,{x:3.21,z:1.55,y:0,eye:1.65})
  const camera=new t.PerspectiveCamera()
  camera.position.set(3.21,1.65,1.55)
  camera.lookAt(3.21,1.69,2.7);camera.updateMatrixWorld()
  const door=t.doors.find(d=>d.id==='drinks')
  t.give(new t.SupplyBox('ayran'))
  if(!t.aim(camera)||door.open)throw Error('Closed door with carton cannot be targeted')
  t.use()
  if(!door.open)throw Error('Closed door with carton cannot be opened')
  door.t=1
 })
 await page.waitForTimeout(420)
 await page.evaluate(()=>{
  const t=window.test,camera=new t.PerspectiveCamera()
  camera.position.set(3.21,1.65,1.55)
  const target=y=>{camera.lookAt(3.21,y,2.86);camera.updateMatrixWorld();return t.aim(camera)}
  const counts=()=>[0,1,2].map(i=>t.ayranStock.slice(i*8,(i+1)*8).filter(c=>c.visible).length).join(',')
  const verify=(value,message)=>{if(!value)throw Error(message)}
  verify(t.equipped().quantity===8,'New Ayran carton should have eight cups')
  const label=target(1.71)
  verify(label.includes('Ayran'),'Top shelf label: '+label)
  t.use()
  verify(t.equipped().quantity===0&&counts()==='0,0,8','Top shelf did not accept exactly one carton')
  t.take()
  verify(target(1.71).includes('Ayran')&&t.hoverInfo().includes('8/8'),'Top shelf capacity')
  t.use()
  verify(t.equipped().kind==='ayran'&&counts()==='0,0,7','Top shelf pickup')
  target(1.71);t.use()
  verify(!t.equipped()&&counts()==='0,0,8','Top shelf put-back')
  t.give(new t.SupplyBox('ayran',12))
  target(1.38);t.use()
  verify(t.equipped().quantity===4&&counts()==='0,8,8','Legacy carton lost its remainder')
  target(1.05);t.use()
  verify(t.equipped().quantity===0&&counts()==='4,8,8','Legacy carton remainder could not be stored')
  t.take()
  for(const [kind,y,stock] of [['water',.75,t.waterStock],['cola',.40,t.colaStock]]){
   t.give(new t.SupplyBox(kind));target(y);t.use()
   verify(t.equipped().quantity===0&&stock.filter(c=>c.visible).length===12,kind+' carton failed')
   t.take()
  }
  for(const stock of [t.waterStock,t.colaStock,t.ayranStock.slice(16)]){
   camera.position.y=stock[0].position.y+.22
   const front=stock.at(-2)
   camera.position.x=t.player.x=front.position.x
   camera.lookAt(front.position.x,front.position.y+.06,front.position.z)
   camera.updateMatrixWorld()
   t.aim(camera)
   t.use()
   verify(!front.visible&&stock[0].visible,'front unit')
   t.take()
   const last=stock.at(-1),y=last.position.y
   camera.position.x=t.player.x=last.position.x
   camera.lookAt(last.position.x,y+.085,last.position.z)
   camera.updateMatrixWorld()
   t.aim(camera)
   t.stockHoverFrame(.1)
   verify(last.position.y>y,'wrong raised unit '+last.position.toArray())
   t.use()
   verify(!last.visible&&stock[0].visible,'wrong picked unit')
   t.take()
  }
  const state=t.snapshot()
  t.apply(state)
  verify(counts()==='4,8,6','Shelf state did not round-trip')
 })
 assert.deepEqual(failures,[])
 console.log('Fridge door, all Ayran shelves, legacy cartons, water, cola and stock restore passed')
}finally{await browser.close()}
