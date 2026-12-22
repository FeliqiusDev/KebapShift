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
let input:Actions|undefined
let moveId:number|null=null,lookId:number|null=null,lastX=0,lastY=0
const heldButtons=new Map<number,string>()
function resetMove(){moveId=null;mobileMovement.x=mobileMovement.z=0;thumb.style.transform='translate(-50%,-50%)'}
export function clearMobile(){
 resetMove();lookId=null;heldButtons.clear();keys.delete('ShiftLeft');keys.delete('ControlLeft');input?.cancel()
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
 stick.addEventListener('pointerdown',e=>{if(!touchMode||!actions.enabled()||moveId!==null)return;e.preventDefault();moveId=e.pointerId;stick.setPointerCapture(e.pointerId);move(e)})
 stick.addEventListener('pointermove',e=>{if(e.pointerId===moveId)move(e)})
 for(const event of ['pointerup','pointercancel','lostpointercapture'] as const)stick.addEventListener(event,e=>{if(e.pointerId===moveId)resetMove()})
 canvas.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch'||!actions.enabled()||lookId!==null)return;e.preventDefault();lookId=e.pointerId;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId)})
 canvas.addEventListener('pointermove',e=>{if(e.pointerId!==lookId||!actions.enabled())return;actions.look((e.clientX-lastX)*1.5,(e.clientY-lastY)*1.5);lastX=e.clientX;lastY=e.clientY})
 for(const event of ['pointerup','pointercancel','lostpointercapture'] as const)canvas.addEventListener(event,e=>{if(e.pointerId===lookId)lookId=null})
 for(const button of controls.querySelectorAll<HTMLButtonElement>('[data-control]')){
 const id=button.dataset.control!
 button.addEventListener('pointerdown',e=>{
 if(!touchMode||id!=='pause'&&!actions.enabled())return
 e.preventDefault();button.setPointerCapture(e.pointerId);heldButtons.set(e.pointerId,id);button.classList.add('pressed')
 if(id==='use')actions.use()
 else if(id==='alt')actions.alternate()
 else if(id==='jump')actions.jump()
 else if(id==='throw')actions.throwStart()
 else if(id==='sprint')keys.add('ShiftLeft')
 else if(id==='crouch')keys.add('ControlLeft')
 else if(id==='pause')actions.pause()
 else if(id==='emote')actions.emote()
 })
 const release=(e:PointerEvent,cancelled:boolean)=>{
 if(heldButtons.get(e.pointerId)!==id)return
 heldButtons.delete(e.pointerId);button.classList.remove('pressed')
 if(id==='throw'){if(cancelled)actions.cancel();else actions.throwEnd()}
 if(id==='sprint')keys.delete('ShiftLeft')
 if(id==='crouch')keys.delete('ControlLeft')
 }
 button.addEventListener('pointerup',e=>release(e,false))
 button.addEventListener('pointercancel',e=>release(e,true))
 button.addEventListener('lostpointercapture',e=>release(e,true))
 }
 document.querySelectorAll<HTMLElement>('#belt > div').forEach((slot,i)=>slot.addEventListener('pointerdown',e=>{if(touchMode&&actions.enabled()){e.preventDefault();actions.slot(i)}}))
 document.addEventListener('keydown',e=>{if(touchMode&&actions.enabled()&&/^(Key[WASD]|Arrow(Up|Down|Left|Right))$/.test(e.code)){document.body.classList.add('touch-keyboard');resetMove()}})
 stick.addEventListener('pointerdown',()=>document.body.classList.remove('touch-keyboard'))
 window.addEventListener('blur',clearMobile)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clearMobile()})
}
