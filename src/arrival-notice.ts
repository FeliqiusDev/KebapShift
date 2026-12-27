import {tr} from './i18n'

const duration=3200
const regular=document.getElementById('guestArrival')!
const courier=document.getElementById('courierArrival')!
type Arrival={index:number;name:string;courier:boolean;remaining:number;vip?:boolean}
let active:Arrival|undefined
let shown=-1,until=0,timer:number|undefined

export function showArrival(index:number,name:string,isCourier:boolean,remaining=duration,vip=false){
 if(index<=shown||remaining<=0)return
 shown=index
 active={index,name,courier:isCourier,remaining,vip}
 until=performance.now()+remaining
 window.clearTimeout(timer)
 regular.hidden=courier.hidden=true
 const notice=isCourier?courier:regular
 notice.querySelector('small')!.textContent=tr(vip?'VIP-Kunde':isCourier?'Eilige Abholung':'Neuer Gast')
 notice.querySelector('strong')!.textContent=name
 notice.style.animationDuration=remaining+'ms'
 void notice.offsetWidth
 notice.hidden=false
 timer=window.setTimeout(()=>{notice.hidden=true;active=undefined},remaining)
}
export function arrivalSnapshot(){
 const remaining=until-performance.now()
 return active&&remaining>0?{...active,remaining}:undefined
}
export function mirrorArrival(arrival?:Arrival){
 if(arrival)showArrival(arrival.index,arrival.name,arrival.courier,Math.min(duration,arrival.remaining),arrival.vip)
}
export function resetArrival(){
 window.clearTimeout(timer);active=undefined;until=0;shown=-1
 regular.hidden=courier.hidden=true
}
