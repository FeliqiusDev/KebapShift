import {potatoBag} from './frying'
import {wells} from './frying'
import {ayranShelfIds,ayranShelfSize,type CaptureFurniture} from './rules'
import {buildRecipeBook} from './recipe-book'
import {durumBread} from './durum'
﻿import {developerContent} from './developer-content'
import {attachLever} from './door-handles'
import {panelZ,breakerY} from './electricity'
import {diningRoom,surroundings} from './restaurant'
import {mountWallPosters} from './wall-posters'
import {mountRadio} from './radio'
import {flatbread,flatbreadRadius} from './flatbread'
import {panX,sauceX,passX,drinkX,friesX,handoff} from './layout'
import * as T from 'three'
import {box as b,cyl as cy,fixture as f,light,downlight,sign,shade,rand,lump,finish,group,scene,shape,canvas,surfaces,collisionGroups} from './art'
import {attachOrderBoard} from './orders'
import {doors,solid,addPanel,walls,doorLockX,doorLockY,doorLockDepth} from './world'
import {owned,entered,type FurnitureId} from './progression'
const furnishings=new Map<FurnitureId,T.Group[]>()
let capture:{id:FurnitureId,objects:Set<T.Object3D>,walls:number,surfaces:number}|null=null
function beginFurniture(id:FurnitureId){finish();capture={id,objects:new Set(scene.children),walls:walls.length,surfaces:surfaces.length}}
function endFurniture(offsetX=0){
 if(!capture)return
 finish();const {id,objects,walls:wallStart,surfaces:surfaceStart}=capture
 const g=new T.Group();g.name='furniture:'+id
 for(const object of scene.children.slice())if(!objects.has(object))g.add(object)
 g.position.x=offsetX
 scene.add(g);const groups=furnishings.get(id)??[];groups.push(g);furnishings.set(id,groups)
 walls.slice(wallStart).forEach(w=>{w.station=id;w.x+=offsetX})
 surfaces.slice(surfaceStart).forEach(s=>{s.userData.station=id;s.position.x+=offsetX})
 g.updateWorldMatrix(true,true)
 const bounds=new T.Box3(),meshBounds=new T.Box3()
 g.traverse(object=>{
  if(!(object instanceof T.Mesh)||!object.visible||object.userData.id||object.userData.furnitureShadow)return
  if(object instanceof T.InstancedMesh)object.computeBoundingBox()
  meshBounds.setFromObject(object);bounds.union(meshBounds)
 })
 if(!bounds.isEmpty()){
  const area=furnitureAreas.get(id)
  if(area)area.union(bounds)
  else furnitureAreas.set(id,bounds)
 }
 capture=null
}
const captureFurniture:CaptureFurniture=(id,build)=>{
 beginFurniture(id);build();endFurniture()
}
export function updateFurniture(){for(const [id,groups] of furnishings)groups.forEach(g=>g.visible=owned(id));entranceBoards.visible=!entered()}
export const entranceBoards=new T.Group()
type FurniturePreview={root:T.Group,bounds:T.Box3,placeholder:T.LineSegments}
const previews=new Map<FurnitureId,FurniturePreview>()
const furnitureAreas=new Map<FurnitureId,T.Box3>()
export function furnitureBounds(id:FurnitureId){
 let bounds=furnitureAreas.get(id)
 if(!bounds){
  bounds=new T.Box3()
  for(const wall of walls)if(wall.station===id){
   bounds.expandByPoint(new T.Vector3(wall.x-wall.w/2,0,wall.z-wall.d/2))
   bounds.expandByPoint(new T.Vector3(wall.x+wall.w/2,1.8,wall.z+wall.d/2))
  }
  furnitureAreas.set(id,bounds)
 }
 return bounds
}
export function furniturePreview(id:FurnitureId){
 let preview=previews.get(id)
 if(preview)return preview
 const root=new T.Group();root.name='preview:'+id
 const bounds=furnitureBounds(id),vertices:number[]=[]
 if(id==='fryer'){
  // Front and rear handles extend beyond the cabinet only at basket height.
  const profile=[
   [-.35,.02],[.35,.02],[.35,1.07],[.22,1.07],
   [.22,1.14],[-.22,1.14],[-.22,1.07],[-.35,1.07]
  ]
  for(let i=0;i<profile.length;i++){
   const [z,y]=profile[i], [nextZ,nextY]=profile[(i+1)%profile.length]
   for(const x of [-.35,.35])vertices.push(x,y,z,x,nextY,nextZ)
   vertices.push(-.35,y,z,.35,y,z)
  }
  for(const x of [-.16,.16]){
   vertices.push(x,1.14,-.2,x,1.244,-.34,x,1.244,-.34,x,1.244,-.585)
   vertices.push(x-.08,1.32,.33,x-.08,1.52,.33,x-.08,1.52,.33,x+.08,1.52,.33,x+.08,1.52,.33,x+.08,1.32,.33)
  }
  vertices.push(-.345,1.07,.34,-.345,1.32,.34,-.345,1.32,.34,.345,1.32,.34,.345,1.32,.34,.345,1.07,.34)
  for(let i=0;i<vertices.length;i+=3){
   vertices[i]+=fryerX
   vertices[i+2]+=fryerZ
  }
 }else{
 const edges=new T.EdgesGeometry(new T.BoxGeometry())
 const positions=edges.getAttribute('position')
 const size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3())
 for(let i=0;i<positions.count;i++){
  const p=new T.Vector3().fromBufferAttribute(positions,i).multiply(size).add(center)
  vertices.push(p.x,p.y,p.z)
 }
 edges.dispose()
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 const placeholder=new T.LineSegments(geometry,new T.LineBasicMaterial({color:0xffdc4f,transparent:true,opacity:.7,depthWrite:false}))
 root.add(placeholder)
 root.visible=false;scene.add(root)
 preview={root,bounds,placeholder};previews.set(id,preview)
 return preview
}
export function hideFurniturePreviews(){for(const p of previews.values())p.root.visible=false}
export function resetEntranceBoards(){entranceBoards.children.forEach((board,i)=>{board.position.set(-4.3,.6+i*.48,7.69);board.rotation.set(0,0,i%2?.13:-.13);board.visible=true})}
const steel='#b6b9b2',red='#942c20',dark='#343630',cream='#f7eaca',wood='#a66b42',gold='#ffd27a',white='#fff9de',half=Math.PI/2
const sideWallX=6,backWallZ=7.6,wallThickness=.16
export const sinkOffsetX=-.24
export const spareSpitRackX=-4.85
export const panels:T.Group[]=[]
export const targets:T.Mesh[]=[]
function wall(x:number,z:number,w:number,d:number,h=2.8,y=h/2){
 if(y-h/2<1)solid(x,z,w,d)
 const panel=shape(new T.BoxGeometry(w,h,d),x,y,z,1,1,1,cream,'tile')
 const wallMaterial=(panel.material as T.MeshLambertMaterial).clone()
 if(wallMaterial.map){
  const map=wallMaterial.map.clone(),span=Math.max(w,d),start=w>d?x-w/2:z-d/2
  map.repeat.set(span/1.6,h/1.45)
  map.offset.set(((start/1.6)%1+1)%1,(((y-h/2)/1.45)%1+1)%1)
  wallMaterial.map=map
 }
 panel.material=wallMaterial
 if(y-h/2<1)b(x,.14,z,w+.02,.25,d+.02,red)
}
function servicePartition(){
 const {wallZ:z,left,right,lintel}=handoff
 const width=right-left,x=(left+right)/2
 const sill=1.12,height=2.9
 wall((-6+left)/2,z,left+6,.16,height)
 wall((right+4)/2,z,4-right,.16,height)
 wall(x,z,width,.16,sill)
 wall(x,z,width,.16,height-lintel,(height+lintel)/2)
 // One continuous work surface runs through the opening and projects on both sides.
 b(x,handoff.top-.039,handoff.z,width+.06,.078,handoff.depth,steel).userData.handoffShelf=true
 b(x,1.047,3.46,width+.09,.034,.45,'#48534e')
 for(const edge of [left,right]){
  b(edge,(sill+lintel)/2,z,.05,lintel-sill,.235,'#7f8d86')
 }
 b(x,lintel,z,width+.05,.052,.235,'#7f8d86')
}
export const spit=new T.Group()
export const spitPortions=58
export const spitBody=new T.Group()
// Shared by the lathed mesh and the blade contact, in unscaled roast space.
export function spitRadius(f:number){
 return .139+.121*f+.021*Math.sin(f*Math.PI)+.003*Math.sin(f*27)
}
export function setSpitPortions(count:number){
 const fraction=T.MathUtils.clamp(count/spitPortions,0,1)
 spitBody.visible=fraction>0
 // Keep the full vertical height and reduce only the roast's radial thickness.
 const thickness=Math.sqrt(fraction)
 spitBody.scale.set(thickness,1,thickness)
}
export const freshStock:T.Mesh[][]=[]
export const wasteLayers:T.Group[][]=[]
export const clockHands:T.Group[]=[]
export const outsideBinLid=new T.Group()
export const outsideBin={x:-1.98,z:8.24,top:1.17}
export const sauceLevels:T.Mesh[]=[]
export const bulkSauceLevels:T.Mesh[]=[]
export const paperStack:T.Group[]=[]
function building(){
 for(let i=0;i<10;i++)for(let j=0;j<13;j++)
 b(-5.4+i*1.2,-.045,-7.4+j*1.2,1.20,.09,1.2,j<7?(i+j)%2?'#ab7753':'#ab724d':(i+j)%2?'#94614a':'#905942','tile')
 b(0,3.015,-.2,12.25,.25,15.92,'#ada28d');b(0,3.21,-.2,12.42,.16,16,red)
 wall(-sideWallX,-.2,wallThickness,15.6,2.9);wall(sideWallX,-.2,wallThickness,15.6,2.9)
 wall(-5.505,backWallZ,.99,wallThickness,2.9);wall(1.205,backWallZ,9.59,wallThickness,2.9);wall(-4.3,backWallZ,1.42,wallThickness,.7,2.55)
 servicePartition()
 for(const x of [-5.89,5.89]){
  b(x,.52,-.2,.06,1.04,15.46,'#25443c','wood')
  b(x,1.06,-.2,.105,.065,15.46,wood)
  for(let z=-7.75;z<7.53;z+=.31)b(x,.52,z,.08,.91,.032,'#88673d','wood')
 }
 mountWallPosters(captureFurniture)
 for(const x of [-5.6,-1.45,2.69,5.56])b(x,2.83,-.2,.17,.13,15.6,wood,'wood')
 diningRoom(tubes,ceiling,captureFurniture)

 for(const o of doors){
 const g=new T.Group();panels.push(g);group(g)
 const w=o.w,h=o.h
 if(o.hinge){
 b(0,0,0,w,h,.066,'#577971','wood')
 for(const side of [-1,1]){
 const u=doorLockX(o)
 b(0,-.86,side*.037,w-.06,.34,.014,steel)
 b(0,.37,side*.04,.75,.26,.018,dark)
 sign(0,.37,side*.055,.7,.21,[o.label.toUpperCase()],side<0?Math.PI:0)
 b(u,-.11,side*.044,.09,.24,.028,steel)
 cy(u,doorLockY,side*(doorLockDepth-.004),.025,.014,'#adada0').rotation.x=Math.PI/2
 b(u,doorLockY,side*doorLockDepth,.008,.024,.004,'#343731')
 b(u,-.055,side*.085,.042,.042,.11,dark)
 attachLever(g,u,-.055,side*.134,o.hinge,steel,()=>o.open)
 group(g)
 for(let i=0;i<5;i++)b(0,-.43-i*.049,side*.043,.53,.024,.021,dark)
 }
 for(const y of [-.88,0,.88])cy(o.hinge*(w/2-.018),y,0,.039,.155,steel)
 }
 group(null)
 const target=new T.Mesh(new T.BoxGeometry(w+.04,h,o.d+.04),new T.MeshBasicMaterial({visible:false}))
 target.userData.id=o.id;g.add(target);targets.push(target)
 }
 for(const [zone,z] of [[0,5.45],[1,1.42],[2,-2.38],[2,-6.12]]){
  const tubeFace={width:1.34,depth:.058,spacing:.128},tubeY=2.81,tubeHeight=.045
  for(const x of [-3.6,.48,4.52]){
   if(z===-6.12&&x!==4.52)continue
   b(x,2.86,z,1.43,.065,.26,steel)
   const pair=new T.Group();group(pair)
   for(const side of [-1,1])b(x,tubeY,z+side*tubeFace.spacing/2,tubeFace.width,tubeHeight,tubeFace.depth,white,'lit')
   group(null)
   for(const tube of pair.children){tube.userData.zone=zone;tubes.push(tube as T.Mesh)}
   const lamp=downlight(x,tubeY-tubeHeight/2,z,zone,zone===2?6.7:8.3,5.1,.94,0,tubeFace)
   lamp.name='tubeDownlight';ceiling.push(lamp)
  }
 }
 const innerSide=sideWallX-wallThickness/2,innerBack=backWallZ-wallThickness/2
 for(const [i,x,z,a] of [[0,-5.36,innerBack,Math.PI],[1,innerSide,4.18,-half],[2,innerSide,2.65,-half],[3,innerSide,2.29,-half]]){
  const mount=new T.Group();mount.name='wallLightSwitch';scene.add(mount)
  const frame=terminalHousing(.187,.187,.022,new T.MeshLambertMaterial({color:'#dddfe0'}),.003,.002)
  frame.position.z=.003;mount.add(frame)
  const surround=terminalHousing(.146,.146,.006,new T.MeshLambertMaterial({color:'#787b7c'}),.005,.0015)
  surround.position.z=.017;mount.add(surround)
  const key=new T.Group()
  const rocker=terminalHousing(.137,.137,.018,new T.MeshLambertMaterial({color:'#f0f1f0'}),.005,.003)
  key.add(rocker);mount.add(key);key.position.z=.031;switches.push(key)
  mount.position.set(x,1.43,z);mount.rotation.y=a
  frame.geometry.computeBoundingBox()
  // Seat the actual back of the beveled frame just inside the wall surface.
  mount.translateZ(-frame.geometry.boundingBox!.min.z-frame.position.z-.001)
  target('light'+i,mount.position.x,mount.position.y,mount.position.z,i?.15:.27,.3,i?.26:.15)
 }
 const z=panelZ
 const vent=new T.Group();group(vent)
 b(0,0,0,.68,.59,.19,'#616b66','wood')
 cy(0,0,.105,.254,.025,'#202824').rotation.x=half
 group(ventRotor)
 for(let i=0;i<5;i++){
  const angle=i*2*Math.PI/5
  const blade=b(Math.cos(angle)*.14,Math.sin(angle)*.14,0,.175,.076,.027,'#89948d')
  blade.rotation.set(.34,0,angle+.31)
 }
 cy(0,0,.015,.065,.044,steel).rotation.x=half
 vent.add(ventRotor);ventRotor.position.z=.133
 group(vent)
 for(let i=-3;i<=3;i++){
  const y=i*.066,width=2*Math.sqrt(.251**2-y*y)
  b(0,y,.163,width,.014,.017,'#49544f')
 }
 for(const x of [-.29,.29])for(const y of [-.25,.25])cy(x,y,.10,.018,.018,steel).rotation.x=half
 group(null);vent.position.set(-5.814,2.52,z+.69);vent.rotation.y=half
 const cabinetY=1.46,doorX=-5.556,hingeZ=z+.47
 b(-5.83,cabinetY,z,.19,1.08,.94,'#424b4d')
 b(-5.716,cabinetY,z,.035,1.006,.867,'#777e7a')
 for(const side of [-1,1]){
  b(-5.653,cabinetY,z+side*.448,.196,1.08,.044,'#596467')
  b(-5.653,cabinetY+side*.518,z,.196,.044,.85,'#596467')
 }
 const circuitLabels=['Personallicht','Küchenlicht','Gastraumlicht','Hauptschalter']
 circuitLabels.forEach((name,i)=>{
  const y=breakerY(i),handleZ=z-.295
  b(-5.68,y,z,.044,.199,.834,i===3?'#404749':'#51595a')
  b(-5.648,y,handleZ,.045,.176,.144,'#272e30')
  cy(-5.619,y,handleZ,.035,.025,'#6a7474').rotation.z=half
  b(-5.644,y,z+.323,.052,.045,.071,'#252c2d')
  const indicator=new T.Mesh(new T.BoxGeometry(.008,.025,.048),new T.MeshBasicMaterial({color:'#29352f'}))
  indicator.name='breakerIndicator'
  indicator.position.set(-5.614,y,z+.323)
  scene.add(indicator);breakerIndicators.push(indicator)
  const label:T.Mesh=sign(-5.655,y,z+.016,.418,.061,[name],half,'#bcc2bb','#222a29','700 40px monospace')
  label.material=new T.MeshLambertMaterial({map:(label.material as T.MeshBasicMaterial).map})
  const lever=new T.Group();group(lever)
  b(.049,0,0,.098,.024,.049,'#747d7d')
  b(.082,0,0,.047,.038,.071,i===3?'#b85040':'#d7d9d0')
  b(.099,0,0,.006,.02,.055,i===3?'#d9755e':'#f0f0e5')
  group(null);lever.position.set(-5.632,y,handleZ);breakerKeys.push(lever)
  target('breaker'+i,-5.585,y,z,.19,.208,.85)
 })
 group(fuseCover)
 b(.022,0,-.47,.04,1.08,.94,'#697376')
 for(const y of [-.38,.38])cy(.006,y,0,.027,.154,'#454e50')
 b(.051,-.04,-.846,.025,.154,.088,'#333b3d')
 b(.067,-.04,-.846,.018,.112,.049,'#596363')
 const warning=canvas(128,128,c=>{
  c.lineJoin='round';c.lineWidth=7;c.strokeStyle='#353630';c.fillStyle='#cec871'
  c.beginPath();c.moveTo(64,14);c.lineTo(114,103);c.lineTo(14,103);c.closePath();c.fill();c.stroke()
  c.fillStyle='#353630';c.beginPath()
  c.moveTo(69,36);c.lineTo(50,66);c.lineTo(63,66);c.lineTo(55,88)
  c.lineTo(81,57);c.lineTo(67,57);c.lineTo(75,36);c.closePath();c.fill()
 })
 const warningPlate=new T.Mesh(new T.PlaneGeometry(.171,.171),new T.MeshLambertMaterial({map:warning,alphaTest:.3}))
 warningPlate.name='breakerWarning'
 warningPlate.rotation.y=half
 warningPlate.position.set(.043,.125,-.495)
 fuseCover.add(warningPlate)
 const lidHit=new T.Mesh(new T.BoxGeometry(.08,1.08,.94),new T.MeshBasicMaterial({visible:false}))
 lidHit.position.z=-.47;lidHit.userData.id='fuseCover';controls.push(lidHit);fuseCover.add(lidHit)
 group(null);fuseCover.position.set(doorX,cabinetY,hingeZ)
 target('fuseCover',-5.62,cabinetY,z,.17,1.12,.98)
}
export const fuseCover=new T.Group(),ventRotor=new T.Group(),breakerKeys:T.Group[]=[],breakerIndicators:T.Mesh<T.BoxGeometry,T.MeshBasicMaterial>[]=[],electricLoads:T.Object3D[]=[]
export const spitHeating=new T.Group()
function poweredStrip(x:number,y:number,z:number,w:number,h:number,d:number,color:string){
 const housing=new T.Group();group(housing)
 b(x,y,z,w,h,d,color,'lit')
 group(null);electricLoads.push(housing)
}
export const switches:T.Group[]=[]
let ksMark:T.MeshLambertMaterial|undefined
function ksDecal(name:string,width:number){
 // Fit the painted area of the original PNG without its transparent margins.
 const imageSize=1254,left=181,top=397,artWidth=882,artHeight=518
 if(!ksMark){
  const file='book-logo.png'
  const embedded=JSON.parse(document.getElementById('posterAssets')?.textContent??'{}') as Record<string,string>
  const map=new T.TextureLoader().load(embedded[file]??'./posters/'+file)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  map.offset.set(left/imageSize,1-(top+artHeight)/imageSize)
  map.repeat.set(artWidth/imageSize,artHeight/imageSize)
  ksMark=new T.MeshLambertMaterial({map,alphaTest:.16,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.13})
 }
 const decal=new T.Mesh(new T.PlaneGeometry(width,width*artHeight/artWidth),ksMark)
 decal.name=name
 decal.rotation.y=Math.PI
 return decal
}
function terminalHousing(width:number,height:number,depth:number,material:T.Material,r=.047,bevel=.017){
 const x=width/2,y=height/2
 const outline=new T.Shape()
 outline.moveTo(-x+r,-y);outline.lineTo(x-r,-y);outline.quadraticCurveTo(x,-y,x,-y+r)
 outline.lineTo(x,y-r);outline.quadraticCurveTo(x,y,x-r,y);outline.lineTo(-x+r,y)
 outline.quadraticCurveTo(-x,y,-x,y-r);outline.lineTo(-x,-y+r);outline.quadraticCurveTo(-x,-y,-x+r,-y)
 const body=new T.ExtrudeGeometry(outline,{depth,bevelEnabled:true,bevelSegments:2,bevelThickness:bevel,bevelSize:bevel*.014/.017,curveSegments:2})
 body.translate(0,0,-depth/2)
 return new T.Mesh(body,material)
}
function register(){
 b(4.02,1.00,.17,3.66,.116,1.03,steel)
 for(const [id,x,r] of [['pass',passX,.202],['drinkPass',drinkX,.114],['friesPass',friesX,.202]] as const){
  cy(x,1.06,.04,r,.008,'#214037')
  target(id,x,1.142,.04,r*2.15,.22,r*2.15)
 }
 const tillX=5.16,tillZ=.185,caseColor='#555d58',bezel='#222b28',trim='#a4875f'
 b(tillX,1.105,tillZ,1.10,.09,.63,dark)
 b(tillX,1.184,tillZ,1.13,.124,.65,caseColor,'wood')
 b(tillX,1.168,.52,1.05,.081,.017,bezel)
 b(tillX,1.181,.533,.98,.054,.013,'#55655e')
 b(tillX,1.194,.543,.26,.014,.021,dark)
 cy(5.57,1.171,.544,.018,.014,trim).rotation.x=half
 b(5.57,1.171,.552,.019,.004,.004,dark)
 for(const side of [-1,1]){
  b(tillX+side*.48,1.244,tillZ,.055,.018,.57,'#6b7369')
  b(tillX+side*.42,1.095,.405,.16,.044,.12,'#2d3430')
 }

 b(tillX-.16,1.28,.074,.46,.066,.30,bezel)
 b(tillX-.16,1.357,.075,.28,.14,.123,caseColor)
 cy(tillX-.16,1.417,.075,.094,.035,trim).rotation.z=half
 const terminal=new T.Group();group(terminal)
 const grain=canvas(128,128,c=>{
  c.fillStyle='#c2c1b6';c.fillRect(0,0,128,128)
  let wear=71
  for(let i=0;i<3200;i++){
   wear=(Math.imul(wear,1664525)+1013904223)>>>0
   c.fillStyle=i%3?'#3e42353b':'#ffecd03e'
   c.fillRect(wear&127,(wear>>>16)&127,i%9===0?2:1,1)
  }
  for(let i=0;i<17;i++){c.fillStyle='#41382920';c.fillRect(i*67%124,i*41%128,4+i%6,1)}
 })
 const housing=terminalHousing(1.105,.705,.128,new T.MeshLambertMaterial({color:'#666e65',map:grain}))
 housing.position.z=-.043;terminal.add(housing)
 const frame=terminalHousing(1.095,.695,.032,new T.MeshLambertMaterial({color:bezel,map:grain}))
 frame.position.z=.044;terminal.add(frame)
 b(0,.01,.078,1.052,.647,.028,'#464d43')
 const screenWidth=1.025,screenHeight=.620
 const screen=new T.Mesh(new T.PlaneGeometry(screenWidth,screenHeight))
 screen.position.set(0,.012,.0955);terminal.add(screen)
 attachOrderBoard(screen,screenHeight/screenWidth)
 b(0,-.325,.079,.97,.009,.021,'#6f7569')
 b(.489,-.328,.093,.016,.008,.010,'#242b27')
 const indicator=new T.Mesh(new T.BoxGeometry(.016,.008,.002),new T.MeshBasicMaterial({color:'#94d59d'}))
 indicator.position.set(.489,-.328,.099)
 terminal.add(indicator)
 electricLoads.push(indicator)
 for(const side of [-1,1])for(const y of [-.276,.276]){
  cy(side*.485,y,-.119,.011,.014,steel).rotation.x=half
  b(side*.485,y,-.127,.014,.002,.003,dark).rotation.z=side*.51
 }
 const logo=ksDecal('registerLogo',.43)
 logo.position.set(0,.011,-.126)
 terminal.add(logo)
 for(let i=0;i<11;i++)b((i-5)*.063,-.233,-.115,.039,.011,.010,dark)
 const cable=new T.CatmullRomCurve3([
  new T.Vector3(.26,-.252,-.117),new T.Vector3(.28,-.35,-.179),
  new T.Vector3(.23,-.44,-.165),new T.Vector3(.11,-.48,-.10)
 ])
 terminal.add(new T.Mesh(new T.TubeGeometry(cable,8,.009,5,false),new T.MeshLambertMaterial({color:'#252824'})))
 group(null)
 terminal.position.set(tillX-.075,1.735,.02);terminal.rotation.x=-.19;terminal.rotation.y=-.095

 // Raised keys and the thermal printer are separate modules on the operator's side.
 b(4.995,1.262,.366,.49,.038,.234,bezel)
 for(let i=0;i<6;i++)for(let j=0;j<3;j++)
  b(4.816+i*.072,1.291,.292+j*.067,.057,.024,.048,i===5?(j===2?'#b4854a':'#5d886d'):'#c8c0a3')
 const keyPrint=canvas(192,96,c=>{
  c.font='bold 14px monospace';c.textAlign='center';c.textBaseline='middle'
  const keys=['7','8','9','–','×','↶','4','5','6','+','÷','□','1','2','3','0','.','↵']
  keys.forEach((key,i)=>{c.fillStyle=i%6===5?'#eee8cd':'#45483f';c.fillText(key,16+i%6*32,16+Math.floor(i/6)*32)})
 })
 const legends=new T.Mesh(new T.PlaneGeometry(.432,.201),new T.MeshLambertMaterial({map:keyPrint,transparent:true,depthWrite:false}))
 legends.position.set(4.996,1.304,.359);legends.rotation.x=-half;scene.add(legends)
 b(5.57,1.27,.316,.25,.08,.28,caseColor)
 b(5.57,1.315,.286,.185,.009,.093,bezel)
 const receiptMap=canvas(64,96,c=>{
  c.fillStyle='#e2d9be';c.fillRect(0,0,64,96)
  c.fillStyle='#6b695e';c.fillRect(9,12,35,3)
  for(let i=0;i<5;i++){c.fillRect(9,24+i*9,19+(i%3)*5,2);c.fillRect(46,24+i*9,9,2)}
  for(let i=0;i<8;i++)c.fillRect(12+i*5,74,2+i%2,11)
 })
 const paper=new T.PlaneGeometry(.15,.16,1,7)
 paper.rotateX(-half)
 const vertices=paper.attributes.position
 for(let i=0;i<vertices.count;i++){
  const t=(vertices.getZ(i)+.08)/.16
  vertices.setY(i,Math.sin(t*2.35)*.051+t*.019)
 }
 paper.computeVertexNormals()
 const receipt=new T.Mesh(paper,new T.MeshLambertMaterial({map:receiptMap,side:T.DoubleSide}))
 receipt.position.set(5.57,1.32,.342);scene.add(receipt)

 cy(4.34,1.083,.35,.105,.032,'#343630')
 cy(4.34,1.104,.35,.094,.014,steel)
 const dome=new T.Mesh(new T.SphereGeometry(.084,16,8,0,Math.PI*2,0,Math.PI/2),new T.MeshLambertMaterial({color:0xc2c8c3}))
 dome.position.set(4.34,1.11,.35);dome.scale.y=.74;scene.add(dome)
 group(props.bell=new T.Group())
 cy(0,.012,0,.019,.036,steel)
 cy(0,.034,0,.032,.013,'#e1e3d6')
 group(null);props.bell.position.set(4.34,1.172,.35)
 target('bell',4.34,1.157,.35,.225,.21,.225)
}
function bottle(x:number,y:number,z:number,c:string){
 cy(x,y+.105,z,.048,.21,c);cy(x,y+.22,z,.031,.06,cream);cy(x,y+.26,z,.013,.04,red);cy(x,y+.12,z,.049,.067,white)
}
function counter(x:number,z:number,w:number,d:number){
 f(x,z,w,.9,d,wood,'wood');b(x,.915,z,w+.035,.075,d+.035,steel)
}
export const ayranStock:T.Group[]=[]
export const waterStock:T.Group[]=[]
export const colaStock:T.Group[]=[]
let colaMap:T.CanvasTexture|undefined
export function colaCan(){
 const can=new T.Group()
 colaMap??=canvas(256,128,c=>{c.fillStyle="#a82620";c.fillRect(0,0,256,128);c.fillStyle="#f1dfb8";c.fillRect(0,18,256,5);c.fillRect(0,106,256,5);c.textAlign="center";c.font="900 italic 40px Arial";c.fillText("SHIFT",128,58);c.font="900 27px monospace";c.fillText("COLA",128,88)})
 const body=new T.Mesh(new T.CylinderGeometry(.047,.047,.145,12),new T.MeshLambertMaterial({map:colaMap}));body.position.y=.085;can.add(body)
 const metal=new T.MeshPhongMaterial({color:0xb9bfba,shininess:65})
 for(const y of [.014,.161]){const rim=new T.Mesh(new T.CylinderGeometry(.046,.046,.008,12),metal);rim.position.y=y;can.add(rim)}
 const tab=new T.Mesh(new T.TorusGeometry(.012,.003,4,8),metal);tab.rotation.x=-Math.PI/2;tab.position.set(0,.168,.006);can.add(tab)
 return can
}
let waterMap:T.CanvasTexture|undefined
export function waterBottle(){
 const bottle=new T.Group()
 waterMap??=canvas(256,128,c=>{
  c.fillStyle='#d5eff0';c.fillRect(0,0,256,128)
  c.fillStyle='#286b8b';c.fillRect(0,0,256,13);c.fillRect(0,113,256,15)
  c.fillStyle='#4b9db2';c.beginPath();c.moveTo(0,92);c.lineTo(45,76);c.lineTo(100,91);c.lineTo(160,70);c.lineTo(216,84);c.lineTo(256,75);c.lineTo(256,111);c.lineTo(0,111);c.fill()
  c.fillStyle='#20566f';c.textAlign='center';c.font='900 30px Arial'
  for(const x of [0,128,256])c.fillText('WATER',x,53)
  c.font='bold 14px monospace';c.fillText('500 ml',128,70)
 })
 const plastic=new T.MeshPhongMaterial({color:0x79bccc,transparent:true,opacity:.76,shininess:65})
 const profile=[[0,0],[.037,0],[.043,.012],[.043,.038],[.039,.044],[.043,.052],[.043,.076],[.041,.17],[.038,.183],[.024,.207],[.018,.217],[.018,.24],[0,.24]].map(([x,y])=>new T.Vector2(x,y))
 bottle.add(new T.Mesh(new T.LatheGeometry(profile,16),plastic))
 const label=new T.Mesh(new T.CylinderGeometry(.0435,.0435,.078,16,1,true),new T.MeshLambertMaterial({map:waterMap}))
 label.position.y=.124;bottle.add(label)
 const cap=new T.Mesh(new T.CylinderGeometry(.021,.021,.024,12),new T.MeshLambertMaterial({color:0x245d88}))
 cap.position.y=.244;bottle.add(cap)
 return bottle
}
let cupTexture:T.CanvasTexture|undefined
const ayranLabel=()=>cupTexture??=canvas(256,128,c=>{
 c.fillStyle='#f4f2dc';c.fillRect(0,0,256,128)
 c.fillStyle='#235a96';c.fillRect(0,0,256,13);c.fillRect(0,110,256,18)
 c.fillStyle='#3c8a9e';c.beginPath();c.moveTo(0,103);c.lineTo(0,88);c.lineTo(80,63);c.lineTo(130,100);c.lineTo(200,78);c.lineTo(256,101);c.fill()
 c.fillStyle='#174578';c.font='900 37px Arial';c.textAlign='center';c.fillText('AYRAN',128,57);c.fillText('AYRAN',0,57);c.fillText('AYRAN',256,57)
 c.font='bold 14px Arial';c.fillText('250 ml',128,81)
})
export function ayranCup(){
 const cup=new T.Group()
 const body=new T.Mesh(new T.CylinderGeometry(.055,.041,.105,16),new T.MeshLambertMaterial({map:ayranLabel()}))
 body.position.y=.054;cup.add(body)
 const lid=new T.Mesh(new T.CylinderGeometry(.058,.058,.007,16),new T.MeshLambertMaterial({color:0xc2c9ce}))
 lid.position.y=.108;cup.add(lid)
 const top=new T.Mesh(new T.CircleGeometry(.051,16),new T.MeshLambertMaterial({color:0xeff4e9}))
 top.rotation.x=-Math.PI/2;top.position.y=.112;cup.add(top)
 const tab=new T.Mesh(new T.BoxGeometry(.022,.003,.021),new T.MeshLambertMaterial({color:0xbac6c9}))
 tab.position.set(.051,.111,0);cup.add(tab)
 return cup
}
export const grillCenters=[.24,.95]
export const wraps:T.Group[][]=[[],[]]
export const loaves:T.Group[][]=[[],[]]
export const vegetables:T.Group[]=[]
export const ingredientMarkers:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>[]=[]
export const freshMarkers:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>[]=[]
export const sauceMarkers:T.Mesh[]=[]
export const meatOrderKnobs:T.Mesh[]=[]
function kitchen(){
 beginFurniture('grill')
 const grillSurface=surfaces.length,grillWall=walls.length
 counter(-3.95,.07,.87,2.52)
 const z=-.62
 b(-4.29,1.52,z,.17,1.16,.94,dark)
 group(spitHeating)
 for(let i=0;i<10;i++)b(-4.18,1.53,z-.36+i*.08,.05,.97,.046,i%2?'#ff842e':'#c53b14','lit')
 group(null)
 cy(-3.82,1,z,.395,.06,steel);cy(-3.82,1.62,z,.022,1.31,steel)

 finish()
 spit.position.set(-3.82,0,z);scene.add(spit)
 // One continuous roast with a rounded shoulder and a narrower base.
 const roastMap=canvas(256,256,c=>{
  let seed=812
  const next=()=>((seed=seed*16807%2147483647)/2147483647)
  const base=c.createLinearGradient(0,0,0,256)
  base.addColorStop(0,'#733116');base.addColorStop(.14,'#bd6635')
  base.addColorStop(.65,'#ae5125');base.addColorStop(1,'#723017')
  c.fillStyle=base;c.fillRect(0,0,256,256)
  for(let i=0;i<560;i++){
   const x=next()*256,y=next()*256,w=3+next()*24,h=1+next()*5
   c.fillStyle=['#60200780','#ffb75a70','#ffe3a068','#76250b95','#db723775'][i%5]
   for(const start of [x,x-256]){
    c.beginPath();c.ellipse(start,y,w,h,(i%7-3)*.035,0,Math.PI*2);c.fill()
   }
  }
  for(let i=0;i<2700;i++){
   c.fillStyle=i%3?'#41180940':'#ffce8459'
   c.fillRect(next()*256,next()*256,1+next()*3,1+next()*2)
  }
 })
 const profile=[new T.Vector2(0,0),new T.Vector2(.109,0),new T.Vector2(.139,.014)]
 for(let i=1;i<=32;i++){
  const t=i/32
  profile.push(new T.Vector2(spitRadius(t),.014+.852*t))
 }
 profile.push(new T.Vector2(.251,.886),new T.Vector2(.226,.898),new T.Vector2(.164,.903),new T.Vector2(0,.903))
 const roast=new T.Mesh(new T.LatheGeometry(profile,48),new T.MeshLambertMaterial({map:roastMap}))
 spitBody.position.y=1.102
 spitBody.add(roast);spit.add(spitBody)
 cy(0,2.035,0,.137,.037,steel)
 finish(spit)
 for(const s of [-1,1])b(-4.035,1.56,z+s*.433,.55,1.13,.026,steel)
 b(-3.84,2.122,z,.215,.133,.216,dark)
 function knob(a:number,color:string){
  cy(-3.475,.778,a,.044,.08,dark).rotation.z=half
  const button=new T.Group()
  if(a===z||a===z-.24)group(button)
  const face=cy(-3.427,.778,a,.037,.018,color)
  face.rotation.z=half
  if(a===z)meatOrderKnobs.unshift(face)
  else if(a===z-.24)meatOrderKnobs.push(face)
  if(a===z){props.meatOrderKnob=button;group(null)}
  b(-3.416,.798,a,.008,.025,.008,cream)
  if(a===z-.24)group(null)
 }
 for(const offset of [-.24,0,.24])knob(z+offset,dark)
 grillCenters.forEach((center,i)=>{
  b(-3.468,.778,center,.022,.139,.322,'#171c20')
  for(const side of [-1,1]){
   knob(center+side*.219,side>0?'#216bea':'#cf3023')
   target('grillHeat'+i+(side>0?'Down':'Up'),-3.46,.778,center+side*.219,.15,.166,.162)
  }
 })
 b(-3.498,.77,.069,.042,.183,2.5,steel)
 for(let i=0;i<3;i++)b(-3.497,.366,-.76+i*.83,.05,.54,.79,'#736d61')
 const heater=light(-3.43,1.62,-.69,.75,1.55,0xff6826);heater.decay=1.05;spitHeating.add(heater)
 // Rotate the square before scaling so its corners line up with the fascia.
 const hood=new T.CylinderGeometry(.39,Math.SQRT1_2,.36,4,1,false,Math.PI/4)
 shape(hood,-3.84,2.49,.05,1.10,1,2.56,'#919793')
 b(-3.84,2.24,.05,1.13,.14,2.60,'#999e9b')
 b(-3.84,2.166,.05,1.08,.012,2.52,'#454a49')
 for(let i=0;i<20;i++)b(-3.84,2.149,-1.09+i*.12,.91,.023,.061,'#787d79')
 for(const side of [-1,1]){
 poweredStrip(-3.305,2.161,.05+side*.79,.04,.019,.68,cream)
 cy(-3.27,2.24,.05+side*1.21,.018,.016,dark).rotation.z=half
 }
 b(-3.86,2.735,.05,.48,.15,.78,'#838987')
 grillCenters.forEach((center,i)=>{
 b(-3.92,1.02,center,.63,.1,.56,dark)
 for(let i=0;i<9;i++)b(-3.92,1.08,center-.2+i*.05,.51,.023,.023,steel)
 for(const side of [-1,1]){
 const hingeZ=center+side*.213
 b(-4.18,1.128,hingeZ,.052,.15,.048,dark)
 cy(-4.18,1.201,hingeZ,.037,.081,steel).rotation.x=half
 cy(-4.18,1.201,hingeZ,.017,.087,dark).rotation.x=half
 }
 const lid=props['lid'+i]=new T.Group()
 group(lid)
 b(.267,0,0,.535,.059,.54,steel)
 for(let i=0;i<9;i++)b(.265,-.035,-.2+i*.05,.48,.015,.022,dark)
 for(const s of [-1,1])b(.503,.056,s*.21,.034,.126,.024,steel)
 b(.503,.12,0,.048,.045,.477,dark)
 group(null);lid.position.set(-4.18,1.201,center)
 lid.rotation.z=1.36
 target('grill'+i,-3.93,1.37,center,.66,.78,.56)
 })
 target('spit',-3.81,1.54,-.62,.65,1.09,.69)

 solid(-4,2.14,.76,1.56)
 b(-4,.915,2.14,.795,.075,1.595,steel)
 b(-4,.38,2.14,.795,.075,1.595,steel)
 b(-4,.17,2.14,.76,.34,1.56,wood,'wood')
 b(-4.35,.64,2.14,.05,.52,1.56,wood,'wood')
 for(const z of [1.39,2.89])b(-4,.64,z,.76,.52,.04,wood,'wood')
 const sheet=durumBread()
 for(let row=0;row<2;row++){
  const z=1.79+row*.68
  target('bread'+(row+2),-3.96,.58,z,.68,.32,.61)
  b(-4,.444,z,.62,.053,.59,wood,'wood')
  for(let n=0;n<10;n++){
   const stackPiece=new T.Group()
   stackPiece.add(sheet.clone())
   stackPiece.position.set(-3.94,.475+n*.009,z)
   stackPiece.rotation.y=n*.74
   scene.add(stackPiece)
   wraps[row].push(stackPiece)
  }
 }
 for(let row=0;row<2;row++){
 const z=1.79+row*.68
 target('bread'+row,-4,1.19,z,.64,.48,.67)
 b(-4,1.0,z,.62,.095,.59,wood,'wood')
 for(let i=0;i<4;i++){
 const loaf=new T.Group(),bread=flatbread(true)
 bread.scale.set(.254/flatbreadRadius,1.44,.254/flatbreadRadius)
 loaf.position.set(-4,1.078+i*.073,z);loaf.rotation.y=i*1.7+row*.43
 loaf.add(bread);scene.add(loaf);loaves[row].push(loaf)
 }
 }
 endFurniture()
 // Rotate the complete hot line, including invisible item surfaces and footprints.
 const hot=furnishings.get('grill')![0]
 grillCenters.forEach((center,i)=>{
  const meter=props['heatBars'+i]=new T.Group()
  hot.add(meter)
  for(let n=0;n<10;n++){
   const height=.015+n*.01
   const color=new T.Color('#248aff').lerp(new T.Color('#ff301b'),n/9)
   const bar=new T.Mesh(new T.BoxGeometry(.012,height,.021),new T.MeshBasicMaterial({color}))
   bar.position.set(-3.449,.724+height/2,center-(n-4.5)*.03)
   if(n>=9)bar.material.color.set('#394043')
   meter.add(bar)
  }
 })
 hot.rotation.y=half;hot.position.set(-4.05,0,-.92)
 for(const mesh of surfaces.slice(grillSurface)){
  mesh.position.applyQuaternion(hot.quaternion).add(hot.position);mesh.quaternion.premultiply(hot.quaternion)
 }
 for(const w of walls.slice(grillWall))Object.assign(w,{x:w.z-4.05,z:-.92-w.x,w:w.d,d:w.w})
 beginFurniture('prep')
 register()
 island()
 b(-.69,.974,.48,.78,.036,.35,wood,'wood');target('board',-.69,1.04,.48,.73,.18,.33)
 const paperX=-1.28,paperZ=.48
 b(paperX,.967,paperZ,.33,.023,.31,steel)
 for(let i=0;i<12;i++){
 const sheet=new T.Group();group(sheet);b(0,0,0,.282,.004,.268,white);group(null)
 sheet.position.set(paperX,.982+i*.004,paperZ);paperStack.push(sheet)
 }
 target('paper',paperX,1.016,paperZ,.32,.115,.30)
 endFurniture()
 indoorBin(2.94,4.02,0)
 indoorBin(-5.57,2.98,1)
 buildFryerStation()
 beginFurniture('drinks');fridge(3.21,3,-1);mountRadio(3.21,2.1,2.95,-1);target('radio',3.21,2.25,2.95,.60,.29,.34);endFurniture()
 f(4.67,7.07,2.12,.755,.765,wood,'wood')
 b(4.67,.78,7.07,2.19,.065,.8,'#be8854','wood')
 const beige='#cec4a5'
 b(4.87,.86,7.16,.48,.1,.38,dark)
 b(4.87,1.15,7.18,.584,.487,.426,beige)
 b(4.87,1.15,6.954,.51,.406,.054,dark)
 pcScreen=sign(4.87,1.168,6.922,.466,.316,['Kebab OS','----------','> Bestand','  Einkauf'],Math.PI,'#102921','#92efa1')
 target('computer',4.87,1.15,6.91,.58,.48,.10)
 target('computer',4.06,1.066,6.89,.27,.50,.12)
 b(4.87,.838,6.807,.5,.049,.174,beige)
 for(let i=0;i<13;i++)for(let j=0;j<4;j++)b(4.655+i*.036,.87,6.75+j*.037,.031,.018,.03,j===3?steel:cream)
 lump(4.49,.852,6.81,.045,.036,.067,beige)
 // Left of the monitor when facing the desk, clear of the mouse and keyboard.
 b(5.41,.832,6.85,.265,.039,.235,dark)
 cy(5.41,.861,6.85,.097,.025,steel)
 group(props.recallButton=new T.Group())
 cy(0,.020,0,.079,.040,'#c92b20')
 cy(0,.043,0,.068,.008,'#ff5942')
 group(null);props.recallButton.position.set(5.41,.874,6.85)
 target('recall',5.41,.896,6.85,.25,.18,.24)
 b(4.06,1.066,7.14,.254,.498,.479,beige)
 for(let i=0;i<6;i++)b(4.06,.91+i*.023,6.895,.19,.01,.012,dark)
 b(4.06,1.209,6.894,.195,.025,.02,dark);poweredStrip(4.13,1.15,6.89,.018,.018,.02,'#94f237')
 beginFurniture('veg')
 for(let i=0;i<3;i++)target('chop'+i,.58-i*.26,1.10,2.97,.26,.24,.49)
 // Cold prep under the strip windows
 solid(1,3,2.6,.76);shade(1,3,2.6,.76)
 b(1,.93,3,2.64,.067,.79,steel)
 closedCabinet(1,2.59,2.6,.79,.895,-1)
 b(.32,.984,2.97,.78,.038,.49,'#b67b45','wood')
 bulkSauceStation()
 props.recipeBook=buildRecipeBook()

 target('recipeBook',1.54,1.095,2.91,.78,.24,.60)
 endFurniture();beginFurniture('sink')
 wash()
 // The nozzle and water share the same outlet position.
 cy(.51,1.19,3.71,.032,.47,steel)
 const pipe=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([
 new T.Vector3(.51,1.39,3.71),new T.Vector3(.51,1.44,3.73),
 new T.Vector3(.51,1.465,3.79),new T.Vector3(.51,1.465,3.92),
 new T.Vector3(.51,1.44,3.985),new T.Vector3(.51,1.37,4)
 ]),24,.029,9,false),new T.MeshLambertMaterial({color:0xb6b9b2}))
 scene.add(pipe)
 cy(.51,1.354,4,.034,.034,steel)
 cy(.51,1.335,4,.023,.004,dark)
 cy(.51,1.005,3.71,.073,.028,steel)
 b(.51,1.019,3.76,.037,.026,.13,steel)
 cy(.51,1.027,3.816,.017,.007,'#648ab0')
 // One soap pump, a dish brush and a drying towel are stored beside the basin.
 group(props.washSoap=new T.Group())
 b(0,.084,0,.098,.168,.085,'#4c9b83');b(0,.084,.044,.063,.078,.006,cream)
 cy(0,.177,0,.033,.026,steel);cy(0,.204,0,.013,.043,white)
 b(.025,.229,0,.077,.019,.027,white);b(.058,.218,0,.014,.025,.02,white)
 group(null);props.washSoap.position.set(1.11,.954,3.75)
 group(props.washBrush=new T.Group())
 b(0,.026,0,.036,.035,.16,'#57816c');lump(0,.026,-.09,.046,.035,.062,cream)
 for(let x=-1;x<=1;x++)for(let z=-2;z<=2;z++)b(x*.011,.006,-.09+z*.011,.008,.025,.008,'#d0bb83')
 group(null);props.washBrush.position.set(1.10,.954,4.02)
 group(props.washTowel=new T.Group())
 b(0,.012,0,.14,.024,.10,'#eee8d8');for(let i=0;i<3;i++)b(0,.006+i*.007,.052,.13,.003,.004,'#d3cbbb')
 group(null);props.washTowel.position.set(1.31,.954,3.76)
 b(.2,1.77,3.71,.37,.45,.22,white);b(.2,1.47,3.76,.23,.22,.02,cream)
 const brushRackX=(handoff.left+handoff.right)/2-sinkOffsetX
 b(brushRackX,2.16,3.65,1.22,.04,.06,steel)
 for(let i=0;i<5;i++){const x=brushRackX+(i-2)*.22;cy(x,1.98,3.7,.014,.36,dark);lump(x,1.77,3.7,.068,.11,.025,steel)}
 endFurniture(sinkOffsetX);makeClock(.51+sinkOffsetX,1);makeClock(-1.92,-1)
 beginFurniture('veg')
 b(.38,2.13,3.35,.40,.075,.09,steel)
 for(let i=0;i<2;i++){
 const x=.285+i*.19
 b(x,2.09,3.29,.033,.08,.13,steel)
 target(['tool','tool2'][i],x,1.90,3.28,.17,.34,.18)
 }
 target('knifeRack',-.17,1.02,2.97,.13,.14,.42)
 endFurniture();pantry()
}
 // Both cabinets have the same recessed chassis. Door planes face the aisle.
