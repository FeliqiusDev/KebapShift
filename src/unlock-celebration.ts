import {currentLanguage} from './i18n'
import {recipeUnlockChime} from './audio'

type Unlock={nameEn:string;nameDe:string;art:string;placeholder?:boolean;level:number}
const queue:Unlock[]=[]
let timer=0,active=false
const panel=document.createElement('div')
panel.className='unlock-celebration';panel.hidden=true;panel.setAttribute('role','status')
const style=document.createElement('style')
style.textContent=`
.unlock-celebration[hidden]{display:none}
.unlock-celebration{overflow:visible;max-height:none;position:fixed;z-index:28;top:18%;left:50%;width:min(540px,90vw);transform:translateX(-50%);pointer-events:none;color:#fff0ca;text-align:center;font-family:monospace;filter:drop-shadow(0 5px 8px #000)}
.unlock-celebration h2{color:#ffdc76;text-shadow:3px 3px #553915;font-size:clamp(23px,5vw,36px);letter-spacing:3px;margin:0 0 15px}
.unlock-body{display:flex;align-items:center;justify-content:center;gap:22px;background:#171c18e8;border:2px solid #bb8f42;padding:22px}
.unlock-art{position:relative;width:150px;height:135px;flex-shrink:0;animation:unlock-rise .6s cubic-bezier(.2,.8,.2,1) both}
.unlock-art>div{position:absolute;inset:0;display:grid;place-items:center}
.unlock-art img,.unlock-art svg{width:100%;height:100%;object-fit:contain;image-rendering:pixelated}
.unlock-shadow{filter:brightness(0) opacity(.75)}
.unlock-color{clip-path:inset(0 100% 0 0);animation:unlock-reveal 1.5s 1.8s linear forwards}
.unlock-lock{position:absolute;left:55px;top:49px;width:40px;height:43px;background:#e6bc57;border:3px solid #674715;box-shadow:3px 3px #0008;animation:unlock-lock 2s both}
.unlock-lock:before{content:'';position:absolute;left:6px;top:-25px;width:22px;height:25px;border:5px solid #e6bc57;border-bottom:0;border-radius:12px 12px 0 0}
.unlock-lock:after{content:'';position:absolute;left:15px;top:13px;width:7px;height:16px;background:#674715}
.unlock-sparks{position:absolute;inset:0}
.unlock-sparks i{position:absolute;left:50%;top:50%;width:7px;height:7px;background:#ffe496;opacity:0;animation:unlock-spark .7s 1.7s ease-out both}
.unlock-copy{min-width:0;overflow-wrap:anywhere;text-align:left;max-width:245px;opacity:0;animation:unlock-copy .5s 2s forwards}
.unlock-copy strong{display:block;color:#ffdf83;font-size:clamp(20px,4vw,27px);margin-bottom:8px}
.unlock-copy p{font-size:14px;line-height:1.5;margin:0}
.unlock-celebration.leaving{opacity:0;transition:opacity .4s}
@keyframes unlock-rise{from{transform:translateY(90px);opacity:0}to{transform:none;opacity:1}}
@keyframes unlock-reveal{to{clip-path:inset(0 0 0 0)}}
@keyframes unlock-copy{to{opacity:1}}
@keyframes unlock-lock{0%,30%{transform:none}40%,60%{transform:translateX(-4px) rotate(-8deg)}50%,70%,80%{transform:translateX(4px) rotate(8deg)}85%{opacity:1;transform:scale(1.15)}100%{opacity:0;transform:scale(1.8) rotate(25deg)}}
@keyframes unlock-spark{from{opacity:1;transform:translate(0,0)}to{opacity:0;transform:translate(var(--dx),var(--dy)) rotate(150deg)}}
@media(max-width:480px){.unlock-body{gap:12px;padding:15px}.unlock-art{width:115px;height:125px}.unlock-lock{left:38px}.unlock-copy p{font-size:12px}}
@media(prefers-reduced-motion:reduce){.unlock-celebration *{animation-duration:.01s!important;animation-delay:0s!important}}
`
document.head.append(style);document.body.append(panel)
function playNext(){
 const item=queue.shift()
 if(!item){active=false;panel.hidden=true;return}
 active=true
 const de=currentLanguage()==='de'
 panel.classList.remove('leaving');panel.replaceChildren()
 const heading=document.createElement('h2');heading.textContent=de?'NEU FREIGESCHALTET':'NEW UNLOCK'
 const body=document.createElement('div');body.className='unlock-body'
 const art=document.createElement('div');art.className='unlock-art'
 for(const name of ['unlock-shadow','unlock-color']){
  const layer=document.createElement('div');layer.className=name;layer.innerHTML=item.art;art.append(layer)
 }
 const lock=document.createElement('b');lock.className='unlock-lock';art.append(lock)
 const sparks=document.createElement('div');sparks.className='unlock-sparks'
 for(let i=0;i<12;i++){
  const bit=document.createElement('i'),angle=i*Math.PI/6
  bit.style.setProperty('--dx',Math.cos(angle)*95+'px');bit.style.setProperty('--dy',Math.sin(angle)*85+'px');sparks.append(bit)
 }
 art.append(sparks)
 const copy=document.createElement('div');copy.className='unlock-copy'
 const name=document.createElement('strong');name.textContent=de?item.nameDe:item.nameEn
 const text=document.createElement('p');text.textContent=(de?'Level ':'Level ')+item.level+' · '+(item.placeholder?(de?'Vorschau · demnächst verfügbar':'Preview · coming soon'):(de?'Freigeschaltet! Jetzt im Laden-PC bestellen.':'Unlocked! Order it on the shop computer.'))
 copy.append(name,text);body.append(art,copy);panel.append(heading,body);panel.hidden=false
 recipeUnlockChime()
 timer=window.setTimeout(()=>{panel.classList.add('leaving');timer=window.setTimeout(playNext,450)},4900)
}
export function celebrateUnlock(item:Unlock){queue.push(item);if(!active)playNext()}
export function clearUnlockCelebrations(){window.clearTimeout(timer);queue.length=0;active=false;panel.hidden=true}
