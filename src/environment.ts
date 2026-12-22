import * as T from 'three'
import {box as b,cyl as cy,fixture as f,light,sign,shade,rand,lump,finish,group,scene,shape,canvas,surfaces,collisionGroups} from './art'
import {attachOrderBoard} from './orders'
import {doors,solid,addPanel,walls,doorLockX,doorLockY,doorLockDepth} from './world'
import {owned,entered,type FurnitureId} from './progression'
const furnishings=new Map<FurnitureId,T.Group[]>()
let capture:{id:FurnitureId,objects:Set<T.Object3D>,walls:number,surfaces:number}|null=null
function beginFurniture(id:FurnitureId){finish();capture={id,objects:new Set(scene.children),walls:walls.length,surfaces:surfaces.length}}
function endFurniture(){
 if(!capture)return
 finish();const {id,objects,walls:wallStart,surfaces:surfaceStart}=capture
 const g=new T.Group();g.name='furniture:'+id
 for(const object of scene.children.slice())if(!objects.has(object))g.add(object)
 scene.add(g);const groups=furnishings.get(id)??[];groups.push(g);furnishings.set(id,groups)
 walls.slice(wallStart).forEach(w=>w.station=id)
 surfaces.slice(surfaceStart).forEach(s=>s.userData.station=id)
 capture=null
}
export function updateFurniture(){for(const [id,groups] of furnishings)groups.forEach(g=>g.visible=owned(id));entranceBoards.visible=!entered()}
export const entranceBoards=new T.Group()
const previews=new Map<FurnitureId,{root:T.Group,bounds:T.Box3}>()
export function furniturePreview(id:FurnitureId){
 let preview=previews.get(id)
 if(preview)return preview
 const root=new T.Group();root.name='preview:'+id
 const bounds=new T.Box3(),material=new T.LineBasicMaterial({color:0xffdc4f,transparent:true,opacity:.94,depthTest:true})
 const fill=new T.MeshBasicMaterial({color:0xffcf38,transparent:true,opacity:.10,depthWrite:false,polygonOffset:true,polygonOffsetFactor:1})
 for(const source of furnishings.get(id)??[]){
 source.updateMatrixWorld(true)
 source.traverse(object=>{
 if(!(object instanceof T.Mesh)||object.material instanceof T.Material&&!object.material.visible||object.userData.id||!object.visible)return
 let parent=object.parent;while(parent&&parent!==source){if(!parent.visible)return;parent=parent.parent}
 const geom=object.geometry as T.BufferGeometry
 const edge=new T.EdgesGeometry(geom,24)
 const add=(matrix:T.Matrix4)=>{const position=new T.Vector3().setFromMatrixPosition(matrix);if(position.y>3)return;const line=new T.LineSegments(edge,material);line.matrix.copy(matrix);line.matrixAutoUpdate=false;root.add(line);const ghost=new T.Mesh(geom,fill);ghost.matrix.copy(matrix);ghost.matrixAutoUpdate=false;root.add(ghost);geom.computeBoundingBox();bounds.union(geom.boundingBox!.clone().applyMatrix4(matrix))}
 if(object instanceof T.InstancedMesh){for(let i=0;i<object.count;i++){const m=new T.Matrix4();object.getMatrixAt(i,m);add(new T.Matrix4().multiplyMatrices(object.matrixWorld,m))}}
 else add(object.matrixWorld)
 })
 }
 // Fixed furniture locations use the actual collision footprints for targeting.
 bounds.makeEmpty();for(const wall of walls.filter(w=>w.station===id)){bounds.expandByPoint(new T.Vector3(wall.x-wall.w/2,0,wall.z-wall.d/2));bounds.expandByPoint(new T.Vector3(wall.x+wall.w/2,1.8,wall.z+wall.d/2))}
 root.visible=false;scene.add(root);preview={root,bounds};previews.set(id,preview);return preview
}
export function hideFurniturePreviews(){for(const p of previews.values())p.root.visible=false}
export function resetEntranceBoards(){entranceBoards.children.forEach((board,i)=>{board.position.set(3.28,.6+i*.48,-3.59);board.rotation.set(0,0,i%2?.13:-.13);board.visible=true})}
const steel='#b6b9b2',red='#942c20',dark='#343630',cream='#f7eaca',wood='#a66b42',gold='#ffd27a',white='#fff9de',half=Math.PI/2
export const panels:T.Group[]=[]
export const targets:T.Mesh[]=[]
function wall(x:number,z:number,w:number,d:number,h=2.8,y=h/2){
 if(y-h/2<1)solid(x,z,w,d)
 const n=Math.ceil(Math.max(w,d)/1.65),m=Math.ceil(h/1.6)
 for(let i=0;i<n;i++)for(let j=0;j<m;j++)b(x+(w>d?w*((i+.5)/n-.5):0),y+h*((j+.5)/m-.5),z+(w>d?0:d*((i+.5)/n-.5)),w>d?w/n:w,h/m,w>d?d:d/n,cream,'tile')
 if(y-h/2<1)b(x,.14,z,w+.02,.25,d+.02,red)
}
export const spit=new T.Group()
export const meatRings:T.Group[]=[]
export const freshStock:T.Mesh[][]=[]
export const wasteLayers:T.Group[][]=[]
export const clockHands:T.Group[]=[]
export const outsideBinLid=new T.Group()
export const secondBinLid=new T.Group()
export const sauceLevels:T.Mesh[]=[]
export const bulkSauceLevels:T.Mesh[]=[]
export const paperStack:T.Group[]=[]
function building(){
 for(let i=-3;i<=3;i++)for(let j=-2;j<=2;j++)b(i*1.32,-.045,j*1.44,1.32,.09,1.44,(i+j)%2?'#ab674b':'#a76148','tile')
 b(0,2.9,0,9.45,.2,7.44,'#aea293')
 b(0,3.04,0,9.55,.15,7.55,red)
 wall(-4.5,0,.16,7)
 wall(-.94,-3.5,7.12,.16);wall(4.22,-3.5,.56,.16);wall(3.28,-3.5,1.32,.16,.6,2.5)
 wall(-.16,-2.42,.14,2.16);wall(-3.36,-1.34,2.28,.14);wall(-.52,-1.34,.72,.14);wall(-1.55,-1.34,1.34,.14,.6,2.5)
 wall(4.5,-2.15,.16,2.7);wall(4.5,2.15,.16,2.7);wall(4.5,0,.16,1.6,1);wall(4.5,0,.16,1.6,.88,2.36)
 b(4.5,1.46,-.4,.035,.92,.8,'#aadcef','glass')
 for(const z of [-.8,0,.8])b(4.5,1.46,z,.18,.97,.04,steel)
 for(const y of [1,1.92])b(4.5,y,0,.23,.05,1.7,steel)
 b(4.44,1,0,1.08,.075,1.94,wood,'wood');solid(4.44,0,1.08,1.94)
 b(5,2.37,0,1.34,.1,2.35,red);b(4.74,2.27,0,.16,.07,.85,white,'lit')
 light(4.9,2,0,2.7,3)

 // Ticket rail, heat shelf and pickup bay
 for(const s of [-1,1]){
 b(4.39,1.48,s*.85,.14,1.1,.1,dark)
 b(4.45,1.01,s*.94,1.13,.05,.04,steel)
 b(4.35,.78,s*.71,.1,.4,.06,dark)
 b(4.21,.8,s*.71,.45,.055,.05,steel).rotation.z=-.75
 }
 b(4.31,1.99,0,.24,.115,1.86,dark)
 b(4.31,1.926,0,.08,.019,1.54,gold,'lit')
 b(4.46,1.045,0,1.08,.025,1.88,steel)
 b(4,1.062,.17,.184,.01,1.37,dark)
 for(let i=0;i<18;i++)b(4,1.069,-.46+i*.074,.15,.006,.009,steel)
 b(4.35,1.63,1.32,.19,.66,.85,dark)
 attachOrderBoard(sign(4.243,1.66,1.32,.745,.465,['ORDER'],-half))
 for(let i=0;i<5;i++)b(4.24,1.297,1.08+i*.1,.015,.025,.048,i===0?'#abff74':steel,'lit')
 b(4.35,2.18,0,.13,.06,1.82,steel)
 for(let i=0;i<4;i++){const z=-.67+i*.2;b(4.27,2.105,z,.012,.2,.153,white);for(let j=0;j<4;j++)b(4.261,2.15-j*.023,z,.009,.006,.102,dark)}
 for(let i=0;i<13;i++){
 const c=i%2?cream:red
 b(5.04,2.44,-1.2+i*.2,1.47,.085,.199,c).rotation.z=-.13
 b(5.76,2.277,-1.2+i*.2,.04,.16,.199,c)
 }
 sign(5.787,2.28,0,1.54,.21,['01   •   ABHOLUNG'],half)
 sign(4.61,1.51,1.84,1.25,.78,['DÖNER     $7.50','DÜRÜM     $8.00','AYRAN     $2.00'],half,'#18342d')
 for(const z of [-1.58,1.58]){cy(5.32,.35,z,.066,.7,red);cy(5.32,.56,z,.068,.13,cream);solid(5.32,z,.14,.14)}
 // Continuous front wall with clerestory glazing above the worktops
 wall(0,3.5,9,.16,1.52)
 wall(0,3.5,9,.16,.53,2.535)
 for(const x of [-4.27,0,4.27])wall(x,3.5,x===0?1.68:.46,.16,.75,1.895)
 for(const x of [-2.35,2.35]){
 b(x,1.895,3.5,3.02,.75,.03,'#a4cad9','glass')
 for(const dx of [-1.51,0,1.51])b(x+dx,1.895,3.5,.046,.77,.11,'#484e49')
 for(const y of [1.52,2.27])b(x,y,3.5,3.1,.065,.13,'#48534c')
 }
 b(0,.52,3.605,9.04,1.02,.08,'#8f3227','wood')
 for(let i=0;i<18;i++)b(-4.25+i*.5,.52,3.652,.012,1.01,.012,'#773227')
 b(0,1.045,3.63,9.04,.05,.14,'#525c54')
 b(0,.085,3.63,9.04,.08,.14,'#424d46')
 for(const x of [-4.49,4.49])b(x,1.39,3.61,.12,2.77,.12,'#63746a')
 sign(0,1.87,3.61,1.48,.61,['DRIVE THRU','→   11 – 01   →'])
 for(const y of [1.41,1.47,2.32])b(0,y,3.406,8.94,.04,.04,red)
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
 b(u+o.hinge*.075,-.055,side*.134,.19,.038,.038,steel)
 for(let i=0;i<5;i++)b(0,-.43-i*.049,side*.043,.53,.024,.021,dark)
 }
 for(const y of [-.88,0,.88])cy(o.hinge*(w/2-.018),y,0,.039,.155,steel)
 }else{
 b(0,0,0,.025,h,o.d,'#c7e6ea','glass')
 for(const side of [-1,1]){
 b(0,0,side*.38,.065,h,.043,steel)
 b(0,side*.435,0,.07,.045,o.d,steel)
 }
 b(-.06,0,.31,.06,.24,.032,dark)
 }
 group(null)
 const target=new T.Mesh(new T.BoxGeometry(w+.04,h,o.d+.04),new T.MeshBasicMaterial({visible:false}))
 target.userData.id=o.id;g.add(target);targets.push(target)
 }
 for(const x of [-2.5,1.8])for(const z of [-2.3,.15,2.56]){
 b(x,2.74,z,1.44,.09,.26,steel)
 const pair=new T.Group();group(pair)
 for(const dz of [-.064,.064])b(x,2.68,z+dz,1.34,.05,.058,white,'lit')
 group(null);tubes.push(...pair.children as T.Mesh[])
 const lamp=light(x,2.27,z,z===.15?3.5:2.65,4.6,0xffe6bf)
 lamp.decay=1.15
 ceiling.push(lamp)
 }
}

