import {supplyUnlockLevel,kitchenFurniture,diningFurnitureOrders} from './rules'
import {shopLevel} from './orders'
import {multiplayerEnabled} from './feature-flags'
import {canHost,inviteCode,toggleHosting} from './multiplayer'
import {electrical} from './electricity'
import {audioSettings,setAudioSetting} from './audio-settings'
import {tr,currentLanguage} from './i18n'
import {touchMode} from './mobile'
import * as T from 'three'
import {canvas} from './art'
import {pcScreen} from './environment'
import {keys} from './input'
import {LocalComputerAccess,type ComputerAccess,type ComputerLease} from './computer-access'
import {products,starterProducts,orderFurniture,deliveryLimit,deliveryStatus,orderSupplies,type ProductId} from './supply'
import {validSupplyOrder} from './rules'
import {balance,moneyText} from './orders'
import {furniture,owned,ordered,shopReady,entered} from './progression'
import {tutorialActive,tutorialPurchased,unlockGuideStep,unlockGuideAction,unlockGuideProduct} from './tutorial-state'
import type {StockEntry} from './cooking'

type Page='home'|'stock'|'categories'|'shop'|'furniture'|'settings'|'multiplayer'
const pages=['categories','settings','multiplayer'] as const
const labels={multiplayer:'Mehrspieler',settings:'Einstellungen',home:'Kebab OS',stock:'Bestand',categories:'Bestellen',shop:'Lebensmittel',furniture:'Ausrüstung'}
let page:Page='home',selected=0,active=false,pending=false,version=0,busyUntil=0,escapeHeld=false
let category=0,furnitureSection=0
let access:ComputerAccess=new LocalComputerAccess(),ownerId='local-player'
let session:{access:ComputerAccess,lease:ComputerLease}|null=null
let texture:T.CanvasTexture
const ui=document.getElementById('computerUI')!
const hitArea=document.getElementById('computerHitArea')!
const heading=document.getElementById('computerPageTitle')!
const buttons=Array.from(hitArea.querySelectorAll<HTMLButtonElement>(':scope > button'))
const room=document.getElementById('computerRoom')!
const toggleRoom=document.getElementById('toggleRoom') as HTMLButtonElement
let roomMessage='',roomPending=false
const shop=document.getElementById('computerShop')!
const cart=new Map<ProductId,number>()
let shopScroll=0,shopMessage='',shopKey='',shopGroup=0,lastGuide=-1
const groupNames=['Essen','Getränke','Zubehör']
const groupIcons=['fresh0','ayran','plates']
const groupOf=(id:ProductId)=>id==='ayran'||id==='water'||id==='cola'?1:['plates','emptyBox','paper'].includes(id)?2:0
const groupProducts=()=>shopProducts().filter(p=>groupOf(p.id)===shopGroup)
function chooseGroup(group:number){
 shopGroup=group;shopScroll=0
 if(page==='shop')unlockGuideAction(group===0?'food':group===1?'drinks':'supplies')
 render()
}
function openCategory(i:number){
 if(i===0&&shopReady()){page='shop';shopGroup=0;shopScroll=0;render()}
 else if(i===1){page='furniture';furnitureSection=kitchenFurniture.every(f=>ordered(f.id))?1:0;render()}
}
function furnitureEntries(c:CanvasRenderingContext2D){
 const sectionNames=['K\u00fcche','Gastraum']
 sectionNames.forEach((name,index)=>{
  const x=30+index*358
  c.fillStyle=furnitureSection===index?'#315846':'#152b20'
  c.fillRect(x,126,350,37)
  c.fillStyle=furnitureSection===index?'#e7ffd8':'#96ba9d'
  c.textAlign='center';c.font='bold 20px monospace';c.fillText(tr(name),x+175,152)
  const button=document.createElement('button');button.type='button';button.className='shop-tab'
  Object.assign(button.style,{left:x/768*100+'%',top:126/520*100+'%',width:350/768*100+'%',height:37/520*100+'%'})
  button.setAttribute('aria-label',tr(name));button.setAttribute('aria-pressed',String(furnitureSection===index))
  button.onclick=()=>{furnitureSection=index;render()};shop.append(button)
 })
 const orders=furnitureSection===0?kitchenFurniture.map(item=>({name:item.name,items:[item]})):diningFurnitureOrders
 return orders.map(order=>{
  const remaining=order.items.filter(item=>!ordered(item.id))
  const count=order.items.length,installed=order.items.filter(item=>owned(item.id)).length
  return {
   name:order.name,quantity:count,disabled:!remaining.length,
   detail:remaining.length?moneyText(remaining.reduce((total,item)=>total+item.price,0)):installed===count?tr('Installiert'):tr('Bestellt')+' '+installed+'/'+count
  }
 })
}
function drawFurnitureCheckout(c:CanvasRenderingContext2D){
 const section=furnitureSection===0?'kitchen':'dining'
 const remaining=(section==='kitchen'?kitchenFurniture:diningFurnitureOrders.flatMap(order=>order.items)).filter(item=>!ordered(item.id))
 const price=remaining.reduce((total,item)=>total+item.price,0)
 const disabled=!remaining.length||price>balance()
 const label=tr(section==='kitchen'?'K\u00fcchenausstattung bestellen':'Gastraum und Deko bestellen')
 const status=deliveryStatus()
 shopKey=balance()+'|'+status
 c.fillStyle='#92bd9b';c.textAlign='left';c.font='16px monospace';c.fillText(tr(status),44,451,365)
 c.fillStyle=disabled?'#263a30':'#326044';c.fillRect(416,455,312,51)
 c.fillStyle='#e3f5dc';c.textAlign='center';c.font='bold 17px monospace';c.fillText(label,572,477,298)
 c.font='15px monospace';c.fillText(remaining.length?moneyText(price):tr('Bestellt'),572,497)
 const button=document.createElement('button');button.type='button';button.id='shopCheckout'
 button.setAttribute('aria-label',label);button.disabled=disabled
 button.onclick=()=>{if(orderFurniture(section))render()};shop.append(button)
}
function syncGuide(){
 if(page!=='shop')return
 const step=unlockGuideStep()
 if(step===4){
  shopGroup=unlockGuideProduct()==='durum'?0:1
  const index=groupProducts().findIndex(p=>p.id===(unlockGuideProduct()))
  if(index>=0&&(index<shopScroll||index>=shopScroll+4))shopScroll=Math.max(0,Math.min(index,groupProducts().length-4))
 }
}
const shopProducts=()=>tutorialActive()&&!tutorialPurchased()?starterProducts:products.filter(p=>shopLevel()>=supplyUnlockLevel(p.id))
const canAddProduct=(id:ProductId,count:number)=>!tutorialActive()||(tutorialPurchased()?id==='emptyBox':id!=='emptyBox'&&count===0)
const cartSize=()=>[...cart.values()].reduce((a,b)=>a+b,0)
const cartTotal=()=>products.reduce((sum,p)=>sum+p.price*(cart.get(p.id)??0),0)
function addProduct(id:ProductId,delta:number){
 const count=cart.get(id)??0
 if(delta>0&&(id===unlockGuideProduct()&&id!=='ayran'&&unlockGuideStep()===4)){
  unlockGuideAction(id);render();return
 }
 if(delta>0&&!canAddProduct(id,count)){shopMessage=tutorialPurchased()?'Erst die Einführung abschließen':'Je Produkt ein Paket bestellen';render();return}
 if(delta>0&&cartSize()>=deliveryLimit){shopMessage='LKW voll · maximal '+deliveryLimit+' Pakete';render();return}
 if(delta>0&&cartTotal()+products.find(p=>p.id===id)!.price>balance()){shopMessage='Guthaben reicht nicht';render();return}
 if(count+delta>0)cart.set(id,count+delta);else cart.delete(id)
 shopMessage='';render()
}
const cartIds=()=>products.flatMap(p=>Array<ProductId>(cart.get(p.id)??0).fill(p.id))
const canCheckout=()=>validSupplyOrder(cartIds(),tutorialActive(),tutorialPurchased())
function checkout(){
 const ids=cartIds()
 if(!canCheckout()){shopMessage=tutorialActive()&&!tutorialPurchased()?'Alle benötigten Produkte je einmal auswählen':'Warenkorb leer oder Guthaben zu gering';render();return}
 if(orderSupplies(ids)){if(ids.includes('ayran'))unlockGuideAction('ayranPurchased');cart.clear();shopMessage='Bestellung in Auftrag gegeben'}else shopMessage='Warenkorb leer oder Guthaben zu gering'
 render()
}
export function resetShop(){cart.clear();shopScroll=0;shopGroup=0;shopMessage=''}
function scrollShop(delta:number){shopScroll=Math.max(0,Math.min(groupProducts().length-pageSize,shopScroll+delta));render()}
const stockTable=document.getElementById('computerStock')!
const pageSize=4
let stockSource:()=>StockEntry[]=()=>[],stockRows:StockEntry[]=[],stockScroll=0,stockKey='',stockCheck=0,lastWheel=0
const stockIcons=new Map<string,HTMLImageElement>()
export const computerActive=()=>active
export const computerOpening=()=>pending
export const computerEscapeHeld=()=>escapeHeld
export const computerHint=()=>pending?'PC wird geöffnet …':performance.now()<busyUntil?'PC wird bereits benutzt':'PC benutzen'