export const frozenShelves:T.Group[][]=[]
function fridge(x:number,z:number,front:1|-1){
 const drinks=front===-1
 let face=z+front*.37,angle=drinks?Math.PI:0
 solid(x,z,.92,.79);shade(x,z,.92,.8)
 b(x,1.07,z-front*.337,.8,1.59,.062,dark)
 for(const s of [-1,1]){
 b(x+s*.43,1.07,z,.05,1.6,.74,drinks?dark:steel)
 poweredStrip(x+s*.39,1.08,face-front*.07,.02,1.55,.02,white)
 }
 b(x,.135,z,.91,.27,.745,dark)
 b(x,1.985,z,.91,.23,.745,drinks?red:steel)
 for(let i=0;i<5;i++)b(x,.053+i*.037,face+front*.01,.71,.011,.014,steel)
 sign(x,1.984,face+front*.012,.82,.16,['Kühlschrank'],angle,drinks?'#831d14':'#1c3833')
 if(drinks){
 poweredStrip(x,1.06,z+.29,.79,1.62,.02,'#8daac3')
 for(let i=0;i<5;i++){
 const y=.29+i*.32
 b(x,y,z,.81,.024,.6,steel)
 const ayranShelf=ayranShelfIds[i-2]
 const columns=ayranShelf?ayranShelfSize/2:6
 for(let j=0;j<columns;j++)for(let row=0;row<2;row++){
 const zSlot=z-.17+row*.19
 const xSlot=x+(j-(columns-1)/2)*(ayranShelf ? .18 : .13)
 if(ayranShelf){
 const cup=ayranCup()
 cup.position.set(xSlot,y+.014,zSlot);cup.rotation.y=Math.PI
 scene.add(cup);ayranStock.push(cup)
 }else if(i===0){
 const can=colaCan();can.position.set(xSlot,y+.014,zSlot);scene.add(can);colaStock.push(can)
 }else{
 const bottle=waterBottle();bottle.position.set(xSlot,y+.014,zSlot);bottle.rotation.y=Math.PI;scene.add(bottle);waterStock.push(bottle)
 }
 }
 if(i===0)target('cola',x,y+.10,z-.17,.78,.20,.27)
 if(i===1)target('water',x,y+.14,z-.17,.78,.28,.27)
 if(ayranShelf)target(ayranShelf,x,y+.14,z-.12,.78,.28,.40)
 b(x,y+.045,z-.28,.78,.024,.02,cream)
 }

 electricLoads.push(light(x,1.52,face-.23,.8,1.8,0xb7eaff))
 }else{
 for(let i=0;i<4;i++){
 const y=.32+i*.37
 b(x,y,z,.795,.025,.62,steel)
 const bags:T.Group[]=[]
 for(let j=0;j<6;j++){
  const bag=potatoBag()
  bag.position.set(x+(j%3-1)*.192,y+.014,z+.16-Math.floor(j/3)*.135)
  bag.visible=false
  bags.push(bag)
 }
 frozenShelves.push(bags)
 target('coldShelf'+i,x,y+.17,z,.76,.32,.55)

 }
 if(developerContent)target('mysteryBottle',mysteryBottleSpot.x,mysteryBottleSpot.y+.102,mysteryBottleSpot.z,.15,.25,.16)
 }
 const o=addPanel(drinks?'drinks':'cold','Kühlschrank',x,face+.020*front,.84,1.07,1.6,front)
 const leaf=movable(o,()=>{
 face=o.z
 if(drinks)b(x,1.075,face,.78,1.6,.019,'#b3d5ec','glass')
 else{
 b(x,1.07,face,.83,1.6,.04,steel)
 for(const y of [.56,1.55])b(x,y,face+.025,.79,.015,.014,'#888b80')
 }
 for(const s of [-1,1]){
 b(x+s*.404,1.07,face,.035,1.6,.05,dark)
 b(x,1.07+s*.785,face,.83,.03,.05,dark)
 cy(x-.415,1.07+s*.68,face+front*.032,.018,.115,steel)
 }
 if(drinks)cy(x+.315,1.07,face+front*.049,.022,.097,steel).rotation.x=half
 else b(x+.315,1.07,face+front*.057,.058,.15,.025,steel)
 })
 attachLever(leaf,.315,0,front*.098,-1,drinks?steel:dark,()=>o.open)
 const handleTarget=new T.Mesh(new T.BoxGeometry(.14,.27,.15),new T.MeshBasicMaterial({visible:false}))
 handleTarget.position.set(.315,0,front*.088)
 handleTarget.userData.id=o.id;leaf.add(handleTarget);targets.push(handleTarget)
}
export const mysteryBottleSpot={x:-4.12,y:.32+3*.37+.013,z:3.79}
function pantry(){
 beginFurniture('cold');fridge(-3.85,4,1);endFurniture()
 // Keep the entire door arc and the cold cabinet's swing clear.
 for(let i=0;i<4;i++){
  for(const side of [0,1])target('supplyShelf'+i+'_'+side,-2.91+side*.6,.36+i*.505,4.075,.56,.36,.05)
 }
 solid(-2.61,3.85,1.24,.49)
 for(const x of [-3.21,-2.01])for(const z of [3.63,4.07])b(x,1.09,z,.039,2.18,.039,'#436259')
 for(let i=0;i<4;i++){
 const y=.18+i*.505
 b(-2.61,y,3.85,1.25,.04,.5,'#52706c')

 }
 // One replacement spit hangs to the left of the cold cabinet.
 b(spareSpitRackX,2.38,3.64,.8,.08,.11,steel)
 b(spareSpitRackX,2.29,3.83,.055,.18,.38,steel);cy(spareSpitRackX,2.15,3.97,.026,.13,steel)
 target('spitRack0',spareSpitRackX,1.63,3.97,.52,1.08,.48)
 produceRack()
 // Additional staff shelving on the rear wall.
 solid(-1.33,7.23,2.55,.56)
 for(const dx of [-2.57,-1.34,-.1])for(const z of [6.97,7.48])b(dx,1.08,z,.055,2.16,.055,dark)
 for(let j=0;j<5;j++){
  const y=.16+j*.48
  b(-1.33,y,7.23,2.55,.045,.57,wood,'wood')
  if(j<4)for(let slot=0;slot<4;slot++)target('woodShelf'+j+'_'+slot,-2.29+slot*.64,y+.22,7.23,.62,.42,.55)
 }
}

