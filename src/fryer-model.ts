import * as T from 'three'
import {box,cyl,finish} from './art'

const satin='#aab4b8',bright='#dde6e4',shadow='#65737b',black='#242c32',seal='#141a20'
const half=Math.PI/2

// Build in the cabinet's local frame (+Z is the aisle). art.finish batches the
// fixed parts separately from the two moving baskets.
export function fryerCabinet(body:T.Group){
 for(const x of [-.26,.26])for(const z of [-.26,.26]){
  cyl(x,.057,z,.043,.039,black)
  cyl(x,.117,z,.032,.081,shadow)
  cyl(x,.148,z,.041,.018,bright)
 }
 box(0,.485,0,.662,.69,.66,shadow)
 box(0,.453,.334,.606,.563,.021,seal)
 box(0,.456,.348,.596,.547,.013,satin)
 box(0,.451,.356,.546,.502,.005,'#9faab0')
 box(0,.675,.365,.246,.044,.024,black)
 box(0,.684,.381,.258,.019,.022,bright)
 for(let i=0;i<5;i++){
  const y=.228+i*.026
  box(0,y,.362,.332,.014,.006,black)
  box(0,y+.006,.367,.34,.005,.009,bright)
 }
 for(const k of [-1,1]){
  box(k*.307,.459,.339,.025,.59,.032,bright)
  box(k*.33,.466,0,.012,.648,.674,satin)
  box(k*.33,.469,.32,.017,.647,.022,bright)
  for(const y of [.23,.64])box(k*.29,y,.358,.02,.062,.015,shadow)
 }
 // Recessed control fascia and mechanical temperature dials.
 box(0,.814,0,.682,.142,.69,satin)
 box(0,.811,.36,.664,.145,.038,shadow)
 box(0,.811,.381,.643,.133,.008,'#c7cecb')
 box(0,.81,.389,.137,.068,.011,black)
 box(0,.812,.397,.088,.034,.01,'#8e2718')
 for(const x of [-.053,.053])cyl(x,.813,.397,.005,.008,bright).rotation.x=half
 for(const x of [-.16,.16]){
  cyl(x,.809,.391,.059,.011,shadow).rotation.x=half
  cyl(x,.809,.399,.052,.007,seal).rotation.x=half
  for(let n=-4;n<=4;n++){
   const a=n*.535
   box(x+.045*Math.sin(a),.809+.045*Math.cos(a),.405,.004,.009,.003,n===4?'#ff643c':bright).rotation.z=-a
  }
  cyl(x,.809,.416,.034,.036,black).rotation.x=half
  box(x-.005,.82,.436,.012,.05,.009,'#4e585c').rotation.z=.39
  box(x-.01,.834,.441,.005,.015,.003,'#fff5ce').rotation.z=.39
  for(const j of [-1,1]){
   const px=x+Math.sign(x)*.099
   cyl(px,.81+j*.022,.39,.015,.012,black).rotation.x=half
   cyl(px,.81+j*.022,.4,.011,.01, j>0?'#62bf77':'#da7c20').rotation.x=half
  }
 }

 // Recessed oil wells, folded steel lips and a raised splash guard.
 box(0,.865,0,.67,.022,.67,'#473215')
 for(const k of [-1,1]){
  box(k*.332,.979,0,.032,.16,.699,satin)
  box(0,.979,k*.33,.668,.16,.04,satin)
  box(k*.332,1.05,0,.04,.031,.708,bright)
  box(k*.312,1.029,0,.008,.047,.618,shadow)
  box(k*.338,1.069,0,.012,.006,.704,satin)
  box(k*.335,1.182,-.307,.021,.258,.089,shadow)
  box(k*.334,1.331,-.33,.023,.046,.069,bright)
 }
 box(0,.983,0,.016,.158,.622,shadow)
 box(0,1.051,0,.021,.029,.622,bright)
 box(0,1.049,.328,.66,.033,.049,bright)
 box(0,1.059,.354,.665,.006,.006,satin)
 box(0,1.047,-.305,.65,.028,.025,bright)
 box(0,1.19,-.337,.68,.283,.053,satin)
 box(0,1.192,-.306,.628,.228,.012,shadow)
 box(0,1.244,-.294,.594,.088,.014,seal)
 for(let j=0;j<20;j++)box((j-9.5)*.029,1.246,-.284,.009,.092,.032,bright).rotation.x=.17
 box(0,1.312,-.303,.675,.021,.088,bright)
 box(0,1.333,-.325,.69,.024,.065,shadow)
 box(0,1.345,-.322,.689,.006,.072,bright)
 for(const x of [-.16,.16]){
  for(const k of [-1,1]){
   box(x+k*.076,1.012,-.249,.016,.014,.124,bright)
   box(x+k*.076,1.027,-.188,.016,.041,.013,bright)
   box(x+k*.076,1.371,-.32,.018,.314,.031,shadow)
   box(x+k*.076,1.373,-.302,.008,.316,.005,bright)
  }
  for(const y of [1.32,1.52])box(x,y,-.325,.175,.026,.037,bright)
 }
 finish(body)
}

