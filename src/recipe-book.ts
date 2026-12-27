import {currentLanguage} from './i18n'
import {experienceProgress} from './rules'
import {recipeUnlockChime} from './audio'

type Recipe={key:string;level:number;price:string;en:string;de:string;descriptionEn:string;descriptionDe:string;icon:string}
const recipes:Recipe[]=[
 {key:'doner',level:1,price:'$7.50',en:'Doner kebab',de:'Döner',descriptionEn:'Warm flatbread, carved spit meat and fresh toppings. Built fast and served hot.',descriptionDe:'Warmes Fladenbrot, frisch geschnittenes Spießfleisch und knackige Zutaten. Schnell gebaut und heiß serviert.',icon:'doner'},
 {key:'ayran',level:1,price:'$2.00',en:'Ayran',de:'Ayran',descriptionEn:'A cold, salty yogurt drink. The classic cooler alongside a kebab.',descriptionDe:'Ein kaltes, leicht salziges Joghurtgetränk. Der Klassiker zum Döner.',icon:'ayran'},
 {key:'durum',level:10,price:'$8.00',en:'Dürüm',de:'Dürüm',descriptionEn:'A soft wrap packed tight with spit meat and the customer’s chosen toppings.',descriptionDe:'Ein weicher Wrap, gefüllt mit Spießfleisch und den Zutaten nach Kundenwunsch.',icon:'durum'},
 {key:'water',level:10,price:'$1.50',en:'Water',de:'Wasser',descriptionEn:'A chilled bottle of water for a clean, simple refresh.',descriptionDe:'Eine gekühlte Flasche Wasser für eine schlichte Erfrischung.',icon:'water'},
 {key:'fries',level:25,price:'$3.50',en:'Fries',de:'Pommes',descriptionEn:'Golden fries, crisp outside and soft in the middle. Best fresh from the fryer.',descriptionDe:'Goldene Pommes, außen knusprig und innen weich. Frisch aus der Fritteuse am besten.',icon:'fries'},
 {key:'cola',level:25,price:'$2.00',en:'Cola',de:'Cola',descriptionEn:'A cold, fizzy cola to round out the meal.',descriptionDe:'Eine kalte, spritzige Cola zum Dönermenü.',icon:'cola'}
]
let xp=0,page=0
let gameImages:{doner:string;ayran:string}={doner:'',ayran:''}
const level=()=>experienceProgress(xp).level
const unlocked=(recipe:Recipe)=>level()>=recipe.level
const modal=document.getElementById('recipeBook')!
const spread=document.getElementById('recipeSpread')!
const toast=document.getElementById('recipeUnlock')!
const toastText=document.getElementById('recipeUnlockText')!
const left=document.getElementById('recipeLeft') as HTMLButtonElement
const right=document.getElementById('recipeRight') as HTMLButtonElement
let toastTimer=0

