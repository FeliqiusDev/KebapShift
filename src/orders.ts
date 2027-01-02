import {startingFunds} from './rules'
import {shiftRecipe,experienceProgress} from './rules'
import {developerContent} from './developer-content'
import {mains} from './electricity'
import {tr,currentLanguage} from './i18n'
import * as T from 'three'
import {canvas,worldHud} from './art'
import {tutorialActive,tutorialStage,tutorialStages} from './tutorial-state'
import {shopReady} from './progression'
import {showExperience,updateExperience} from './experience-hud'
import {showSaleReward,updateSaleRewards,resetSaleRewards} from './sale-effects'
import {recipeBookLevelUp,syncRecipeBookExperience} from './recipe-book'
import {orderFeedback,resetPaymentDisplay} from './payment-display'

export const ingredients=['Tomate','Salat','Zwiebeln','Rotkohl','Gurke','Fleisch','Knoblauchsoße','Scharfe Soße','Kräutersoße','Gelbe Paprika']
import {generateOrders,normalizeOrders,expectedContents,matchesOrder,courierRecipe,orderPrice,orderExperience,orderTip,recipeTime,aliVipOrder,type OrderRecipe} from './rules'
import {recordAction} from './server-game'
import {acceptingGuests,recordExpense,recordMiss,recordSale} from './day'
const orders=generateOrders(true)
let seed=Math.floor(Math.random()*4294967296)
let cachedLevel=0,cachedIndex=-1,cachedRecipe:OrderRecipe
const forcedOrders=new Map<number,OrderRecipe>()
function recipe(i:number){
 const forced=forcedOrders.get(i)
 if(forced)return forced
 if(i===vipIndex)return aliVipOrder
 if(i!==cachedIndex||cachedLevel!==shopLevel()){
  cachedLevel=shopLevel()
  cachedIndex=i
  cachedRecipe=shiftRecipe(orders,i,seed,xp)
 }
 return cachedRecipe
}
export type OrderSnapshot={index:number;cents:number;cancelled:number[];recipes:OrderRecipe[];timeLeft?:number;seed?:number;xp?:number;aliDue?:boolean;vipIndex?:number}
const startingBalance=developerContent?300000:0
export function grantStartingFunds(){
 if(developerContent)return
 recordAction({type:'claim'});cents=startingFunds
 payment.textContent='+'+moneyText(cents)
 payment.hidden=false;paymentAge=0
 payment.classList.remove('paid');void payment.offsetWidth;payment.classList.add('paid')
}
let index=0, cents=startingBalance, shown=startingBalance, xp=0,aliDue=false
export const shopLevel=()=>experienceProgress(xp).level
export function boostLevel(){
 if(!developerContent)return
 const progress=experienceProgress(xp),before=xp,previousLevel=progress.level
 recordAction({type:'levelBoost'})
 xp+=progress.required-progress.remaining
 if(previousLevel<10&&experienceProgress(xp).level>=10)aliDue=true
 showExperience(xp)
 recipeBookLevelUp(before,xp)
 announceShopLevel(previousLevel)
}
function announceShopLevel(previousLevel:number){
 const level=shopLevel()
 if(level>previousLevel)document.dispatchEvent(new CustomEvent('shop-level-up',{detail:{previousLevel,level}}))
}
let vipIndex=-1
export const isVipOrder=(i=index)=>i===vipIndex
export const aliCustomerDue=()=>aliDue
export function setVipCustomer(i:number|null){vipIndex=i??-1;last='';orderDisplay()}
export const courierOrder=(i:number)=>!isVipOrder(i)&&courierRecipe(recipe(i))
let pendingCash=0,pendingXp=0
const collectedCash=()=>Math.max(0,cents-pendingCash)
let timeLeft:number|undefined
export function advanceOrderClock(dt:number){
 if(index===0)return false
 timeLeft=timeLeft===undefined?recipeTime(recipe(index),isVipOrder()):Math.max(0,timeLeft-dt)
 return timeLeft===0
}
export function syncOrderClock(seconds?:number){
 timeLeft=index>0&&typeof seconds==='number'&&Number.isFinite(seconds)?T.MathUtils.clamp(seconds,0,recipeTime(recipe(index),isVipOrder())):undefined
}
export const balance=()=>cents
export function refundDelivery(amount:number){
 cents+=amount
 recordExpense(-amount)
 shown=collectedCash()
 money.textContent=moneyText(shown)
}
export function spend(amount:number){
 if(!Number.isSafeInteger(amount)||amount<=0||amount>cents)return false
 cents-=amount;recordExpense(amount);shown=collectedCash();money.textContent=moneyText(shown);return true
}
const cancelled=new Set<number>()
export const orderCancelled=(i:number)=>cancelled.has(i)
function advance(){while(cancelled.has(index))index++;for(const past of cancelled)if(past<index-128)cancelled.delete(past)}
export function cancelOrder(i:number,reason:'cancel'|'expire'='cancel'){
 if(i!==index||cancelled.has(i))return false
 if(i===index)syncOrderClock()
 forcedOrders.delete(i)
 recordAction({type:reason,index:i});recordMiss();if(isVipOrder(i)&&aliDue)aliDue=false;if(isVipOrder(i))vipIndex=-1;cancelled.add(i);advance();last='';return true
}
let paymentAge=2
const money=document.getElementById('moneyTotal')!
const payment=document.getElementById('grantAward')!
const display=new T.MeshBasicMaterial()
const displayOff=new T.MeshLambertMaterial({color:'#111918'})
let orderBoard:T.Mesh|undefined
export const currentOrder=()=>recipe(index)
export function forceCurrentOrder(order:Omit<OrderRecipe,'name'>){
 const active=recipe(index)
 const forced:OrderRecipe={
  name:active.name,
  ...(order.fries?{fries:order.fries}:{}),
  ...(order.durum?{durum:true}:{}),
  contents:[...order.contents],sauces:[...order.sauces],extras:order.extras.map(extra=>({...extra})),
  ayran:order.ayran,...(order.water?{water:true}:{}),...(order.cola?{cola:true}:{})
 }
 forcedOrders.set(index,forced)
 cachedIndex=-1;last='';orderDisplay()
 return forced
}
export function displayedOrder(atCounter:boolean){
 if(!shopReady()||!atCounter)return
 if(tutorialActive()&&(index!==0||tutorialStages.indexOf(tutorialStage())<tutorialStages.indexOf('bread')))return
 return currentOrder()
}

