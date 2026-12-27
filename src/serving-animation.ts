import * as T from 'three'
import {scene} from './art'

const V=T.Vector3,smooth=T.MathUtils.smoothstep,lerp=T.MathUtils.lerp
const rig=new T.Group(),hand=new T.Group()
const skin=new T.MeshLambertMaterial({flatShading:true}),cloth=skin.clone()
const joint=new T.SphereGeometry(1,8,6)
const arm=new T.Mesh(new T.CylinderGeometry(.044,.059,1,8),skin)
const sleeve=new T.Mesh(new T.CylinderGeometry(.064,.082,1,8),cloth)
const stream=new T.Mesh(new T.CylinderGeometry(1,1,1,9),new T.MeshLambertMaterial())
const palm=new T.Group(),bottleGrip=new T.Group()
function finger(parent:T.Group,x:number,y:number,z:number,w:number,h:number,d:number){
 const mesh=new T.Mesh(joint,skin)
 mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh)
 return mesh
}
finger(palm,0,.033,0,.063,.036,.054)
finger(bottleGrip,.061,.061,0,.033,.061,.054)
for(let j=0;j<4;j++){
 finger(palm,-.041+j*.026,-.004,.03,.015,.037,.019).rotation.x=.34
 finger(bottleGrip,.029,.019+j*.021,.043,.048,.012,.017).rotation.y=-.12
}
finger(palm,-.025,.013,-.034,.046,.021,.022).rotation.y=.22
finger(bottleGrip,.015,.092,-.041,.051,.02,.018).rotation.z=-.34
hand.add(palm,bottleGrip)
rig.name='servingHand'
rig.add(arm,sleeve,hand,stream)
export function servingAppearance(tone:number,outfit:number){skin.color.setHex(tone);cloth.color.setHex(outfit)}

function connect(mesh:T.Mesh,from:T.Vector3,to:T.Vector3){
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
 palm.visible=!bottle;bottleGrip.visible=bottle
 const wrist=(bottle?new V(.077,.047,-.018):new V(.047,.036,.01)).applyQuaternion(hand.quaternion).add(hand.position)
 const shoulder=new V(.28,-.29,.04).applyQuaternion(cam.quaternion).add(cam.position)
 const elbow=shoulder.clone().lerp(wrist,.46).add(new V(.105,-.145,0).applyQuaternion(cam.quaternion))
 connect(arm,elbow,wrist);connect(sleeve,shoulder,elbow)
}

const leftPalm=palm.clone(),leftArm=arm.clone(),leftSleeve=sleeve.clone()
leftPalm.scale.x=-1
function pressPaper(cam:T.Camera,dish:T.Group,side:number,point:T.Vector3,fold:number,reach:number){
 const right=side>0,grip=right?hand:leftPalm
 const forearm=right?arm:leftArm,shirt=right?sleeve:leftSleeve
 const shoulder=new V(side*.27,-.28,.05).applyQuaternion(cam.quaternion).add(cam.position)
 const start=new V(side*.23,-.33,-.28).applyQuaternion(cam.quaternion).add(cam.position)
 grip.position.lerpVectors(start,dish.localToWorld(point),reach)
 grip.quaternion.copy(dish.getWorldQuaternion(new T.Quaternion()))
 grip.rotateY(-side*.91);grip.rotateZ(side*.44*(1-fold))
 const wrist=new V(side*.048,.037,0).applyQuaternion(grip.quaternion).add(grip.position)
 const elbow=shoulder.clone().lerp(wrist,.50).add(new V(side*.068,-.095,0).applyQuaternion(cam.quaternion))
 connect(forearm,elbow,wrist);connect(shirt,shoulder,elbow.clone().lerp(wrist,.14))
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
 const roll=dish.children.at(-1)!
 const wrapper=roll.getObjectByName('sleeve')!
 const shell=roll.getObjectByName('flatbreadRoll') as T.Mesh<T.CylinderGeometry>
 const vertices=shell.geometry.getAttribute('position') as T.BufferAttribute
 const rest=vertices.clone()
 const parts=roll.children.filter(part=>part!==shell&&part!==wrapper)
 const layers=openDish.children.slice(2)
 const startHeights=layers.map(part=>part.position.y)
 dish.add(...layers)
 const paper=new T.Mesh(new T.PlaneGeometry(.31,.28),new T.MeshLambertMaterial({color:0xfff3da,side:T.DoubleSide}))
 paper.rotation.x=-Math.PI/2
 dish.add(paper)
 rig.add(leftPalm,leftArm,leftSleeve)
 scene.add(rig)
 palm.visible=arm.visible=hand.visible=sleeve.visible=true
 bottleGrip.visible=false
 const updateShell=()=>{
  vertices.needsUpdate=true
  shell.geometry.computeVertexNormals()
  shell.geometry.computeBoundingSphere()
 }
 motion={time:0,duration:2.45,finish(){
  rig.remove(leftPalm,leftArm,leftSleeve)
  for(const layer of layers)layer.removeFromParent()
  paper.removeFromParent()
  paper.geometry.dispose()
  paper.material.dispose()
  vertices.copyArray(rest.array)
  updateShell()
  roll.position.set(0,.088,0)
  roll.rotation.z=0
  for(const part of parts)part.visible=true
  wrapper.visible=true;wrapper.scale.y=1
  wrapper.position.y=-.066
 },draw(t,cam){
  const center=dish.localToWorld(new V(0,.07,0))
  focus(cam,dish.localToWorld(new V(0,.67,.34)),center,t)
  const curl=smooth(t,.1,.69),wrap=smooth(t,.69,.94)
  const reach=smooth(t,0,.13)*(1-smooth(t,.90,1))
  const gather=smooth(t,.08,.42)
  const lift=smooth(t,.12,.43)
  const x=.117*(1-curl)
  roll.position.set(x,.026+.062*lift+.008*Math.sin(Math.PI*wrap),0)
  roll.rotation.z=-wrap*Math.PI*2
  // Bend a growing length of the sheet around the filling. The rest lies flat.
  for(let i=0;i<rest.count;i++){
   const u=(i%33)/32
   const y=rest.getY(i)
   const radius=.0605+.009*y/.305
   const angle=Math.PI*2*Math.max(0,curl-u)
   const tail=Math.max(0,u-curl)
   const width=.185*Math.sqrt(Math.max(0,1-(y/.185)**2))
   const flat=width*(1-2*u)-x
   const bent=radius*Math.sin(angle)-tail*(width+x)/(1-curl||1)
   const blend=smooth(curl,0,.55)
   vertices.setXYZ(i,lerp(flat,bent,blend),y,-radius*Math.cos(angle)*lift)
  }
  updateShell()
  for(const [i,layer] of layers.entries()){
   layer.position.y=lerp(startHeights[i],.083,gather)
   layer.visible=gather<1
   layer.scale.z=1-.85*gather
   layer.position.x=x*gather
  }
  for(const part of parts)part.visible=gather>=1
  paper.position.set(0,.021,.35*(1-smooth(t,.48,.69)))
  paper.visible=t>.48&&wrap<1
  paper.scale.z=Math.max(.001,1-wrap)
  wrapper.visible=wrap>0
  wrapper.scale.y=Math.max(.001,wrap)
  wrapper.position.y=-.156+.09*wrap
  for(const side of [-1,1]){
   const point=new V(x+.036*(1-curl)+side*.012,.065+.105*lift,side*.082)
   pressPaper(cam,dish,side,point,curl,reach)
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
 palm.visible=arm.visible=hand.visible=sleeve.visible=true;bottleGrip.visible=false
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
