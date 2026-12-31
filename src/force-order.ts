import type {StockEntry} from './cooking'
import type {OrderRecipe} from './rules'
import {ingredients} from './orders'
import {tr} from './i18n'

type ForcedRecipe=Omit<OrderRecipe,'name'>
type Availability={topping:number[];sauce:number[];bread:number;durum:number;fries:number;ayran:number;water:number;cola:number}
type Mode='kebab'|'durum'|'fries'
type Drink='none'|'ayran'|'water'|'cola'

function amount(entries:readonly StockEntry[],id:string){return Math.max(0,entries.find(entry=>entry.id===id)?.count??0)}
function availability(entries:readonly StockEntry[]):Availability{
 const meatDetail=entries.find(entry=>entry.id==='spit')?.detail.match(/^(\d+)/)
 const topping=ingredients.map((_,id)=>{
  if(id>=6&&id<=8)return 0
  if(id===5)return Number(meatDetail?.[1]??0)
  const slot=id===9?5:id
  return amount(entries,'fresh'+slot)+amount(entries,'sliced'+slot)
 })
 return {
  topping,sauce:[0,1,2].map(i=>amount(entries,'sauce'+i)),
  bread:amount(entries,'bread'),durum:amount(entries,'durum'),fries:amount(entries,'fries'),
  ayran:amount(entries,'ayran'),water:amount(entries,'water'),cola:amount(entries,'cola')
 }
}
function el<T extends HTMLElement>(id:string){return document.getElementById(id) as T}
function choice(parent:HTMLElement,name:string,value:string,label:string,disabled:boolean,checked:boolean,onChange:()=>void){
 const wrap=document.createElement('label');wrap.className='force-order-option'
 const input=document.createElement('input');input.type='radio';input.name=name;input.value=value;input.disabled=disabled;input.checked=checked
 const text=document.createElement('span');text.textContent=label
 input.addEventListener('change',()=>{if(input.checked)onChange()})
 wrap.append(input,text);parent.append(wrap)
}
function stockText(count:number){return `${tr('Bestand')}: ${count}`}

