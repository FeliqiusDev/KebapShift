import * as T from 'three'
import {scene} from './art'
import {actionArm,poseActionArm} from './held-arm'

const arm=actionArm(0),rig=new T.Group()
rig.name='breakerArm'
rig.visible=false
rig.add(arm.upper,arm.lower,arm.hand)
scene.add(rig)

const right=new T.Vector3(),forward=new T.Vector3(),grab=new T.Vector3(),rest=new T.Vector3(),palm=new T.Vector3()
const reachEnd=.18,flipEnd=.32,duration=.55
let action:{lever:T.Group;before:number;after:number;time:number;commit:()=>void}|undefined

export const breakerAngle=(on:boolean)=>on?.98:-.98
export const breakerFlipActive=(lever?:T.Group)=>!!action&&(!lever||action.lever===lever)

export function beginBreakerFlip(lever:T.Group,on:boolean,commit:()=>void){
 action={lever,before:lever.rotation.z,after:breakerAngle(on),time:0,commit}
}

export function cancelBreakerFlip(){
 action=undefined
 rig.visible=false
}

export function breakerFlipFrame(dt:number,cam:T.Camera){
 if(!action)return
 const {lever,before,after,commit,time}=action
 const elapsed=action.time=Math.min(duration,time+dt)
 const flip=T.MathUtils.smoothstep(elapsed,reachEnd,flipEnd)
 lever.rotation.z=T.MathUtils.lerp(before,after,flip)
 if(time<flipEnd&&elapsed>=flipEnd)commit()
 if(elapsed>=duration){cancelBreakerFlip();return}

 right.set(1,0,0).applyQuaternion(cam.quaternion)
 cam.getWorldDirection(forward)
 rest.copy(cam.position).addScaledVector(right,.25).addScaledVector(forward,.30)
 rest.y-=.53
 lever.localToWorld(grab.set(.088,0,0))
 grab.x+=.025
 const reach=T.MathUtils.smoothstep(elapsed,0,reachEnd)*(1-T.MathUtils.smoothstep(elapsed,.36,duration))
 palm.copy(rest).lerp(grab,reach)
 rig.visible=true
 poseActionArm(arm,cam.position,right,palm,.18+.67*reach,.26,-.32+flip*.58)
}
