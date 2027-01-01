import * as T from 'three'
import {box,canvas,cyl,group} from './art'
import {attachLever} from './door-handles'
import {currentLanguage} from './i18n'
import {doorLockDepth,doorLockX,doorLockY,type Door} from './world'

const chalk='#d3d5cb',zinc='#9ca5a6',edge='#788385',black='#262b2c'

function staffPlate(){
 const paint=(c:CanvasRenderingContext2D)=>{
  c.fillStyle='#eeeae1';c.fillRect(0,0,96,124)
  c.fillStyle='#202222'
  c.beginPath();c.roundRect(31,35,32,28,8);c.fill()
  c.fillRect(39,59,18,14)
  for(const [x,y] of [[31,31],[40,24],[49,22],[58,27]]){
   c.beginPath();c.roundRect(x,y,6,26,3);c.fill()
  }
  c.save();c.translate(61,56);c.rotate(.4)
  c.beginPath();c.roundRect(-1,-16,8,22,4);c.fill()
  c.restore()
  c.strokeStyle='#c1342a';c.lineWidth=7
  c.beginPath();c.arc(48,47,30,0,Math.PI*2);c.stroke()
  const lines=currentLanguage()==='de'?['NUR','PERSONAL']:['STAFF','ONLY']
  c.font='900 18px monospace';c.textAlign='center'
  c.fillText(lines[0],48,96,80);c.fillText(lines[1],48,114,80)
 }
 const map=canvas(96,124,paint)
 document.addEventListener('language-change',()=>{
  paint(map.image.getContext('2d')!)
  map.needsUpdate=true
 })
 return new T.MeshLambertMaterial({map})
}

export function buildStaffDoor(door:Door,leaf:T.Group){
 const {w,h,hinge}=door
 const frame=new T.Group()
 frame.name='staffDoorFrame'
 frame.position.set(door.x,door.y,door.z)
 group(frame)
 for(const side of [-1,1]){
  const x=side*(w/2+.025)
  box(x,.008,0,.06,h+.052,.182,chalk)
  for(const face of [-1,1])box(x,.013,face*.092,.083,h+.067,.018,chalk)
  box(side*(w/2+.005),.01,.026,.008,h,.018,black)
 }
 box(0,h/2+.029,0,w+.12,.068,.186,chalk)
 for(const side of [-1,1])box(0,h/2+.031,side*.094,w+.14,.077,.014,chalk)
 box(0,h/2+.002,.026,w,.009,.017,black)

 leaf.name='staffDoorLeaf'
 group(leaf)
 box(0,0,0,w-.018,h-.019,.053,zinc)
 for(const side of [-1,1]){
  box(0,0,side*.027,w-.035,h-.033,.006,zinc)
  // Narrow rebated returns on the sheet-metal leaf.
  for(const x of [-1,1])box(x*(w/2-.022),0,side*.028,.014,h-.028,.009,edge)
  for(const y of [-1,1])box(0,y*(h/2-.02),side*.029,w-.048,.014,.008,edge)
  const lock=doorLockX(door)
  box(lock,-.055,side*.035,.066,.079,.014,black)
  box(lock,-.055,side*.072,.041,.039,.069,black)
  box(lock,doorLockY,side*.037,.057,.063,.015,black)
  cyl(lock,doorLockY,side*(doorLockDepth-.013),.020,.025,'#c7ccc7').rotation.x=Math.PI/2
  box(lock,doorLockY,side*doorLockDepth,.006,.016,.004,black)
 }
 const latchX=-hinge*(w/2-.008)
 box(latchX,-.11,0,.014,.226,.041,'#b3bcb9')
 box(latchX,-.055,0,.019,.027,.02,edge)
 for(const y of [-.77,.76]){
  box(hinge*(w/2-.037),y,.032,.063,.106,.017,edge)
  cyl(hinge*(w/2-.008),y,.045,.02,.129,'#aeb6b4')
  cyl(hinge*(w/2-.008),y+.061,.045,.018,.009,black)
 }

 const material=staffPlate()
 for(const side of [-1,1]){
  const y=.43,z=side*.035
  box(0,y,z,.307,.395,.009,edge)
  box(0,y,side*.04,.299,.387,.005,'#c8d0cf')
  const board=new T.Mesh(new T.PlaneGeometry(.276,.356),material)
  board.name='staffOnlySign'
  board.position.set(0,y,side*.044)
  board.rotation.y=side<0?Math.PI:0
  leaf.add(board)
  for(const x of [-.143,.143])for(const dy of [-.181,.181])
   cyl(x,y+dy,side*.044,.003,.003,edge).rotation.x=Math.PI/2
 }
 for(const side of [-1,1])attachLever(leaf,doorLockX(door),-.055,side*.105,hinge,black,()=>door.open)
 group(null)
}
