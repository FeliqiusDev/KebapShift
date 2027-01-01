import * as T from 'three'
import {meatPortion} from './dish-filling'

export function durumBread(){
 const geometry=new T.CylinderGeometry(.185,.185,.006,40,1,false)
 const positions=geometry.attributes.position
 for(let i=0;i<positions.count;i++){
  const angle=Math.atan2(positions.getZ(i),positions.getX(i))
  const radius=1+.016*Math.sin(5*angle)+.01*Math.cos(9*angle)
  positions.setXYZ(i,positions.getX(i)*radius,positions.getY(i)+.0015*Math.sin(6*angle),positions.getZ(i)*radius)
 }
 geometry.computeVertexNormals()
 const surface=document.createElement('canvas')
 surface.width=surface.height=128
 const ctx=surface.getContext('2d')!
 ctx.fillStyle='#efcf94'
 ctx.fillRect(0,0,128,128)
 let seed=42
 const random=()=> (seed=seed*16807%2147483647)/2147483647
 for(let i=0;i<380;i++){
  const size=i<65?2+random()*4:.8
  const x=random()*128,y=random()*128
  ctx.fillStyle=i%3?'#ae622c66':'#fff0bd99'
  ctx.beginPath()
  ctx.ellipse(x,y,size,size*.68,random()*3,0,Math.PI*2)
  ctx.fill()
  if(i<65){
   ctx.fillStyle='#93482088'
   ctx.fillRect(x-1,y-1,size*.7,2)
  }
 }
 const map=new T.CanvasTexture(surface)
 map.colorSpace=T.SRGBColorSpace
 map.magFilter=T.NearestFilter
 return new T.Mesh(geometry,new T.MeshLambertMaterial({map}))
}

export const durumHeight=.083
const radius=.059,halfLength=.155
const along=12,across=32
const fullTurn=2*Math.PI
const clamp=T.MathUtils.clamp
const mix=T.MathUtils.lerp

