import * as T from 'three'
import {vegetableTray} from './layout'
import {canvas} from './art'

const skins=[0xcd3d27,0x699a34,0xa65782,0x672849,0x3c743d,0xf6ba28]
const raw:T.Group[]=[], cut:T.Group[]=[], portions:T.Group[]=[]
const grain=canvas(64,64,c=>{
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){
  const n=204+((x*43+y*71+x*y*13)%51)
  c.fillStyle='rgb('+n+','+n+','+n+')';c.fillRect(x,y,1,1)
 }
})
const material=(color:number,map=grain)=>new T.MeshLambertMaterial({color,map,flatShading:true,side:T.DoubleSide})
const facet=new T.IcosahedronGeometry(1,1)
function shape(target:T.Group,geo:T.BufferGeometry,mat:T.Material,x:number,y:number,z:number){
 const mesh=new T.Mesh(geo,mat)
 mesh.position.set(x,y,z);target.add(mesh)
 return mesh
}
function leaf(color:number,length:number,width:number,arch:number){
 const pts:number[]=[],uv:number[]=[],indices:number[]=[]
 for(let i=0;i<=6;i++){
  const t=i/6,r=Math.max(.07,Math.sin(t*Math.PI)**.72)*width/2
  for(let j=-1;j<=1;j++){
   pts.push(j*r,arch*Math.sin(t*Math.PI*.72)+Math.abs(j)*.006*Math.sin(i*2.9+j),length*t)
   uv.push((j+1)/2,t)
  }
  if(i)for(let j=0;j<2;j++){const a=(i-1)*3+j;indices.push(a,a+3,a+1,a+1,a+3,a+4)}
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(indices);geo.computeVertexNormals()
 const map=canvas(32,32,c=>{
  c.fillStyle='#dedede';c.fillRect(0,0,32,32)
  for(let i=0;i<80;i++){c.fillStyle=i%2?'#ffffff':'#bcbcbc';c.fillRect(i*17%32,i*23%32,2,2)}
  c.fillStyle='#fff';c.fillRect(15,0,2,32)
  for(let i=0;i<5;i++){c.fillRect(8,i*6+3,7,1);c.fillRect(17,i*6+5,7,1)}
 })
 return new T.Mesh(geo,material(color,map))
}
function whole(i:number){
 const g=new T.Group()
 const profile=[
  [[0,0],[.045,.009],[.069,.037],[.073,.075],[.061,.107],[.026,.111],[0,.105]],
  [[0,0],[.05,.014],[.068,.056],[.062,.104],[.032,.128],[0,.132]],
  [[0,0],[.038,.009],[.062,.035],[.063,.068],[.047,.096],[.016,.113],[0,.124]],
  [[0,0],[.045,.009],[.065,.033],[.075,.069],[.064,.108],[.035,.133],[0,.139]],
  [[0,0],[.027,.007],[.041,.026],[.041,.225],[.031,.252],[0,.262]],
  [[0,0],[.036,.01],[.052,.029],[.059,.091],[.056,.129],[.022,.135],[0,.125]]
 ][i]
 const body=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),16)
 const p=body.attributes.position
 for(let j=0;j<p.count;j++){
  const x=p.getX(j),y=p.getY(j),z=p.getZ(j),a=Math.atan2(z,x)
  const r=1+(i===5?.16:.044)*Math.cos(a*(i===5?4:5))+.023*Math.sin(a*7)
  p.setXYZ(j,x*r,y,z*r)
 }
 body.computeVertexNormals()
 if(i===4){
  const skin=shape(g,body,material(skins[i]),0,.045,-.13);skin.rotation.x=Math.PI/2
  for(let j=0;j<17;j++)shape(g,facet,material(j%2?0x799453:0x264f2c),.031*Math.sin(j*2.4),.072+.012*Math.abs(Math.cos(j*2.4)),(j-8)*.013).scale.set(.003,.002,.006)
 }else{
  shape(g,body,material(skins[i]),0,0,0)
  if(i===1||i===3){
   for(let j=0;j<10;j++){
    const l=leaf(i===1?[0x426e2b,0x7baa42,0xa4ba5e][j%3]:[0x581d40,0x7d305a,0x923867][j%3],.102,.083,.061)
    l.rotation.set(-.83,j*2.4,0,'YXZ');l.position.y=.036;g.add(l)
   }
  }else if(i===0){
   for(let j=0;j<5;j++){const l=leaf(0x466e35,.033,.013,.005);l.rotation.y=j*1.257;l.position.y=.109;g.add(l)}
   shape(g,new T.CylinderGeometry(.005,.009,.023,7),material(0x63813f),0,.122,0).rotation.z=.34
  }else if(i===5)shape(g,new T.CylinderGeometry(.007,.012,.032,7),material(0x57812e),0,.145,0).rotation.z=-.29
  else shape(g,new T.ConeGeometry(.017,.019,7),material(0x8e573d),0,.126,0)
 }
 return g
}
function slicedStrip(pepper:boolean){
 const g=new T.Group()
 const length=pepper?.074:.063,width=pepper?.016:.024,thickness=pepper?.006:.0038
 const positions:number[]=[],uv:number[]=[],skinFaces:number[]=[],cutFaces:number[]=[]
 const mesh=new T.BufferGeometry()
 for(let n=0;n<=6;n++){
  const t=n/6,center=pepper?.014*Math.cos((t-.5)*Math.PI):.005*Math.sin(t*7.7)
  const curl=pepper?.019*(t-.46)**2:.004*Math.sin(t*8)
  const span=width*(n===0?.73:n===6?.69:pepper?1:.86+.16*Math.sin(n*2.7))
  for(let corner=0;corner<4;corner++){
   const side=corner<2?-1:1,top=corner===1||corner===2
   positions.push(center+side*span/2,.006+curl+(top?thickness:0)+(pepper?side*.001:side*.003*Math.sin(t*6)),(t-.5)*length)
   uv.push(corner<2?0:1,t)
  }
  if(n)for(let edge=0;edge<4;edge++){
   const a=(n-1)*4+edge,b=(n-1)*4+(edge+1)%4
   const faces=edge===1?cutFaces:skinFaces
   faces.push(a,b,a+4,b,b+4,a+4)
  }
 }
 cutFaces.push(0,1,2,0,2,3,24,26,25,24,27,26)
 mesh.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 mesh.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 mesh.setIndex([...skinFaces,...cutFaces]);mesh.computeVertexNormals()
 mesh.addGroup(0,skinFaces.length,0);mesh.addGroup(skinFaces.length,cutFaces.length,1)
 // Use two broad tones to distinguish the skin from the cut face.
 const skin=new T.MeshLambertMaterial({color:pepper?0xe5a92a:0x782243,flatShading:true,side:T.DoubleSide})
 const flesh=new T.MeshLambertMaterial({color:pepper?0xffd75a:0xa94a76,flatShading:true,side:T.DoubleSide})
 g.add(new T.Mesh(mesh,[skin,flesh]))
 return g
}
function slice(i:number){
 if(i===3||i===5)return slicedStrip(i===5)
 const g=new T.Group()
 if(i===1){
  const piece=leaf(skins[i],.073,.051,.019)
  piece.position.set(0,.003,-.037);g.add(piece)
  return g
 }
 const face=canvas(48,48,c=>{
  c.fillStyle=i===0?'#d85c37':i===2?'#f6dfdf':'#b6cb80';c.fillRect(0,0,48,48)
  for(let j=0;j<140;j++){c.fillStyle=j%2?'#ffffff16':'#59240a12';c.fillRect(j*17%48,j*31%48,2,2)}
  if(i===2){
   for(let j=5;j<23;j+=4){c.beginPath();c.arc(24,24,j,0,2*Math.PI);c.strokeStyle=j%3?'#ac719a':'#d191ba';c.lineWidth=1.5;c.stroke()}
  }else{
   for(let j=0;j<5;j++){
    c.save();c.translate(24,24);c.rotate(j*Math.PI*2/5)
    c.fillStyle=i===0?'#ad321e':'#d2d997';c.beginPath();c.ellipse(0,-11,5,8,0,0,2*Math.PI);c.fill()
    for(let n=0;n<3;n++){c.fillStyle=i===0?'#f7cd77':'#f1e4b7';c.fillRect(-3+n*3,-12+n%2*4,2,3)}
    c.restore()
   }
  }
  c.strokeStyle=['#a73321','','#9a5887','','#436e36'][i];c.lineWidth=4
  c.beginPath();c.arc(24,24,22,0,Math.PI*2);c.stroke()
 })
 const r=i===0?.049:i===2?.046:.033
 const top=material(0xffffff,face)
 const mesh=new T.Mesh(new T.CylinderGeometry(r*.99,r,i===4?.011:.009,14),[material(skins[i]),top,top])
 mesh.position.y=.0055;g.add(mesh)
 return g
}
export function wholeVegetable(type:number){
 return (raw[type]??=whole(type)).clone()
}
export function cutVegetable(type:number){
 return (cut[type]??=slice(type)).clone()
}
function scattered(seed:number){
 return ()=>{
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return seed/4294967296
 }
}
export function arrangeVegetablePortion(group:T.Group,type:number,variation=0){
 const random=scattered((type+1)*9319+(variation+1)*13633)
 // Let the slices overlap along an uneven oval instead of forming rows.
 const radii=[.048,.91,.69,.83,.44,.92]
 group.children.forEach((piece,i)=>{
  const angle=i*2.39996323+random()*.83+variation*1.07
  piece.position.set(
   Math.cos(angle)*radii[i]*.095+(random()-.5)*.021,
   random()*.011,
   Math.sin(angle)*radii[i]*.063+(random()-.5)*.017
  )
  const tilt=i%3===0?.37:.23
  piece.rotation.set((random()*2-1)*tilt,random()*2*Math.PI,(random()*2-1)*tilt,'YXZ')
  piece.scale.set(.91+random()*.15,.88+random()*.19,.92+random()*.13)
 })
}
export function vegetablePortion(type:number){
 if(!portions[type]){
  const group=new T.Group()
  for(let i=0;i<6;i++)group.add(cutVegetable(type))
  arrangeVegetablePortion(group,type)
  portions[type]=group
 }
 return portions[type].clone()
}
// Each stock unit is one irregular layer. The bottom layers leave more
// of the sides visible, while the top layers spread out to the rim.
const panLayers=6
export const vegetableLayerHeight=.013
export function vegetablePan(type:number,x:number){
 const group=new T.Group()
 const piece=cutVegetable(type)
 piece.updateMatrixWorld(true)
 const bounds=new T.Box3().setFromObject(piece)
 const footprint=new T.Box3()
 const pose=new T.Object3D()
 const ribbons=type===1||type===3||type===5
 const smallSlices=type===4
 const columns=ribbons?19:smallSlices?14:11
 const rows=ribbons?9:smallSlices?7:6
 const matrices:T.Matrix4[]=[]
 const tones:number[]=[]
 const random=scattered(1621+type*7109)
 const width=.644/columns,depth=.304/rows
 for(let layer=0;layer<panLayers;layer++){
  const spread=Math.min(1,.79+layer*.072)
  const offsetX=(random()-.5)*.032*(1-spread)
  const offsetZ=(random()-.5)*.056
  for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){
   const dx=((col+.5-columns/2)+(random()-.5)*.87)*width*spread+offsetX
   const dz=((row+.5-rows/2)+(random()-.5)*.89)*depth*spread+offsetZ*(1-spread)
   const mound=Math.max(0,1-Math.hypot(dx/.33,dz/.17))
   const tilt=(.12+.40*random())*(layer===0?.7:1)
   const size=(ribbons?1.18:1.04)+random()*.24
   pose.position.set(0,0,0)
   pose.rotation.set(Math.sin(tilt*7)*tilt,random()*2*Math.PI,(random()*2-1)*tilt,'YXZ')
   pose.scale.set(size,.82+random()*.36,size*(.85+random()*.25))
   pose.updateMatrix()
   footprint.copy(bounds).applyMatrix4(pose.matrix)
   pose.position.set(
    x+T.MathUtils.clamp(dx,-.344-footprint.min.x,.344-footprint.max.x),
    vegetableTray.floor-footprint.min.y+layer*(vegetableLayerHeight+mound*.004)+random()*.007,
    vegetableTray.z+T.MathUtils.clamp(dz,-.165-footprint.min.z,.165-footprint.max.z)
   )
   pose.updateMatrix()
   matrices.push(pose.matrix.clone())
   tones.push(.79+random()*.21)
  }
 }
 for(const child of piece.children){
  if(!(child instanceof T.Mesh))continue
  const mesh=new T.InstancedMesh(child.geometry,child.material,matrices.length)
  const instance=new T.Matrix4()
  const shade=new T.Color()
  matrices.forEach((matrix,index)=>{
   mesh.setMatrixAt(index,instance.multiplyMatrices(matrix,child.matrixWorld))
   const tone=tones[index]
   mesh.setColorAt(index,shade.setRGB(tone,tone,tone))
  })
  group.add(mesh)
 }
 return group
}
