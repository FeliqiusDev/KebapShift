import * as T from 'three'
import {itemLocalBounds,type Item} from './inventory'
import type {createUsta} from './usta'

// Kitchen actions supply world-space joints. Share the avatar's actual meshes,
// including cuffs, watch and skin, while the full body is outside the shot.
const actionArms:{side:number,upper:T.Group,lower:T.Group,hand:T.Group}[]=[]
export function actionArm(side:number){
 const parts={side,upper:new T.Group(),lower:new T.Group(),hand:new T.Group()}
 actionArms.push(parts)
 return parts
}
export function bindActionArms(character:ReturnType<typeof createUsta>){
 for(const {side,upper,lower,hand} of actionArms){
  const elbow=character.elbows[side],wrist=character.wrists[side]
  for(const [pivot,joint,bone] of [[upper,character.arms[side],elbow],[lower,elbow,wrist]] as const){
   const model=joint.children[0].clone()
   const axis=new T.Quaternion().setFromUnitVectors(bone.position.clone().normalize(),new T.Vector3(0,-1,0))
   model.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(axis))
   const length=new T.Group()
   length.scale.y=1/bone.position.length()
   length.position.y=.5
   length.add(model)
   pivot.clear().add(length)
  }
  const fingers=wrist.children[0].clone()
  fingers.position.sub(new T.Vector3(0,-.048,.019))
  hand.clear().add(fingers)
 }
}

type Character=ReturnType<typeof createUsta>
const palmOffset=new T.Vector3(0,-.048,.019)
const supportedItems=new Set(['plate','dirtyPlate','paper','raw','toast','burnt','meal','sliced','portion'])
const handles=new Set(['knife','tool','meat','tongs','spatula','shopKey'])
const contact=new T.Vector3(),palm=new T.Vector3(),target=new T.Vector3()
const direction=new T.Vector3(),bend=new T.Vector3(),elbowPoint=new T.Vector3()
const upper=new T.Vector3(),lower=new T.Vector3(),localTarget=new T.Vector3()
const handRotation=new T.Quaternion(),inverse=new T.Quaternion(),gripRotation=new T.Quaternion()
const handAngle=new T.Euler(),rootScale=new T.Vector3()

export function heldGripPoint(item:Item,out:T.Vector3){
 const {min,max}=itemLocalBounds(item)
 const {lerp}=T.MathUtils
 if(item.bulk){
  return out.set(lerp(min.x,max.x,.80),max.y+.005,lerp(min.z,max.z,.83))
 }
 if(item.kind==='supplyBox'){
  return out.set(lerp(min.x,max.x,.88),lerp(min.y,max.y,.43),max.z)
 }
 if(item.kind==='tool'||item.kind==='meat')return out.set(.144,0,0)
 if(handles.has(item.kind)){
  return out.set(lerp(min.x,max.x,.82),lerp(min.y,max.y,.46),(min.z+max.z)*.5)
 }
 if(supportedItems.has(item.kind)){
  return out.set(lerp(min.x,max.x,.73),min.y,lerp(min.z,max.z,.72))
 }
 return out.set(lerp(min.x,max.x,.76),lerp(min.y,max.y,.43),lerp(min.z,max.z,.82))
}

// Scripted actions own the tool trajectory. Let the shoulder follow the reach
// off camera instead of clamping the carving blade back to the idle pose.
const shoulderRest=new WeakMap<T.Group,T.Vector3>()
export function resetHeldShoulder(character:Character){
 const arm=character.arms[0]
 const rest=shoulderRest.get(arm)
 if(rest)arm.position.copy(rest)
 else shoulderRest.set(arm,arm.position.clone())
}
export function poseHeldArm(character:Character,item:Item,followTool=false){
 // The character faces local +Z, so joint zero is its anatomical right arm.
 const arm=character.arms[0],elbow=character.elbows[0],wrist=character.wrists[0]
 const shoulderFrame=arm.parent!,model=item.model
 heldGripPoint(item,contact)
 model.localToWorld(contact)
 model.getWorldQuaternion(handRotation)
 const tilt=item.bulk||supportedItems.has(item.kind)?1.40:item.kind==='supplyBox'?1.04:.74
 handRotation.multiply(gripRotation.setFromEuler(handAngle.set(tilt,0,-.20)))

 // Solve the shoulder and elbow in the body's coordinates. If the camera pose
 // puts a prop out of reach, bring the prop to the hand without stretching the arm.
 character.root.getWorldScale(rootScale)
 palm.copy(palmOffset).multiply(rootScale).applyQuaternion(handRotation)
 target.copy(contact).sub(palm)
 shoulderFrame.worldToLocal(target)
 direction.copy(target).sub(arm.position)
 upper.copy(elbow.position)
 lower.copy(wrist.position)
 const a=upper.length(),b=lower.length()
 const distance=T.MathUtils.clamp(direction.length(),Math.abs(a-b)+.004,a+b-.005)
 if(followTool)arm.position.addScaledVector(direction,1-distance/Math.max(.00001,direction.length()))
 if(direction.lengthSq()<1e-8)direction.set(0,-1,0)
 direction.normalize()
 bend.set(-.82,-.49,-.13)
 bend.addScaledVector(direction,-bend.dot(direction))
 if(bend.lengthSq()<1e-6){
  bend.set(0,0,1).addScaledVector(direction,-direction.z)
 }
 bend.normalize()
 const along=(a*a+distance*distance-b*b)/(2*distance)
 elbowPoint.copy(direction).multiplyScalar(along).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-along*along)))
 arm.quaternion.setFromUnitVectors(upper.normalize(),target.copy(elbowPoint).normalize())
 localTarget.copy(direction).multiplyScalar(distance).sub(elbowPoint).applyQuaternion(inverse.copy(arm.quaternion).invert())
 elbow.quaternion.setFromUnitVectors(lower.normalize(),localTarget.normalize())
 elbow.getWorldQuaternion(inverse)
 wrist.quaternion.copy(inverse.invert()).multiply(handRotation)

 wrist.localToWorld(palm.copy(palmOffset))
 if(model.parent){
  model.parent.worldToLocal(palm)
  model.parent.worldToLocal(contact)
 }
 model.position.add(palm.sub(contact))
}
