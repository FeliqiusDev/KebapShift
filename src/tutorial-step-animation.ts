// Watch the shared title so main, unlock, closing and recovery guides all use
// the same transition. Text equality prevents restarts on per-frame updates.
const panel=document.getElementById('tutorial')!
const title=document.getElementById('tutorialTitle')!
const banner=document.createElement('div')
banner.id='tutorialStepArrival';banner.hidden=true;banner.setAttribute('aria-hidden','true')
banner.style.cssText='position:fixed;left:50%;top:50%;z-index:26;pointer-events:none;box-sizing:border-box;color:#ffe6a2;text-align:center;text-shadow:2px 2px #241a10;background:#201c16f0;border:1px solid #e8c680;padding:12px 16px;box-shadow:4px 4px #0007;transform:translate(-50%,-50%);white-space:normal'
document.body.append(banner)
let last='',animation:Animation|null=null,frame=0
function stop(){
 animation?.cancel();animation=null;banner.hidden=true;title.style.visibility=''
}
function update(){
 frame=0
 if(panel.hidden){stop();return}
 const text=title.textContent?.trim()??''
 if(!text||text===last)return
 last=text;stop()
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const rect=title.getBoundingClientRect()
 if(!rect.width||!rect.height)return
 const font=getComputedStyle(title)
 banner.textContent=text;banner.style.font=font.font
 banner.style.width=Math.min(360,innerWidth-32)+'px'
 banner.hidden=false;title.style.visibility='hidden'
 const width=banner.getBoundingClientRect().width
 const scale=Math.min(1,rect.width/width)
 const dx=rect.left+rect.width/2-innerWidth/2,dy=rect.top+rect.height/2-innerHeight/2
 const transform=(x:number,y:number,s:number,angle=0)=>'translate(calc(-50% + '+x+'px),calc(-50% + '+y+'px)) scale('+s+') rotate('+angle+'deg)'
 animation=banner.animate([
  {offset:0,transform:transform(0,20,.78),opacity:0},
  {offset:.14,transform:transform(0,0,1.15),opacity:1},
  {offset:.23,transform:transform(0,0,1.22,-3),opacity:1},
  {offset:.31,transform:transform(0,0,1.15,3),opacity:1},
  {offset:.40,transform:transform(0,0,1.05,-1.5),opacity:1},
  {offset:.52,transform:transform(0,0,1),opacity:1},
  {offset:.65,transform:transform(dx*.15,dy*.15,.96),opacity:1},
  {offset:.94,transform:transform(dx,dy,scale),opacity:1},
  {offset:1,transform:transform(dx,dy,scale),opacity:0}
 ],{duration:1450,easing:'ease-in-out',fill:'both',delay:document.getElementById('tutorialStamp')?.hidden?0:450})
 const current=animation
 current.onfinish=()=>{if(animation===current)stop()}
}
function schedule(){if(!frame)frame=requestAnimationFrame(update)}
new MutationObserver(schedule).observe(title,{childList:true,subtree:true,characterData:true})
new MutationObserver(schedule).observe(panel,{attributes:true,attributeFilter:['hidden']})
window.addEventListener('resize',stop)
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
