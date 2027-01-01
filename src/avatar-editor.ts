import {Color,SRGBColorSpace,MathUtils} from 'three'
import {avatarCategories,avatarPresets,colorCategories,colorHex,lookColor,outfitAvailable,outfitPrice,outfits,tones,
 type AvatarCategory,type ColorCategory} from './avatar-catalog'
import {look,ownedOutfits,rememberAvatar,selectLook,setRememberAvatar} from './avatar-state'
import {currentLanguage} from './i18n'

const captions:Record<AvatarCategory,[string,string]>={
 outfit:['Outfits','Outfits'],skin:['Hautton','Skin tone'],hair:['Frisuren','Hair'],
 facial:['Bärte','Facial hair'],glasses:['Brillen','Glasses'],eyes:['Augen','Eyes']
}
const words=(de:string,en:string)=>currentLanguage()==='de'?de:en
const name=(category:AvatarCategory,id:number)=>words(...avatarPresets[category][id])
const heading=(category:AvatarCategory)=>words(...captions[category])
const contrast=new Color()
const luminance=(color:Color)=>.2126*color.r+.7152*color.g+.0722*color.b
const naturalColors={
 skin:tones.map(value=>new Color(value)).sort((a,b)=>luminance(b)-luminance(a)),
 hair:[0xe8dec9,0xc0a37e,0x9c6c3e,0x82482e,0x513627,0x33231e,0x181516].map(value=>new Color(value)),
 facial:[0xded7c7,0xb7aa96,0xab7246,0x865039,0x614133,0x392c28,0x1d1a19].map(value=>new Color(value)),
 eyes:[0x91bbc9,0x567d9d,0x658465,0x939366,0x9a753d,0x684832,0x382921].map(value=>new Color(value))
}
function naturalPosition(color:Color,palette:Color[]){
 let distance=Infinity,position=0
 for(let i=0;i<palette.length-1;i++){
  const a=palette[i],b=palette[i+1],dr=b.r-a.r,dg=b.g-a.g,db=b.b-a.b
  const t=MathUtils.clamp(((color.r-a.r)*dr+(color.g-a.g)*dg+(color.b-a.b)*db)/(dr*dr+dg*dg+db*db),0,1)
  const d=(color.r-a.r-t*dr)**2+(color.g-a.g-t*dg)**2+(color.b-a.b-t*db)**2
  if(d<distance){distance=d;position=i+t}
 }
 return Math.round(100*position/(palette.length-1))
}
const rotationIdleDelay=3000,rotationReturnDuration=700
function button(text:string){
 const result=document.createElement('button')
 result.type='button';result.textContent=text
 return result
}
function outfitIcon(id:number){
 const icon=document.createElement('canvas'),outfit=outfits[id]
 icon.width=icon.height=32;icon.setAttribute('aria-hidden','true')
 const c=icon.getContext('2d')!
 c.fillStyle=colorHex(outfit.pants);c.fillRect(9,24,14,7)
 c.fillStyle=colorHex(outfit.shirt);c.fillRect(8,5,16,19);c.fillRect(4,7,24,7)
 c.clearRect(13,5,6,2)
 c.fillStyle=colorHex(outfit.trim)
 c.fillRect(10,6,2,6);c.fillRect(20,6,2,6)
 c.fillStyle=colorHex(outfit.apron);c.fillRect(10,11,12,10)
 c.fillStyle=colorHex(outfit.apron);c.fillRect(8,20,16,9)
 c.fillStyle=colorHex(outfit.trim);c.fillRect(8,20,16,1)
 if(outfit.cut==='stripe')for(let x=10;x<24;x+=3)c.fillRect(x,12,1,16)
 else{c.fillRect(10,23,5,1);c.fillRect(17,23,5,1)}
 if(outfit.cut==='patch'||outfit.cut==='leather')c.fillRect(18,12,3,2)
 return icon
}

