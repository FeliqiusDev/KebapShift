import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'

const app=await build({stdin:{resolveDir:process.cwd()+'/src',contents:`
 import './main'
 import {Vector3,Raycaster} from 'three'
 import {scene} from './art'
 import {player} from './world'
 import {setClockMinutes} from './day'
 import {lights} from './service'
 import {deliveryInbound,deliveryExitRoad,deliveryReverse} from './delivery-route'
 window.outdoorTest={Vector3,Raycaster,scene,player,setClockMinutes,lights,deliveryInbound,deliveryExitRoad,deliveryReverse}
`},bundle:true,write:false})
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1366,height:840},hasTouch:true})
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 page.on('console',message=>{if(message.text().includes('THREE.WebGLProgram: Shader Error'))errors.push(message.text())})
 const url='http://localhost:5173/'
 const html=readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,'')
 await page.route(url,route=>route.fulfill({contentType:'text/html',body:html}))
 await page.route(url+'posters/*.png',route=>route.fulfill({
  contentType:'image/png',body:readFileSync('dist'+new URL(route.request().url()).pathname)
 }))
 await page.goto(url)
 await page.addScriptTag({content:app.outputFiles[0].text})
 await page.locator('#skip').tap()
 await page.waitForFunction(()=>document.querySelector('main').hidden)
 const measured=await page.evaluate(()=>{
  const {Vector3,Raycaster,scene,setClockMinutes,lights,deliveryInbound,deliveryExitRoad,deliveryReverse}=outdoorTest
  const roads=scene.children.filter(node=>node.name==='deliveryAccessRoad')
  const lanes=[...deliveryInbound.getSpacedPoints(90),...deliveryExitRoad.getSpacedPoints(90),
   ...Array.from({length:24},(_,i)=>deliveryReverse.getPointAt(i/24,new Vector3()))]
  const tested=lanes.filter(p=>p.x<-7.5&&p.z>=-11.25)
  const ray=new Raycaster(),down=new Vector3(0,-1,0)
  const uncovered=tested.filter(p=>{
   ray.set(new Vector3(p.x,1,p.z),down)
   return ray.intersectObjects(roads,false).length===0
  })
  const paved=(x,z)=>{
   ray.set(new Vector3(x,1,z),down)
   return ray.intersectObjects(roads,false).length>0
  }
  const junction=paved(-16,-11.2)&&paved(-10,-11.2)&&!paved(-16,-10)&&!paved(-10,-10)
  const bend=paved(-13,13)&&paved(-8,13.1)&&!paved(-15,15.4)&&!paved(-13,17)
  const lamps=scene.children.filter(node=>node.name==='accessRoadDownlight'||node.name==='streetDownlight')
  const aimed=lamps.filter(lamp=>lamp.name==='accessRoadDownlight').every(lamp=>{
   const {x,z}=lamp.target.position
   return paved(x,z)&&lamp.userData.beam.position.clone().multiplyScalar(2).sub(lamp.position).distanceTo(lamp.target.position)<.001
  })
  const sun=scene.getObjectByName('sunDisc'),moon=scene.getObjectByName('moonDisc')
  const at=(minute,node)=>{
   setClockMinutes(minute);lights()
   return {x:node.position.x,y:node.position.y,on:node.visible}
  }
  const morning=at(9*60,sun),peak=at(13*60,sun)
  const daylightOff=lamps.every(lamp=>!lamp.userData.beam.visible)
  const evening=at(19*60,sun)
  const firstMoon=at(22*60,moon),highMoon=at(2*60,moon),lastMoon=at(6*60,moon)
  const nightOn=lamps.every(lamp=>{
   const beam=lamp.userData.beam,{sourceHalf,crossSection}=beam.material.uniforms
   return beam.visible&&Math.abs(sourceHalf.value.x*beam.scale.x/crossSection.value.x-.2)<1e-8
  })
  return {roads:roads.length,uncovered,junction,bend,aimed,count:tested.length,
   sunArc:morning.x>peak.x&&peak.x>evening.x&&peak.y>Math.max(morning.y,evening.y)&&!sun.visible,
   moonArc:firstMoon.x>highMoon.x&&highMoon.x>lastMoon.x&&highMoon.y>Math.max(firstMoon.y,lastMoon.y)&&moon.visible,
   clouds:scene.children.filter(node=>node.name==='passingCloud').length,lamps:lamps.length,daylightOff,nightOn}
 })
 assert.ok(measured.count>40)
 delete measured.count
 assert.deepEqual(measured,{roads:1,uncovered:[],junction:true,bend:true,aimed:true,sunArc:true,moonArc:true,clouds:4,lamps:8,daylightOff:true,nightOn:true})
 if(process.env.KEBAP_OUTDOOR_REVIEW){
  await page.keyboard.press('u')
  for(const [name,minute,x,z,yaw,pitch,height] of [
   ['forest-above',780,-3,-12,.72,-.55,7],
   ['forest-shop',780,0,-7.2,0,.03,1.65],
   ['junction-above',780,-13,-10,Math.PI,-1.51],
   ['bend-above',780,-11,13,Math.PI,-1.51],
   ['bend-night',1320,-11,13,Math.PI,-1.51],
   ['junction',780,-6,-15.1,2.4,-.14],
   ['access-night',1320,-11,-5.7,Math.PI,.05],
   ['yard',780,0,10,Math.PI,.13],
   ['sky',780,2,-11,0,.62],
   ['moon',120,0,11,Math.PI,.62]
  ]){
   await page.evaluate(([minute,x,z,yaw,pitch,height])=>{
    const {setClockMinutes,player,scene}=outdoorTest
    setClockMinutes(minute);Object.assign(player,{x,z,yaw,pitch,y:0,vx:0,vz:0})
    scene.onBeforeRender=(_renderer,_scene,camera)=>{
     if(height||pitch< -1.5){
      camera.position.set(x,height||10,z);camera.rotation.set(pitch,yaw,0,'YXZ');camera.updateMatrixWorld()
     }
    }
   },[minute,x,z,yaw,pitch,height])
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
   await page.screenshot({path:process.env.KEBAP_OUTDOOR_REVIEW+'/kebap-outdoor-'+name+'.jpg'})
  }
 }
 assert.deepEqual(errors,[])
}finally{
 await browser.close()
}
console.log('Truck route paving, volumetric street lamps and moving sky passed')
