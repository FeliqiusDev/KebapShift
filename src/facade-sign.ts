import * as T from 'three'
import {box,group,scene} from './art'

const artFile='facade-wide.png'
const artAspect=2487/315

export function mountFacadeSign(){
 const artWidth=12.15,height=artWidth/artAspect,trim=.05
 const width=artWidth+2*trim,bottom=2.8,top=bottom+height+2*trim,z=-8.12
 const frame=new T.Group()
 frame.name='facadeSignFrame'
 group(frame)
 box(0,(bottom+top)/2,z,width,top-bottom,.29,'#4e1b18')
 const metal=new T.MeshStandardMaterial({color:'#828889',metalness:.32,roughness:.55})
 for(const y of [bottom+trim/2,top-trim/2]){
  const rail=box(0,y,-8.28,width,trim,.06,'#828889')
  rail.material=metal;rail.name='facadeFrameRail'
 }
 for(const x of [-1,1]){
  const rail=box(x*(artWidth+trim)/2,(bottom+top)/2,-8.28,trim,height,.06,'#828889')
  rail.material=metal;rail.name='facadeFrameRail'
 }
 for(const offset of [-.39,-.13,.13,.39]){
  const x=width*offset,y=top-.18,footY=3.30,back=-6.93,tip=-7.946
  const brace=box(x,(y+footY)/2,(tip+back)/2,.09,Math.hypot(y-footY,back-tip),.09,'#484b49')
  brace.name='facadeRearBrace'
  brace.rotation.x=Math.atan2(tip-back,y-footY)
  box(x,footY,back,.25,.07,.30,'#34393a')
  box(x,y,tip,.25,.21,.045,'#414544')
 }
 group(null)

 const embedded=JSON.parse(document.getElementById('posterAssets')?.textContent??'{}') as Record<string,string>
 const map=new T.TextureLoader().load(embedded[artFile]??'./posters/'+artFile)
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=8
 const panel=new T.Mesh(new T.PlaneGeometry(artWidth,height),new T.MeshLambertMaterial({
  map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.42
 }))
 panel.name='facadeSignArtwork'
 panel.position.set(0,(bottom+top)/2,-8.274)
 panel.rotation.y=Math.PI
 scene.add(panel)
}
