import * as T from 'three'
import {canvas} from './art'
import {shopReady} from './progression'

export const ingredients=['Tomate','Salat','Zwiebeln','Rotkohl','Gurke','Fleisch','Knoblauchsoße','Scharfe Soße','Kräutersoße']
export const orders=[
 {name:'Murat',contents:[0,1,5,6],ayran:true},
 {name:'Lisa',contents:[0,2,3,4,5,7],ayran:false},
 {name:'Emre',contents:[1,2,4,5,8],ayran:true},
 {name:'Nina',contents:[0,1,3,4,8],ayran:false},
 {name:'Aylin',contents:[1,3,5,7],ayran:true},
 {name:'Jonas',contents:[0,2,5,8],ayran:false},
 {name:'Leyla',contents:[0,1,4,6],ayran:true},
 {name:'Deniz',contents:[2,3,4,5,6],ayran:false},
 {name:'Sophie',contents:[0,1,2,5,7],ayran:true},
 {name:'Meryem',contents:[1,3,4,5,8],ayran:false}
]
const startingBalance=0
export function grantStartingFunds(){cents=150000;payment.textContent='+$1,500.00';payment.hidden=false;payment.classList.remove('paid');void payment.offsetWidth;payment.classList.add('paid');paymentAge=0}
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
 cancelled.add(i);advance();last='';served.textContent=index+' / '+orders.length;return true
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
const productImages:HTMLImageElement[]=[]
let drinkImage:HTMLImageElement|null=null
export function setProductImages(meals:string[],drink:string){
 meals.forEach((src,i)=>{const img=new Image();img.onload=()=>{last=''};img.src=src;productImages[i]=img})
 drinkImage=new Image();drinkImage.onload=()=>{last=''};drinkImage.src=drink
}
export function orderDisplay(status:string,hasMeal=false,hasDrink=false){
 const powered=shopReady()
 if(orderBoard)orderBoard.material=powered?display:displayOff
 const order=currentOrder()
 const key=powered?[index,status,hasMeal,hasDrink].join('|'):'off'
 if(last===key)return
 last=key
 display.map?.dispose()
 display.map=null
 if(!powered)return
 display.map=canvas(512,320,c=>{
  c.fillStyle='#132b25';c.fillRect(0,0,512,320)
  c.fillStyle='#213c33';c.fillRect(0,0,512,44)
  c.font='bold 24px monospace';c.textAlign='left';c.fillStyle='#b9ffcf'
  c.fillText(order?'ORDER '+(index+1)+' / '+orders.length:'SCHICHT FERTIG',18,30)
  if(!order){
   c.fillText(orders.length+' / '+orders.length+(cancelled.size?' erledigt':' abgeholt'),18,112);c.fillText('GUTHABEN '+moneyText(cents),18,162);return
  }
  c.fillStyle='#fff0c1';c.font='bold 30px monospace';c.fillText('DÖNER · '+order.name,18,80)
  c.font='20px monospace';c.fillStyle='#b9ffcf'
  const names=order.contents.map(i=>ingredients[i])
  for(let i=0;i<names.length;i+=2)c.fillText(names.slice(i,i+2).join(' + '),18,116+i*15,322)
  const img=productImages[index]
  if(img?.complete&&img.naturalWidth)c.drawImage(img,342,58,158,142)
  if(order.ayran&&drinkImage?.complete&&drinkImage.naturalWidth)c.drawImage(drinkImage,285,150,84,76)
  c.font='bold 24px monospace';c.fillStyle=order.ayran?'#ffe5a0':'#b9ffcf'
  c.fillText(order.ayran?'AYRAN  + 1':'OHNE GETRÄNK',18,226)
  c.fillStyle='#fff0c1';c.fillText(moneyText(price(order)),360,226)
  c.fillStyle='#1f392f';c.fillRect(0,242,512,78)
  c.fillStyle=hasMeal?'#b9ffcf':'#dabd82';c.font='20px monospace'
  c.fillText((hasMeal?'✓':'□')+' Döner'+(order.ayran?'     '+(hasDrink?'✓':'□')+' Ayran':''),18,269)
  c.fillStyle='#ffc170';c.font='bold 21px monospace';c.fillText(status,18,300,476)
 })
 display.needsUpdate=true
}
export function attachOrderBoard(mesh:T.Mesh){mesh.name='orderBoard';orderBoard=mesh;orderDisplay('BESTELLUNG OFFEN')}
export function resetOrders(){
 index=0;cents=shown=startingBalance;cancelled.clear();paymentAge=2;last=''
 money.textContent=moneyText(cents);served.textContent='0 / '+orders.length;payment.hidden=true
 orderDisplay('BESTELLUNG OFFEN')
}
export function orderSnapshot(){return {index,cents,cancelled:[...cancelled]}}
export function restoreOrders(state:ReturnType<typeof orderSnapshot>){
 index=state.index;cents=shown=state.cents;cancelled.clear();state.cancelled.forEach(i=>cancelled.add(i));last='';paymentAge=2
 money.textContent=moneyText(cents);served.textContent=index+' / '+orders.length;payment.hidden=true
 orderDisplay('BESTELLUNG OFFEN')
}
export function matches(contents:number[]|undefined,drink:boolean){
 const order=currentOrder()
 return !!order&&!!contents&&order.ayran===drink&&contents.length===order.contents.length&&order.contents.every(i=>contents.includes(i))
}
export function finishOrder(correct=true){
 const order=currentOrder()
 if(!order)return 0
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
