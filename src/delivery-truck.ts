import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {canvas} from './art'
import {createUsta} from './usta'
import {lightVolume,lightVolumeGroup} from './light-volume'

const shell='#eff1ec',trim='#a1acae',rubber='#1b2127',steel='#505b63',amber='#ffa52c'
const half=Math.PI/2

// Hand-set pixel lettering so both faces work offline without a font request.
const letters=[
 ['11110','10001','10001','10001','10001','10001','11110'],
 ['00000','00000','01110','10001','11111','10000','01111'],
 ['01100','00100','00100','00100','00100','00100','01110'],
 ['00100','00000','01100','00100','00100','00100','01110'],
 ['00000','00000','10001','10001','10001','01010','00100'],
 ['00000','00000','01110','10001','11111','10000','01111'],
 ['00000','00000','10110','11001','10000','10000','10000'],
 ['00000','00000','10001','10001','01111','00001','11110']
]
function deliveryBadge(){
 const map=canvas(768,192,c=>{
  c.fillStyle='#19282d';c.fillRect(0,0,768,192)
  c.fillStyle='#f9ae3a';c.fillRect(0,0,768,5);c.fillRect(0,187,768,5)
  c.fillStyle='#fff0ce'
  letters.forEach((rows,i)=>rows.forEach((row,y)=>{
   for(let x=0;x<5;x++)if(row[x]==='1')c.fillRect(277+60*i+x*10,61+10*y,10,10)
  }))
 })
 const embedded=JSON.parse(document.getElementById('posterAssets')?.textContent??'{}') as Record<string,string>
 const logo=new Image()
 logo.onload=()=>{
  const c=map.image.getContext('2d') as CanvasRenderingContext2D
  c.drawImage(logo,181,397,882,518,23,29,229,135)
  map.needsUpdate=true
 }
 logo.src=embedded['book-logo.png']??'./posters/book-logo.png'
 map.anisotropy=4
 return new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.19})
}

// Bake fixed trim into one vertex-coloured mesh per moving assembly.
function parts(parent:T.Group){
 const pieces:T.BufferGeometry[]=[]
 function add(geometry:T.BufferGeometry,x:number,y:number,z:number,color:string){
  const g=geometry.index?geometry.toNonIndexed():geometry
  g.translate(x,y,z)
  const rgb=new T.Color(color),colors=new Float32Array(g.attributes.position.count*3)
  for(let i=0;i<colors.length;i+=3)rgb.toArray(colors,i)
  g.setAttribute('color',new T.BufferAttribute(colors,3))
  pieces.push(g)
 }
 function box(x:number,y:number,z:number,w:number,h:number,d:number,color:string,angle=0){
  add(new T.BoxGeometry(w,h,d).rotateX(angle),x,y,z,color)
 }
 function finish(material:T.Material=new T.MeshLambertMaterial({vertexColors:true})){
  const mesh=new T.Mesh(mergeGeometries(pieces),material)
  parent.add(mesh)
  return mesh
 }
 return {add,box,finish}
}

type Box=ReturnType<typeof parts>['box']
const lampDepths=[-.91,.91],coolWhite=0xd9eeff,brightness=.5

// Keep both the cone and its visible haze inside the box, even with the ramp down.
export function attachCargoLighting(truck:T.Group,roof:number){
 const fog=lightVolumeGroup()
 fog.name='cargoLightVolumes'
 const originY=roof-.073,range=originY-.72
 // At the deck the haze must fit between the side rails, including the lens width.
 const angle=Math.atan((.95-.84/2)/range)/.84
 for(const z of lampDepths){
  const lamp=new T.SpotLight(coolWhite,7*brightness,range,.48,.59,1.25)
  lamp.name='cargoDownlight'
  lamp.position.set(0,originY,z)
  lamp.target.position.set(0,.72,z)
  truck.add(lamp,lamp.target)
  lightVolume(lamp.color,lamp.position,lamp.target.position,angle,.28*brightness,{width:.84,depth:.12},fog)
 }
 fog.visible=false
 return fog
}

