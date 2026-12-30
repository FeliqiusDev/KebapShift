import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'

const app=await build({stdin:{resolveDir:process.cwd()+'/src',contents:`
 import './main'
 import {PerspectiveCamera,Vector3} from 'three'
 import {scene} from './art'
 import {aim,use,serviceFrame,restoreLight,lightingSnapshot} from './service'
 import {electrical,mains} from './electricity'
 import {fuseCover,breakerKeys,breakerIndicators,controls} from './environment'
 import {startTestShift} from './save'
 import {player} from './world'
 window.check={scene,aim,use,serviceFrame,restoreLight,lightingSnapshot,electrical,mains,controls,
  fuseCover,breakerKeys,breakerIndicators,startTestShift,player,PerspectiveCamera,Vector3}
`},bundle:true,write:false})
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1366,height:840},hasTouch:true})
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 await page.route('http://localhost:5173/',route=>route.fulfill({
  contentType:'text/html',body:readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,'')
 }))
 await page.goto('http://localhost:5173/')
 await page.addScriptTag({content:app.outputFiles[0].text})
 await page.evaluate(()=>{
  const {scene,aim,use,serviceFrame,restoreLight,lightingSnapshot,electrical,mains,controls,
   fuseCover,breakerKeys,breakerIndicators,startTestShift,player,PerspectiveCamera,Vector3}=check
  const verify=(condition,message)=>{if(!condition)throw Error(message)}
  const camera=new PerspectiveCamera(65,1366/840,.03,160)
  let time=1000
  const advance=frames=>{for(let i=0;i<frames;i++)serviceFrame(camera,time+=40)}
  const aimAt=object=>{
   scene.updateMatrixWorld(true)
   camera.position.set(player.x,player.y+player.eye,player.z)
   camera.lookAt(object.getWorldPosition(new Vector3()))
   camera.updateMatrixWorld()
   verify(aim(camera)==='Sicherungskasten','Breaker panel was not selectable')
  }
  startTestShift()
  Object.assign(player,{x:-4.48,y:0,z:5.35,eye:1.55})
  const arm=scene.getObjectByName('breakerArm'),warning=scene.getObjectByName('breakerWarning')
  const warningColor=warning.material.emissive.getHex()
  const coverTarget=controls.find(target=>target.parent===fuseCover)
  aimAt(coverTarget);use();advance(22)
  verify(electrical.open&&fuseCover.rotation.y< -1.7,'Cover did not open')
  const mainLever=breakerKeys[3],mainIndicator=breakerIndicators[3]
  const on=mainIndicator.material.color.getHex()
  aimAt(mainLever);use();advance(4)
  verify(arm.visible&&mains()&&mainLever.rotation.z>.9,'Hand did not reach before flipping')
  advance(3)
  verify(arm.visible&&mains()&&mainLever.rotation.z<.8,'Lever did not rotate under the hand')
  advance(2)
  verify(!mains()&&mainLever.rotation.z<-.9&&mainIndicator.material.color.getHex()!==on,'Switch or status light did not turn off')
  verify(breakerIndicators.every(lamp=>lamp.material.color.getHex()===mainIndicator.material.color.getHex()),'An unpowered circuit shows as energized')
  advance(8)
  verify(!arm.visible,'Hand did not retract')
  aimAt(mainLever);use();advance(15)
  verify(mains()&&mainLever.rotation.z>.9&&mainIndicator.material.color.getHex()===on,'Switch or status light did not turn on')
  verify(warning.material.emissive.getHex()===warningColor&&warningColor===0,'Printed warning changed with power')

  aimAt(mainLever);use();advance(4)
  restoreLight(true,lightingSnapshot());advance(14)
  verify(!arm.visible&&mains()&&fuseCover.rotation.y===0,'Restore left a pending breaker action')
 })
 assert.deepEqual(errors,[])
 console.log('Breaker lid, hand reach and rotation, status lamps, and cancelling a flip on restore passed')
}finally{await browser.close()}