function bottle(x:number,y:number,z:number,c:string){
 cy(x,y+.105,z,.048,.21,c);cy(x,y+.22,z,.031,.06,cream);cy(x,y+.26,z,.013,.04,red);cy(x,y+.12,z,.049,.067,white)
}
function counter(x:number,z:number,w:number,d:number){
 f(x,z,w,.9,d,wood,'wood');b(x,.915,z,w+.035,.075,d+.035,steel)
}
export const ayranStock:T.Group[]=[]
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
export const loaves:T.Group[][]=[[],[]]
export const vegetables:T.Group[]=[]
export const ingredientMarkers:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>[]=[]
export const freshMarkers:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>[]=[]
function kitchen(){
 beginFurniture('grill')
 counter(-3.95,.07,.87,2.52)
 const z=-.62
 b(-4.29,1.52,z,.17,1.16,.94,dark)
 for(let i=0;i<10;i++)b(-4.18,1.53,z-.36+i*.08,.05,.97,.046,i%2?'#ff842e':'#c53b14','lit')
 cy(-3.82,1,z,.395,.06,steel);cy(-3.82,1.62,z,.022,1.31,steel)

 finish()
 spit.position.set(-3.82,0,z);scene.add(spit)
 for(let i=0;i<58;i++){
 const ring=new T.Group();meatRings.push(ring)
 const r=.139+i*.0022+rand()*.014,y=1.112+i*.0156
 const c=['#9d401b','#ce7132','#b65522','#d68949','#853417'][Math.floor(rand()*5)]
 cy(.012*Math.sin(i*.22),y,0,r,.019,c).rotation.y=i*.083
 for(let j=0;j<7;j++){
 const a=j*.897+i*.031+rand()*.21
 lump(r*Math.cos(a),y,r*Math.sin(a),.018,.021,.047,j%3?c:'#69270f').rotation.y=-a
 }
 finish(ring);spit.add(ring)
 }
 cy(0,2.035,0,.137,.037,steel)
 finish(spit)
 for(const s of [-1,1])b(-4.035,1.56,z+s*.433,.55,1.13,.026,steel)
 b(-3.84,2.122,z,.215,.133,.216,dark)
 for(let i=0;i<7;i++){
 const a=-.91+i*.324
 cy(-3.475,.778,a,.044,.08,dark).rotation.z=half
 b(-3.426,.8,a,.008,.031,.009,cream)
 }
 b(-3.498,.77,.069,.042,.183,2.5,steel)
 for(let i=0;i<3;i++)b(-3.497,.366,-.76+i*.83,.05,.54,.79,'#736d61')
 light(-3.43,1.62,-.69,.75,1.55,0xff6826).decay=1.05
 // Rotate the square before scaling so its corners line up with the fascia.
 const hood=new T.CylinderGeometry(.39,Math.SQRT1_2,.36,4,1,false,Math.PI/4)
 shape(hood,-3.84,2.49,.05,1.10,1,2.56,'#919793')
 b(-3.84,2.24,.05,1.13,.14,2.60,'#999e9b')
 b(-3.84,2.166,.05,1.08,.012,2.52,'#454a49')
 for(let i=0;i<20;i++)b(-3.84,2.149,-1.09+i*.12,.91,.023,.061,'#787d79')
 for(const side of [-1,1]){
 b(-3.305,2.161,.05+side*.79,.04,.019,.68,cream,'lit')
 cy(-3.27,2.24,.05+side*1.21,.018,.016,dark).rotation.z=half
 }
 b(-3.86,2.735,.05,.48,.15,.78,'#838987')
 for(const x of [-3.9,1.3]){cy(x,3.37,0,.26,.56,steel);for(let i=0;i<4;i++)cy(x,3.54+i*.05,0,.32,.022,dark)}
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
 endFurniture()
 target('pass',4.45,1.13,.4,.53,.2,.54)
 // Counter bell beside the left edge of the serving plate.
 cy(4.09,1.083,-.39,.105,.032,'#343630')
 cy(4.09,1.104,-.39,.094,.014,steel)
 const dome=new T.Mesh(new T.SphereGeometry(.084,16,8,0,Math.PI*2,0,Math.PI/2),new T.MeshLambertMaterial({color:0xc2c8c3}))
 dome.position.set(4.09,1.11,-.39);dome.scale.y=.74;scene.add(dome)
 group(props.bell=new T.Group())
 cy(0,.012,0,.019,.036,steel)
 cy(0,.034,0,.032,.013,'#e1e3d6')
 group(null);props.bell.position.set(4.09,1.172,-.39)
 target('bell',4.09,1.157,-.39,.225,.21,.225)
 target('drinkPass',4.13,1.14,.76,.20,.21,.21)
 // Bread bench beside the press
 beginFurniture('grill')
 counter(-4,2.14,.76,1.56)
 for(let row=0;row<2;row++){
 const z=1.79+row*.68
 target('bread'+row,-4,1.19,z,.6,.48,.64)
 b(-4,.99,z,.62,.055,.59,wood,'wood')
 for(const s of [-1,1])b(-4,1.06,z+s*.294,.62,.17,.025,wood)
 for(let i=0;i<4;i++){
 finish()
 const loaf=new T.Group();scene.add(loaf);loaves[row].push(loaf)
 const y=1.06+i*.078
 cy(-4,y,z,.254,.077,i%2?'#e6b16b':'#d99b58').rotation.y=rand()
 for(let n=0;n<18;n++)lump(-4+rand()*.32-.16,y+.04,z+rand()*.32-.16,.015,.006,.007,cream)
 finish(loaf)
 }
 }
 endFurniture();beginFurniture('prep')
 island()
 b(-.69,.974,.48,.78,.036,.35,wood,'wood');target('board',-.69,1.04,.48,.73,.18,.33)
 // Paper stack in front of the sauce bottles, on the right of the spatula board.
 b(.99,.967,.49,.33,.023,.31,steel)
 for(let i=0;i<12;i++){
 const sheet=new T.Group();group(sheet);b(0,0,0,.282,.004,.268,white);group(null)
 sheet.position.set(.99,.982+i*.004,.49);paperStack.push(sheet)
 }
 target('paper',.99,1.016,.49,.32,.115,.30)
 endFurniture()
 indoorBin(3.96,-1.34,'trash1',-half)
 // Chilled drinks next to handover
 beginFurniture('drinks');fridge(2.94,3,-1);endFurniture()
 indoorBin(-3.26,3.09,'trash',Math.PI)
 // Inventory nook, outside the food line
 f(-1.78,3.02,2.12,.755,.765,wood,'wood')
 b(-1.78,.78,3.02,2.19,.065,.8,'#be8854','wood')
 const beige='#cec4a5'
 b(-1.58,.86,3.11,.48,.1,.38,dark)
 b(-1.58,1.15,3.13,.584,.487,.426,beige)
 b(-1.58,1.15,2.904,.51,.406,.054,dark)
 pcScreen=sign(-1.58,1.168,2.872,.466,.316,['Kebab OS','----------','> Bestand','  Einkauf'],Math.PI,'#102921','#92efa1')
 target('computer',-1.58,1.15,2.86,.58,.48,.10)
 target('computer',-2.39,1.066,2.84,.27,.50,.12)
 b(-1.58,.838,2.757,.5,.049,.174,beige)
 for(let i=0;i<13;i++)for(let j=0;j<4;j++)b(-1.795+i*.036,.87,2.7+j*.037,.031,.018,.03,j===3?steel:cream)
 lump(-1.96,.852,2.76,.045,.036,.067,beige)
 // Left of the monitor when facing the desk, clear of the mouse and keyboard.
 b(-1.04,.832,2.80,.265,.039,.235,dark)
 cy(-1.04,.861,2.80,.097,.025,steel)
 group(props.recallButton=new T.Group())
 cy(0,.020,0,.079,.040,'#c92b20')
 cy(0,.043,0,.068,.008,'#ff5942')
 group(null);props.recallButton.position.set(-1.04,.874,2.80)
 target('recall',-1.04,.896,2.80,.25,.18,.24)
 b(-2.39,1.066,3.09,.254,.498,.479,beige)
 for(let i=0;i<6;i++)b(-2.39,.91+i*.023,2.845,.19,.01,.012,dark)
 b(-2.39,1.209,2.844,.195,.025,.02,dark);b(-2.32,1.15,2.84,.018,.018,.02,'#94f237','lit')
 beginFurniture('veg')
 for(let i=0;i<3;i++)target('chop'+i,.58-i*.26,1.10,2.97,.26,.24,.49)
 // Cold prep under the strip windows
 solid(1,3,2.6,.76);shade(1,3,2.6,.76)
 b(1,.93,3,2.64,.067,.79,steel)
 drawers('veg',1,2.59,2.6,5,-1)
 b(.32,.984,2.97,.78,.038,.49,'#b67b45','wood')
 for(let j=0;j<5;j++){
 const x=.91+j*.285
 b(x,1.02,3,.276,.11,.5,'#4e6554')
 const pieces:T.Mesh[]=[];freshStock.push(pieces)
 const produceGroup=new T.Group();group(produceGroup)
 for(let n=0;n<6;n++)pieces.push(lump(x+(n%2-.5)*.121,1.12,2.855+Math.floor(n/2)*.14,.067,.079,.077,['#bd3621','#95b052','#ebe1cb','#73325e','#4c7e37'][j]))
 group(null)
 for(const z of [2.76,3.24])b(x,1.12,z,.276,.07,.028,'#577b64')
 ingredientMarker(x,j,true)
 target('fresh'+j,x,1.15,3,.274,.21,.49)
 }
 bulkSauceStation()
 endFurniture();beginFurniture('sink')
 wash()
 // The nozzle and water share the same outlet position.
 cy(.51,1.19,-3.29,.032,.47,steel)
 const pipe=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([
 new T.Vector3(.51,1.39,-3.29),new T.Vector3(.51,1.44,-3.27),
 new T.Vector3(.51,1.465,-3.21),new T.Vector3(.51,1.465,-3.08),
 new T.Vector3(.51,1.44,-3.015),new T.Vector3(.51,1.37,-3)
 ]),24,.029,9,false),new T.MeshLambertMaterial({color:0xb6b9b2}))
 scene.add(pipe)
 cy(.51,1.354,-3,.034,.034,steel)
 cy(.51,1.335,-3,.023,.004,dark)
 cy(.51,1.005,-3.29,.073,.028,steel)
 b(.51,1.019,-3.24,.037,.026,.13,steel)
 cy(.51,1.027,-3.184,.017,.007,'#648ab0')
 // One soap pump, a dish brush and a drying towel are stored beside the basin.
 group(props.washSoap=new T.Group())
 b(0,.084,0,.098,.168,.085,'#4c9b83');b(0,.084,.044,.063,.078,.006,cream)
 cy(0,.177,0,.033,.026,steel);cy(0,.204,0,.013,.043,white)
 b(.025,.229,0,.077,.019,.027,white);b(.058,.218,0,.014,.025,.02,white)
 group(null);props.washSoap.position.set(1.11,.954,-3.25)
 group(props.washBrush=new T.Group())
 b(0,.026,0,.036,.035,.16,'#57816c');lump(0,.026,-.09,.046,.035,.062,cream)
 for(let x=-1;x<=1;x++)for(let z=-2;z<=2;z++)b(x*.011,.006,-.09+z*.011,.008,.025,.008,'#d0bb83')
 group(null);props.washBrush.position.set(1.10,.954,-2.98)
 group(props.washTowel=new T.Group())
 b(0,.012,0,.14,.024,.10,'#eee8d8');for(let i=0;i<3;i++)b(0,.006+i*.007,.052,.13,.003,.004,'#d3cbbb')
 group(null);props.washTowel.position.set(1.31,.954,-3.24)
 b(.2,1.77,-3.29,.37,.45,.22,white);b(.2,1.47,-3.24,.23,.22,.02,cream)
 b(1.42,1.98,-3.35,1.22,.04,.06,steel)
 for(let i=0;i<5;i++){cy(.97+i*.22,1.8,-3.3,.014,.36,dark);lump(.97+i*.22,1.59,-3.3,.068,.11,.025,steel)}
 endFurniture();makeClock()
 beginFurniture('veg')
 b(.38,2.13,3.35,.40,.075,.09,steel)
 for(let i=0;i<2;i++){
 const x=.285+i*.19
 b(x,2.09,3.29,.033,.08,.13,steel)
 target(['tool','tool2'][i],x,1.90,3.28,.17,.34,.18)
 }
 target('knifeRack',-.17,1.02,2.97,.13,.14,.42)
 endFurniture();pantry()
 beginFurniture('grill');sign(-4.405,1.89,2.14,1.08,.22,['BROT  /  TOAST'],half)
 sign(-3.271,2.24,.05,1.12,.104,['DOPPELGRILL'],half);endFurniture()
 beginFurniture('veg');sign(1.02,1.315,3.396,1.17,.185,['GEMÜSE  /  SCHNITT'],Math.PI);endFurniture()
 beginFurniture('sink');sign(.89,2.31,-3.404,1.28,.2,['SPÜLE'],0,'#274c42');endFurniture()
}

 // Both cabinets have the same recessed chassis. Door planes face the aisle.
