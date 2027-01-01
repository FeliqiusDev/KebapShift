import * as T from 'three'
import {canvas} from './art'
import {tr} from './i18n'

const flavors=[
 {name:'KNOBI',ink:'#47517c',color:'#f9e9bd'},
 {name:'SCHARF',ink:'#922b1e',color:'#da3c1b'},
 {name:'KRÄUTER',ink:'#194839',color:'#92ad55'}
]
const steel=new T.MeshPhongMaterial({color:0xb8c1be,shininess:47,flatShading:true})
const graphite=new T.MeshLambertMaterial({color:0x29302f})
const ivory=new T.MeshLambertMaterial({color:0xf5ebd7})
// A neutral, translucent wall leaves the sauce colour and level visible.
const plastic=new T.MeshLambertMaterial({color:0xf2f5ee,transparent:true,opacity:.28,depthWrite:false,side:T.DoubleSide})
const white=new T.MeshLambertMaterial({color:0xf6f5ee})
const ribs=canvas(128,16,c=>{
 c.fillStyle='#f6f5ee';c.fillRect(0,0,128,16)
 c.fillStyle='#d9dbd5'
 for(let x=0;x<128;x+=4)c.fillRect(x,1,1,14)
})
const closure=new T.MeshLambertMaterial({map:ribs})
const inks=flavors.map(f=>new T.MeshLambertMaterial({color:f.ink}))
const fills=flavors.map(f=>new T.MeshLambertMaterial({color:f.color}))
// Same colour as the corresponding reservoir, including on saved dishes.
const ribbon=new T.CapsuleGeometry(.5,14,2,8).rotateX(Math.PI/2).scale(1,1,1/15)
export function sauceRibbon(parent:T.Group,flavor:number,j:number){
 const stripe=new T.Mesh(ribbon,fills[flavor])
 stripe.position.x=(j-3)*.033
 stripe.scale.set(.008,.004,.125)
 stripe.rotation.y=(j%2?1:-1)*.46
 parent.add(stripe)
}
const cylinder=new T.CylinderGeometry(1,1,1,24)
const shapes=new Map<string,T.BufferGeometry>()

function print(name:string,withPaper:boolean){
 const paint=(c:CanvasRenderingContext2D)=>{
  c.clearRect(0,0,320,144)
  if(withPaper){c.fillStyle='#eee6d4';c.fillRect(0,0,320,144)}
  c.fillStyle='#292722';c.textAlign='center';c.textBaseline='middle'
  c.font='900 88px Arial';c.fillText(tr(name),160,76,293)
 }
 const map=canvas(320,144,paint)
 map.wrapS=map.wrapT=T.ClampToEdgeWrapping
 map.anisotropy=4
 document.addEventListener('language-change',()=>{
  paint(map.image.getContext('2d')!)
  map.needsUpdate=true
 })
 return map
}
const labels=flavors.map(({name})=>print(name,true))
const tankLabels=flavors.map(({name})=>print(name,false))
const gauge=canvas(32,256,c=>{
 for(let i=0;i<=10;i++){
  const y=4+i*24,w=i%5===0?29:i%2===0?20:13
  c.fillStyle='#213237';c.fillRect(0,y,w,7)
  c.fillStyle='#fff7da';c.fillRect(1,y+1,w-2,3)
 }
})
const graduations=new T.MeshLambertMaterial({map:gauge,alphaTest:.5})

