import {developerContent} from './developer-content'
import * as T from 'three'
import {canvas} from './art'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {lookColor,skinTone,outfits,type Look} from './avatar-catalog'
export type {Look} from './avatar-catalog'

const charcoal=0x302a29,brass=0xc69b56
const guestHairColors=[0x493733,0x382a26,0x292225,0x5d3b2b,0x352a26,0xb38a51]
const eyeShapes=[
 [8,2,31,0],[9,4,30,0],[8,1,32,0],[6,4,30,0],
 [10,3,31,-1],[7,2,32,0],[8,2,32,1],[9,2,30,0],[8,3,31,-1],[7,3,31,1]
]
const yardLook:Look={outfit:0,skin:0,hair:3,facial:3,glasses:0,eyes:9,colors:{skin:'#d7a076',eyes:'#645032'}}
function yardFace(){
 return canvas(128,64,c=>{
  const fill=(color:string,x:number,y:number,w:number,h:number)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
  fill('#d7a076',0,0,128,64)
  fill('#ae744e',0,16,43,14);fill('#ae744e',85,16,43,14)
  for(const x of [56,72]){
   fill('#a6694a',x-6,29,12,6);fill('#855d3f',x-5,26,10,2)
   fill('#59412d',x-4,29,9,4);fill('#f1d8be',x-3,30,7,2)
   fill('#665248',x-1,30,4,3);fill('#352921',x,30,2,2);fill('#f1dcbe',x+1,30,1,1)
   fill('#c38762',x-6,36,8,2);fill('#d1936e',x-6,38,7,1)
  }
  fill('#bc7c55',61,32,1,6);fill('#e8b88b',63,32,3,6)
  fill('#8f553a',61,38,6,1)
  fill('#a7634e',58,42,12,3);fill('#724533',59,43,10,1)
  fill('#724533',69,42,2,1);fill('#e5ac84',61,44,7,1)
  for(const [x,y] of [[52,37],[54,39],[57,37],[68,36],[72,39],[75,37],[66,22],[59,23]]){
   fill('#ba7658',x,y,1,1);if(y===39||y===22)fill('#e4aa80',x,y-1,1,1)
  }
  let seed=1223
  for(let i=0;i<2300;i++){seed=seed*16807%2147483647;fill(i%2?'#55341c1b':'#f6dfb71a',seed%128,(seed>>9)%64,1,1)}
 })
}
function portraitMap(look:Look,female=0,paintHair=true,vip=false){
 return canvas(128,64,c=>{
 const rect=(color:string,x:number,y:number,w:number,h:number)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 const skin=lookColor(look,'skin')
 rect(skin,0,0,128,64)
 const hair=vip?'#171719':female?'#'+guestHairColors[female].toString(16):lookColor(look,'hair')
 if(paintHair&&!vip&&(female||look.hair!==3)){
 rect(hair,0,15,44,21);rect(hair,84,15,44,21)
 rect(hair,43,20,3,11);rect(hair,82,20,3,11)
 if(female||look.hair>0)rect(hair,0,0,128,look.hair===7?13:17)
 if(look.hair===2)for(let i=0;i<8;i++)rect(hair,44+i*4,16,5,7-i*.78)
 }
 if(!female)for(let i=0;i<3;i++)rect('#541d153d',56+i,21+i*2,16-i*2,1)
 const [eyeWidth,eyeHeight,eyeY,tilt]=eyeShapes[look.eyes??0],iris=lookColor(look,'eyes')
 for(const x of [56,72]){
 rect('#511a1744',x-5,28,10,7)
 rect('#46302b',x-4,27,9,female?1:2);rect('#22140d',x-3,26,6,1)
 const y=eyeY+tilt*(x<64?1:-1)
 rect('#402726',x-Math.floor(eyeWidth/2),y-1,eyeWidth,eyeHeight+2)
 rect('#eadaca',x-Math.floor(eyeWidth/2)+1,y,eyeWidth-2,eyeHeight)
 rect(iris,x-1,y,3,Math.max(2,eyeHeight))
 if(eyeHeight>1)rect('#271b1a',x,y+1,1,1)
 rect('#682b2366',x-3,34,6,1);rect('#bc503f40',x-4,35,8,3)
 }
 rect('#602c245c',61,32,1,6);rect('#ffe4b02e',63,32,2,6)
 rect('#572619',60,38,3,1);rect('#572619',65,38,3,1)
 const beard=vip?'#211b1b':lookColor(look,'facial')
 if(vip){
  rect(beard,42,37,11,20);rect(beard,75,37,11,20)
  rect(beard,47,41,34,14);rect(beard,50,51,28,8);rect(beard,55,57,18,3)
  rect('#2b2020',55,39,18,4);rect('#402827',57,40,14,2)
 }else if(look.facial===1||look.facial===2){
  const fill=look.facial===1?beard:beard+'55'
  rect(fill,42,39,10,19);rect(fill,76,39,10,19);rect(fill,42,45,44,17)
 }
 if(!vip&&look.facial<2)for(let i=0;i<10;i++)for(const dir of [-1,1]){
  const y=39+Math.floor(i*i/23)
  rect(beard,64+dir*i,y,2,4);if(i%3===0)rect('#fff0d340',64+dir*i,y,1,3)
 }
 if(look.facial===4){
 rect(beard,60,40,8,1)
 rect(beard,61,39,6,1)
 }
 if(look.facial>=5){
  if([5,6,8,9].includes(look.facial))rect(beard,58,39,12,2)
  if(look.facial===5)rect(beard,59,46,10,8)
  if(look.facial===6)for(let i=0;i<8;i++)rect(beard,55+i,45+i,18-i*2,2)
  if(look.facial===7){rect(beard,44,33,5,14);rect(beard,79,33,5,14)}
  if(look.facial===8){rect(beard,57,51,14,3);rect(beard,62,46,4,7)}
  if(look.facial===9){rect(beard,53,45,22,6);rect(beard,55,50,7,9);rect(beard,66,50,7,9)}
 }
 rect(female?'#8f4e4b':'#5c3029',59,43,10,1);rect(female?'#bc777b':'#e9b38c70',61,44,6,1)
 let seed=3187
 for(let i=0;i<6800;i++){seed=seed*16807%2147483647;rect(i%2?'#19080616':'#ffe6c015',seed%128,(seed>>9)%64,1,1)}
 })
}
const fabric=canvas(64,64,c=>{
 let seed=119
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){
 seed=seed*16807%2147483647
 const k=213+Math.floor(seed/2147483647*42)
 c.fillStyle='rgb('+k+','+k+','+k+')';c.fillRect(x,y,1,1)
 }
})
const cloth=new T.MeshLambertMaterial({map:fabric,vertexColors:true,flatShading:true})
const parts:T.BufferGeometry[]=[]
function piece(geo:T.BufferGeometry,color:number,x:number,y:number,z:number,rx=0,rz=0){
 const g=geo.index?geo.toNonIndexed():geo
 const rgb=new T.Color(color),n=g.attributes.position.count
 const attr=new T.BufferAttribute(new Float32Array(n*3),3)
 for(let i=0;i<n;i++)attr.setXYZ(i,rgb.r,rgb.g,rgb.b)
 g.setAttribute('color',attr)
 g.rotateX(rx);g.rotateZ(rz);g.translate(x,y,z);parts.push(g)
}
function flush(parent:T.Group){
 const mesh=new T.Mesh(mergeGeometries(parts),cloth)
 parent.add(mesh);parts.splice(0)
}
function box(c:number,x:number,y:number,z:number,w:number,h:number,d:number,rz=0,rx=0){
 piece(new T.BoxGeometry(w,h,d),c,x,y,z,rx,rz)
}
function oval(c:number,x:number,y:number,z:number,w:number,h:number,d:number,rz=0){
 piece(new T.SphereGeometry(1,12,8).scale(w,h,d),c,x,y,z,0,rz)
}
function tube(c:number,x:number,y:number,z:number,a:number,b:number,h:number,rz=0,rx=0){
 piece(new T.CylinderGeometry(a,b,h,12),c,x,y,z,rx,rz)
}
// Elliptical sections give clothes a fitted waist and a sloping shoulder line
// without changing the UVs or adding another draw call per garment.
function tailored(color:number,rings:[number,number,number][]){
 const shell=new T.LatheGeometry(rings.map(([y,w])=>new T.Vector2(w,y)),16)
 const p=shell.attributes.position
 for(let i=0;i<p.count;i++){
  const [,width,depth]=rings[i%rings.length]
  p.setZ(i,p.getZ(i)*depth/width)
 }
 shell.computeVertexNormals()
 piece(shell,color,0,0,0)
}
// Round the side seams around the ribs while leaving the centre flat for
// the printed logo. The same panel follows the hips below the belt.
function apronPanel(color:number,y:number,z:number,width:number,height:number,depth:number,flare:number){
 const panel=new T.BoxGeometry(width,height,depth,12,4,1)
 const pos=panel.attributes.position
 for(let i=0;i<pos.count;i++){
  const u=pos.getX(i)*2/width,v=.5-pos.getY(i)/height
  const drape=.0018*Math.cos(u*11)*v
  pos.setXYZ(i,pos.getX(i)*(1+flare*(v-.5)),pos.getY(i)-v*.006*Math.cos(u*Math.PI),
   pos.getZ(i)-.065*u**4+drape)
 }
 panel.computeVertexNormals()
 piece(panel,color,0,y,z)
}
type LensContour=readonly (readonly [number,number])[]
const roundLens:LensContour=Array.from({length:12},(_,i)=>[Math.cos(i*Math.PI/6),Math.sin(i*Math.PI/6)])
const lensStyles:{rim:number,width:number,height:number,outline:LensContour,thickness:number,tint:number,opacity:number}[]=[
 {rim:0x40342e,width:.049,height:.029,outline:[[-1,.68],[-.81,1],[.80,1],[1,.65],[.85,-.7],[.61,-1],[-.68,-1],[-.94,-.66]],thickness:.0032,tint:0xccdce6,opacity:.11},
 {rim:0x382c29,width:.043,height:.042,outline:roundLens,thickness:.0025,tint:0xd6e6eb,opacity:.10},
 {rim:0xb59a68,width:.05,height:.044,outline:[[-1,.72],[-.52,1],[.62,1],[1,.54],[.90,-.20],[.57,-.8],[.16,-1],[-.30,-.85],[-.64,-.42]],thickness:.002,tint:0x839d91,opacity:.18},
 {rim:0x9b8064,width:.047,height:.035,outline:[[-1,.55],[-.81,1],[.76,1],[1,.70],[.85,-.55],[.52,-1],[-.57,-1],[-.87,-.57]],thickness:.002,tint:0xdedff0,opacity:.12},
 {rim:0xc9a675,width:.046,height:.030,outline:roundLens,thickness:.00175,tint:0xe6e4da,opacity:.08},
 {rim:0x202126,width:.052,height:.035,outline:[[-1,.66],[-.82,1],[.84,.92],[1,.54],[.82,-.67],[.56,-1],[-.66,-.91],[-.92,-.55]],thickness:.004,tint:0x26263b,opacity:.84},
 {rim:0x793f48,width:.05,height:.033,outline:[[-1,.59],[-.58,.85],[.40,.88],[1,1.22],[.84,-.36],[.48,-.87],[-.27,-1],[-.72,-.63]],thickness:.0034,tint:0xe4c4cc,opacity:.14},
 {rim:0x8eaaa9,width:.054,height:.037,outline:[[-1,.65],[-.74,1],[.75,1],[1,.69],[1,-.60],[.66,-1],[-.68,-1],[-1,-.55]],thickness:.0035,tint:0xb3dbe2,opacity:.20},
 {rim:0x797e88,width:.049,height:.034,outline:[[-1,.62],[-.81,1],[.80,1],[1,.62],[.86,-.52],[.58,-1],[-.62,-1],[-.87,-.60]],thickness:.0028,tint:0xdbe7f0,opacity:.10}
]
function frameBar(color:number,a:T.Vector3,b:T.Vector3,radius:number){
 const geo=new T.CylinderGeometry(radius,radius,a.distanceTo(b),6)
 geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize()))
 piece(geo,color,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2)
}
function fitGlasses(head:T.Group,index:number){
 const style=lensStyles[index-1],frame=new T.Group(),lenses:T.BufferGeometry[]=[]
 frame.name='glasses';head.add(frame)
 const point=(x:number,y:number)=>new T.Vector3(x,y,.192-3.1*x*x)
 for(const side of [-1,1]){
  const outline=style.outline.map(([x,y])=>point(side*(.062+x*style.width),y*style.height))
  outline.forEach((start,i)=>{
   const end=outline[(i+1)%outline.length]
   const upper=start.y>0&&end.y>0
   if(index!==9||upper)frameBar(index===4&&upper?0x372830:style.rim,start,end,style.thickness*(index===4&&upper?2:1))
  })
  const shape=new T.Shape(outline.map(p=>new T.Vector2(p.x,p.y)))
  const lens=new T.ShapeGeometry(shape),vertices=lens.attributes.position
  for(let i=0;i<vertices.count;i++)vertices.setZ(i,point(vertices.getX(i),0).z-.001)
  lens.computeVertexNormals();lenses.push(lens)
  const hinge=point(side*(.062+style.width),.013),temple=new T.Vector3(side*.150,.001,.052)
  frameBar(style.rim,hinge,temple,style.thickness*1.25)
  frameBar(style.rim,temple,new T.Vector3(side*.150,-.023,-.010),style.thickness*1.2)
  box(0xcabea7,hinge.x,hinge.y,hinge.z+.003,.009,.007,.004)
  if([3,5,9].includes(index))oval(0xc5c3b4,side*.022,-.011,.176,.007,.013,.004)
 }
 const bridge=.062-style.width
 frameBar(style.rim,point(-bridge,.008),point(0,.019),style.thickness)
 frameBar(style.rim,point(0,.019),point(bridge,.008),style.thickness)
 if(index===3)frameBar(style.rim,point(-bridge-.006,.030),point(bridge+.006,.030),style.thickness)
 flush(frame)
 frame.add(new T.Mesh(mergeGeometries(lenses),new T.MeshPhongMaterial({
  color:style.tint,transparent:true,opacity:style.opacity,side:T.DoubleSide,depthWrite:false,shininess:85
 })))
 lenses.forEach(lens=>lens.dispose())
}
function torsoFrontZ(x:number,y:number,offset=.003){
 const radius=.222+T.MathUtils.clamp((1.43-y)/.449,0,1)*.011
 return Math.sqrt(Math.max(.001,radius*radius-x*x))+offset
}
function curvedFrontPanel(width:number,height:number,cx:number,cy:number,material:T.Material,offset=.004,segments=12){
 const positions:number[]=[],uv:number[]=[],indices:number[]=[]
 for(let row=0;row<=2;row++)for(let col=0;col<=segments;col++){
  const u=col/segments,v=row/2,x=cx+(u-.5)*width,y=cy+(v-.5)*height
  positions.push(x,y,torsoFrontZ(x,y,offset));uv.push(u,v)
  if(row<2&&col<segments){const i=row*(segments+1)+col;indices.push(i,i+1,i+segments+1,i+1,i+segments+2,i+segments+1)}
 }
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals()
 return new T.Mesh(geometry,material)
}
function vipHair(head:T.Group){
 // Smooth, dense black hair sweeps over the crown into a clearly raised bun.
 const group=new T.Group();group.name='vipTopknot';head.add(group)
 const base=new T.MeshLambertMaterial({color:0x101012})
 const sheen=new T.MeshLambertMaterial({color:0x151517})
 const crown=new T.Mesh(new T.SphereGeometry(1,24,16,0,Math.PI*2,0,Math.PI*.59),base)
 crown.scale.set(.153,.113,.159);crown.position.set(0,.068,-.002);group.add(crown)
 const sweep=new T.Mesh(new T.SphereGeometry(1,20,14),base)
 sweep.scale.set(.133,.086,.099);sweep.position.set(0,.103,-.078);group.add(sweep)
 const bun=new T.Mesh(new T.SphereGeometry(1,20,14),base)
 bun.scale.set(.076,.064,.075);bun.position.set(0,.194,-.139);group.add(bun)
 for(const [x,y,z,sx,sy,sz] of [
  [-.037,.192,-.158,.046,.046,.047],[.037,.192,-.158,.046,.046,.047],
  [0,.222,-.145,.048,.040,.050],[0,.166,-.168,.045,.040,.045]
 ] as const){
  const coil=new T.Mesh(new T.SphereGeometry(1,16,12),sheen)
  coil.scale.set(sx,sy,sz);coil.position.set(x,y,z);group.add(coil)
 }
}
function vipHoodie(chest:T.Group){
 // The strings, chest pocket and badge follow the rounded hoodie surface.
 const purple=0x8053b8,lightPurple=0xb481f0
 oval(0x202126,0,1.431,-.123,.145,.096,.112)
 box(0x292a30,0,1.395,-.180,.132,.075,.025)
 curvedFrontPanel(.218,.088,0,1.045,new T.MeshLambertMaterial({color:0x202126,flatShading:true}),.006)
 curvedFrontPanel(.214,.008,0,1.091,new T.MeshBasicMaterial({color:purple,side:T.DoubleSide}),.009)
 for(const side of [-1,1]){
  const x=side*.022,z=torsoFrontZ(x,1.32,.004)
  tube(purple,x,1.32,z,.004,.004,.145,side*.012)
  oval(lightPurple,x,1.241,z+.002,.006,.010,.006)
  curvedFrontPanel(.030,.052,side*.174,1.344,new T.MeshBasicMaterial({color:purple,side:T.DoubleSide}),.006,6)
  curvedFrontPanel(.009,.034,side*.174,1.344,new T.MeshBasicMaterial({color:lightPurple,side:T.DoubleSide}),.009,4)
 }
 const plate=canvas(128,48,c=>{
  c.fillStyle='#4b3512';c.fillRect(0,0,128,48)
  c.fillStyle='#c89c3b';c.fillRect(3,3,122,42)
  c.fillStyle='#f7e4a8';c.font='bold 34px monospace';c.textAlign='center';c.textBaseline='middle';c.fillText('VIP',64,25)
 })
 const badge=curvedFrontPanel(.138,.054,0,1.337,new T.MeshBasicMaterial({map:plate,transparent:true,depthWrite:false,side:T.DoubleSide}),.004,14)
 badge.name='vipNameplate';chest.add(badge)
}
const courierOrange=0xda702d,courierTrim=0x342c2b,courierAccent=0x7daca3
function courierPrint(parent:T.Group,text:string,width:number,height:number,y:number,z:number,back=false){
 const map=canvas(192,back?110:52,c=>{
  c.fillStyle='#442c27';c.fillRect(0,0,c.canvas.width,c.canvas.height)
  c.fillStyle='#fff9ed';c.font=back?'900 76px monospace':'900 34px Arial'
  c.textAlign='center';c.textBaseline='middle'
  c.fillText(text,96,c.canvas.height/2,170)
  c.fillStyle='#9dc4b7';c.fillRect(12,c.canvas.height-7,back?168:47,3)
 })
 const label=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshLambertMaterial({map}))
 label.position.set(0,y,z);label.rotation.y=back?Math.PI:0;parent.add(label)
}
function courierGear(head:T.Group,chest:T.Group){
 const shell=new T.SphereGeometry(1,12,8,0,Math.PI*2,0,Math.PI*.60).scale(.177,.159,.186)
 piece(shell,courierOrange,0,.060,-.013)
 box(0xe38a44,0,.045,.171,.252,.024,.102,0,-.12)
 box(courierTrim,0,.034,.176,.241,.011,.10)
 for(const side of [-1,1]){
  box(courierTrim,side*.138,-.054,.031,.023,.163,.024,side*-.20,-.26)
  box(courierAccent,side*.152,.074,-.068,.022,.024,.077)
 }
 box(courierTrim,0,-.124,.069,.222,.015,.022)
 flush(head)

 box(courierTrim,0,1.173,-.26,.472,.50,.29)
 box(0xbb552d,0,1.19,-.272,.438,.484,.304)
 box(courierOrange,0,1.232,-.433,.423,.385,.037)
 box(0xed8949,0,1.44,-.277,.436,.061,.32,0,-.07)
 box(courierTrim,0,1.352,-.451,.368,.021,.012)
 box(courierAccent,0,1.072,-.456,.398,.039,.013)
 for(const side of [-1,1]){
  box(courierTrim,side*.156,1.228,.200,.033,.326,.059,side*.08,-.24)
  box(0xb9c2ad,side*.151,1.286,.249,.039,.057,.015,side*.08)
  box(0xef8d4a,side*.224,1.20,-.30,.036,.246,.197)
  box(courierTrim,side*.179,1.041,-.458,.032,.056,.018)
 }
 flush(chest)
 courierPrint(chest,'LieferAli',.302,.083,1.294,.245)
 courierPrint(chest,'LA',.292,.169,1.219,-.453,true)
}
export function createAvatarHead(look:Look,guest=false,female=0,developerAvatar=false,vip=false){
 const yard=developerContent&&developerAvatar
 const head=new T.Group(),skin=skinTone(look)
 head.name='head'
 const skull=new T.SphereGeometry(1,14,12)
 const pos=skull.attributes.position
 for(let i=0;i<pos.count;i++){
 const y=pos.getY(i),z=pos.getZ(i),x=pos.getX(i)
 const nose=Math.max(0,1-Math.abs(x)*4)*Math.max(0,1-Math.abs(y+.22)*3)
 const jaw=T.MathUtils.smoothstep(-y,.27,.93)
 const cheek=Math.exp(-((y+.20)**2)/.08)
 const width=yard?.151-Math.max(0,-y-.35)*.027:.15+.006*cheek-.021*jaw
 const chin=!yard&&z>0?.015*jaw:0
 pos.setXYZ(i,x*width,y*.182,z*.156+chin+(z>0?nose*(yard?.027:.036):0))
 skull.attributes.uv.setX(i,skull.attributes.uv.getX(i)+.25)
 }
 skull.computeVertexNormals()
 const face=new T.Mesh(skull,new T.MeshLambertMaterial({map:yard?yardFace():portraitMap(look,female,true,vip)}))
 face.name='avatarFace';head.add(face)
 for(const s of [-1,1]){
  oval(skin,s*.147,-.008,.015,.022,.042,.026)
  oval(skin,s*.15,-.034,.018,.014,.019,.016)
  oval(new T.Color(skin).multiplyScalar(.7).getHex(),s*.163,-.008,.019,.007,.023,.013)
 }
 if(female){
 flush(head)
 const originalHair=new T.Group();originalHair.name='guestHair';head.add(originalHair)
 const hair=guestHairColors[female]
 oval(hair,0,.097,-.037,.157,.111,.16)
 oval(hair,0,.004,-.103,.152,.147,.079)
 for(const side of [-1,1]){
 const length=female===1||female===4?.18:female===5?.12:.08
 oval(hair,side*.132,-.018-length*.28,-.04,.046,length,.093,side*.09)
 }
 if(female===2)oval(hair,0,.087,-.174,.092,.093,.092)
 if(female===3){oval(hair,0,-.055,-.166,.074,.135,.066);oval(hair,.025,-.185,-.167,.067,.117,.06,-.2)}
 if(female===4)oval(hair,0,-.151,-.099,.147,.177,.067)
 if(female===5)oval(hair,-.071,.084,.085,.098,.064,.083,-.18)
 flush(originalHair)
 if(female!==3)for(const side of [-1,1])oval(brass,side*.153,-.044,.023,.013,.021,.012)
 }
 if(!guest){
 const hair=parseInt(lookColor(look,'hair').slice(1),16)
 switch(look.hair){
 case 1:oval(hair,0,.137,-.006,.122,.057,.123);break
 case 2:oval(hair,-.042,.125,.061,.099,.063,.102,-.26);break
 case 4:box(hair,0,.157,.025,.205,.068,.186,0,.08);break
 case 5:for(let i=0;i<8;i++){const angle=i*Math.PI/4;oval(hair,.085*Math.cos(angle),.146,.089*Math.sin(angle),.061,.06,.062)}break
 case 6:oval(hair,0,.169,.065,.124,.088,.083,-.12);break
 case 7:oval(hair,0,.158,-.014,.120,.062,.141);break
 case 8:oval(hair,0,.141,-.043,.133,.067,.135);oval(hair,0,-.013,-.156,.057,.107,.055);break
 case 9:for(const side of [-1,1]){oval(hair,side*.075,.124,.058,.086,.080,.106,side*.38);oval(hair,side*.123,.047,-.045,.049,.107,.118)}break
 }
 tube(0xf0b337,-.155,.076,.021,.005,.005,.166,-.05,-.32)
 tube(0xde6453,-.15,.157,-.006,.006,.006,.017,-.05,-.32)
 }
 if(parts.length)flush(head)
 tube(skin,0,-.16,-.028,.083,.089,.147)
 flush(head)
 if(look.glasses)fitGlasses(head,look.glasses)
 if(vip)vipHair(head)
 else if(yard)yardHair(head)
 return head
}
export function disposeAvatarModel(root:T.Object3D){
 root.removeFromParent()
 root.traverse(m=>{if(m instanceof T.Mesh){m.geometry.dispose();if(m.material!==cloth){m.material.map?.dispose();m.material.dispose()}}})
}
export function createUsta(look:Look,guest=false,female=0,courier=false,developerAvatar=false,vip=false){
 const yard=developerContent&&developerAvatar
 const skin=skinTone(look),design=outfits[look.outfit]
 const {cut}=design,pants=yard?0x282e29:guest?0x303641:design.pants
 let {shirt:red,apron,trim:edge}=design
 if(female){
 const palette=[[0x88564c,0x413033],[0x5e7184,0x343e4c],[0x7d6853,0x4c3b35],[0x496b62,0x314941],[0x79637f,0x4f4057]]
 ;[red,edge]=palette[female-1]
 }
 if(courier){red=courierOrange;edge=courierTrim}
 if(yard){red=0x202923;edge=0x15201b}
 if(vip){red=0x17181c;apron=0x1b1c21;edge=0x35363c}
 const root=new T.Group(),head=createAvatarHead(look,guest,female,yard,vip)
 const arms:T.Group[]=[],legs:T.Group[]=[],elbows:T.Group[]=[],knees:T.Group[]=[],wrists:T.Group[]=[],ankles:T.Group[]=[]
 root.name=vip?'Ali':courier?'LieferAli':guest?'Gast':'Hasan Usta'
 if(female){root.scale.set(.91,.97,.94);root.userData.female=true}
 const hips=new T.Group(),hipBody=new T.Group(),chest=new T.Group(),chestBody=new T.Group()
 hips.name="hips";chest.name="chest";hips.position.y=.90;hipBody.position.y=-.90;hips.add(hipBody);root.add(hips)
 chest.position.y=1.03;chestBody.position.y=-1.03;chest.add(chestBody);hipBody.add(chest)
 chestBody.add(head);head.position.set(0,1.622,.039)
 if(!yard){
  const waist=female?.207:.232
  tailored(red,[[.976,waist+.017,.186],[1.044,waist,.174],[1.146,waist+.009,.187],
   [1.258,.256,.204],[1.35,.265,.184],[1.399,.217,.151],[1.435,.11,.105]])
  tube(skin,0,1.466,.011,.088,.098,.132)
  for(const s of [-1,1])oval(red,s*.142,1.375,.003,.128,.05,.139,s*-.217)
  tube(edge,0,1.429,0,.112,.127,.03)
  tube(red,0,1.446,0,.106,.114,.011)
 }else oval(red,0,1.37,0,.26,.085,.189)
 if(guest){
 tube(red,0,.92,0,female?.232:.266,.25,.19)
 tube(edge,0,.85,0,.258,.262,.048)
 oval(0x252e40,0,.815,0,.246,.13,.194)
 if(female){
 box(edge,0,1.2,.226,.018,.39,.012)
 for(let j=0;j<4;j++)oval(0xc5ac86,0,1.08+j*.08,.24,.011,.011,.007)
 for(const side of [-1,1])box(edge,side*.112,1.07,.228,.11,.015,.017,side*.12)
 }else if(yard){
  flush(chestBody)
  const collar=new T.Group();collar.name='yardPoloCollar';chestBody.add(collar)
  for(const side of [-1,1]){
   const outline=new T.Shape([
    new T.Vector2(side*.018,1.432), new T.Vector2(side*.082,1.458),
    new T.Vector2(side*.153,1.417), new T.Vector2(side*.130,1.339),
    new T.Vector2(side*.038,1.381)
   ])
   const flap=new T.ExtrudeGeometry(outline,{depth:.014,bevelEnabled:false})
   const vertices=flap.attributes.position
   for(let i=0;i<vertices.count;i++)vertices.setZ(i,vertices.getZ(i)+.238+(1.38-vertices.getY(i))*.58)
   flap.computeVertexNormals()
   piece(flap,edge,0,0,0)
  }
  box(0x151e19,0,1.358,.229,.046,.109,.016)
  for(const y of [1.338,1.371])oval(0x52654d,0,y,.240,.005,.006,.003)
  flush(collar)
  chestBody.add(yardJersey())
 }else if(!courier){
 for(const s of [-1,1])tube(0xeee7d0,s*.066,1.31,.229,.007,.007,.178,s*.09,.11)
 box(edge,0,1.059,.237,.263,.096,.038)
 }
 if(vip)vipHoodie(chestBody)
 if(!yard)flush(chestBody)
 }else if(cut==='waist'||cut==='chef'){
 const bib=new T.Group(),chef=cut==='chef'
 bib.name='apronBib';chestBody.add(bib)
 for(const side of [-1,1]){
  box(edge,side*.056,1.379,.19,.081,.027,.063,side*-.53,-.25)
  if(chef)oval(edge,side*.063,1.347,.202,.009,.012,.008)
 }
 flush(chestBody)
 apronPanel(apron,1.152,.221,.401,.267,.073,-.16)
 box(apron,0,1.029,.224,.440,.064,.071)
 apronPanel(edge,1.282,.261,.37,.010,.008,0)
 for(const side of [-1,1]){
  box(apron,side*.133,1.335,.165,.040,.035,.224,0,.50)
  box(edge,side*.133,1.289,.269,.040,.030,.009)
  box(edge,side*.187,1.170,.211,.008,.221,.008)
 }
 apronPanel(edge,1.039,.264,.431,.017,.012,0)
 if(chef){
  box(edge,.105,1.214,.264,.101,.017,.012)
  box(0xc0ad87,.105,1.214,.272,.076,.006,.003)
 }else{
  box(edge,0,1.142,.265,.133,.082,.009)
  box(apron,0,1.139,.272,.120,.066,.007)
 }
 flush(bib)
 }else{
 tailored(apron,[[.986,.245,.21],[1.046,.241,.205],[1.18,.255,.221],[1.308,.264,.198]])
 apronPanel(apron,1.17,.232,.404,.287,.063,-.14)
 apronPanel(edge,1.309,.262,.375,.009,.007,0)

 box(edge,0,1.029,.285,.289,.123,.022)
 box(apron,0,1.022,.297,.276,.096,.008)
 box(brass,0,1.059,.304,.059,.011,.003)
 for(const s of [-1,1]){
 box(apron,s*.155,1.37,.152,.048,.052,.319,0,.56)
 box(brass,s*.155,1.325,.268,.062,.047,.009)
 box(apron,s*.155,1.325,.274,.047,.027,.005)
 box(edge,s*.18,.85,.24,.008,.31,.009,s*.09)
 if(cut==='crossback'||cut==='heritage')box(apron,s*.08,1.206,-.184,.042,.376,.026,s*.53,.12)
 if(cut==='vest')box(edge,s*.167,1.23,.272,.039,.159,.02,s*.35)
 if(cut==='leather')for(const y of [1.04,1.286])oval(brass,s*.18,y,.272,.013,.013,.007)
 }
 if(cut==='stripe')for(let i=-3;i<=3;i++)box(edge,i*.05,1.151,.263,.004,.279,.003)
 if(cut==='patch')box(edge,.14,1.265,.27,.078,.049,.009)
 if(cut==='hoodie'){
  oval(edge,0,1.427,-.116,.143,.086,.119)
  for(const side of [-1,1])box(edge,side*.067,1.307,.28,.009,.104,.009,side*.15)
 }
 flush(chestBody)
 const logo=canvas(144,44,c=>{
 c.textAlign='center';c.font='italic 900 25px Arial';if(look.outfit===1){c.fillStyle='#302622';c.fillRect(0,0,144,44)}c.fillStyle='#ffecc2';c.fillText('KEBAP',39,28,67)
 c.fillStyle='#ffae44';c.fillText('SHIFT',110,28,56)
 c.fillRect(6,33,133,2)
 })
 const print=new T.Mesh(new T.PlaneGeometry(.373,.114),new T.MeshBasicMaterial({map:logo,transparent:true}))
 print.position.set(0,1.22,.266);chestBody.add(print)
 }
 if(courier)courierGear(head,chestBody)
 // Separate pelvis and apron skirt, allowing independent hip movement.
 oval(pants,0,.855,-.015,.247,.165,.191)
 if(!guest){
 apronPanel(apron,.832,.225,.46,.42,.055,.12)
 // A double-stitched waistband ties at the back above the split apron.
 tube(apron,0,1.018,0,.249,.252,.051)
 box(edge,0,1.014,-.247,.111,.044,.031)
 for(const s of [-1,1]){
  box(apron,s*.047,.949,-.249,.036,.158,.012,s*.38)
  box(edge,s*.076,.881,-.249,.033,.011,.014,s*.38)
 }
 apronPanel(edge,.635,.255,.486,.009,.006,0)
 if(cut==='waist'||cut==='leather'||cut==='chef'){
  const width=cut==='leather'?.125:.16
  for(const side of [-1,1]){
   box(edge,side*.116,.841,.263,width,.123,.012)
   box(apron,side*.116,.837,.27,width-.016,.093,.012)
   box(edge,side*.116,.895,.276,width,.014,.013)
  }
 }
 if(cut==='stripe')for(let i=-4;i<=4;i++)box(edge,i*.05,.832,.258-.065*(i*.05/.23)**4,.005,.404,.005)
 if(cut==='heritage'){
  apronPanel(edge,.72,.259,.409,.025,.006,0)
  for(const side of [-1,1])box(edge,side*.206,.844,.26,.012,.386,.006)
 }
 }
 flush(hipBody)
 for(const s of [-1,1]){
 const arm=new T.Group();arms.push(arm);chestBody.add(arm);arm.position.set(.248*s,1.35,0)
 arm.rotation.z=s*.09
 oval(courier?courierTrim:red,s*.012,-.056,0,.091,.132,.104,s*.2)
 tube(courier?courierTrim:red,s*.031,-.132,0,.091,.077,.148,s*.18)
 tube(edge,s*.048,-.208,0,.091,.09,.04,s*.18)
 const longSleeve=vip||!guest&&(cut==='chef'||cut==='hoodie')
 tube(longSleeve?red:skin,s*.059,-.279,.012,.066,.054,.157,s*.12,-.17)
 oval(skin,s*.065,-.348,.027,.059,.063,.058)
 if(!longSleeve){
  tube(red,s*.05,-.231,0,.082,.08,.019,s*.18)
  tube(edge,s*.052,-.241,.002,.081,.079,.006,s*.18)
 }
 flush(arm)
 const elbow=new T.Group()
 elbow.position.set(s*.065,-.348,.027);arm.add(elbow);elbows.push(elbow)
 // The forearm widens below the elbow and narrows towards the carpal bones.
 const forearmColor=longSleeve?red:skin
 tube(forearmColor,s*.066,-.390,.046,.054,.058,.105,0,-.43)
 tube(forearmColor,s*.066,-.509,.101,.058,.035,.164,0,-.43)
 oval(skin,s*.066,-.582,.135,.039,.043,.039)
 if(!longSleeve)tube(skin,s*.066,-.566,.127,.041,.039,.037,0,-.43)
 if(longSleeve)tube(edge,s*.066,-.563,.126,.05,.049,.036,0,-.41)

 flush(elbow)
 elbow.children[0].position.copy(elbow.position).negate()
 const wrist=new T.Group();wrist.position.set(s*.001,-.235,.108);elbow.add(wrist);wrists.push(wrist)
 // Thumb and knuckles oppose one another. Keep the four fingers on a common
 // hinge so that a flat palm can close around a utensil without scaling it.
 const origin=elbow.position.clone().add(wrist.position)
 oval(skin,s*.067,-.607,.143,.036,.055,.046)
 oval(skin,s*.066,-.632,.155,.030,.037,.052)
 oval(skin,s*.041,-.610,.180,.021,.036,.023,-s*.55)
 oval(skin,s*.022,-.631,.181,.016,.026,.016,-s*.68)
 flush(wrist)
 wrist.children[0].position.copy(origin).negate()
 const knuckles=new T.Group()
 knuckles.name='knuckles'
 knuckles.position.set(0,-.066,.018);wrist.add(knuckles)
 for(let j=0;j<4;j++){
  const z=(j-1.5)*.022,len=[.042,.052,.059,.054][j]
  oval(skin,-s*.003,-len*.36,z,.012,len*.51,.011,-s*.16)
  oval(skin,-s*.008,-len*.64,z,.0125,.014,.0115)
  oval(skin,-s*.016,-len*.81,z,.012,len*.34,.011,-s*.68)
  oval(skin,-s*.005,-len*.875,z,.003,.009,.007,-s*.68)
 }
 flush(knuckles)
 knuckles.rotation.z=-s*.18
 // Keep the strap on the forearm while the palm turns around a handle.
 if(s===1&&!yard){
  tube(charcoal,.067,-.538,.112,.054,.053,.043,0,-.41)
  tube(brass,.067,-.520,.158,.033,.033,.014,0,Math.PI/2-.41)
  tube(0xe8dbc4,.067,-.516,.167,.027,.027,.006,0,Math.PI/2-.41)
  box(charcoal,.067,-.506,.167,.004,.02,.004,0,-.41)
  box(charcoal,.06,-.513,.17,.015,.004,.004)
  flush(elbow)
  const watch=elbow.children.at(-1)!
  watch.name='wristwatch';watch.position.copy(elbow.position).negate()
 }
 const leg=new T.Group();hipBody.add(leg);legs.push(leg);leg.position.set(s*.123,.9,0)
 tube(pants,0,-.196,0,.121,.092,.454)
 tube(pants,0,-.413,.003,.095,.082,.107,0,-.07)
 oval(pants,0,-.455,.01,.084,.075,.09)
 flush(leg)
 const knee=new T.Group();knee.position.set(0,-.465,0);leg.add(knee);knees.push(knee)
 const trouser=guest?0x242b33:pants
 tube(trouser,0,-.529,-.007,.085,.094,.144,0,.09)
 tube(trouser,0,-.687,-.012,.094,.072,.191,0,-.045)
 tube(trouser,0,-.761,0,.079,.084,.047)
 flush(knee)
 knee.children[0].position.copy(knee.position).negate()
 const ankle=new T.Group();ankle.position.set(0,-.33,0);knee.add(ankle);ankles.push(ankle)
 oval(0x201e20,0,-.814,.052,.095,.066,.161)
 oval(0x28272a,0,-.8,.002,.088,.069,.094)
 for(const z of [.069,.091,.113])box(0x4a4540,0,-.756-(z-.069)*.33,z,.101,.008,.01,0,-.31)
 oval(0x151415,0,-.868,.051,.098,.031,.17)
 box(0x141313,0,-.888,.036,.161,.021,.258)
 flush(ankle)
 ankle.children[0].position.copy(knee.position).add(ankle.position).negate()
 }
 const face=head.getObjectByName('avatarFace') as T.Mesh<T.BufferGeometry,T.MeshLambertMaterial>
 const baseFace=face.material.map,originalHair=head.getObjectByName('guestHair')
 let transformedFace:T.CanvasTexture|undefined,wave:T.Group|undefined
 function setYellowHair(active:boolean){
  if(!developerContent)return
  if(active&&!wave){
   transformedFace=portraitMap(look,female,false)
   wave=yardHair(head)
  }
  if(wave)wave.visible=active
  if(originalHair)originalHair.visible=!active
  face.material.map=active?transformedFace??baseFace:baseFace
 }
 function dispose(){
  setYellowHair(false);transformedFace?.dispose();disposeAvatarModel(root)
 }
 // Keep the joint references outside userData so model cloning stays serializable.
 humanJoints.set(root,{head,hips,chest,knees,ankles,elbows,wrists})
 return {root,head,hips,chest,arms,legs,elbows,knees,wrists,ankles,setYellowHair,dispose}
}
export const createYardRegular=()=>createUsta(yardLook,true,0,false,true)

