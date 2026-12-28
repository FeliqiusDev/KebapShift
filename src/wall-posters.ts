import {diningFurnitureGroups,type CaptureFurniture} from './rules'
import * as T from 'three'
import {scene} from './art'

const posterHeight=1.46,posterWidth=posterHeight*1414/2000
const posterGeometry=new T.PlaneGeometry(posterWidth,posterHeight)
const leftWall=['doener','ayran','dueruem']
const rightWall=['slogan','ks','alle-produkte']
const positions=[-6.24,-4.43,-2.62]

const frameLayers=[
 {edge:.053,depth:.065,z:.010,color:'#332018'},
 {edge:.039,depth:.025,z:.048,color:'#684529'},
 {edge:.023,depth:.012,z:.060,color:'#a77848'},
 {edge:.012,depth:.008,z:.067,color:'#211b19'}
].map(({edge,depth,z,color})=>({
 geometry:new T.BoxGeometry(posterWidth+2*edge,posterHeight+2*edge,depth),
 material:new T.MeshLambertMaterial({color}),z
}))

export function mountWallPosters(capture:CaptureFurniture){
 const embedded=JSON.parse(document.getElementById('posterAssets')?.textContent??'{}') as Record<string,string>
 const loader=new T.TextureLoader()
 for(const [side,names] of [[-1,leftWall],[1,rightWall]] as const){
  names.forEach((name,index)=>capture(diningFurnitureGroups[3].ids[(side<0?0:3)+index],()=>{
   const filename=name+'.png'
   const texture=loader.load(embedded[filename]??'./posters/'+filename)
   texture.colorSpace=T.SRGBColorSpace
   texture.anisotropy=4
   const frame=new T.Group()
   frame.name='poster:'+name
   frame.position.set(side*5.892,1.94,positions[side<0?2-index:index])
   frame.rotation.y=-side*Math.PI/2
   for(const {geometry,material,z} of frameLayers){
    const trim=new T.Mesh(geometry,material)
    trim.position.z=z
    frame.add(trim)
   }
   const image=new T.Mesh(posterGeometry,new T.MeshLambertMaterial({map:texture,emissiveMap:texture,emissive:0xffffff,emissiveIntensity:.13}))
   image.name='posterImage'
   image.position.z=.072
   frame.add(image)
   scene.add(frame)
  }))
 }
}
