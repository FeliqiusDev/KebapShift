import * as T from 'three'
import {box as b,cyl,group,scene} from './art'

const steel='#adb8be',rim='#dce4e6',shadow='#45525c'
export const rackCapacity=10
const spacing=.053,railZ=.163/2,railTop=1.003
const shelfTop=.193+.018/2
export function placeOnShelf(dish:T.Group,side:number,index:number,offset:number){
 dish.rotation.set(0,0,0)
 dish.position.set(rackX(side)+offset,shelfTop+index*.0225,4)
}
const rackX=(side:number)=>1.394+side*.688
// The two rubber runners contact the vertices of the twelve-sided plate rim.
export function placeInRack(dish:T.Group,side:number,index:number,offset:number){
 const sign=side?1:-1
 // Leave half the dish thickness on either side of the slot centre.
 const tilt=.055
 dish.rotation.z=sign*(Math.PI/2-tilt)
 const x=rackX(side)+offset+(index-(rackCapacity-1)/2)*spacing
 dish.position.set(x+sign*.009*Math.cos(tilt),railTop+Math.sqrt(3)*railZ*Math.cos(tilt)-.009*Math.sin(tilt),4)
}
export const toolsAtSink=[new T.Vector3(.914,.952,3.737),new T.Vector3(.914,.952,4.03),new T.Vector3(.913,.952,4.255)]
// The leak belongs to the furniture group, including its floor splash.
const leak=new T.Group()
leak.name='sinkLeak'
const blue=new T.MeshBasicMaterial({color:0x64bcff})
const drop=new T.Mesh(new T.IcosahedronGeometry(1,0),blue)
const splash=new T.InstancedMesh(new T.BoxGeometry(.012,.012,.012),blue,7)
const pool=new T.Mesh(new T.CircleGeometry(1,8),new T.MeshBasicMaterial({
 color:0x429bea,transparent:true,opacity:.45,depthWrite:false
}))
pool.rotation.x=-Math.PI/2
const particle=new T.Object3D()
const outlet=new T.Vector3(.43,.517,4.049)
const growTime=.82,fallTime=Math.sqrt(2*outlet.y/9.81)
let elapsed=0,delay=3
leak.add(drop,splash,pool)
leak.position.copy(outlet)
leak.visible=drop.visible=splash.visible=pool.visible=false
splash.frustumCulled=false
pool.position.y=.008-outlet.y
export function sinkDrip(dt:number){
 if(delay>0){
  delay-=dt
  if(delay>0)return
  elapsed=0
  leak.visible=true
 }else elapsed+=dt
 const fall=elapsed-growTime,impact=fall-fallTime
 drop.visible=impact<0
 splash.visible=impact>=0&&impact<.29
 pool.visible=impact>=0&&impact<2.1
 if(drop.visible){
  const growth=T.MathUtils.smoothstep(elapsed,0,growTime)
  const radius=.015*growth
  drop.scale.set(radius,radius*(1.35+Math.max(0,fall)*1.6),radius)
  drop.position.y=-drop.scale.y-4.905*Math.max(0,fall)**2
  return
 }
 if(splash.visible){
  for(let i=0;i<7;i++){
   const angle=i*2.4,r=impact*(.32+.06*(i%4))
   particle.position.set(r*Math.cos(angle),-outlet.y+.009+Math.max(0,impact*(.9+.08*i-4.905*impact)),r*Math.sin(angle))
   particle.scale.setScalar(1-impact/.29)
   particle.updateMatrix();splash.setMatrixAt(i,particle.matrix)
  }
  splash.instanceMatrix.needsUpdate=true
 }
 const remaining=1-T.MathUtils.smoothstep(impact,.64,2.1)
 const size=.092*T.MathUtils.smoothstep(impact,0,.22)*remaining
 pool.scale.set(size,.71*size,1)
 pool.material.opacity=.52*remaining
 if(!pool.visible){leak.visible=false;delay=5+Math.random()*12}
}
export function buildSink(props:Record<string,T.Group>,stream:T.Group,target:(id:string,...args:number[])=>void){
 // Recessed tub with a rolled lip, strainer and splashback.
 // Open stainless frame, ribbed undershelf and adjustable feet.
 for(const x of [.041,1.05,2.399])for(const z of [3.69,4.31]){
  cyl(x,.422,z,.029,.776,steel)
  cyl(x,.029,z,.043,.058,shadow)
  cyl(x,.178,z,.037,.064,rim)
 }
 for(const z of [3.69,4.31])b(1.22,.177,z,2.385,.05,.039,steel)
 for(const x of [.041,1.05,1.738,2.399])b(x,.177,4,.034,.05,.62,steel)
 for(let i=0;i<25;i++)b(1.082+i*.053,.193,4,.019,.018,.61,rim)
 b(.545,.176,3.69,1.008,.031,.03,steel)
 // Tapered underside and trapped waste pipe. The coupling drips at its front edge.
 for(let i=0;i<4;i++)b(.427,.657-i*.019,4,.73-i*.045,.021,.55-i*.04,steel)
 cyl(.43,.58,4,.078,.054,shadow)
 const bend=new T.CatmullRomCurve3([[.43,.57,4],[.43,.41,4],[.49,.332,4],[.606,.35,4],[.641,.466,4],[.718,.505,4],[.773,.435,4],[.773,0,4]].map(p=>new T.Vector3(...p)))
 scene.add(new T.Mesh(new T.TubeGeometry(bend,36,.036,8,false),new T.MeshLambertMaterial({color:0x98a6ac,flatShading:true})))
 for(const [x,y] of [[.43,.536],[.773,.275],[.773,.062]])cyl(x,y,4,.048,.041,rim)
 cyl(.773,.019,4,.085,.038,shadow)
 b(.43,.534,4.046,.026,.034,.018,shadow)
 scene.add(leak)
 b(1.22,.959,3.666,2.44,.216,.052,steel)
 b(1.22,1.069,3.67,2.44,.018,.062,rim)
 b(.427,.686,4,.732,.042,.55,'#84929b')
 for(const s of [-1,1]){
  b(.427+s*.396,.818,4,.062,.264,.72,steel)
  b(.427,.818,4+s*.308,.736,.264,.104,steel)
  b(.427+s*.355,.719,4,.026,.026,.51,'#9aa8b2')
 }
 b(1.618,.88,4,1.644,.14,.72,steel)
 b(1.22,.936,4.361,2.44,.029,.012,rim)
 cyl(.43,.709,4,.069,.006,rim)
 cyl(.43,.714,4,.055,.005,shadow)
 for(let j=-2;j<=2;j++)b(.43+j*.016,.718,4,.006,.003,.078,steel)
 // Coiled commercial hose and spray head
 cyl(.43,1.188,3.733,.036,.47,steel)
 cyl(.43,.983,3.733,.071,.066,shadow)
 b(.43,1.035,3.795,.037,.026,.153,rim)
 const path=new T.CatmullRomCurve3([[1.39,3.733],[1.51,3.763],[1.552,3.86],[1.508,3.97],[1.418,4]].map(([y,z])=>new T.Vector3(.43,y,z)))
 scene.add(new T.Mesh(new T.TubeGeometry(path,24,.023,8,false),new T.MeshLambertMaterial({color:0x535e66})))
 for(let j=0;j<17;j++){
  const p=path.getPointAt(j/17)
  cyl(p.x,p.y,p.z,.032,.011,rim).quaternion.setFromUnitVectors(new T.Vector3(0,1,0),path.getTangentAt(j/17))
 }
 cyl(.43,1.39,4,.037,.08,steel)
 cyl(.43,1.344,4,.049,.032,shadow)
 cyl(.43,1.324,4,.042,.008,rim)
 stream.position.set(.43,1.32,4);scene.add(stream);stream.visible=false
 target('tap',.43,1.12,4,.79,.72,.68)
 group(props.washSoap=new T.Group())
 b(0,.075,0,.108,.15,.088,'#219a91')
 b(0,.153,0,.08,.019,.07,'#67cdbc')
 b(0,.079,.045,.086,.07,.004,'#fffae3')
 for(let i=-1;i<=1;i++)b(i*.019,.08,.049,.012,.014,.004,'#43b9ad')
 cyl(0,.175,0,.031,.03,shadow);cyl(0,.205,0,.012,.04,rim)
 b(-.036,.227,0,.105,.021,.027,rim);b(-.081,.213,0,.016,.025,.023,rim)
 group(props.washBrush=new T.Group())
 b(0,.006,0,.122,.012,.158,'#236353')
 b(0,.032,0,.12,.04,.156,'#ffce44')
 for(let i=0;i<14;i++)b(.047*Math.sin(i*7),.053,.066*Math.cos(i*3),.011,.003,.009,'#cd8c29')
 group(props.washTowel=new T.Group())
 for(let i=0;i<3;i++)b(0,.005+i*.01,0,.144-i*.005,.009,.114,'#fff6df')
 for(const x of [-.045,.045])b(x,.031,0,.012,.003,.114,'#429395')
 group(null)
 ;[props.washSoap,props.washBrush,props.washTowel].forEach((tool,i)=>tool.position.copy(toolsAtSink[i]))
 for(let i=0;i<2;i++){
  const x=rackX(i)
  const color=i?'#3a8179':'#ac5339'
  // Drip tray, raised perimeter and cross braces below the runners.
  b(x,.96,4,.63,.018,.555,color)
  for(const s of [-1,1]){
   b(x+s*.305,.977,4,.018,.036,.555,color)
   b(x,.977,4+s*.268,.598,.036,.018,color)
   b(x,railTop-.011,4+s*railZ,.588,.022,.021,shadow)
   b(x,.988,4+s*.214,.588,.016,.016,steel)
   for(const a of [-1,1]){
    b(x+s*.289,1.044,4+a*.214,.016,.15,.016,steel)
    b(x+s*.289,.982,4+a*.214,.025,.026,.025,shadow)
   }
   b(x,1.117,4+s*.214,.59,.016,.016,rim)
  }
  // Each pair of adjacent hoops forms a slot. The plate leans against
  // the top crosswire while the two feet keep its bottom edge in place.
  for(let j=0;j<=rackCapacity;j++){
   const wire=x+(j-rackCapacity/2)*spacing
   b(wire,.983,4,.012,.014,.438,steel)
   for(const s of [-1,1]){
    b(wire,1.103,4+s*.103,.013,.235,.013,steel)
    b(wire,1.219,4+s*.097,.013,.032,.013,rim).rotation.x=-s*.48
   }
   b(wire,1.231,4,.013,.013,.184,rim)
  }
  target(i?'plate':'dirtyStack',x,1.15,4,.64,.392,.61)
  target('sinkSlot'+i,x,.39,4,.61,.374,.52)
 }
}