export const recipeForGuest=recipe
export const customerIndex=()=>index
export const moneyText=(value:number)=>'$'+(value/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})
function collectReward(kind:'cash'|'xp'|'tip',amount:number){
 if(kind==='xp'){
  pendingXp-=amount;showExperience(xp-pendingXp,true)
 }else pendingCash-=amount
}
export const price=(order:OrderRecipe)=>isVipOrder()?orderPrice(order.ayran,false,true,!!order.water,!!order.cola,order.fries):orderPrice(order.ayran,courierRecipe(order),false,!!order.water,!!order.cola,order.fries)
let last=''
type ProductImage={img:HTMLImageElement;bounds?:[number,number,number,number]}
const productImages=new Map<string,ProductImage>()
let renderMeal:((contents:number[],durum:boolean)=>string)|undefined
let drinkImage:ProductImage|undefined
let friesImage:ProductImage|undefined
let waterImage:ProductImage|undefined,colaImage:ProductImage|undefined
function productImage(url:string):ProductImage{
 const img=new Image(),image:ProductImage={img}
 img.onload=()=>{
  const {naturalWidth:w,naturalHeight:h}=img,preview=document.createElement('canvas')
  preview.width=w;preview.height=h
  const c=preview.getContext('2d')!
  c.drawImage(img,0,0)
  const {data}=c.getImageData(0,0,w,h)
  let left=w,right=-1,top=h,bottom=-1
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   if(data[(y*w+x)*4+3]<28)continue
   left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)
  }
  if(right>=left)image.bounds=[left,top,right-left+1,bottom-top+1]
  last=''
 }
 img.src=url
 return image
}
export function setProductImages(meal:(contents:number[],durum:boolean)=>string,drink:string,water:string,cola:string,fries:string){
 friesImage=productImage(fries)
 renderMeal=meal;productImages.clear()
 drinkImage=productImage(drink)
 waterImage=productImage(water);colaImage=productImage(cola)
}
function mealImage(contents:number[],durum:boolean){
 const key=Number(durum)+'|'+contents.join(',')
 let img=productImages.get(key)
 if(!img&&renderMeal){
  img=productImage(renderMeal(contents,durum));productImages.set(key,img)
  if(productImages.size>48)productImages.delete(productImages.keys().next().value!)
 }
 return img
}
const cardWidth=640,boardHeight=378,headerHeight=70,footerHeight=55,countdownSize=112
const headerColor=(courier:boolean)=>courier?'#52372a':'#29463b'
const accent=(courier:boolean)=>courier?'#f7b578':'#e4be78'
type TicketRow={label:string;done:boolean}
type TicketProduct={image:ProductImage|undefined;row:TicketRow}
function drawProduct(c:CanvasRenderingContext2D,image:ProductImage|undefined,x:number,y:number,width:number,height:number){
 if(!image?.bounds)return
 const [sx,sy,sw,sh]=image.bounds,k=Math.min(width/sw,height/sh)
 const w=sw*k,h=sh*k
 c.imageSmoothingEnabled=false
 c.drawImage(image.img,sx,sy,sw,sh,Math.round(x+(width-w)/2),Math.round(y+(height-h)/2),Math.round(w),Math.round(h))
}
function drawTicketRow(c:CanvasRenderingContext2D,row:TicketRow,x:number,y:number,width:number,flash=false){
 const ink=row.done?'#b9ffcf':flash?'#ffde49':'#f1e4c4'
 c.strokeStyle=row.done?ink:'#c3a773';c.lineWidth=2;c.strokeRect(x,y-7,14,14)
 if(row.done){
  c.beginPath();c.moveTo(x+2,y);c.lineTo(x+6,y+4);c.lineTo(x+12,y-5);c.stroke()
 }
 c.font='bold 24px monospace';c.fillStyle=ink
 c.fillText(row.label,x+21,y,width-21)
}
function drawTicketGroup(c:CanvasRenderingContext2D,label:string,rows:TicketRow[],x:number,y:number,width:number,flash:boolean){
 c.fillStyle='#30473a';c.fillRect(x,y,width,25)
 c.fillStyle='#e8cd93';c.font='bold 21px monospace';c.fillText(tr(label),x+7,y+13,width-14)
 for(const [i,row] of rows.entries())drawTicketRow(c,row,x+5,y+39+i*25,width-10,flash)
 return y+30+rows.length*25
}
function drawProductTile(c:CanvasRenderingContext2D,image:ProductImage|undefined,x:number,y:number,width:number,height:number,row?:TicketRow){
 c.fillStyle='#233d32';c.fillRect(x,y,width,height)
 drawProduct(c,image,x+9,y+7,width-18,height-(row?38:14))
 if(row)drawTicketRow(c,row,x+9,y+height-16,width-18)
}
function drawOrderFeedback(c:CanvasRenderingContext2D,messages:readonly string[]){
 const lines:string[]=[]
 c.font='bold 22px monospace'
 for(const message of messages){
  let line=''
  for(const word of tr(message).split(' ')){
   const next=line?line+' '+word:word
   if(line&&c.measureText(next).width>548){lines.push(line);line=word}
   else line=next
  }
  if(line)lines.push(line)
 }
 if(lines.length>5)lines.splice(4,lines.length-4,tr('Weitere Hinweise verfügbar'))
 const height=52+lines.length*27,x=20,y=boardHeight-footerHeight-height-10,width=cardWidth-2*x
 c.fillStyle='#382521';c.fillRect(x,y,width,height)
 c.fillStyle='#ff9473';c.fillRect(x,y,5,height)
 c.font='bold 24px monospace';c.fillText(tr('Bestellung prüfen'),x+18,y+23)
 c.fillStyle='#ffe2c9';c.font='bold 22px monospace'
 lines.forEach((line,i)=>c.fillText(line,x+18,y+54+i*27,width-36))
}
function drawTicket(c:CanvasRenderingContext2D,order:OrderRecipe,contents:readonly number[],hasDrink:boolean,courier:boolean,flash:boolean,vip:boolean,water=false,cola=false,friesReady=false){
 const footer=boardHeight-footerHeight
 c.fillStyle='#182f28';c.fillRect(0,0,cardWidth,boardHeight)
 c.fillStyle=vip?'#62502a':headerColor(courier);c.fillRect(0,0,cardWidth,headerHeight)
 c.fillStyle='#fff0cd';c.font='bold 44px monospace';c.textBaseline='middle'
 const name=vip?'Ali':order.name
 const dishLabel=order.fries==='only'?tr('Pommes').toUpperCase():order.durum?'DÜRÜM':''
 c.fillText(dishLabel?name+' / '+dishLabel:name,16,35,470)
 if(vip){c.fillStyle='#d5ad4e';c.fillRect(532,15,91,40);c.fillStyle='#2d2618';c.font='bold 25px monospace';c.textAlign='center';c.fillText('VIP',577,35);c.textAlign='left'}
 const counts=new Map<number,number>()
 for(const id of contents)counts.set(id,(counts.get(id)??0)+1)
 const items=(ids:readonly number[])=>ids.map(id=>({label:tr(ingredients[id]),done:(counts.get(id)??0)>0}))
 const ingredientsFirst=[...order.contents].sort((a,b)=>(a===5?-1:b===5?1:a-b))
 const extras:TicketRow[]=order.extras.map(({ingredient,quantity})=>({
  label:'+'+quantity+' '+tr(ingredients[ingredient]),done:(counts.get(ingredient)??0)>=1+quantity
 }))
 const friesOnly=order.fries==='only'
 const friesRow={label:tr('Pommes'),done:friesReady}
 const sides:TicketProduct[]=[]
 if(order.fries==='side')sides.push({image:friesImage,row:friesRow})
 if(order.ayran)sides.push({image:drinkImage,row:{label:'Ayran',done:hasDrink&&!water&&!cola}})
 if(order.cola)sides.push({image:colaImage,row:{label:'Cola',done:hasDrink&&cola}})
 if(order.water)sides.push({image:waterImage,row:{label:tr('Wasser'),done:hasDrink&&water}})
 const top=80,bottom=footer-10,gap=8
 if(friesOnly){
  const width=220,count=1+sides.length
  const start=(cardWidth-count*width-(count-1)*gap)/2
  drawProductTile(c,friesImage,start,top,width,bottom-top,friesRow)
  sides.forEach(({image,row},i)=>drawProductTile(c,image,start+(i+1)*(width+gap),top,width,bottom-top,row))
 }else{
  if(ingredientsFirst.length)drawTicketGroup(c,'Zutaten',items(ingredientsFirst),16,top,160,flash)
  const saucesBottom=order.sauces.length?drawTicketGroup(c,'Soßen',items(order.sauces),184,top,177,flash):top
  if(extras.length)drawTicketGroup(c,'Extras',extras,184,saucesBottom+gap,177,flash)

  const x=372,width=252
  const sideHeight=104,mealBottom=sides.length?bottom-sideHeight-gap:bottom
  drawProductTile(c,mealImage(expectedContents(order),!!order.durum),x,top,width,mealBottom-top)
  const sideWidth=(width-(sides.length-1)*gap)/Math.max(1,sides.length)
  sides.forEach(({image,row},i)=>drawProductTile(c,image,x+i*(sideWidth+gap),bottom-sideHeight,sideWidth,sideHeight,row))
 }
 const feedback=orderFeedback(index)
 if(feedback.length)drawOrderFeedback(c,feedback)

 c.fillStyle='#243b31';c.fillRect(0,footer,cardWidth,footerHeight)
 c.fillStyle=accent(courier);c.fillRect(16,footer+11,3,32)
 c.fillStyle='#ffde9a';c.font='bold 35px monospace'
 c.fillText(moneyText(price(order)),29,footer+27)
}
export function orderDisplay(contents:readonly number[]|undefined=undefined,hasDrink=false,submitted=false,atCounter=false,water=false,cola=false,friesReady=false){
 const ready=shopReady(),powered=ready&&mains()
 if(orderBoard)orderBoard.material=powered?display:displayOff
 const training=index===0,finishingTutorial=tutorialActive()&&!training
 const order=displayedOrder(atCounter)
 const learning=tutorialActive()&&training
 const blank=learning&&!order
 const stage=tutorialStage(),emphasize=learning&&['bread','plate','placePlate','placeBread','meat','cut','sauce','top','wrap','serve','bell'].includes(stage)
 const flash=emphasize&&Math.floor(performance.now()/450)%2===0
 const vip=isVipOrder()
 const key=ready?[index,contents?.join(','),hasDrink,water,cola,friesReady,order?.fries,submitted,!!order,order?.durum,acceptingGuests(),finishingTutorial,blank,flash,vip,currentLanguage(),orderFeedback(index).join('|')].join('|'):'off'
 if(last===key){drawOrderClock();return}
 last=key
 clockKey=''
 clockStopped=submitted
 clockActive=!!order&&index>0
 display.map?.dispose()
 display.map=null
 speech.visible=clockActive&&hasSpeechAnchor
 if(!ready){speech.visible=false;return}
 if(!order){
  display.map=canvas(cardWidth,boardHeight,c=>{
   c.fillStyle='#182f28';c.fillRect(0,0,cardWidth,boardHeight)
   if(blank)return
   c.fillStyle='#e3cf9d';c.font='bold 35px monospace';c.textAlign='center'
   c.fillText(tr(finishingTutorial?'Spüle den dreckigen Teller':acceptingGuests()?'Warte auf Gäste':'Keine neuen Gäste'),cardWidth/2,174,460)
  })
  speech.visible=false;display.needsUpdate=true;return
 }
 const courier=courierOrder(index)
 display.map=canvas(cardWidth,boardHeight,c=>drawTicket(c,order,contents??[],hasDrink,courier,flash,vip,water,cola,friesReady))
 display.needsUpdate=true
 drawOrderClock()
}
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
let clockKey='',clockStopped=false,clockActive=false
function drawOrderClock(){
 if(!clockActive||!display.map)return
 const limit=recipeTime(recipe(index),isVipOrder()),seconds=Math.ceil(timeLeft??limit)
 const ratio=Math.ceil(720*(timeLeft??limit)/limit)/720
 const courier=courierOrder(index),vip=isVipOrder(),now=performance.now()
 const pulse=courier&&!reducedMotion.matches?Math.floor(now/85)%28:8
 const key=[seconds,ratio,pulse,clockStopped].join('|')
 if(key===clockKey)return
 clockKey=key
 const ink=`hsl(${Math.round(4+ratio*120)} 82% 66%)`
 const label=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
 const paint=(c:CanvasRenderingContext2D)=>{
  c.lineWidth=4;c.lineCap='round';c.strokeStyle='#899c815d'
  c.beginPath();c.arc(0,0,24,0,Math.PI*2);c.stroke()
  if(ratio>0){
   c.strokeStyle=clockStopped?'#b9ffcf':ink
   c.beginPath();c.arc(0,0,24,-Math.PI/2,-Math.PI/2+ratio*Math.PI*2);c.stroke()
  }
  c.fillStyle=clockStopped?'#b9ffcf':ink;c.font='bold 16px monospace';c.textAlign='center';c.textBaseline='middle';c.fillText(label,0,1,44)
 }
 const x=cardWidth-39,y=35
 const board=(display.map.image as HTMLCanvasElement).getContext('2d')!
 board.fillStyle=vip?'#62502a':headerColor(courier);board.fillRect(x-91,y-29,122,58)
 if(vip){board.fillStyle='#d5ad4e';board.fillRect(x-88,y-12,44,24);board.fillStyle='#2d2618';board.font='bold 15px monospace';board.textAlign='center';board.textBaseline='middle';board.fillText('VIP',x-66,y)}
 else if(courier){
  board.fillStyle=pulse>5?'#834523':'#a95325';board.fillRect(x-88,y-12,44,24)
  board.fillStyle='#fff0d6';board.font='bold 18px monospace';board.textAlign='center';board.textBaseline='middle';board.fillText('×2',x-66,y)
  if(pulse<6){board.fillStyle='#fff0d66b';board.fillRect(x-88+pulse*7,y-12,3,24)}
 }
 board.save();board.translate(x,y);board.scale(cardWidth/boardHeight*orderBoardAspect,1);paint(board);board.restore()
 const badge=(countdown.image as HTMLCanvasElement).getContext('2d')!
 badge.clearRect(0,0,countdownSize,countdownSize)
 badge.save();badge.translate(countdownSize/2,countdownSize/2);badge.scale(1.8,1.8)
 badge.fillStyle='#132620f0';badge.beginPath();badge.arc(0,0,29,0,Math.PI*2);badge.fill()
 paint(badge);badge.restore()
 display.map.needsUpdate=true;countdown.needsUpdate=true
}
export function animateMirroredOrderClock(dt:number){
 if(timeLeft!==undefined&&!clockStopped)timeLeft=Math.max(0,timeLeft-dt)
 drawOrderClock()
}
// The countdown badge faces each rendering camera. Only the till shows the ticket.
const countdown=canvas(countdownSize,countdownSize,()=>{})
const speech=new T.Sprite(new T.SpriteMaterial({map:countdown,transparent:true,depthWrite:false}))
let hasSpeechAnchor=false
speech.name='orderSpeech'
speech.center.set(.5,0);speech.scale.set(.42,.42,1)
worldHud.add(speech);speech.visible=false
export function speechAt(p?:T.Vector3,height=1.87){
 hasSpeechAnchor=!!p
 speech.visible=hasSpeechAnchor&&clockActive
 if(p)speech.position.set(p.x,height,p.z)
}
let orderBoardAspect=.565/.902
export function attachOrderBoard(mesh:T.Mesh,aspect:number){mesh.name='orderBoard';orderBoard=mesh;orderBoardAspect=aspect;orderDisplay()}
export function resetOrders(){
 resetPaymentDisplay()
 orders.splice(0,orders.length,...generateOrders(true));seed=Math.floor(Math.random()*4294967296);cachedIndex=-1;forcedOrders.clear();productImages.clear()
 index=0;vipIndex=-1;xp=0;aliDue=false;syncOrderClock();cents=shown=startingBalance;cancelled.clear();paymentAge=2;last=''
 pendingCash=pendingXp=0;resetSaleRewards()
 xp=0;syncRecipeBookExperience(xp);showExperience(xp)
 money.textContent=moneyText(cents);payment.hidden=true
 orderDisplay()
}
export function orderSnapshot():OrderSnapshot{
 return {index,cents,xp,aliDue,vipIndex,cancelled:[...cancelled],recipes:normalizeOrders(orders),...(orders.length===1?{seed}:{}),...(timeLeft===undefined?{}:{timeLeft})}
}
export function restoreOrders(state:OrderSnapshot){
 orders.splice(0,orders.length,...normalizeOrders(state.recipes));forcedOrders.clear();productImages.clear()
 seed=state.seed??1;cachedIndex=-1
 index=state.index;vipIndex=state.vipIndex===state.index?state.index:-1;aliDue=state.aliDue===true;cents=shown=state.cents;cancelled.clear();state.cancelled.forEach(i=>cancelled.add(i));last='';paymentAge=2
 xp=typeof state.xp==='number'&&Number.isSafeInteger(state.xp)&&state.xp>=0?state.xp:0
 if(shopLevel()<10){vipIndex=-1;aliDue=false}
 syncOrderClock(state.timeLeft)
 syncRecipeBookExperience(xp)
 pendingCash=pendingXp=0;resetSaleRewards()
 showExperience(xp)
 money.textContent=moneyText(cents);payment.hidden=true
 orderDisplay()
}
export function matches(contents:number[]|undefined,drink:boolean,durum=false,water=false,cola=false,fries?:OrderRecipe['fries']){
 const order=currentOrder()
 if(!order||!contents)return false
 return !!order.durum===durum&&matchesOrder(order,contents,drink,water,cola,fries)
}
export function finishOrder(correct=true,contents:number[]=[],ayran=false,wrapped=false,durum=false,water=false,cola=false,fries?:OrderRecipe['fries']){
 const order=currentOrder()
 if(!order)return 0
 // The guest clock stops as soon as the correct order is submitted at the bell.
 const remaining=timeLeft
 const vip=isVipOrder(),original=correct?orderPrice(order.ayran,false,false,!!order.water,!!order.cola,order.fries):0,limit=recipeTime(order,vip)
 recordAction({type:courierOrder(index)?'pickup':'serve',index,contents:[...contents],ayran,...(fries?{fries}:{}),...(water?{water:true}:{}),...(cola?{cola:true}:{}),wrapped,durum,timeLeft:remaining,...(vip?{vip:true}:{})})
 const base=correct?price(order):0,tip=correct&&vip?orderTip(base,limit,remaining,original):orderTip(base,limit,remaining),total=base+tip
 cents+=total;recordSale(total);if(vip&&aliDue)aliDue=false;vipIndex=-1;forcedOrders.delete(index);index++;advance()
 if(correct){
 const earned=orderExperience(order)
 const previousXp=xp,previousLevel=experienceProgress(xp).level
 xp+=earned;if(!vip&&previousLevel<10&&experienceProgress(xp).level>=10)aliDue=true;pendingCash+=total;pendingXp+=earned
 recipeBookLevelUp(previousXp,xp)
 announceShopLevel(previousLevel)
 showSaleReward(base,earned,tip,moneyText,collectReward)
 }
 syncOrderClock()
 return total
}
export function updateMoney(dt:number){
 dt=Math.min(.1,dt)
 updateSaleRewards(dt)
 updateExperience(dt)
 paymentAge+=dt
 if(paymentAge>1.8)payment.hidden=true
 const total=collectedCash()
 if(shown<total){
  shown=Math.min(total,shown+Math.max(1,(total-shown)*Math.min(1,dt*9)))
  money.textContent=moneyText(Math.round(shown))
 }
}
