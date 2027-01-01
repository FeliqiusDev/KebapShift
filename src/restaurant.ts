import {diningFurnitureGroups,type CaptureFurniture} from './rules'
import {attachLever} from './door-handles'
import * as T from 'three'
import {scene,box as b,cyl as cy,lump,shade,canvas,downlight,dimDownlight,sign,group,rand,collisionGroups} from './art'
import {buildTraffic} from './traffic'
import {solid} from './world'
import {seats,tables,entranceX,street,yardGate} from './layout'
import {shopOpen} from './day'
import {accessLamps,buildYardLandscape} from './yard-landscape'
import {buildSkyWeather} from './sky-weather'
import {mountFacadeSign} from './facade-sign'

const oak='#b57240',green='#204a40',iron='#252c2e',brass='#cb9550',ivory='#fff1cd',wine='#942e23'
export const frontDoor=new T.Group()
export const frontDoorMotion={open:false}
export const openingSign=new T.Group()
export const openingSignHit=new T.Mesh(new T.BoxGeometry(.76,.34,.15),new T.MeshBasicMaterial({visible:false}))
let signAngle=0
export function shopSignFrame(dt:number){
 const target=shopOpen()?0:Math.PI
 signAngle+=Math.sign(target-signAngle)*Math.min(Math.abs(target-signAngle),dt*6.4)
 openingSign.rotation.y=signAngle
 openingSign.rotation.z=.10*Math.sin(signAngle*2)
 frontDoor.updateMatrixWorld(true)
}
function planter(x:number,z:number){
 solid(x,z,.44,1.95)
 b(x,.32,z,.43,.64,1.91,green,'wood')
 for(let j=0;j<12;j++)b(x,.31,z-.88+j*.16,.45,.53,.065,oak,'wood')
 b(x,.64,z,.48,.06,1.97,brass)
 b(x,.68,z,.39,.04,1.88,'#392b23')
 for(let j=0;j<15;j++){
  const h=.19+.12*rand(),pz=z-.86+j*.123
  for(const s of [-1,1])lump(x+.09*s,.79+h*.28,pz,.135,h,.12,['#38714a','#608445','#244c33'][j%3]).rotation.z=-s*.48
  if(j%3===0)lump(x,.94+h*.55,pz,.063,.071,.064,j%2?'#ee9063':'#f1cb73')
 }
}
export function diningRoom(tubes:T.Mesh[],ceiling:T.SpotLight[],capture:CaptureFurniture){
 for(const [index,x] of tables.entries()){
  const z=-5.8
  capture(diningFurnitureGroups[0].ids[index],()=>{
   solid(x,z,1.21,2.1);shade(x,z,1.2,2.1)
   b(x,.746,z,1.21,.084,2.1,oak,'wood')
   for(const side of [-1,1]){
    cy(x,.36,z+side*.57,.072,.72,iron);cy(x,.039,z+side*.57,.31,.06,iron)
    b(x+side*.593,.74,z,.032,.054,2.11,brass)
   }
   b(x,.798,z,.28,.018,2.08,green,'wood')
   b(x,.89,z,.21,.17,.14,iron);b(x,.989,z,.15,.07,.02,ivory)
   for(const s of [-1,1]){cy(x,.86,z+s*.18,.04,.13,s===1?ivory:wine);cy(x,.931,z+s*.18,.041,.019,brass)}
  })
  cy(x,2.69,z,.012,.7,iron)
  cy(x,2.36,z,.09,.15,brass);cy(x,2.26,z,.29,.12,green)
  const shadeLight=new T.Group();group(shadeLight)
  const lamp=cy(x,2.19,z,.275,.025,'#ffdb85','lit')
  lamp.userData.zone=2;tubes.push(lamp);group(null)
  const pendant=downlight(x,2.173,z,2,7.2,3.8,.76)
  pendant.name='pendantDownlight';ceiling.push(pendant)
 }
 for(const [index,{x,z,side}] of seats.entries())capture(diningFurnitureGroups[1].ids[index],()=>{
  solid(x,z,.5,.5);shade(x,z,.5,.5)
  b(x,.451,z,.51,.092,.52,green)
  b(x,.39,z,.51,.05,.52,oak,'wood')
  for(const dz of [-.208,.208]){
   for(const dx of [-.2,.2])b(x+dx,.20,z+dz,.046,.4,.046,iron)
   b(x+side*.23,.705,z+dz,.045,.58,.046,iron)
  }
  b(x+side*.23,.863,z,.066,.235,.51,oak,'wood')
  b(x+side*.19,.865,z,.025,.167,.42,green)
 })
 for(const [index,x] of [-1.45,2.69].entries())capture(diningFurnitureGroups[2].ids[index],()=>planter(x,-5.8))
 // Front glazing, brass mullions and recessed entrance.
 solid(0,-8,12,.18)
 for(const x of [-3.6,1.36]){
  b(x,.222,-8,4.96,.444,.22,green,'wood')
  b(x,1.49,-8,4.85,2.12,.025,'#779aa9','glass')
  b(x,.455,-8,4.95,.065,.33,oak,'wood')
  for(const dx of [-2.46,0,2.46])b(x+dx,1.5,-8,.091,2.24,.15,green)
  b(x,2.24,-8,4.96,.053,.085,brass)
  for(let i=0;i<8;i++)b(x-2.17+i*.62,2.41,-8,.028,.33,.06,green)
 }
 b(0,2.79,-8,12,.58,.2,green)
 b(5.77,1.27,-8,.46,2.54,.18,green)
 for(const s of [-1,1])b(entranceX+s*.81,1.25,-8,.155,2.5,.18,oak,'wood')
 group(frontDoor)
 for(const dx of [0,1.56])b(dx,1.23,0,.085,2.46,.085,green)
 for(const y of [.12,2.37])b(.78,y,0,1.56,.21,.09,green)
 b(.78,1.24,0,1.48,2.05,.04,'#97bdcd','glass')
 b(.78,1.04,0,1.56,.068,.107,brass)
 for(const s of [-1,1])cy(1.41,1.04,s*.071,.036,.035,brass).rotation.x=Math.PI/2
 group(null);frontDoor.position.set(entranceX-.78,0,-8);collisionGroups.push(frontDoor)
 openingSign.position.set(.78,1.94,0)
 group(openingSign)
 b(0,0,0,.043,.043,.10,brass)
 for(const side of [-1,1])b(side*.13,-.11,0,.013,.34,.013,oak).rotation.z=side*.87
 b(0,-.31,0,.66,.23,.058,oak,'wood')
 sign(0,-.31,.031,.61,.189,['CLOSED'],0,'#8e2924','#fff0da')
 sign(0,-.31,-.031,.61,.189,['OPEN'],Math.PI,green,'#e1ffe4')
 openingSignHit.position.y=-.31;openingSignHit.userData.id='shopSign';openingSign.add(openingSignHit)
 group(null);frontDoor.add(openingSign)
 for(const side of [-1,1])attachLever(frontDoor,1.41,1.04,side*.103,-1,brass,()=>frontDoorMotion.open)
 b(entranceX,.012,-6.83,1.96,.023,2.14,wine,'wood')
 b(entranceX,.026,-6.83,1.81,.008,1.98,brass)
 b(entranceX,.033,-6.83,1.76,.008,1.93,'#74231d','wood')
 sign(entranceX,.039,-6.83,1.49,.28,['KEBAP SHIFT'],0,'#74231d').rotation.x=-Math.PI/2
 mountFacadeSign()
 // Keep the striped valance under the sign.
 for(let j=0;j<34;j++){
  const x=-5.95+j*.35,c=j%2?ivory:wine
  b(x,2.75,-8.52,.351,.08,.91,c).rotation.x=-.19
  b(x,2.58,-8.96,.351,.22,.07,c)
 }
 for(const x of [-4,0,4.78])exteriorLamp(x,2.58,-8.56,-1.16,'facadeDownlight')
}
const shopLamps:{lamp:T.SpotLight,face:T.MeshBasicMaterial}[]=[]
const streetLamps:{lamp:T.SpotLight,face:T.MeshBasicMaterial}[]=[]
const streetHaze:T.MeshBasicMaterial[]=[]
export function exteriorLightFrame(night:number,level:number,tint:T.Color,sky:T.Color){
 const brightness=night*level
 for(const {lamp,face} of shopLamps){
  lamp.color.copy(tint);dimDownlight(lamp,brightness)
  face.color.setScalar(.29).lerp(tint,Math.min(1,brightness))
 }
 for(const {lamp,face} of streetLamps){
  dimDownlight(lamp,night)
  face.color.setRGB(.29+.71*night,.29+.57*night,.29+.35*night)
 }
 for(const haze of streetHaze)haze.color.copy(sky)
}
function lampFace(geometry:T.BufferGeometry,x:number,y:number,z:number){
 const material=new T.MeshBasicMaterial()
 const mesh=new T.Mesh(geometry,material);mesh.position.set(x,y,z);scene.add(mesh)
 return material
}
function exteriorLamp(x:number,y:number,z:number,throwZ:number,name:string){
 const face={width:.53,depth:.18}
 b(x,y+.07,z,.57,.11,.21,iron)
 const lens=lampFace(new T.BoxGeometry(face.width,.04,face.depth),x,y,z)
 const lamp=downlight(x,y-.021,z,-1,8.5,5.6,.72,throwZ,face)
 lamp.name=name
 shopLamps.push({lamp,face:lens})
}
function streetLamp(x:number,z:number,arm?:{dx:number,dz:number}){
 const {dx,dz}=arm??{dx:0,dz:-.46}
 const y=3.63,lensX=x+dx,lensZ=z+dz
 cy(x,y/2,z,.06,y,iron)
 cy(x,.13,z,.127,.26,iron)
 b((x+lensX)/2,y+.035,(z+lensZ)/2,.12+Math.abs(lensX-x),.075,.12+Math.abs(lensZ-z),iron)
 const face={width:.40,depth:.24}
 b(lensX,y+.087,lensZ,.48,.13,.31,iron)
 const lens=lampFace(new T.BoxGeometry(face.width,.035,face.depth),lensX,y,lensZ)
 const reach=arm?2/Math.hypot(dx,dz):.58/.46
 const lamp=downlight(lensX,y-.024,lensZ,-1,12,6.65,.66,dz*reach,face,dx*reach)
 lamp.name=arm?'accessRoadDownlight':'streetDownlight'
 lamp.color.set('#ffd69a')
 streetLamps.push({lamp,face:lens})
}
export function surroundings(){
 buildYardLandscape()
 buildSkyWeather(scene)
 for(let x=-street.halfLength+2;x<street.halfLength;x+=4)if(x< -16||x> -7)b(x,-.018,-14,1.65,.006,.12,'#756a59')
 // Tint the street haze with the same sky color as the distance fog.
 for(const [z,density] of [[-25,.94],[-17.45,.56]]){
  const map=canvas(16,128,c=>{
   const fog=c.createLinearGradient(0,0,0,128)
   fog.addColorStop(0,'rgba(255,255,255,0)')
   fog.addColorStop(.35,'rgba(255,255,255,'+density*.33+')')
   fog.addColorStop(.72,'rgba(255,255,255,'+density+')')
   fog.addColorStop(1,'rgba(255,255,255,'+density+')')
   c.fillStyle=fog;c.fillRect(0,0,16,128)
  })
  const haze=new T.Mesh(new T.PlaneGeometry(105,10),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,fog:false}))
  streetHaze.push(haze.material)
  haze.material.opacity=.06
  haze.position.set(0,4.35,z);haze.renderOrder=-2;haze.name='streetFog';scene.add(haze)
 }
 buildTraffic()
 for(const x of [-7,-3,6,14])streetLamp(x,-11)
 for(const lamp of accessLamps)streetLamp(lamp.x,lamp.z,lamp)
 b(0,-.052,11.8,12,.10,8.4,'#55514b','tile')
 for(const z of [11.42,14.78])for(let i=0;i<8;i++)b(-5+i*1.35,.006,z,.82,.008,.072,'#c99c4e')
 for(const x of [-2.08,1.6,5])exteriorLamp(x,2.48,7.78,1.23,'yardDownlight')
 const mesh=canvasFence()
 function fence(x:number,z:number,w:number,angle=0){
  // The wire texture spans 12 metres on the rear fence. Crop shorter panels at the posts.
  const panel=new T.Mesh(new T.PlaneGeometry(w,2.05),mesh)
  const uv=panel.geometry.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*w/12)
  panel.position.set(x,1.04,z);panel.rotation.y=angle;scene.add(panel)
  for(const y of [.12,2.07])b(x,y,z,w,.049,.05,'#646961').rotation.y=angle
  for(let i=0;i<=Math.ceil(w/2);i++){
   const a=w*(i/Math.ceil(w/2)-.5)
   cy(x+Math.cos(angle)*a,1.11,z-Math.sin(angle)*a,yardGate.postRadius,2.22,iron)
  }
 }
 fence(0,16,12);fence(6,11.8,8.4,Math.PI/2)
 fence(yardGate.x,(7.6+yardGate.near)/2,yardGate.near-7.6,Math.PI/2)
 fence(yardGate.x,(yardGate.far+16)/2,16-yardGate.far,Math.PI/2)
 for(const x of [-6,6])solid(x,11.8,.12,8.4)
 solid(0,16,12,.12)
 // Stops thrown items from disappearing behind the wire or through the truck gate.
 const barrier=new T.Group();group(barrier)
 for(const x of [-6,6])b(x,2,11.8,.04,4,8.4,iron)
 b(0,2,16,12,4,.04,iron);b(entranceX,1.25,-8,1.6,2.5,.04,iron)
 for(const obj of barrier.children)(obj as T.Mesh).material=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false})
 group(null);collisionGroups.push(barrier)
}
function canvasFence(){
 const map=canvas(1024,176,c=>{
  c.strokeStyle='#808781';c.lineWidth=1.6
  for(let x=-176;x<1200;x+=16){c.beginPath();c.moveTo(x,0);c.lineTo(x+176,176);c.moveTo(x,0);c.lineTo(x-176,176);c.stroke()}
 })
 return new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.35})
}
