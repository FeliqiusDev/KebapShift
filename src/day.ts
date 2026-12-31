import {entered} from './progression'
import {requestClosingTutorial,finishClosingTutorial} from './secondary-tutorials'
import {electrical,mains,supplied} from './electricity'
import {tr,currentLanguage} from './i18n'
import {recordAction} from './server-game'
import {morning,closingTime,openingDelay,emptyTotals,type DayState} from './rules'
import {fadeSleepAudio} from './audio'
import {tutorialActive} from './tutorial-state'
const startDay=(number=1):DayState=>({number,minute:morning,open:false,openingWait:openingDelay,...emptyTotals()})
type RecapPhase='review'|'shift'|'fade'|'dawn'
let day=startDay(),phase:RecapPhase|null=null,phaseTime=0,mirrored=false,last=''
const hud=document.getElementById('dayHud')!
const clock=document.getElementById('dayClock')!
const sign=document.getElementById('shopStatus')!
const signLabel=document.getElementById('shopStatusLabel')!
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
let signPulse:Animation|undefined
const closing=document.getElementById('closeNotice')!
const opening=document.getElementById('openNotice')!
const mainPowerTask=document.getElementById('mainPowerTask')!
const morningLightsTask=document.getElementById('morningLightsTask')!
const openShopTask=document.getElementById('openShopTask')!
const lastGuestsTask=document.getElementById('lastGuestsTask')!
let openingCompleted=false
const tutorialPanel=document.getElementById('tutorial')!
const placeChecklist=()=>document.documentElement.style.setProperty('--tutorial-bottom',Math.ceil(tutorialPanel.getBoundingClientRect().bottom+8)+'px')
new ResizeObserver(placeChecklist).observe(tutorialPanel)
new MutationObserver(placeChecklist).observe(tutorialPanel,{attributes:true,attributeFilter:['hidden']})




