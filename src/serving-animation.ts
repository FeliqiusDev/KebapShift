import {durumHeight,durumBreadPoint,durumHeelGrip,durumPaperGrip,poseDurumBread,poseDurumHeel,poseDurumPaper} from './durum'
import * as T from 'three'
import {actionArm,poseActionArm} from './held-arm'
import {scene} from './art'

const V=T.Vector3,smooth=T.MathUtils.smoothstep,lerp=T.MathUtils.lerp
const rig=new T.Group()
const primary=actionArm(0),secondary=actionArm(1)
const {upper:sleeve,lower:arm,hand}=primary
const {upper:leftSleeve,lower:leftArm,hand:leftPalm}=secondary
const stream=new T.Mesh(new T.CylinderGeometry(1,.75,1,12),new T.MeshLambertMaterial())
stream.name='sauceStream'
function pourStream(source:T.Vector3,target:T.Vector3,radius:number,flow:number){
 stream.visible=flow>0
 if(!stream.visible)return
 stream.scale.x=stream.scale.z=radius*flow
 connect(stream,target,source)
}
rig.name='servingHand'
rig.add(arm,sleeve,hand,stream)
function connect(mesh:T.Object3D,from:T.Vector3,to:T.Vector3){
 const delta=to.clone().sub(from)
 mesh.position.lerpVectors(from,to,.5);mesh.scale.y=delta.length()
 mesh.quaternion.setFromUnitVectors(new V(0,1,0),delta.normalize())
}
const screenRight=new V(),grasp=new V()
function reach(cam:T.Camera,tool:T.Group,grip:T.Vector3,bottle=false,grab=1){
 hand.visible=arm.visible=sleeve.visible=grab>.03
 if(!hand.visible)return
 screenRight.set(1,0,0).applyQuaternion(cam.quaternion)
 grasp.copy(grip).applyQuaternion(tool.quaternion).add(tool.position)
 if(grab<1)grasp.lerp(new V(.25,-.32,-.28).applyQuaternion(cam.quaternion).add(cam.position),1-grab)
 if(bottle){
  grasp.addScaledVector(screenRight,.048)
  grasp.addScaledVector(new V(0,1,0).applyQuaternion(tool.quaternion),.081)
 }else grasp.y+=.023
 const inclination=new V(0,1,0).applyQuaternion(tool.quaternion)
 const turn=bottle ? .98+.47*inclination.y : .48+.34*inclination.dot(screenRight)
 poseActionArm(primary,cam.position,screenRight,grasp,grab*(bottle ? .94 : .81),turn)
}

function pressPaper(cam:T.Camera,dish:T.Group,side:number,point:T.Vector3,fold:number,reach:number,bend=0){
 screenRight.set(1,0,0).applyQuaternion(cam.quaternion)
 const goal=dish.localToWorld(point)
 const start=new V(side*.34,-.48,-.17).applyQuaternion(cam.quaternion).add(cam.position)
 const arc=Math.sin(reach*Math.PI)
 grasp.lerpVectors(start,goal,reach).addScaledVector(screenRight,side*(.014+.043*arc))
 grasp.y+=.031+.072*arc
 poseActionArm(side>0?primary:secondary,cam.position,screenRight,grasp,.06+.24*(1-fold)*reach,.12+.24*(1-fold),bend*.43)
}

// Contents and stock already belong to their final owners. Only the presentation
// is transient, so a save during the movement never replays a transfer.
type Motion={time:number,duration:number,draw:(t:number,cam:T.Camera)=>void,finish:()=>void}
let motion:Motion|null=null
export const servingActive=()=>motion!==null
export function finishServing(){
 motion?.finish();motion=null
 rig.removeFromParent();stream.visible=false
}
export function tickServing(dt:number){
 if(motion&&(motion.time+=dt)>=motion.duration)finishServing()
}
export function servingFrame(cam:T.Camera){
 if(motion)motion.draw(motion.time/motion.duration,cam)
}
const view=new T.PerspectiveCamera()
function focus(cam:T.Camera,eye:T.Vector3,target:T.Vector3,t:number){
 const weight=smooth(t,0,.23)*(1-smooth(t,.80,1))
 view.position.copy(eye);view.lookAt(target)
 cam.position.lerp(eye,weight);cam.quaternion.slerp(view.quaternion,weight)
}
function swingBottleCap(bottle:T.Group,open:number){
 const cap=bottle.getObjectByName('cap')!,tip=bottle.getObjectByName('nozzle')!
 for(const part of [cap,tip]){
  part.rotation.z=2.15*open
  part.position.set(.037,part===cap?.014:.041,0).applyQuaternion(part.quaternion).add(new V(-.037,.165,0))
 }
}

