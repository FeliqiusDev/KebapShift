import * as T from 'three'
import {solid} from './world'
import {box as b,cyl,shape,scene,sign,canvas,shade} from './art'

export const deskDisplay={x:4.87,y:1.168,z:6.922,width:.58,height:.363}
const charcoal='#22262b',edge='#3c4248',black='#14181d'
const deskTop=.8125
export function buildComputerDesk(){
 const x=4.67,z=7.07,width=1.86,depth=.89,top=deskTop
 const coating='#272a2b',trim='#383c3d',steel='#282d30'
 solid(x,z,width,depth)
 shade(x,z,width,depth)
 // Matte laminate with a narrow edge band above the steel underframe.
 b(x,top-.021,z,width-.01,.036,depth-.01,coating)
 b(x,top-.004,z,width,.008,depth,'#303335')
 for(const side of [-1,1]){
  b(x,top-.023,z+side*(depth/2-.005),width-.008,.035,.01,trim)
  b(x+side*(width/2-.005),top-.023,z,.01,.035,depth-.018,coating)
 }
 for(const offset of [-.745,.745]){
  const leg=x+offset
  b(leg,.063,z,.10,.043,.762,steel)
  b(leg,.087,z,.092,.012,.728,trim)
  for(const direction of [-1,1]){
   const end=z+direction*.337
   b(leg,.057,end,.105,.044,.074,'#202426')
   cyl(leg,.023,end,.036,.034,'#131617')
   cyl(leg,.044,end,.017,.016,'#485053')
  }
  b(leg,.419,z+.069,.093,.66,.073,steel)
  b(leg+.044,.424,z+.068,.008,.648,.058,trim)
  b(leg,.739,z,.116,.032,.638,steel)
  b(leg,.756,z+.07,.142,.014,.254,trim)
 }
 b(x,.744,z+.181,1.52,.045,.055,steel)
 b(x,.765,z+.181,1.52,.009,.05,trim)
}