const recap=document.getElementById('dayRecap')!
const recapButton=document.getElementById('nextDay') as HTMLButtonElement
const shopTask=document.getElementById('closeShopTask')!
const lightsTask=document.getElementById('lightsOffTask')!
const sleepTask=document.getElementById('closingSleep')!
export const daySnapshot=()=>({...day})
export function restoreDay(state?:DayState,mirror=false){
 day=state?{...state}:startDay()
 openingCompleted=!!state&&(state.served+state.missed>0||state.open&&state.openingWait===0)
 day.openingWait??=day.open?0:openingDelay
 if(!mirror){setPhase(null);mirrored=false;last='';recap.hidden=true}
}
export const shopOpen=()=>day.open
export const workHours=()=>day.minute>=morning&&day.minute<closingTime
export const secondsToClosing=()=>Math.max(0,closingTime-day.minute)
export const acceptingGuests=(tutorialFirst=false)=>shopOpen()&&mains()&&(workHours()||tutorialFirst)&&!day.openingWait
export const clockMinutes=()=>day.minute
export function setClockMinutes(minute:number){day.minute=minute}
export function toggleShop(){day.open=!day.open;if(!day.open&&day.minute>=closingTime)requestClosingTutorial()}
export const sleepActive=()=>phase!==null
export const recapPhase=()=>phase
const lightsDisconnected=()=>![0,1,2].some(supplied)
export function recordSale(cents:number){day.sales+=cents;if(cents)day.served++;else day.missed++}
export function recordExpense(cents:number){day.expenses+=cents}
export function recordMiss(){day.missed++}
export function sleepHint(guestsInside:boolean){
 if(day.minute<closingTime)return 'Schlafen ab 20:00'
 if(day.open)return 'Erst den Laden schließen'
 if(!lightsDisconnected())return 'Licht im Sicherungskasten ausschalten'
 if(guestsInside)return 'Warte, bis die Gäste draußen sind'
 return 'Schlafen'
}
export function beginSleep(guestsInside:boolean){
 if(sleepActive()||sleepHint(guestsInside)!=='Schlafen')return
 setPhase('review')
 showRecap()
 document.dispatchEvent(new Event('day-recap-open'))
}
export function mirrorSleep(next:RecapPhase|null){
 mirrored=true
 if(next===phase)return
 setPhase(next)
 if(next==='review')showRecap()
 if(next==='shift'){
  recap.querySelector('#recapPrevious')!.textContent=String(day.number)
  recap.querySelector('#recapCurrent')!.textContent=String(day.number+1)
  recap.querySelector('#recapTitle')!.setAttribute('aria-label',tr('Tag')+' '+(day.number+1))
 }
 if(next==='dawn')showMorning()
}
function setPhase(next:RecapPhase|null){
 phase=next;phaseTime=0
 recap.dataset.phase=next??''
 fadeSleepAudio(next==='review'||next==='shift'||next==='fade')
}
recapButton.addEventListener('click',()=>{
 if(phase!=='review'||mirrored)return
 recapButton.disabled=true
 recap.querySelector('#recapPrevious')!.textContent=String(day.number)
 recap.querySelector('#recapCurrent')!.textContent=String(day.number+1)
 recap.querySelector('#recapTitle')!.setAttribute('aria-label',tr('Tag')+' '+(day.number+1))
 setPhase('shift')
 document.dispatchEvent(new Event('day-recap-continue'))
})
function showMorning(){
 recap.querySelector('#morningTitle')!.textContent=tr('Tag')+' '+day.number
}
function showRecap(){
 const money=(cents:number)=>(cents<0?'−':'')+'$'+(Math.abs(cents)/100).toFixed(2)
 const net=day.sales-day.expenses
 recap.querySelector('#recapCurrent')!.textContent=String(day.number)
 recap.querySelector('#recapPrevious')!.textContent=''
 recap.querySelector('#recapTitle')!.setAttribute('aria-label',tr('Tag')+' '+day.number)
 const stats=[['Einnahmen',money(day.sales)],['Ausgaben',money(day.expenses)],['Tagesergebnis',(net>0?'+':'')+money(net)],
 ['Bediente Gäste',day.served],['Verpasste Bestellungen',day.missed]] as const
 recap.querySelector('dl')!.replaceChildren(...stats.map(([label,value],i)=>{
  const row=document.createElement('div'),name=document.createElement('dt'),amount=document.createElement('dd')
  row.style.setProperty('--delay',`${1.15+i*.19}s`)
  if(i===2)row.dataset.net=net<0?'loss':'gain'
  name.textContent=tr(label);amount.textContent=String(value);row.append(name,amount)
  return row
 }))
 recapButton.disabled=mirrored
 recapButton.hidden=mirrored
 recap.querySelector<HTMLElement>('#recapHostWait')!.hidden=!mirrored
 recap.hidden=false
 if(!mirrored)recap.focus({preventScroll:true})
}
export function dayFrame(dt:number,fastClock=false){
 if(phase){
  phaseTime+=dt
  if(phase==='shift'&&phaseTime>=.72){
   setPhase('fade')
  }else if(phase==='fade'&&phaseTime>=1.2){
   recordAction({type:'sleep'})
   finishClosingTutorial()
   day=startDay(day.number+1);openingCompleted=false
   if(electrical.breakers.slice(0,3).every(on=>!on))electrical.breakers.fill(true,0,3)
   electrical.breakers[3]=false
   document.dispatchEvent(new Event('lighting-change'))
   setPhase('dawn');showMorning()
   document.dispatchEvent(new Event('day-ended'))
  }else if(phase==='dawn'&&phaseTime>=1.7){
   setPhase(null);recap.hidden=true
   document.dispatchEvent(new Event('day-recap-finished'))
  }
  return true
 }
 if(day.openingWait&&(workHours()||tutorialActive())){
  day.openingWait=mains()&&day.open?Math.max(0,day.openingWait-dt):openingDelay
 }
 day.minute=Math.min(1440,day.minute+dt*(fastClock?25:1))
 if(day.minute>=closingTime)requestClosingTutorial()
 return false
}
export function presentDay(visible:boolean,guestsInside:boolean){
 hud.hidden=!visible
 recap.hidden=!visible||!sleepActive()
 const morningLights=[0,1,2].every(supplied)
 if(day.open&&mains()&&morningLights)openingCompleted=true
 opening.hidden=!visible||sleepActive()||!entered()||day.minute>=closingTime||openingCompleted
 mainPowerTask.dataset.done=String(mains())
 morningLightsTask.dataset.done=String(morningLights)
 openShopTask.dataset.done=String(day.open)
 closing.hidden=!visible||sleepActive()||day.minute<closingTime
 lastGuestsTask.dataset.done=String(!guestsInside)




 const lightsOff=lightsDisconnected()
 shopTask.dataset.done=String(!day.open)
 lightsTask.dataset.done=String(lightsOff)
 sleepTask.hidden=day.open||!lightsOff||guestsInside
 const minute=Math.floor(day.minute)
 const key=[minute,day.open,day.number,currentLanguage()].join('|')
 if(key===last)return
 last=key
 const hours=String(Math.floor(minute/60)%24).padStart(2,'0'),minutes=String(minute%60).padStart(2,'0')
 clock.textContent=tr('Tag')+' '+day.number+' · '+hours+':'+minutes
 const status=tr(day.open?'Geöffnet':'Geschlossen')
 if(signLabel.textContent!==status){signLabel.textContent=status;sign.title=status}
 const open=String(day.open)
 if(sign.dataset.open!==open){
  if(sign.dataset.open!==undefined&&!reducedMotion.matches){
   signPulse?.cancel()
   signPulse=sign.animate([
    {transform:'scale(1)',boxShadow:'0 0 0 0 transparent'},
    {transform:'scale(1.24)',boxShadow:day.open?'0 0 0 4px #9cda8755':'0 0 0 4px #e8817855',offset:.36},
    {transform:'scale(1)',boxShadow:'0 0 0 8px transparent'}
   ],{duration:480,easing:'ease-out'})
  }
  sign.dataset.open=open
 }
}
