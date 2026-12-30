import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'

const app=await build({stdin:{resolveDir:process.cwd()+'/src',contents:`
 import './main'
 import {Vector3,PerspectiveCamera,Raycaster,Box3} from 'three'
 import {scene} from './art'
 import {startTestShift} from './save'
 import {customer,restoreDiners,spatulaHitGuest,guestTargetSegment} from './customer'
 import {guestMealModels} from './cooking'
 import {player} from './world'
 import {switches,controls} from './environment'
 import {aim,use,lightingSnapshot,serviceFrame} from './service'
 import {audio} from './audio'
 window.check={Vector3,PerspectiveCamera,Raycaster,Box3,scene,startTestShift,customer,restoreDiners,spatulaHitGuest,guestTargetSegment,
  guestMealModels,player,switches,controls,aim,use,lightingSnapshot,serviceFrame,audio}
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
 await page.locator('#skip').tap()
 await page.waitForFunction(()=>document.querySelector('main').hidden)
 await page.evaluate(()=>{
  const {Vector3,PerspectiveCamera,Raycaster,Box3,scene,startTestShift,customer,restoreDiners,spatulaHitGuest,guestTargetSegment,
   guestMealModels,player,switches,controls,aim,use,lightingSnapshot,serviceFrame}=check
  const verify=(condition,message)=>{if(!condition)throw Error(message)}
  const camera=new PerspectiveCamera()
  startTestShift()
  for(const durum of [true,false]){
   let meal
   restoreDiners([{index:0,slot:0,seat:0,remaining:12,recipe:{durum,contents:[0,1,5,6],wrapped:true,ayran:false}}],
    recipe=>{const models=guestMealModels(recipe);meal=models[0];return models})
   const diner=meal.parent,head=diner.getObjectByName('head'),food=meal.children[1],plate=meal.children[0]
   const roll=food.getObjectByName('durumRoll'),rim=roll?.getObjectByName('durumRim')
   const tip=()=>rim?rim.getWorldPosition(new Vector3()):food.localToWorld(new Vector3(0,.073,.152))
   const opening=()=>new Vector3(roll?1:0,0,roll?0:1).applyQuaternion((roll??food).getWorldQuaternion(new food.quaternion.constructor()))
   const facing=new Vector3(0,0,1).applyQuaternion(diner.getWorldQuaternion(new food.quaternion.constructor()))
   verify(opening().dot(facing)<-.95,'Open end does not face seated guest')
   const platePosition=plate.getWorldPosition(new Vector3())
   customer(Math.PI/(2*2.35),null,null,false,null,()=>{})
   const lips=head.localToWorld(new Vector3(0,-.098,.159))
   verify(tip().distanceTo(lips)<.005,'Guest bites the wrong end')
   verify(opening().dot(facing)<-.92,'Open end tilted away during bite')
   verify(plate.getWorldPosition(new Vector3()).distanceTo(platePosition)<.002,'Plate lifted with the food')
   if(durum){
    let sounds=0
    const createPanner=AudioContext.prototype.createPanner
    AudioContext.prototype.createPanner=function(){sounds++;return createPanner.call(this)}
    try{
     const bodyTarget=diner.localToWorld(new Vector3(0,1.35,0))
     const source=diner.localToWorld(new Vector3(0,1.35,-1))
     const thrown=guestTargetSegment(source,bodyTarget)
     verify(thrown&&spatulaHitGuest(thrown.index,source,thrown.point)==='eating','Spatula missed seated guest')
     const burst=diner.getObjectByName('spatulaComicBurst')
     const contact=burst.getWorldPosition(new Vector3())
     const ray=new Raycaster(source,contact.clone().sub(source).normalize(),0,1.5)
     const surfaces=ray.intersectObject(diner,true).filter(hit=>!hit.object.material.transparent)
     verify(burst.visible&&surfaces.some(hit=>hit.point.distanceTo(contact)<.03),'Burst spawned away from body geometry')
     verify(sounds===2,'Missing or repeated spatula contact sound')
    }finally{AudioContext.prototype.createPanner=createPanner}
    startTestShift()
   }
  }

  const wallSwitches=scene.children.filter(node=>node.name==='wallLightSwitch')
  verify(wallSwitches.length===4&&switches.every(switchKey=>switchKey.children.length===1),'Missing white rocker model')
  wallSwitches.forEach((mount,i)=>{
   const frame=new Box3().setFromObject(mount.children[0])
   const overlap=i===0?frame.max.z-7.52:frame.max.x-5.92
   verify(overlap>=0&&overlap<.002,'Floating or sunken switch frame '+i)
  })
  const target=controls.find(control=>control.userData.id==='light1')
  Object.assign(player,{x:4.7,y:0,z:4.18})
  camera.position.set(player.x,1.55,player.z)
  camera.lookAt(target.getWorldPosition(new Vector3()));camera.updateMatrixWorld()
  serviceFrame(camera,1000);serviceFrame(camera,1100)
  verify(aim(camera)==='Licht','White rocker is not selectable')
  const before=lightingSnapshot().positions[1]
  use()
  serviceFrame(camera,1200);serviceFrame(camera,1300)
  verify(lightingSnapshot().positions[1]!==before&&switches[1].rotation.x<-.13,'Rocker did not toggle and tilt')
 })
 assert.deepEqual(errors,[])
 console.log('Both meals face the lips, spatula burst and sound hit the body, and all four wall rockers are installed')
}finally{await browser.close()}
