import * as T from 'three'
import {canvas} from './art'
import {crustHeight} from './flatbread'

let shavedMeat:T.Group|undefined
export function kebabMeat(){
 if(!shavedMeat){
  shavedMeat=new T.Group()
  const map=canvas(48,48,c=>{
   c.fillStyle='#aa622d';c.fillRect(0,0,48,48)
   for(let i=0;i<240;i++){
    c.fillStyle=['#ce874455','#74381566','#e9a96350','#4b24194d'][i%4]
    c.fillRect((i*73)%48,(i*i*31+17*i)%48,2+i%8,1+i%3)
   }
  })
  const material=new T.MeshPhongMaterial({map,shininess:12,specular:0x372514,flatShading:true})
  for(let i=0;i<8;i++){
   const geo=new T.BoxGeometry(.061,.014,.046,3,1,3)
   const pos=geo.attributes.position
   for(let j=0;j<pos.count;j++){
    const x=pos.getX(j),y=pos.getY(j),z=pos.getZ(j)
    pos.setXYZ(j,x*(1+.17*Math.sin(z*115+i)),y+.009*Math.sin(x*65+z*46+i),z*(1+.16*Math.cos(x*120+i)))
   }
   geo.computeVertexNormals()
   const strip=new T.Mesh(geo,material)
   strip.position.set((i%4-1.5)*.043+.008*Math.cos(i*3),.007*(i%3),.033*Math.sin(i*2.35))
   strip.rotation.set(.16*Math.sin(i*3.1),i*1.35,.20*Math.cos(i*4.3),'YXZ')
   shavedMeat.add(strip)
  }
 }
 return shavedMeat.clone()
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
