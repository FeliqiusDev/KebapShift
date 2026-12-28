import {durumHeight,durumBreadPoint,durumHeelGrip,durumPaperGrip,poseDurumBread,poseDurumHeel,poseDurumPaper} from './durum'
import * as T from 'three'
import {actionArm} from './held-arm'
import {scene} from './art'

const V=T.Vector3,smooth=T.MathUtils.smoothstep,lerp=T.MathUtils.lerp
const rig=new T.Group(),hand=new T.Group()
const {upper:sleeve,lower:arm,hand:palm}=actionArm(0)
const {upper:leftSleeve,lower:leftArm,hand:leftPalm}=actionArm(1)
const stream=new T.Mesh(new T.CylinderGeometry(1,1,1,9),new T.MeshLambertMaterial())
palm.rotation.x=1.18
leftPalm.rotation.x=1.18
hand.add(palm)
rig.name='servingHand'
rig.add(arm,sleeve,hand,stream)
function connect(mesh:T.Object3D,from:T.Vector3,to:T.Vector3){
 const delta=to.clone().sub(from)
 mesh.position.lerpVectors(from,to,.5);mesh.scale.y=delta.length()
 mesh.quaternion.setFromUnitVectors(new V(0,1,0),delta.normalize())
}
function reach(cam:T.Camera,tool:T.Group,grip:T.Vector3,bottle=false,grab=1,roll=0){
 hand.visible=arm.visible=sleeve.visible=grab>.03
 hand.position.copy(grip).applyQuaternion(tool.quaternion).add(tool.position)
 if(grab<1)hand.position.lerp(new V(.22,-.25,-.35).applyQuaternion(cam.quaternion).add(cam.position),1-grab)
 hand.quaternion.copy(tool.quaternion)
 if(roll)hand.rotateY(roll)
 palm.rotation.x=bottle ? .34 : 1.18
 palm.position.set(bottle ? .048 : 0,bottle ? .054 : 0,0)
 const wrist=(bottle?new V(.077,.047,-.018):new V(.047,.036,.01)).applyQuaternion(hand.quaternion).add(hand.position)
 const shoulder=new V(.28,-.29,.04).applyQuaternion(cam.quaternion).add(cam.position)
 const elbow=shoulder.clone().lerp(wrist,.46).add(new V(.105,-.145,0).applyQuaternion(cam.quaternion))
 connect(arm,elbow,wrist);connect(sleeve,shoulder,elbow)
}

