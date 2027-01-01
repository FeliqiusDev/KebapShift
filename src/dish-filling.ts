import * as T from 'three'
import {group,lump} from './art'
import {crustHeight} from './flatbread'

let meatModel:T.Group|undefined
export function meatPortion(){
 if(!meatModel){
  meatModel=new T.Group()
  group(meatModel)
  for(let i=0;i<7;i++){
   lump((i-3)*.033,0,.034*Math.sin(i*4+5),.036,.016,.051,'#97421b').rotation.y=i*1.41
  }
  group(null)
  meatModel.removeFromParent()
 }
 return meatModel.clone()
}
// Seat the ingredients in the pocket before the dish is moved into the world.
export function seatFilling(layers:T.Object3D[],durum:boolean){
 const supports:T.Object3D[]=[]
 const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,.19)
 const bounds=new T.Box3()
 const center=new T.Vector3(),size=new T.Vector3()
 const radiusX=durum?.158:.138,radiusZ=durum?.113:.111
 let lidSlope=.05
 const fits=(x:number,z:number)=>Math.hypot(x/radiusX,z/radiusZ)
 for(const layer of layers){
  layer.updateWorldMatrix(true,true)
  const sauce=layer.userData.sauce===true
  const anchor=fits(layer.position.x,layer.position.z-(durum?0:.022))
  for(const piece of layer.children){
   bounds.setFromObject(piece,true)
   const {min,max}=bounds
   const extent=fits(Math.max(Math.abs(min.x-layer.position.x),Math.abs(max.x-layer.position.x)),
    Math.max(Math.abs(min.z-layer.position.z),Math.abs(max.z-layer.position.z)))
   const shrink=Math.min(1,(1-anchor)/Math.max(extent,.001))
   if(shrink<1){
    piece.scale.multiplyScalar(shrink)
    piece.position.multiplyScalar(shrink)
    bounds.setFromObject(piece,true)
   }
   bounds.getCenter(center);bounds.getSize(size)
   let contact=durum?.029:.035+crustHeight(center.x,center.z,false)
   // Sample the pieces below this one, including off-centre overlap.
   for(const [x,z] of [[0,0],[-.27,0],[.27,0],[0,-.27],[0,.27]]){
    ray.ray.origin.set(center.x+size.x*x,.19,center.z+size.z*z)
    const hit=ray.intersectObjects(supports,true)[0]
    if(hit)contact=Math.max(contact,hit.point.y)
   }
   // Overlap by part of the thickness. The cap keeps extras inside the pocket.
   const ceiling=durum?.069:Math.min(.097,.041+.35*(.134+bounds.min.z))
   const minimum=durum?.026:.038
   if(size.y>ceiling-minimum){
    piece.scale.multiplyScalar((ceiling-minimum)/size.y)
    bounds.setFromObject(piece,true);bounds.getSize(size)
   }
   const seating=T.MathUtils.clamp(contact-(sauce?.001:size.y*.36),minimum,ceiling-size.y)
   piece.position.y+=(seating-bounds.min.y)/layer.scale.y
   piece.updateWorldMatrix(true,true)
   if(!sauce)supports.push(piece)
   lidSlope=Math.max(lidSlope,(seating+size.y-.037)/(.134+bounds.min.z))
  }
 }
 return Math.atan(lidSlope)
}
