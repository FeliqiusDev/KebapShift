import * as T from 'three'
import {baseLook,type AvatarCategory} from './avatar-catalog'
import {createAvatarHead,disposeAvatarModel} from './usta'

type HeadCategory=Exclude<AvatarCategory,'outfit'|'skin'>
const size=64
const target=new T.WebGLRenderTarget(size,size)
target.texture.colorSpace=T.SRGBColorSpace
const pixels=new Uint8Array(size*size*4),sheet=document.createElement('canvas')
sheet.width=sheet.height=size
const context=sheet.getContext('2d')!,image=context.createImageData(size,size)
const scene=new T.Scene()
scene.background=new T.Color(0x282728)
scene.add(new T.HemisphereLight(0xffeed9,0xc0adba,1.8))
const light=new T.DirectionalLight(0xffe6ca,1.8)
light.position.set(-1,2,4);scene.add(light)
const camera=new T.OrthographicCamera(-1,1,1,-1,.01,4)
const icons=new Map<string,string>()

export function avatarIcon(renderer:T.WebGLRenderer,category:HeadCategory,id:number){
 const key=category+id,cached=icons.get(key)
 if(cached)return cached
 const head=createAvatarHead({...baseLook,hair:category==='hair'?id:3,facial:category==='facial'?id:3,[category]:id})
 if(category==='hair')head.rotation.y=.56
 scene.add(head)
 const center=category==='hair'?.03:category==='facial'?-.082:.009
 camera.position.set(0,center,1.4);camera.lookAt(0,center,0)
 camera.zoom=category==='hair'?4.15:category==='facial'?6.25:7.1
 camera.updateProjectionMatrix()
 const previous=renderer.getRenderTarget()
 try{
  renderer.setRenderTarget(target);renderer.render(scene,camera)
  renderer.readRenderTargetPixels(target,0,0,size,size,pixels)
 }finally{
  renderer.setRenderTarget(previous);disposeAvatarModel(head)
 }
 for(let y=0;y<size;y++)image.data.set(pixels.subarray(y*size*4,(y+1)*size*4),(size-y-1)*size*4)
 context.putImageData(image,0,0)
 const url=sheet.toDataURL('image/png')
 icons.set(key,url)
 return url
}