export const recipeBookActive=()=>!modal.hidden
export function setRecipeBookProductImages(images:{doner:string;ayran:string}){gameImages=images;if(recipeBookActive())render()}
export function syncRecipeBookExperience(value:number){xp=Number.isFinite(value)?Math.max(0,value):0;if(recipeBookActive())render()}
export function recipeBookLevelUp(before:number,after:number){
 const oldLevel=experienceProgress(before).level,newLevel=experienceProgress(after).level
 syncRecipeBookExperience(after)
 const opened=recipes.filter(recipe=>recipe.level>oldLevel&&recipe.level<=newLevel)
 if(!opened.length)return
 const names=opened.map(recipe=>currentLanguage()==='de'?recipe.de:recipe.en).join(', ')
 toastText.textContent=currentLanguage()==='de'?`Freigeschaltet: ${names}`:`Unlocked: ${names}`
 toast.hidden=false;toast.classList.remove('show');void toast.offsetWidth;toast.classList.add('show')
 window.clearTimeout(toastTimer);toastTimer=window.setTimeout(()=>{toast.hidden=true},4200)
 recipeUnlockChime()
}
function svgIcon(name:string,locked:boolean){
 if(locked)return `<svg class="recipe-icon locked" viewBox="0 0 96 72" aria-hidden="true"><path d="M18 57 25 27 48 13 72 27 79 57 48 67Z"/><path d="M25 27 48 43 72 27M48 43V66"/></svg>`
 const art:Record<string,string>={
  doner:'<path d="M17 49h62L69 25 49 12 27 25Z" fill="#d5a35b"/><path d="m28 39 15-12 9 10 12-9 10 13-9 8H32Z" fill="#7e3926"/><path d="m24 43 10-7 8 6 8-8 9 8 8-6 7 9" fill="none" stroke="#70a55b" stroke-width="6"/><path d="M29 52h38" stroke="#f2d89e" stroke-width="4"/>',
  ayran:'<path d="M32 13h32l-3 49H35Z" fill="#f2ead0"/><path d="M32 19h32M36 29h25" stroke="#b7d5d3" stroke-width="4"/><path d="M41 12h14V7H41Z" fill="#e9d8b0"/>',
  durum:'<path d="M20 50 31 18l45 11-11 32Z" fill="#d9b36f"/><path d="m30 42 13-14 8 11 12-8-4 17-28 2Z" fill="#7e3926"/><path d="m30 40 9-5 8 5 8-5 9 7" fill="none" stroke="#70a55b" stroke-width="5"/>',
  water:'<path d="M36 17h24l-3 45H39Z" fill="#89b8c5"/><path d="M41 8h14v10H41Z" fill="#d6d3bd"/><path d="M39 36h18" stroke="#d7f0ef" stroke-width="5"/>',
  fries:'<path d="m31 27 4-16 7 2-1 16m5-2V9h8v20m4-1 2-15 7 2-2 17" stroke="#e9b64d" stroke-width="7"/><path d="M25 31h47l-6 30H31Z" fill="#bc4a2d"/><path d="M32 39h32" stroke="#f2c469" stroke-width="5"/>',
  cola:'<path d="M35 17h26l5 43H30Z" fill="#603323"/><path d="M38 9h20v9H38Z" fill="#d9d4c2"/><path d="M33 36h30v10H33Z" fill="#e4c867"/>'
 }
 return `<svg class="recipe-icon" viewBox="0 0 96 72" aria-hidden="true">${art[name]}</svg>`
}
function render(){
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
  const gameImage=recipe.key==='doner'?gameImages?.doner:recipe.key==='ayran'?gameImages?.ayran:undefined
  const image=isUnlocked&&gameImage?`<img class="recipe-game-model" src="${gameImage}" alt="">`:svgIcon(recipe.icon,!isUnlocked)
  return `<section class="recipe-page recipe-detail"><div class="recipe-kicker">${de?'KEBAPSHIFT  /  REZEPT':'KEBAPSHIFT  /  RECIPE'}  ·  ${String(index+1).padStart(2,'0')}</div><div class="recipe-art">${image}</div><h2>${isUnlocked?(de?recipe.de:recipe.en):'???'}</h2><div class="recipe-meta"><span>${de?'FREIGABE':'UNLOCK'} <b>LVL ${recipe.level}</b></span>${isUnlocked?`<span>${de?'PREIS':'PRICE'} <b>${recipe.price}</b></span>`:''}</div><p>${isUnlocked?(de?recipe.descriptionDe:recipe.descriptionEn):(de?`Dieses Rezept wird auf Level ${recipe.level} freigeschaltet.`:`Unlocks at level ${recipe.level}.`)}</p></section>`
 }
 spread.innerHTML=side(recipes[firstRecipe],firstRecipe)+side(recipes[firstRecipe+1],firstRecipe+1)
 return
 const recipe=recipes[page-1],isUnlocked=unlocked(recipe)
 const image=isUnlocked&&gameImages&&(recipe.key==='doner'||recipe.key==='ayran')?`<img class="recipe-game-model" src="${recipe.key==='doner'?gameImages.doner:gameImages.ayran}" alt="">`:svgIcon(recipe.icon,!isUnlocked)
 spread.innerHTML=`<section class="recipe-page recipe-detail"><div class="recipe-kicker">${de?'KEBAPSHIFT  /  REZEPT':'KEBAPSHIFT  /  RECIPE'}  ·  ${String(page).padStart(2,'0')}</div><div class="recipe-art">${image}</div><h2>${isUnlocked?(de?recipe.de:recipe.en):'???'}</h2><div class="recipe-meta"><span>${de?'FREIGABE':'UNLOCK'} <b>LVL ${recipe.level}</b></span>${isUnlocked?`<span>${de?'PREIS':'PRICE'} <b>${recipe.price}</b></span>`:''}</div><p>${isUnlocked?(de?recipe.descriptionDe:recipe.descriptionEn):(de?`Dieses Rezept wird auf Level ${recipe.level} freigeschaltet.`:`Unlocks at level ${recipe.level}.`)}</p></section>`
}
function step(delta:number){page=Math.max(0,Math.min(3,page+delta));render()}
export function openRecipeBook(){if(recipeBookActive())return;page=0;render();modal.hidden=false;document.dispatchEvent(new Event('recipe-book-open'))}
export function closeRecipeBook(){if(!recipeBookActive())return;modal.hidden=true;document.dispatchEvent(new Event('recipe-book-close'))}
left.addEventListener('click',()=>step(-1));right.addEventListener('click',()=>step(1))
document.addEventListener('language-change',()=>{if(recipeBookActive())render()})
document.addEventListener('keydown',event=>{
 if(!recipeBookActive())return
 if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();closeRecipeBook()}
 else if(event.key==='ArrowLeft'){event.preventDefault();event.stopImmediatePropagation();step(-1)}
 else if(event.key==='ArrowRight'){event.preventDefault();event.stopImmediatePropagation();step(1)}
},true)