export function animateRefill(model:T.Group,tank:T.Group,initial:number,filled:number,reservoir:T.Mesh,tankBefore:number,tankAfter:number){
 const drain=(progress:number)=>{
  const fraction=lerp(tankBefore,tankAfter,progress)
  reservoir.visible=fraction>0
  reservoir.scale.y=.37*Math.max(.001,fraction)
  reservoir.position.y=-.185+.185*fraction
 }
 drain(0)
 const bottle=model.clone()
 bottle.visible=true
 const fill=bottle.getObjectByName('fill') as T.Mesh<T.BufferGeometry,T.MeshLambertMaterial>
 const valve=tank.getObjectByName('sauceOutlet')!
 const outlet=valve.getWorldPosition(new V())
 const base=outlet.clone().add(new V(0,-.285,0))
 stream.material.color.copy((reservoir.material as T.MeshLambertMaterial).color)
 rig.add(bottle);scene.add(rig)
 motion={time:0,duration:1.32,finish:()=>{drain(1);rig.remove(bottle)},draw(t,cam){
  focus(cam,outlet.clone().add(new V(.11,.055,-.59)),outlet.clone().add(new V(0,-.043,0)),t)
  const extend=smooth(t,0,.30)*(1-smooth(t,.76,1))
  const open=smooth(t,.05,.27)*(1-smooth(t,.74,.94))
  bottle.position.set(.177,-.192,-.52).applyQuaternion(cam.quaternion).add(cam.position).lerp(base,extend)
  bottle.position.y-=.055*Math.sin(extend*Math.PI)
  bottle.quaternion.copy(cam.quaternion);bottle.rotateX(.29)
  bottle.quaternion.slerp(new T.Quaternion().setFromAxisAngle(new V(0,1,0),Math.PI),extend)
  // Swing the lid away from the liquid around the left rim.
  swingBottleCap(bottle,open)
  // A short falling column reaches the open neck before the liquid rises.
  const progress=smooth(t,.33,.74)
  const level=lerp(initial,filled,progress)
  drain(smooth(t,.30,.71))
  const surface=bottle.localToWorld(new V(0,.16*level,0))
  const front=smooth(t,.30,.33),tail=smooth(t,.71,.74)
  const flow=smooth(t,.30,.35)*(1-smooth(t,.69,.74))
  pourStream(outlet.clone().lerp(surface,tail),outlet.clone().lerp(surface,front),valve.scale.x*.66,flow)
  fill.visible=level>0;fill.scale.y=.16*level;fill.position.y=.08*level
  reach(cam,bottle,new V(),true)
 }}
}

