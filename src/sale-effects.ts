import {rewardPing} from './audio'
import {localized} from './i18n'

type RewardKind='cash'|'xp'|'tip'
type Particle={kind:RewardKind,amount:number,age:number,flight:number,x:number,y:number,tilt:number,ping?:number}
type Collect=(kind:RewardKind,amount:number)=>void
const layer=document.querySelector<HTMLCanvasElement>('#saleParticles')!
const ctx=layer.getContext('2d')!
const message=document.getElementById('saleReward')!
const title=document.getElementById('saleTitle')!
const cashText=document.getElementById('cashAward')!
const xpText=document.getElementById('xpAward')!
const tipAward=document.getElementById('tipAward')!
const tipText=document.getElementById('tipAmount')!
const cashTarget=document.getElementById('cashBillAnchor')!
const billPulse=document.getElementById('cashBillPulse')!
const xpTarget=document.getElementById('xpBadge')!
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
const particles:Particle[]=[]
let collect:Collect|undefined,noticeTime=0
let cashPulse:Animation|undefined,xpPulse:Animation|undefined
function pulseTarget(kind:RewardKind){
 const xp=kind==='xp',target=xp?xpTarget:billPulse
 const previous=xp?xpPulse:cashPulse
 previous?.cancel()
 const glow=xp?'#83cfff':kind==='tip'?'#ffdd83':'#baff8c'
 const pulse=target.animate([
  {scale:xp?'1.11':'1.16',filter:'brightness(1.7) drop-shadow(0 0 6px '+glow+')'},
  {scale:xp?'1.17':'1.23',filter:'brightness(1.42) drop-shadow(0 0 5px '+glow+')',offset:.19},
  {scale:'1',filter:'brightness(1) drop-shadow(0 0 0 transparent)'}
 ],{duration:190,easing:'ease-out'})
 pulse.id=xp?'xp-orb-impact':'cash-bill-impact'
 if(xp)xpPulse=pulse
 else cashPulse=pulse
}

const bill=[
 '11111111111','12222222221','12324442321','12245542221','12245542221','12324442321','12222222221','11111111111'
]
const orb=[
 '000111000','001222100','012333210','123443321','123433221','122332221','012222210','001222100','000111000'
]
const colors={
 cash:['','#163524','#328357','#83d46b','#a8f180','#e5ffd3'],
 xp:['','#142e58','#3475cc','#6bc6ff','#ddf8ff'],
 tip:['','#50320d','#c38e2d','#ffe27c','#ffc945','#fff5b9']
}

function sprite(kind:RewardKind){
 const pattern=kind==='xp'?orb:bill
 const image=document.createElement('canvas')
 image.width=pattern[0].length;image.height=pattern.length
 const g=image.getContext('2d')!
 pattern.forEach((row,y)=>[...row].forEach((pixel,x)=>{
  if(pixel==='0')return
  g.fillStyle=colors[kind][Number(pixel)];g.fillRect(x,y,1,1)
 }))
 return image
}
const sprites={cash:sprite('cash'),xp:sprite('xp'),tip:sprite('tip')}

export function showSaleReward(cents:number,xp:number,tip:number,moneyText:(amount:number)=>string,onCollect:Collect){
 localized(title,'Bestellung stimmt!')
 cashText.textContent='+'+moneyText(cents)
 xpText.textContent=`+${xp} XP`
 tipAward.hidden=tip===0
 tipText.textContent='+'+moneyText(tip)
 message.hidden=false
 message.classList.remove('pop');void message.offsetWidth;message.classList.add('pop')
 noticeTime=1.36;collect=onCollect
 if(reducedMotion.matches){
  onCollect('cash',cents);onCollect('xp',xp)
  if(tip)onCollect('tip',tip)
  rewardPing(false,0);rewardPing(true,1)
  return
 }
 layer.hidden=false
 const size=Math.min(innerWidth,innerHeight)
 const goldBills=tip>0?(tip>=150?2:1):0
 for(let i=0;i<12+goldBills;i++){
  const kind=i>=12?'tip':i%2===0?'cash':'xp'
  const value=kind==='tip'?tip:kind==='cash'?cents:xp,n=kind==='tip'?i-12:Math.floor(i/2)
  const count=kind==='tip'?goldBills:6
  const angle=i*2*Math.PI/(12+goldBills)+(Math.random()-.5)*.24
  const distance=Math.min(152,size*.25)*(.66+Math.random()*.34)
  particles.push({kind,amount:Math.floor(value*(n+1)/count)-Math.floor(value*n/count),age:-i*.015,
   flight:.54+i*.029,x:Math.cos(angle)*distance,y:Math.sin(angle)*distance,tilt:Math.sin(angle)*1.25})
 }
}

export function resetSaleRewards(){
 particles.length=0;collect=undefined;noticeTime=0
 cashPulse?.cancel();xpPulse?.cancel();cashPulse=xpPulse=undefined
 layer.hidden=message.hidden=true
}

export function updateSaleRewards(dt:number){
 if(noticeTime>0){noticeTime-=dt;if(noticeTime<=0)message.hidden=true}
 if(!particles.length)return
 const width=innerWidth,height=innerHeight
 if(layer.width!==width||layer.height!==height){layer.width=width;layer.height=height}
 ctx.clearRect(0,0,width,height)
 ctx.imageSmoothingEnabled=false
 const target=(node:HTMLElement)=>{
  const box=node.getBoundingClientRect()
  return {x:box.x+box.width/2,y:box.y+box.height/2,visible:box.width>0}
 }
 const cash=target(cashTarget),targets={cash,xp:target(xpTarget),tip:cash}
 const burst=.29
 for(const particle of particles){
  particle.age+=dt
  const {kind,age,flight}=particle,end=targets[kind]
  if(age<0)continue
  const visible=end.visible&&!reducedMotion.matches
  if(particle.ping!==undefined||age>=burst+flight||!visible){
   if(particle.ping===undefined){
    particle.ping=0;collect?.(kind,particle.amount)
    if(visible){pulseTarget(kind);rewardPing(kind==='xp',Math.round(flight*100))}
   }
   particle.ping+=dt
   if(visible&&particle.ping<.21){
    const t=particle.ping/.21
    ctx.globalAlpha=1-t
    ctx.fillStyle=colors[kind][3]
    for(let i=0;i<6;i++){
     const angle=i*Math.PI/3
     ctx.fillRect(Math.round(end.x+Math.cos(angle)*(4+t*19)),Math.round(end.y+Math.sin(angle)*(4+t*19)),3,3)
    }
    ctx.globalAlpha=1
   }
   continue
  }
  const outward=1-(1-Math.min(1,age/burst))**3
  const toward=Math.max(0,(age-burst)/flight)
  const pull=toward**2.5
  const x=width/2+particle.x*outward,y=height/2+particle.y*outward
  const bend=4*pull*(1-pull)
  const scale=(kind==='xp'?2.1:2.4)*(1-.42*pull)*(width<600?.83:1)
  const image=sprites[kind]
  ctx.save()
  ctx.translate(Math.round(x+(end.x-x)*pull+particle.y*.31*bend),Math.round(y+(end.y-y)*pull-particle.x*.31*bend))
  ctx.rotate(particle.tilt*Math.sin(outward*2.7+toward*2)*(1-pull))
  ctx.drawImage(image,-image.width*scale/2,-image.height*scale/2,image.width*scale,image.height*scale)
  ctx.restore()
 }
 for(let i=particles.length-1;i>=0;i--)if((particles[i].ping??0)>=.21)particles.splice(i,1)
 if(!particles.length)layer.hidden=true
}
