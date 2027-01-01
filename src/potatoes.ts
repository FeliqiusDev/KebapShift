import * as T from 'three'
import {canvas} from './art'

// Both faces share the heat-sealed edges. The folds fade towards the inflated centre.
function pouchShape(){
 const geometry=new T.BufferGeometry()
 const vertices:number[]=[],uv:number[]=[],indices:number[]=[]
 const open:number[]=[],empty:number[]=[]
 const cols=20,rows=24
 for(const side of [1,-1]){
  const offset=vertices.length/3
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   const u=i/cols,v=j/rows,x=2*u-1
   const body=Math.min(1,j/6,(rows-j)/6)
   const crease=Math.sin(19*x+v*15)*Math.cos(8*x-v*19)
   const swell=Math.sqrt(1-x*x)*Math.sin(Math.PI*body/2)
   const width=.081-.009*Math.sin(Math.PI*v)+.0015*crease*body
   const depth=swell*(.044+.002*crease+.002*Math.sin(13*x-6*v))
   const y=.204*v+.002*Math.sin(x*5)*v
   const lip=T.MathUtils.smoothstep(v,.69,1)
   const gap=.036*lip*(1-x*x)
   const fold=.004*body*Math.sin(16*x+v*9)
   vertices.push(x*width,y,side*depth)
   // Relative targets keep the mouth open as the lower foil collapses.
   open.push(-x*.012*lip,-.006*lip*(1-x*x),side*gap)
   empty.push(.004*x*body,0,fold-side*depth*.83)
   uv.push(side===1?u:1-u,v)
   if(i<cols&&j<rows){
    const a=offset+j*(cols+1)+i,b=a+cols+1
    if(side===1)indices.push(a,a+1,b,b,a+1,b+1)
    else indices.push(a,b,a+1,b,b+1,a+1)
   }
  }
 }
 geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geometry.morphTargetsRelative=true
 geometry.morphAttributes.position=[new T.Float32BufferAttribute(open,3),new T.Float32BufferAttribute(empty,3)]
 geometry.setIndex(indices)
 geometry.computeVertexNormals()
 return geometry
}

const logo=new Image()
export function foilReady(update:()=>void){
 if(logo.complete&&logo.naturalWidth)update()
 else logo.addEventListener('load',update,{once:true})
}

// Paint right to the edges of both UV islands, including the crimped seals.
let wrapper:T.CanvasTexture
export function friesPrint(){
 if(wrapper)return wrapper
 const map=canvas(192,240,c=>{
  c.fillStyle='#07373d';c.fillRect(0,0,192,240)
  for(let i=0;i<24;i++){
   c.fillStyle=i%2?'#105760':'#0b464e'
   c.beginPath();c.moveTo(96,90)
   for(const a of [i,i+.65])c.lineTo(96+310*Math.cos(a*Math.PI/12),90+310*Math.sin(a*Math.PI/12))
   c.fill()
  }
  for(let x=0;x<192;x++){
   const y=86+Math.round(9*Math.cos(x*.023)-x*.05)
   c.fillStyle='#ffae24';c.fillRect(x,y,1,79)
   c.fillStyle='#fff0c1';c.fillRect(x,y+4,1,71)
   c.fillStyle='#b32819';c.fillRect(x,y+79,1,82)
   c.fillStyle='#e44719';c.fillRect(x,y+83,1,46)
  }
  // Block lettering stays identical with and without installed fonts.
  const letters=[
   ['11111','10000','10000','11110','10000','10000','10000'],
   ['11110','10001','10001','11110','10100','10010','10001'],
   ['111','010','010','010','010','010','111'],
   ['11111','10000','10000','11110','10000','10000','11111'],
   ['01111','10000','10000','01110','00001','00001','11110']
  ]
  c.save()
  c.translate(96,116);c.rotate(-.11);c.transform(1,0,-.16,1,0,0)
  for(const [color,dy] of [['#f7ad32',4],['#10373a',0]] as const){
   c.fillStyle=color
   let x=-67
   for(const glyph of letters){
    glyph.forEach((row,y)=>{
     for(let i=0;i<row.length;i++)if(row[i]==='1')c.fillRect(x+i*5,y*6-21+dy,5,6)
    })
    x+=(glyph[0].length+1)*5
   }
  }
  c.restore()
  // Layers of golden fries, printed across the lower third.
  for(let n=0;n<26;n++){
   c.save()
   c.translate(96+Math.sin(7*n)*(83-2*n),211-n*2.15)
   c.rotate(Math.sin(n*2.7)*.49)
   const length=49+(n*13)%43
   c.fillStyle='#962612';c.fillRect(-length/2,0,length,16)
   c.fillStyle='#e77c12';c.fillRect(-length/2,-1,length,13)
   c.fillStyle=n%2?'#ffcd42':'#ffb428';c.fillRect(-length/2,-1,length-5,9)
   c.fillStyle='#ffef9a';c.fillRect(-length/2,0,length-7,3)
   c.fillStyle='#fff4ae';c.fillRect(length/2-5,0,5,8)
   c.restore()
  }
  for(const y of [0,231]){
   c.fillStyle=y?'#a72313':'#063137';c.fillRect(0,y,192,9)
   for(let j=1;j<9;j+=3){c.fillStyle='#ffffff38';c.fillRect(0,y+j,192,1)}
  }
 })
 map.wrapS=map.wrapT=T.ClampToEdgeWrapping
 map.anisotropy=4
 logo.addEventListener('load',()=>{
  const ctx=map.image.getContext('2d') as CanvasRenderingContext2D
  ctx.imageSmoothingEnabled=false
  ctx.drawImage(logo,181,397,882,518,29,11,134,79)
  map.needsUpdate=true
 },{once:true})
 const assets=JSON.parse(document.getElementById('posterAssets')?.textContent??'{}')
 logo.src=assets['book-logo.png']??'./posters/book-logo.png'
 wrapper=map
 return map
}
let packaging:T.Mesh<T.BufferGeometry,T.MeshLambertMaterial>
const lining=new T.MeshLambertMaterial({color:0xbba889,side:T.BackSide,flatShading:true})
export function potatoBag(){
 const bag=new T.Group()
 packaging??=new T.Mesh(pouchShape(),new T.MeshLambertMaterial({map:friesPrint(),flatShading:true}))
 const shell=packaging.clone()
 shell.name='friesFoil'
 bag.add(shell)
 return bag
}