let oilFilm:T.Mesh<T.CircleGeometry,T.MeshPhongMaterial>|undefined
export function animateOilScrape(model:T.Group,point:T.Vector3,initial:number,filled:number){
 const scrapeFilm=oilFilm??=new T.Mesh(new T.CircleGeometry(1,9),new T.MeshPhongMaterial({
  color:0xca9619,specular:0xffdc61,shininess:52,transparent:true,opacity:.85,depthWrite:false
 }))
 scrapeFilm.rotation.x=-Math.PI/2
 const bottle=model.clone(),fill=bottle.getObjectByName('fill') as T.Mesh<T.BufferGeometry,T.MeshLambertMaterial>
 bottle.visible=true
 stream.material.color.copy(fill.material.color)
 scrapeFilm.position.copy(point);scrapeFilm.scale.set(.17,.11,1)
 rig.add(bottle,scrapeFilm);scene.add(rig)
 motion={time:0,duration:1.55,finish:()=>{rig.remove(bottle,scrapeFilm)},draw(t,cam){
  const approach=cam.position.clone().sub(point);approach.y=0;approach.normalize()
  const eye=point.clone().addScaledVector(approach,.62).add(new V(0,.64,0))
  focus(cam,eye,point,t)
  const reachDown=smooth(t,.05,.33)*(1-smooth(t,.77,.99))
  const opening=smooth(t,.12,.32)*(1-smooth(t,.69,.88))
  const sweep=smooth(t,.34,.69),side=new V(-approach.z,0,approach.x)
  scrapeFilm.scale.set(.17*(1-sweep),.11*(1-sweep),1)
  const tip=point.clone().addScaledVector(side,lerp(-.11,.12,sweep)).add(new V(0,.041+.018*Math.sin(Math.PI*sweep),0))
  const scooping=new T.Quaternion().setFromUnitVectors(new V(0,1,0),side.clone().multiplyScalar(.8).setY(-.6).normalize())
  const base=tip.clone().sub(new V(0,.164,0).applyQuaternion(scooping))
  bottle.position.set(.177,-.192,-.52).applyQuaternion(cam.quaternion).add(cam.position).lerp(base,reachDown)
  bottle.quaternion.copy(cam.quaternion);bottle.rotateX(.29);bottle.quaternion.slerp(scooping,reachDown)
  swingBottleCap(bottle,opening)
  const flow=smooth(t,.37,.45)*(1-smooth(t,.63,.69))
  stream.visible=flow>0;stream.scale.x=stream.scale.z=.011*flow
  connect(stream,point.clone().lerp(tip.clone().setY(point.y),.65),tip)
  const level=lerp(initial,filled,sweep)
  fill.visible=level>0;fill.scale.y=.16*level;fill.position.y=.08*level
  reach(cam,bottle,new V(),true)
 }}
}