function pressPaper(cam:T.Camera,dish:T.Group,side:number,point:T.Vector3,fold:number,reach:number,bend=0){
 const right=side>0,grip=right?hand:leftPalm
 const forearm=right?arm:leftArm,shirt=right?sleeve:leftSleeve
 const shoulder=new V(side*.27,-.28,.05).applyQuaternion(cam.quaternion).add(cam.position)
 const start=new V(side*.23,-.33,-.28).applyQuaternion(cam.quaternion).add(cam.position)
 grip.position.lerpVectors(start,dish.localToWorld(point),reach)
 grip.quaternion.copy(dish.getWorldQuaternion(new T.Quaternion()))
 grip.rotateY(-side*.91);grip.rotateZ(side*.44*(1-fold));grip.rotateX(bend)
 const wrist=new V(side*.048,.037,0).applyQuaternion(grip.quaternion).add(grip.position)
 const elbow=shoulder.clone().lerp(wrist,.50).add(new V(side*.068,-.095,0).applyQuaternion(cam.quaternion))
 connect(forearm,elbow,wrist);connect(shirt,shoulder,elbow)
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
 const weight=smooth(t,0,.26)*(1-smooth(t,.76,1))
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
 const outlet=tank.localToWorld(new V(0,-.275,0))
 const base=outlet.clone().add(new V(0,-.285,0))
 stream.material.color.copy(fill.material.color)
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
  const flow=smooth(t,.30,.36)*(1-smooth(t,.68,.74))
  const level=lerp(initial,filled,smooth(t,.33,.74))
  drain(smooth(t,.30,.74))
  const length=outlet.y-base.y-.16*level
  stream.visible=flow>0
  stream.scale.set(.011*flow,length,.011*flow)
  stream.position.copy(outlet);stream.position.y-=length*.5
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
 const layers=openDish.children.slice(2).map(part=>({part,position:part.position.clone(),scale:part.scale.clone()}))
 dish.add(...layers.map(layer=>layer.part))
 for(const part of finishedFilling)part.visible=false
 poseDurumBread(shell,0,0)
 paper.visible=paperHeel.visible=false
 rig.add(leftPalm,leftArm,leftSleeve)
 scene.add(rig)
 palm.visible=arm.visible=hand.visible=sleeve.visible=true
 palm.rotation.x=1.18;palm.position.set(0,0,0)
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
  const reach=smooth(t,0,.10)*(1-smooth(t,.94,1))
  const compact=smooth(curl,.16,.89)
  const fillingClosed=curl>=.91
  poseDurumBread(shell,tuck,curl)
  for(const part of finishedFilling)part.visible=fillingClosed
  for(const {part,position,scale} of layers){
   part.visible=!fillingClosed
   part.position.copy(position)
   part.position.y=lerp(position.y,.078,compact)
   part.position.z=lerp(position.z,0,compact)+roll.position.z
   part.rotation.y=roll.rotation.y*compact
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
   const feed=durumPaperGrip(Math.max(.02,wrap-.46),.18,wrap,slide)
   const hold=new V(.102,.054,.025)
   if(side<0){
    point.lerp(feed,smooth(t,.52,.62))
    point.lerp(new V(-.085,.054,.025),smooth(wrap,.48,.78))
    point.lerp(durumHeelGrip(fold),smooth(t,.81,.88))
   }else{
    point.lerp(hold,smooth(t,.50,.61))
    point.x-=.036*Math.sin(Math.PI*fold)
   }
   point.y+=.014;point.z+=.013
   pressPaper(cam,roll,side,point,lerp(curl,wrap,slide),reach,-.40+.52*Math.sin(curl*Math.PI)-.27*Math.sin(wrap*Math.PI))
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
 palm.visible=arm.visible=hand.visible=sleeve.visible=true;palm.rotation.x=1.18;palm.position.set(0,0,0)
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
  const nozzle=impact.clone().add(new V(.008,.102+.008*Math.cos(progress*Math.PI),.012))
  const pour=dish.getWorldQuaternion(new T.Quaternion()).multiply(new T.Quaternion().setFromEuler(new T.Euler(.34,0,2.48)))
  const base=nozzle.clone().sub(new V(0,.227,0).applyQuaternion(pour))
  bottle.position.set(.177,-.192,-.52).applyQuaternion(cam.quaternion).add(cam.position).lerp(base,tilt)
  bottle.position.y+=.105*Math.sin(Math.PI*tilt)
  bottle.quaternion.copy(cam.quaternion);bottle.rotateX(.29);bottle.quaternion.slerp(pour,tilt)
  const flow=smooth(t,.29,.32)*(1-smooth(t,.745,.77))
  stream.visible=flow>0
  stream.scale.x=stream.scale.z=.007*flow
  connect(stream,impact,nozzle)
  fill.scale.y=Math.max(0,initial-.16*progress/(capacity*stripes.length))
  fill.position.y=fill.scale.y/2+(.16-fill.scale.y)*smooth(tilt,.45,.90)
  fill.visible=fill.scale.y>.0001
  bottle.scale.x=1-.065*flow
  reach(cam,bottle,new V(),true,1,Math.PI*tilt)
 }}
}

export function animateTopping(dish:T.Group,layer:T.Object3D,tool:T.Group,meat:boolean,fromRack:boolean){
 const utensil=tool.clone(),liftLid=breadLid(dish)
 utensil.visible=true
 // Each slice has a separate fall time. Keep both faces of sliced tomatoes,
 // onions and cucumbers together as they leave the tongs.
 const pieces:T.Group[]=[]
 const stride=layer.children.length/7
 for(let i=0;i<7;i++){
  const piece=new T.Group()
  for(const face of layer.children.slice(i*stride,(i+1)*stride))piece.add(face.clone())
  pieces.push(piece)
 }
 layer.visible=false
 const origin=tool.getWorldPosition(new V()),orientation=tool.getWorldQuaternion(new T.Quaternion())
 if(fromRack)tool.visible=false
 rig.add(utensil,...pieces);scene.add(rig)
 motion={time:0,duration:meat?.84:1.08,finish(){
  liftLid(0);layer.visible=true
  if(fromRack)tool.visible=true
  rig.remove(utensil,...pieces)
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
  const flat=dish.getWorldQuaternion(new T.Quaternion())
  layer.visible=t>=.70
  pieces.forEach((piece,i)=>{
   piece.visible=(!fromPan||t>.13)&&!layer.visible
   if(!piece.visible)return
   const drop=T.MathUtils.clamp((t-.485-(i*3%7)*.011)/.14,0,1)
   piece.position.lerpVectors(tip,center,drop*drop)
   piece.quaternion.copy(utensil.quaternion).slerp(flat,drop)
   piece.rotateZ(.24*Math.sin(drop*Math.PI)*(i%2?1:-1))
   piece.scale.set(lerp(meat?.72:.32,1,drop),lerp(.85,1,drop),lerp(meat?.67:.35,1,drop))
  })
  const grab=fromPan?smooth(t,0,.14)*(1-smooth(t,.90,1)):1
  reach(cam,utensil,new V(meat?.144:.075,0,0),false,grab)
 }}
}