type Profile=[number,number][]
// Radii and heights are in local metres. Keep the labels outside the clear skin.
function turn(parent:T.Object3D,material:T.Material,profile:Profile){
 const key=profile.join(';')
 let shape=shapes.get(key)
 if(!shape){
  shape=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),24)
  shapes.set(key,shape)
 }
 const mesh=new T.Mesh(shape,material)
 parent.add(mesh)
 return mesh
}
function band(parent:T.Object3D,y:number,r:number,h:number,material:T.Material){
 const mesh=new T.Mesh(cylinder,material)
 mesh.position.y=y;mesh.scale.set(r,h,r);parent.add(mesh)
 return mesh
}
function sticker(parent:T.Object3D,i:number,r:number,y:number,face:number,direct=false){
 const arc=1.90,height=r*1.10
 const label=new T.Mesh(new T.CylinderGeometry(r,r,height,24,1,true,-arc/2,arc),
  new T.MeshLambertMaterial({map:direct?tankLabels[i]:labels[i],alphaTest:direct?.4:0}))
 label.name='sauceLabel';label.rotation.y=face;label.position.y=y
 parent.add(label)
 return label
}
function scaleMarks(parent:T.Group,r:number,y:number,h:number,face:number){
 const ticks=new T.Mesh(new T.CylinderGeometry(r,r,h,4,1,true,-.116,.232),graduations)
 ticks.rotation.y=face+1.075;ticks.position.y=y
 parent.add(ticks)
}
export function dispenser(parent:T.Group,i:number){
 const shell=turn(parent,plastic,[[.048,-.204],[.109,-.193],[.126,-.181],[.126,.181],[.118,.196],[.104,.198]])
 shell.name='reservoir'
 const fill=band(parent,0,.119,.37,fills[i])
 fill.name='fill'
 sticker(parent,i,.1265,.025,Math.PI,true)
 scaleMarks(parent,.1266,0,.35,Math.PI)
 // Rolled lid, sealing gaskets, tapered funnel and metered outlet.
 for(const side of [-1,1]){
  band(parent,side*.181,.127,.009,graphite)
  band(parent,side*.195,.132,.02,steel)
  band(parent,side*.205,.129,.004,ivory)
 }
 band(parent,.212,.12,.012,steel)
 band(parent,.224,.042,.014,graphite)
 band(parent,.232,.034,.008,steel)
 turn(parent,steel,[[.031,-.237],[.051,-.23],[.108,-.212],[.122,-.206]])
 band(parent,-.236,.042,.015,graphite)
 band(parent,-.251,.032,.02,steel)
 band(parent,-.263,.024,.007,inks[i])
 band(parent,-.271,.018,.009,steel)
 band(parent,-.276,.012,.002,graphite).name='sauceOutlet'
 return fill
}
const retainer=new T.TubeGeometry(new T.CatmullRomCurve3([
 new T.Vector3(.037,-.023,0),new T.Vector3(.053,-.017,0),
 new T.Vector3(.057,-.004,0),new T.Vector3(.05,.003,0)
]),9,.0015,5)
export function squeezeBottle(parent:T.Group,i:number){
 const shell=turn(parent,plastic,[[0,0],[.039,0],[.046,.005],[.047,.012],[.047,.145],[.046,.154],[.037,.165],[.033,.165]])
 shell.name='shell'
 const fill=band(parent,.08,.042,.16,fills[i])
 fill.name='fill'
 band(parent,.005,.0465,.004,plastic)
 band(parent,.153,.0465,.0025,plastic)
 const label=sticker(parent,i,.04735,.086,0)
 scaleMarks(parent,.0475,.081,.127,0)
 // The entire closure follows the hinge used by the refill animation.
 const cap=band(parent,.179,.039,.028,closure)
 cap.name='cap'
 band(cap,-.41,1.022,.12,white)
 band(cap,.41,1.015,.12,white)
 const nozzle=turn(parent,white,[[.012,-.013],[.009,-.01],[.005,.014],[.004,.016],[.004,.021],[.002,.021],[.002,.015]])
 nozzle.name='nozzle';nozzle.position.y=.206
 band(nozzle,.019,.002,.001,graphite).name='sauceOutlet'
 // The little stopper hangs clear of the stream and swings with the lid.
 const tie=new T.Mesh(retainer,white)
 nozzle.add(tie)
 const plug=band(nozzle,-.002,.006,.014,white)
 plug.position.x=.047
 plug.rotation.z=-.42
 return {fill,label}
}

export function refillBottle(i:number){
 const unit=new T.Group()
 turn(unit,plastic,[[0,0],[.042,0],[.049,.008],[.049,.145],[.044,.156],[.026,.17],[.026,.178]])
 band(unit,.079,.045,.147,fills[i])
 band(unit,.01,.049,.004,plastic)
 sticker(unit,i,.0495,.087,0)
 band(unit,.174,.028,.006,ivory)
 band(unit,.185,.029,.017,closure)
 band(unit,.195,.027,.003,white)
 return unit
}