// Only the active package needs an inside surface. Other bags share the sealed mesh.
export function openPacket(bag:T.Group){
 const shell=bag.getObjectByName('friesFoil') as T.Mesh
 const inner=new T.Mesh(shell.geometry,lining)
 inner.morphTargetInfluences=shell.morphTargetInfluences
 shell.add(inner)
 return shell.morphTargetInfluences!
}

// Octagonal edges, slightly bent centre line and browned ends, all in one mesh per fry.
function fryShape(seed:number){
 const geometry=new T.BufferGeometry()
 const vertices:number[]=[],colors:number[]=[],indices:number[]=[]
 const outline=[[-.7,-1],[.7,-1],[1,-.7],[1,.7],[.7,1],[-.7,1],[-1,.7],[-1,-.7]]
 for(let j=0;j<=12;j++){
  const t=j/12,end=j===0||j===12
  const shade=end ? .65 : .91+.085*Math.sin(4*j+seed)
  for(const [x,y] of outline){
   const radius=(end ? .79 : 1)+.055*Math.cos(j+seed)
   vertices.push(x*radius+.34*Math.sin(t*Math.PI+seed),y*radius+.28*Math.sin(t*Math.PI),t-.5)
   colors.push(shade,shade*(end?.68:1),shade*(end?.48:1))
  }
  if(j<12)for(let k=0;k<8;k++){
   const a=j*8+k,b=j*8+(k+1)%8
   indices.push(a,b,a+8,b,b+8,a+8)
  }
 }
 for(let k=1;k<7;k++)indices.push(0,k+1,k,96,96+k,97+k)
 geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geometry.setIndex(indices);geometry.computeVertexNormals()
 return geometry
}
const shapes=Array.from({length:5},(_,i)=>fryShape(i))
const golden=['#ffbb34','#ffd85b','#ffad26','#ffce46','#ffdf77']
const cooked=golden.map(color=>new T.MeshLambertMaterial({color,vertexColors:true,flatShading:true}))

// Settle each fry against the plate and earlier pieces. Try several tilts
// around its centre so an end can rest on a neighbour without floating.
function servingLayout(){
 const layout:{center:T.Vector3,pitch:number,yaw:number,length:number}[]=[]
 const samples:T.Vector3[]=[]
 for(let i=0;i<32;i++){
  const layer=Math.floor(i/8),lane=(i%8-3.5)*(.027-.002*layer)
  const length=.088+.037*(.5+.5*Math.sin(i*2.3))
  let best=Infinity,pose:typeof layout[number]|undefined
  for(let trial=0;trial<6;trial++){
   const yaw=layer*1.35+.51*Math.sin(i*9.3+trial*2)
   const offset=.048*Math.cos(i*13.4+trial)
   const x=lane*Math.cos(yaw)+offset*Math.sin(yaw)
   const z=offset*Math.cos(yaw)-lane*Math.sin(yaw)
   const support:number[]=[]
   for(let k=-6;k<=6;k++){
    const d=length*k/12,px=x+d*Math.sin(yaw),pz=z+d*Math.cos(yaw)
    let floor=.007
    for(const q of samples){
     if((px-q.x)**2+(pz-q.z)**2<.014**2)floor=Math.max(floor,q.y+.013)
    }
    support.push(floor)
   }
   for(let n=-5;n<=5;n++){
    const pitch=n*.06
    let y=0
    for(let k=-6;k<=6;k++)y=Math.max(y,support[k+6]+length*k/12*Math.sin(pitch))
    const score=y+.005*Math.abs(pitch)
    if(score<best){
     pose={center:new T.Vector3(x,y,z),pitch,yaw,length}
     best=score
    }
   }
  }
  if(!pose)throw Error('Missing fry pose')
  layout.push(pose)
  for(let k=-6;k<=6;k++){
   const d=pose.length*k/12
   samples.push(pose.center.clone().add(new T.Vector3(d*Math.sin(pose.yaw),-d*Math.sin(pose.pitch),d*Math.cos(pose.yaw))))
  }
 }
 return layout
}
export const servingLayoutData=servingLayout()
export function potatoSticks(raw=false){
 const pile=new T.Group()
 for(let i=0;i<32;i++){
  const material=raw?new T.MeshLambertMaterial({color:0xf8e0a4,vertexColors:true,flatShading:true}):cooked[i%5]
  const stick=new T.Mesh(shapes[i%5],material)
  const pose=servingLayoutData[i]
  stick.scale.set(.0065+.0009*Math.sin(i),.0064,pose.length)
  if(raw){
   stick.position.set((i%8-3.5)*.021,.012+Math.floor(i/8)*.017,Math.sin(i*7)*.048)
   stick.rotation.set(.15*Math.sin(i),.84*Math.sin(i*2),.08*Math.cos(i))
  }else{
   stick.position.copy(pose.center)
   stick.rotation.set(pose.pitch,pose.yaw,.45*Math.cos(i),'YXZ')
  }
  pile.add(stick)
 }
 return pile
}