function sheetGeometry(){
 // Local X runs along the filling. The other axis follows the rolling edge.
 return new T.PlaneGeometry(1,1,across,along)
}
function updateSheet(mesh:T.Mesh<T.BufferGeometry>,point:(u:number,v:number,out:T.Vector3)=>T.Vector3){
 const data=mesh.geometry.attributes.position
 const out=new T.Vector3()
 for(let row=0;row<=along;row++)for(let col=0;col<=across;col++){
  point(col/across,row/along,out)
  data.setXYZ(row*(across+1)+col,out.x,out.y,out.z)
 }
 data.needsUpdate=true
 mesh.geometry.computeVertexNormals()
}
function rollRadius(x:number,angle:number){
 return radius+.0011*Math.sin(3*angle+x*36)+.0007*Math.cos(angle*7-x*19)
}
export function durumBreadPoint(u:number,v:number,tuck:number,curl:number,out=new T.Vector3()){
 const originalX=(v-.5)*.367
 const edge=.183*Math.sqrt(Math.max(0,1-(originalX/.185)**2))
 const end=T.MathUtils.smoothstep(Math.abs(originalX),.102,.184)
 const endTuck=originalX<0?tuck:T.MathUtils.smoothstep(tuck,.20,1)
 const tuckedX=originalX-Math.sign(originalX)*.029*end*endTuck
 const x=mix(tuckedX,(v-.5)*2*halfLength,curl)
 const angle=(curl-u)*(fullTurn+.42)
 const overlap=.0024*(1-T.MathUtils.smoothstep(u,0,.085))*T.MathUtils.smoothstep(curl,.74,1)
 const r=rollRadius(x,angle)+overlap
 const width=mix(edge*2,r*(fullTurn+.42),curl)
 const contact=mix(edge,0,T.MathUtils.smoothstep(curl,0,1))
 const foldedHeight=Math.sin(end*1.57)*.064*endTuck*(1-curl)
 const aboveSheet=.027-durumHeight
 const foot=mix(aboveSheet,-r,curl)
 const y=foot+foldedHeight+(u<=curl?r*(1-Math.cos(angle)):0)
 const z=contact+(u<=curl?r*Math.sin(angle):(curl-u)*width)
 return out.set(x,y,z)
}
export function poseDurumBread(mesh:T.Mesh<T.BufferGeometry>,tuck:number,curl:number){
 updateSheet(mesh,(u,v,out)=>durumBreadPoint(u,v,tuck,curl,out))
}
const paperSweep=fullTurn+.62
const paperBack=-.171,paperFront=.058
const heelSegments=64,heelRows=8
function paperPoint(u:number,v:number,wrap:number,slide:number,out:T.Vector3){
 const angle=(wrap-u)*paperSweep
 const ends=Math.pow(Math.abs(v-.5)*2,3)
 const x=mix(paperBack,paperFront,v)+.0023*Math.sin(u*fullTurn*2)*ends
 const overlap=.0022*(1-T.MathUtils.smoothstep(u,0,.09))*T.MathUtils.smoothstep(wrap,.80,1)
 // Keep paper outside the flatbread, including the seam and the underside.
 const r=rollRadius(clamp(x,-halfLength,halfLength),Math.max(0,angle))+.005+overlap
 const contact=.24*(1-slide)
 const crease=.0013*Math.sin(u*27+v*15)*ends
 return out.set(x,
  angle>=0?-(r+crease)*Math.cos(angle):-r+crease,
  contact+(angle>=0?(r+crease)*Math.sin(angle):angle*r))
}
export function poseDurumPaper(mesh:T.Mesh<T.BufferGeometry>,wrap:number,slide:number){
 updateSheet(mesh,(u,v,out)=>paperPoint(u,v,wrap,slide,out))
}
export const durumPaperGrip=(u:number,v:number,wrap:number,slide:number)=>paperPoint(u,v,wrap,slide,new T.Vector3())
function paperHeelGeometry(){
 const geometry=new T.PlaneGeometry(1,1,heelSegments,heelRows)
 const uv=geometry.attributes.uv
 const color=new Float32Array(uv.count*3)
 for(let row=0;row<=heelRows;row++)for(let col=0;col<=heelSegments;col++){
  const angle=col/heelSegments*fullTurn
  const shade=row===0?1:.93+.06*Math.cos(angle*4)-.12*Math.pow(Math.sin(angle*2),8)
  color.fill(shade,(row*(heelSegments+1)+col)*3,(row*(heelSegments+1)+col)*3+3)
 }
 geometry.setAttribute('color',new T.BufferAttribute(color,3))
 // Use an unprinted corner of the same sheet for the folded bottom.
 for(let i=0;i<uv.count;i++)uv.setXY(i,.025+.075*uv.getX(i),.025+.075*uv.getY(i))
 return geometry
}
export function poseDurumHeel(mesh:T.Mesh<T.BufferGeometry>,fold:number,wrap=1,slide=1){
 const data=mesh.geometry.attributes.position
 const rim=new T.Vector3()
 for(let row=0;row<=heelRows;row++)for(let col=0;col<=heelSegments;col++){
  const depth=row/heelRows,angle=col/heelSegments*fullTurn
  paperPoint(1-angle/paperSweep,0,wrap,slide,rim)
  // Pinch the sides first, then crease the lower and upper flaps across the end.
  const delay=.37*Math.pow(Math.cos(angle),2)+(1-Math.cos(angle))*.095
  const turn=T.MathUtils.smoothstep(fold,delay,delay+.44)*Math.PI/2
  const length=depth*(radius+.009)
  const inset=length*Math.sin(turn)
  const pleat=Math.pow(Math.sin(2*angle),8)*Math.sin(depth*Math.PI)
  const x=mix(rim.x,paperBack,depth*Math.sin(turn))-length*Math.cos(turn)
           -(.002+delay*.012)*depth*Math.sin(turn)-.005*pleat*Math.sin(turn)
  const scale=Math.max(0,1-inset/Math.hypot(rim.y,rim.z))
  data.setXYZ(row*(heelSegments+1)+col,x,rim.y*scale,rim.z*scale)
 }
 data.needsUpdate=true
 mesh.geometry.computeVertexNormals()
}
export function durumHeelGrip(fold:number){
 return new T.Vector3(paperBack-.068*Math.cos(fold*1.57),.048*(1-fold)+.006,.032*Math.sin(fullTurn*fold))
}