export function animateDurum(dish:T.Group,openDish:T.Group){
 const roll=dish.getObjectByName('durumRoll') as T.Group
 const shell=roll.getObjectByName('flatbreadRoll') as T.Mesh<T.BufferGeometry>
 const paper=roll.getObjectByName('sleeve') as T.Mesh<T.BufferGeometry>
 const paperHeel=roll.getObjectByName('durumPaperHeel') as T.Mesh<T.BufferGeometry>
 const finishedFilling=roll.children.filter(part=>part!==shell&&part!==paper&&part!==paperHeel)
 const layers=openDish.children.slice(2).map(part=>({part,position:part.position.clone(),scale:part.scale.clone(),yaw:part.rotation.y}))
 dish.add(...layers.map(layer=>layer.part))
 for(const part of finishedFilling)part.visible=false
 poseDurumBread(shell,0,0)
 paper.visible=paperHeel.visible=false
 rig.add(leftPalm,leftArm,leftSleeve)
 scene.add(rig)
 arm.visible=hand.visible=sleeve.visible=true
 const crumbs=new T.InstancedMesh(new T.BoxGeometry(.004,.003,.004),new T.MeshLambertMaterial({color:0xc18a46}),9)
 const crumb=new T.Object3D()
 dish.add(crumbs)
 motion={time:0,duration:3.64,finish(){
  dish.remove(crumbs)
  crumbs.dispose();crumbs.geometry.dispose();crumbs.material.dispose()
  rig.remove(leftPalm,leftArm,leftSleeve)
  for(const {part} of layers)part.removeFromParent()
  poseDurumBread(shell,1,1)
  poseDurumPaper(paper,1,1)
  poseDurumHeel(paperHeel,1)
  paper.visible=paperHeel.visible=true
  roll.position.y=durumHeight;roll.position.z=0
  for(const part of finishedFilling)part.visible=true
 },draw(t,cam){
  const center=roll.localToWorld(new V(-.016,0,0))
  focus(cam,roll.localToWorld(new V(.22,.51,.39)),center,t)

  const tuck=smooth(t,.08,.28)
  const pull=smooth(t,.22,.32)*(1-smooth(t,.32,.49))
  const curl=.33*smooth(t,.18,.31)+.67*smooth(t,.32,.55)
  roll.position.z=.024*pull
  crumbs.visible=t>.28&&t<.67
  if(crumbs.visible){
   for(let i=0;i<crumbs.count;i++){
    const u=smooth(t,.28+i*.014,.52+i*.018)
    crumb.position.set((i%5-2)*.054,.064*(1-u)+.027+.046*Math.sin(u*Math.PI),(i%2?1:-1)*(.034+.094*u))
    crumb.rotation.set(i,u*8,i+u*5)
    crumb.scale.setScalar(Math.sin(Math.PI*u))
    crumb.updateMatrix();crumbs.setMatrixAt(i,crumb.matrix)
   }
   crumbs.instanceMatrix.needsUpdate=true
  }
  const slide=smooth(t,.54,.69)
  const wrap=smooth(t,.67,.87)
  const fold=smooth(t,.85,.97)
  const brace=smooth(t,.018,.155)*(1-smooth(t,.88,.995))
  const lead=smooth(t,0,.12)*(1-smooth(t,.945,1))
  const compact=smooth(curl,.16,.89)
  const fillingClosed=curl>=.91
  poseDurumBread(shell,tuck,curl)
  for(const part of finishedFilling)part.visible=fillingClosed
  for(const {part,position,scale,yaw} of layers){
   part.visible=!fillingClosed
   part.position.copy(position)
   part.position.y=lerp(position.y,.078,compact)
   part.position.z=lerp(position.z,0,compact)+roll.position.z
   part.rotation.y=lerp(yaw,roll.rotation.y,compact)
   part.scale.set(scale.x*lerp(1,.90,compact),scale.y*lerp(1,.64,compact),scale.z*lerp(1,.72,compact))
  }
  const lift=smooth(t,.54,.62)*(1-smooth(t,.73,.81))
  roll.position.y=durumHeight+.017*lift
  paper.visible=t>=.54
  paperHeel.visible=paper.visible
  if(paper.visible)poseDurumPaper(paper,wrap,slide)
  if(paperHeel.visible)poseDurumHeel(paperHeel,fold,wrap,slide)

  for(const side of [-1,1]){
   const edge=side<0?.08:.92
   const pinch=durumBreadPoint(.18,edge,tuck,curl)
   const leading=durumBreadPoint(Math.max(.02,curl-.30),side<0?.18:.82,tuck,curl)
   const point=pinch.lerp(leading,smooth(t,.21,.33))
   // Set the heel before advancing the other palm along the seam.
   point.z+=.018*Math.sin(curl*Math.PI)
   point.y+=.012*Math.sin(wrap*Math.PI)
   const feed=durumPaperGrip(Math.max(.02,wrap-.46),.18,wrap,slide)
   const hold=new V(.086,.048,.03-.018*wrap)
   if(side<0){
    point.lerp(feed,smooth(t,.52,.62))
    point.lerp(new V(-.085,.054,.025),smooth(wrap,.48,.78))
    point.lerp(durumHeelGrip(fold),smooth(t,.81,.88))
   }else{
    point.lerp(hold,smooth(t,.50,.61))
    point.x-=.036*Math.sin(Math.PI*fold)
   }
   point.y+=.008;point.z+=.013
   pressPaper(cam,roll,side,point,lerp(curl,wrap,slide),side<0?lead:brace,-.40+.52*Math.sin(curl*Math.PI)-.27*Math.sin(wrap*Math.PI))
  }
 }}
}

function breadLid(dish:T.Group){
 if(dish.getObjectByName('durumBase'))return (_lift:number)=>{}
 const lid=dish.children[dish.children.length-1],rest=lid.position.clone(),angle=lid.rotation.x
 const hinge=new V(0,.046,-.134)
 return (lift:number)=>{
  lid.rotation.x=angle-.97*lift
  lid.position.copy(rest).sub(hinge).applyAxisAngle(new V(1,0,0),-.97*lift).add(hinge)
 }
}

