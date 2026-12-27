import {scene} from './art'
import {street} from './layout'
import {createUsta,type Look} from './usta'
import {secondsToClosing,workHours} from './day'
import {streetSpawnPoint} from './street-spawn'
import {registerNpcBody} from './npc-collision'

const outfits:[Look,number][]=[
 [{outfit:1,skin:3,hair:1,facial:3,glasses:0},2],
 [{outfit:2,skin:1,hair:2,facial:2,glasses:0},0],
 [{outfit:3,skin:2,hair:1,facial:3,glasses:1},0],
 [{outfit:0,skin:0,hair:2,facial:3,glasses:0},4]
]
const walkers=outfits.map(([look,hair])=>{
 const walker=createUsta(look,true,hair)
 registerNpcBody(()=>walker.root.visible?{x:walker.root.position.x,z:walker.root.position.z,radius:.26}:null)
 walker.root.name='sidewalkPedestrian'
 walker.root.visible=false
 scene.add(walker.root)
 return {...walker,direction:0,speed:0,phase:0}
})
const nextInterval=()=>8+Math.random()*12
const sidewalkEnd=street.fogEnd+.5
let arrival=nextInterval()

function enter(direction:number){
 const available=walkers.filter(walker=>!walker.root.visible)
 const walker=available[Math.floor(Math.random()*available.length)]
 const spawn=streetSpawnPoint(direction as -1|1)
 const speed=1.35+Math.random()*.32
 if((sidewalkEnd+Math.abs(spawn.x))/speed>=secondsToClosing())return
 walker.root.position.set(spawn.x,0,spawn.z)
 walker.root.rotation.y=direction*Math.PI/2
 walker.direction=direction
 walker.speed=speed
 walker.phase=0
 walker.root.visible=true
}

export function pedestrianFrame(dt:number){
 for(const walker of walkers){
  if(!walker.root.visible)continue
  const {root,legs,arms,knees,elbows}=walker
  const distance=walker.speed*dt
  root.position.x+=distance*walker.direction
  if(Math.abs(root.position.x)>=sidewalkEnd){root.visible=false;continue}
  walker.phase+=distance*7.3
  root.position.y=.018*(1-Math.cos(walker.phase*2))
  for(let i=0;i<2;i++){
   const stride=Math.sin(walker.phase+i*Math.PI)
   legs[i].rotation.x=.38*stride
   knees[i].rotation.x=.30*Math.max(0,-stride)
   arms[i].rotation.x=-.24*stride
   elbows[i].rotation.x=-.09-.12*Math.max(0,stride)
  }
 }
 if(!workHours())return
 arrival-=dt
 if(arrival>0)return
 arrival=nextInterval()
 const open=[-1,1].filter(direction=>!walkers.some(walker=>walker.root.visible&&walker.direction===direction))
 if(!open.length)return
 const direction=open[Math.floor(Math.random()*open.length)]
 enter(direction)
 if(open.length===2&&Math.random()<.24)enter(-direction)
}