export function setComputerAccess(next:ComputerAccess,playerId:string){
 if(active||pending)throw Error('PC-Zugriff nur bei geschlossener Sitzung wechseln')
 access=next;ownerId=playerId
}
function release(grant:NonNullable<typeof session>){
 // Network implementations must also expire abandoned leases on the server.
 try{Promise.resolve(grant.access.release(grant.lease)).catch(()=>{})}catch{}
}
export async function openComputer(){
 if(active||pending||!entered())return false
 pending=true
 const attempt=++version,authority=access,user=ownerId
 try{
 const lease=await authority.acquire(user)
 if(attempt!==version){if(lease)release({access:authority,lease});return false}
 if(!lease){busyUntil=performance.now()+2200;return false}
 session={access:authority,lease};active=true;page='home';selected=0;busyUntil=0;unlockGuideAction('home')
 keys.clear();render()
 document.dispatchEvent(new CustomEvent('computer-open'))
 return active
 }catch{
 if(attempt===version)busyUntil=performance.now()+2200
 return false
 }finally{if(attempt===version)pending=false}
}
export function closeComputer(resume=true){
 const wasActive=active
 if(!resume)escapeHeld=false
 ++version;pending=false;active=false;ui.hidden=true;keys.clear()
 if(session){release(session);session=null}
 page='home'
 if(texture)render()
 if(wasActive)document.dispatchEvent(new CustomEvent('computer-close',{detail:{resume}}))
}
function backPage(){
 if(page==='home')closeComputer()
 else{page=(page==='shop'||page==='furniture')?'categories':'home';render();if(page==='home')buttons[selected].focus({preventScroll:true});else ui.focus({preventScroll:true})}
}
const settings=[
 {id:'brightness',label:'Helligkeit',colors:['#315248','#d5ffc9']},
 {id:'warmth',label:'Lichtfarbe',colors:['#a1ceff','#ffbf6a']},
 {id:'effectsVolume',label:'Soundeffekte',colors:['#263e32','#8ae1b2']},
 {id:'musicVolume',label:'Radiomusik',colors:['#263b53','#8ad4ff']}
] as const
const sliders=settings.map(({id})=>document.getElementById(id) as HTMLInputElement)
function settingValue(index:number){
 const {id}=settings[index]
 return id==='brightness'||id==='warmth'?electrical[id]:audioSettings[id]
}
let currentSlider=0
function adjust(index:number,value:number){
 const input=sliders[index]
 currentSlider=index
 input.value=String(value)
 const {id}=settings[index],next=input.valueAsNumber
 if(id==='brightness'||id==='warmth'){electrical[id]=next;document.dispatchEvent(new Event('lighting-change'))}
 else setAudioSetting(id,next)
 render()
}
function drawShopIcon(c:CanvasRenderingContext2D,id:string,x:number,y:number,size:number){
 const src=stockSource().find(r=>r.id===id)?.icon
 if(src){
  let image=stockIcons.get(id)
  if(!image||image.src!==src){
   image=new Image();stockIcons.set(id,image)
   image.onload=()=>{if(active&&page==='shop')render()};image.src=src
  }
  if(image.complete&&image.naturalWidth){c.imageSmoothingEnabled=false;c.drawImage(image,x,y,size,size);return}
 }
 c.fillStyle=products.find(p=>p.id===id)?.color??'#a9bc9a';c.fillRect(x+size*.25,y+size*.25,size*.5,size*.5)
}
function render(){
 syncGuide()
 const c=(texture.image as HTMLCanvasElement).getContext('2d')!
 c.fillStyle='#102921';c.fillRect(0,0,768,520)
 c.fillStyle='#92efa1';c.textAlign='left';c.textBaseline='alphabetic'
 c.font='bold 64px monospace';c.fillText(tr(labels[page]),44,105,680)
 c.fillStyle='#426b4c';c.fillRect(44,139,680,3)
 if(page==='home'){
 for(let i=0;i<pages.length;i++){
 const y=151+i*78
 const guideHome=i===0&&unlockGuideStep()===2
 if(selected===i||guideHome){c.fillStyle=guideHome?'#635623':'#1f4430';c.fillRect(34,y,700,70)}
 c.fillStyle=guideHome?'#ffe177':selected===i?'#ceffd0':'#82b78c';c.font='bold 44px monospace'
 if(selected===i)c.fillText('>',52,y+51)
 if(pages[i]==='multiplayer'&&!multiplayerEnabled){
  c.fillStyle='#82b78c';c.font='bold 32px monospace'
  c.fillText(tr(labels[pages[i]]),112,y+33)
  c.font='bold 20px monospace';c.fillStyle='#a1c5a5'
  c.fillText('Coming Soon',112,y+59)
 }else c.fillText(tr(labels[pages[i]]),112,y+61)
 }
 }
 room.hidden=page!=='multiplayer'
 if(page==='multiplayer')drawRoom(c)
 sliders.forEach((input,i)=>{
  input.hidden=page!=='settings'
  if(input.hidden)return
  const {id,label,colors}=settings[i]
  input.setAttribute('aria-label',tr(label))
  const value=settingValue(i),y=210+78*i
  input.style.top=(y/520*100-5.5)+'%'
  input.value=String(value)
  c.textAlign='left';c.fillStyle=currentSlider===i?'#ceffd0':'#82b78c';c.font='bold 26px monospace'
  c.fillText(tr(label),60,y-21)
  c.textAlign='right';c.font='bold 22px monospace'
  c.fillText(id==='warmth'?Math.round(6500-38*value)+' K':value+' %',706,y-21)
  const gradient=c.createLinearGradient(64,0,704,0)
  gradient.addColorStop(0,colors[0]);gradient.addColorStop(1,colors[1])
  c.fillStyle=gradient;c.fillRect(64,y-5,640,10)
  const x=64+640*(value-Number(input.min))/(Number(input.max)-Number(input.min))
  c.fillStyle='#edffec';c.fillRect(x-7,y-13,14,26)
 })
 stockTable.hidden=page!=='stock'
 shop.hidden=page!=='shop'&&page!=='categories'&&page!=='furniture'
 if(page==='categories'||page==='furniture'){
 shop.replaceChildren()
 const entries=page==='categories'?[{name:'Lebensmittel',disabled:!shopReady(),detail:shopReady()?'Vorräte bestellen':'Zuerst alle Möbel kaufen',action:()=>openCategory(0)},{name:'Ausrüstung',disabled:false,detail:'Laden ausstatten',action:()=>openCategory(1)}]:furnitureEntries(c)

 entries.forEach((entry,i)=>{
 const y=(page==='furniture'?173:153)+i*44
 const guided=page==='categories'&&unlockGuideStep()>=3&&i===0
 c.fillStyle=guided?'#635623':page==='categories'&&category===i?'#1f4430':i%2?'#102921':'#173a2b';c.fillRect(30,y,708,42)
 c.fillStyle=guided?'#ffe177':entry.disabled?'#62816b':'#d3efd5';c.textAlign='left';c.font='bold 25px monospace';c.fillText(tr(entry.name)+('quantity' in entry&&Number(entry.quantity)>1?' ×'+entry.quantity:''),44,y+29,430)
 c.textAlign='right';c.font='19px monospace';c.fillText(tr(entry.detail),719,y+30,280)
 const row=document.createElement('div');row.className='shop-row';row.style.top=(y/520*100)+'%';row.style.height=(42/520*100)+'%'
 if('action' in entry){
  const button=document.createElement('button');button.type='button';button.setAttribute('aria-label',tr(entry.name));button.disabled=entry.disabled;button.onclick=entry.action;row.append(button);shop.append(row)
 }
 })
 if(page==='furniture')drawFurnitureCheckout(c)
 c.textAlign='left';c.fillStyle='#92efa1';c.font='bold 23px monospace';c.fillText(moneyText(balance())+'   ·   '+furniture.filter(f=>owned(f.id)).length+'/'+furniture.length+' '+tr('Möbel'),44,489,680)
 }
 if(page==='shop'){
 c.fillStyle='#92efa1';c.font='bold 25px monospace';c.textAlign='right';c.fillText(moneyText(balance()),724,107)
 shop.replaceChildren()
 const guide=unlockGuideStep()
 groupNames.forEach((name,i)=>{
  const x=91+i*243,highlight=guide===3&&i===(unlockGuideProduct()==='durum'?0:1)
  c.fillStyle=highlight?'#635623':i===shopGroup?'#28533a':'#173629'
  c.fillRect(x,147,100,100)
  c.strokeStyle=highlight?'#ffda56':i===shopGroup?'#83d497':'#385d44';c.lineWidth=2;c.strokeRect(x+1,148,98,98)
  drawShopIcon(c,groupIcons[i],x+24,152,52)
  c.fillStyle=highlight?'#ffe177':'#d3efd5';c.textAlign='center';c.font='bold 18px monospace';c.fillText(tr(name),x+50,232,96)
  const button=document.createElement('button');button.type='button';button.className='shop-tab'
  Object.assign(button.style,{left:x/768*100+'%',top:147/520*100+'%',width:100/768*100+'%',height:100/520*100+'%'})
  button.setAttribute('aria-label',tr(name));button.onclick=()=>chooseGroup(i);shop.append(button)
 })
 const list=groupProducts()
 list.slice(shopScroll,shopScroll+4).forEach((p,i)=>{
 const y=254+i*44,count=cart.get(p.id)??0,highlight=guide===4&&p.id===unlockGuideProduct()
 c.fillStyle=highlight?'#635623':i%2?'#102921':'#173a2b';c.fillRect(30,y-2,694,42)
 drawShopIcon(c,p.id,39,y+1,36)
 c.textAlign='left';c.fillStyle=highlight?'#ffe177':'#d3efd5';c.font='bold 21px monospace';c.fillText(tr(p.name),88,y+17,410)
 c.font='16px monospace';c.fillStyle='#91b79a';c.fillText(tr(p.units?p.units+' Stk.':'1 Karton')+' · '+moneyText(p.price),88,y+36,400)
 c.textAlign='center';c.font='bold 24px monospace';c.fillStyle='#92efa1';c.fillText(String(count),555,y+27);c.fillText('−',630,y+27);c.fillText('+',690,y+27)
 const row=document.createElement('div');row.className='shop-row';Object.assign(row.style,{top:(y-2)/520*100+'%',height:42/520*100+'%',width:90/100*100+'%'})
 const add=document.createElement('button');add.type='button';add.setAttribute('aria-label',tr(p.name)+' +');add.disabled=!canAddProduct(p.id,count);add.onclick=()=>addProduct(p.id,1)
 const remove=document.createElement('button');remove.type='button';remove.className='shop-remove';remove.setAttribute('aria-label',tr(p.name)+' −');remove.onclick=()=>addProduct(p.id,-1)
 row.append(add,remove);shop.append(row)
 })
 if(list.length>4){
  c.fillStyle='#284d36';c.fillRect(733,254,9,172)
  const h=172*4/list.length
  c.fillStyle='#92efa1';c.fillRect(733,254+shopScroll/(list.length-4)*(172-h),9,h)
 }
 c.textAlign='left';c.fillStyle='#92bd9b';c.font='16px monospace';c.fillText(tr(shopMessage||deliveryStatus()),44,447,680)
 c.fillStyle='#badabc';c.font='bold 22px monospace';c.fillText(cartSize()+'/'+deliveryLimit+' · '+moneyText(cartTotal()),44,487,350)
 c.fillStyle=canCheckout()?(guide===4&&unlockGuideProduct()==='ayran'&&(cart.get('ayran')??0)>0?'#635623':'#326044'):'#263a30';c.fillRect(416,455,312,51);c.textAlign='center';c.fillStyle='#d8f6cd';c.font='bold 25px monospace';c.fillText(tr('BESTELLEN'),572,489)
 const checkoutButton=document.createElement('button');checkoutButton.id='shopCheckout';checkoutButton.type='button';checkoutButton.setAttribute('aria-label',tr('BESTELLEN'));checkoutButton.disabled=!canCheckout();checkoutButton.onclick=checkout;shop.append(checkoutButton)
 shopKey=balance()+'|'+deliveryStatus()
 }
 if(page==='stock'){
 stockRows=stockSource();stockKey=stockSignature(stockRows)
 stockScroll=Math.min(stockScroll,Math.max(0,stockRows.length-pageSize))
 stockTable.replaceChildren(...stockRows.map(row=>{
 const element=document.createElement('div');element.setAttribute('role','row');element.dataset.stockId=row.id;element.dataset.count=String(row.count)
 for(const text of [row.name,String(row.count),row.detail]){const cell=document.createElement('div');cell.setAttribute('role','cell');cell.textContent=tr(text);element.append(cell)}
 return element
 }))
 stockRows.slice(stockScroll,stockScroll+pageSize).forEach((row,i)=>{
 const y=164+i*70
 if(i%2===0){c.fillStyle='#153326';c.fillRect(30,y-2,692,68)}
 c.fillStyle='#b8ebbf';c.font='bold 32px monospace';c.textAlign='left';c.fillText(tr(row.name),44,y+29,515)
 c.fillStyle=row.count?'#ceffd0':'#60876b';c.textAlign='right';c.font='bold 34px monospace';c.fillText(String(row.count),630,y+29,68)
 c.textAlign='left';c.font='18px monospace';c.fillStyle='#82ae8d';c.fillText(tr(row.detail),44,y+55,585)
 if(row.icon){
 let image=stockIcons.get(row.id)
 if(!image||image.src!==row.icon){
 image=new Image();stockIcons.set(row.id,image)
 image.onload=()=>{if(active&&page==='stock')render()};image.src=row.icon
 }
 if(image.complete&&image.naturalWidth){c.imageSmoothingEnabled=false;c.drawImage(image,660,y+4,58,58)}
 }
 })
 if(stockRows.length>pageSize){
 c.fillStyle='#284d36';c.fillRect(737,164,5,280)
 const height=280*pageSize/stockRows.length
 c.fillStyle='#92efa1';c.fillRect(737,164+stockScroll/(stockRows.length-pageSize)*(280-height),5,height)
 }
 }
 // Keep the full page area available for multiplayer content; controls stay in the app UI/accessibility text.
 texture.needsUpdate=true
 heading.textContent=tr(labels[page])
 ui.setAttribute('aria-label',tr(labels[page])+' – PC')
 ui.dataset.page=page;stockTable.dataset.offset=String(stockScroll)
 document.getElementById('computerKeys')!.textContent=currentLanguage()==='en'?(touchMode?'Tap a row or use the navigation buttons.':'Use arrow keys or scroll. Enter to select, Escape to go back.'):page==='shop'?'Mausrad oder Pfeiltasten: Produkte scrollen. Klick: hinzufügen. Minus: entfernen. Escape: Zurück.':page==='stock'?'Pfeiltasten oder Mausrad: Bestand scrollen. Escape: Zurück.':'Pfeiltasten: Auswahl. Enter oder Linksklick: Öffnen. Escape: Zurück oder PC schließen.'
 buttons.forEach((button,i)=>{
 button.textContent=tr(labels[pages[i]]);button.setAttribute('aria-label',tr(labels[pages[i]]))
 button.hidden=page!=='home';button.disabled=pages[i]==='multiplayer'&&!multiplayerEnabled
 button.setAttribute('aria-current',String(selected===i))
 })
}
function drawRoom(c:CanvasRenderingContext2D){
 const code=inviteCode(),enabled=!!code
 const action=tr(roomPending?'Verbinden …':enabled?'Mehrspieler ausschalten':'Mehrspieler einschalten')
 toggleRoom.textContent=action
 toggleRoom.disabled=roomPending||(!enabled&&!canHost())
 c.textAlign='left';c.fillStyle='#92efa1';c.font='bold 29px monospace'
 c.fillText(tr(enabled?'Mehrspieler an':'Mehrspieler aus'),44,199)
 c.font='bold 62px monospace';c.fillStyle='#edffec'
 if(code)c.fillText(code.split('').join(' '),44,291,680)
 c.fillStyle=toggleRoom.disabled?'#254536':'#356147';c.fillRect(34,333,700,63)
 c.fillStyle='#ebffeb';c.font='bold 27px monospace'
 c.fillText(action,54,374,665)
 c.font='22px monospace';c.fillStyle='#a1c5a5'
 const message=roomMessage||(!canHost()?'Mehrspieler ist nach dem Tutorial in der Online-Version verfügbar.':enabled?'Code für einen Gast teilen.':'Öffnet eine temporäre Runde für zwei.')
 c.fillText(tr(message),44,437,680)
}
async function changeRoom(){
 if(!multiplayerEnabled||toggleRoom.disabled||roomPending)return
 roomPending=true;roomMessage='';render()
 try{await toggleHosting()}catch(error){roomMessage=error instanceof Error?error.message:'Mehrspieler ist gerade nicht verfügbar.'}
 finally{roomPending=false;render()}
}
function select(i:number){if(page!=='home'||selected===i||pages[i]==='multiplayer'&&!multiplayerEnabled)return;selected=i;render()}
function stockSignature(rows:StockEntry[]){return rows.map(r=>r.id+'|'+r.count+'|'+r.detail+'|'+r.icon.length).join(';')}
function scrollStock(delta:number){
 const next=Math.max(0,Math.min(stockRows.length-pageSize,stockScroll+delta))
 if(stockScroll!==next){stockScroll=next;render()}
}
function enter(){if(page!=='home'||!multiplayerEnabled&&pages[selected]==='multiplayer')return;page=pages[selected];if(page==='categories')unlockGuideAction('categories');category=shopReady()?0:1;stockScroll=shopScroll=0;shopMessage='';render();ui.focus({preventScroll:true})}
export function setupComputer(source:()=>StockEntry[]=()=>[]){
 sliders.forEach((input,i)=>input.oninput=()=>adjust(i,input.valueAsNumber))
 toggleRoom.onclick=()=>void changeRoom()
 document.addEventListener('multiplayer-change',()=>{if(texture&&page==='multiplayer')render()})
 stockSource=source
 document.addEventListener('language-change',()=>{if(texture)render()})
 document.getElementById('pcBack')!.onclick=()=>{if(active)backPage()}
 document.getElementById('pcClose')!.onclick=()=>{if(active)closeComputer()}
 hitArea.append(document.getElementById('mobilePCNav')!)
 let finger:number|null=null,origin=0,swiped=false
 let scrollPointer:number|null=null
 const dragScroll=(y:number)=>{
  const rect=shop.getBoundingClientRect(),list=groupProducts()
  if(list.length<=4||!rect.height)return
  const next=Math.max(0,Math.min(list.length-4,Math.round(((y-rect.top)/rect.height*520-254)/172*(list.length-4))))
  if(next!==shopScroll){shopScroll=next;render()}
 }
 shop.addEventListener('pointerdown',e=>{
  if(page!=='shop'||groupProducts().length<=4)return
  const r=shop.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*768,y=(e.clientY-r.top)/r.height*520
  if(x<729||y<254||y>426)return
  e.preventDefault();e.stopPropagation();scrollPointer=e.pointerId;shop.setPointerCapture(e.pointerId);dragScroll(e.clientY)
 })
 shop.addEventListener('pointermove',e=>{if(e.pointerId===scrollPointer){e.preventDefault();e.stopPropagation();dragScroll(e.clientY)}})
 for(const event of ['pointerup','pointercancel','lostpointercapture'] as const)shop.addEventListener(event,e=>{if(e.pointerId===scrollPointer)scrollPointer=null})
 hitArea.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='touch'||finger!==null)return
  swiped=false
  if(page==='shop'||page==='stock'){finger=e.pointerId;origin=e.clientY}
 })
 window.addEventListener('pointermove',e=>{
  if(e.pointerId!==finger||!active)return
  const step=Math.max(16,hitArea.clientHeight*.11)
  const rows=Math.trunc((origin-e.clientY)/step)
  if(Math.abs(origin-e.clientY)>8)swiped=true
  if(!rows)return
  origin-=rows*step
  if(page==='shop')scrollShop(rows)
  else if(page==='stock')scrollStock(rows)
 })
 for(const event of ['pointerup','pointercancel'] as const)window.addEventListener(event,e=>{
  if(e.pointerId===finger)finger=null
 })
 hitArea.addEventListener('click',e=>{
  if(swiped&&e.detail){e.preventDefault();e.stopImmediatePropagation()}
 },true)
 texture=canvas(768,520,()=>{})
 const material=pcScreen.material as T.MeshBasicMaterial
 material.map?.dispose();material.map=texture;material.needsUpdate=true
 render()
 buttons.forEach((button,i)=>{
 button.addEventListener('pointermove',e=>{if(active&&e.pointerType!=='touch')select(i)})
 button.addEventListener('focus',()=>{if(active&&!touchMode)select(i)})
 button.addEventListener('pointerup',e=>{if(active&&e.pointerType==='touch'){e.preventDefault();selected=i;enter()}})
 button.addEventListener('click',()=>{if(active){selected=i;enter()}})
 })
 stockTable.addEventListener('wheel',event=>{
 if(!active||page!=='stock'||!event.deltaY)return
 event.preventDefault();event.stopPropagation()
 const now=performance.now();if(now-lastWheel<65)return
 lastWheel=now;scrollStock(Math.sign(event.deltaY))
 },{passive:false})
 shop.addEventListener('wheel',event=>{if(active&&page==='shop'&&event.deltaY){event.preventDefault();scrollShop(Math.sign(event.deltaY))}},{passive:false})
 window.addEventListener('keydown',event=>{
 // The PC owns the entire Escape press, including repeats after it closes.
 if(event.code==='Escape'&&(escapeHeld||pending)){event.preventDefault();event.stopImmediatePropagation();return}
 if(!active)return
 event.preventDefault();event.stopImmediatePropagation()
 if(page==='furniture'&&(event.code==='ArrowLeft'||event.code==='ArrowRight')){
  furnitureSection=event.code==='ArrowRight'?1:0;render();return
 }
 if(page==='settings'&&event.code.startsWith('Arrow')){
  if(event.code==='ArrowUp'||event.code==='ArrowDown'){
   currentSlider=(currentSlider+settings.length+(event.code==='ArrowDown'?1:-1))%settings.length;render()
  }else adjust(currentSlider,settingValue(currentSlider)+(event.code==='ArrowRight'?5:-5))
  return
 }
 if(page==='shop'){
 if(event.code==='ArrowLeft'||event.code==='ArrowRight'){chooseGroup((shopGroup+(event.code==='ArrowRight'?1:2))%3);return}
 if(event.code==='ArrowUp'){scrollShop(-1);return}
 if(event.code==='ArrowDown'){scrollShop(1);return}
 if(event.code==='PageUp'){scrollShop(-pageSize);return}
 if(event.code==='PageDown'){scrollShop(pageSize);return}
 }
 if(page==='stock'){
 if(event.code==='ArrowUp'){scrollStock(-1);return}
 if(event.code==='ArrowDown'){scrollStock(1);return}
 if(event.code==='PageUp'){scrollStock(-pageSize);return}
 if(event.code==='PageDown'){scrollStock(pageSize);return}
 if(event.code==='Home'){scrollStock(-stockRows.length);return}
 if(event.code==='End'){scrollStock(stockRows.length);return}
 }
 if(event.code==='ArrowUp'||event.code==='ArrowDown'){
 if(page==='home'){select((selected+(event.code==='ArrowUp'?pages.length-1:1))%pages.length);buttons[selected].focus({preventScroll:true})}
 else if(page==='categories'&&shopReady()){category=1-category;render()}
 }else if((event.code==='Enter'||event.code==='NumpadEnter')&&!event.repeat){if(page==='multiplayer')void changeRoom();else if(page==='shop'){const g=unlockGuideStep();if(g===4&&unlockGuideProduct()!=='ayran'){unlockGuideAction(unlockGuideProduct());render()}else checkout()}else if(page==='categories'){openCategory(category)}else enter()}
 else if(event.code==='Escape'&&!event.repeat){
 escapeHeld=true
 backPage()
 }
 },true)
 window.addEventListener('keyup',event=>{
 if(event.code!=='Escape'||!escapeHeld)return
 event.preventDefault();event.stopImmediatePropagation();escapeHeld=false
 document.dispatchEvent(new CustomEvent('computer-escape-release'))
 },true)
 window.addEventListener('blur',()=>{escapeHeld=false})
 window.addEventListener('pagehide',()=>{escapeHeld=false})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)escapeHeld=false})
}
const topLeft=new T.Vector3(),bottomRight=new T.Vector3()
export function computerView(camera:T.PerspectiveCamera,blend:number){
 if(!active){ui.hidden=true;return}
 if(lastGuide!==unlockGuideStep()){lastGuide=unlockGuideStep();render()}
 if((page==='shop'||page==='furniture')&&shopKey!==balance()+'|'+deliveryStatus()){if(shopMessage==='Bestellung in Auftrag gegeben')shopMessage='';render()}
 if(page==='stock'&&performance.now()-stockCheck>=100){
 stockCheck=performance.now()
 if(stockSignature(stockSource())!==stockKey)render()
 }
 pcScreen.updateWorldMatrix(true,false)
 topLeft.set(-.5,.5,0).applyMatrix4(pcScreen.matrixWorld).project(camera)
 bottomRight.set(.5,-.5,0).applyMatrix4(pcScreen.matrixWorld).project(camera)
 const left=(topLeft.x+1)*innerWidth/2,top=(1-topLeft.y)*innerHeight/2
 Object.assign(hitArea.style,{left:left+'px',top:top+'px',width:(bottomRight.x-topLeft.x)*innerWidth/2+'px',height:(topLeft.y-bottomRight.y)*innerHeight/2+'px'})
 ui.hidden=blend<.995
 if(!ui.hidden&&document.activeElement===document.querySelector('canvas'))ui.focus({preventScroll:true})
}
export function computerCamera(camera:T.PerspectiveCamera){
 const fov=36,tan=Math.tan(T.MathUtils.degToRad(fov/2))
 const distance=Math.max(.316/(2*tan*(touchMode?.70:.53)),.466/(2*tan*camera.aspect*(touchMode?.94:.76)))
 camera.fov=fov;camera.position.set(4.87,1.168,6.922-distance)
 camera.lookAt(4.87,1.168,6.922);camera.updateProjectionMatrix()
}