export function animateWrap(dish:T.Group,wrapper:T.Group){
 // Each dish owns its printed mesh. Fold its two halves along the curved
 // edges, keeping the underside and the original texture coordinates intact.
 const mesh=wrapper.children[0] as T.Mesh<T.BufferGeometry>
 const vertices=mesh.geometry.getAttribute('position') as T.BufferAttribute
 const rest=vertices.clone(),food=dish.children.slice(1,-1).map(part=>({part,y:part.position.y}))
 const folds:number[][]=[[],[]]
 for(let i=0;i<rest.count;i+=3){
  const side=rest.getX(i)+rest.getX(i+1)+rest.getX(i+2)>0?1:0
  for(let j=i;j<i+3;j++)if(rest.getY(j)>.025)folds[side].push(j)
 }
 arm.visible=hand.visible=sleeve.visible=true
 rig.add(leftPalm,leftArm,leftSleeve);scene.add(rig)
 motion={time:0,duration:1.42,finish(){
  rig.remove(leftPalm,leftArm,leftSleeve)
  wrapper.position.set(0,0,0)
  for(const {part,y} of food)part.position.y=y
  vertices.copyArray(rest.array);vertices.needsUpdate=true;mesh.geometry.computeVertexNormals()
 },draw(t,cam){
  const target=dish.localToWorld(new V(0,.085,0))
  focus(cam,dish.localToWorld(new V(0,.685,.34)),target,t)
  const slide=smooth(t,.08,.36)
  const lift=smooth(t,0,.15)*(1-smooth(t,.34,.49))
  for(const {part,y} of food)part.position.y=y+.056*lift
  wrapper.position.z=.335*(1-slide)
  wrapper.position.y=.045*(1-slide)
  folds.forEach((indices,k)=>{
   const side=k?1:-1
   const fold=smooth(t,.28+k*.18,.62+k*.18)
   const angle=(1-fold)*1.84
   const curl=Math.sin(angle),width=.146*(1-Math.cos(angle))
   const lean=.54*(1-fold)
   for(const i of indices){
    const x=rest.getX(i),y=rest.getY(i),z=rest.getZ(i)
    if(Math.abs(x)<.00001&&z>0){
     vertices.setXYZ(i,side*width,y+.146*curl,z)
    }else{
     const edge=(y-.024)*Math.abs(x)/.157
     vertices.setXYZ(i,x+side*edge*Math.sin(lean),y-edge*(1-Math.cos(lean)),z)
    }
   }
   const press=smooth(t,.55+k*.19,.69+k*.19)
   const grab=smooth(t,0,.12)*(1-smooth(t,.65+k*.15,.81+k*.15))
   const point=new V(side*(.205-.141*fold+.056*press),.102+.083*Math.sin(fold*Math.PI)+.018*fold,.061-.043*press)
   pressPaper(cam,dish,side,point.add(wrapper.position),fold,grab)
  })
  vertices.needsUpdate=true;mesh.geometry.computeVertexNormals()
 }}
}

