import * as T from 'three'
import {box,canvas,group} from './art'
import {currentLanguage} from './i18n'
import {experienceProgress} from './rules'
import {celebrateUnlock,clearUnlockCelebrations} from './unlock-celebration'

type Recipe={key:string;level:number;price:string;en:string;de:string;descriptionEn:string;descriptionDe:string;icon:string}
const recipes=([
 {key:'doner',level:1,price:'$7.50',en:'Doner kebab',de:'Döner',descriptionEn:'Warm flatbread, carved spit meat and fresh toppings. Built fast and served hot.',descriptionDe:'Warmes Fladenbrot, frisch geschnittenes Spießfleisch und knackige Zutaten. Schnell gebaut und heiß serviert.',icon:'doner'},
 {key:'ayran',level:3,price:'$2.00',en:'Ayran',de:'Ayran',descriptionEn:'A cold, salty yogurt drink. The classic cooler alongside a kebab.',descriptionDe:'Ein kaltes, leicht salziges Joghurtgetränk. Der Klassiker zum Döner.',icon:'ayran'},
 {key:'durum',level:10,price:'$8.00',en:'Dürüm',de:'Dürüm',descriptionEn:'Thin, round flatbread. Warm it briefly before rolling it around the filling.',descriptionDe:'Dünnes, rundes Fladenbrot. Kurz erwärmen und um die Füllung rollen.',icon:'durum'},
 {key:'water',level:5,price:'$1.50',en:'Water',de:'Wasser',descriptionEn:'A chilled bottle of water for a clean, simple refresh.',descriptionDe:'Eine gekühlte Flasche Wasser für eine schlichte Erfrischung.',icon:'water'},
 {key:'fries',level:25,price:'$3.00',en:'Fries',de:'Pommes',descriptionEn:'Order frozen fries, stock the back fridge and empty one bag into a basket. Take a plate when it rises.',descriptionDe:'Fertig-Pommes bestellen und hinten im Lager kühlen. Eine Tüte pro Korb einfüllen. Sobald er oben ist, mit einem Teller abholen.',icon:'fries'},
 {key:'cola',level:20,price:'$2.50',en:'Cola',de:'Cola',descriptionEn:'An ice-cold can of SHIFT Cola. A fizzy companion for a loaded kebab.',descriptionDe:'Eine eiskalte Dose SHIFT Cola. Spritzige Erfrischung zum vollgepackten Döner.',icon:'cola'}
] satisfies Recipe[]).sort((a,b)=>a.level-b.level)
let xp=0,page=0
let gameImages:{doner:string;ayran:string;durum:string;water:string;cola:string}={doner:'',ayran:'',durum:'',water:'',cola:''}
const level=()=>experienceProgress(xp).level
const unlocked=(recipe:Recipe)=>level()>=recipe.level
const modal=document.getElementById('recipeBook')!
export const recipeBookActive=()=>!modal.hidden
export function setRecipeBookProductImages(images:typeof gameImages){gameImages=images;loadProductArt()}
export function syncRecipeBookExperience(value:number){if(value<xp)clearUnlockCelebrations();xp=Number.isFinite(value)?Math.max(0,value):0;if(level()!==renderedLevel)render()}
export function recipeBookLevelUp(before:number,after:number){
 const oldLevel=experienceProgress(before).level,newLevel=experienceProgress(after).level
 syncRecipeBookExperience(after)
 const opened=recipes.filter(recipe=>recipe.level>oldLevel&&recipe.level<=newLevel)
 if(!opened.length&&!(oldLevel<15&&newLevel>=15))return
 for(const recipe of opened){
  const image=gameImages[recipe.key as keyof typeof gameImages]
  celebrateUnlock({nameEn:recipe.en,nameDe:recipe.de,level:recipe.level,placeholder:false,art:image?'<img src="'+image+'" alt="">':svgIcon(recipe.icon,false)})
 }
 if(oldLevel<15&&newLevel>=15)celebrateUnlock({nameEn:'Shop upgrades',nameDe:'Laden-Upgrades',level:15,placeholder:true,art:'<svg viewBox="0 0 96 96"><path fill="#d7a64e" d="M37 8h22v22h22v22H59v25H37V52H15V30h22z"/></svg>'})
}
function svgIcon(name:string,locked:boolean){

 const art:Record<string,string>={
  doner:'<path d="M17 49h62L69 25 49 12 27 25Z" fill="#d5a35b"/><path d="m28 39 15-12 9 10 12-9 10 13-9 8H32Z" fill="#7e3926"/><path d="m24 43 10-7 8 6 8-8 9 8 8-6 7 9" fill="none" stroke="#70a55b" stroke-width="6"/><path d="M29 52h38" stroke="#f2d89e" stroke-width="4"/>',
  ayran:'<path d="M32 13h32l-3 49H35Z" fill="#f2ead0"/><path d="M32 19h32M36 29h25" stroke="#b7d5d3" stroke-width="4"/><path d="M41 12h14V7H41Z" fill="#e9d8b0"/>',
  durum:'<ellipse cx="48" cy="36" rx="39" ry="27" fill="#edc58b"/>',
  water:'<path fill="#48778b" d="M41 12h14v8l7 7v36H34V27l7-7z"/><path fill="#91d0de" d="M42 15h10v7l6 6v32H36V28l6-6z"/><path fill="#e1fbfc" d="M38 27h4v30h-4zM34 34h28v13H34z"/><path fill="#28578a" d="M39 6h18v9H39zm-2 32h22v5H37z"/>',
  fries:'<path fill="#f2bc4f" d="M27 29V17h8v12h4V9h8v20h4V7h8v22h4V14h8v15z"/><path fill="#9e3825" d="M24 28h48v10h-3v17h-4v10H31V55h-4V38h-3z"/><path fill="#c94b31" d="M29 32h38v10h-3v16H34V42h-5z"/><path fill="#f5ce70" d="M39 44h18v6H39z"/>',
  cola:'<path fill="#76231a" d="M34 9h28v5l4 5v38l-4 6H34l-4-6V19l4-5z"/><path fill="#ca3824" d="M34 17h24v41H34z"/><path fill="#ef7760" d="M36 19h4v35h-4z"/><path fill="#d2cdba" d="M33 8h30v5H33zm0 51h30v4H33z"/><path fill="#fff0cb" d="M30 39l36-12v8L30 47z"/>'
 }
 return `<svg class="recipe-icon ${locked?'locked':''}" viewBox="0 0 96 72" aria-hidden="true">${art[name]}</svg>`
}