function ingredientMarker(x:number,index:number,raw=false){
 const map=canvas(64,64,c=>{
 c.fillStyle='#efe5ca';c.fillRect(0,0,64,64)
 c.strokeStyle='#4d534b';c.lineWidth=3;c.strokeRect(1.5,1.5,61,61)
 const ellipse=(x:number,y:number,rx:number,ry:number,color:string)=>{
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill()
 }
 if(index===0){
 ellipse(32,35,22,18,'#c8412c');ellipse(24,28,8,6,'#ed7950')
 c.fillStyle='#3d7542';c.beginPath();c.moveTo(32,25);c.lineTo(15,18);c.lineTo(27,18);c.lineTo(32,10);c.lineTo(37,18);c.lineTo(49,16);c.closePath();c.fill()
 }else if(index===1){
 for(let j=0;j<9;j++){const a=j*Math.PI*2/9;ellipse(32+Math.cos(a)*11,34+Math.sin(a)*10,13,16,j%2?'#689e46':'#487c3e')}
 ellipse(32,33,12,14,'#bad477')
 }else if(index===2){
 ellipse(32,36,21,20,'#b592af');ellipse(32,36,17,16,'#f2dfda')
 for(let j=0;j<3;j++){c.strokeStyle='#a67a9a';c.lineWidth=2;c.beginPath();c.ellipse(32,36,5+j*5,6+j*5,0,0,Math.PI*2);c.stroke()}
 }else if(index===3){
 ellipse(32,33,23,22,'#7c3e70')
 c.strokeStyle='#c189b0';c.lineWidth=3
 for(let j=0;j<6;j++){c.beginPath();c.moveTo(32,33);c.quadraticCurveTo(22+j*4,11+j*7,12+j*8,24+j*4);c.stroke()}
 }else if(index===5){
 for(const x of [21,43,32])ellipse(x,36,11,19,x===32?'#ffd741':'#eda11d')
 ellipse(32,15,4,8,'#34703d')
 }else{
 c.save();c.translate(32,31);c.rotate(-.63);ellipse(0,0,13,25,'#4e8044');ellipse(-3,-8,4,13,'#85b65c');c.restore()
 ellipse(41,42,13,11,'#3f733c');ellipse(41,42,10,8,'#cfe0a0')
 for(let j=0;j<5;j++){const a=j*1.256;ellipse(41+Math.cos(a)*4,42+Math.sin(a)*3,1.8,1.2,'#88a85b')}
 }
 })
 const plaque=new T.Mesh(new T.PlaneGeometry(.112,.112),new T.MeshBasicMaterial({map}))
 if(raw){plaque.position.set(x,1.151,2.733);plaque.rotation.set(Math.PI*.27,Math.PI,0);freshMarkers.push(plaque)}
 else{plaque.position.set(x,1.073,.241);plaque.rotation.x=-Math.PI*.27;ingredientMarkers.push(plaque)}
 scene.add(plaque)
}
function island(){
 const center=.87,length=9.98
 solid(center,.2,length,.96);shade(center,.2,length,.96)
 b(center,.915,.2,length,.075,.96,steel)
 b(center,.46,-.25,length,.92,.07,'#234940','wood')
 for(let j=0;j<54;j++)b(-4+j*.184,.46,-.296,.096,.78,.045,wood,'wood')
 for(const y of [.08,.87])b(center,y,-.315,length,.044,.052,gold)
 const badge=new T.Group()
 badge.name='counterLogoPlate'
 badge.position.set(center,.47,-.328)
 group(badge)
 b(0,0,0,.49,.49,.023,'#626b6c')
 for(const x of [-.198,.198])for(const y of [-.198,.198]){
  cy(x,y,-.014,.012,.007,'#a4a8a2').rotation.x=half
 }
 group(null)
 const logo=ksDecal('counterLogo',.37)
 logo.position.z=-.014
 badge.add(logo)

 const ingredients=['#ba281b','#83a542','#eee3d7','#742352','#519543','#ffc32a','#93a75a','#f2d89e','#ed6132']
 ingredients.forEach((c,i)=>{
 const x=i<6?panX(i):sauceX(i-6)
 b(x,.97,.04,i<6?.711:.35,.065,.37,dark)
 if(i<6){
 b(x,.986,.04,.67,.023,.345,'#717a76')
 finish()
 const portion=new T.Group();scene.add(portion);vegetables.push(portion)
 }
 if(i<6){
 const bed=new T.Group();group(bed)
 b(x,1,.04,.67,.03,.345,c);group(null)
 vegetables[i].add(bed)
 }
 if(i<6)for(let j=0;j<60;j++){
 const a=i<6?x+(j%10-4.5)*.062+rand()*.01-.005:x+rand()*.19-.095
 const d=i<6?-.1+Math.floor(j/10)*.056+rand()*.01-.005:-.09+rand()*.26
 if(i===5){
  // Rounded pepper pieces stay at their authored centimetre scale.
  cy(a,1.028+j*.00042,d,.027,.014,c)
  cy(a,1.034+j*.00042,d,.012,.004,'#ffd96a')
 }else if([0,2,4].includes(i)){cy(a,1.024+j*.00042,d,.046,.014,c);cy(a,1.032+j*.00042,d,.026,.004,['#e55931','','#b39195','','#bcd986'][i])}
 else lump(a,1.04,d,.047,.03,.018,c).rotation.y=rand()*6
 }
 if(i<6){finish(vegetables[i]);ingredientMarker(x,i)}
 })
 b(.27,.973,.48,.69,.031,.29,'#e1ba7e','wood')
 target('toolBoard',.27,1.035,.48,.69,.13,.29)
 group(props.tool=new T.Group())
 b(-.092,0,0,.21,.012,.122,steel);b(.048,0,0,.091,.012,.038,steel)
 b(.148,0,0,.155,.032,.048,dark)
 for(let i=0;i<3;i++)b(-.095,.007,-.03+i*.03,.119,.002,.009,'#535352')
 group(null);props.tool.position.set(.27,1.012,.48)
 for(let i=0;i<6;i++)target('food'+i,panX(i),1.065,.06,.71,.157,.41)
 for(let i=0;i<3;i++)target('food'+(i+6),sauceX(i),1.13,.065,.35,.27,.39)
 for(let i=0;i<=6;i++)b(panX(i)-.375,1.018,.04,.021,.034,.39,steel)
 for(const z of [-.16,.235])b(-.42,1.018,z,4.52,.034,.018,steel)
 for(const x of [-2.67,-.42,1.83])cy(x,1.214,-.18,.019,.505,steel)
 b(-.42,1.44,.004,4.54,.02,.43,'#c7edf0','glass')
 b(-.42,1.22,-.197,4.54,.46,.018,'#c7edf0','glass')
 b(-.42,1.46,-.197,4.58,.04,.04,steel)
 for(let i=0;i<3;i++){
 const x=sauceX(i)
 group(props['sauce'+i]=new T.Group())
 props['sauce'+i].position.y=-.014
 const shell=new T.Mesh(new T.CylinderGeometry(.047,.047,.165,12),new T.MeshLambertMaterial({color:0xe9eddd,transparent:true,opacity:.32,depthWrite:false}))
 shell.name='shell'
 shell.position.set(x,1.098,.065);props['sauce'+i].add(shell)
 cy(x,1.195,.065,.037,.028,cream).name='cap'
 cy(x,1.222,.065,.012,.042,[cream,red,'#66854a'][i]).name='nozzle'
 const fill=cy(x,1.016,.065,.042,.16,[cream,'#d0441c','#93a75a'][i])
 fill.name='fill'
 sauceLevels.push(fill)
 const label=sign(x,1.119,.114,.08,.039,[['KNOBI','SCHARF','KRÄUTER'][i]])
 label.name='sauceLabel';sauceMarkers.push(label)
 group(null)

 }
 closedCabinet(.87,.703,9.98,.91,.878,1)
}

