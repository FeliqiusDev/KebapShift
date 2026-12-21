import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({viewport:{width:960,height:620}})
page.setDefaultTimeout(6000)
page.on('pageerror',e=>console.log(e.message))
await page.setContent(readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,''))
const app=await build({stdin:{contents:"import './main';import {player,doors} from './world';import {tick,cook} from './cooking';import {scene} from './art';import {loaves,vegetables} from './environment';import {equipped,loose,physics,Item,pickup,clearItems} from './inventory';import {panel} from './world';window.test={loose,physics,Item,panel,player,doors,equipped,tick,cook,loaves,vegetables,root:scene.getObjectByName('Hasan Usta')}",resolveDir:process.cwd()+'/src'},bundle:true,write:false})
await page.addScriptTag({content:app.outputFiles[0].text})
await page.click('#options')
await page.click('#editTab')
if(await page.locator('#editor select').first().locator('option').count()!==4)throw Error('Outfits')
await page.click('aside > button:last-child')
await page.click('#start')
await page.waitForFunction(()=>!!document.pointerLockElement)
await page.waitForTimeout(300)
const pose=()=>page.evaluate(()=>{
 const a=[]
 window.test.root.traverse(m=>a.push(...m.matrix.elements))
 return JSON.stringify(a)
})
const idle=await pose()
await page.mouse.click(480,310,{button:'right'})
await page.waitForTimeout(620)
if(idle!==await pose())throw Error('Right click changed pose')
console.log('Pose unchanged')
if(process.argv.includes('--impacts')){
 const result=await page.evaluate(()=>{
 const {doors,panel,loose,Item,physics}=window.test
 let runs=0
 for(const d of doors.filter(d=>d.travel)){
 for(const t of [0,.5,1]){
 d.t=t
 const front=panel(d).z
 for(const kind of ['tool','meat']){
 const o=loose(new Item(kind,'spatula'),{x:d.x,y:.48,z:front+.35*d.front})
 o.velocity.z=-d.front*5
 o.fall=true
 for(let j=0;j<20;j++){
 physics(.01)
 if((o.item.model.position.z-front)*d.front<.084)throw Error('front penetration '+d.id+' '+t)
 }
 o.item.model.position.set(-7,0,7);o.fall=false;runs++
 }
 }
 d.t=0
 }
 return runs
 })
 console.log('Spatula impacts OK',result)
}
async function act(label,point,pic){
 const [x,z,tx,y,tz]=point
 await page.evaluate(([x,z,tx,y,tz])=>Object.assign(window.test.player,{x,z,yaw:Math.atan2(x-tx,z-tz),pitch:Math.atan2(y-1.65,Math.hypot(tx-x,tz-z))}),point)
 await page.waitForTimeout(250)
 const msg=await page.locator('#hud span').innerText()
 console.log(label,msg)
 if(!msg.includes(label))throw Error(label)
 if(pic)await page.screenshot({path:pic+'.jpg'})
 if(label==='ablegen'&&x===-1.58)await page.mouse.click(480,310)
 else await page.keyboard.press('e')
}
const board=[-.69,1.52,-.69,1.06,.48],press=[-2.85,.24,-3.92,1.22,.24]
const tool=[.27,1.55,.27,1.04,.48],left=[-2.85,.95,-3.92,1.22,.95]
const parallel=process.argv.includes('--parallel')
if(parallel){
 await act('Fladenbrot',[-2.85,2.4,-4,1.25,2.47])
 await act('auflegen',left)
 await act('schließen',left)
 await act('Spatel nehmen',tool)
 await act('abschneiden',[-2.73,-.62,-3.81,1.52,-.62])
 await page.waitForTimeout(700)
 await act('mit Fleisch ablegen',tool)
 await act('öffnen',left)
 if(!await page.evaluate(()=>window.test.loaves[1].every((g,i)=>g.visible===(i<3))))throw Error('stack')
}
await act('Teller',[1.44,-1.85,1.44,1.12,-2.89])
await act('ablegen',board)
if(process.argv.includes('--burn')){
 await act('Fladenbrot',[-2.85,1.89,-4,1.24,1.8])
 await act('auflegen',press)
 await act('schließen',press)
 await page.evaluate(()=>window.test.tick(42))
 await act('öffnen',press,'burn')
 await page.waitForTimeout(650)
 await act('Verbranntes Brot entnehmen',press,'burnt')
 await act('entsorgen',[-3.26,1.94,-3.26,.72,3.09],'bin')
}
await act('Fladenbrot',[-2.85,1.89,-4,1.24,1.8])
await act('auflegen',press)
await act('schließen',press)
await page.waitForTimeout(750)
await act('öffnen',press,'timer')
await page.evaluate(()=>window.test.tick(32))
await act('schließen',press)
await page.waitForTimeout(700)
if(!process.argv.includes('--real'))await page.evaluate(()=>window.test.tick(31))
else await page.waitForTimeout(30400)
await act('öffnen',press)
await page.waitForTimeout(670)
await act('entnehmen',press,'toast')
await act('ablegen',board)
if(parallel)await act('mit Fleisch nehmen',tool,'spatula')
else{
await act('Spatel',[.27,1.55,.27,1.04,.48])
await act('abschneiden',[-2.73,-.62,-3.81,1.52,-.62])
await page.waitForTimeout(700)
}
await act('auflegen',board)
for(const i of [0,1,6]){
if(i<5)await page.evaluate(i=>{const {cook,tick}=window.test;cook('fresh'+i,true);cook('chop',true);tick(1.3);cook('chop',true);cook('food'+i,true)},i)
await act(['Tomate','Salat','Zwiebeln','Rotkohl','Gurke','Fleisch','Knoblauch','Scharfe'][i],[-1.04+i*.3,1.21,-1.04+i*.3,1.05,.04])
if(i>=6)await act('auffüllen',[.96,2,.96,1.75,3.2])
await act('auflegen',board,i===0?'tongs':undefined)
}
await act('Papier',[2.62,1.89,3.77,1.05,1.89])
await act('einwickeln',board,'meal')
await act('Ausgabe',board)
const windowPoint=[3.11,.4,4.47,1.46,.4],tray=[3.11,.4,4.46,1.1,.4]
await act('Erst Fenster',tray)
await act('öffnen',windowPoint,'wrapped')
await page.waitForTimeout(1000)
await act('Ausgabeteller',tray)
await act('Zuerst',[3.11,-.4,4.47,1.46,-.4],'lock')
await act('wieder nehmen',tray,'pickup')
await act('Ausgabeteller',tray)
await page.evaluate(()=>{const {cook,doors}=window.test;const d=doors.find(d=>d.id==='drinks');d.open=true;d.t=1;cook('ayran',true);cook('drinkPass',true)})
await act('Klingeln',[3.03,-.39,4.09,1.17,-.39])
await page.waitForTimeout(4250)
await page.screenshot({path:'guest.jpg'})
if(!await page.evaluate(()=>window.test.root.parent.getObjectByName('Gast').children.some(m=>m.isGroup&&m.children.length>6)))throw Error('No meal in customer hands')
await act('schließen',[3.11,-.4,4.47,1.46,-.4])
await act('Tomate',[.91,1.87,.91,1.14,3])
await act('schneiden',[.32,1.84,.32,1.06,2.97])
await page.waitForTimeout(1400)
await act('geschnitten',[.32,1.84,.32,1.06,2.97],'chopped')
await act('auffüllen',[-1.04,1.21,-1.04,1.05,.04])
await act('Teller',[1.44,-1.85,1.44,1.12,-2.89])
await page.keyboard.press('2')
await act('Teller',[1.44,-1.85,1.44,1.12,-2.89])
await page.keyboard.press('3')
await act('Teller',[1.44,-1.85,1.44,1.12,-2.89])
await page.waitForTimeout(300)
await page.screenshot({path:'belt.jpg'})
await page.keyboard.press('3')
if(await page.evaluate(()=>window.test.equipped()))throw Error('deselect')
await page.keyboard.press('1')
await page.mouse.wheel(0,120)
await page.waitForTimeout(220)
if(await page.locator('#belt .on').innerText()!=='2')throw Error('wheel')
await page.keyboard.press('q')
await page.waitForTimeout(750)
await page.keyboard.press('1')
await act('ablegen',[-1.58,2,-1.58,1.393,3.13])
const pc=[-1.58,2,-1.58,1.409,3.13]
if(process.argv.includes('--physics')){
 await act('Fladenbrot',[-2.85,1.89,-4,1.24,1.8])
 await act('auf Teller',pc)
 await act('Brot wieder nehmen',pc,'rawPlate')
 await act('auflegen',press)
 await act('schließen',press)
 await page.evaluate(()=>window.test.tick(31))
 await act('öffnen',press)
 await page.waitForTimeout(720)
 await act('entnehmen',press)
 await act('auf Teller',pc)
 await act('Spatel nehmen',tool)
 await act('abschneiden',[-2.73,-.62,-3.81,1.52,-.62])
 await page.waitForTimeout(730)
 await act('Fleisch auflegen',pc)
 await act('Tomate',[-1.04,1.21,-1.04,1.05,.04])
 await act('Tomate auflegen',pc)
 await act('Döner nehmen',pc,'pcMeal')
}else await act('Teller nehmen',pc,'pc')
await page.keyboard.press('q')
await page.keyboard.press('2')
const drawer=[-.295,1.76,-.295,.45,.703]
await act('Schublade öffnen',drawer)
await page.waitForTimeout(900)
await act('Gewürzdose',[-.207,1.5,-.207,.55,.983],'drawerNew')
await page.waitForTimeout(210)
await page.screenshot({path:'jar.jpg'})
await page.evaluate(()=>{window.test.jar=window.test.equipped().model})
if(process.argv.includes('--physics')){
 await page.keyboard.press('q')
 await page.waitForTimeout(900)
 const front=[-.295,1.76,-.295,.73,1.203]
 const z=()=>page.evaluate(()=>window.test.jar.matrixWorld.elements[14])
 const open=await z()
 await act('Schublade schließen',front,'stored')
 await page.waitForTimeout(1050)
 const closed=await z()
 if(Math.abs(open-closed-.5)>.02)throw Error('drawer did not carry jar '+open+' '+closed)
 await act('Schublade öffnen',drawer)
 await page.waitForTimeout(970)
 if(Math.abs(open-await z())>.02)throw Error('drawer return')
 const x=await page.evaluate(()=>window.test.jar.matrixWorld.elements[12])
 await act('Gewürzdose nehmen',[x,1.48,x,.52,open],'returned')
 console.log('Drawer round trip OK')
 await act('in Schublade',[-.207,1.5,-.207,.55,.983])
 await page.waitForTimeout(900)
 await act('Gewürzdose nehmen',[x,1.48,x,.52,open])
 console.log('Drawer placement OK')
}
await act('ablegen',[-1.58,2,-1.307,1.3935,3.126],'edge')
await page.waitForTimeout(1400)
const y=await page.evaluate(()=>window.test.jar.position.y)
if(y>1.3)throw Error('edge '+y)
console.log('Jar fell to',y)
const jar=await page.evaluate(()=>window.test.jar.position.toArray())
await act('Gewürzdose nehmen',[jar[0],1.96,jar[0],jar[1]+.13,jar[2]],'landed')
await page.keyboard.press('3')
await page.evaluate(()=>{window.test.plate=window.test.equipped().model})
await page.keyboard.press('q')
await page.waitForTimeout(1500)
const drop=await page.evaluate(()=>window.test.plate.position.y)
if(drop>1.5)throw Error('Q failed')
console.log('Q drop',drop)
}finally{await browser.close()}
