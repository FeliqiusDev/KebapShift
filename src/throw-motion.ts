import * as T from 'three'
type LookSample={time:number;yaw:number;pitch:number}
const samples:LookSample[]=[]
const windowMs=110
function trim(now:number){while(samples.length&&now-samples[0].time>windowMs)samples.shift()}
export function recordThrowLook(yaw:number,pitch:number,now=performance.now()){
 if(!Number.isFinite(yaw)||!Number.isFinite(pitch)||!Number.isFinite(now))return
 trim(now);samples.push({time:now,yaw,pitch})
 if(samples.length>128)samples.shift()
}
export function resetThrowMotion(){samples.length=0}
export function lookThrowMomentum(rotation:T.Quaternion,now=performance.now()){
 trim(now)
 const angular=new T.Vector3(),velocity=new T.Vector3()
 if(!samples.length)return {angular,velocity}
 let yaw=0,pitch=0
 for(const sample of samples){yaw+=sample.yaw;pitch+=sample.pitch}
 const elapsed=Math.max(1/120,(now-samples[0].time+16)/1000)
 // Pitch rotates around the camera's right axis, yaw around world up.
 angular.set(pitch/elapsed,0,0).applyQuaternion(rotation)
 angular.y+=yaw/elapsed
 angular.clampLength(0,20)
 // The hand sweeps an arc in front of the camera during the flick.
 const lever=new T.Vector3(.13,-.14,-.38).applyQuaternion(rotation)
 velocity.crossVectors(angular,lever).clampLength(0,3.8)
 return {angular,velocity}
}
