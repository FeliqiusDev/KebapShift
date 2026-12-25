export const keys=new Set<string>()
export function input(look:(x:number,y:number)=>void,use:()=>void,jump:()=>void,hotkey:(key:string)=>void,rightUse:()=>void,enabled:()=>boolean=()=>true,leftPress:()=>void=use,leftRelease:()=>void=()=>{},keyboardMode:()=>boolean=()=>false){
 const gameCanvas=document.querySelector('canvas')
 const active=()=>enabled()&&document.pointerLockElement===gameCanvas&&!document.hidden&&document.hasFocus()
 document.addEventListener('mousedown',e=>{if(!active())return;if(e.button===0)leftPress();if(e.button===2)rightUse()})
 document.addEventListener('mouseup',e=>{if(e.button===0&&active())leftRelease()})
 document.addEventListener('contextmenu',e=>{if(active())e.preventDefault()})
 document.addEventListener('wheel',e=>{if(active()&&e.deltaY)hotkey(e.deltaY>0?'next':'prev')})
 document.addEventListener('keydown',e=>{
 if(!active()&&!keyboardMode())return
 e.preventDefault();keys.add(e.code);if(e.code==='Space'&&!e.repeat)jump()
 if(!e.repeat&&/^(Digit[123]|KeyQ|KeyF|KeyT)$/.test(e.code))hotkey(e.code)
 if(e.code==='KeyE'&&!e.repeat)use()
 if(e.code==='KeyR'&&!e.repeat)rightUse()
 })
 document.addEventListener('keyup',e=>{
 keys.delete(e.code)
 if(e.code==='KeyF'&&(active()||keyboardMode()))hotkey('ReleaseF')
 if(e.code==='KeyT'&&(active()||keyboardMode()))hotkey('ReleaseT')
 if(e.code==='KeyQ'&&(active()||keyboardMode()))hotkey('ReleaseQ')
 })
 document.addEventListener('mousemove',e=>{if(active()&&Number.isFinite(e.movementX)&&Number.isFinite(e.movementY))look(e.movementX,e.movementY)})
 window.addEventListener('blur',()=>keys.clear())
 document.addEventListener('visibilitychange',()=>{if(document.hidden)keys.clear()})
}
