import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage()
 await page.route('https://physics.test/',route=>route.fulfill({contentType:'text/html',body:readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,'')}))
 await page.goto('https://physics.test/')
 const app=await build({stdin:{contents:`import './main';
 import {Item,loose,physics,removeLoose,give,beginThrow,finishThrow,looseItems,looseId,indexSurfaces,trace,place,storeInDrawer} from './inventory';
 import {SupplyBox,FurniturePackage} from './supply';
 import {doors,panel} from './world';
 import {restoreProgression,furniture} from './progression';
 import {updateFurniture} from './environment';
 import * as T from 'three';
 window.test={Item,loose,physics,removeLoose,give,beginThrow,finishThrow,looseItems,looseId,SupplyBox,FurniturePackage,T,doors,panel,restoreProgression,furniture,updateFurniture,indexSurfaces,trace,place,storeInDrawer}`,resolveDir:process.cwd()+'/src'},bundle:true,write:false})
 await page.addScriptTag({content:app.outputFiles[0].text})
 const results=await page.evaluate(()=>{
  const {Item,loose,physics,removeLoose,T,SupplyBox}=window.test
  const advance=seconds=>{for(let i=0;i<seconds*100;i++)physics(.01)}
  const body=(kind,geometry,p,v)=>{
   const it=new Item(kind,kind),mesh=new T.Mesh(geometry,new T.MeshBasicMaterial())
   geometry.computeBoundingBox();mesh.position.y=-geometry.boundingBox.min.y;it.model.add(mesh)
   const o=loose(it,new T.Vector3(...p));o.velocity.set(...v);o.fall=true
   return o
  }
  const binX=-3.26,binZ=3.09
  const plate=body('plate',new T.CylinderGeometry(.163,.163,.025,12),[binX+.235,.737,binZ],[0,0,0])
  advance(.8)
  const rim={y:plate.item.model.position.y,x:plate.item.model.position.x,fall:plate.fall}
  removeLoose(plate.id)
  const overhang=body('plate',new T.CylinderGeometry(.163,.163,.025,12),[binX+.12,.737,binZ],[0,0,0])
  advance(3)
  const inside={y:overhang.item.model.position.y,x:overhang.item.model.position.x,fall:overhang.fall}
  removeLoose(overhang.id)
  const box=loose(new SupplyBox('bread'),new T.Vector3(12.8,.65,0));box.velocity.set(14,0,0);box.fall=true
  advance(.3)
  const fence={x:box.item.model.position.x,vx:box.velocity.x}
  removeLoose(box.id)
  const spit=body('replacementSpit',new T.CylinderGeometry(.23,.16,.9,12),[-13,0,0],[-11,1,0])
  advance(.3)
  const spitFence={x:spit.item.model.position.x,vx:spit.velocity.x}
  removeLoose(spit.id)
  const base=body('box',new T.BoxGeometry(.4,.3,.4),[8,0,0],[0,0,0])
  advance(.15)
  const upper=body('plate',new T.CylinderGeometry(.16,.16,.02,12),[8,.8,0],[0,0,0])
  advance(1)
  const stacked={y:upper.item.model.position.y,fall:upper.fall}
  removeLoose(base.id);advance(1)
  const afterRemoval=upper.item.model.position.y
  removeLoose(upper.id)
  const {doors,panel,restoreProgression,furniture,updateFurniture,indexSurfaces}=window.test
  const installed=furniture.map(f=>f.id)
  restoreProgression({bought:installed,installed,key:true,unlocked:true});updateFurniture();indexSurfaces()
  const door=doors.find(d=>d.id==='back');door.open=false;door.t=0
  const againstDoor=body('plate',new T.CylinderGeometry(.163,.163,.025,12),[door.x,.95,-4.4],[0,0,9])
  advance(.18)
  const doorHit={z:againstDoor.item.model.position.z,vz:againstDoor.velocity.z}
  removeLoose(againstDoor.id)
  const drawer=doors.find(d=>d.id==='sink0'),i=doors.indexOf(drawer)
  drawer.open=true;drawer.t=1
  const d=panel(drawer)
  const tool=new Item('tool','tool')
  const mesh=new T.Mesh(new T.BoxGeometry(.4,.04,.08),new T.MeshBasicMaterial())
  mesh.position.y=.02;tool.model.add(mesh)
  window.test.give(tool)
  const ray=new T.Raycaster(new T.Vector3(d.x,1.3,d.z-drawer.front*.25),new T.Vector3(0,-1,0),0,2.16)
  window.test.storeInDrawer(ray);advance(1)
  const drawerTool=tool.model.getWorldPosition(new T.Vector3()).z
  drawer.t=0;drawer.open=false;advance(.1)
  const closedTool=tool.model.getWorldPosition(new T.Vector3()).z
  return {rim,inside,fence,spitFence,stacked,afterRemoval,doorHit,drawerMovement:Math.abs(closedTool-drawerTool)}
 })
 console.log(results)
 assert.ok(results.rim.y>.70&&!results.rim.fall,'plate balances on rim')
 assert.ok(results.inside.y<.3,'overhanging plate falls inside bin')
 assert.ok(results.fence.x<14.4&&results.fence.vx<=0,'box cannot cross fence')
 assert.ok(results.spitFence.x> -14.4&&results.spitFence.vx>=0,'elongated spit cannot cross fence')
 assert.ok(results.stacked.y>.28,'plate rests on another item')
 assert.ok(results.afterRemoval<.08,'plate falls when its support is removed')
 assert.ok(results.doorHit.z< -3.55&&results.doorHit.vz<=0,'closed staff door stops items')
 assert.ok(results.drawerMovement>.4,'item follows drawer on closing')
 const distances=await page.evaluate(async()=>{
  const {T,SupplyBox,FurniturePackage,give,beginThrow,finishThrow,physics,looseId,removeLoose}=window.test
  const cam=new T.PerspectiveCamera()
  cam.position.set(-5,1.65,7)
  cam.lookAt(12,5,7)
  cam.updateMatrixWorld()
  async function toss(item,charge){
   if(!give(item))throw Error('No inventory space')
   beginThrow('q')
   if(charge)await new Promise(resolve=>setTimeout(resolve,870))
   finishThrow('q',cam)
   for(let i=0;i<200;i++)physics(.01)
   const distance=item.model.position.x-cam.position.x
   removeLoose(looseId(item))
   return distance
  }
  return {short:await toss(new SupplyBox('bread'),false),box:await toss(new SupplyBox('bread'),true),furniture:await toss(new FurniturePackage('sink'),true)}
 })
 console.log(distances)
 assert.ok(distances.short<3,'short Q remains a nearby drop')
 assert.ok(distances.box>7,'charged supply carton travels farther')
 assert.ok(distances.furniture>6,'charged furniture carton travels farther')
 console.log('Item collision checks passed')
}finally{await browser.close()}
