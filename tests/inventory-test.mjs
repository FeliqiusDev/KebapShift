import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage()
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.setContent(readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,''))
 const app=await build({stdin:{contents:"import './main';import {cook,tick,resetMeal,useLoose} from './cooking';import {Item,equipped,give,take,hotkey,loose,looseItem} from './inventory';import * as T from 'three';import {doors} from './world';window.test={cook,tick,resetMeal,useLoose,Item,equipped,give,take,hotkey,loose,looseItem,doors,T}",resolveDir:process.cwd()+'/src'},bundle:true,write:false})
 await page.addScriptTag({content:app.outputFiles[0].text})
 const result=await page.evaluate(()=>{
  const {cook,tick,resetMeal,useLoose,Item,equipped,give,take,hotkey,doors}=window.test
  const must=(condition,message)=>{if(!condition)throw Error(message)}
  function doAction(id){const label=cook(id,true);must(label&&!label.includes('voll'),id+' '+label)}
  function select(i){if(!equipped()||equipped().slotMark!==i){hotkey('Digit'+i,null);if(!equipped())hotkey('Digit'+i,null)}}
  function toast(){
   doAction('bread0');doAction('grill0');doAction('grill0');tick(31);doAction('grill0');tick(.8);doAction('grill0')
   must(equipped()?.kind==='toast','toast')
  }
  resetMeal()
  doAction('plate');must(cook('plate').includes('zurücklegen'),'return priority')
  doAction('plate');must(!equipped(),'returned plate')
  doAction('paper');must(cook('paper').includes('zurücklegen'),'paper priority')
  doAction('paper');must(!equipped(),'returned paper')
  resetMeal();toast()
  const bread=equipped();bread.slotMark=1
  doAction('plate');const plate=equipped();plate.slotMark=2
  must(plate.kind==='plate','plate in own slot')
  select(1);must(equipped()===bread,'bread conserved')
  select(2);must(equipped()===plate,'plate conserved')
  doAction('board')
  select(1);doAction('board')
  doAction('board');must(equipped()?.kind==='toast','remove toast')
  doAction('board');doAction('fresh0');doAction('chop');tick(1.3);doAction('chop');doAction('food0');doAction('food0');doAction('board');doAction('board')
  must(equipped()?.recipe?.contents.includes(0),'filled meal')
  const meal=equipped()
  doAction('plate');must(equipped()?.kind==='plate','meal + plate')
  take();select(1);must(equipped()===meal,'meal conserved')
  resetMeal()
  doAction('bread0');const raw=equipped();raw.slotMark=1
  doAction('plate');doAction('board');select(1);doAction('board')
  doAction('fresh0');const veg=equipped()
  doAction('board');const loaded=equipped()
  must(loaded.rawBread===raw,'raw bread on plate preserved')
  doAction('board')
  hotkey('Digit2',null)
  if(equipped())hotkey('Digit2',null)
  doAction('board');must(equipped()===raw,'remove raw bread after carrying plate')
  resetMeal()
  const drinkDoor=doors.find(d=>d.id==='drinks');drinkDoor.open=true;drinkDoor.t=1
  const ids=['plate','paper','bread0','fresh0','fresh1','food6','food7','food8','ayran','tool']
  let tested=0
  for(const id of ids){
   resetMeal();drinkDoor.open=true;drinkDoor.t=1
   const first=new Item('test','first'),second=new Item('test','second')
   must(give(first)&&give(second),'fill inventory')
   doAction(id)
   const third=equipped()
   must(third!==first&&third!==second,'pickup into free slot '+id)
   for(const station of ids){
    // Full slots must preserve all three identities unless explicitly returning an empty item.
    if(station===id&&['plate','paper','bread0','tool','food6','food7','food8','ayran'].includes(id))continue
    if(station==='tool'&&third.kind==='tool')continue
    cook(station,true)
    must(equipped()===third,'full inventory '+id+' / '+station)
    tested++
   }
   take()
   hotkey('Digit1',null);must(equipped()===first,'first preserved '+id)
   hotkey('Digit2',null);must(equipped()===second,'second preserved '+id)
  }
  return tested
 })
 assert.deepEqual(errors,[])
 console.log('Bread, loaded plates and '+result+' full inventory combinations passed')
}finally{await browser.close()}
