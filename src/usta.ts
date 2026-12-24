import * as T from 'three'
import {canvas} from './art'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const charcoal=0x302a29,brass=0xc69b56
export const choices={
 outfit:['Klassik','Olive & Leinen','Nachtblau','Bordeaux'],
 skin:['Hell','Warm','Bronze','Dunkel'],
 hair:['Haarkranz','Kurz','Seitenscheitel','Glatze'],
 facial:['Schnauzer','Vollbart','Dreitagebart','Rasiert','Feiner Schnurrbart'],
 glasses:['Ohne','Brille']
}
export type Look=Record<keyof typeof choices,number>
export const tones=[0xe2af8d,0xc58a68,0x965c42,0x673e32]
const guestHairColors=[0x493733,0x382a26,0x292225,0x5d3b2b,0x352a26,0xb38a51]
function portraitMap(look:Look,female=0){
 return canvas(128,64,c=>{
 const rect=(color:string,x:number,y:number,w:number,h:number)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 const skin='#'+tones[look.skin].toString(16)
 rect(skin,0,0,128,64)
 const hair=female?'#'+guestHairColors[female].toString(16):look.hair===2?'#493733':'#9a9082'
 if(female||look.hair!==3){
 rect(hair,0,15,44,21);rect(hair,84,15,44,21)
 rect(hair,43,20,3,11);rect(hair,82,20,3,11)
 if(female||look.hair>0)rect(hair,0,0,128,17)
 if(look.hair===2)for(let i=0;i<8;i++)rect(hair,44+i*4,16,5,7-i*.78)
 }
 if(!female)for(let i=0;i<3;i++)rect('#541d153d',56+i,21+i*2,16-i*2,1)
 for(const x of [56,72]){
 rect('#511a1744',x-5,28,10,7)
 rect('#46302b',x-4,27,9,female?1:2);rect('#22140d',x-3,26,6,1)
 rect('#402726',x-4,31,8,2);rect(female?'#eadaca':'#d5b39a',x-3,31,6,1)
 rect('#271b1a',x-1,31,2,2)
 rect('#682b2366',x-3,34,6,1);rect('#bc503f40',x-4,35,8,3)
 if(look.glasses){c.strokeStyle='#352b21';c.lineWidth=1.2;c.strokeRect(x-5,29,10,6);rect('#efe1c042',x-4,30,8,2)}
 }
 if(look.glasses)rect('#382624',61,31,6,1)
 rect('#602c245c',61,32,1,6);rect('#ffe4b02e',63,32,2,6)
 rect('#572619',60,38,3,1);rect('#572619',65,38,3,1)
 if(look.facial===1||look.facial===2){
 const beard=look.facial===1?'#777068':'#37282540'
 rect(beard,42,39,10,19);rect(beard,76,39,10,19);rect(beard,42,45,44,17)
 }
 if(look.facial<2)for(let i=0;i<10;i++)for(const dir of [-1,1]){
 const y=39+Math.floor(i*i/23)
 rect('#41332c',64+dir*i,y,2,4);rect(i%3?'#a99f8d':'#d6c6b0',64+dir*i,y,1,3)
 }
 if(look.facial===4){
 rect('#38251f',60,40,8,1)
 rect('#644639',61,39,6,1)
 }
 rect(female?'#8f4e4b':'#5c3029',59,43,10,1);rect(female?'#bc777b':'#e9b38c70',61,44,6,1)
 let seed=3187
 for(let i=0;i<6800;i++){seed=seed*16807%2147483647;rect(i%2?'#19080616':'#ffe6c015',seed%128,(seed>>9)%64,1,1)}
 })
}
const fabric=canvas(64,64,c=>{
 let seed=119
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){
 seed=seed*16807%2147483647
 const k=213+Math.floor(seed/2147483647*42)
 c.fillStyle='rgb('+k+','+k+','+k+')';c.fillRect(x,y,1,1)
 }
})
const cloth=new T.MeshLambertMaterial({map:fabric,vertexColors:true,flatShading:true})
const parts:T.BufferGeometry[]=[]
function piece(geo:T.BufferGeometry,color:number,x:number,y:number,z:number,rx=0,rz=0){
 const g=geo.index?geo.toNonIndexed():geo
 const rgb=new T.Color(color),n=g.attributes.position.count
 const attr=new T.BufferAttribute(new Float32Array(n*3),3)
 for(let i=0;i<n;i++)attr.setXYZ(i,rgb.r,rgb.g,rgb.b)
 g.setAttribute('color',attr)
 g.rotateX(rx);g.rotateZ(rz);g.translate(x,y,z);parts.push(g)
}
function flush(parent:T.Group){
 const mesh=new T.Mesh(mergeGeometries(parts),cloth)
 parent.add(mesh);parts.splice(0)
}
function box(c:number,x:number,y:number,z:number,w:number,h:number,d:number,rz=0,rx=0){
 piece(new T.BoxGeometry(w,h,d),c,x,y,z,rx,rz)
}
function oval(c:number,x:number,y:number,z:number,w:number,h:number,d:number,rz=0){
 piece(new T.SphereGeometry(1,12,8).scale(w,h,d),c,x,y,z,0,rz)
}
function tube(c:number,x:number,y:number,z:number,a:number,b:number,h:number,rz=0,rx=0){
 piece(new T.CylinderGeometry(a,b,h,12),c,x,y,z,rx,rz)
}
const courierOrange=0xda702d,courierTrim=0x342c2b,courierAccent=0x7daca3
function courierPrint(parent:T.Group,text:string,width:number,height:number,y:number,z:number,back=false){
 const map=canvas(192,back?110:52,c=>{
  c.fillStyle='#442c27';c.fillRect(0,0,c.canvas.width,c.canvas.height)
  c.fillStyle='#fff9ed';c.font=back?'900 76px monospace':'900 34px Arial'
  c.textAlign='center';c.textBaseline='middle'
  c.fillText(text,96,c.canvas.height/2,170)
  c.fillStyle='#9dc4b7';c.fillRect(12,c.canvas.height-7,back?168:47,3)
 })
 const label=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshLambertMaterial({map}))
 label.position.set(0,y,z);label.rotation.y=back?Math.PI:0;parent.add(label)
}
function courierGear(head:T.Group,chest:T.Group){
 const shell=new T.SphereGeometry(1,12,8,0,Math.PI*2,0,Math.PI*.60).scale(.177,.159,.186)
 piece(shell,courierOrange,0,.060,-.013)
 box(0xe38a44,0,.045,.171,.252,.024,.102,0,-.12)
 box(courierTrim,0,.034,.176,.241,.011,.10)
 for(const side of [-1,1]){
  box(courierTrim,side*.138,-.054,.031,.023,.163,.024,side*-.20,-.26)
  box(courierAccent,side*.152,.074,-.068,.022,.024,.077)
 }
 box(courierTrim,0,-.124,.069,.222,.015,.022)
 flush(head)

 box(courierTrim,0,1.173,-.26,.472,.50,.29)
 box(0xbb552d,0,1.19,-.272,.438,.484,.304)
 box(courierOrange,0,1.232,-.433,.423,.385,.037)
 box(0xed8949,0,1.44,-.277,.436,.061,.32,0,-.07)
 box(courierTrim,0,1.352,-.451,.368,.021,.012)
 box(courierAccent,0,1.072,-.456,.398,.039,.013)
 for(const side of [-1,1]){
  box(courierTrim,side*.156,1.228,.200,.033,.326,.059,side*.08,-.24)
  box(0xb9c2ad,side*.151,1.286,.249,.039,.057,.015,side*.08)
  box(0xef8d4a,side*.224,1.20,-.30,.036,.246,.197)
  box(courierTrim,side*.179,1.041,-.458,.032,.056,.018)
 }
 flush(chest)
 courierPrint(chest,'LieferAli',.302,.083,1.294,.245)
 courierPrint(chest,'LA',.292,.169,1.219,-.453,true)
}
export function createUsta(look:Look,guest=false,female=0,courier=false){
 const skin=tones[look.skin],shadow=skin
 let [red,apron,edge]=[[0x952429,0x202e38,0x364556],[0x3e5443,0xb79567,0x77583e],[0x324766,0x15191e,0x3b4050],[0xd1bb93,0x721d25,0x9f4338]][look.outfit]
 if(female){
 const palette=[[0x88564c,0x413033],[0x5e7184,0x343e4c],[0x7d6853,0x4c3b35],[0x496b62,0x314941],[0x79637f,0x4f4057]]
 ;[red,edge]=palette[female-1]
 }
 if(courier){red=courierOrange;edge=courierTrim}
 const root=new T.Group(),head=new T.Group(),arms:T.Group[]=[],legs:T.Group[]=[],elbows:T.Group[]=[],knees:T.Group[]=[],wrists:T.Group[]=[],ankles:T.Group[]=[]
 root.name=courier?'LieferAli':guest?'Gast':'Hasan Usta'
 if(female){root.scale.set(.91,.97,.94);root.userData.female=true}
 head.name='head'
 const hips=new T.Group(),hipBody=new T.Group(),chest=new T.Group(),chestBody=new T.Group()
 hips.name="hips";chest.name="chest";hips.position.y=.90;hipBody.position.y=-.90;hips.add(hipBody);root.add(hips)
 chest.position.y=1.03;chestBody.position.y=-1.03;chest.add(chestBody);hipBody.add(chest)
 chestBody.add(head);head.position.set(0,1.595,.044)
 const skull=new T.SphereGeometry(1,14,12)
 const pos=skull.attributes.position
 for(let i=0;i<pos.count;i++){
 const y=pos.getY(i),z=pos.getZ(i),x=pos.getX(i)
 const nose=Math.max(0,1-Math.abs(x)*4)*Math.max(0,1-Math.abs(y+.22)*3)
 pos.setXYZ(i,x*.15,y*.182,z*.156+(z>0?nose*.036:0))
 skull.attributes.uv.setX(i,skull.attributes.uv.getX(i)+.25)
 }
 skull.computeVertexNormals()
 head.add(new T.Mesh(skull,new T.MeshLambertMaterial({map:portraitMap(look,female)})))
 for(const s of [-1,1])oval(skin,s*.147,-.008,.015,.022,.042,.026)
 if(female){
 const hair=guestHairColors[female]
 oval(hair,0,.097,-.037,.157,.111,.16)
 oval(hair,0,.004,-.103,.152,.147,.079)
 for(const side of [-1,1]){
 const length=female===1||female===4?.18:female===5?.12:.08
 oval(hair,side*.132,-.018-length*.28,-.04,.046,length,.093,side*.09)
 if(female!==3)oval(brass,side*.153,-.044,.023,.013,.021,.012)
 }
 if(female===2)oval(hair,0,.087,-.174,.092,.093,.092)
 if(female===3){oval(hair,0,-.055,-.166,.074,.135,.066);oval(hair,.025,-.185,-.167,.067,.117,.06,-.2)}
 if(female===4)oval(hair,0,-.151,-.099,.147,.177,.067)
 if(female===5)oval(hair,-.071,.084,.085,.098,.064,.083,-.18)
 }
 if(!guest){
 tube(0xf0b337,-.155,.076,.021,.005,.005,.166,-.05,-.32)
 tube(0xde6453,-.15,.157,-.006,.006,.006,.017,-.05,-.32)
 }
 flush(head)
 tube(shadow,0,-.16,-.028,.083,.089,.147)
 flush(head)
 tube(red,0,1.206,0,female?.207:.222,female?.233:.266,.449)
 oval(red,0,1.37,0,.26,.085,.189)
 tube(edge,0,1.439,0,.105,.119,.024)
 if(guest){
 tube(red,0,.92,0,female?.232:.266,.25,.19)
 tube(edge,0,.85,0,.258,.262,.048)
 oval(0x252e40,0,.815,0,.246,.13,.194)
 if(female){
 box(edge,0,1.2,.226,.018,.39,.012)
 for(let j=0;j<4;j++)oval(0xc5ac86,0,1.08+j*.08,.24,.011,.011,.007)
 for(const side of [-1,1])box(edge,side*.112,1.07,.228,.11,.015,.017,side*.12)
 }else if(!courier){
 for(const s of [-1,1])tube(0xeee7d0,s*.066,1.31,.229,.007,.007,.178,s*.09,.11)
 box(edge,0,1.059,.237,.263,.096,.038)
 }
 flush(chestBody)
 }else{
 oval(apron,0,1.10,.025,.273,.22,.249)
 box(apron,0,1.17,.23,.397,.287,.063)
 box(edge,0,1.309,.262,.395,.009,.007)

 box(edge,0,1.029,.285,.289,.123,.022)
 box(apron,0,1.022,.297,.276,.096,.008)
 box(brass,0,1.059,.304,.059,.011,.003)
 for(const s of [-1,1]){
 box(apron,s*.155,1.37,.152,.048,.052,.319,0,.56)
 box(brass,s*.155,1.325,.268,.062,.047,.009)
 box(apron,s*.155,1.325,.274,.047,.027,.005)
 box(edge,s*.18,.85,.261,.008,.31,.009,s*.09)
 }
 flush(chestBody)
 const logo=canvas(144,44,c=>{
 c.textAlign='center';c.font='italic 900 25px Arial';if(look.outfit===1){c.fillStyle='#302622';c.fillRect(0,0,144,44)}c.fillStyle='#ffecc2';c.fillText('KEBAP',39,28,67)
 c.fillStyle='#ffae44';c.fillText('SHIFT',110,28,56)
 c.fillRect(6,33,133,2)
 })
 const print=new T.Mesh(new T.PlaneGeometry(.373,.114),new T.MeshBasicMaterial({map:logo,transparent:true}))
 print.position.set(0,1.22,.266);chestBody.add(print)
 }
 if(courier)courierGear(head,chestBody)
 // Separate pelvis and apron skirt, allowing independent hip movement.
 oval(0x303641,0,.855,-.015,.247,.165,.191)
 if(!guest){
 box(apron,0,.832,.229,.464,.42,.055)
 box(edge,0,.635,.258,.46,.008,.006)
 }
 flush(hipBody)
 for(const s of [-1,1]){
 const arm=new T.Group();arms.push(arm);chestBody.add(arm);arm.position.set(.248*s,1.35,0)
 oval(courier?courierTrim:red,s*.012,-.056,0,.091,.132,.104,s*.2)
 tube(courier?courierTrim:red,s*.034,-.138,0,.088,.084,.144,s*.18)
 tube(edge,s*.048,-.208,0,.091,.09,.04,s*.18)
 tube(skin,s*.06,-.285,.009,.068,.061,.14,s*.12,-.14)
 oval(skin,s*.065,-.348,.027,.063,.071,.061)
 flush(arm)
 const elbow=new T.Group()
 elbow.position.set(s*.065,-.348,.027);arm.add(elbow);elbows.push(elbow)
 tube(skin,s*.067,-.46,.079,.063,.041,.258,0,-.41)
 flush(elbow)
 elbow.children[0].position.copy(elbow.position).negate()
 const wrist=new T.Group();wrist.position.set(s*.001,-.235,.108);elbow.add(wrist);wrists.push(wrist)
 oval(skin,s*.066,-.615,.153,.045,.077,.056)
 for(let j=0;j<4;j++)oval(skin,s*.06,-.674+j*.005,.122+j*.022,.015,.047,.013,-s*.26)
 oval(skin,s*.036,-.616,.191,.021,.043,.022,-s*.35)
 if(s===1){
 tube(charcoal,.067,-.538,.112,.049,.048,.043,0,-.41)
 tube(brass,.067,-.529,.154,.034,.034,.016,0,Math.PI/2)
 tube(0xe8dbc4,.067,-.529,.164,.028,.028,.006,0,Math.PI/2)
 box(charcoal,.067,-.52,.17,.004,.02,.004)
 box(charcoal,.06,-.526,.17,.015,.004,.004)
 }
 flush(wrist)
 wrist.children[0].position.copy(elbow.position).add(wrist.position).negate()
 const leg=new T.Group();hipBody.add(leg);legs.push(leg);leg.position.set(s*.123,.9,0)
 tube(0x303641,0,-.221,0,.122,.093,.51)
 flush(leg)
 const knee=new T.Group();knee.position.set(0,-.465,0);leg.add(knee);knees.push(knee)
 tube(0x242b33,0,-.621,0,.099,.085,.405)
 flush(knee)
 knee.children[0].position.copy(knee.position).negate()
 const ankle=new T.Group();ankle.position.set(0,-.33,0);knee.add(ankle);ankles.push(ankle)
 oval(0x201e20,0,-.804,.044,.098,.081,.166)
 box(0x151415,0,-.872,.045,.18,.049,.294)
 flush(ankle)
 ankle.children[0].position.copy(knee.position).add(ankle.position).negate()
 }
 function dispose(){
 root.removeFromParent()
 root.traverse(m=>{if(m instanceof T.Mesh){m.geometry.dispose();if(m.material!==cloth){m.material.map?.dispose();m.material.dispose()}}})
 }
 return {root,head,hips,chest,arms,legs,elbows,knees,wrists,ankles,dispose}
}