function cargoInterior(root:T.Group,roof:number){
 const {box:b,add,finish}=parts(root)
 const floor='#626770',rail='#929fa8',lining='#dce2e6'
 // Keep the entire saved loading grid clear, including the two outer stacks.
 add(new T.BoxGeometry(1.98,.02,4,12,1,24),0,.710,0,floor)
 for(let i=-3;i<=3;i++)b(i*.255,.721,0,.005,.002,4,'#353a40')
 add(new T.BoxGeometry(1.97,1.98,.006,8,8,1),0,1.71,-1.936,lining)
 add(new T.BoxGeometry(1.954,.008,3.98,8,1,16),0,roof-.005,0,'#cbd2d6')
 for(const side of [-1,1]){
  add(new T.BoxGeometry(.008,1.98,3.98,1,8,24),side*.985,1.71,0,lining)
  b(side*.975,.795,0,.014,.15,3.96,steel)
  b(side*.965,.875,0,.018,.02,3.96,rail)
  b(side*.955,roof-.045,0,.078,.073,3.98,trim)
  for(const height of [1.32,2.18]){
   b(side*.973,height,0,.022,.074,3.92,rail)
   for(let i=-15;i<=15;i++)b(side*.960,height,i*.121,.006,.034,.048,steel)
  }
  for(let i=-4;i<=4;i++){
   const z=i*.415
   b(side*.88,.721,z,.084,.002,.088,steel)
   b(side*.88,.723,z,.047,.003,.052,rubber)
  }
  b(side*.928,1.69,1.99,.034,1.95,.055,rubber)
  for(const y of [.83,1.68,2.56])b(side*.924,y,1.96,.047,.078,.041,trim)
 }
 for(let i=-4;i<=4;i++)b(i*.201,1.67,-1.928,.064,1.72,.023,'#c1cbd0')
 for(const y of [.832,1.32,2.18,2.62])b(0,y,-1.908,1.96,.062,.032,rail)
 for(let i=-4;i<=4;i++)b(i*.206,roof-.017,0,.028,.023,3.95,'#b3bfc5')
 for(const z of [-1.77,-1.32,-.47,0,.47,1.32,1.77]){
  b(0,roof-.029,z,1.94,.054,.062,rail)
  for(const side of [-1,1])b(side*.912,roof-.089,z,.047,.17,.062,trim)
 }
 for(const z of lampDepths){
  b(0,roof-.023,z,.974,.048,.215,steel)
  b(0,roof-.052,z,.90,.021,.163,trim)
  const lens=new T.Mesh(new T.BoxGeometry(.84,.018,.12),new T.MeshBasicMaterial({color:new T.Color(coolWhite).multiplyScalar(brightness)}))
  lens.name='cargoCeilingLight'
  lens.position.set(0,roof-.063,z);root.add(lens)
 }
 // Bake the indirect light into the lining only. No exterior mesh receives it.
 const material=new T.MeshBasicMaterial({vertexColors:true})
 const liningMesh=finish(material)
 liningMesh.name='cargoLining'
 const {position,color}=liningMesh.geometry.attributes
 for(let i=0;i<position.count;i++){
  const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
  const light=lampDepths.reduce((sum,depth)=>sum+1/(1+x*x*1.6+(z-depth)**2*1.9+(roof-y)**2*.18),0)
  const level=brightness*(.28+1.02*light)
  color.setXYZ(i,color.getX(i)*level*.84,color.getY(i)*level*.93,color.getZ(i)*level)
 }
}

