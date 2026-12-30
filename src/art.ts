import {tr} from './i18n'
import * as T from 'three'
import {solid} from './world'
import {lightVolume,type LightFace} from './light-volume'
import {sunrise,nightfall,skyWeatherFrame,sunPath,moonPath} from './sky-weather'
export const scene=new T.Scene()
export const worldHud=new T.Group()
worldHud.name='worldHud'
scene.add(worldHud)
scene.background=new T.Color(0x192941)
scene.fog=new T.FogExp2(0x192941,.036)
const skyLight=new T.HemisphereLight(0xcadfff,0x927678,1.05)
scene.add(skyLight)
const sun=new T.DirectionalLight(0xabcaff,.72)
sun.position.set(6,9,3);scene.add(sun)
const sky=scene.background
const fog=scene.fog
const nightSky=new T.Color(0x192941),daySky=new T.Color(0x9caec2)
const dawnSky=new T.Color(0xa4868a),duskSky=new T.Color(0xb77d63)
const nightLight=new T.Color(0xa8c6ed),dayLight=new T.Color(0xffeed9),horizonLight=new T.Color(0xffac76)
const peak=13*60,sunset=18*60
let lastMinute=-1
export function daylightFrame(minute:number){
 const morning=T.MathUtils.smoothstep(minute,sunrise,peak)
 const afternoon=1-.15*T.MathUtils.smoothstep(minute,peak,sunset)
 const evening=1-T.MathUtils.smoothstep(minute,sunset,nightfall)
 const daylight=morning*afternoon*evening
 if(minute!==lastMinute){
  lastMinute=minute
  const dawn=T.MathUtils.smoothstep(minute,sunrise,9*60)*(1-T.MathUtils.smoothstep(minute,9*60,11*60))
  const dusk=T.MathUtils.smoothstep(minute,sunset,19*60)*(1-T.MathUtils.smoothstep(minute,19*60,nightfall))
  sky.copy(nightSky).lerp(daySky,daylight).lerp(dawnSky,dawn*daylight*.5).lerp(duskSky,dusk*.65)
  fog.color.copy(sky);fog.density=T.MathUtils.lerp(.036,.024,daylight)
  skyLight.intensity=T.MathUtils.lerp(.82,1.26,daylight)
  skyLight.color.copy(nightLight).lerp(dayLight,daylight*.64)
  sun.intensity=T.MathUtils.lerp(.36,1.24,daylight)
  sun.color.copy(nightLight).lerp(dayLight,daylight).lerp(horizonLight,(dawn+dusk)*.73)
  skyWeatherFrame(minute,daylight,dawn+dusk)
  const direction=T.MathUtils.smoothstep(daylight,0,.45)
  sun.position.copy(moonPath).lerp(sunPath,direction)
  sun.position.y+=8
 }
 return 1-T.MathUtils.smoothstep(daylight,.43,.85)
}
let seed=932
export function rand(){seed=seed*16807%2147483647;return seed/2147483647}
export function canvas(w:number,h:number,paint:(c:CanvasRenderingContext2D)=>void){
 const a=document.createElement('canvas');a.width=w;a.height=h;paint(a.getContext('2d')!)
 const t=new T.CanvasTexture(a);t.colorSpace=T.SRGBColorSpace;t.magFilter=T.NearestFilter;t.minFilter=T.NearestMipmapLinearFilter;t.wrapS=t.wrapT=T.RepeatWrapping;return t
}
const mats=new Map<string,T.Material>()
function material(type:string){
 if(mats.has(type))return mats.get(type)!
 const tex=canvas(128,128,c=>{
 c.fillStyle='#eeeeeb';c.fillRect(0,0,128,128)
 if(type=='tile')for(let i=0;i<128;i+=16)for(let j=0;j<128;j+=16){
 c.fillStyle='#797775';c.fillRect(i,j,16,16);c.fillStyle='hsl(35 8% '+(83+rand()*15)+'%)';c.fillRect(i+1,j+1,15,15);c.fillStyle='#fff9';c.fillRect(i+1,j+1,15,1)}
 for(let i=0;i<6500;i++){
 c.fillStyle='rgba(20,12,10,'+rand()*(type=='wood'?.13:type=='road'?.32:.085)+')'
 c.fillRect(rand()*128,rand()*128,type=='wood'?rand()*22:1,1)}
 if(type=='glass')for(let i=0;i<15;i++){c.fillStyle='#ffffff88';c.fillRect(rand()*128,rand()*128,rand()*12,1)}
 })
 const m=type==='lit'?new T.MeshBasicMaterial({map:tex}):new T.MeshLambertMaterial({map:tex,transparent:type==='glass',opacity:type==='glass'?.14:1,depthWrite:type!=='glass'})
 mats.set(type,m);return m
}
const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,12),ball=new T.IcosahedronGeometry(1,0)
export const surfaces:T.Mesh[]=[]
// Explicit scene groups with solid, potentially moving geometry.
export const collisionGroups:T.Object3D[]=[]
const batches=new Map<string,T.Mesh[]>()
let parent:T.Group|null=null
export function group(g:T.Group|null){parent=g;if(g)scene.add(g)}
export function shape(geo:T.BufferGeometry,x:number,y:number,z:number,w:number,h:number,d:number,color:string,type='plain'){
 const m=new T.Mesh(geo,material(type))
 m.position.set(x,y,z);m.scale.set(w,h,d);m.userData.color=color
 if(parent){m.material=m.material.clone();(m.material as T.MeshLambertMaterial).color.set(color);parent.add(m)}
 else {if(h>.018&&w>.018&&d>.018&&Math.abs(x)<35&&Math.abs(z)<35)surfaces.push(m)
 const key=geo.uuid+type;if(!batches.has(key))batches.set(key,[]);batches.get(key)!.push(m)}
 return m
}
export function finish(root:T.Object3D=scene){
 // Batches attached to models use local coordinates, not static world geometry.
 if(root!==scene){
  const local=new Set([...batches.values()].flat())
  for(let i=surfaces.length-1;i>=0;i--)if(local.has(surfaces[i]))surfaces.splice(i,1)
 }
 for(const a of batches.values()){
 const m=new T.InstancedMesh(a[0].geometry,a[0].material,a.length)
 a.forEach((v,i)=>{v.updateMatrix();m.setMatrixAt(i,v.matrix);m.setColorAt(i,new T.Color(v.userData.color))})
 root.add(m)
 }
 batches.clear()
}
export const box=(...args:Parameters<typeof shape> extends [unknown,...infer A]?A:never)=>shape(cube,...args)
export function cyl(x:number,y:number,z:number,r:number,h:number,c:string,type='plain'){return shape(round,x,y,z,r,h,r,c,type)}
export function lump(x:number,y:number,z:number,r:number,h:number,d:number,c:string){return shape(ball,x,y,z,r,h,d,c)}
export function fixture(x:number,z:number,w:number,h:number,d:number,c:string,t='plain'){
 solid(x,z,w,d);box(x,h/2,z,w,h,d,c,t)
 shade(x,z,w,d)
}
const ao=new T.MeshBasicMaterial({map:canvas(64,64,c=>{for(let i=0;i<21;i++){c.fillStyle='#180b0620';c.fillRect(i,i,64-i*2,64-i*2)}}),transparent:true,depthWrite:false})
const plane=new T.PlaneGeometry()
export function shade(x:number,z:number,w:number,d:number){
 const m=new T.Mesh(plane,ao);m.rotation.x=-Math.PI/2;m.position.set(x,.009,z);m.scale.set(w+.75,d+.75,1);m.userData.furnitureShadow=true;scene.add(m)
}
const localizedSigns=new Map<T.Mesh,{map:T.CanvasTexture,paint:(c:CanvasRenderingContext2D)=>void}>()
export function forgetSign(mesh:T.Mesh){
 const entry=shopDisplays.get(mesh)
 if(entry){mesh.material=entry.on;entry.off.dispose();shopDisplays.delete(mesh)}
 localizedSigns.delete(mesh)
}
document.addEventListener('language-change',()=>{for(const [mesh,{map,paint}] of localizedSigns){if((mesh.material as T.MeshBasicMaterial).map!==map)continue;paint(map.image.getContext('2d'));map.needsUpdate=true}})
const shopDisplays=new Map<T.Mesh,{on:T.MeshBasicMaterial,off:T.MeshLambertMaterial}>()
function displayPower(mesh:T.Mesh,on:boolean){
 let pair=shopDisplays.get(mesh)
 if(!pair){
  const original=mesh.material as T.MeshBasicMaterial
  const off=new T.MeshLambertMaterial({map:original.map})
  off.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    float gray=dot(diffuseColor.rgb,vec3(0.2126,0.7152,0.0722));
    diffuseColor.rgb=mix(vec3(gray),diffuseColor.rgb,0.22);
   `)
  }
  pair={on:original,off}
  shopDisplays.set(mesh,pair)
 }
 const current=mesh.material as T.MeshBasicMaterial
 const next=on?pair.on:pair.off
 if(next.map!==current.map){next.map=current.map;next.needsUpdate=true}
 mesh.material=next
}
let displaysOn=true
export function tintDisplay(mesh:T.Mesh,color:number){
 const pair=shopDisplays.get(mesh)
 if(pair){pair.on.color.setHex(color);return}
 const material=mesh.material as T.MeshBasicMaterial
 material.color.setHex(color)
}
export function powerDisplays(on:boolean,icons:T.Mesh[]){
 for(const icon of icons)displayPower(icon,on)
 displaysOn=on
 for(const mesh of shopDisplays.keys())displayPower(mesh,on)
 const strips=mats.get('lit') as T.MeshBasicMaterial|undefined
 strips?.color.set(on?0xffffff:0)
}
export function sign(x:number,y:number,z:number,w:number,h:number,lines:string[],angle=0,bg='#651e18',fg='#ffdf98',font='900 italic 48px Arial'){
 const width=Math.round(64*w/h*lines.length)
 const paint=(c:CanvasRenderingContext2D)=>{
 c.fillStyle=bg;c.fillRect(0,0,width,64*lines.length);c.fillStyle=fg;c.textAlign='center';c.font=font
 lines.forEach((s,i)=>c.fillText(tr(s),width/2,49+i*64,width*.93))
 for(let i=0;i<width;i++){c.fillStyle='#14070033';c.fillRect((i*37)%width,(i*17)%(64*lines.length),2,2)}
 }
 const map=canvas(width,64*lines.length,paint)
 const m=new T.Mesh(plane,new T.MeshBasicMaterial({map}));m.scale.set(w,h,1);m.position.set(x,y,z);m.rotation.y=angle;(parent||scene).add(m)
 if(lines[0]==='OPEN'||lines[0]==='CLOSED'||/PERSONAL|STAFF ONLY|\u03df|KEBAP|D\u00d6NER|AYRAN|KNOBI|SCHARF|KR\u00c4UTER|K\u00fchlschrank/.test(lines.join(' '))){
  displayPower(m,displaysOn)
 }
 if(lines.some(line=>/[A-Za-zÄÖÜäöüß]/.test(line)))localizedSigns.set(m,{map,paint})
 return m
}
export function light(x:number,y:number,z:number,power:number,range:number,c=0xffd799){
 const l=new T.PointLight(c,power,range,1.65);l.position.set(x,y,z);scene.add(l);return l
}
export function downlight(x:number,y:number,z:number,zone:number,power:number,range:number,angle:number,throwZ=0,face?:LightFace,throwX=0){
 const lamp=new T.SpotLight(0xffe6c6,power,range,angle,.62,1.25)
 lamp.position.set(x,y,z);lamp.target.position.set(x+throwX,0,z+throwZ)
 lamp.userData.zone=zone;lamp.userData.power=power
 lamp.userData.beam=lightVolume(lamp.color,lamp.position,lamp.target.position,angle,throwZ?.42:.28,face)
 scene.add(lamp,lamp.target)
 return lamp
}
export function dimDownlight(lamp:T.SpotLight,level:number){
 const beam=lamp.userData.beam as ReturnType<typeof lightVolume>
 lamp.intensity=lamp.userData.power*level
 beam.visible=level>0
 beam.material.uniforms.strength.value=.28*level
}
