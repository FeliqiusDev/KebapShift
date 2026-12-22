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
export type OrderSnapshot={index:number;cents:number;cancelled:number[];recipes:{name:string;contents:number[];sauces:number[];extras:{ingredient:number;quantity:number}[];ayran:boolean}[]}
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
export const expectedContents=(order:typeof orders[number])=>{
 const expected=[...order.contents.filter(i=>i<6),...(order.sauces??[6])]
 for(const extra of order.extras??[])for(let i=0;i<extra.quantity;i++)expected.push(extra.ingredient)
 return expected
}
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
 const lines=order?Math.ceil(order.contents.filter(i=>i<6).length/2)+order.extras.length+1:0
 const height=order?Math.max(320,270+lines*24):320
 display.map=canvas(512,height,c=>{
  c.fillStyle='#132b25';c.fillRect(0,0,512,height)
  c.fillStyle='#213c33';c.fillRect(0,0,512,44)
  c.font='bold 24px monospace';c.textAlign='left';c.fillStyle='#b9ffcf'
  c.fillText(order?tr('BESTELLUNG')+' '+(index+1)+' / '+orders.length:tr('SCHICHT FERTIG'),18,30)
  if(!order){
   c.fillText(orders.length+' / '+orders.length+' '+tr(cancelled.size?'erledigt':'abgeholt'),18,112);c.fillText(tr('GUTHABEN')+' '+moneyText(cents),18,162);return
  }
  c.fillStyle=flash?'#ffde49':'#fff0c1';c.font='bold 30px monospace';c.fillText(tr('DÖNER')+' · '+order.name,18,80)
  c.font='20px monospace';c.fillStyle=flash?'#ffde49':'#b9ffcf'
  const names=order.contents.filter(i=>i<5).map(i=>tr(ingredients[i]))
  if(order.contents.includes(5))names.unshift(tr(ingredients[5]))
  let line=0
  for(let i=0;i<names.length;i+=2){c.fillText(names.slice(i,i+2).join(' + '),18,112+line*24,322);line++}
  for(const extra of order.extras){c.fillStyle='#ffe0a6';c.fillText(tr('EXTRA')+' · '+tr(ingredients[extra.ingredient])+' +'+extra.quantity,18,112+line*24,322);line++}
  c.fillStyle='#ffc170'
  c.fillText((order.sauces??[6]).map(i=>tr(ingredients[i])).join(' + '),18,112+line*24,322);line++
  const img=mealImage(order.contents)
  if(img?.complete&&img.naturalWidth)c.drawImage(img,342,54,158,142)
  const footer=height-78
  if(order.ayran&&drinkImage?.complete&&drinkImage.naturalWidth)c.drawImage(drinkImage,285,footer-91,74,68)
  c.font='bold 24px monospace';c.fillStyle=order.ayran?'#ffe5a0':'#b9ffcf'
  c.fillText(order.ayran?'AYRAN  + 1':tr('OHNE GETRÄNK'),18,footer-36)
  c.fillStyle='#fff0c1';c.fillText(moneyText(price(order)),360,footer-36)
  c.fillStyle='#1f392f';c.fillRect(0,footer,512,78)
  c.fillStyle=hasMeal?'#b9ffcf':'#dabd82';c.font='20px monospace'
  c.fillText((hasMeal?'✓':'□')+' '+tr('Döner')+(order.ayran?'     '+(hasDrink?'✓':'□')+' Ayran':''),18,footer+27)
  c.fillStyle='#ffc170';c.font='bold 21px monospace';c.fillText(tr(status),18,footer+58,476)
 })
 speech.material.map?.dispose()
 const speechHeight=display.map.image.height
 speech.material.map=canvas(524,speechHeight+42,c=>{
  c.beginPath();c.roundRect(6,6,512,speechHeight-42,22)
  c.save();c.clip();c.drawImage(display.map!.image as HTMLCanvasElement,0,0);c.restore()
  c.strokeStyle='#ffcf79';c.lineWidth=6;c.stroke()
  c.beginPath();c.moveTo(231,speechHeight-38);c.lineTo(262,speechHeight-4);c.lineTo(293,speechHeight-38)
  c.fillStyle='#132b25';c.fill();c.stroke()
 })
 speech.scale.set(1.47,Math.min(2.15,.815*(speechHeight/320)),1)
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
export function orderSnapshot():OrderSnapshot{
 return {index,cents,cancelled:[...cancelled],recipes:orders.map(order=>({name:order.name,contents:order.contents.filter(i=>i<6),sauces:[...(order.sauces??[6])],extras:(order.extras??[]).map(e=>({...e})),ayran:order.ayran}))}
}
export function restoreOrders(state:OrderSnapshot){
 const recipes=state.recipes??generateOrders()
 const normalized=recipes.map(r=>{
  const oldSauces=r.contents?.filter(i=>Number.isInteger(i)&&i>=6&&i<=8)??[]
  return {contents:r.contents?.filter(i=>Number.isInteger(i)&&i>=0&&i<6),sauces:r.sauces??(oldSauces.length?oldSauces:[6]),extras:r.extras??[],ayran:r.ayran}
 })
 if(normalized.length!==orders.length||normalized.some(r=>!Array.isArray(r.contents)||!r.contents.length||r.contents.some(i=>!Number.isInteger(i)||i<0||i>=6)||new Set(r.contents).size!==r.contents.length||typeof r.ayran!=='boolean'||!Array.isArray(r.sauces)||r.sauces.length<1||r.sauces.length>3||r.sauces.some(i=>!Number.isInteger(i)||i<6||i>8)||new Set(r.sauces).size!==r.sauces.length||!Array.isArray(r.extras)||r.extras.length>2||r.extras.some(e=>!Number.isInteger(e.ingredient)||e.ingredient<0||e.ingredient>5||!Number.isInteger(e.quantity)||e.quantity<1||e.quantity>2)))throw Error('Ungültige Bestellungen')
 orders.forEach((order,i)=>{order.contents=[...normalized[i].contents,...normalized[i].sauces];order.sauces=[...normalized[i].sauces];order.extras=normalized[i].extras.map(e=>({...e}));order.ayran=normalized[i].ayran});productImages.clear()
 index=state.index;cents=shown=state.cents;cancelled.clear();state.cancelled.forEach(i=>cancelled.add(i));last='';paymentAge=2
 money.textContent=moneyText(cents);served.textContent=index+' / '+orders.length;payment.hidden=true
 orderDisplay('BESTELLUNG OFFEN')
}
export function matches(contents:number[]|undefined,drink:boolean){
 const order=currentOrder()
 if(!order||!contents||order.ayran!==drink)return false
 const expected=expectedContents(order)
 return contents.length===expected.length&&expected.every(i=>contents.includes(i))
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
