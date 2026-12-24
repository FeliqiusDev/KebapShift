import {mains} from './electricity'
import {tr,currentLanguage} from './i18n'
import * as T from 'three'
import {canvas,scene} from './art'
import {tutorialActive,tutorialStage} from './tutorial-state'
import {shopReady} from './progression'

export const ingredients=['Tomate','Salat','Zwiebeln','Rotkohl','Gurke','Fleisch','Knoblauchsoße','Scharfe Soße','Kräutersoße','Gelbe Paprika']
import {generateOrders,normalizeOrders,expectedContents,matchesOrder,isCourierOrder,orderPrice,orderTimeLimit,type OrderRecipe} from './rules'
import {recordAction} from './server-game'
export const orders=generateOrders()
export const orderCount=()=>orders.length
export const courierOrder=(i:number)=>isCourierOrder(i,orders.length)
export type OrderSnapshot={index:number;cents:number;cancelled:number[];recipes:OrderRecipe[];timeLeft?:number}
const startingBalance=0
export function grantStartingFunds(){recordAction({type:'claim'});cents=150000;payment.textContent='+$1,500.00';payment.hidden=false;payment.classList.remove('paid');void payment.offsetWidth;payment.classList.add('paid');paymentAge=0}
let index=0, cents=startingBalance, shown=startingBalance
let timeLeft:number|undefined
export function advanceOrderClock(dt:number){
 if(index===0)return false
 timeLeft=timeLeft===undefined?orderTimeLimit(index,orders.length):Math.max(0,timeLeft-dt)
 return timeLeft===0
}
export function syncOrderClock(seconds?:number){
 timeLeft=index>0&&currentOrder()&&typeof seconds==='number'&&Number.isFinite(seconds)?T.MathUtils.clamp(seconds,0,orderTimeLimit(index,orders.length)):undefined
}
export const balance=()=>cents
export function spend(amount:number){
 if(!Number.isSafeInteger(amount)||amount<=0||amount>cents)return false
 cents-=amount;shown=cents;money.textContent=moneyText(cents);return true
}
const cancelled=new Set<number>()
export const orderCancelled=(i:number)=>cancelled.has(i)
function advance(){while(cancelled.has(index))index++}
function updateOrderCount(){served.textContent=Math.max(0,index-1)+' / '+(orders.length-1)}
export function cancelOrder(i:number,reason:'cancel'|'expire'='cancel'){
 if(i<index||i>=orders.length||cancelled.has(i))return false
 if(i===index)syncOrderClock()
 recordAction({type:reason,index:i});cancelled.add(i);advance();last='';updateOrderCount();return true
}
let paymentAge=2
const money=document.getElementById('moneyTotal')!
const payment=document.getElementById('moneyPlus')!
const served=document.getElementById('servedCount')!
const display=new T.MeshBasicMaterial()
const displayOff=new T.MeshLambertMaterial({color:'#111918'})
let orderBoard:T.Mesh|undefined
export const currentOrder=()=>orders[index]
export const customerIndex=()=>index
export const moneyText=(value:number)=>'$'+(value/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})
export const price=(order:OrderRecipe)=>orderPrice(order.ayran,courierOrder(orders.indexOf(order)))
let last=''
const productImages=new Map<string,HTMLImageElement>()
let renderMeal:((contents:number[])=>string)|undefined
let drinkImage:HTMLImageElement|null=null
export function setProductImages(meal:(contents:number[])=>string,drink:string){
 renderMeal=meal;productImages.clear()
 drinkImage=new Image();drinkImage.onload=()=>{last=''};drinkImage.src=drink
}
function mealImage(contents:number[]){
 const key=contents.join(',')
 let img=productImages.get(key)
 if(!img&&renderMeal){img=new Image();img.onload=()=>{last=''};img.src=renderMeal(contents);productImages.set(key,img)}
 return img
}
export function orderDisplay(status:string,hasMeal=false,hasDrink=false,submitted=false){
 const ready=shopReady(),powered=ready&&mains()
 if(orderBoard)orderBoard.material=powered?display:displayOff
 const training=index===0,finishingTutorial=tutorialActive()&&!training
 const order=finishingTutorial?undefined:currentOrder()
 const learning=tutorialActive()&&training
 const stage=tutorialStage(),emphasize=learning&&['bread','plate','placePlate','placeBread','meat','cut','sauce','top','wrap','serve','bell'].includes(stage)
 const flash=emphasize&&Math.floor(performance.now()/450)%2===0
 const key=ready?[index,status,hasMeal,hasDrink,submitted,finishingTutorial,emphasize,flash,currentLanguage()].join('|'):'off'
 if(last===key){drawOrderClock();return}
 last=key
 clockKey=''
 clockStopped=submitted
 display.map?.dispose()
 display.map=null
 speech.material.map?.dispose()
 speech.material.map=null
 if(!ready){speech.visible=false;return}
 const lines=order?Math.ceil(order.contents.length/2)+order.extras.length+1:0
 const height=order?Math.max(344,298+lines*24):320
 const courier=!!order&&courierOrder(index),total=orders.length-1
 display.map=canvas(512,height,c=>{
  c.fillStyle='#132b25';c.fillRect(0,0,512,height)
  c.fillStyle=courier?'#503024':'#213c33';c.fillRect(0,0,512,64)
  c.font='bold 24px monospace';c.textAlign='left';c.fillStyle='#b9ffcf'
  if(courier)c.fillStyle='#ffcb91'
  const heading=order?training?tr('TESTBESTELLUNG'):tr(courier?'ABHOLUNG':'BESTELLUNG')+' '+index+' / '+total
   :tr(finishingTutorial?'EINFÜHRUNG':'SCHICHT FERTIG')
  c.fillText(heading,18,40,354)
  if(!order){
   c.fillText(finishingTutorial?tr('Spüle den dreckigen Teller'):total+' / '+total+' '+tr(cancelled.size?'erledigt':'abgeholt'),18,112,476)
   c.fillText(tr('GUTHABEN')+' '+moneyText(cents),18,162)
   if(status==='ZEIT ABGELAUFEN'){c.fillStyle='#ff9f70';c.fillText(tr(status),18,225)}
   return
  }
  c.fillStyle=flash?'#ffde49':'#fff0c1';c.font='bold 30px monospace';c.fillText(tr('DÖNER')+' · '+order.name,18,100,320)
  c.font='20px monospace';c.fillStyle=flash?'#ffde49':'#b9ffcf'
  const names=order.contents.filter(i=>i!==5).map(i=>tr(ingredients[i]))
  if(order.contents.includes(5))names.unshift(tr(ingredients[5]))
  let line=0
  for(let i=0;i<names.length;i+=2){c.fillText(names.slice(i,i+2).join(' + '),18,132+line*24,322);line++}
  for(const extra of order.extras){c.fillStyle='#ffe0a6';c.fillText(tr('EXTRA')+' · '+tr(ingredients[extra.ingredient])+' +'+extra.quantity,18,132+line*24,322);line++}
  c.fillStyle='#ffc170'
  c.fillText(order.sauces.map(i=>tr(ingredients[i])).join(' + '),18,132+line*24,322)
  const img=mealImage(expectedContents(order))
  if(img?.complete&&img.naturalWidth)c.drawImage(img,342,78,158,142)
  const footer=height-82
  if(order.ayran&&drinkImage?.complete&&drinkImage.naturalWidth)c.drawImage(drinkImage,285,footer-91,74,68)
  c.font='bold 24px monospace';c.fillStyle=order.ayran?'#ffe5a0':'#b9ffcf'
  c.fillText(order.ayran?'AYRAN  + 1':tr('OHNE GETRÄNK'),18,footer-36)
  c.fillStyle=courier?'#ffd090':'#fff0c1';c.fillText(moneyText(price(order)),360,footer-36)
  c.fillStyle='#1f392f';c.fillRect(0,footer,512,82)
  c.fillStyle=hasMeal?'#b9ffcf':'#dabd82';c.font='20px monospace'
  c.fillText((hasMeal?'✓':'□')+' '+tr('Döner')+(order.ayran?'     '+(hasDrink?'✓':'□')+' Ayran':''),18,footer+27)
  c.fillStyle='#ffc170';c.font='bold 21px monospace';c.fillText(tr(status),18,footer+58,345)
 })
 if(!order){speech.visible=false;display.needsUpdate=true;return}
 const speechHeight=display.map.image.height
 speech.material.map=canvas(524,speechHeight+37,c=>{
  c.beginPath();c.roundRect(6,6,512,speechHeight,16)
  c.save();c.clip();c.drawImage(display.map!.image as HTMLCanvasElement,6,6);c.restore()
  c.strokeStyle=courier?'#ff9b4a':'#ffcf79';c.lineWidth=5;c.stroke()
  c.beginPath();c.moveTo(234,speechHeight+5);c.lineTo(262,speechHeight+31);c.lineTo(290,speechHeight+5)
  c.fillStyle='#1f392f';c.fill();c.stroke()
 })
 speech.scale.set(1.47,Math.min(.84,1.47*(speechHeight+37)/524),1)
 speech.material.needsUpdate=true
 display.needsUpdate=true
 drawOrderClock()
}
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
let clockKey='',clockStopped=false
function drawOrderClock(){
 if(index===0||!currentOrder()||!display.map||!speech.material.map)return
 const limit=orderTimeLimit(index,orders.length),seconds=Math.ceil(timeLeft??limit)
 const ratio=Math.ceil(720*(timeLeft??limit)/limit)/720
 const courier=courierOrder(index),now=performance.now()
 const pulse=courier&&!reducedMotion.matches?Math.floor(now/85)%28:8
 const key=[seconds,ratio,pulse,clockStopped].join('|')
 if(key===clockKey)return
 clockKey=key
 const ink=`hsl(${Math.round(4+ratio*120)} 82% 66%)`
 const label=clockStopped?'✓':Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
 const board=display.map.image as HTMLCanvasElement,bubble=speech.material.map.image as HTMLCanvasElement
 const paint=(image:HTMLCanvasElement,x:number,y:number,background:string,aspect:number)=>{
  const c=image.getContext('2d')!
  c.fillStyle=background;c.fillRect(x-91,y-29,122,58)
  if(courier){
   c.fillStyle=pulse>5?'#834523':'#a95325';c.fillRect(x-88,y-12,44,24)
   c.fillStyle='#fff0d6';c.font='bold 18px monospace';c.textAlign='center';c.fillText('×2',x-66,y+6)
   if(pulse<6){c.fillStyle='#fff0d66b';c.fillRect(x-88+pulse*7,y-12,3,24)}
  }
  c.save();c.translate(x,y);c.scale(aspect,1)
  c.lineWidth=4;c.lineCap='round';c.strokeStyle='#899c815d'
  c.beginPath();c.arc(0,0,24,0,Math.PI*2);c.stroke()
  if(ratio>0){
   c.strokeStyle=clockStopped?'#b9ffcf':ink
   c.beginPath();c.arc(0,0,24,-Math.PI/2,-Math.PI/2+ratio*Math.PI*2);c.stroke()
  }
  c.fillStyle=clockStopped?'#b9ffcf':ink;c.font='bold 16px monospace';c.textAlign='center';c.fillText(label,0,5,44)
  c.restore()
 }
 paint(board,471,32,courier?'#503024':'#213c33',512/board.height*.565/.902)
 paint(bubble,477,bubble.height-71,'#1f392f',524/bubble.height*speech.scale.y/speech.scale.x)
 display.map.needsUpdate=true;speech.material.map.needsUpdate=true
}
export function animateMirroredOrderClock(dt:number){
 if(timeLeft!==undefined&&!clockStopped)timeLeft=Math.max(0,timeLeft-dt)
 drawOrderClock()
}
// Keep the till's checklist at the register. A sprite faces each rendering camera.
const speech=new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false}))
speech.name='orderSpeech'
speech.center.set(.5,0);speech.scale.set(1.47,.815,1)
scene.add(speech);speech.visible=false
export function speechAt(p?:T.Vector3,height=1.87){
 speech.visible=!!p&&!!display.map&&!!currentOrder()
 if(p)speech.position.set(p.x,height,p.z)
}
export function attachOrderBoard(mesh:T.Mesh){mesh.name='orderBoard';orderBoard=mesh;orderDisplay('BESTELLUNG OFFEN')}
export function resetOrders(){
 orders.splice(0,orders.length,...generateOrders());productImages.clear()
 index=0;syncOrderClock();cents=shown=startingBalance;cancelled.clear();paymentAge=2;last=''
 money.textContent=moneyText(cents);updateOrderCount();payment.hidden=true
 orderDisplay('BESTELLUNG OFFEN')
}
export function orderSnapshot():OrderSnapshot{
 return {index,cents,cancelled:[...cancelled],recipes:normalizeOrders(orders),...(timeLeft===undefined?{}:{timeLeft})}
}
export function restoreOrders(state:OrderSnapshot){
 orders.splice(0,orders.length,...normalizeOrders(state.recipes));productImages.clear()
 index=state.index;syncOrderClock(state.timeLeft);cents=shown=state.cents;cancelled.clear();state.cancelled.forEach(i=>cancelled.add(i));last='';paymentAge=2
 money.textContent=moneyText(cents);updateOrderCount();payment.hidden=true
 orderDisplay('BESTELLUNG OFFEN')
}
export function matches(contents:number[]|undefined,drink:boolean){
 const order=currentOrder()
 if(!order||!contents||order.ayran!==drink)return false
 return matchesOrder(order,contents,drink)
}
export function finishOrder(correct=true,contents:number[]=[],ayran=false,wrapped=false){
 const order=currentOrder()
 if(!order)return 0
 recordAction({type:courierOrder(index)?'pickup':'serve',index,contents:[...contents],ayran,wrapped})
 const amount=correct?price(order):0
 cents+=amount;index++;advance();syncOrderClock()
 payment.textContent='+'+moneyText(amount);payment.hidden=!correct
 if(correct){
 payment.classList.remove('paid');void payment.offsetWidth;payment.classList.add('paid')
 money.parentElement!.classList.remove('cash-pulse');void money.offsetWidth;money.parentElement!.classList.add('cash-pulse')
 }
 paymentAge=correct?0:2;updateOrderCount()
 return amount
}
export function updateMoney(dt:number){
 dt=Math.min(.1,dt)
 paymentAge+=dt
 if(paymentAge>1.8)payment.hidden=true
 if(shown<cents){
  shown=Math.min(cents,shown+Math.max(1,(cents-shown)*Math.min(1,dt*9)))
  money.textContent=moneyText(Math.round(shown))
 }
}