function yardJersey(){
 const map=canvas(128,96,c=>{
  const base=c.createLinearGradient(0,0,0,96)
  base.addColorStop(0,'#69a352');base.addColorStop(.40,'#187d61')
  base.addColorStop(.55,'#1c2a23');base.addColorStop(1,'#476536')
  c.fillStyle=base;c.fillRect(0,0,128,96)
  c.strokeStyle='#153e31';c.lineWidth=2
  for(let row=8;row<46;row+=5)for(let face=0;face<=128;face+=64){
   c.beginPath();c.moveTo(face-32,row-12);c.lineTo(face-3,row)
   c.moveTo(face+3,row);c.lineTo(face+32,row-12);c.stroke()
  }
  c.fillStyle='#19241f';c.fillRect(62,0,4,23);c.fillRect(0,0,3,23);c.fillRect(125,0,3,23)
  let seed=917
  for(let i=0;i<950;i++){seed=seed*16807%2147483647;c.fillStyle=i%2?'#081e171e':'#f5f2d717';c.fillRect(seed%128,(seed>>8)%96,1,1)}
 })
 const shirt=new T.Mesh(new T.CylinderGeometry(.224,.267,.452,12),new T.MeshLambertMaterial({map,flatShading:true}))
 shirt.name='yardPolo';shirt.position.y=1.205
 return shirt
}
function yardHair(head:T.Group){
 const hair=new T.Group()
 hair.name='slickBlondWave';head.add(hair)
 const base=new T.Mesh(new T.SphereGeometry(1,12,8),new T.MeshPhongMaterial({
  color:0xb99151,specular:0xf5c775,shininess:54,flatShading:true
 }))
 base.position.set(0,.115,-.024);base.scale.set(.147,.104,.153);hair.add(base)
 for(let i=0;i<7;i++){
  const x=(i-3)*.035,side=Math.abs(i-3)/3
  const path=new T.CatmullRomCurve3([
   new T.Vector3(x*.88,.119,-.128),new T.Vector3(x,.181-side*.025,-.054),
   new T.Vector3(x+.015,.196-side*.033,.035),new T.Vector3(x+.026,.169-side*.029,.112),
   new T.Vector3(x+.026,.178-side*.041,.159),new T.Vector3(x+.018,.196-side*.043,.182)
  ])
  const geometry=new T.TubeGeometry(path,9,.027,6,false),positions=geometry.attributes.position
  for(let ring=0;ring<=9;ring++){
   const t=ring/9,center=path.getPointAt(t),taper=.44+.56*Math.sin(Math.PI*t*.92)
   for(let j=0;j<=6;j++){
    const index=ring*7+j
    positions.setXYZ(index,center.x+(positions.getX(index)-center.x)*taper,
     center.y+(positions.getY(index)-center.y)*taper,center.z+(positions.getZ(index)-center.z)*taper)
   }
  }
  geometry.computeVertexNormals()
  hair.add(new T.Mesh(geometry,new T.MeshPhongMaterial({
   color:[0xd9ae62,0xc49852,0xe2bb71][i%3],specular:0xffe6a3,shininess:72,flatShading:true
  })))
 }
 return hair
}

type HumanJoints=Pick<ReturnType<typeof createUsta>,'head'|'hips'|'chest'|'knees'|'ankles'|'elbows'|'wrists'>
export const humanJoints=new WeakMap<T.Object3D,HumanJoints>()