function cabin(root:T.Group,b:Box){
 const fabric='#384859',padding='#4b5e70'
 b(0,.572,-2.796,1.79,.033,1.24,rubber)
 b(0,1.287,-2.191,1.76,1.395,.018,'#929d9e')
 for(const x of [-.79,0,.79])b(x,1.285,-2.209,.033,1.39,.024,steel)
 for(const side of [-1,1]){
  const x=side*.44
  const seat=new T.Group()
  seat.name=side<0?'driverSeat':'passengerSeat'
  seat.position.set(x,0,-2.575);root.add(seat)
  const {box:c,finish}=parts(seat)
  c(0,.666,0,.36,.159,.338,rubber)
  for(const edge of [-1,1]){
   c(edge*.173,.609,0,.05,.05,.521,steel)
   c(edge*.214,.808,0,.092,.146,.49,fabric)
   c(edge*.199,1.134,.25,.085,.625,.102,fabric,-.08)
   c(edge*.091,1.499,.277,.021,.145,.021,trim)
  }
  c(0,.79,0,.462,.124,.502,padding)
  c(0,1.136,.264,.399,.66,.095,padding,-.08)
  for(const y of [.984,1.122,1.26])c(0,y,.208+(y-1.13)*.08,.332,.014,.011,fabric)
  c(0,1.575,.274,.324,.201,.128,fabric)
  finish()
  b(side*.894,.873,-2.73,.071,.695,1.13,'#465055')
  b(side*.833,1.01,-2.642,.113,.055,.403,rubber)
  b(side*.848,1.122,-2.453,.029,.047,.146,trim)
 }
 b(0,.679,-2.762,.216,.307,.603,rubber)
 b(0,.846,-2.84,.184,.033,.265,steel)
 b(0,1.16,-3.355,1.743,.23,.422,'#303a42')
 b(0,1.278,-3.36,1.76,.051,.435,rubber)
 b(0,1.178,-3.133,.30,.166,.027,'#171f26')
 b(0,1.184,-3.116,.245,.113,.014,'#557e87')
 for(const x of [-.694,-.22,.22,.694]){
  b(x,1.174,-3.137,.119,.078,.032,rubber)
  for(const y of [1.156,1.178,1.2])b(x,y,-3.118,.1,.006,.006,trim)
 }
 for(const x of [-.565,-.315])b(x,.615,-3.168,.087,.027,.123,steel,-.22)
 const pick=(count:number)=>Math.floor(Math.random()*count)
 const driver=createUsta({skin:pick(8),hair:pick(8),facial:pick(6),glasses:0,outfit:2,eyes:pick(5)},true)
 driver.root.name='deliveryDriver'
 driver.root.rotation.y=Math.PI
 driver.root.position.set(-.44,.15,-2.565)
 driver.root.scale.setScalar(.9)
 for(let i=0;i<2;i++){
  driver.legs[i].rotation.x=-1.52
  driver.knees[i].rotation.x=1.13
  driver.arms[i].rotation.x=-1.05
  driver.elbows[i].rotation.x=-.51
  driver.arms[i].rotation.z=i?-.31:.31
 }
 root.add(driver.root)
 b(-.44,1.204,-3.143,.073,.092,.278,rubber)
 const rim=new T.Mesh(new T.TorusGeometry(.171,.021,6,16),new T.MeshLambertMaterial({color:rubber}))
 rim.name='steeringWheel'
 rim.position.set(-.44,1.322,-3.033);rim.rotation.x=-.48
 root.add(rim)
 b(-.44,1.322,-3.033,.335,.043,.039,rubber)
 b(-.44,1.322,-3.033,.104,.093,.055,steel)
}

function wheel(root:T.Group,side:number,z:number){
 const steering=new T.Group(),tire=new T.Group()
 steering.position.set(side*(z>0?.94:.87),.354,z)
 steering.name=z>0?'rearAxle':'steeringAxle'
 tire.name='deliveryWheel'
 root.add(steering);steering.add(tire)
 const {add,box,finish}=parts(tire)
 function disc(radius:number,depth:number,offset:number,color:string){
  add(new T.CylinderGeometry(radius,radius,depth,16).rotateZ(half),side*offset,0,0,color)
 }
 disc(.354,.234,0,'#1a1b1f')
 disc(.288,.242,0,'#292d32')
 disc(.216,.248,0,trim)
 disc(.165,.255,0,steel)
 disc(.091,.264,0,'#c7cdcc')
 for(let i=0;i<6;i++){
  const angle=i*Math.PI/3
  box(side*.129,.124*Math.cos(angle),.124*Math.sin(angle),.016,.046,.039,rubber,angle)
 }
 finish()
}