let paperMaterial:T.MeshLambertMaterial|undefined
function sleeveMaterial(){
 if(paperMaterial)return paperMaterial
 const surface=document.createElement('canvas')
 surface.width=256;surface.height=144
 const ctx=surface.getContext('2d')!
 ctx.fillStyle='#f6e5c4';ctx.fillRect(0,0,256,144)
 ctx.fillStyle='#e3cda9'
 for(let i=0;i<620;i++)ctx.fillRect((i*73)%256,(i*i*31+17*i)%144,1,1)
 // U follows the circumference, V the length. Lay the wordmark along the roll.
 ctx.save();ctx.translate(162,75);ctx.rotate(-Math.PI/2);ctx.scale(-1,1)
 ctx.fillStyle='#9b3525';ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.font='900 16px Arial';ctx.fillText('KEBAP SHIFT',0,-2,110)
 ctx.fillRect(-53,9,106,2)
 ctx.font='bold 8px monospace';ctx.fillText('D\u00dcR\u00dcM',0,17)
 ctx.restore()
 ctx.fillStyle='#a74732'
 for(let x=28;x<236;x+=22){
  if(x>135&&x<194)continue
  for(let y=21;y<124;y+=26)ctx.fillRect(x,y,3,2)
 }
 const map=new T.CanvasTexture(surface);map.colorSpace=T.SRGBColorSpace;map.magFilter=T.LinearFilter
 paperMaterial=new T.MeshLambertMaterial({map,side:T.DoubleSide})
 return paperMaterial
}

