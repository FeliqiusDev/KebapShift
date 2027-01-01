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
   // Author the mesh once in bone space. Only the joint rotations change.
   const model=joint.children[0].clone()
   const axis=new T.Quaternion().setFromUnitVectors(bone.position.clone().normalize(),new T.Vector3(0,-1,0))
   model.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(axis))
   pivot.clear().add(model)
   pivot.userData.restLength=bone.position.length()
  }
  const watch=elbow.getObjectByName('wristwatch')
  if(watch){
   const strap=watch.clone()
   strap.quaternion.setFromUnitVectors(wrist.position.clone().normalize(),new T.Vector3(0,-1,0))
   strap.position.applyQuaternion(strap.quaternion)
   lower.add(strap)
  }
  hand.clear()
  for(const part of wrist.children){
   const copy=part.clone()
   copy.position.sub(palmOffset)
   hand.add(copy)
  }
 }
}

type Character=ReturnType<typeof createUsta>
const palmOffset=new T.Vector3(0,-.048,.019)
const axisY=new T.Vector3(),axisX=new T.Vector3(),axisZ=new T.Vector3(),basis=new T.Matrix4()

// Use the back of the hand as a roll reference. A shortest-arc rotation alone
// flips the cuff when the arm passes the vertical during an overhead shot.
function connectLimb(segment:T.Group,a:T.Vector3,b:T.Vector3,normal:T.Vector3){
 axisY.subVectors(a,b)
 segment.position.copy(a)
 axisY.normalize()
 axisX.crossVectors(axisY,normal)
 if(axisX.lengthSq()<.0001)axisX.crossVectors(axisY,across)
 if(axisX.lengthSq()<.0001)axisX.crossVectors(axisY,vertical)
 axisX.normalize()
 axisZ.crossVectors(axisX,axisY)
 segment.quaternion.setFromRotationMatrix(basis.makeBasis(axisX,axisY,axisZ))
}

type ActionArm=ReturnType<typeof actionArm>
const vertical=new T.Vector3(0,1,0)
const shoulder=new T.Vector3(),joint=new T.Vector3(),toward=new T.Vector3(),pole=new T.Vector3()
const back=new T.Vector3(),across=new T.Vector3(),hinge=new T.Vector3(),normal=new T.Vector3()
// Two fixed links meet at the elbow. For remote stations the cook leans
// towards the work surface as a whole; the mesh lengths never depend on reach.
function solveElbow(end:T.Vector3,a:number,b:number){
 toward.subVectors(end,shoulder)
 const span=toward.length()
 if(span<.0001)toward.copy(vertical).negate()
 else toward.divideScalar(span)
 const reach=T.MathUtils.clamp(span,Math.abs(a-b)+.024,a+b-.016)
 shoulder.addScaledVector(toward,span-reach)
 const along=(a*a-b*b+reach*reach)/(2*reach)
 axisX.copy(pole).addScaledVector(toward,-pole.dot(toward))
 if(axisX.lengthSq()<.0001)axisX.crossVectors(toward,back)
 if(axisX.lengthSq()<.0001)axisX.crossVectors(toward,vertical)
 axisX.normalize()
 joint.copy(shoulder).addScaledVector(toward,along).addScaledVector(axisX,Math.sqrt(Math.max(0,a*a-along*along)))
}
function placeShoulder(parts:ActionArm,eye:T.Vector3,right:T.Vector3){
 const sign=parts.side===0?1:-1
 across.copy(right).setY(0).normalize()
 back.crossVectors(across,vertical)
 shoulder.copy(eye).addScaledVector(across,sign*.256).addScaledVector(back,.018)
 shoulder.y-=.318
 pole.copy(across).multiplyScalar(sign*.86).addScaledVector(vertical,-.95).addScaledVector(back,.45)
 return sign
}

export function supportPlate(parts:ActionArm,eye:T.Vector3,right:T.Vector3,dish:T.Group){
 const sign=placeShoulder(parts,eye,right)
 const {upper,lower,hand}=parts
 // The open palm faces up. Point the fingers from the near rim towards the centre.
 hand.position.set(.054,-.038,.053).applyQuaternion(dish.quaternion).add(dish.position)
 axisX.copy(vertical).multiplyScalar(-sign)
 axisY.set(.32,0,1).normalize().applyQuaternion(dish.quaternion)
 axisZ.crossVectors(axisX,axisY)
 hand.quaternion.setFromRotationMatrix(basis.makeBasis(axisX,axisY,axisZ))
 const fingers=hand.getObjectByName('knuckles')
 if(fingers)fingers.rotation.z=0
 hinge.copy(palmOffset).applyQuaternion(hand.quaternion).negate().add(hand.position)
 pole.addScaledVector(vertical,-.65)
 solveElbow(hinge,upper.userData.restLength,lower.userData.restLength)
 connectLimb(lower,joint,hinge,vertical)
 connectLimb(upper,shoulder,joint,back)
}

export function poseActionArm(parts:ActionArm,eye:T.Vector3,right:T.Vector3,point:T.Vector3,curl:number,twist=0,pitch=0){
 const {upper,lower,hand}=parts
 const sign=placeShoulder(parts,eye,right)
 const upperLength=upper.userData.restLength,lowerLength=lower.userData.restLength
 // First estimate the direction the palm faces, then solve to the wrist,
 // rather than adding the palm length after solving the elbow.
 solveElbow(point,upperLength,lowerLength)

 // The long axis of the fingers follows the forearm, with a small independent
 // bend at the wrist. The thumb points inwards on either side of the food.
 axisY.subVectors(joint,point).normalize()
 // When pointing straight down, follow camera yaw instead of flipping the thumb.
 axisZ.copy(across).multiplyScalar(-sign)
 axisZ.addScaledVector(axisY,-axisZ.dot(axisY))
 if(axisZ.lengthSq()<.001)axisZ.copy(back)
 axisZ.normalize()
 axisX.crossVectors(axisY,axisZ)
 hand.position.copy(point)
 hand.quaternion.setFromRotationMatrix(basis.makeBasis(axisX,axisY,axisZ))
 hand.rotateX(pitch*sign);hand.rotateY(twist*sign)
 const fingers=hand.getObjectByName('knuckles')
 if(fingers)fingers.rotation.z=sign*(.055+1.11*curl)
 hinge.copy(palmOffset).applyQuaternion(hand.quaternion).negate().add(point)
 normal.set(-sign,0,0).applyQuaternion(hand.quaternion)
 solveElbow(hinge,upperLength,lowerLength)
 connectLimb(lower,joint,hinge,normal)
 connectLimb(upper,shoulder,joint,back)
}
const supportedItems=new Set(['friesPlate','burntFries','plate','dirtyPlate','paper','raw','toast','burnt','meal','sliced','portion'])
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
 const tilt=item.bulk||supportedItems.has(item.kind) ? 1.40 : item.kind==='supplyBox' ? 1.04 : .74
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
 const fingers=wrist.getObjectByName('knuckles')
 if(fingers){
  const closed=handles.has(item.kind) ? 1.14 : .83
  fingers.rotation.z=item.bulk ? .74 : supportedItems.has(item.kind) ? .25 : closed
 }

 wrist.localToWorld(palm.copy(palmOffset))
 if(model.parent){
  model.parent.worldToLocal(palm)
  model.parent.worldToLocal(contact)
 }
 model.position.add(palm.sub(contact))
}