export function setupAvatarEditor(editor:HTMLElement,drag:HTMLElement,headIcon:(category:Exclude<AvatarCategory,'outfit'|'skin'>,id:number)=>string,context:()=>{
 active:boolean,saved:boolean,day:number,tutorialDone:boolean,balance:number
},purchase:(id:number)=>boolean){
 let category:AvatarCategory|null=null,preview:number|null=null
 let pointer:number|null=null,lastX=0,lastMove=-Infinity,angle=0
 const headCloseup=()=>category!==null&&category!=='outfit'&&category!=='skin'
 function labelDrag(){
  drag.setAttribute('aria-label',words('Figur drehen. Ziehen oder Pfeiltasten drücken.','Rotate character. Drag or use the arrow keys.'))
  drag.dataset.hint=words('Ziehen zum Drehen','Drag to rotate')
 }
 function rotate(delta:number){
  if(!delta)return
  angle=Math.atan2(Math.sin(angle+delta),Math.cos(angle+delta))
  lastMove=performance.now()
 }
 drag.onpointerdown=e=>{
  if(pointer!==null||e.button!==0)return
  pointer=e.pointerId;lastX=e.clientX;drag.setPointerCapture(e.pointerId)
 }
 drag.onpointermove=e=>{
  if(e.pointerId!==pointer)return
  rotate((e.clientX-lastX)*.013);lastX=e.clientX
 }
 drag.onlostpointercapture=()=>{pointer=null}
 drag.onkeydown=e=>{
  if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return
  e.preventDefault();rotate(e.key==='ArrowRight'?.2:-.2)
 }
 function back(){
  if(!category)return false
  const previous=category
  if(headCloseup())lastMove=-Infinity
  category=null;preview=null;render()
  editor.querySelector<HTMLElement>('[data-category="'+previous+'"]')?.focus()
  return true
 }
 function show(visible:boolean,editing:boolean){
  drag.hidden=!visible
  if(visible)labelDrag()
  if(visible&&editing){render();return}
  category=null;preview=null;editor.closest('aside')?.removeAttribute('data-avatar-detail')
  if(!visible){
   if(pointer!==null&&drag.hasPointerCapture(pointer))drag.releasePointerCapture(pointer)
   pointer=null;lastMove=-Infinity;angle=0
  }
 }
 function rotation(now:number,dt:number){
  const idle=now-lastMove
  if(pointer!==null||idle<rotationIdleDelay)return {angle,manual:true}
  if(idle<rotationIdleDelay+rotationReturnDuration){
   angle=MathUtils.lerp(angle,0,1-Math.exp(-dt*8))
   return {angle,manual:true}
  }
  const automatic=Math.sin(now*.00052)*.33
  angle=MathUtils.lerp(angle,automatic,1-Math.exp(-dt*5))
  return {angle,manual:false}
 }
 function render(){
  editor.closest('aside')?.toggleAttribute('data-avatar-detail',!!category)
  editor.replaceChildren()
  if(!category){
   const grid=document.createElement('div');grid.className='avatar-grid'
   for(const key of avatarCategories){
    const option=button(heading(key));option.dataset.category=key
    option.onclick=()=>{category=key;preview=null;render();editor.querySelector<HTMLElement>('button,input')?.focus()}
    grid.append(option)
   }
   const remember=document.createElement('label'),checkbox=document.createElement('input')
   checkbox.type='checkbox';checkbox.id='remember-look';checkbox.checked=rememberAvatar
   checkbox.onchange=()=>setRememberAvatar(checkbox.checked)
   remember.append(words('Figur auf diesem Gerät 30 Tage merken','Remember character on this device for 30 days'),checkbox)
   editor.append(grid,remember)
   return
  }
  const key=category,selection=look[key]??0
  const title=document.createElement('h2');title.textContent=heading(key)
  const grid=document.createElement('div');grid.className='avatar-grid'
  const layout=document.createElement('div');layout.className='avatar-options'
  const hasColors=(colorCategories as readonly string[]).includes(key)
  if(key==='skin')layout.classList.add('avatar-options-skin')
  const info=document.createElement('div');info.className='avatar-purchase';info.setAttribute('aria-live','polite')
  const {active,saved,day,tutorialDone,balance}=context()
  function showOutfit(id:number){
   info.replaceChildren()
   const price=outfitPrice(id)
   if(price!==undefined){
    const warning=document.createElement('p');warning.textContent=words(
     'Speichere nach dem Kauf. Ohne Speichern geht das Outfit verloren.',
     'Save your game after buying. You’ll lose the outfit if you leave without saving.')
    info.append(warning)
    if(!ownedOutfits.includes(id)){
     const buy=button(words('Kaufen','Buy')+' · $'+(price/100).toFixed(2))
     buy.disabled=!saved||balance<price
     if(buy.disabled){
      const note=document.createElement('p');note.textContent=!saved?words(
       'Starte oder lade einen Online-Spielstand und speichere ihn zuerst.',
       'Start or load an online game and save it before buying.'):words('Zu wenig Guthaben.','Insufficient funds.')
      info.append(note)
     }
     buy.onclick=()=>{if(purchase(id)){selectLook({...look,outfit:id});preview=null;render();editor.querySelector<HTMLElement>('[data-option="'+id+'"]')?.focus()}}
     info.append(buy)
    }
   }else if(!outfitAvailable(id,ownedOutfits,active&&tutorialDone,active?day:1)){
    const note=document.createElement('p');note.textContent=outfits[id].milestone==='tutorial'?
     words('Schließe das Tutorial ab.','Complete the tutorial.'):words('Erreiche Tag 3.','Reach day 3.')
    info.append(note)
   }
  }
  if(key!=='skin')avatarPresets[key].forEach((_,id)=>{
   const option=button(name(key,id));option.dataset.option=String(id)
   option.setAttribute('aria-pressed',String((preview??selection)===id))
   if(key==='outfit'){
    option.prepend(outfitIcon(id))
    const price=outfitPrice(id),available=outfitAvailable(id,ownedOutfits,active&&tutorialDone,active?day:1)
    if(!available){
     const status=document.createElement('small')
     status.textContent=price!==undefined?'$'+(price/100).toFixed(2):outfits[id].milestone==='tutorial'?words('Tutorial','Tutorial'):words('Tag 3','Day 3')
     option.append(status)
    }
   }else{
    const icon=document.createElement('img');icon.src=headIcon(key,id);icon.alt=''
    option.prepend(icon)
   }
   option.onclick=()=>{
    if(key==='outfit'){
     if(outfitAvailable(id,ownedOutfits,active&&tutorialDone,active?day:1)){selectLook({...look,outfit:id});preview=null}
     else preview=id
    }else selectLook({...look,[key]:id})
    render();editor.querySelector<HTMLElement>('[data-option="'+id+'"]')?.focus()
   }
   grid.append(option)
  })
  if(key!=='skin')layout.append(grid)
  if(hasColors)layout.append(colorControls(key as ColorCategory))
  editor.append(title,layout)
  if(key==='outfit'){editor.append(info);showOutfit(preview??selection)}
 }
 function colorControls(key:ColorCategory){
  const controls=document.createElement('div');controls.className='avatar-colors'
  const current=lookColor(look,key),palette=naturalColors[key]
  const natural=document.createElement('input'),hue=document.createElement('input')
  natural.type=hue.type='range';natural.max='100';hue.max='359'
  natural.value=String(naturalPosition(contrast.set(current),palette))
  hue.value=String(Math.round(contrast.getHSL({h:0,s:0,l:0},SRGBColorSpace).h*359))
  natural.dataset.color='natural';hue.dataset.color='rgb'
  natural.style.setProperty('--color-track',`linear-gradient(to bottom,${palette.map(color=>colorHex(color.getHex())).join(',')})`)
  controls.style.setProperty('--current-color',current)
  const applyColor=(value:string)=>{
   controls.style.setProperty('--current-color',value)
   selectLook({...look,colors:{...look.colors,[key]:value}})
  }
  natural.oninput=()=>{
   const index=Number(natural.value)/100*(palette.length-1),start=Math.min(Math.floor(index),palette.length-2)
   applyColor(colorHex(contrast.copy(palette[start]).lerp(palette[start+1],index-start).getHex()))
  }
  hue.oninput=()=>{
   applyColor(colorHex(contrast.setHSL(Number(hue.value)/360,.76,key==='skin'?.65:.47,SRGBColorSpace).getHex()))
  }
  for(const [slider,text] of [[natural,words('Natur','Natural')],[hue,'RGB']] as const){
   const label=document.createElement('label')
   label.append(text,slider);controls.append(label)
  }
  return controls
 }
 document.addEventListener('language-change',()=>{labelDrag();if(!editor.hidden)render()})
 return {show,back,rotation,headCloseup,previewOutfit:()=>preview}
}