function cable(points:number[][]){
 const path=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)))
 scene.add(new T.Mesh(new T.TubeGeometry(path,15,.0035,5,false),new T.MeshLambertMaterial({color:0x171719})))
}
export function buildDeskComputer(target:(id:string,...args:number[])=>void,power:(...args:[number,number,number,number,number,number,string])=>void){
 const {x,y,z,width,height}=deskDisplay
 // A broad low foot, central stem and thin panel with a thicker bottom lip.
 cyl(x,.825,7.045,.18,.022,black).scale.z=.094
 cyl(x,.841,7.045,.177,.015,edge).scale.z=.092
 cyl(x,1.005,7.053,.027,.325,charcoal)
 b(x,1.172,7.003,.239,.181,.071,charcoal)
 b(x,y-.009,z+.029,width+.033,height+.051,.049,charcoal)
 b(x,y-height/2-.016,z+.003,width+.03,.027,.017,black)
 for(let i=0;i<5;i++)b(x-.22+i*.021,y-height/2-.025,z+.051,.012,.003,.008,edge)
 power(x-.266,y-height/2-.018,z-.005,.009,.004,.008,'#92d998')
 const screen=sign(x,y,z,width,height,['Kebab OS'],Math.PI,'#102921','#92efa1')
 target('computer',x,y-.009,z+.025,width+.033,height+.051,.077)
 // Desktop tower with drive bay, ports, embossed side panel and lower grille.
 for(const x of [3.97,4.15])for(const z of [6.95,7.33])b(x,deskTop+.004,z,.033,.008,.035,black)
 b(4.06,1.072,7.14,.254,.504,.482,charcoal)
 b(4.06,1.072,6.901,.24,.498,.017,edge)
 b(4.06,1.065,6.888,.204,.466,.016,black)
 for(let i=0;i<9;i++)b(4.06,.877+i*.017,6.876,.167,.006,.003,edge)
 for(let i=0;i<2;i++)b(4.06,1.199+i*.041,6.877,.166,.027,.011,charcoal)
 b(4.002,1.19,6.869,.022,.005,.006,edge)
 for(let i=0;i<2;i++)b(4.022+i*.034,1.284,6.877,.022,.009,.004,'#646b6b')
 cyl(4.12,1.283,6.872,.017,.007,edge).rotation.x=Math.PI/2
 power(4.12,1.283,6.866,.008,.006,.004,'#87cc7a')
 b(4.191,1.058,7.164,.013,.323,.334,edge)
 for(let i=0;i<8;i++)b(4.199,1.16-i*.027,7.224,.004,.006,.113,black)
 target('computer',4.06,1.071,7.13,.263,.505,.493)
 // Low wired keyboard with a separate number pad and printed legends.
 b(x,.832,6.801,.49,.038,.193,charcoal)
 const board=canvas(476,164,c=>{
  c.fillStyle='#24282c';c.fillRect(0,0,476,164)
  const unit=20
  function key(label:string,col:number,row:number,width=1,height=1){
   const x=Math.round(7+col*unit),y=Math.round(6+row*24),w=Math.round(width*unit)-2,h=Math.round(height*24)-3
   c.fillStyle='#15191b';c.fillRect(x,y,w,h)
   c.fillStyle='#3d4448';c.fillRect(x+1,y+1,w-2,h-5)
   c.fillStyle='#565e63';c.fillRect(x+2,y+2,w-4,2)
   c.fillStyle='#e2e8e7';c.font=(label.length>2?'6':'10')+'px monospace';c.textAlign='center'
   c.fillText(label,x+w/2,y+12)
   if(!label&&width>3)c.fillRect(x+w/2-9,y+10,18,1)
  }
  function row(y:number,entries:(string|[string,number])[]){
   let x=0
   for(const entry of entries){
    const [label,width]=typeof entry==='string'?[entry,1]:entry
    key(label,x,y,width);x+=width
   }
  }
  key('Esc',0,0)
  for(let i=0;i<12;i++)key('F'+(i+1),1.75+i+.37*Math.floor(i/4),0)
  for(const [i,label] of ['Druck','Rollen','Pause'].entries())key(label,15.5+i,0)
  row(1.35,['^','1','2','3','4','5','6','7','8','9','0','ß','´',['←',2]])
  row(2.35,[['Tab',1.5],'Q','W','E','R','T','Z','U','I','O','P','Ü','+'])
  row(3.35,[['Caps',1.75],'A','S','D','F','G','H','J','K','L','Ö','Ä','#'])
  // ISO Enter has a taller body and a wider top that reaches the Q row.
  key('↵',13.75,2.35,1.25,2)
  c.fillStyle='#15191b';c.fillRect(277,62,7,21)
  c.fillStyle='#3d4448';c.fillRect(278,63,8,17)
  row(4.35,[['Shift',1.25],'<','Y','X','C','V','B','N','M',',','.','-',['Shift',2.75]])
  row(5.35,[['Strg',1.25],['Win',1.25],['Alt',1.25],['',6.25],['AltGr',1.25],['Win',1.25],['Menü',1.25],['Strg',1.25]])
  for(const [i,label] of ['Einfg','Pos1','Bild↑','Entf','Ende','Bild↓'].entries())key(label,15.5+i%3,1.35+Math.floor(i/3))
  key('↑',16.5,4.35)
  for(const [i,label] of ['←','↓','→'].entries())key(label,15.5+i,5.35)
  for(const [i,label] of ['Num','/','*','−','7','8','9','4','5','6','1','2','3'].entries()){
   const row=i<4?0:1+Math.floor((i-4)/3)
   key(label,19+(i<4?i:(i-4)%3),1.35+row)
  }
  key('+',22,2.35,1,2);key('↵',22,4.35,1,2)
  key('0',19,5.35,2);key(',',21,5.35)
  for(let i=0;i<3;i++){c.fillStyle=i===0?'#99bc83':'#4c5659';c.fillRect(421+i*12,16,4,2)}
 })
 const plate=new T.Mesh(new T.PlaneGeometry(.475,.178),new T.MeshLambertMaterial({map:board}))
 plate.rotation.set(-Math.PI/2,0,Math.PI);plate.position.set(x,.853,6.801);scene.add(plate)
 // Sculpted two-button mouse, centre seam, and ribbed scroll wheel.
 const mx=4.51,mz=6.801
 b(mx,.815,mz,.123,.009,.159,'#353a3d')
 shape(new T.SphereGeometry(1,12,8),mx,.83,mz,.054,.03,.072,black)
 shape(new T.SphereGeometry(1,12,8),mx,.844,mz+.016,.05,.024,.051,edge)
 b(mx,.863,mz+.044,.003,.003,.048,black)
 cyl(mx,.862,mz+.021,.010,.009,black).rotation.z=Math.PI/2
 for(let i=0;i<3;i++)b(mx,.873,mz+.014+i*.007,.01,.002,.003,'#686d72')
 cable([[mx,.827,mz+.069],[mx-.022,.819,6.94],[4.42,.823,7.17],[4.06,.966,7.385]])
 cable([[x,.831,6.899],[5.09,.818,6.93],[5.16,.821,7.12],[4.08,.94,7.385]])
 return screen
}
