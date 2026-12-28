import {currentLanguage} from './i18n'
import {experienceProgress} from './rules'
import {celebrateUnlock,clearUnlockCelebrations} from './unlock-celebration'

type Recipe={key:string;level:number;price:string;en:string;de:string;descriptionEn:string;descriptionDe:string;icon:string}
const recipes:Recipe[]=[
 {key:'doner',level:1,price:'$7.50',en:'Doner kebab',de:'Döner',descriptionEn:'Warm flatbread, carved spit meat and fresh toppings. Built fast and served hot.',descriptionDe:'Warmes Fladenbrot, frisch geschnittenes Spießfleisch und knackige Zutaten. Schnell gebaut und heiß serviert.',icon:'doner'},
 {key:'ayran',level:3,price:'$2.00',en:'Ayran',de:'Ayran',descriptionEn:'A cold, salty yogurt drink. The classic cooler alongside a kebab.',descriptionDe:'Ein kaltes, leicht salziges Joghurtgetränk. Der Klassiker zum Döner.',icon:'ayran'},
 {key:'durum',level:10,price:'$8.00',en:'Dürüm',de:'Dürüm',descriptionEn:'Thin, round flatbread. Warm it briefly before rolling it around the filling.',descriptionDe:'Dünnes, rundes Fladenbrot. Kurz erwärmen und um die Füllung rollen.',icon:'durum'},
 {key:'water',level:5,price:'$1.50',en:'Water',de:'Wasser',descriptionEn:'A chilled bottle of water for a clean, simple refresh.',descriptionDe:'Eine gekühlte Flasche Wasser für eine schlichte Erfrischung.',icon:'water'},
 {key:'fries',level:25,price:'',en:'Fries',de:'Pommes',descriptionEn:'Golden, crispy fries are planned. Preview only, coming soon.',descriptionDe:'Goldene, knusprige Pommes sind geplant. Vorschau, demnächst verfügbar.',icon:'fries'},
 {key:'cola',level:20,price:'$2.50',en:'Cola',de:'Cola',descriptionEn:'An ice-cold can of SHIFT Cola. A fizzy companion for a loaded kebab.',descriptionDe:'Eine eiskalte Dose SHIFT Cola. Spritzige Erfrischung zum vollgepackten Döner.',icon:'cola'}
]
let xp=0,page=0
let gameImages:{doner:string;ayran:string;durum:string;water:string;cola:string}={doner:'',ayran:'',durum:'',water:'',cola:''}
const level=()=>experienceProgress(xp).level
const unlocked=(recipe:Recipe)=>level()>=recipe.level
const modal=document.getElementById('recipeBook')!
const spread=document.getElementById('recipeSpread')!
const left=document.getElementById('recipeLeft') as HTMLButtonElement
const right=document.getElementById('recipeRight') as HTMLButtonElement
export const recipeBookActive=()=>!modal.hidden
export function setRecipeBookProductImages(images:typeof gameImages){gameImages=images;if(recipeBookActive())render()}
export function syncRecipeBookExperience(value:number){if(value<xp)clearUnlockCelebrations();xp=Number.isFinite(value)?Math.max(0,value):0;if(recipeBookActive())render()}
export function recipeBookLevelUp(before:number,after:number){
 const oldLevel=experienceProgress(before).level,newLevel=experienceProgress(after).level
 syncRecipeBookExperience(after)
 const opened=recipes.filter(recipe=>recipe.level>oldLevel&&recipe.level<=newLevel).sort((a,b)=>a.level-b.level)
 if(!opened.length&&!(oldLevel<15&&newLevel>=15))return
 for(const recipe of opened){
  const image=gameImages[recipe.key as keyof typeof gameImages]
  celebrateUnlock({nameEn:recipe.en,nameDe:recipe.de,level:recipe.level,placeholder:recipe.key==='fries',art:image?'<img src="'+image+'" alt="">':svgIcon(recipe.icon,false)})
 }
 if(oldLevel<15&&newLevel>=15)celebrateUnlock({nameEn:'Shop upgrades',nameDe:'Laden-Upgrades',level:15,placeholder:true,art:'<svg viewBox="0 0 96 96"><path fill="#d7a64e" d="M37 8h22v22h22v22H59v25H37V52H15V30h22z"/></svg>'})
}
function svgIcon(name:string,locked:boolean){

 const art:Record<string,string>={
  doner:'<path d="M17 49h62L69 25 49 12 27 25Z" fill="#d5a35b"/><path d="m28 39 15-12 9 10 12-9 10 13-9 8H32Z" fill="#7e3926"/><path d="m24 43 10-7 8 6 8-8 9 8 8-6 7 9" fill="none" stroke="#70a55b" stroke-width="6"/><path d="M29 52h38" stroke="#f2d89e" stroke-width="4"/>',
  ayran:'<path d="M32 13h32l-3 49H35Z" fill="#f2ead0"/><path d="M32 19h32M36 29h25" stroke="#b7d5d3" stroke-width="4"/><path d="M41 12h14V7H41Z" fill="#e9d8b0"/>',
  durum:'<ellipse cx="48" cy="36" rx="39" ry="27" fill="#edc58b"/>',
  water:'<path fill="#48778b" d="M41 12h14v8l7 7v36H34V27l7-7z"/><path fill="#91d0de" d="M42 15h10v7l6 6v32H36V28l6-6z"/><path fill="#e1fbfc" d="M38 27h4v30h-4zM34 34h28v13H34z"/><path fill="#28578a" d="M39 6h18v9H39zm-2 32h22v5H37z"/>',
  fries:'<path d="m31 27 4-16 7 2-1 16m5-2V9h8v20m4-1 2-15 7 2-2 17" stroke="#e9b64d" stroke-width="7"/><path d="M25 31h47l-6 30H31Z" fill="#bc4a2d"/><path d="M32 39h32" stroke="#f2c469" stroke-width="5"/>',
  cola:'<path fill="#76231a" d="M34 9h28v5l4 5v38l-4 6H34l-4-6V19l4-5z"/><path fill="#ca3824" d="M34 17h24v41H34z"/><path fill="#ef7760" d="M36 19h4v35h-4z"/><path fill="#d2cdba" d="M33 8h30v5H33zm0 51h30v4H33z"/><path fill="#fff0cb" d="M30 39l36-12v8L30 47z"/>'
 }
 return `<svg class="recipe-icon ${locked?'locked':''}" viewBox="0 0 96 72" aria-hidden="true">${art[name]}</svg>`
}
function render(){
 queueMicrotask(()=>document.dispatchEvent(new Event('book-print')))
 const de=currentLanguage()==='de'
 let logo='/posters/ks.png'
 const embeddedPosters=document.getElementById('posterAssets')
 if(embeddedPosters)try{logo=(JSON.parse(embeddedPosters.textContent||'{}') as Record<string,string>)['ks.png']||logo}catch{}
 document.getElementById('recipeBook')!.setAttribute('aria-label',de?'KebapShift Rezeptbuch':'KebapShift recipe book')
 left.setAttribute('aria-label',de?'Vorherige Seite':'Previous page');right.setAttribute('aria-label',de?'Nächste Seite':'Next page')
 document.getElementById('recipePageNumber')!.textContent=page===0?'INDEX':`${String((page-1)*2+1).padStart(2,'0')}–${String((page-1)*2+2).padStart(2,'0')}`
 left.disabled=page===0;right.disabled=page===3
 if(page===0){
  const entries=recipes.map((recipe,i)=>`<li><span>${unlocked(recipe)?(de?recipe.de:recipe.en):'???'}</span><i aria-hidden="true"></i><b>${String(i+1).padStart(2,'0')}</b></li>`).join('')
  spread.innerHTML=`<section class="recipe-page recipe-cover"><img class="ks-logo" src="${logo}" alt="KS"><h2>KebapShift Index</h2><p>${de?'REZEPTE & SPEZIALITÄTEN':'RECIPES & SPECIALTIES'}</p><small>${de?'KÜCHENHANDBUCH':'KITCHEN HANDBOOK'}</small></section><section class="recipe-page recipe-library"><h2>${de?'Inhaltsbibliothek':'Contents'}</h2><ol>${entries}</ol><small>${de?'Eintrag wählen: Seiten umblättern':'Turn pages to browse entries'}</small></section>`
  return
 }
 const firstRecipe=(page-1)*2
 const side=(recipe:Recipe,index:number)=>{
  const isUnlocked=unlocked(recipe)
  const gameImage=recipe.key==='doner'?gameImages.doner:recipe.key==='ayran'?gameImages.ayran:recipe.key==='durum'?gameImages.durum:recipe.key==='water'?gameImages.water:recipe.key==='cola'?gameImages.cola:undefined
  const image=isUnlocked&&gameImage?`<img class="recipe-game-model" src="${gameImage}" alt="">`:svgIcon(recipe.icon,!isUnlocked)
  return `<section class="recipe-page recipe-detail"><div class="recipe-kicker">${de?'KEBAPSHIFT  /  REZEPT':'KEBAPSHIFT  /  RECIPE'}  ·  ${String(index+1).padStart(2,'0')}</div><div class="recipe-art">${image}</div><h2>${isUnlocked?(de?recipe.de:recipe.en):'???'}</h2><div class="recipe-meta"><span>${de?'FREIGABE':'UNLOCK'} <b>LVL ${recipe.level}</b></span>${isUnlocked&&recipe.price?`<span>${de?'PREIS':'PRICE'} <b>${recipe.price}</b></span>`:''}</div><p>${isUnlocked?(de?recipe.descriptionDe:recipe.descriptionEn):(de?`Dieses Rezept wird auf Level ${recipe.level} freigeschaltet.`:`Unlocks at level ${recipe.level}.`)}</p></section>`
 }
 spread.innerHTML=side(recipes[firstRecipe],firstRecipe)+side(recipes[firstRecipe+1],firstRecipe+1)
}
function step(delta:number){page=Math.max(0,Math.min(3,page+delta));render()}
export function openRecipeBook(){if(recipeBookActive())return;render();modal.hidden=false;document.dispatchEvent(new Event('recipe-book-open'))}
export function closeRecipeBook(escape=false){if(!recipeBookActive())return;modal.hidden=true;document.dispatchEvent(new CustomEvent('recipe-book-close',{detail:{escape}}))}
left.addEventListener('click',()=>step(-1));right.addEventListener('click',()=>step(1))
document.addEventListener('language-change',()=>{if(recipeBookActive())render()})
window.addEventListener('keydown',event=>{
 if(!recipeBookActive())return
 if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();closeRecipeBook(true)}
 else if(event.key==='ArrowLeft'){event.preventDefault();event.stopImmediatePropagation();step(-1)}
 else if(event.key==='ArrowRight'){event.preventDefault();event.stopImmediatePropagation();step(1)}
},true)
