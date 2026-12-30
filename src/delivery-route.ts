import * as T from 'three'
import {deliveryX,deliveryZ} from './world'
import {driveway} from './layout'

const route=(points:number[][])=>new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)))

export const accessX=driveway.x
const radius=2.4,straight=deliveryX-accessX-radius
const turnEnd=deliveryZ+radius
export const deliveryInbound=route([[45,-15.35],[-7,-15.35],[-10,-15.35],[-13,-13],[-13,-7],[-13,8],[-11,12.6],[-8,13.1],[deliveryX,deliveryZ]])
export const deliveryExitRoad=route([[accessX,turnEnd],[accessX,10],[accessX,-7],[-11.8,-10.7],[-8,-12.65],[3,-12.65],[45,-12.65]])

function reverseDistance(){return straight+radius*Math.PI/2}
export const deliveryReverse={
 getLength:reverseDistance,
 getPointAt(u:number,out:T.Vector3){
  const distance=u*reverseDistance()
  const angle=Math.max(0,distance-straight)/radius
  return out.set(deliveryX-Math.min(distance,straight)-radius*Math.sin(angle),0,deliveryZ+radius*(1-Math.cos(angle)))
 },
 getTangentAt(u:number,out:T.Vector3){
  const angle=Math.max(0,u*reverseDistance()-straight)/radius
  return out.set(-Math.cos(angle),0,Math.sin(angle))
 }
}
