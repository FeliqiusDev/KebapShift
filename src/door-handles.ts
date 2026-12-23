import * as T from 'three'
import {box,group} from './art'

const handles:{pivot:T.Group,direction:number,open:()=>boolean,wasOpen:boolean,time:number,startAngle:number}[]=[]

export function attachLever(leaf:T.Group,x:number,y:number,z:number,direction:number,color:string,open:()=>boolean){
 const pivot=new T.Group()
 pivot.name='doorLever'
 group(pivot)
 box(direction*.068,0,0,.172,.037,.041,color)
 group(null)
 leaf.add(pivot)
 pivot.position.set(x,y,z)
 handles.push({pivot,direction,open,wasOpen:open(),time:1,startAngle:0})
}

export function doorHandleFrame(dt:number){
 for(const handle of handles){
  const open=handle.open()
  if(open!==handle.wasOpen){
   handle.startAngle=handle.pivot.rotation.z
   handle.time=0
  }
  handle.wasOpen=open
  handle.time=Math.min(1,handle.time+dt)
  const down=T.MathUtils.smoothstep(handle.time,0,.105)
  const up=T.MathUtils.smoothstep(handle.time,.16,.34)
  handle.pivot.rotation.z=T.MathUtils.lerp(handle.startAngle,-handle.direction*.53,down)*(1-up)
 }
}
