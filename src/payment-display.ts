import * as T from 'three'
import {canvas} from './art'
import {mains} from './electricity'

const width=144,height=200,duration=2.1,feedbackDuration=5
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
const texture=canvas(width,height,()=>{})
const ink=texture.image.getContext('2d') as CanvasRenderingContext2D
export const paymentScreen=new T.MeshBasicMaterial({map:texture})
type OrderFeedback={index:number;lines:string[]}
let outcome:{id:number;accepted:boolean;feedback?:OrderFeedback}|null=null
let serial=0,age=duration,lastFrame=''
const receiptLength=.148,receiptWidth=.094
let receipt:T.Mesh<T.PlaneGeometry,T.MeshLambertMaterial>|undefined

export function mountPaymentReceipt(face:T.Group,y:number,z:number){
 const print=canvas(96,152,c=>{
  c.fillStyle='#eee6d4';c.fillRect(0,0,96,152)
  c.fillStyle='#3c3b33';c.font='bold 17px monospace';c.textAlign='center'
  c.fillText('KS',48,22)
  c.fillRect(12,31,72,2)
  for(let i=0;i<5;i++){
   c.fillRect(12,44+i*11,21+i%3*9,2)
   c.fillRect(70,44+i*11,14,2)
  }
  for(let i=0;i<22;i++)c.fillRect(16+i*3,116,1+i%2,16)
 })
 const paper=new T.Mesh(new T.PlaneGeometry(receiptWidth,receiptLength,1,12),
  new T.MeshLambertMaterial({map:print,side:T.DoubleSide,transparent:true,depthWrite:false}))
 paper.position.set(0,y,z)
 paper.name='paymentReceipt';paper.visible=false;paper.frustumCulled=false
 face.add(paper);receipt=paper
}

function updateReceipt(accepted:boolean,animated:boolean){
 const paper=receipt
 if(!paper)return
 paper.visible=accepted&&age>.12
 if(!paper.visible)return
 const length=receiptLength*(animated?T.MathUtils.smoothstep(age,.12,.76):1)
 const {position,uv}=paper.geometry.attributes
 for(let i=0;i<position.count;i++){
  const along=(1-Math.floor(i/2)/12)*length
  const t=along/receiptLength
  position.setXYZ(i,position.getX(i),along*.92,along*(.95-.64*t))
  uv.setY(i,1-(length-along)/receiptLength)
 }
 position.needsUpdate=uv.needsUpdate=true
 paper.geometry.computeVertexNormals()
 paper.material.opacity=animated?1-T.MathUtils.smoothstep(age,1.58,duration):1
}

export function showPaymentResult(accepted:boolean,feedback?:OrderFeedback){
 outcome={id:++serial,accepted,feedback}
 age=0
}

export function resetPaymentDisplay(){
 outcome=null
 age=feedbackDuration
}

export const paymentResult=()=>age<duration?outcome:null
export const paymentEvent=()=>age<(outcome?.feedback?feedbackDuration:duration)?outcome:null
export const orderFeedback=(index:number)=>{
 const feedback=paymentEvent()?.feedback
 return feedback?.index===index?feedback.lines:[]
}

export function mirrorPaymentResult(result:ReturnType<typeof paymentEvent>){
 if(result&&Number.isSafeInteger(result.id)&&typeof result.accepted==='boolean'&&outcome?.id!==result.id){
  const {id,accepted,feedback}=result
  const validFeedback=feedback&&Number.isSafeInteger(feedback.index)&&Array.isArray(feedback.lines)
  outcome={id,accepted,feedback:validFeedback?{
   index:feedback.index,lines:feedback.lines.slice(0,8).filter(line=>typeof line==='string').map(line=>line.slice(0,300))
  }:undefined}
  age=0
 }
}

export function updatePaymentDisplay(dt:number){
 age=Math.min(feedbackDuration,age+dt)
 const powered=mains(),result=powered?paymentResult():null
 const animated=!reducedMotion.matches
 const frame=result&&animated?Math.min(21,Math.floor(age*30)):0
 updateReceipt(result?.accepted===true,animated)
 const key=[powered,result?.id,animated,frame].join('|')
 if(key===lastFrame)return
 lastFrame=key
 ink.fillStyle=powered?'#10242a':'#101416'
 ink.fillRect(0,0,width,height)
 if(powered){
  ink.fillStyle='#2e555d';ink.fillRect(12,48,120,2)
  ink.fillStyle='#4a7476';ink.fillRect(58,182,28,2)
 }
 if(result){
  const c=ink
  const t=frame/30,pulse=animated?Math.max(0,1-t/.58):0
  const color=result.accepted?'#8cffb3':'#ff7772'
  c.save()
  c.translate(72,114)
  c.fillStyle=color;c.globalAlpha=.08+pulse*.17
  c.fillRect(-53,-52,106,104)
  c.globalAlpha=1
  c.scale(1+pulse*.21,1+pulse*.21)
  c.strokeStyle=color;c.lineWidth=7;c.lineCap='square';c.lineJoin='miter'
  c.beginPath()
  if(result.accepted){c.moveTo(-20,0);c.lineTo(-6,13);c.lineTo(22,-17)}
  else{c.moveTo(-15,-15);c.lineTo(15,15);c.moveTo(15,-15);c.lineTo(-15,15)}
  c.stroke()
  c.restore()
  if(animated&&t<.67){
   c.save();c.translate(72,114);c.strokeStyle=color;c.lineWidth=2
   c.globalAlpha=(1-t/.67)*.85
   const reach=28+t*43
   c.strokeRect(-reach,-reach,2*reach,2*reach)
   c.fillStyle=color
   for(const direction of [-1,1]){
    c.fillRect(direction*(reach+6)-2,-2,4,4)
    c.fillRect(-2,direction*(reach+6)-2,4,4)
   }
   c.restore()
  }
 }
 texture.needsUpdate=true
}