function fridge(x:number,z:number,front:1|-1){
 const drinks=front===-1
 let face=z+front*.37,angle=drinks?Math.PI:0
 solid(x,z,.92,.79);shade(x,z,.92,.8)
 b(x,1.07,z-front*.337,.8,1.59,.062,dark)
 for(const s of [-1,1]){
 b(x+s*.43,1.07,z,.05,1.6,.74,drinks?dark:steel)
 b(x+s*.39,1.08,face-front*.07,.02,1.55,.02,white,'lit')
 }
 b(x,.135,z,.91,.27,.745,dark)
 b(x,1.985,z,.91,.23,.745,drinks?red:steel)
 for(let i=0;i<5;i++)b(x,.053+i*.037,face+front*.01,.71,.011,.014,steel)
 sign(x,1.984,face+front*.012,.82,.16,drinks?['BUZ  •  GETRÄNKE']:['KÜHLUNG    +4°C'],angle,drinks?'#831d14':'#1c3833')
 if(drinks){
 b(x,1.06,z+.29,.79,1.62,.02,'#8daac3','lit')
 for(let i=0;i<5;i++){
 const y=.29+i*.32
 b(x,y,z,.81,.024,.6,steel)
 for(let j=0;j<6;j++)for(let row=0;row<2;row++){
 if(i===2||i===3){
 const cup=ayranCup()
 cup.position.set(x-.325+j*.13,y+.014,z-.17+row*.19);cup.rotation.y=Math.PI
 scene.add(cup);ayranStock.push(cup)
 }
 }
 if(i===2||i===3)target('ayran',x,y+.10,z-.17,.78,.18,.27)
 b(x,y+.045,z-.28,.78,.024,.02,cream)
 }

 light(x,1.52,face-.23,.8,1.8,0xb7eaff)
 }else{
 for(let i=0;i<4;i++){
 const y=.32+i*.37
 b(x,y,z,.795,.025,.62,steel)
 target('coldShelf'+i,x,y+.17,z,.76,.32,.55)

 }
 }
 const o=addPanel(drinks?'drinks':'cold','Kühlschrank',x,face+.033*front,.84,1.07,1.6,front)
 movable(o,()=>{
 face=o.z
 if(drinks)b(x,1.075,face,.78,1.6,.019,'#b3d5ec','glass')
 else{
 b(x,1.07,face,.83,1.6,.04,steel)
 for(const y of [.56,1.55])b(x,y,face+.025,.79,.015,.014,'#888b80')
 sign(x,1.39,face+.024,.35,.14,['FRISCH'],0,'#274c42')
 }
 for(const s of [-1,1]){
 b(x+s*.404,1.07,face,.035,1.6,.05,dark)
 b(x,1.07+s*.785,face,.83,.03,.05,dark)
 cy(x-.415,1.07+s*.68,face+front*.032,.018,.115,steel)
 b(x+.315,1.07+s*.225,face+front*.052,.036,.032,.11,dark)
 }
 b(x+.315,1.07,face+front*.102,.036,.49,.038,drinks?steel:dark)
 })
}
function pantry(){
 beginFurniture('cold');fridge(-3.85,-3,1);endFurniture()
 // Keep the entire door arc and the cold cabinet's swing clear.
 for(let i=0;i<4;i++)target('supplyShelf'+i,-2.61,.36+i*.505,-3.15,1.20,.36,.48)
 solid(-2.61,-3.15,1.24,.49)
 for(const x of [-3.21,-2.01])for(const z of [-3.37,-2.93])b(x,1.09,z,.039,2.18,.039,'#436259')
 for(let i=0;i<4;i++){
 const y=.18+i*.505
 b(-2.61,y,-3.15,1.25,.04,.5,'#52706c')

 }
 sign(-2.61,2.16,-3.407,1.22,.195,['TROCKENLAGER'],0,'#294a40')
 sign(-2.61,.91,-3.407,.91,.12,['RÜCKHOLABLAGE'],0,'#294a40')
 // Hanging hooks on the right of the dry rack, with room for two spits.
 b(-1.04,2.38,-3.36,1.17,.08,.11,steel)
 for(let i=0;i<2;i++){
 const x=-1.38+i*.62
 b(x,2.29,-3.17,.055,.18,.38,steel);cy(x,2.15,-3.03,.026,.13,steel)
 target('spitRack'+i,x,1.63,-3.03,.52,1.08,.48)
 }
 sign(-1.04,2.53,-3.405,1.06,.15,['SPIESSE'],0,'#294a40')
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
 solid(.02,.23,2.52,.88);shade(.02,.23,2.52,.88);b(.02,.915,.23,2.55,.075,.91,steel)
 const ingredients=['#ba281b','#83a542','#eee3d7','#742352','#519543','#93a75a','#f2d89e','#ed6132']
 ingredients.forEach((c,i)=>{
 const x=-1.04+i*.3
 b(x,.97,.04,.284,.065,.37,dark)
 if(i<5){
 b(x,.986,.04,.259,.023,.345,'#717a76')
 finish()
 const portion=new T.Group();scene.add(portion);vegetables.push(portion)
 }
 if(i<5){
 const bed=new T.Group();group(bed)
 b(x,1,.04,.259,.03,.345,c);group(null)
 vegetables[i].add(bed)
 }else b(x,1,.04,.259,.018,.345,steel)
 if(i<5)for(let j=0;j<24;j++){
 const a=i<5?x+(j%4-1.5)*.06+rand()*.01-.005:x+rand()*.19-.095
 const d=i<5?-.1+Math.floor(j/4)*.056+rand()*.01-.005:-.09+rand()*.26
 if([0,2,4].includes(i)){cy(a,1.024+j*.001,d,.036,.014,c);cy(a,1.032+j*.001,d,.026,.004,['#e55931','','#b39195','','#bcd986'][i])}
 else lump(a,1.04,d,.047,.03,.018,c).rotation.y=rand()*6
 }
 if(i<5){finish(vegetables[i]);ingredientMarker(x,i)}
 })
 b(.27,.973,.48,.69,.031,.29,'#e1ba7e','wood')
 target('toolBoard',.27,1.035,.48,.69,.13,.29)
 group(props.tool=new T.Group())
 b(-.092,0,0,.21,.012,.122,steel);b(.048,0,0,.091,.012,.038,steel)
 b(.148,0,0,.155,.032,.048,dark)
 for(let i=0;i<3;i++)b(-.095,.007,-.03+i*.03,.119,.002,.009,'#535352')
 group(null);props.tool.position.set(.27,1.012,.48)
 for(let i=0;i<8;i++)target('food'+(i===5?8:i),-1.04+i*.3,i<5?1.065:1.13,.086,.282,i<5?.157:.27,.45)
 

 // Recessed ingredient pans and wrapping end
 for(let i=0;i<9;i++)b(-1.19+i*.3,1.018,.04,.016,.034,.39,steel)
 for(const z of [-.16,.235])b(.01,1.018,z,2.44,.034,.018,steel)
 for(const x of [-1.17,1.18])cy(x,1.22,-.16,.017,.54,steel)
 b(0,1.49,.04,2.42,.022,.47,'#d9ece8','glass')
 b(0,1.48,-.17,2.46,.049,.036,steel)
 for(let i=0;i<3;i++){
 const x=-1.04+[6,7,5][i]*.3
 group(props['sauce'+i]=new T.Group())
 const shell=new T.Mesh(new T.CylinderGeometry(.047,.047,.165,12),new T.MeshLambertMaterial({color:0xe9eddd,transparent:true,opacity:.32,depthWrite:false}))
 shell.position.set(x,1.098,.065);props['sauce'+i].add(shell)
 cy(x,1.195,.065,.037,.028,cream);cy(x,1.222,.065,.012,.042,[cream,red,'#66854a'][i])
 const fill=cy(x,1.016,.065,.042,.16,[cream,'#d0441c','#93a75a'][i])
 sauceLevels.push(fill)
 sign(x,1.119,.114,.08,.039,[['KNOBI','SCHARF','KRÄUTER'][i]])
 group(null)

 }
 drawers('prep',.02,.703,2.52,4,1)

 sign(.01,1.48,-.145,.84,.105,['BELEGEN  /  SAUCEN'])
 sign(.01,1.48,-.2,.84,.105,['BELEGEN  /  SAUCEN'],Math.PI)
}

