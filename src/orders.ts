import {mains} from './electricity'
import {tr,currentLanguage} from './i18n'
import * as T from 'three'
import {canvas} from './art'
import {tutorialActive,tutorialStage} from './tutorial-state'
import {shopReady} from './progression'

export const ingredients=['Tomate','Salat','Zwiebeln','Rotkohl','Gurke','Fleisch','Knoblauchsoße','Scharfe Soße','Kräutersoße','Gelbe Paprika']
import {generateOrders} from './rules'
import {recordAction} from './server-game'
export const orders=generateOrders()
const startingBalance=0
export function grantStartingFunds(){recordAction({type:'claim'});cents=150000;payment.textContent='+$1,500.00';payment.hidden=false;payment.classList.remove('paid');void payment.offsetWidth;payment.classList.add('paid');paymentAge=0}
let index=0, cents=startingBalance, shown=startingBalance
export const balance=()=>cents
export function spend(amount:number){
 if(!Number.isSafeInteger(amount)||amount<=0||amount>cents)return false
 cents-=amount;shown=cents;money.textContent=moneyText(cents);return true
}
const cancelled=new Set<number>()
export const orderCancelled=(i:number)=>cancelled.has(i)
function advance(){while(cancelled.has(index))index++}
export function cancelOrder(i:number){
 if(i<index||i>=orders.length||cancelled.has(i))return false
 recordAction({type:'cancel',index:i});cancelled.add(i);advance();last='';served.textContent=index+' / '+orders.length;return true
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
export const price=(order:typeof orders[number])=>750+(order.ayran?200:0)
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
export function orderDisplay(status:string,hasMeal=false,hasDrink=false){
 const powered=shopReady()&&mains()
 if(orderBoard)orderBoard.material=powered?display:displayOff
 const order=currentOrder()
 const learning=tutorialActive()&&index===0
 const stage=tutorialStage(),emphasize=learning&&['roast','bread','plate','placePlate','placeBread','meat','cut','sauce','top','wrap','serve','bell'].includes(stage)
 const flash=emphasize&&Math.floor(performance.now()/450)%2===0
 const key=powered?[index,status,hasMeal,hasDrink,emphasize,flash,currentLanguage()].join('|'):'off'
 if(last===key)return
 last=key
 display.map?.dispose()
 display.map=null
 if(!powered)return
 display.map=canvas(512,320,c=>{
  c.fillStyle='#132b25';c.fillRect(0,0,512,320)
  c.fillStyle='#213c33';c.fillRect(0,0,512,44)
  c.font='bold 24px monospace';c.textAlign='left';c.fillStyle='#b9ffcf'
  c.fillText(order?tr('BESTELLUNG')+' '+(index+1)+' / '+orders.length:tr('SCHICHT FERTIG'),18,30)
  if(!order){
   c.fillText(orders.length+' / '+orders.length+' '+tr(cancelled.size?'erledigt':'abgeholt'),18,112);c.fillText(tr('GUTHABEN')+' '+moneyText(cents),18,162);return
  }
  c.fillStyle=flash?'#ffde49':'#fff0c1';c.font='bold 30px monospace';c.fillText(tr('DÖNER')+' · '+order.name,18,80)
  c.font='20px monospace';c.fillStyle=flash?'#ffde49':'#b9ffcf'
  const names=order.contents.map(i=>tr(ingredients[i]))
  for(let i=0;i<names.length;i+=2)c.fillText(names.slice(i,i+2).join(' + '),18,116+i*15,322)
  const img=mealImage(order.contents)
  if(img?.complete&&img.naturalWidth)c.drawImage(img,342,58,158,142)
  if(order.ayran&&drinkImage?.complete&&drinkImage.naturalWidth)c.drawImage(drinkImage,285,150,84,76)
  c.font='bold 24px monospace';c.fillStyle=order.ayran?'#ffe5a0':'#b9ffcf'
  c.fillText(order.ayran?'AYRAN  + 1':tr('OHNE GETRÄNK'),18,226)
  c.fillStyle='#fff0c1';c.fillText(moneyText(price(order)),360,226)
  c.fillStyle='#1f392f';c.fillRect(0,242,512,78)
  c.fillStyle=hasMeal?'#b9ffcf':'#dabd82';c.font='20px monospace'
  c.fillText((hasMeal?'✓':'□')+' '+tr('Döner')+(order.ayran?'     '+(hasDrink?'✓':'□')+' Ayran':''),18,269)
  c.fillStyle='#ffc170';c.font='bold 21px monospace';c.fillText(tr(status),18,300,476)
 })
 speech.material.map?.dispose()
 speech.material.map=canvas(524,290,c=>{
  c.beginPath();c.roundRect(6,6,512,242,22)
  c.save();c.clip();c.drawImage(display.map!.image as HTMLCanvasElement,0,0,512,242,6,6,512,242);c.restore()
  c.strokeStyle='#ffcf79';c.lineWidth=6;c.stroke()
  c.beginPath();c.moveTo(231,247);c.lineTo(262,284);c.lineTo(293,247)
  c.fillStyle='#132b25';c.fill();c.stroke()
 })
 speech.material.needsUpdate=true
 display.needsUpdate=true
}
// Keep the till's checklist at the register. A sprite faces each rendering camera.
const speech=new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false}))
speech.center.set(.5,0);speech.scale.set(1.47,.815,1)
import {scene} from './art'
scene.add(speech);speech.visible=false
export function speechAt(p?:T.Vector3){
 speech.visible=!!p&&!!display.map
 if(p)speech.position.set(p.x,1.87,p.z)
}
export function attachOrderBoard(mesh:T.Mesh){mesh.name='orderBoard';orderBoard=mesh;orderDisplay('BESTELLUNG OFFEN')}
export function resetOrders(){
 orders.splice(0,orders.length,...generateOrders());productImages.clear()
 index=0;cents=shown=startingBalance;cancelled.clear();paymentAge=2;last=''
 money.textContent=moneyText(cents);served.textContent='0 / '+orders.length;payment.hidden=true
 orderDisplay('BESTELLUNG OFFEN')
}
export function orderSnapshot(){return {index,cents,cancelled:[...cancelled],recipes:orders.map(({contents,ayran})=>({contents:[...contents],ayran}))}}
export function restoreOrders(state:ReturnType<typeof orderSnapshot>){
 const recipes=state.recipes??generateOrders()
 if(recipes.length!==orders.length||recipes.some(r=>!Array.isArray(r.contents)||!r.contents.length||r.contents.some(i=>!Number.isInteger(i)||i<0||i>=ingredients.length)||new Set(r.contents).size!==r.contents.length||typeof r.ayran!=='boolean'))throw Error('Ungültige Bestellungen')
 orders.forEach((order,i)=>{order.contents=[...recipes[i].contents];order.ayran=recipes[i].ayran});productImages.clear()
 index=state.index;cents=shown=state.cents;cancelled.clear();state.cancelled.forEach(i=>cancelled.add(i));last='';paymentAge=2
 money.textContent=moneyText(cents);served.textContent=index+' / '+orders.length;payment.hidden=true
 orderDisplay('BESTELLUNG OFFEN')
}
export function matches(contents:number[]|undefined,drink:boolean){
 const order=currentOrder()
 return !!order&&!!contents&&order.ayran===drink&&contents.length===order.contents.length&&order.contents.every(i=>contents.includes(i))
}
export function finishOrder(correct=true,contents:number[]=[],ayran=false,wrapped=false){
 const order=currentOrder()
 if(!order)return 0
 recordAction({type:'serve',index,contents:[...contents],ayran,wrapped})
 const amount=correct?price(order):0
 cents+=amount;index++;advance()
 payment.textContent='+'+moneyText(amount);payment.hidden=!correct
 if(correct){
 payment.classList.remove('paid');void payment.offsetWidth;payment.classList.add('paid')
 money.parentElement!.classList.remove('cash-pulse');void money.offsetWidth;money.parentElement!.classList.add('cash-pulse')
 }
 paymentAge=correct?0:2;served.textContent=index+' / '+orders.length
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
