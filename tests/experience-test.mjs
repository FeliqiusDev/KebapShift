import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'

const app=await build({stdin:{resolveDir:process.cwd()+'/src',contents:`
 import './main'
 import {snapshot,apply} from './save'
 import {currentOrder,finishOrder,forceCurrentOrder,orderSnapshot} from './orders'
 import {expectedContents} from './rules'
 window.xpTest={snapshot,apply,serve(correct=true){
  // Keep the award amounts fixed even when the game generates a different recipe on level-up.
  const snapshot=orderSnapshot(),fixture=snapshot.recipes[snapshot.index]
  const order=fixture?forceCurrentOrder(fixture):currentOrder()
  finishOrder(correct,expectedContents(order),order.ayran,true)
 }}
`},bundle:true,write:false})
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const html=readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,'')
 const url='http://localhost:5173/'
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 await page.addInitScript(()=>{
  const setValue=AudioParam.prototype.setValueAtTime
  window.rewardPings=[]
  window.rewardImpacts=[]
  const animate=Element.prototype.animate
  Element.prototype.animate=function(...args){
   if(this.id==='cashBillPulse'||this.id==='xpBadge')window.rewardImpacts.push(this.id)
   return animate.apply(this,args)
  }
  AudioParam.prototype.setValueAtTime=function(value,time){
   for(const base of [820,1120])if(value>=base&&value<base+7*43&&(value-base)%43===0)window.rewardPings.push(base)
   return setValue.call(this,value,time)
  }
 })
 await page.route(url,route=>route.fulfill({contentType:'text/html',body:html}))
 await page.goto(url)
 await page.addScriptTag({content:app.outputFiles[0].text})
 await page.locator('#skip').tap()
 await page.locator('#xpBadge').waitFor({state:'visible'})
 const progress=()=>page.locator('#xpBadge').getAttribute('aria-valuetext')
 const waitProgress=text=>page.waitForFunction(text=>document.getElementById('xpBadge').getAttribute('aria-valuetext')===text,text)
 assert.equal(await progress(),'Level 1 · 0 / 50 XP')
 await page.evaluate(()=>{
  const state=xpTest.snapshot()
  const base={name:'Guest',contents:[0],sauces:[6],extras:[],ayran:false}
  state.orders.index=0
  state.orders.recipes=Array.from({length:11},()=>base)
  state.orders.recipes[0]={...base,contents:[0,1,5]}
  state.orders.recipes[2]={...base,contents:[0,5],sauces:[6,8],extras:[{ingredient:0,quantity:2}],ayran:true}
  xpTest.apply(state)
 })
 const firstReward=await page.evaluate(()=>{
  const badge=document.getElementById('xpBadge')
  window.progressLog=[]
  new MutationObserver(()=>window.progressLog.push({
   progress:badge.getAttribute('aria-valuetext'),
   fill:badge.style.getPropertyValue('--xp-fill'),
   pulse:badge.classList.contains('xp-level-up')
  })).observe(badge,{attributes:true,attributeFilter:['aria-valuetext']})
  xpTest.serve()
  return {
   progress:badge.getAttribute('aria-valuetext'),
   cash:document.getElementById('cashAward').textContent,
   xp:document.getElementById('xpAward').textContent
  }
 })
 assert.deepEqual(firstReward,{progress:'Level 1 · 0 / 50 XP',cash:'+$7.50',xp:'+50 XP'})
 assert.match(await page.locator('#saleTitle').textContent(),/Order correct/i)
 const origin=await page.locator('#saleReward').boundingBox()
 assert.ok(Math.abs(origin.x+origin.width/2-195)<1&&Math.abs(origin.y+origin.height/2-422)<1)
 await page.locator('#saleParticles').waitFor({state:'visible'})
 await page.waitForFunction(()=>{
  const canvas=document.getElementById('saleParticles')
  const colors=canvas.getContext('2d').getImageData(canvas.width/2-120,canvas.height/2-120,240,240).data
  let green=false,blue=false
  for(let i=0;i<colors.length;i+=4){
   green||=colors[i+3]>0&&colors[i+1]>colors[i]+30&&colors[i+1]>colors[i+2]+30
   blue||=colors[i+3]>0&&colors[i+2]>colors[i]+40&&colors[i+2]>colors[i+1]+25
   if(green&&blue)return true
  }
  return false
 })
 assert.equal(await page.evaluate(()=>window.rewardPings.length),0)
 if(process.env.KEBAP_SALE_REVIEW)await page.screenshot({path:process.env.KEBAP_SALE_REVIEW+'/kebap-sale-flight.png'})
 assert.equal(await page.locator('#cashAward').evaluate(el=>getComputedStyle(el).color),'rgb(177, 255, 157)')
 assert.equal(await page.locator('#xpAward').evaluate(el=>getComputedStyle(el).color),'rgb(182, 228, 255)')
 await waitProgress('Level 2 · 0 / 80 XP')
 assert.deepEqual(await page.evaluate(()=>[820,1120].map(base=>window.rewardPings.filter(pitch=>pitch===base).length)),[6,6])
 assert.deepEqual(await page.evaluate(()=>['cashBillPulse','xpBadge'].map(id=>window.rewardImpacts.filter(hit=>hit===id).length)),[6,6])
 assert.deepEqual(await page.evaluate(()=>window.progressLog.filter(row=>row.fill==='100%'||row.pulse).slice(0,2)),[
  {progress:'Level 1 · 50 / 50 XP',fill:'100%',pulse:false},
  {progress:'Level 2 · 0 / 80 XP',fill:'0%',pulse:true}
 ])
 await page.evaluate(()=>xpTest.serve())
 await waitProgress('Level 2 · 40 / 80 XP')
 await page.waitForFunction(()=>getComputedStyle(document.getElementById('xpBadge')).getPropertyValue('--xp-fill').trim()==='50%')
 await page.evaluate(()=>xpTest.serve())
 await waitProgress('Level 3 · 25 / 130 XP')
 await page.evaluate(()=>xpTest.serve(false))
 assert.equal(await progress(),'Level 3 · 25 / 130 XP')
 const saved=await page.evaluate(()=>xpTest.snapshot())
 assert.equal(saved.orders.xp,155)
 await page.evaluate(state=>{
  const legacy=structuredClone(state)
  delete legacy.orders.xp
  xpTest.apply(legacy)
 },saved)
 assert.equal(await progress(),'Level 1 · 0 / 50 XP')
 await page.evaluate(state=>xpTest.apply(state),saved)
 assert.equal(await progress(),'Level 3 · 25 / 130 XP')
 await page.evaluate(state=>{
  state.orders.index=1
  state.orders.xp=49
  xpTest.apply(state)
  xpTest.serve()
 },saved)
 await page.waitForFunction(()=>parseFloat(document.getElementById('xpBadge').style.getPropertyValue('--xp-fill'))>98)
 await page.evaluate(()=>xpTest.serve())
 await waitProgress('Level 3 · 24 / 130 XP')
 assert.equal((await page.evaluate(()=>xpTest.snapshot())).orders.xp,154)
 assert.deepEqual((await page.evaluate(()=>window.progressLog.filter(row=>row.fill==='100%'||row.pulse||row.progress==='Level 3 · 24 / 130 XP'))).slice(-5),[
  {progress:'Level 1 · 50 / 50 XP',fill:'100%',pulse:false},
  {progress:'Level 2 · 0 / 80 XP',fill:'0%',pulse:true},
  {progress:'Level 2 · 80 / 80 XP',fill:'100%',pulse:false},
  {progress:'Level 3 · 0 / 130 XP',fill:'0%',pulse:true},
  {progress:'Level 3 · 24 / 130 XP',fill:100*24/130+'%',pulse:false}
 ])
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.evaluate(()=>xpTest.serve())
 assert.equal(await progress(),'Level 3 · 64 / 130 XP')
 assert.ok(await page.locator('#saleParticles').isHidden())
 const [badge,money,number,bill,plate]=await Promise.all(['#xpBadge','#moneyTotal','#xpLevel','#cashBillAnchor','#moneyPlate'].map(id=>page.locator(id).boundingBox()))
 assert.ok(badge.x+badge.width<plate.x&&plate.x<=money.x&&money.x+money.width<bill.x&&bill.x+bill.width<=plate.x+plate.width)
 assert.ok(badge.x>=0&&badge.x+badge.width<money.x&&money.x+money.width<=390)
 assert.ok(number.x>=badge.x&&number.x+number.width<=badge.x+badge.width&&
  Math.abs(number.y+number.height/2-badge.y-badge.height/2)<1)
 const serveTimed=async(index,timeLeft)=>page.evaluate(({state,index,timeLeft})=>{
  state.orders.index=index
  state.orders.timeLeft=timeLeft
  xpTest.apply(state)
  window.rewardPings.length=0;window.rewardImpacts.length=0
  xpTest.serve()
  return xpTest.snapshot().orders.cents-state.orders.cents
 },{state:saved,index,timeLeft})
 assert.equal(await serveTimed(1,.1),750)
 assert.ok(await page.locator('#tipAward').isHidden())
 await page.emulateMedia({reducedMotion:'no-preference'})
 for(const [index,timeLeft,total,tip,n] of [[1,120,825,'+$0.75',7],[7,60,1650,'+$1.50',8]]){
  assert.equal(await serveTimed(index,timeLeft),total)
  assert.ok(await page.locator('#tipAward').isVisible())
  assert.equal(await page.locator('#tipAmount').textContent(),tip)
  assert.match(await page.locator('#tipAward').textContent(),/Tip/)
  await page.waitForFunction(()=>{
   const canvas=document.getElementById('saleParticles')
   const pixels=canvas.getContext('2d').getImageData(canvas.width/2-120,canvas.height/2-120,240,240).data
   for(let i=0;i<pixels.length;i+=4)if(pixels[i+3]&&pixels[i]>pixels[i+1]+15&&pixels[i+1]>pixels[i+2]+45)return true
   return false
  })
  if(process.env.KEBAP_SALE_REVIEW)await page.screenshot({path:process.env.KEBAP_SALE_REVIEW+'/kebap-tip-'+n+'.png'})
  await page.locator('#saleParticles').waitFor({state:'hidden'})
  assert.equal(await page.evaluate(()=>window.rewardPings.filter(pitch=>pitch===820).length),n)
  assert.deepEqual(await page.evaluate(()=>['cashBillPulse','xpBadge'].map(id=>window.rewardImpacts.filter(hit=>hit===id).length)),[n,6])
 }
 assert.deepEqual(errors,[])
 console.log('Cash, XP, timed tips, gold bills, staged level-ups and restored saves passed')
}finally{
 await browser.close()
}