export function animateSauce(dish:T.Group,layer:T.Object3D,model:T.Group,capacity:number){
 const bottle=model.clone(),liftLid=breadLid(dish)
 const fill=bottle.getObjectByName('fill') as T.Mesh<T.BufferGeometry,T.MeshLambertMaterial>
 const initial=fill.scale.y
 const tip=bottle.getObjectByName('sauceOutlet')!
 const tipLocal=bottle.worldToLocal(tip.getWorldPosition(new V()))
 bottle.visible=true
 stream.material.color.copy(fill.material.color)
 const stripes=layer.children.map((mesh,i)=>{
  const center=mesh.position.clone()
  const delta=new V(0,0,mesh.scale.z*(i%2?1:-1)).applyQuaternion(mesh.quaternion)
  return {mesh,center,delta,length:mesh.scale.z}
 })
 rig.add(bottle);scene.add(rig)
 motion={time:0,duration:1.28,finish(){
  liftLid(0);rig.remove(bottle)
  for(const s of stripes){s.mesh.visible=true;s.mesh.position.copy(s.center);s.mesh.scale.z=s.length}
 },draw(t,cam){
  const target=layer.getWorldPosition(new V()).add(new V(0,.096,0))
  focus(cam,target.clone().add(new V(-.105,.48,.51)),target,t)
  liftLid(smooth(t,.06,.31)*(1-smooth(t,.78,.96)))
  const tilt=smooth(t,.02,.31)*(1-smooth(t,.76,.99))
  const progress=T.MathUtils.clamp((t-.31)/.44,0,1)*stripes.length
  const impact=new V()
  // Reveal each existing stripe from the end under the moving nozzle.
  stripes.forEach(({mesh,center,delta,length},i)=>{
   const fraction=T.MathUtils.clamp(progress-i,0,1)
   mesh.visible=fraction>0;mesh.scale.z=length*fraction
   mesh.position.copy(center).addScaledVector(delta,(fraction-1)/2)
   if(i===Math.min(Math.floor(progress),stripes.length-1)){
    impact.copy(center).addScaledVector(delta,fraction-.5)
    if(i>0&&fraction<.24){
     const last=stripes[i-1]
     impact.lerp(last.center.clone().addScaledVector(last.delta,.5),1-fraction/.24)
    }
   }
  })
  layer.localToWorld(impact)
  const flow=smooth(t,.31,.34)*(1-smooth(t,.72,.75))
  const nozzle=impact.clone().add(new V(.008,.057+.005*Math.cos(progress*Math.PI),.007))
  const pour=dish.getWorldQuaternion(new T.Quaternion()).multiply(new T.Quaternion().setFromEuler(new T.Euler(.20,0,2.77)))
  const base=nozzle.clone().sub(tipLocal.clone().applyQuaternion(pour))
  bottle.position.set(.177,-.192,-.52).applyQuaternion(cam.quaternion).add(cam.position).lerp(base,tilt)
  bottle.position.y+=.105*Math.sin(Math.PI*tilt)
  bottle.quaternion.copy(cam.quaternion);bottle.rotateX(.29);bottle.quaternion.slerp(pour,tilt)
  bottle.scale.set(1-.07*flow,1,1-.045*flow)
  // Follow the physical opening, including wrist rotation and bottle compression.
  pourStream(tip.getWorldPosition(nozzle),impact,.002,flow)
  fill.scale.y=Math.max(0,initial-.16*progress/(capacity*stripes.length))
  fill.position.y=fill.scale.y/2+(.16-fill.scale.y)*smooth(tilt,.45,.90)
  fill.visible=fill.scale.y>.0001
  reach(cam,bottle,new V(),true)
 }}
}

