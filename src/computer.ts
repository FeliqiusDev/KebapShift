import {upgrades,chopDuration,supplyUnlockLevel,kitchenFurniture,diningFurnitureOrders} from './rules'
import {shopLevel} from './orders'
import {multiplayerEnabled} from './feature-flags'
import {canHost,inviteCode,toggleHosting} from './multiplayer'
import {electrical} from './electricity'
import {audioSettings,setAudioSetting} from './audio-settings'
import {tr,currentLanguage} from './i18n'
import {touchMode} from './mobile'
import * as T from 'three'
import {canvas} from './art'
import {deskDisplay} from './desk-computer'
import {pcScreen} from './environment'
import {keys} from './input'
import {LocalComputerAccess,type ComputerAccess,type ComputerLease} from './computer-access'
import {products,starterProducts,orderFurniture,deliveryLimit,deliveryBusy,orderSupplies,type ProductId} from './supply'
import {validSupplyOrder} from './rules'
import {balance,moneyText} from './orders'
import {furniture,owned,ordered,shopReady,entered} from './progression'
import {tutorialActive,tutorialPurchased} from './tutorial-state'
import type {StockEntry} from './cooking'

type Page='home'|'stock'|'categories'|'shop'|'furniture'|'settings'|'multiplayer'|'upgrades'
const pages=['categories','settings','multiplayer','upgrades'] as const
const upgradeLevel=15,upgradeRevealMs=750
let upgradeReveal:number|null=null
const pageUnlocked=(page:Page)=>page==='upgrades'?shopLevel()>=upgradeLevel:page!=='multiplayer'||multiplayerEnabled
const labels={upgrades:'Laden-Upgrades',multiplayer:'Mehrspieler',settings:'Einstellungen',home:'Kebab OS',stock:'Bestand',categories:'Bestellen',shop:'Lebensmittel',furniture:'Ausrüstung'}
let page:Page='home',selected=0,active=false,pending=false,version=0,busyUntil=0,escapeHeld=false
let category=0,furnitureSection=0
const screenWidth=768,screenHeight=520
const supplyRows={y:151,height:40,count:7}
const stockList={y:92,height:65,count:6}
const supplyScroll={x:732,width:12}
const shopFooter={x:240,y:462,w:288,h:44}
const roomButton={x:194,y:365,w:380,h:52}
function placeControl(node:HTMLElement,x:number,y:number,w:number,h:number){
 Object.assign(node.style,{left:x/screenWidth*100+'%',top:y/screenHeight*100+'%',width:w/screenWidth*100+'%',height:h/screenHeight*100+'%',right:'auto',bottom:'auto'})
}
function control(label:string,x:number,y:number,w:number,h:number,action:()=>void,disabled=false){
 const button=document.createElement('button')
 button.type='button';button.setAttribute('aria-label',label)
 button.disabled=disabled;button.onclick=action
 placeControl(button,x,y,w,h)
 shop.append(button)
 return button
}
const green={accent:'#9bf3ad',foreground:'#e0f6dc',muted:'#97bda2',edge:'#365a46',selected:'#2c5941',panel:'#17372b',surface:'#112d23',disabled:'#293e34'}
function panel(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,selected=false){
 c.fillStyle=selected?green.selected:green.panel;c.fillRect(x,y,w,h)
 c.strokeStyle=selected?'#76c88c':green.edge;c.lineWidth=2;c.strokeRect(x+1,y+1,w-2,h-2)
}
function ink(c:CanvasRenderingContext2D,label:string,x:number,y:number,size:number,color=green.foreground,align:CanvasTextAlign='left',maxWidth=684,bold=true){
 c.fillStyle=color;c.textAlign=align;c.font=(bold?'bold ':'')+size+'px monospace'
 c.fillText(label,x,y,maxWidth)
}
const glyphs={
 sun:['000101000','000010000','100111001','001111100','111111111','001111100','100111001','000010000','000101000'],
 warmth:['000111000','001000100','001010100','001010100','001010100','011010110','010111010','011111110','001111100'],
 sound:['000001000','000011010','111111001','111111101','111111101','111111001','000011010','000001000'],
 music:['000111110','000100010','000111110','000100010','000100010','011100010','111101110','111001110'],
 shop:['111111111','100000001','111111111','001000100','011111110','010000010','010000010','011111110'],
 settings:['111111111','001100000','111111111','000000000','111111111','000011000','111111111'],
 people:['011000110','111001111','011000110','000000000','111001110','111111111','111111111','100000001'],
 upgrades:['000010000','000111000','001111100','011111110','111111111','000111000','000111000','000111000','000111000'],
 lock:['001111100','011000110','110000011','110000011','111111111','111101111','111101111','111111111'],
 box:['001111100','011111110','111000111','101111101','101010101','101010101','100000001','111111111']
} as const
function glyph(c:CanvasRenderingContext2D,id:keyof typeof glyphs,x:number,y:number,pixel:number,color=green.accent){
 c.fillStyle=color
 glyphs[id].forEach((row,j)=>[...row].forEach((dot,i)=>{if(dot==='1')c.fillRect(x+i*pixel,y+j*pixel,pixel,pixel)}))
}
function thumb(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,rows:number,visible:number,offset:number){
 if(rows<=visible)return
 c.fillStyle=green.edge;c.fillRect(x,y,w,h)
 const size=h*visible/rows
 c.fillStyle=green.accent;c.fillRect(x,y+offset/(rows-visible)*(h-size),w,size)
}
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
let shopScroll=0,shopMessage='',shopKey='',shopGroup=0
let confirmation:{queued:boolean;until:number}|null=null
const orderStatus=document.getElementById('computerOrderStatus')!
const orderViewKey=()=>balance()+'|'+deliveryBusy()
function confirmOrder(queued:boolean){
 confirmation={queued,until:performance.now()+3200}
 shopMessage=''
}
function drawOrderStatus(c:CanvasRenderingContext2D){
 if(shopMessage){ink(c,tr(shopMessage),28,449,17,green.muted,'left',712);return}
 if(!confirmation){
  if(!deliveryBusy())ink(c,tr('Lieferung frei'),28,449,17,green.muted)
  return
 }
 const {queued}=confirmation
 const x=172,y=431,w=424,h=29
 panel(c,x,y,w,h,true)
 c.fillStyle=green.accent
 if(queued)for(const dy of [7,13,19])c.fillRect(x+13,y+dy,16,2)
 else{
  c.fillRect(x+13,y+14,4,4);c.fillRect(x+16,y+17,4,4)
  c.fillRect(x+19,y+13,4,5);c.fillRect(x+22,y+9,4,5);c.fillRect(x+25,y+6,3,4)
 }
 ink(c,tr(queued?'Bestellung in der Warteschlange':'Bestellung bestätigt'),394,y+21,19,green.foreground,'center',380)
}
const groupNames=['Essen','Getränke','Zubehör']
const groupIcons=['fresh0','ayran','plates']
const groupOf=(id:ProductId)=>id==='ayran'||id==='water'||id==='cola'?1:['plates','emptyBox','paper'].includes(id)?2:0
const groupProducts=()=>shopProducts().filter(p=>groupOf(p.id)===shopGroup)
function chooseGroup(group:number){
 shopGroup=group;shopScroll=0
 render()
}
function openCategory(i:number){
 if(i===0&&shopReady()){page='shop';shopGroup=0;shopScroll=0;render()}
 else if(i===1){page='furniture';furnitureSection=kitchenFurniture.every(f=>ordered(f.id))?1:0;render()}
}
function furnitureEntries(c:CanvasRenderingContext2D){
 const sectionNames=['Küche','Gastraum']
 sectionNames.forEach((name,index)=>{
  const x=28+index*358
  panel(c,x,89,354,44,furnitureSection===index)
  glyph(c,index?'people':'shop',x+18,100,2)
  ink(c,tr(name),x+50,117,21)
  const button=control(tr(name),x,89,354,44,()=>{furnitureSection=index;render()})
  button.setAttribute('aria-pressed',String(furnitureSection===index))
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
 shopKey=orderViewKey()
 drawOrderStatus(c)
 const {x,y,w,h}=shopFooter
 panel(c,x-44,y,w+88,h,!disabled)
 ink(c,label,384,y+28,20,disabled?green.muted:green.foreground,'center',w+68)
 ink(c,remaining.length?moneyText(price):tr('Bestellt'),726,y+29,22,green.accent,'right',150)
 control(label,x-44,y,w+88,h,()=>{
  const queued=deliveryBusy()
  if(orderFurniture(section)){confirmOrder(queued);render()}
 },disabled).id='shopCheckout'
}
const shopProducts=()=>tutorialActive()&&!tutorialPurchased()?starterProducts:products.filter(p=>p.id!=='fryer'&&shopLevel()>=supplyUnlockLevel(p.id))
const canAddProduct=(id:ProductId,count:number)=>!tutorialActive()||(tutorialPurchased()?id==='emptyBox':id!=='emptyBox'&&count===0)
const cartSize=()=>[...cart.values()].reduce((a,b)=>a+b,0)
const cartTotal=()=>products.reduce((sum,p)=>sum+p.price*(cart.get(p.id)??0),0)
function addProduct(id:ProductId,delta:number){
 const count=cart.get(id)??0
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
 const queued=deliveryBusy()
 if(orderSupplies(ids)){cart.clear();confirmOrder(queued)}else shopMessage='Warenkorb leer oder Guthaben zu gering'
 render()
}
export function resetShop(){cart.clear();shopScroll=0;shopGroup=0;shopMessage='';confirmation=null;upgradeReveal=null;orderStatus.textContent=''}
function scrollShop(delta:number){
 const next=T.MathUtils.clamp(shopScroll+delta,0,Math.max(0,groupProducts().length-supplyRows.count))
 if(next!==shopScroll){shopScroll=next;render()}
}
const stockTable=document.getElementById('computerStock')!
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
 session={access:authority,lease};active=true;page='home';selected=0;busyUntil=0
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
 page='home';confirmation=null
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
   image.onload=()=>{if(active&&(page==='shop'||page==='stock'))render()};image.src=src
  }
  if(image.complete&&image.naturalWidth){c.imageSmoothingEnabled=false;c.drawImage(image,x,y,size,size);return}
 }
 c.fillStyle=products.find(p=>p.id===id)?.color??'#a9bc9a';c.fillRect(x+size*.25,y+size*.25,size*.5,size*.5)
}
function drawHome(c:CanvasRenderingContext2D){
 const icons=['shop','settings','people','upgrades'] as const
 pages.forEach((target,i)=>{
  const y=88+i*105,disabled=!pageUnlocked(target),upgrades=target==='upgrades'
  const animate=upgrades&&!disabled&&upgradeReveal!==null
  const progress=animate&&upgradeReveal!==null&&upgradeReveal>=0
   ?T.MathUtils.smoothstep(performance.now()-upgradeReveal,0,upgradeRevealMs):0
  panel(c,28,y,712,92,i===selected||(animate&&progress>.28&&progress<.85))
  c.fillStyle=disabled?green.disabled:green.surface;c.fillRect(48,y+15,63,62)
  glyph(c,icons[i],62,y+26,4,disabled?green.muted:green.accent)
  ink(c,tr(labels[target]),137,y+55,29,disabled?green.muted:green.foreground,'left',410)
  if(upgrades&&(disabled||animate)){
   c.save();c.globalAlpha=disabled?1:1-progress
   glyph(c,'lock',683,y+32-progress*13,3,green.muted)
   ink(c,'Level '+upgradeLevel,667,y+54-progress*13,18,green.muted,'right')
   c.restore()
  }
  if(!disabled){
   c.save();c.globalAlpha=animate?progress:1
   ink(c,'›',710,y+58,30,green.accent,'right');c.restore()
  }else if(!upgrades)ink(c,tr('Demnächst'),710,y+55,19,green.muted,'right')
  placeControl(buttons[i],28,y,712,92)
 })
}
const upgradeViewKey=()=>orderViewKey()+upgrades.map(entry=>ordered(entry.id)).join()
function drawUpgrades(c:CanvasRenderingContext2D){
 shopKey=upgradeViewKey()
 upgrades.forEach((entry,index)=>{
  const y=98+index*152
  const bought=ordered(entry.id),disabled=bought||balance()<entry.price
  panel(c,28,y,712,133)
  ink(c,tr(entry.name),52,y+54,29,green.foreground,'left',302)
  const detail=entry.id==='dishwasher'?'10 '+tr('Teller')+' / '+entry.seconds+' s':chopDuration+' s / '+tr('Gemüse')
  ink(c,detail,52,y+95,21,green.muted)
  const label=bought?tr(owned(entry.id)?'Installiert':'Bestellt'):tr('Kaufen')+'  '+moneyText(entry.price)
  panel(c,370,y+34,344,65,!disabled)
  ink(c,label,542,y+67,23,disabled?green.muted:green.accent,'center')
  const button=control(label,370,y+34,344,65,()=>{
   const queued=deliveryBusy()
   if(orderFurniture(entry.id)){confirmOrder(queued);render()}
  },disabled)
  button.id=entry.id==='mixer'?'buyMixer':'buyDishwasher'
 })
 if(confirmation)drawOrderStatus(c)
}
function drawSettings(c:CanvasRenderingContext2D){
 const icons=['sun','warmth','sound','music'] as const
 sliders.forEach((input,i)=>{
  const {id,label,colors}=settings[i]
  const value=settingValue(i),y=88+i*102
  panel(c,28,y,712,93,currentSlider===i)
  glyph(c,icons[i],49,y+28,4)
  const display=id==='warmth'?Math.round(6500-38*value)+' K':value+' %'
  ink(c,tr(label),112,y+34,25)
  ink(c,display,712,y+34,24,green.accent,'right')
  const track={x:112,y:y+57,w:594}
  input.setAttribute('aria-label',tr(label))
  input.value=String(value)
  placeControl(input,track.x-7,track.y-13,track.w+14,38)
  const gradient=c.createLinearGradient(track.x,0,track.x+track.w,0)
  gradient.addColorStop(0,colors[0]);gradient.addColorStop(1,colors[1])
  c.fillStyle=gradient;c.fillRect(track.x,track.y,track.w,8)
  const position=(value-Number(input.min))/(Number(input.max)-Number(input.min))
  c.fillStyle='#edffec';c.fillRect(track.x+track.w*position-6,track.y-6,12,20)
 })
}
function drawCategories(c:CanvasRenderingContext2D){
 const ready=shopReady(),installed=furniture.filter(item=>owned(item.id)).length
 const entries=[
  {name:'Lebensmittel',detail:ready?'Vorräte bestellen':'Zuerst alle Möbel kaufen',icon:'shop',disabled:!ready},
  {name:'Ausrüstung',detail:'Laden ausstatten',icon:'box',disabled:false},
 ] as const
 entries.forEach((entry,i)=>{
  const y=102+i*152
  panel(c,28,y,712,136,category===i)
  c.fillStyle=green.surface;c.fillRect(47,y+24,88,88)
  glyph(c,entry.icon,65,y+42,6,entry.disabled?green.muted:green.accent)
  ink(c,tr(entry.name),156,y+62,32,entry.disabled?green.muted:green.foreground)
  ink(c,tr(entry.detail),156,y+95,21,green.muted,'left',520)
  if(!entry.disabled)ink(c,'›',706,y+79,37,green.accent,'right')
  control(tr(entry.name),28,y,712,136,()=>openCategory(i),entry.disabled)
 })
 panel(c,28,426,712,69)
 ink(c,moneyText(balance()),50,471,24,green.accent)
 ink(c,installed+'/'+furniture.length+' '+tr('Möbel'),718,454,18,green.muted,'right')
 c.fillStyle=green.surface;c.fillRect(421,466,297,9)
 c.fillStyle=green.accent;c.fillRect(421,466,297*(installed/furniture.length),9)
}
function drawEquipment(c:CanvasRenderingContext2D){
 furnitureEntries(c).forEach((entry,i)=>{
  const y=143+i*44
  c.fillStyle=i%2?green.surface:green.panel;c.fillRect(28,y,712,41)
  glyph(c,'box',44,y+10,2,entry.disabled?green.muted:green.accent)
  ink(c,tr(entry.name)+(entry.quantity>1?' ×'+entry.quantity:''),79,y+28,23,entry.disabled?green.muted:green.foreground,'left',454)
  ink(c,entry.detail,720,y+27,21,entry.disabled?green.muted:green.accent,'right',175)
 })
 drawFurnitureCheckout(c)
}
function drawSupplies(c:CanvasRenderingContext2D){
 groupNames.forEach((name,i)=>{
  const x=28+i*239
  panel(c,x,85,234,43,i===shopGroup)
  drawShopIcon(c,groupIcons[i],x+34,88,36)
  ink(c,tr(name),x+83,113,22)
  const button=control(tr(name),x,85,234,43,()=>chooseGroup(i))
  button.className='shop-tab';button.setAttribute('aria-pressed',String(i===shopGroup))
 })
 ink(c,tr('Produkt'),38,144,14,green.muted)
 ink(c,tr('Preis'),516,144,14,green.muted,'right')
 ink(c,tr('Menge'),656,144,14,green.muted,'center')
 const list=groupProducts(),{y:top,height,count:visible}=supplyRows
 list.slice(shopScroll,shopScroll+visible).forEach((product,i)=>{
  const y=top+i*height,count=cart.get(product.id)??0
  c.fillStyle=i%2?green.surface:green.panel;c.fillRect(28,y,698,height-2)
  drawShopIcon(c,product.id,37,y,38)
  ink(c,tr(product.name),83,y+25,23,green.foreground,'left',325)
  ink(c,product.units?tr(product.units+' Stk.'):'1×',433,y+24,17,green.muted,'right',53)
  ink(c,moneyText(product.price),516,y+25,21,green.foreground,'right',78)
  panel(c,578,y+3,44,height-8)
  panel(c,682,y+3,44,height-8)
  ink(c,'−',600,y+27,25,count?green.accent:green.muted,'center')
  ink(c,String(count),651,y+26,24,green.foreground,'center')
  const canAdd=canAddProduct(product.id,count)
  ink(c,'+',704,y+27,25,canAdd?green.accent:green.muted,'center')
  control(tr(product.name)+' −',578,y,45,height,()=>addProduct(product.id,-1),!count).className='shop-remove'
  // Preserve the familiar click-on-row add action as well as the plus target.
  const add=control(tr(product.name)+' +',28,y,549,height,()=>addProduct(product.id,1),!canAdd)
  add.className='shop-row'
  const plus=control(tr(product.name)+' +',682,y,44,height,()=>addProduct(product.id,1),!canAdd)
  plus.setAttribute('aria-hidden','true');plus.tabIndex=-1
 })
 thumb(c,supplyScroll.x,top,supplyScroll.width,height*visible-2,list.length,visible,shopScroll)
 drawOrderStatus(c)
 const enabled=canCheckout(),{x,y,w,h}=shopFooter
 panel(c,x,y,w,h,enabled)
 ink(c,tr('BESTELLEN'),384,y+29,23,enabled?green.foreground:green.muted,'center',w-20)
 ink(c,cartSize()+'/'+deliveryLimit,33,y+28,22,green.foreground)
 ink(c,moneyText(cartTotal()),735,y+28,25,green.accent,'right')
 control(tr('BESTELLEN'),x,y,w,h,checkout,!enabled).id='shopCheckout'
 shopKey=orderViewKey()
}
function drawStock(c:CanvasRenderingContext2D){
 stockRows=stockSource();stockKey=stockSignature(stockRows)
 const {y:top,height,count}=stockList
 stockScroll=Math.min(stockScroll,Math.max(0,stockRows.length-count))
 stockTable.replaceChildren(...stockRows.map(row=>{
  const element=document.createElement('div');element.setAttribute('role','row');element.dataset.stockId=row.id;element.dataset.count=String(row.count)
  for(const text of [row.name,String(row.count),row.detail]){const cell=document.createElement('div');cell.setAttribute('role','cell');cell.textContent=tr(text);element.append(cell)}
  return element
 }))
 stockRows.slice(stockScroll,stockScroll+count).forEach((row,i)=>{
  const y=top+i*height
  c.fillStyle=i%2?green.surface:green.panel;c.fillRect(28,y,697,height-2)
  if(row.icon)drawShopIcon(c,row.id,38,y+3,53)
  ink(c,tr(row.name),104,y+27,26,green.foreground,'left',470)
  ink(c,tr(row.detail),104,y+51,17,green.muted,'left',501,false)
  ink(c,String(row.count),706,y+41,30,row.count?green.accent:green.muted,'right',90)
 })
 thumb(c,supplyScroll.x,top,supplyScroll.width,height*count-2,stockRows.length,count,stockScroll)
}
function render(){
 const c=(texture.image as HTMLCanvasElement).getContext('2d')!
 c.fillStyle=green.surface;c.fillRect(0,0,screenWidth,screenHeight)
 c.fillStyle='#173c2e';c.fillRect(0,0,screenWidth,74)
 c.fillStyle=green.edge;c.fillRect(28,72,712,2)
 c.textBaseline='alphabetic'
 ink(c,page==='upgrades'?'Upgrades':tr(labels[page]),384,53,page==='shop'?34:39,green.accent,'center',605)
 if(page==='shop'||page==='furniture'||page==='upgrades')ink(c,moneyText(balance()),touchMode?640:734,52,19,green.accent,'right',120)
 room.hidden=page!=='multiplayer'
 sliders.forEach(input=>input.hidden=page!=='settings')
 stockTable.hidden=page!=='stock'
 shop.hidden=!['shop','categories','furniture','upgrades'].includes(page)
 shop.replaceChildren()
 if(page==='home')drawHome(c)
 if(page==='upgrades')drawUpgrades(c)
 if(page==='settings')drawSettings(c)
 if(page==='categories')drawCategories(c)
 if(page==='furniture')drawEquipment(c)
 if(page==='shop')drawSupplies(c)
 if(page==='stock')drawStock(c)
 if(page==='multiplayer')drawRoom(c)
 // Keep the full page area available for multiplayer content; controls stay in the app UI/accessibility text.
 const status=confirmation&&(page==='shop'||page==='furniture'||page==='upgrades')
  ?tr(confirmation.queued?'Bestellung in der Warteschlange':'Bestellung bestätigt'):''
 if(orderStatus.textContent!==status)orderStatus.textContent=status
 texture.needsUpdate=true
 heading.textContent=tr(labels[page])
 ui.setAttribute('aria-label',tr(labels[page])+' – PC')
 ui.dataset.page=page;stockTable.dataset.offset=String(stockScroll)
 document.getElementById('computerKeys')!.textContent=currentLanguage()==='en'?(touchMode?'Tap a row or use the navigation buttons.':'Use arrow keys or scroll. Enter to select, Escape to go back.'):page==='shop'?'Mausrad oder Pfeiltasten: Produkte scrollen. Klick: hinzufügen. Minus: entfernen. Escape: Zurück.':page==='stock'?'Pfeiltasten oder Mausrad: Bestand scrollen. Escape: Zurück.':'Pfeiltasten: Auswahl. Enter oder Linksklick: Öffnen. Escape: Zurück oder PC schließen.'
 buttons.forEach((button,i)=>{
 button.textContent=tr(labels[pages[i]]);button.setAttribute('aria-label',tr(labels[pages[i]]))
 button.hidden=page!=='home';button.disabled=!pageUnlocked(pages[i])
 button.setAttribute('aria-current',String(selected===i))
 })
}
function drawRoom(c:CanvasRenderingContext2D){
 const code=inviteCode(),enabled=!!code
 const action=tr(roomPending?'Verbinden …':enabled?'Mehrspieler ausschalten':'Mehrspieler einschalten')
 toggleRoom.textContent=action
 toggleRoom.disabled=roomPending||(!enabled&&!canHost())
 panel(c,28,95,712,239,enabled)
 glyph(c,'people',362,119,5,green.accent)
 ink(c,tr(enabled?'Mehrspieler an':'Mehrspieler aus'),384,202,29,green.foreground,'center')
 if(code){
  c.fillStyle=green.surface;c.fillRect(152,226,464,74)
  ink(c,code.split('').join(' '),384,277,43,green.accent,'center')
 }
 const message=roomMessage||(!canHost()?'Mehrspieler ist nach dem Tutorial in der Online-Version verfügbar.':enabled?'Code für einen Gast teilen.':'Öffnet eine temporäre Runde für zwei.')
 ink(c,tr(message),384,enabled?320:260,18,green.muted,'center',664)
 const {x,y,w,h}=roomButton
 panel(c,x,y,w,h,!toggleRoom.disabled)
 ink(c,action,384,y+34,23,toggleRoom.disabled?green.muted:green.foreground,'center',w-20)
 placeControl(toggleRoom,x,y,w,h)
}
async function changeRoom(){
 if(!multiplayerEnabled||toggleRoom.disabled||roomPending)return
 roomPending=true;roomMessage='';render()
 try{await toggleHosting()}catch(error){roomMessage=error instanceof Error?error.message:'Mehrspieler ist gerade nicht verfügbar.'}
 finally{roomPending=false;render()}
}
function select(i:number){if(page!=='home'||selected===i||!pageUnlocked(pages[i]))return;selected=i;render()}
function stockSignature(rows:StockEntry[]){return rows.map(r=>r.id+'|'+r.count+'|'+r.detail+'|'+r.icon.length).join(';')}
function scrollStock(delta:number){
 const next=Math.max(0,Math.min(stockRows.length-stockList.count,stockScroll+delta))
 if(stockScroll!==next){stockScroll=next;render()}
}
function enter(){if(page!=='home'||!pageUnlocked(pages[selected]))return;page=pages[selected];category=shopReady()?0:1;stockScroll=shopScroll=0;shopMessage='';render();ui.focus({preventScroll:true})}
export function setupComputer(source:()=>StockEntry[]=()=>[]){
 sliders.forEach((input,i)=>input.oninput=()=>adjust(i,input.valueAsNumber))
 toggleRoom.onclick=()=>void changeRoom()
 document.addEventListener('multiplayer-change',()=>{if(texture&&page==='multiplayer')render()})
 stockSource=source
 document.addEventListener('shop-level-up',event=>{
  const {previousLevel,level}=(event as CustomEvent<{previousLevel:number;level:number}>).detail
  if(previousLevel<upgradeLevel&&level>=upgradeLevel)upgradeReveal=-1
 })
 document.addEventListener('language-change',()=>{if(texture)render()})
 document.getElementById('pcBack')!.onclick=()=>{if(active)backPage()}
 document.getElementById('pcClose')!.onclick=()=>{if(active)closeComputer()}
 hitArea.append(document.getElementById('mobilePCNav')!)
 let finger:number|null=null,origin=0,swiped=false
 let scrollPointer:number|null=null
 const dragScroll=(y:number)=>{
  const rect=shop.getBoundingClientRect(),list=groupProducts()
  const {count,height,y:top}=supplyRows
  if(list.length<=count||!rect.height)return
  const next=T.MathUtils.clamp(Math.round(((y-rect.top)/rect.height*screenHeight-top)/(height*count)*(list.length-count)),0,list.length-count)
  if(next!==shopScroll){shopScroll=next;render()}
 }
 shop.addEventListener('pointerdown',e=>{
  if(page!=='shop'||groupProducts().length<=supplyRows.count)return
  const r=shop.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*screenWidth,y=(e.clientY-r.top)/r.height*screenHeight
  if(x<supplyScroll.x-4||y<supplyRows.y||y>supplyRows.y+supplyRows.height*supplyRows.count)return
  e.preventDefault();e.stopPropagation();scrollPointer=e.pointerId;shop.setPointerCapture(e.pointerId);dragScroll(e.clientY)
 })
 shop.addEventListener('pointermove',e=>{if(e.pointerId===scrollPointer){e.preventDefault();e.stopPropagation();dragScroll(e.clientY)}})
 for(const event of ['pointerup','pointercancel','lostpointercapture'] as const)shop.addEventListener(event,e=>{if(e.pointerId===scrollPointer)scrollPointer=null})
 hitArea.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='touch'||finger!==null)return
  swiped=false
  if(page==='shop'||page==='stock'){
   const rect=hitArea.getBoundingClientRect(),y=(e.clientY-rect.top)/rect.height*screenHeight
   const layout=page==='shop'?supplyRows:stockList
   if(y>=layout.y&&y<layout.y+layout.height*layout.count){finger=e.pointerId;origin=e.clientY}
  }
 })
 window.addEventListener('pointermove',e=>{
  if(e.pointerId!==finger||!active)return
  const row=page==='shop'?supplyRows.height:stockList.height
  const step=Math.max(14,hitArea.clientHeight*row/screenHeight)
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
 texture=canvas(screenWidth,screenHeight,()=>{})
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
 if(event.code==='Tab')return
 event.preventDefault();event.stopImmediatePropagation()
 if(!event.repeat&&(event.code==='Enter'||event.code==='NumpadEnter'||event.code==='Space')&&
    event.target instanceof HTMLButtonElement&&shop.contains(event.target)&&!event.target.disabled){
  event.target.click();return
 }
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
 if(event.code==='PageUp'){scrollShop(-supplyRows.count);return}
 if(event.code==='PageDown'){scrollShop(supplyRows.count);return}
 }
 if(page==='stock'){
 if(event.code==='ArrowUp'){scrollStock(-1);return}
 if(event.code==='ArrowDown'){scrollStock(1);return}
 if(event.code==='PageUp'){scrollStock(-stockList.count);return}
 if(event.code==='PageDown'){scrollStock(stockList.count);return}
 if(event.code==='Home'){scrollStock(-stockRows.length);return}
 if(event.code==='End'){scrollStock(stockRows.length);return}
 }
 if(event.code==='ArrowUp'||event.code==='ArrowDown'){
 if(page==='home'){
  const direction=event.code==='ArrowUp'?-1:1
  let next=selected
  do{next=(next+direction+pages.length)%pages.length}while(!pageUnlocked(pages[next]))
  select(next);buttons[selected].focus({preventScroll:true})
 }
 else if(page==='categories'&&shopReady()){category=1-category;render()}
 }else if((event.code==='Enter'||event.code==='NumpadEnter')&&!event.repeat){if(page==='multiplayer')void changeRoom();else if(page==='shop')checkout();else if(page==='categories'){openCategory(category)}else enter()}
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
 if(upgradeReveal!==null&&page==='home'&&blend>=.995){
  const time=performance.now()
  if(upgradeReveal<0)upgradeReveal=time
  else if(time-upgradeReveal>=upgradeRevealMs)upgradeReveal=null
  render()
 }
 const expired=!!confirmation&&performance.now()>=confirmation.until
 if(expired)confirmation=null
 const upgradeChanged=page==='upgrades'&&shopKey!==upgradeViewKey()
 if(expired||upgradeChanged||((page==='shop'||page==='furniture')&&shopKey!==orderViewKey()))render()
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
 const {width,height,x,y,z}=deskDisplay
 const distance=Math.max(height/(2*tan*(touchMode?.70:.53)),width/(2*tan*camera.aspect*(touchMode?.94:.76)))
 camera.fov=fov;camera.position.set(x,y,z-distance)
 camera.lookAt(x,y,z);camera.updateProjectionMatrix()
}