const pageWidth=.336,pageDepth=.452,handbook=new T.Group()
const maps=Array.from({length:8},()=>canvas(512,688,()=>{}))
const logo=new Image()
type BookImage={image:HTMLImageElement;bounds?:[number,number,number,number]}
const recipeArt=new Map<string,BookImage>()
const fallbackArt=new Map<string,HTMLImageElement>()
let displayed=0,remotePage:number|undefined
let turn:{to:number;time:number;direction:1|-1}|undefined
let camera:T.PerspectiveCamera|undefined
const paper=()=>new T.MeshLambertMaterial({color:'#fff8eb',map:maps[0]})
const foldColumns=24,foldRows=8
const leafGeometry=(columns=1,rows=1)=>new T.PlaneGeometry(pageWidth,pageDepth,columns,rows).rotateX(-Math.PI/2)
const flat=[-1,1].map(side=>{
 const leaf=new T.Mesh(leafGeometry(),paper())
 leaf.position.set(side*(pageWidth/2+.004),0,0)
 handbook.add(leaf)
 return leaf
})
const turning=[false,true].map(back=>{
 const geometry=leafGeometry(foldColumns,foldRows)
 if(back){
  const uv=geometry.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setX(i,1-uv.getX(i))
 }
 const material=paper()
 material.side=back?T.BackSide:T.FrontSide
 const leaf=new T.Mesh(geometry,material)
 leaf.visible=false
 leaf.frustumCulled=false
 handbook.add(leaf)
 return leaf
})
const tabs=[-1,1].map(direction=>{
 const map=canvas(32,26,c=>{
  c.fillStyle='#322219';c.fillRect(0,5,32,21);c.fillRect(2,1,13,5)
  c.fillStyle='#a56a39';c.fillRect(2,7,28,17);c.fillRect(4,3,9,5)
  c.fillStyle='#edbc75';c.fillRect(3,8,26,2);c.fillRect(4,4,9,2)
  c.fillStyle='#ca9152';c.fillRect(3,10,26,12)
  c.save()
  if(direction>0){c.translate(32,0);c.scale(-1,1)}
  c.fillStyle='#422b1f'
  c.fillRect(15,10,3,2);c.fillRect(13,12,3,2);c.fillRect(11,14,10,3)
  c.fillRect(13,17,3,2);c.fillRect(15,19,3,2)
  c.restore()
 })
 const material=new T.MeshLambertMaterial({map,alphaTest:.5})
 const tab=new T.Mesh(new T.PlaneGeometry(.104,.0845).rotateX(-Math.PI/2),material)
 tab.name=direction<0?'recipePreviousTab':'recipeNextTab'
 tab.position.set(direction*.438,-.060,0)
 tab.rotation.y=direction*.10
 tab.visible=false
 handbook.add(tab)
 return tab
})
export function buildRecipeBook(){
 showSpread(0,1)
 handbook.name='recipeBook'
 handbook.position.set(1.54,1.043,2.91)
 handbook.rotation.y=Math.PI
 group(handbook)
 box(0,-.023,0,.70,.024,.493,'#58341f','wood')
 box(0,-.011,0,.023,.024,.477,'#8e5632','wood')
 for(const side of [-1,1])for(let i=0;i<5;i++){
  box(side*.172,-.016+i*.003,0,.337-i*.0007,.003,.459-i*.0015,i%2?'#dbc6a0':'#ede0c1')
 }
 group(null)
 const embedded=document.getElementById('posterAssets')
 let src='/posters/book-logo.png'
 if(embedded)try{src=JSON.parse(embedded.textContent||'{}')['book-logo.png']||src}catch{}
 logo.onload=render
 logo.src=src
 for(const recipe of recipes){
  const image=new Image()
  image.onload=render
  image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svgIcon(recipe.icon,false).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="96" height="72" '))
  fallbackArt.set(recipe.icon,image)
 }
 render()
 return handbook
}
function loadProductArt(){
 for(const [key,src] of Object.entries(gameImages)){
  if(!src)continue
  const image=new Image(),art:BookImage={image}
  recipeArt.set(key,art)
  image.onload=()=>{
   const preview=document.createElement('canvas'),w=image.naturalWidth,h=image.naturalHeight
   preview.width=w;preview.height=h
   const c=preview.getContext('2d')!
   c.drawImage(image,0,0)
   const {data}=c.getImageData(0,0,w,h)
   let left=w,right=-1,top=h,bottom=-1
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    if(data[(y*w+x)*4+3]<28)continue
    left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)
   }
   if(right>=left)art.bounds=[left,top,right-left+1,bottom-top+1]
   render()
  }
  image.src=src
 }
 render()
}
function fittedImage(c:CanvasRenderingContext2D,img:HTMLImageElement,x:number,y:number,w:number,h:number,bounds?:BookImage['bounds']){
 if(!img.naturalWidth)return
 const [sx,sy,sw,sh]=bounds??[0,0,img.naturalWidth,img.naturalHeight]
 const factor=Math.min(w/sw,h/sh)
 const width=sw*factor,height=sh*factor
 const left=x+(w-width)/2,top=y+(h-height)/2
 if(bounds)c.drawImage(img,sx,sy,sw,sh,left,top,width,height)
 else c.drawImage(img,left,top,width,height)
}
function wrappedText(c:CanvasRenderingContext2D,text:string,y:number){
 let line=''
 for(const word of text.split(' ')){
  const next=line?line+' '+word:word
  if(line&&c.measureText(next).width>420){c.fillText(line,256,y);y+=36;line=word}
  else line=next
 }
 if(line)c.fillText(line,256,y)
}
let renderedLevel=-1
function render(){
 const de=currentLanguage()==='de'
 renderedLevel=level()
 maps.forEach((map,index)=>{
  const c=map.image.getContext('2d') as CanvasRenderingContext2D
  c.imageSmoothingEnabled=false
  const paper=c.createLinearGradient(0,0,512,0)
  const edge=index%2?0:1
  paper.addColorStop(edge,'#c7a77b')
  paper.addColorStop(edge ? .88 : .12,'#f3e5c7')
  paper.addColorStop(1-edge,'#e9d8b5')
  c.fillStyle=paper;c.fillRect(0,0,512,688)
  c.strokeStyle='#b59467';c.lineWidth=2;c.strokeRect(21,24,470,640)
  c.fillStyle='#4f2c1c';c.textAlign='center'
  if(index===0){
   fittedImage(c,logo,43,113,426,326,[190,403,860,502])
   c.font='bold 55px Georgia';c.fillText('KebapShift Index',256,495,434)
   c.font='bold 28px Georgia';c.fillText(de?'Rezepte & Spezialitäten':'Recipes & Specialties',256,552)
  }else if(index===1){
   c.font='bold 55px Georgia';c.fillText(de?'Inhalt':'Contents',256,112)
   for(const [i,recipe] of recipes.entries()){
    const y=188+i*74
    c.fillStyle='#4f2c1c';c.font='bold 34px Georgia';c.textAlign='left'
    c.fillText(unlocked(recipe)?de?recipe.de:recipe.en:(de?'Gesperrt':'Locked'),56,y,325)
    c.textAlign='right';c.fillText(String(i+1).padStart(2,'0'),456,y)
    c.strokeStyle='#b49262';c.beginPath();c.moveTo(56,y+20);c.lineTo(456,y+20);c.stroke()
   }
  }else{
   const recipe=recipes[index-2],available=unlocked(recipe)
   const product=recipeArt.get(recipe.key)
   const image=product?.bounds?product.image:fallbackArt.get(recipe.icon)
   if(available&&image)fittedImage(c,image,78,56,356,244,product?.bounds)
   else if(image?.naturalWidth){
    // Isolate the alpha mask so labels and ingredients stay hidden.
    const mask=document.createElement('canvas')
    mask.width=356;mask.height=244
    const ink=mask.getContext('2d')!
    fittedImage(ink,image,0,0,356,244,product?.bounds)
    ink.globalCompositeOperation='source-in'
    ink.fillStyle='#504238'
    ink.fillRect(0,0,356,244)
    c.drawImage(mask,78,56)
   }
   c.font='bold 57px Georgia';c.fillText(available?(de?recipe.de:recipe.en):(de?'Gesperrt':'Locked'),256,360,425)
   c.fillStyle='#d9bf92';c.fillRect(45,394,422,105)
   c.fillStyle='#4f2c1c';c.font='bold 28px Georgia'
   const priced=available&&recipe.price
   c.fillText(de?'Freigabe':'Level Unlock',priced?151:256,432)
   if(priced)c.fillText(de?'Preis':'Price',361,432)
   c.font='bold 37px Georgia';c.fillText(String(recipe.level),priced?151:256,477)
   if(priced)c.fillText(recipe.price,361,477)
   c.font='bold 29px Georgia'
   wrappedText(c,available?(de?recipe.descriptionDe:recipe.descriptionEn):(de?`Ab Level ${recipe.level} verfügbar.`:`Unlocks at level ${recipe.level}.`),548)
   c.font='bold 21px Georgia';c.fillText(String(index-1).padStart(2,'0'),256,650)
  }
  map.needsUpdate=true
 })
}
function showSpread(leftIndex:number,rightIndex:number){
 flat[0].material.map=maps[leftIndex];flat[1].material.map=maps[rightIndex]
}
function startTurn(to:number){
 const direction=to>displayed?1:-1
 turn={to,time:0,direction}
 const old=displayed*2,next=to*2
 showSpread(direction>0?old:next,direction>0?next+1:old+1)
 turning[0].material.map=maps[direction>0?old+1:old]
 turning[1].material.map=maps[direction>0?next:next+1]
 for(const leaf of turning)leaf.visible=true
}
export const recipeBookPose=()=>recipeBookActive()?page:undefined
export function mirrorRecipeBook(value:unknown){
 if(value===undefined&&remotePage!==undefined&&!recipeBookActive())page=remotePage
 remotePage=typeof value==='number'&&Number.isInteger(value)&&value>=0&&value<=3?value:undefined
}
export function recipeBookFrame(dt:number,view:T.PerspectiveCamera,touch:boolean){
 camera=view
 const reading=recipeBookActive()
 modal.toggleAttribute('data-touch',touch)
 const target=reading?page:remotePage??page
 if(!turn&&displayed!==target)startTurn(displayed+Math.sign(target-displayed))
 if(turn){
  turn.time+=dt
  const time=Math.min(1,turn.time/.74)
  for(const [side,leaf] of turning.entries()){
   const positions=leaf.geometry.attributes.position
   for(let i=0;i<positions.count;i++){
    const u=i%(foldColumns+1)/foldColumns
    const row=Math.floor(i/(foldColumns+1))/foldRows
    // The corner nearest the reader leads, and each cross-section bends at constant length.
    const phased=time+(row-.5)*.16*Math.sin(Math.PI*time)
    const angle=Math.PI*T.MathUtils.smootherstep(phased,0,1)
    const curve=Math.min(angle,Math.PI-angle)*.84
    const radius=(turn.direction>0?u:1-u)*pageWidth
    const from=angle-curve*.35
    const to=from+curve*radius/pageWidth
    const x=curve>.0001?pageWidth*(Math.sin(to)-Math.sin(from))/curve:Math.cos(angle)*radius
    const y=curve>.0001?pageWidth*(Math.cos(from)-Math.cos(to))/curve:Math.sin(angle)*radius
    const thickness=side===0?.0006:-.0006
    positions.setX(i,turn.direction*(x+.004*Math.cos(angle)-thickness*Math.sin(to)))
    positions.setY(i,y+.0015+thickness*Math.cos(to))
   }
   positions.needsUpdate=true
   leaf.geometry.computeVertexNormals()
  }
  if(time===1){
   displayed=turn.to;turn=undefined
   for(const leaf of turning)leaf.visible=false
   showSpread(displayed*2,displayed*2+1)
  }
 }
 tabs[0].visible=reading&&page>0
 tabs[1].visible=reading&&page<3
}
function step(delta:number){
 if(turn||displayed!==page)return
 page=T.MathUtils.clamp(page+delta,0,3)
 if(page!==displayed)startTurn(page)
}
export function openRecipeBook(){
 if(recipeBookActive())return
 if(!turn)page=displayed
 modal.hidden=false
 document.dispatchEvent(new Event('recipe-book-open'))
}
export function closeRecipeBook(escape=false){
 if(!recipeBookActive())return
 modal.hidden=true
 document.dispatchEvent(new CustomEvent('recipe-book-close',{detail:{escape}}))
}
document.getElementById('recipeClose')!.addEventListener('click',event=>{event.stopPropagation();closeRecipeBook()})
const ray=new T.Raycaster()
modal.addEventListener('click',event=>{
 if(!camera)return
 ray.setFromCamera(new T.Vector2(event.clientX/innerWidth*2-1,1-event.clientY/innerHeight*2),camera)
 const hit=ray.intersectObjects(tabs.filter(tab=>tab.visible))[0]
 if(hit)step(hit.object===tabs[0]?-1:1)
})
document.addEventListener('language-change',render)
window.addEventListener('keydown',event=>{
 if(!recipeBookActive())return
 const previous=event.code==='ArrowLeft'||event.code==='KeyA'
 const next=event.code==='ArrowRight'||event.code==='KeyD'
 if(event.code!=='Escape'&&!previous&&!next)return
 event.preventDefault();event.stopImmediatePropagation()
 if(event.repeat)return
 if(event.code==='Escape')closeRecipeBook(true)
 else step(previous?-1:1)
},true)
