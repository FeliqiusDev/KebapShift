import {keys} from './input'

export const mobileDevice=()=>matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0&&(matchMedia('(any-pointer: coarse)').matches||/Android|iPhone|iPad/i.test(navigator.userAgent)||navigator.platform==='MacIntel')
export let touchMode=mobileDevice()
export function detectTouch(){if(!touchMode){touchMode=true;document.body.classList.add('touch-mode');document.dispatchEvent(new Event('input-mode-change'))}}
if(touchMode)document.body.classList.add('touch-mode')
document.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')detectTouch()},{capture:true})

const controls=document.getElementById('mobileControls')!
const stick=document.getElementById('moveStick')!
const thumb=document.getElementById('moveThumb')!
const canvas=document.querySelector('canvas')!
export const mobileMovement={x:0,z:0}
type Actions={enabled:()=>boolean;look:(x:number,y:number)=>void;use:()=>void;alternate:()=>void;jump:()=>void;throwStart:()=>void;throwEnd:()=>void;cancel:()=>void;slot:(i:number)=>void;pause:()=>void;emote:()=>void}
let resetLook=()=>{}
let input:Actions|undefined
let moveId:number|null=null,lookId:number|null=null,lastX=0,lastY=0
const heldButtons=new Map<number,string>()
function resetMove(){moveId=null;mobileMovement.x=mobileMovement.z=0;thumb.style.transform='translate(-50%,-50%)'}
export function clearMobile(){
 resetMove();resetLook();heldButtons.clear();keys.delete('ShiftLeft');keys.delete('ControlLeft');input?.cancel()
 controls.querySelectorAll('.pressed').forEach(el=>el.classList.remove('pressed'))
}
export function mobileFrame(visible:boolean,interactive:boolean){
 const show=touchMode&&visible
 if(!show||!interactive){if(moveId!==null||lookId!==null||heldButtons.size)clearMobile()}
 controls.hidden=!show
 controls.classList.toggle('cinematic',!interactive)
}
function move(e:PointerEvent){
 const r=stick.getBoundingClientRect(),radius=r.width*.34
 let x=(e.clientX-r.left-r.width/2)/radius,z=(e.clientY-r.top-r.height/2)/radius
 const length=Math.hypot(x,z)
 if(length>1){x/=length;z/=length}
 mobileMovement.x=Math.abs(x)<.08?0:x;mobileMovement.z=Math.abs(z)<.08?0:z
 thumb.style.transform='translate(calc(-50% + '+x*radius+'px),calc(-50% + '+z*radius+'px))'
}
export function setupMobile(actions:Actions){
 input=actions
 const tasks=document.createElement('div')
 tasks.id='tasks'
 document.body.append(tasks)
 function layout(){
  if(touchMode)tasks.append(...document.querySelectorAll('#tutorial,#openNotice,#closeNotice'))
 }
 layout()
 document.addEventListener('input-mode-change',layout)
 stick.addEventListener('pointerdown',e=>{if(!touchMode||!actions.enabled()||moveId!==null)return;e.preventDefault();moveId=e.pointerId;stick.setPointerCapture(e.pointerId);move(e)})
 stick.addEventListener('pointermove',e=>{if(e.pointerId===moveId){if(!e.buttons)resetMove();else move(e)}})
 for(const event of ['pointerup','pointercancel','lostpointercapture'] as const)stick.addEventListener(event,e=>{if(e.pointerId===moveId)resetMove()})
 const right=document.getElementById('mobileActions')!
 const knob=document.getElementById('lookThumb')!
 let x0=0,y0=0,drag=false,charging=false,timer=0
 let vx=0,vy=0,lastTime=0
 resetLook=()=>{
  clearTimeout(timer)
  lookId=null
  vx=vy=0
  knob.style.transform=''
 }
 function rotate(now:number){
  if(lookId===null)return
  const dt=Math.min(50,now-lastTime)
  lastTime=now
  if(actions.enabled())actions.look(vx*dt*.48,vy*dt*.48)
  requestAnimationFrame(rotate)
 }
 for(const surface of [canvas,right]){
  surface.addEventListener('pointerdown',e=>{
   if(e.pointerType!=='touch'||!actions.enabled()||lookId!==null)return
   e.preventDefault()
   lookId=e.pointerId
   x0=lastX=e.clientX
   y0=lastY=e.clientY
   drag=charging=false
   surface.setPointerCapture(e.pointerId)
   timer=window.setTimeout(()=>{
    if(lookId===e.pointerId&&!drag&&actions.enabled()){
     charging=true
     actions.throwStart()
    }
   },300)
   if(surface===right){
    lastTime=performance.now()
    requestAnimationFrame(rotate)
   }
  })
  surface.addEventListener('pointermove',e=>{
   if(e.pointerId!==lookId||!actions.enabled())return
   const x=e.clientX-x0,y=e.clientY-y0,length=Math.hypot(x,y)
   if(!drag&&length<10)return
   drag=true
   clearTimeout(timer)
   if(surface===right){
    const radius=right.clientWidth*.31
    vx=x/Math.max(radius,length)
    vy=y/Math.max(radius,length)
    knob.style.transform='translate(calc(-50% + '+vx*radius+'px),calc(-50% + '+vy*radius+'px))'
   }else actions.look((e.clientX-lastX)*1.5,(e.clientY-lastY)*1.5)
   lastX=e.clientX
   lastY=e.clientY
  })
  for(const event of ['pointerup','pointercancel','lostpointercapture'] as const)surface.addEventListener(event,e=>{
   if(e.pointerId!==lookId)return
   resetLook()
   if(event!=='pointerup'||!actions.enabled())actions.cancel()
   else if(charging)actions.throwEnd()
   else if(!drag&&Math.hypot(e.clientX-x0,e.clientY-y0)<10)actions.use()
  })
 }
 document.getElementById('mobilePause')!.addEventListener('click',()=>actions.pause())
 document.querySelectorAll<HTMLElement>('#belt > div').forEach((slot,i)=>slot.addEventListener('pointerdown',e=>{if(touchMode&&actions.enabled()){e.preventDefault();actions.slot(i)}}))
 document.addEventListener('keydown',e=>{if(touchMode&&actions.enabled()&&/^(Key[WASD]|Arrow(Up|Down|Left|Right))$/.test(e.code)){document.body.classList.add('touch-keyboard');resetMove()}})
 stick.addEventListener('pointerdown',()=>document.body.classList.remove('touch-keyboard'))
 // Recover even when the browser drops capture during a system gesture.
 for(const event of ['pointerup','pointercancel'] as const){
  window.addEventListener(event,e=>{if(e.pointerId===moveId)resetMove()},true)
 }
 window.addEventListener('touchend',e=>{if(!e.touches.length)clearMobile()},{passive:true})
 window.addEventListener('touchcancel',clearMobile)
 window.addEventListener('pagehide',clearMobile)
 window.addEventListener('resize',clearMobile)
 window.addEventListener('blur',clearMobile)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clearMobile()})
}