function bulkSauceStation(){
 for(let i=0;i<3;i++){
 // Bulk sauce tubes on the wall over the vegetable station.
 const sx=(handoff.left+handoff.right)/2+(i-1)*.41
 b(sx,1.82,3.35,.27,.39,.22,steel)
 b(sx,1.82,3.436,.35,.035,.095,steel)
 group(props['bulkSauce'+i]=new T.Group())
 const tank=new T.Mesh(new T.CylinderGeometry(.126,.126,.39,12),new T.MeshLambertMaterial({color:0xd9e4dc,transparent:true,opacity:.23,depthWrite:false}))
 props['bulkSauce'+i].add(tank)
 const bulk=cy(0,0,0,.119,.37,[cream,'#d0441c','#93a75a'][i]);bulkSauceLevels.push(bulk)
 cy(0,.20,0,.128,.024,steel);cy(0,-.20,0,.128,.024,steel)
 cy(0,-.23,0,.038,.09,steel)
 sign(0,.02,-.125,.20,.10,[['KNOBI','SCHARF','KRÄUTER'][i]],Math.PI,'#25463b')
 group(null);props['bulkSauce'+i].position.set(sx,1.82,3.20)
 target('sauceRefill'+i,sx,1.75,3.20,.30,.48,.32)
 }
}