function bulkSauceStation(){
 for(let i=0;i<3;i++){
 // Bulk sauce tubes on the wall over the vegetable station.
 const sx=.96+i*.41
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

export const lane=[[7,12],[7,4],[7,0],[7,-6],[5,-8],[-6,-8],[-8,-6],[-8,12]]
function indoorBin(x:number,z:number,id:string,angle:number){
 const g=new T.Group();group(g)
 b(0,.045,0,.49,.09,.49,dark)
 for(const side of [-1,1]){
 b(side*.23,.37,0,.055,.65,.49,'#444a41')
 b(0,.37,side*.23,.41,.65,.055,'#444a41')
 b(side*.235,.708,0,.075,.055,.52,'#202722')
 b(0,.708,side*.235,.49,.055,.075,'#202722')
 }
 sign(0,.39,.261,.31,.16,['ABFALL'],0,'#262923')
 group(null);g.position.set(x,0,z);g.rotation.y=angle;collisionGroups.push(g)
 solid(x,z,.52,.52)
 const levels:T.Group[]=[]
 for(let n=0;n<8;n++){
 const layer=new T.Group();group(layer)
 b(0,.106+n*.075,0,.397,.073,.397,['#79543b','#907046','#60452f'][n%3])
 for(let j=0;j<7;j++)lump(Math.sin(j*5+n)*.16,.144+n*.075,Math.cos(j*2.7+n)*.15,.048,.032,.054,['#8d633d','#bda878','#76894c','#a95637','#d5ba91'][((j+n)%5)])
 group(null);g.add(layer);layer.visible=false;levels.push(layer)
 }
 wasteLayers[id==='trash'?0:1]=levels
 target(id,x,.49,z,.55,.53,.55)
}
function outdoorBins(){
 for(const x of [-3.35,-2.36]){
 const z=-4.15
 solid(x,z,.91,.94)
 b(x,.08,z,.67,.12,.65,'#254a35')
 b(x,.44,z,.85,.68,.81,'#3f7350')
 for(const side of [-1,1]){
 b(x+side*.396,.88,z,.058,.23,.81,'#3f7350')
 b(x,.88,z+side*.376,.79,.23,.058,'#3f7350')
 b(x+side*.443,1.02,z,.055,.12,.91,'#254c39')
 b(x,1.02,z+side*.433,.85,.12,.055,'#254c39')
 }
 for(const side of [-1,1]){
 b(x+side*.36,.59,z-.414,.075,.77,.033,'#2d543b')
 const wheel=cy(x+side*.36,.13,z-.37,.123,.09,dark);wheel.rotation.z=half
 const hub=cy(x+side*.414,.13,z-.37,.052,.025,steel);hub.rotation.z=half
 }
 b(x,1.04,z+.43,.49,.055,.13,dark)
 sign(x,.69,z-.42,.45,.16,['RESTMÜLL'],Math.PI,'#254c39')
 const lid=x===-3.35?outsideBinLid:secondBinLid
 group(lid);b(0,.035,-.43,.94,.085,.88,'#31583c')
 for(let j=0;j<4;j++)b(-.33+j*.22,.086,-.43,.064,.035,.71,'#294c35')
 b(0,.08,-.82,.39,.065,.09,'#263d2d')
 group(null);lid.position.set(x,1.08,z+.45);collisionGroups.push(lid)
 }
 target('outdoorTrash',-3.35,.72,-4.15,.92,1.18,.92)
 target('outdoorTrash2',-2.36,.72,-4.15,.92,1.18,.92)
}
function makeClock(){
 const x=3.28,y=2.49,z=-3.37
 cy(x,y,z,.218,.048,dark).rotation.x=half
 cy(x,y,z+.03,.193,.026,'#eae2ca').rotation.x=half
 for(let i=0;i<12;i++){
 const a=i*Math.PI/6
 b(x+Math.sin(a)*.161,y+Math.cos(a)*.161,z+.049,.014,.035,.008,dark).rotation.z=-a
 }
 for(let i=0;i<3;i++){
 const hand=new T.Group();group(hand)
 b(0,[.052,.074,.081][i],0,i===2?.007:.016,[.11,.15,.166][i],.01,i===2?red:dark)
 group(null);hand.position.set(x,y,z+.06+i*.009);hand.rotation.z=-i*1.7;clockHands.push(hand)
 }
 cy(x,y,z+.092,.019,.016,steel).rotation.x=half
}
function outside(){
 for(let x=-30;x<=30;x+=5)for(let z=-25;z<=25;z+=5)b(x,-.116,z,5,.2,5,'#484b50','road')
 // Separate drive lane and pedestrian walkway, with flush seam-free surfaces.
 for(let z=-7.6;z<=7.61;z+=3.8){
 b(7.43,-.009,z,3.35,.013,3.8,'#41474c','road')
 b(-7.65,-.009,z,3.1,.013,3.8,'#41474c','road')
 }
 b(0,-.008,-8.1,18.3,.014,3.0,'#41474c','road')
 b(0,-.007,12.9,29,.016,4.1,'#41474c','road')
 for(const x of [6.05,8.85,-6.26,-9.04])b(x,.003,0,.052,.006,17.4,'#afb0a4')
 for(const x of [7.43,-7.65])for(let z=-7;z<10;z+=2.4)b(x,.005,z,.063,.007,1.0,'#c7c7b5')
 for(const z of [-8.65,5.0])for(let j=0;j<5;j++)b(5.43,.013,z+j*.205,1.34,.009,.12,'#c6c2ac')
 b(0,.025,4.3,9.6,.06,1.23,'#8d8a80','road')
 for(let i=0;i<15;i++)b(-4.5+i*.64,.059,4.3,.012,.007,1.2,'#696c68')
 b(0,.056,4.94,9.6,.06,.12,'#b0a99b')
 // Exterior cladding overlaps the corner seams without intersecting the glazing.
 for(const x of [-4.61,4.61])for(const z of [-3.57,3.57])b(x,1.42,z,.15,2.84,.15,'#55655b')
 for(const x of [-4.62,4.62])b(x,.16,0,.09,.26,7.20,'#5f6b61')
 for(const [x,w] of [[-.94,7.12],[4.22,.56]])b(x,.16,-3.62,w,.26,.09,'#5f6b61')
 b(0,2.73,-3.62,9.14,.15,.095,'#526057')
 b(-4.62,2.73,0,.095,.15,7.20,'#526057')
 b(4.62,2.73,0,.095,.15,7.20,'#526057')
 b(0,3.11,0,9.68,.09,7.68,'#414d45')

 b(0,2.77,3.8,7.95,.74,.28,red)
 sign(0,2.78,3.95,7.65,.62,['★   K E B A P   S H I F T   ★'])
 light(0,2.45,4.07,6,6)
 for(let i=-6;i<=6;i++)b(i*4,.006,13,2,.01,.095,cream)
 for(let i=0;i<4;i++)b(-5+i*2.52,.005,7.78,.075,.009,4.4,cream)
 for(const x of [-8,7])for(const z of [-5,3.8,8.6]){
 const dir=x>0?1:-1
 b(x,.004,z,.15,.01,1.15,cream)
 for(const s of [-1,1])b(x+s*.18,.005,z-dir*.38,.12,.01,.6,cream).rotation.y=s*dir*.76
 }
 for(const z of [-3.1,2.9])f(-5.54,z,.21,.13,2.95,steel)
 b(5.43,.012,-1.95,1.52,.025,12.8,'#998e7c','road')
 for(let i=0;i<21;i++)b(5.43,.027,-7.95+i*.6,1.5,.005,.014,'#777a71')
 for(const z of [-7.2,-6,-4.8,-3.6,-2.4,-1.2,0,1.2,2.4,3.6])b(6.26,.009,z,.09,.009,.78,gold)
 for(const x of [-10.3,9.3])for(const z of [-6.9,6.9])f(x,z,.17,.16,6.7,steel)
 outdoorBins()
 for(const x of [-10,9,21,-21]){
 for(const z of [-8,8]){
 f(x,z,.13,5.2,.13,dark);b(x,5.15,z,1.6,.1,.1,dark);b(x,5.05,z,.68,.11,.34,gold,'lit')
 if(Math.abs(x)<11)light(x,4.82,z,19,10,0xffb862)
 }
 f(x,16,.21,7,.21,wood);b(x,6.65,16,.14,.12,2,dark)
 }
 for(const z of [15.2,16.8])b(0,6.71,z,48,.03,.03,dark)
 for(let i=0;i<155;i++){
 const a=i*2.4,r=21+rand()*15,x=Math.sin(a)*r,z=Math.cos(a)*r
 if(z>10&&z<17)continue
 cy(x,2,z,.17,4,wood);lump(x,4,z,2,2+rand()*4,2,'#192f28')
 }
 grounds()
 for(let i=-2;i<=2;i++){b(i*9,2,20,7,4,5,'#43444b');for(let j=-2;j<=2;j++)b(i*9+j,2.5,17.47,.56,.87,.04,rand()<.28?'#c29861':'#202838','lit')}
 solid(0,11,32,.12)
 for(let i=-14;i<=14;i++)if(i< -10||i>9||Math.abs(i)<6)f(i,10.45,.14,.84,.14,steel)
 for(const x of [-8,7])sign(x,.017,10.55,3,.32,[x>0?'EINFAHRT':'AUSFAHRT']).rotation.x=-half
}

export const controls:T.Mesh[]=[]
export const tubes:T.Mesh[]=[]
export const ceiling:T.PointLight[]=[]
export const stream=new T.Group(),switchKey=new T.Group()
export const props:Record<string,T.Group>={}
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
}
function drawers(id:string,x:number,z:number,w:number,count:number,front:number){
 const width=w/count,depth=id==='prep'?.91:id==='veg'?.79:.75
 const top=id==='sink'?.73:id==='prep'?.878:.895
 const h=top-.114,y=.095+h/2
 b(x,.045,z-front*depth/2,w,.09,depth,dark)
 b(x,top/2,z-front*(depth-.015),w,top,.03,wood,'wood')
 for(let j=0;j<=count;j++)b(x-w/2+.014+j*(w-.028)/count,top/2,z-front*(depth+.032)/2,.026,top,depth-.032,wood,'wood')

 for(let i=0;i<count;i++){
 const a=x-w/2+width*(i+.5)
 const o=addPanel(id+i,'Schublade',a,z,width-.031,y,h,front,.5)
 movable(o,()=>{
 b(a,y,z,o.w,h,.039,'#855036','wood')
 b(a,top-.128,z+front*.06,.24,.033,.036,steel)
 for(const s of [-1,1]){
 b(a+s*.105,top-.128,z+front*.036,.025,.025,.052,steel)
 b(a+s*(width/2-.055),y,z-front*.31,.023,h-.026,.58,wood,'wood')
 }
 b(a,.121,z-front*.31,width-.129,.025,.58,dark)
 b(a,y,z-front*.61,width-.09,h-.026,.02,wood)
 b(a,.37,z-front*.29,width-.132,.026,.53,wood,'wood')
 })
 }
}
function wash(){
 solid(1.22,-3,2.44,.72)
 shade(1.22,-3,2.44,.72)
 b(1.73,.844,-3,1.42,.206,.72,steel)
 b(.51,.76,-3,1.02,.04,.72,'#717c7c')
 for(const s of [-1,1]){
 b(.51+s*.48,.86,-3,.06,.2,.72,steel)
 b(.51,.86,-3+s*.321,.92,.2,.078,steel)
 }
 cy(.51,.785,-3,.059,.009,dark)
 for(let i=-2;i<=2;i++)b(.51+i*.016,.791,-3,.006,.003,.085,steel)
 drawers('sink',1.22,-2.61,2.44,4,1)
 stream.position.set(.51,1.333,-3)
 scene.add(stream);stream.visible=false
 target('tap',.51,1.12,-3,.9,.72,.68)
 b(2.12,.988,-2.93,.48,.063,.428,'#25463b')
 b(1.44,.988,-2.93,.48,.063,.428,'#5d4034')
 sign(2.12,1.24,-3.39,.42,.12,['SAUBER'],0,'#25463b')
 sign(1.44,1.24,-3.39,.42,.12,['SCHMUTZIG'],0,'#694137')
 target('plate',2.12,1.121,-2.93,.45,.29,.42)
 target('dirtyStack',1.44,1.121,-2.93,.45,.29,.42)
 b(2.42,1.42,-3.39,.17,.19,.049,white)
 b(2.42,1.42,-3.36,.119,.145,.022,'#b7b2a1')
 group(switchKey);b(0,0,0,.105,.134,.027,'#e9dfc8');b(0,.038,.016,.024,.013,.003,'#525b4b');group(null)
 switchKey.position.set(2.42,1.42,-3.333);switchKey.rotation.x=.22
 target('light',2.42,1.42,-3.345,.24,.26,.12)
}

export function build(){building();kitchen();outside();finish()
 group(entranceBoards);for(let i=0;i<3;i++)b(3.28,.6+i*.48,-3.59,1.42,.16,.07,'#986c42','wood').rotation.z=(i%2?.13:-.13)
 group(null);collisionGroups.push(...panels,entranceBoards,spit,props.lid0,props.lid1,props.bell,props.recallButton,props.washSoap,props.washBrush,props.washTowel,...[0,1,2].map(i=>props['bulkSauce'+i]),...loaves.flat(),...vegetables,...paperStack,...ayranStock,...freshStock.flat());updateFurniture()
}
function grounds(){
 // Timber boundary and hedges around the service yard
 for(const x of [-14.5,14.5]){
 solid(x,-1.5,.24,25)
 for(let i=0;i<101;i++)b(x,.76,-14+i*.25,.105,1.51+rand()*.13,.235,'#76624d','wood')
 for(const y of [.31,1.2])b(x-Math.sign(x)*.085,y,-1.5,.112,.12,25,wood)
 for(let i=0;i<25;i++)lump(x*1.07,1,-14+i,1,1+rand()*1.85,1.15,'#223c31')
 }
 solid(0,-14,29,.22)
 for(let i=-14;i<=14;i++){
 b(i,.85,-14,.97,1.7,.16,'#616762','road')
 lump(i,1.38,-15.2,1.39,1+rand()*1.6,1.33,'#283f32')
 }
 
 for(const x of [-12,11.8])for(const z of [-9,7]){
 f(x,z,1.8,.26,2.8,'#777878','road')
 cy(x,2.02,z,.14,3.72,wood)
 for(let i=0;i<8;i++)lump(x+rand()-.5,3.5+rand()*1.48,z+rand()-.5,1.46,1.68,1.4,'#254637')
 for(let i=0;i<8;i++)lump(x+rand()-.5,.49,z+rand()*2-1,.46,.45,.45,'#485a38')
 }
 for(const x of [-6.4,6.4])for(const z of [-5,3,8]){
 b(x,.009,z,.33,.014,.61,dark)
 for(let i=0;i<9;i++)b(x,.02,z-.26+i*.064,.29,.012,.021,'#6b6d65')
 }
 // Rear service entrance with lamp, drainpipe, conduit and vent
 b(3.28,2.74,-3.93,2,.095,.99,red)
 b(3.28,2.65,-3.95,.73,.053,.13,white,'lit')
 light(3.28,2.43,-4.1,3.2,4.4)
 cy(-4.22,1.44,-3.68,.07,2.88,steel)
 b(.71,1.76,-3.67,1.08,.72,.16,dark)
 for(let i=0;i<11;i++)b(.71,1.46+i*.06,-3.77,1,.028,.065,steel).rotation.x=.38
 
}
