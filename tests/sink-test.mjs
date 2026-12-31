import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage()

const errors=[];page.on('pageerror',e=>errors.push(e.message))
await page.setContent(readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,''))
const app=await build({stdin:{contents:`import './main';import * as T from 'three';import {scene} from './art';import {startTestShift} from './save';import {cook,kitchenSnapshot,restoreKitchen,mealFrame,startWash,tick} from './cooking';import {equipped,take} from './inventory';import {waterFrame} from './water';import {aim,serviceFrame} from './service';import {player} from './world';
window.run=()=>{
 startTestShift()
 const leak=scene.getObjectByName('sinkLeak')
 const [drop,splash,pool]=leak.children
 const cam=new T.PerspectiveCamera(60,1.6,.02,60)
 // Feed absolute milliseconds through the same entry point as the renderer.
 let clock=500000
 const advance=n=>{for(let j=0;j<n;j++)serviceFrame(cam,clock+=20)}
 advance(1)
 if(leak.visible)throw Error('idle')
 advance(155)
 const initial=drop.scale.x
 if(!leak.visible||!drop.visible||pool.visible)throw Error('drip')
 advance(26)
 if(drop.scale.x<=initial)throw Error('growth')
 advance(19)
 if(drop.position.y>-.06)throw Error('fall')
 advance(14)
 if(drop.visible||!splash.visible||!pool.visible||pool.scale.x<=0)throw Error('impact')
 advance(18)
 const width=pool.scale.x,opacity=pool.material.opacity
 advance(50)
 if(pool.scale.x>=width||pool.material.opacity>=opacity||splash.visible)throw Error('fade')
 advance(50)
 if(leak.visible||pool.visible)throw Error('lingering puddle')
 cam.position.set(.9,1.76,5.92);cam.lookAt(.94,.77,4)
 const k=kitchenSnapshot()
 k.plates=10;k.dirtyPlates=10;k.plateReserves=[9,10];restoreKitchen(k)
 for(let i=0;i<2;i++){
  if(!cook('sinkSlot'+i,true)||equipped()?.kind!=='plate')throw Error('take '+i+' '+cook('sinkSlot'+i))
  cook('sinkSlot'+i,true)
  if(kitchenSnapshot().plateReserves[i]!==9+i)throw Error('put')
 }
 scene.updateMatrixWorld(true)
 for(const [x,y,z] of [[.19,1,4],[1.154,1.15,4],[1.84,1.15,4],[1.154,.35,4],[1.84,.35,4]]){
  Object.assign(player,{x,z:5.25});cam.position.set(x,1.65,5.25);cam.lookAt(x,y,z);cam.updateMatrixWorld(true)
  if(y!==1&&!aim(cam).includes('nehmen'))throw Error('aim '+x+' '+y)
 }
 cam.position.set(.9,1.76,5.92);cam.lookAt(.94,.77,4)
 cook('dirtyStack',true)
 if(!startWash())throw Error('wash')
 cam.position.set(.24,1.71,4.62);cam.lookAt(.2,1.12,3.985)
 for(let j=0;j<41;j++){tick(.1);mealFrame(cam,.1);waterFrame(j*100,true)

 }
 if(equipped()?.kind!=='plate')throw Error('dirty')
 cook('sinkSlot0',true)
 if(kitchenSnapshot().plateReserves[0]!==10)throw Error('stock')
 delete k.plateReserves;k.plates=22;k.dirtyPlates=22;restoreKitchen(k)
 const old=kitchenSnapshot()
 if(old.plates!==10||old.plateReserves.join()!=='10,2'||old.dirtyPlates!==10||old.inventory.world.length!==k.inventory.world.length+12)throw Error('migration '+old.inventory.world.length)

}`,resolveDir:process.cwd()+'/src'},bundle:true,write:false})
await page.addScriptTag({content:app.outputFiles[0].text})
await page.evaluate(()=>window.run())
if(errors.length)throw Error(errors.join())
console.log('Sink rack targeting, open shelf storage, wash cycle and legacy overflow passed')
}finally{await browser.close()}