const roughFilling=new T.MeshLambertMaterial({flatShading:true,side:T.DoubleSide})
const leafGeometry=new T.BufferGeometry()
leafGeometry.setAttribute('position',new T.Float32BufferAttribute([
 0,.004,0, -.013,0,-.013, .001,-.002,-.018, .013,.003,-.012,
 .009,0,.001, .015,.001,.012, 0,-.003,.016, -.013,.005,.008
],3))
leafGeometry.setIndex([0,1,2,0,2,3,0,3,4,0,4,5,0,5,6,0,6,7,0,7,1])
leafGeometry.computeVertexNormals()
const ingredientGeometry=[
 new T.CylinderGeometry(.019,.017,.007,7,1,false,.3,Math.PI*.83), // tomato wedges
 leafGeometry,
 new T.TorusGeometry(.012,.0027,5,10,Math.PI*1.24),
 leafGeometry,
 new T.CylinderGeometry(.011,.013,.006,8),
 null, // Meat uses the same mesh and material as the spatula.
 new T.SphereGeometry(.009,7,5),
 new T.SphereGeometry(.008,7,5),
 new T.SphereGeometry(.009,7,5),
 new T.BoxGeometry(.007,.009,.033),
 new T.SphereGeometry(.009,7,5)
]
const ingredientColors=[0xcf452d,0x709a3c,0xe3c7db,0x8e4164,0x75a04d,0x985e3b,0xf6e6c1,0xc34029,0x92a559,0xe8a832,0xe5bb35]
function durumFilling(contents:readonly number[]){
 const filling=new T.Group();filling.name='durumFilling'
 // Keep the actual recipe order while mixing pieces across the cut face.
 const parts=contents.filter(id=>id===5||ingredientGeometry[id])
 const solids=parts.filter(id=>id<6||id===9)
 if(!parts.length)return filling
 const dominant=solids.includes(5)?5:solids[0]??parts[0]
 // The recessed cut face adds depth and closes dark gaps behind overlapping pieces.
 const core=new T.Mesh(new T.CylinderGeometry(.045,.039,.271,15),new T.MeshLambertMaterial({
  color:new T.Color(ingredientColors[dominant]).multiplyScalar(.50),flatShading:true
 }))
 core.rotation.z=-Math.PI/2;core.position.x=-.009;filling.add(core)
 let seed=parts.reduce((n,id)=>(Math.imul(n,31)+id+1)>>>0,73)
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const transform=new T.Object3D(),color=new T.Color()
 let frontIndex=0
 const goldenAngle=2.39996323
 for(const id of new Set(parts)){
  const portions=parts.filter(part=>part===id).length
  const sauce=id>=6&&id!==9
  const visible=(sauce?2:Math.max(4,Math.min(11,Math.floor(28/Math.max(1,solids.length)))))*portions
  const total=visible+(sauce?2:6)*portions
  const meat=id===5?meatPortion().children[0] as T.Mesh:undefined
  const pieces=new T.InstancedMesh(meat?.geometry??ingredientGeometry[id]!,meat?.material??roughFilling,total)
  pieces.name='durumIngredient'+id
  for(let i=0;i<total;i++){
   const front=i<visible
   const angle=front?frontIndex++*goldenAngle:random()*fullTurn
   const spread=front?.010+.029*Math.sqrt(random()):.030*Math.sqrt(random())
   transform.position.set(front?.133+random()*.013:-.123+random()*.247,Math.cos(angle)*spread,Math.sin(angle)*spread)
   transform.rotation.set(random()*fullTurn,.23+random()*.6,.72+random()*.8)
   const size=.84+random()*.33
   transform.scale.set(size*(sauce?1.35:1),size*(sauce?.60:1),size)
   if(meat)transform.scale.multiply(meat.scale).multiplyScalar(.32)
   transform.updateMatrix()
   pieces.setMatrixAt(i,transform.matrix)
   const variation=.83+.24*random()
   if(!meat)pieces.setColorAt(i,color.setHex(ingredientColors[id]).multiplyScalar(variation))
  }
  filling.add(pieces)
 }
 return filling
}

export function rolledDurum(contents:readonly number[]){
 const roll=new T.Group();roll.name='durumRoll'
 const bread=durumBread()
 bread.geometry.dispose();bread.material.side=T.DoubleSide
 bread.material.color.setHex(0xf4d39e)
 const shell=new T.Mesh(sheetGeometry(),bread.material)
 shell.name='flatbreadRoll';shell.frustumCulled=false
 poseDurumBread(shell,1,1)
 const rim=new T.Mesh(new T.RingGeometry(.047,.0605,28),bread.material)
 rim.name='durumRim';rim.rotation.y=Math.PI/2;rim.position.x=halfLength-.0006
 const heel=new T.Mesh(new T.CircleGeometry(radius,24),bread.material)
 heel.name='durumHeel';heel.rotation.y=-Math.PI/2;heel.position.x=-halfLength
 const paper=new T.Mesh(sheetGeometry(),sleeveMaterial())
 paper.name='sleeve';paper.frustumCulled=false
 poseDurumPaper(paper,1,1)
 const heelMaterial=paper.material.clone();heelMaterial.vertexColors=true
 const paperHeel=new T.Mesh(paperHeelGeometry(),heelMaterial)
 paperHeel.name='durumPaperHeel';paperHeel.frustumCulled=false
 poseDurumHeel(paperHeel,1)
 roll.add(shell,rim,heel,durumFilling(contents),paper,paperHeel)
 roll.position.y=durumHeight
 roll.rotation.y=-.23
 return roll
}