export function wireBasket(basket:T.Group,index:number){
 for(const side of [-1,1]){
  for(const h of [0,.055,.11]){
   box(side*.128,h,0,.006,h===.11?.01:.005,.407,bright)
   box(0,h,side*.2,.26,h===.11?.01:.005,.007,bright)
  }
  for(let j=0;j<17;j++)box(side*.128,.054,(j-8)*.025,.004,.111,.004,satin)
  for(let j=0;j<11;j++)box((j-5)*.024,.054,side*.20,.004,.111,.004,satin)
  for(let j=1;j<6;j+=2){
   box(side*.128,j*.018,0,.004,.003,.4,shadow)
   box(0,j*.018,side*.20,.256,.003,.004,shadow)
  }
  box(side*.024,.158,.265,.012,.168,.012,bright).rotation.x=.83
  box(side*.024,.219,.324,.012,.012,.036,shadow)
  box(side*.054,.063,.205,.008,.105,.009,bright)
  box(side*.076,.049,-.201,.014,.098,.013,bright)
 }
 for(let i=0;i<11;i++)box((i-5)*.024,-.004,0,.005,.005,.4,bright)
 for(let i=0;i<17;i++)box(0,-.002,(i-8)*.024,.256,.004,.004,satin)
 box(0,.098,.208,.122,.028,.012,shadow)
 for(const x of [-.046,.046])cyl(x,.098,.217,.007,.006,bright).rotation.x=half
 const grip=(z:number,r:number,h:number,c:string)=>cyl(0,.222,z,r,h,c).rotation.x=half
 grip(.455,.029,.247,black)
 grip(.337,.034,.019,seal)
 grip(.353,.03,.011,index?'#c45326':'#1f8790')
 grip(.574,.032,.018,black)
 for(let i=0;i<8;i++)grip(.374+i*.025,.0305,.007,'#384248')
 finish(basket)
}

const colliderMaterial=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false})
function colliders(parent:T.Group,parts:[number,number,number,number,number,number][]){
 const group=new T.Group()
 for(const [x,y,z,w,h,d] of parts){
  const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),colliderMaterial)
  mesh.position.set(x,y,z);group.add(mesh)
 }
 parent.add(group)
 return group
}
export function fryerColliders(body:T.Group){
 return colliders(body,[
  [0,.45,0,.68,.85,.69],[0,1.14,-.33,.68,.38,.055],
  [-.33,.974,0,.035,.18,.69],[.33,.974,0,.035,.18,.69],
  [0,.974,.33,.68,.18,.035],[0,.974,0,.02,.18,.62]
 ])
}
export function basketColliders(basket:T.Group){
 return colliders(basket,[[0,0,0,.256,.01,.40],[0,.222,.455,.058,.058,.247]])
}