export function buildDeliveryModel(root:T.Group,ramp:T.Group,roof:number){
 const {box:b,add,finish}=parts(root)
 const badge=deliveryBadge()
 const glass=new T.MeshPhongMaterial({color:'#86b8ca',transparent:true,opacity:.18,depthWrite:false,side:T.DoubleSide,shininess:85})
 glass.userData.glassOpacity=glass.opacity
 function pane(x:number,y:number,z:number,w:number,h:number,angle:number,tilt=0){
  const geometry=new T.PlaneGeometry(w,h)
  if(x){
   // Follow the rake of the A-pillar all the way down to the mirror.
   const points=geometry.attributes.position
   for(let i=0;i<points.count;i++){
    const edge=points.getX(i)*Math.sign(x)>0
    const depth=edge?-3.337+points.getY(i)*Math.tan(.497):-2.25
    points.setX(i,(z-depth)*Math.sign(x))
   }
  }
  const glassPane=new T.Mesh(geometry,glass)
  glassPane.name='cabGlass'
  glassPane.position.set(x,y,z);glassPane.rotation.set(tilt,angle,0,'YXZ')
  root.add(glassPane)
 }
 function lamp(x:number,y:number,z:number,w:number,h:number,d:number,color:string){
  const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color}))
  mesh.position.set(x,y,z);root.add(mesh)
 }
 // The freight floor and pivot stay in the coordinate system of saved cargo.
 b(0,.465,-.86,1.55,.18,5.86,rubber)
 b(0,.62,0,2.1,.16,4,trim)
 b(0,roof+.06,0,2.18,.12,4.05,shell)
 b(0,1.71,-2,2.1,2.06,.12,shell)
 cargoInterior(root,roof)
 for(const side of [-1,1]){
  b(side*1.04,1.71,0,.10,2.05,4,shell)
  for(const y of [.735,2.70])b(side*1.099,y,0,.034,.062,4.02,trim)
  for(const z of [-1.96,1.96])b(side*1.099,1.71,z,.035,1.98,.065,trim)
  b(side*1.03,1.66,2.02,.16,2.09,.13,trim)
  b(side*1.093,.91,0,.017,.068,3.88,'#f59624')
  b(side*1.093,.99,0,.017,.026,3.88,'#763418')
  const plaque=new T.Mesh(new T.PlaneGeometry(3.43,.8575),badge)
  plaque.name='KS Delivery';plaque.position.set(side*1.094,1.78,0)
  plaque.rotation.y=side*half;root.add(plaque)
  for(const z of [-1.75,-.53,.59,1.75])lamp(side*1.105,.742,z,.015,.05,.106,amber)
  for(const z of [-1.4,-.92])b(side*.91,.42,z,.075,.22,.059,steel)
  b(side*.91,.33,-1.16,.085,.054,.91,trim)
  b(side*.94,.49,2.018,.28,.19,.12,rubber)
  lamp(side*.95,.50,2.087,.215,.105,.023,'#df3029')
  lamp(side*.81,.50,2.087,.06,.105,.023,amber)
  b(side*.94,.34,1.51,.045,.52,.053,rubber)
  b(side*.94,.61,1.07,.27,.11,1.01,steel)
  wheel(root,side,1.08);wheel(root,side,-3.18)
 }
 b(0,.28,2.026,2.12,.11,.11,steel)
 b(0,.24,2.13,.13,.09,.16,rubber)
 b(0,.32,2.188,.065,.09,.065,trim)
 b(.90,.372,1.87,.079,.075,.27,'#373c40')
 // Hollow footwell: only the door skins extend to the window sills.
 b(0,.50,-2.76,1.88,.116,1.34,shell)
 for(const side of [-1,1])b(side*.91,.884,-2.76,.06,.686,1.34,shell)
 b(0,1.287,-2.145,1.85,1.46,.075,shell)
 b(0,2.07,-2.625,1.92,.109,1.077,shell)
 b(0,1.998,-3.117,1.84,.045,.093,rubber)
 b(0,2.133,-2.61,1.80,.032,.94,'#fafbf5')
 // One continuous bonnet slope from the grille to the base of the windscreen.
 const bonnet=new T.BoxGeometry(1.88,.52,.845)
 const vertices=bonnet.attributes.position
 for(let i=0;i<vertices.count;i++){
  if(vertices.getY(i)>0)vertices.setY(i,.275+.16*(vertices.getZ(i)+.4225))
 }
 bonnet.computeVertexNormals()
 add(bonnet,0,.81,-3.734,shell)
 b(0,1.208,-3.47,1.756,.025,.165,rubber,-.158)
 b(0,.492,-4.06,1.91,.307,.33,'#30363c')
 b(0,.309,-4.125,1.72,.085,.19,steel)
 b(0,.785,-4.164,1.14,.55,.05,rubber)
 for(let row=0;row<5;row++){
  const w=1.04-row*.045
  b(0,.59+row*.098,-4.198,w,.042,.024,'#515964')
 }
 b(0,.524,-4.231,.47,.108,.022,'#e1e4d7')
 b(0,.39,-4.235,1.1,.047,.03,rubber)
 pane(0,1.649,-3.338,1.705,.867,Math.PI,-.497)
 for(const side of [-1,1]){
  b(side*.893,1.645,-3.337,.102,.902,.083,shell,.497)
  b(side*.904,1.617,-2.25,.083,.832,.157,shell)
  pane(side*.901,1.62,-2.716,1.02,.78,side*half)
  b(side*.914,1.984,-2.698,.055,.062,.859,rubber)
  b(side*.927,1.642,-3.304,.028,.871,.029,rubber,.497)
  b(side*.924,1.223,-2.781,.052,.045,1.115,rubber)
  b(side*.944,1.074,-2.365,.037,.047,.174,rubber)
  b(side*.945,.94,-2.257,.015,.502,.018,trim)
  b(side*.889,.505,-2.544,.105,.372,.58,steel)
  b(side*.884,.336,-2.535,.192,.069,.549,rubber)
  b(side*1.062,1.357,-3.153,.318,.053,.077,rubber)
  b(side*1.232,1.49,-3.159,.096,.325,.189,rubber)
  b(side*1.232,1.501,-3.059,.075,.266,.012,'#8fa6ab')
  b(side*.768,.902,-4.166,.366,.217,.037,'#4b5963')
  lamp(side*.766,.932,-4.19,.307,.115,.022,'#fff2ca')
  lamp(side*.907,.829,-4.19,.068,.046,.024,amber)
  b(side*.78,.468,-4.23,.22,.11,.022,rubber)
  b(side*.78,.468,-4.245,.114,.066,.015,'#b4c3c0')
  // Segmented wheel arches leave the tyre faces clear.
  for(const axle of [1.08,-3.18]){
   for(let i=0;i<9;i++){
    const a=i*Math.PI/8
    b(side*(axle<0?.957:1.034),.35+.391*Math.sin(a),axle+.391*Math.cos(a),.084,.055,.162,steel,-a-half)
   }
  }
 }
 for(const x of [-.47,.31])b(x,1.266,-3.539,.606,.022,.021,rubber,-.16)
 b(0,1.976,-3.089,.266,.094,.035,rubber)
 cabin(root,b)
 finish()

 const lift=parts(ramp)
 lift.box(0,0,1.03,2.12,.065,2.06,'#b6bfc2')
 for(let i=0;i<13;i++)lift.box(0,.041,i*.157+.08,1.90,.016,.026,'#717a72')
 for(const x of [-1,1]){
  lift.box(x,.047,1.03,.06,.10,2.06,steel)
  lift.box(x*.91,-.037,1.03,.058,.018,1.97,trim)
  for(const z of [.22,1.84])lift.box(x*.91,-.048,z,.095,.013,.126,'#cf4532')
 }
 for(const z of [.08,1.98])lift.box(0,-.041,z,2.04,.02,.065,steel)
 for(const x of [-.6,.6]){
  lift.box(x,-.047,.125,.23,.04,.113,rubber)
  lift.box(x,-.052,1.8,.29,.03,.046,'#f1bc53')
 }
 lift.finish()
 ramp.name='deliveryRamp'
 root.add(ramp)
}

export function rollTruck(model:T.Group,distance:number,turn=0){
 for(const part of model.children)if(part.name==='steeringAxle'||part.name==='rearAxle'){
  if(part.name==='steeringAxle')part.rotation.y=turn
  part.children[0].rotation.x-=distance/.354
 }
}
