import * as T from 'three'
import {canvas} from './art'

export const flatbreadRadius=.148
const slices=48
export function flatbreadRim(angle:number){
 return flatbreadRadius*(1+.022*Math.sin(3*angle+.7)+.012*Math.cos(7*angle-.4)+.007*Math.sin(11*angle))
}
export function crustHeight(x:number,z:number,whole:boolean){
 const distance=Math.hypot(x,z)/flatbreadRim(Math.atan2(z,x))
 const crown=Math.max(0,1-distance*distance)
 const bubbles=crown*(.0011*Math.sin(x*63+z*24)*Math.cos(z*56-x*10)+.00065*Math.sin(x*118-z*37))
 return (whole?.013:.006)+(whole?.013:.008)*crown+bubbles
}
const crustMap=canvas(128,128,c=>{
 const gradient=c.createRadialGradient(57,54,10,64,64,63)
 gradient.addColorStop(0,'#fff5dc');gradient.addColorStop(.72,'#efe0c2');gradient.addColorStop(1,'#c6a785')
 c.fillStyle=gradient;c.fillRect(0,0,128,128)
 let seed=7831
 const random=()=>{seed=(seed*16807)%2147483647;return seed/2147483647}
 for(let i=0;i<38;i++){
  const x=6+random()*116,y=6+random()*116,r=1.2+random()*5,spot=c.createRadialGradient(x,y,0,x,y,r)
  spot.addColorStop(0,i%5===0?'#693712':'#ab7547')
  spot.addColorStop(.55,i%5===0?'#99552a72':'#ae77483d');spot.addColorStop(1,'#a8794e00')
  c.fillStyle=spot;c.fillRect(x-r,y-r,r*2,r*2)
 }
 for(let i=0;i<560;i++){
  c.fillStyle=i%4?'#6e3b1a3f':'#fffef1b3'
  c.fillRect(random()*128,random()*128,i%3+1,i%4?1:2)
 }
})

function flatbreadGeometry(whole:boolean){
 const floor=whole?-.027:-.0125
 const rings=[
  {radius:.72,y:()=>floor+.001,color:.84},
  {radius:.91,y:()=>floor,color:.86},
  {radius:1,y:()=>floor+.009,color:.78},
  {radius:1,y:(x:number,z:number)=>crustHeight(x,z,whole)-.006,color:.84},
  {radius:.94,y:(x:number,z:number)=>crustHeight(x,z,whole),color:.93},
  {radius:.73,y:(x:number,z:number)=>crustHeight(x,z,whole),color:1},
  {radius:.45,y:(x:number,z:number)=>crustHeight(x,z,whole),color:1},
  {radius:.20,y:(x:number,z:number)=>crustHeight(x,z,whole),color:1}
 ]
 const points:number[]=[],uv:number[]=[],colors:number[]=[],indices:number[]=[]
 function vertex(x:number,y:number,z:number,shade:number){
  points.push(x,y,z);uv.push(.5+x/.315,.5+z/.315);colors.push(shade,shade,shade)
 }
 for(const {radius,y,color} of rings)for(let i=0;i<slices;i++){
  const angle=i*2*Math.PI/slices,r=flatbreadRim(angle)*radius,x=r*Math.cos(angle),z=r*Math.sin(angle)
  vertex(x,y(x,z),z,color)
 }
 const bottom=points.length/3,top=bottom+1
 vertex(0,floor+.001,0,.84);vertex(0,crustHeight(0,0,whole),0,1)
 for(let i=0;i<slices;i++){
  const next=(i+1)%slices
  for(let row=0;row<rings.length-1;row++){
   const a=row*slices+i,b=row*slices+next
   indices.push(a,a+slices,b,b,a+slices,b+slices)
  }
  indices.push(bottom,i,next)
  const last=(rings.length-1)*slices
  indices.push(top,last+next,last+i)
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geometry.setIndex(indices);geometry.computeVertexNormals()
 return geometry
}
const wholeShape=flatbreadGeometry(true),halfShape=flatbreadGeometry(false)
const raw=new T.MeshLambertMaterial({color:'#e4b675',map:crustMap,vertexColors:true})
const baked=raw.clone();baked.color.set('#cf914c')
export function flatbread(whole:boolean){
 return new T.Mesh(whole?wholeShape:halfShape,whole?raw:baked)
}

export function flatbreadMarks(whole:boolean){
 const points:number[]=[],colors:number[]=[]
 for(let row=-3;row<=3;row++){
  const z=row*.035,r=.138
  const edge=Math.sqrt(r*r-z*z)*(.94+.05*Math.sin(row*17))
  for(let i=0;i<24;i++){
   const left=-edge+i*edge/12,right=left+edge/12
   const shade=.55+.4*Math.abs(Math.sin(i*1.41+row*2.35))
   const color=new T.Color('#824621').multiplyScalar(shade)
   for(const [x,side] of [[left,-1],[left,1],[right,-1],[right,-1],[left,1],[right,1]]){
    const depth=z+side*.0035+.0012*Math.sin(x*43+row)
    points.push(x,crustHeight(x,depth,whole)+.0014,depth)
    colors.push(color.r,color.g,color.b)
   }
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geometry.computeVertexNormals()
 return new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true}))
}
