import * as T from 'three'
import {canvas} from './art'

export const sunrise=8*60,nightfall=20*60
const dayLength=nightfall-sunrise,dayMinutes=1440
export const sunPath=new T.Vector3(),moonPath=new T.Vector3()
const cloudTint=new T.Color(),cloudNight=new T.Color('#64768f'),cloudDay=new T.Color('#fff1dd'),cloudDusk=new T.Color('#d7a094')
let sunDisc:T.Sprite,moonDisc:T.Sprite
const clouds:{sprite:T.Sprite,phase:number,cycles:number,height:number,z:number}[]=[]

function disc(moon:boolean){
 const map=canvas(48,48,c=>{
  for(let y=0;y<48;y++)for(let x=0;x<48;x++){
   const dx=x-23.5,dy=y-23.5,r=Math.hypot(dx,dy)
   if(r>22)continue
   c.fillStyle=r<=9?(moon?'#eff4ff':'#fff4ca'):moon?'#adccf5':'#ffd78a'
   c.globalAlpha=r<=9?1:r<=12?.28:r<=17?.11:.045
   if(moon&&r<=8&&((dx+3)**2+(dy+2)**2<5||(dx-3)**2+(dy-3)**2<9))c.globalAlpha=.73
   c.fillRect(x,y,1,1)
  }
 })
 return new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,fog:false}))
}

export function buildSkyWeather(scene:T.Scene){
 sunDisc=disc(false);sunDisc.name='sunDisc';sunDisc.scale.setScalar(14)
 moonDisc=disc(true);moonDisc.name='moonDisc';moonDisc.scale.setScalar(11)
 for(const sprite of [sunDisc,moonDisc]){sprite.renderOrder=-5;scene.add(sprite)}
 const patterns=[
  [[5,10,38,5],[11,7,30,5],[17,4,14,7],[30,8,19,4],[38,11,15,3]],
  [[4,11,47,5],[10,8,31,5],[16,5,14,8],[25,3,14,9],[39,9,15,4]],
  [[7,10,46,5],[13,7,15,7],[23,5,19,7],[34,8,18,5],[47,11,12,4]]
 ]
 for(const [index,phase,cycles,height,z,width] of [[0,.22,2,18,-54,23],[1,.59,1,28,-62,21],[2,.89,2,20,48,20],[1,.39,3,32,55,17]]){
  const map=canvas(64,22,c=>{
   const pattern=patterns[index]
   c.fillStyle='#b4c3ce'
   for(const [x,y,w,h] of pattern)c.fillRect(x,y+2,w,h)
   c.fillStyle='#e7e4dc'
   for(const [x,y,w,h] of pattern)c.fillRect(x,y,w,h)
   c.fillStyle='#f9f4e5'
   for(const [x,y,w] of pattern.slice(1,4))c.fillRect(x+2,y,Math.max(1,w-5),2)
  })
  const sprite=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,fog:false}))
  sprite.scale.set(width,width*22/64,1);sprite.name='passingCloud';sprite.renderOrder=-4
  clouds.push({sprite,phase,cycles,height,z});scene.add(sprite)
 }
}

export function skyWeatherFrame(minute:number,daylight:number,twilight:number){
 const dayProgress=T.MathUtils.clamp((minute-sunrise)/dayLength,0,1)
 // Ease the east-to-west sweep so the daylight arc peaks around 13:00.
 const sunT=dayProgress+.343*dayProgress*(1-dayProgress)
 const nightProgress=T.MathUtils.euclideanModulo(minute-nightfall,dayMinutes)/dayLength
 const moonT=T.MathUtils.clamp(nightProgress,0,1)
 sunPath.set(54*(1-2*sunT),1.7+35*4*sunT*(1-sunT),-52)
 moonPath.set(54*(1-2*moonT),2.1+31*4*moonT*(1-moonT),53)
 if(sunDisc){
  sunDisc.position.copy(sunPath);moonDisc.position.copy(moonPath)
  sunDisc.material.opacity=T.MathUtils.smoothstep(dayProgress,0,.06)*(1-T.MathUtils.smoothstep(dayProgress,.94,1))
  moonDisc.material.opacity=.86*T.MathUtils.smoothstep(moonT,0,.06)*(1-T.MathUtils.smoothstep(moonT,.94,1))
  sunDisc.visible=sunDisc.material.opacity>0;moonDisc.visible=moonDisc.material.opacity>0
 }
 cloudTint.copy(cloudNight).lerp(cloudDay,daylight).lerp(cloudDusk,twilight*.72)
 for(const {sprite,cycles,phase,height,z} of clouds){
  const travel=T.MathUtils.euclideanModulo(cycles*minute/dayMinutes+phase,1)
  const edge=T.MathUtils.smoothstep(travel,0,.21)*(1-T.MathUtils.smoothstep(travel,.79,1))
  sprite.position.set(-77+154*travel,height,z)
  sprite.material.color.copy(cloudTint)
  sprite.material.opacity=edge*(.29+daylight*.42)
 }
}