export function setupForceOrder(stockEntries:()=>StockEntry[],apply:(order:ForcedRecipe)=>void,onVisibility:(open:boolean)=>void){
 const root=el<HTMLDivElement>('forceOrder')
 const body=el<HTMLElement>('forceOrderBody')
 const mainOptions=el<HTMLDivElement>('forceOrderMainOptions'),toppings=el<HTMLDivElement>('forceOrderIngredients')
 const sauces=el<HTMLDivElement>('forceOrderSauces'),drinks=el<HTMLDivElement>('forceOrderDrinks')
 const title=el<HTMLElement>('forceOrderTitle'),hint=el<HTMLElement>('forceOrderHint')
 const closeButton=el<HTMLButtonElement>('forceOrderClose'),cancelButton=el<HTMLButtonElement>('forceOrderCancel')
 const applyButton=el<HTMLButtonElement>('forceOrderApply'),summary=el<HTMLElement>('forceOrderSummary')
 const toppingsSection=el<HTMLElement>('forceOrderToppingsSection'),saucesSection=el<HTMLElement>('forceOrderSaucesSection')
 const friesSection=el<HTMLElement>('forceOrderFriesSection'),friesChoices=el<HTMLDivElement>('forceOrderFries')
 const mainTitle=el<HTMLElement>('forceOrderMainTitle'),toppingsTitle=el<HTMLElement>('forceOrderToppingsTitle')
 const saucesTitle=el<HTMLElement>('forceOrderSaucesTitle'),drinkTitle=el<HTMLElement>('forceOrderDrinkTitle'),friesTitle=el<HTMLElement>('forceOrderFriesTitle')
 let open=false,available:Availability
 let mode:Mode='kebab',drink:Drink='none',friesSide=false
 const quantities=new Map<number,number>(),selectedSauces=new Set<number>()
 const portionCount=()=>[...quantities.values()].reduce((sum,n)=>sum+n,0)+selectedSauces.size

 function updateForm(){
  toppingsSection.hidden=mode==='fries'
  saucesSection.hidden=mode==='fries'
  friesSection.hidden=available.fries<=0||mode==='fries'
  const selected=[...quantities].filter(([,n])=>n>0).map(([id,n])=>`${tr(ingredients[id])}${n>1?' ×'+n:''}`)
  selected.push(...[...selectedSauces].map(id=>tr(ingredients[id])))
  if(mode==='fries')selected.unshift(tr('Pommes'))
  else selected.unshift(tr(mode==='durum'?'Dürüm':'Döner'))
  if(mode!=='fries'&&friesSide)selected.push(tr('Pommes dazu'))
  if(drink!=='none')selected.push(tr(drink==='ayran'?'Ayran':drink==='water'?'Wasser':'Cola'))
  applyButton.disabled=mode==='fries'?available.fries<=0:mode==='durum'?available.durum<=0:available.bread<=0
  for(const select of toppings.querySelectorAll<HTMLSelectElement>('select')){
   const id=Number(select.dataset.ingredient),count=available.topping[id],selectedCount=quantities.get(id)??0
   const max=Math.min(2,count,Math.max(0,12-(portionCount()-selectedCount)))
   for(const option of select.options)option.disabled=Number(option.value)>max
  }
  for(const check of sauces.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')){
   const id=Number(check.dataset.ingredient)
   check.disabled=available.sauce[id-6]<=0||!check.checked&&portionCount()>=12
  }
  summary.textContent=`${tr('Bestellung')}: ${selected.join(' · ')}`
 }
 function render(){
  title.textContent=tr('Order erzwingen')
  hint.textContent=tr('Die aktuelle Bestellung wird ersetzt. Der Gast bleibt derselbe; ohne Gast gilt die Order für den nächsten.')
  closeButton.setAttribute('aria-label',tr('Schließen'))
  el('forceOrderMainTitle').textContent=tr('Hauptgericht')
  toppingsTitle.textContent=tr('Zutaten')
  saucesTitle.textContent=tr('Soßen')
  drinkTitle.textContent=tr('Getränk')
  friesTitle.textContent=tr('Pommes')
  cancelButton.textContent=tr('Abbrechen')
  applyButton.textContent=tr('Order erzwingen')
  mainOptions.replaceChildren()
  choice(mainOptions,'forceMain','kebab',tr('Döner'),available.bread<=0,mode==='kebab',()=>{mode='kebab';updateForm()})
  choice(mainOptions,'forceMain','durum',tr('Dürüm'),available.durum<=0,mode==='durum',()=>{mode='durum';updateForm()})
  choice(mainOptions,'forceMain','fries',tr('Nur Pommes'),available.fries<=0,mode==='fries',()=>{mode='fries';updateForm()})
  toppings.replaceChildren()
  for(const id of [0,1,2,3,4,5,9]){
   const row=document.createElement('div');row.className='force-order-row'
   const label=document.createElement('label');label.textContent=tr(ingredients[id])
   const detail=document.createElement('small');detail.textContent=stockText(available.topping[id]);label.append(detail)
   const select=document.createElement('select');select.setAttribute('aria-label',tr(ingredients[id]));select.dataset.ingredient=String(id)
   const max=Math.min(2,available.topping[id])
   for(let n=0;n<=max;n++){const option=document.createElement('option');option.value=String(n);option.textContent=n===0?tr('Keine'):String(n);select.append(option)}
   select.disabled=max===0;select.value=String(Math.min(max,quantities.get(id)??0))
   select.addEventListener('change',()=>{
    const previous=quantities.get(id)??0,otherCount=portionCount()-previous
    const next=Math.min(Number(select.value),Math.max(0,12-otherCount))
    select.value=String(next);quantities.set(id,next);updateForm()
   })
   row.append(label,select);toppings.append(row)
  }
  sauces.replaceChildren()
  for(const id of [6,7,8]){
   const row=document.createElement('div');row.className='force-order-row'
   const label=document.createElement('label');label.textContent=tr(ingredients[id])
   const detail=document.createElement('small');detail.textContent=stockText(available.sauce[id-6]);label.append(detail)
   const check=document.createElement('input');check.type='checkbox';check.setAttribute('aria-label',tr(ingredients[id]));check.dataset.ingredient=String(id)
   check.disabled=available.sauce[id-6]<=0;check.checked=selectedSauces.has(id)
   check.addEventListener('change',()=>{if(check.checked)selectedSauces.add(id);else selectedSauces.delete(id);updateForm()})
   row.append(label,check);sauces.append(row)
  }
  drinks.replaceChildren()
  for(const [id,label,count] of [['none','Ohne Getränk',1],['ayran','Ayran',available.ayran],['water','Wasser',available.water],['cola','Cola',available.cola]] as const){
   choice(drinks,'forceDrink',id,tr(label),count<=0,drink===id,()=>{drink=id;updateForm()})
  }
  friesChoices.replaceChildren()
  const friesLabel=document.createElement('label');friesLabel.className='force-order-option'
  const friesCheck=document.createElement('input');friesCheck.type='checkbox';friesCheck.disabled=available.fries<=0;friesCheck.checked=friesSide
  const friesText=document.createElement('span');friesText.textContent=`${tr('Pommes dazu')} · ${stockText(available.fries)}`
  friesCheck.addEventListener('change',()=>{friesSide=friesCheck.checked;updateForm()})
  friesLabel.append(friesCheck,friesText);friesChoices.append(friesLabel)
  updateForm()
 }
 function close(){
  if(!open)return
  open=false;root.hidden=true;onVisibility(false)
 }
 function show(){
  available=availability(stockEntries())
  const initialMode:Mode=available.bread>0?'kebab':available.durum>0?'durum':'fries'
  mode=initialMode;drink='none';friesSide=false;quantities.clear();selectedSauces.clear()
  if(initialMode!=='fries'){
   const first=[0,1,2,3,4,5,9].find(id=>available.topping[id]>0)
   if(first!==undefined)quantities.set(first,1)
  }
  render();open=true;root.hidden=false;body.scrollTop=0;onVisibility(true)
  window.requestAnimationFrame(()=>closeButton.focus())
 }
 closeButton.addEventListener('click',close)
 cancelButton.addEventListener('click',close)
 root.addEventListener('click',event=>{if(event.target===root)close()})
 applyButton.addEventListener('click',()=>{
  const contents:number[]=[],extras:{ingredient:number;quantity:number}[]=[]
  for(const [ingredient,count] of quantities){if(count>0){contents.push(ingredient);if(count>1)extras.push({ingredient,quantity:count-1})}}
  apply({
   ...(mode==='fries'?{fries:'only' as const}:friesSide?{fries:'side' as const}:{}),
   ...(mode==='durum'?{durum:true}:{}),contents,
   sauces:mode==='fries'?[]:[...selectedSauces],extras:mode==='fries'?[]:extras,
   ayran:drink==='ayran',...(drink==='water'?{water:true}:{}),...(drink==='cola'?{cola:true}:{})
  })
  close()
 })
 document.addEventListener('language-change',()=>{if(open)render()})
 return {open:show,close,isOpen:()=>open}
}