function indoorBin(x:number,z:number,index:number){
 const g=new T.Group();group(g)
 b(0,.045,0,.49,.09,.49,dark)
 for(const side of [-1,1]){
 b(side*.23,.37,0,.055,.65,.49,'#444a41')
 b(0,.37,side*.23,.41,.65,.055,'#444a41')
 b(side*.235,.708,0,.075,.055,.52,'#202722')
 b(0,.708,side*.235,.49,.055,.075,'#202722')
 }
 group(null);g.position.set(x,0,z);collisionGroups.push(g)
 solid(x,z,.52,.52)
 const levels:T.Group[]=[]
 for(let n=0;n<8;n++){
 const layer=new T.Group();group(layer)
 b(0,.106+n*.075,0,.397,.073,.397,['#79543b','#907046','#60452f'][n%3])
 for(let j=0;j<7;j++)lump(Math.sin(j*5+n)*.16,.144+n*.075,Math.cos(j*2.7+n)*.15,.048,.032,.054,['#8d633d','#bda878','#76894c','#a95637','#d5ba91'][((j+n)%5)])
 group(null);g.add(layer);layer.visible=false;levels.push(layer)
 }
 wasteLayers[index]=levels
 target(index?'trash'+index:'trash',x,.49,z,.55,.53,.55)
}
function produceRack(){
 const x=1.77,z=7.21
 solid(x,z,1.82,.67)
 for(const side of [-1,1])for(const dx of [-.87,0,.87])b(x+dx,1.06,z+.27*side,.052,2.12,.052,dark)
 for(let j=0;j<6;j++){
  const px=x+(j%2-.5)*.87,y=.46+Math.floor(j/2)*.666
  for(const side of [-1,1]){
   b(px,y-.119+.103*side,z+.265*side,.87,.052,.054,dark)
   b(px+.399*side,y-.111,z,.046,.056,.61,wood,'wood').rotation.x=-.37
  }
  const crate=new T.Group();group(crate)
  b(0,-.071,0,.78,.061,.55,'#86532e','wood')
  for(const side of [-1,1]){
   b(side*.369,.04,0,.04,.22,.555,wood,'wood')
   for(const level of [0,.101])b(0,level,side*.267,.78,.08,.035,'#c98e51','wood')
  }
  const pieces:T.Mesh[]=[];freshStock.push(pieces)
  for(let n=0;n<6;n++){
   const px=(n%3-1)*.19,pz=-.115+Math.floor(n/3)*.214
   if(j===5){
    pieces.push(lump(px,.07,pz,.064,.09,.067,'#f3bf2c'))
   }else pieces.push(lump(px,.062,pz,.07,.08,.07,red))
  }
  group(null);crate.position.set(px,y,z);crate.rotation.x=-.37
  collisionGroups.push(crate)
  ingredientMarker(px,j,true)
  const label=freshMarkers[j];label.position.set(px,y-.033,6.90);label.rotation.set(0,Math.PI,0);label.scale.setScalar(1.42)
  target('fresh'+j,px,y,7.18,.79,.43,.58)
 }
}
function outdoorBins(){
 const {x,z}=outsideBin
 solid(x,z,2.12,1.12)
 b(x,.15,z,2,.08,1.04,'#284b40')
 for(const sign of [-1,1]){
  b(x+sign*.965,.57,z,.07,.92,1.04,'#386556')
  b(x,.57,z+sign*.485,1.86,.92,.07,'#386556')
  b(x+sign*1.005,1.032,z,.10,.085,1.12,dark)
  b(x,1.032,z+sign*.51,1.91,.085,.10,dark)
 }
 for(const side of [-1,1]){
  for(const dz of [-.37,.37])cy(x+side*.85,.14,z+dz,.135,.11,dark).rotation.z=half
  for(let i=0;i<4;i++)b(x+side*(.4+i*.17),.59,z+.53,.068,.74,.062,'#284b40')
 }
 group(outsideBinLid);b(0,.045,.55,2.13,.098,1.11,'#25443e')
 for(let j=0;j<10;j++)b(-.9+j*.2,.11,.55,.09,.04,.94,'#35594c')
 b(0,.074,1.15,.51,.06,.11,dark)
 group(null);outsideBinLid.position.set(x,1.07,z-.55);collisionGroups.push(outsideBinLid)
 target('outdoorTrash',x,.76,z,2.14,1.13,1.18)
 const bedX=.37,bedZ=8.24
 b(bedX,.036,bedZ,1.92,.072,.85,'#373d37','wood')
 b(bedX,.093,bedZ,1.83,.07,.78,'#b09a76','wood')
 b(bedX+.66,.169,bedZ,.39,.09,.63,'#dad0b1','wood').rotation.y=.065
 const blanket=new T.Shape()
 blanket.moveTo(-.91,-.388);blanket.lineTo(.38,-.388);blanket.lineTo(.38,-.045)
 blanket.lineTo(.14,.388);blanket.lineTo(-.91,.388);blanket.closePath()
 const cover=new T.ExtrudeGeometry(blanket,{depth:.054,bevelEnabled:false})
 cover.rotateX(-half)
 shape(cover,bedX,.124,bedZ,1,1,1,'#456354','wood')
 for(let i=0;i<5;i++)b(bedX-.77+i*.19,.182,bedZ,.008,.005,.72,'#617e6b')
 const fold=new T.Shape()
 fold.moveTo(.14,.388);fold.lineTo(.38,-.045);fold.lineTo(-.10,.14);fold.closePath()
 const foldGeo=new T.ShapeGeometry(fold);foldGeo.rotateX(-half)
 shape(foldGeo,bedX,.182,bedZ,1,1,1,'#b6ad89','wood')
 target('sleepBag',bedX,.16,bedZ,1.94,.28,.88)
}
function makeClock(x:number,side:number){
 const y=2.47,z=3.5+side*.115
 cy(x,y,z,.218,.048,dark).rotation.x=half
 cy(x,y,z+side*.03,.193,.026,'#eae2ca').rotation.x=half
 for(let i=0;i<12;i++){
 const a=i*Math.PI/6
 b(x+Math.sin(a)*.161,y+Math.cos(a)*.161,z+side*.049,.014,.035,.008,dark).rotation.z=-a
 }
 for(let i=0;i<3;i++){
 const hand=new T.Group();group(hand)
 b(0,[.052,.074,.081][i],0,i===2?.007:.016,[.11,.15,.166][i],.01,i===2?red:dark)
 group(null);hand.position.set(x,y,z+side*(.06+i*.009));hand.rotation.y=side<0?Math.PI:0;hand.rotation.z=-i*1.7;clockHands.push(hand)
 }
 cy(x,y,z+side*.092,.019,.016,steel).rotation.x=half
}
export const controls:T.Mesh[]=[]
export const tubes:T.Mesh[]=[]
export const ceiling:T.SpotLight[]=[]
export const stream=new T.Group()
export const props:Record<string,T.Group>={}
export const fryerX=-.73,fryerZ=3.10
function buildFryerStation(){
 finish()
 beginFurniture('fryer')
 const x=fryerX,z=fryerZ,metal='#b9c5c6',rim='#eef5ee',dark='#30393c'
 solid(x,z,.70,.70)
 // Controls face the kitchen aisle.
 const body=new T.Group()
 group(body)
 for(const a of [-.26,.26])for(const d of [-.26,.26]){
  cy(a,.064,d,.062,.047,dark).rotation.z=half
  b(a,.13,d,.043,.095,.044,metal)
 }
 b(0,.47,0,.65,.65,.66,'#838f95')
 b(0,.45,.335,.61,.55,.026,metal)
 b(0,.66,.365,.255,.03,.045,dark)
 for(let i=0;i<5;i++)b(0,.21+i*.024,.351,.32,.011,.008,dark)
 b(0,.835,.355,.68,.174,.07,metal)
 b(0,.835,.394,.57,.125,.014,dark)
 b(0,.82,0,.70,.05,.70,metal)
 for(const k of [-1,1]){
  b(k*.335,.93,0,.03,.20,.70,metal)
  b(0,.93,k*.335,.66,.20,.03,metal)
 }
 for(const side of [-1,1]){
  b(side*.332,1.04,0,.04,.055,.72,rim)
  b(0,1.04,side*.33,.67,.055,.04,rim)
 }
 b(0,1.04,0,.018,.055,.64,rim)
 b(0,1.15,-.34,.69,.34,.06,metal)
 for(const side of [-1,1]){
  const a=side*.16
  b(a,.856,.404,.12,.051,.01,'#902e21')
  for(let i=0;i<4;i++)b(a-.045+i*.03,.803,.404,.019,.016,.01,i===0?'#64ee91':rim)
  b(a, .981,0,.296,.009,.61,'#b57617')
  for(let n=0;n<4;n++)b(a-.095+n*.06,.987,.14*Math.cos(n*4),.038,.002,.095,'#ecc351')
  // The rear rack stays fixed while each basket moves in its own local frame.
  for(const height of [1.32,1.52])b(a,height,-.33,.16,.026,.037,rim)
  for(const k of [-1,1])b(a+k*.076,1.37,-.33,.026,.33,.037,metal)
  const basket=wells[side===1?0:1].basket
  group(basket)
  for(const k of [-1,1]){
   for(let i=0;i<9;i++)b(k*.128,.05,-.2+i*.05,.009,.118,.008,metal)
   for(let i=0;i<6;i++)b(0,i*.021,k*.20,.26,.007,.008,rim)
   b(k*.024,.138,.27,.012,.22,.012,metal).rotation.x=.65
   for(const h of [0,.11])b(k*.128,h,0,.012,.012,.41,rim)
   for(let i=0;i<5;i++)b(k*.128,.004+i*.023,0,.006,.006,.40,metal)
  }
  b(0,.222,.455,.055,.045,.26,dark)
  for(let i=0;i<8;i++)b(-.112+i*.032,-.004,0,.008,.007,.40,rim)
  group(body)
  body.add(basket)
  basket.position.set(a,1.022,0)
  target(side===1?'fry0':'fry1',x-a,1.14,z-.066,.316,.39,.79)
 }
 group(null)
 body.position.set(x,0,z)
 body.rotation.y=Math.PI
 collisionGroups.push(body)
 endFurniture()
 // Only the station belongs to this footprint, including its raised handles.
 furnitureAreas.set('fryer',new T.Box3().setFromObject(body))
}
export let pcScreen:T.Mesh
function target(id:string,x:number,y:number,z:number,w:number,h:number,d:number){
 const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({visible:false}))
 m.position.set(x,y,z);m.userData.id=id;scene.add(m);controls.push(m)
}
function movable(o:typeof doors[number],make:()=>void){
 const g=new T.Group();group(g);make();group(null)
 g.children.forEach(m=>{m.position.x-=o.x;m.position.y-=o.y;m.position.z-=o.z})
 const m=new T.Mesh(new T.BoxGeometry(o.w,o.h,.115),new T.MeshBasicMaterial({visible:false}))
 m.userData.id=o.id;g.add(m);targets.push(m);panels.push(g)
 if(o.travel){
 const inside=new T.Mesh(new T.BoxGeometry(o.w-.055,o.h-.03,.58),m.material)
 inside.position.z=-o.front*.31;inside.userData.id=o.id;g.add(inside);targets.push(inside)
 }
 return g
}
function closedCabinet(x:number,z:number,w:number,depth:number,top:number,front:number){
 const centerZ=z-front*depth/2
 b(x,.045,centerZ,w,.09,depth,dark)
 // One sealed wood body closes both sides and both ends; there is no cavity
 // behind the visible facade for the player or camera to see through.
 b(x,(top+.09)/2,centerZ,w,top-.09,depth,wood,'wood')
}
function wash(){
 solid(1.22,4,2.44,.72)
 shade(1.22,4,2.44,.72)
 b(1.73,.844,4,1.42,.206,.72,steel)
 b(.51,.747,4,.89,.04,.56,'#717c7c')
 for(const s of [-1,1]){
 b(.51+s*.48,.847,4,.06,.2,.72,steel)
 b(.51,.847,4+s*.321,.92,.2,.078,steel)
 }
 cy(.51,.772,4,.059,.009,dark)
 for(let i=-2;i<=2;i++)b(.51+i*.016,.778,4,.006,.003,.085,steel)
 closedCabinet(1.22,4.39,2.44,.75,.73,1)
 stream.position.set(.51,1.333,4)
 scene.add(stream);stream.visible=false
 target('tap',.51,1.12,4,.9,.72,.68)
 b(2.12,.988,4.07,.48,.063,.428,'#25463b')
 b(1.44,.988,4.07,.48,.063,.428,'#5d4034')
 target('plate',2.12,1.121,4.07,.45,.29,.42)
 target('dirtyStack',1.44,1.121,4.07,.45,.29,.42)
}

export function build(){building();kitchen();outdoorBins();surroundings();finish()
 group(entranceBoards);for(let i=0;i<3;i++)b(-4.3,.6+i*.48,7.69,1.42,.16,.07,'#986c42','wood').rotation.z=(i%2?.13:-.13)
 group(null);collisionGroups.push(...panels,entranceBoards,spit,props.lid0,props.lid1,props.bell,props.recallButton,props.washSoap,props.washBrush,props.washTowel,...[0,1,2].map(i=>props['bulkSauce'+i]),...loaves.flat(),...wraps.flat(),...vegetables,...paperStack,...ayranStock,...waterStock,...colaStock,...freshStock.flat());updateFurniture()
}
