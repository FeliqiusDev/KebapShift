import * as T from 'three'
import {wholeVegetable,vegetablePortion} from './vegetable-models'
import {mixer} from './rules'

// Positive X is the left edge as seen from the kitchen aisle.
export const mixerModel=new T.Group()
const rotor=new T.Group(),contents=new T.Group(),boardPortions=new T.Group()
const graphite='#202325',steel='#bfc5c6'
let pulp:T.Mesh
const tint=new T.MeshLambertMaterial({transparent:true,opacity:.35,depthWrite:false})
const colors=['#dc4432','#84b759','#ead1de','#90416c','#569647','#ffc332'].map(c=>new T.Color(c))
function part(geometry:T.BufferGeometry,color:string|T.Material,x:number,y:number,z:number,parent=mixerModel){
 const mesh=new T.Mesh(geometry,typeof color==='string'?new T.MeshPhongMaterial({color,shininess:42}):color)
 mesh.position.set(x,y,z);parent.add(mesh)
 return mesh
}
function drum(y:number,top:number,bottom:number,height:number,color:string|T.Material){
 return part(new T.CylinderGeometry(top,bottom,height,20),color,0,y,0)
}
function bar(x:number,y:number,z:number,w:number,h:number,d:number,color:string){
 return part(new T.BoxGeometry(w,h,d),color,x,y,z)
}
export function buildMixer(){
 mixerModel.position.set(.54,1.003,3.056)
 drum(.017,.107,.099,.034,'#111314')
 drum(.112,.09,.112,.166,graphite)
 drum(.204,.088,.094,.049,steel)
 drum(.235,.083,.086,.016,'#17191b')
 for(const [z,r,color] of [[-.101,.047,steel],[-.111,.039,'#353739'],[-.119,.032,'#a7adaf']] as const){
  part(new T.CylinderGeometry(r,r,.017,24),color,0,.115,z).rotation.x=Math.PI/2
 }
 bar(0,.136,-.129,.005,.017,.004,'#ffffff')
 for(let i=-4;i<=4;i++){
  const a=i*.47
  bar(.055*Math.sin(a),.115+.055*Math.cos(a),-.104,.003,.008,.004,steel).rotation.z=-a
 }
 const glass=new T.MeshPhongMaterial({color:'#c5e1e4',transparent:true,opacity:.18,depthWrite:false,side:T.DoubleSide})
 drum(.377,.101,.076,.27,glass).renderOrder=3
 for(const sign of [-1,1]){
  const rail=bar(sign*.063,.38,-.068,.005,.244,.004,'#d7e8e7')
  rail.rotation.z=-sign*.06
  bar(.117,.38+sign*.092,0,.066,.021,.029,graphite)
 }
 bar(.147,.38,0,.022,.20,.03,graphite)
 drum(.52,.105,.106,.031,graphite)
 drum(.543,.05,.058,.018,'#41494b')
 drum(.554,.04,.04,.006,steel)
 rotor.position.y=.274
 mixerModel.add(rotor,contents,boardPortions)
 part(new T.CylinderGeometry(.013,.018,.036,10),graphite,0,0,0,rotor)
 for(let i=0;i<4;i++){
  const angle=i*Math.PI/2
  const blade=part(new T.BoxGeometry(.061,.007,.018),i%2?steel:'#fafbfe',.036*Math.cos(angle),0,-.036*Math.sin(angle),rotor)
  blade.rotation.set(0,angle,i%2?.28:-.12,'YXZ')
 }
 // Recess the outlet into the motor housing and seat the channel in its collar.
 bar(-.095,.148,0,.044,.069,.136,graphite)
 bar(-.118,.148,0,.005,.046,.107,'#0e1113')
 const chute=new T.Group()
 chute.position.set(-.101,.129,0)
 chute.rotation.z=.59
 mixerModel.add(chute)
 part(new T.BoxGeometry(.143,.009,.112),steel,-.0715,0,0,chute)
 for(const side of [-1,1]){
  part(new T.BoxGeometry(.143,.029,.008),steel,-.0715,.011,side*.054,chute)
 }
 pulp=drum(.31,.074,.071,.061,tint)
 pulp.visible=false
}
const pieces=Array.from({length:mixer.capacity},()=>new T.Group())
let lastInput='',lastOutput=''
export function animateMixer(input:number[],output:number[],dt:number,running:boolean){
 const key=input.join(','),ready=output.join(',')
 if(!running&&key===lastInput&&ready===lastOutput)return
 if(key!==lastInput){
  lastInput=key
  contents.clear()
  tint.color.setRGB(0,0,0)
  input.forEach((type,i)=>{
   tint.color.add(colors[type])
   const batch=pieces[i]
   batch.clear()
   for(let j=0;j<3;j++){
    const piece=wholeVegetable(type)
    piece.scale.setScalar(type===4?.17:.32)
    piece.position.set(.035,-.017,0)
    piece.rotation.z=j*.83
    piece.rotation.y=i*1.35
    const pivot=new T.Group()
    pivot.add(piece)
    batch.add(pivot)
   }
   contents.add(batch)
  })
  if(input.length)tint.color.multiplyScalar(1/input.length)
  pulp.visible=!!input.length
  pulp.scale.y=input.length
  pulp.position.y=.294+.0305*input.length
 }
 if(running){
  rotor.rotation.y+=dt*28
  contents.rotation.y+=dt*8
 }
 contents.children.forEach((batch,i)=>batch.children.forEach((piece,j)=>{
  const phase=contents.rotation.y+i*2.094+j*2.094
  piece.rotation.y=i*.72+j*2.094
  piece.position.y=.342+i*.033+.034*Math.sin(phase*1.5)
  if(running)piece.children[0].rotation.x+=dt*(5+i+j)
 }))
 if(ready!==lastOutput){
  lastOutput=ready;boardPortions.clear()
  output.forEach((type,i)=>{
   const pile=vegetablePortion(type)
   pile.position.set(-.219-i*.15,.002,0)
   pile.scale.setScalar(.62)
   boardPortions.add(pile)
  })
 }
}
