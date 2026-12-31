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
 import {removeLoose,looseId} from './inventory'
 import {trafficFrame} from './traffic'
 import {player} from './world'
 import {furniturePreview} from "./environment"
 import {fryingFrame,wells,startBasket,fryTick,restoreFrying,potatoBag,potatoSticks} from "./frying"
 import * as T from "three"
 import {aim,use} from './service'
 import {give,take,equipped} from './inventory'
 import {SupplyBox} from './supply'
 import {frozenShelves} from './environment'
 window.test={aim,use,give,take,equipped,SupplyBox,frozenShelves,T,fryingFrame,wells,startBasket,fryTick,restoreFrying,potatoBag,potatoSticks,furniturePreview,removeLoose,looseId,trafficFrame,player,scene,startTestShift,snapshot,apply,orderSupplies,deliveryTick,deliveryVisible,movingDelivery,deliverySnapshot,looseItems}
`},bundle:true,write:false})
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1200,height:800},hasTouch:true})
 const failures=[]
 page.on('pageerror',error=>failures.push(error.message))
 const url='http://localhost:5173/'
 await page.route(url,r=>r.fulfill({contentType:'text/html',body:readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,'')}))
 await page.goto(url)

 await page.addScriptTag({content:app.outputFiles[0].text})


 await page.locator("#skip").tap()
 await page.evaluate(async()=>{
 const t=test
 t.startTestShift()
 const state=t.snapshot()
 state.kitchen.inventory.slots=[null,null,null]
 state.kitchen.inventory.active=0
 const door=state.doors.find(d=>d.id==='cold')
 door.open=true;door.t=1
 t.apply(state)
 Object.assign(t.player,{x:-3.85,z:5.25})
 const cam=new t.T.PerspectiveCamera()
 cam.position.set(-3.85,1.52,5.25)
 cam.lookAt(-3.85,1.18,4);cam.updateMatrixWorld()
 await new Promise(done=>setTimeout(done,450))
 t.scene.updateMatrixWorld(true)
 const box=new t.SupplyBox('fries')
 t.give(box)
 const interact=()=>{const hint=t.aim(cam);t.use();return hint}
 const stored=interact()
 if(t.equipped()!==box||box.productId!=='emptyBox'||t.snapshot().kitchen.frozenStock[2]!==6)throw Error(stored+' '+t.snapshot().kitchen.frozenStock)
 const row=t.frozenShelves[2],chosen=row[2],home=chosen.position.y
 cam.lookAt(chosen.position.x,home+.1,chosen.position.z)
 cam.updateMatrixWorld()
 const hint=t.aim(cam)
 if(chosen.position.y<=home)throw Error('wrong lifted bag')
 t.use()
 if(chosen.visible||!row[5].visible)throw Error('wrong bag taken')
 if(t.equipped()?.kind!=='frozenFries')throw Error('take '+hint)
 const saved=t.snapshot()
 t.apply(saved)
 if(t.frozenShelves[2].filter(b=>b.visible).length!==5)throw Error('restore')
 console.log(stored,hint,saved.kitchen.frozenStock)
 })
 assert.deepEqual(failures,[])
}finally{await browser.close()}