export function animateTopping(dish:T.Group,layer:T.Object3D,tool:T.Group,fromRack:boolean,scoop?:T.Object3D){
 const meat=!!scoop
 const utensil=tool.clone(),liftLid=breadLid(dish)
 utensil.visible=true
 scoop?.updateMatrix()
 // Each slice has a separate fall time. Keep both faces of sliced tomatoes,
 // onions and cucumbers together as they leave the tongs.
 const pieces=layer.children.map((source,i)=>{
  const piece=source.clone()
  const loaded=scoop?.children[i]
  return {
   source,piece,position:new V(),rotation:new T.Quaternion(),scale:new V(),
   loadedPosition:loaded&&scoop?loaded.position.clone().applyMatrix4(scoop.matrix):undefined,
   loadedRotation:loaded&&scoop?scoop.quaternion.clone().multiply(loaded.quaternion):undefined,
   loadedScale:loaded&&scoop?loaded.scale.clone().multiply(scoop.scale):undefined
  }
 })
 layer.visible=false
 const origin=tool.getWorldPosition(new V()),orientation=tool.getWorldQuaternion(new T.Quaternion())
 if(fromRack)tool.visible=false
 rig.add(utensil,...pieces.map(({piece})=>piece));scene.add(rig)
 motion={time:0,duration:meat?.84:1.08,finish(){
  liftLid(0);layer.visible=true
  if(fromRack)tool.visible=true
  rig.remove(utensil,...pieces.map(({piece})=>piece))
 },draw(t,cam){
  const center=dish.localToWorld(layer.position.clone())
  const fromPan=fromRack&&origin.distanceTo(center)<3
  const target=center.clone().add(new V(0,.092,0))
  if(fromPan)target.lerp(origin,Math.min(.85,origin.distanceTo(center)*.45)*(1-smooth(t,.16,.51)*(1-smooth(t,.64,.91))))
  if(fromPan||Math.abs(center.x+.69)<.42&&Math.abs(center.z-.48)<.2){
   focus(cam,target.clone().add(new V(-.105,.46,.54)),target,t)
  }
  liftLid(smooth(t,.12,.43)*(1-smooth(t,.69,.93)))
  const travel=smooth(t,fromPan?.16:0,.51)*(1-smooth(t,.64,fromPan?.91:1))
  const start=fromPan?origin:new V(.177,-.192,-.52).applyQuaternion(cam.quaternion).add(cam.position)
  const yaw=Math.atan2(cam.position.x-center.x,cam.position.z-center.z)-.76
  const tilt=smooth(t,.42,.59)*(1-smooth(t,.62,.79))
  const endRotation=new T.Quaternion().setFromEuler(new T.Euler(0,yaw,.12+(meat?.85:.22)*tilt,'YXZ'))
  const end=center.clone().add(new V(0,.109,.045)).sub(new V(meat?-.092:-.13,0,0).applyQuaternion(endRotation))
  utensil.position.lerpVectors(start,end,travel)
  const arc=Math.sin(Math.PI*travel)
  utensil.position.y+=(fromPan?.195:.109)*arc
  if(fromPan)utensil.quaternion.copy(orientation)
  else{utensil.quaternion.copy(cam.quaternion);utensil.rotateX(.29);utensil.rotateY(-.74)}
  utensil.quaternion.slerp(endRotation,travel)
  if(fromPan)utensil.rotateY(.87*arc)
  if(!meat)utensil.scale.z=1-.39*smooth(t,.09,.19)+.65*smooth(t,.47,.56)-.26*smooth(t,.76,.9)
  const tip=new V(meat?-.092:-.13,meat?.024:-.012,0).applyQuaternion(utensil.quaternion).add(utensil.position)
  layer.visible=t>=.72
  pieces.forEach(({source,piece,position,rotation,scale,loadedPosition,loadedRotation,loadedScale},i)=>{
   piece.visible=(!fromPan||t>.13)&&!layer.visible
   if(!piece.visible)return
   const drop=T.MathUtils.clamp((t-.48-(i*3%7)*.011)/.16,0,1)
   source.getWorldPosition(position)
   source.getWorldQuaternion(rotation)
   source.getWorldScale(scale)
   if(loadedPosition){
    piece.position.copy(loadedPosition).applyQuaternion(utensil.quaternion).add(utensil.position).lerp(position,drop*drop)
   }else{
    piece.position.lerpVectors(tip,position,drop*drop)
    piece.position.x+=.011*Math.sin(i*2.4)*(1-drop)
    piece.position.z+=.012*Math.cos(i*2.4)*(1-drop)
   }
   piece.quaternion.copy(utensil.quaternion)
   if(loadedRotation)piece.quaternion.multiply(loadedRotation)
   piece.quaternion.slerp(rotation,drop)
   piece.rotateZ(.24*Math.sin(drop*Math.PI)*(i%2?1:-1))
   if(loadedScale)piece.scale.copy(loadedScale).lerp(scale,drop)
   else piece.scale.copy(scale).multiplyScalar(lerp(.48,1,drop))
  })
  const grab=fromPan?smooth(t,0,.14)*(1-smooth(t,.90,1)):1
  reach(cam,utensil,new V(meat?.144:.075,0,0),false,grab)
 }}
}
