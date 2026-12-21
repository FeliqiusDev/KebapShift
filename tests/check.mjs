import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {build} from 'esbuild'
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({viewport:{width:840,height:500}})
page.setDefaultTimeout(3500)
page.on('pageerror',e=>console.log(e.message))
page.on('console',m=>{if(m.type()!=='warning')console.log(m.text())})
await page.goto(pathToFileURL('Spielen.html').href)
await page.waitForTimeout(600)
await page.screenshot({path:'menu.jpg'})
await page.click('#options')
await page.click('#editTab')
await page.waitForTimeout(250)
await page.screenshot({path:'editor.jpg'})
await page.selectOption('#editor select:nth-of-type(1) >> nth=0',{index:1})
await page.locator('#editor select').nth(2).selectOption({index:2})
await page.locator('#editor select').nth(4).selectOption({index:1})
await page.waitForTimeout(250)
await page.screenshot({path:'styled.jpg'})
await page.click('aside > button')
await page.click('#start')
await page.waitForTimeout(800)
await page.screenshot({path:'inside.jpg'})
console.log(await page.evaluate(async()=>{
 const t=performance.now()
 for(let i=0;i<12;i++)await new Promise(requestAnimationFrame)
 return [!!document.pointerLockElement,12000/(performance.now()-t)]
}))
await page.keyboard.down('w')
await page.waitForTimeout(360)
await page.keyboard.up('w')
await page.keyboard.press('Escape')
const result=await build({stdin:{contents:`
import {build} from './environment'
import {doors,blocked,step,interact,player,walls,jump} from './world'
build()
const test=(b,msg)=>{if(!b)throw Error(msg)}
test(!blocked(player.x,player.z),'spawn')
for(const d of doors.slice(0,3)){
 test(blocked(d.x,d.z),'closed '+d.id)
 interact(d.id)
 for(let i=0;i<100;i++)step(.008,0,0,false,false)
 test(d.t===1&&blocked(d.x,d.z)===(d.id==='hatch'),'open '+d.id)
}
test(blocked(0,3.5),'front wall')
const q=[[15,20]],seen=new Set()
for(const [x,z] of q){
 const k=x+','+z
 if(seen.has(k)||blocked(x/10,z/10))continue
 test(Math.abs(x)<150&&Math.abs(z)<145,'escape')
 seen.add(k);q.push([x-1,z],[x+1,z],[x,z-1],[x,z+1])
}
for(const k of ['-20,-21','-38,-21','29,19','-58,-110','115,0','-120,0','-13,-8','-16,11','0,20','-16,21','30,18','-28,19','0,50','33,-41','36,0','70,0','-80,-50','-30,0','5,-20'])test(seen.has(k),k)
for(const d of doors.slice(0,3)){interact(d.id);for(let i=0;i<100;i++)step(.008,0,0,false,false);test(d.t===0,'close')}
for(const [x,z,dir] of [[-3.85,-2.63,1],[2.94,2.63,-1]]){
 for(let deg=0;deg<=90;deg++)for(let i=0;i<=85;i++){
 const a=deg*Math.PI/180,u=x-.415+i*.01*Math.cos(a),v=z+dir*i*.01*Math.sin(a)
 test(!walls.some(r=>r.x!==x&&Math.abs(u-r.x)<r.w/2+.08&&Math.abs(v-r.z)<r.d/2+.08),'fridge clearance')
 }
}
for(const o of doors.slice(0,2)){
 let runs=0,stuck=0
 for(let x=o.x-.68;x<o.x+.92;x+=.08)for(let z=o.z-.32;z>o.z-1.6;z-=.08){
 o.open=false;o.t=0
 if(blocked(x,z))continue
 Object.assign(player,{x,z,vx:0,vz:0})
 o.open=true
 for(let i=0;i<100;i++){step(.008,0,0,false,false);test(!blocked(player.x,player.z),'squeeze')}
 runs++;if(o.t!==1&&stuck++<3)console.log(x,z,player.x,player.z,o.t)
 }
 console.log(o.id,runs,stuck)
 test(!stuck,'pinned '+o.id)
}
jump();let high=0
for(let i=0;i<100;i++){step(.008,0,0,false,false);high=Math.max(player.y,high);if(i===27)jump()}
test(high>.39&&high<.45&&player.y===0,'jump')
Object.assign(player,{x:1.55,z:2.06})
for(const d of doors.slice(3)){
 interact(d.id);for(let i=0;i<100;i++)step(.008,0,0,false,false)
 test(d.t===1,d.id+' open')
 interact(d.id);for(let i=0;i<100;i++)step(.008,0,0,false,false)
 test(d.t===0,d.id+' close')
}
window.checked=seen.size
`,resolveDir:process.cwd()+'/src'},bundle:true,write:false})
await page.addScriptTag({content:result.outputFiles[0].text})
if(!await page.evaluate(()=>window.checked))throw Error('routes');console.log('reachable',await page.evaluate(()=>window.checked))
await page.goto('about:blank')
const html=(await import('node:fs')).readFileSync('index.html','utf8')
await page.setContent(html.replace(/<script.*<\/script>/,''))
const app=await build({stdin:{contents:"import './main';import {spit} from './environment';import {player,doors} from './world';window.test={player,doors,spit}",resolveDir:process.cwd()+'/src'},bundle:true,write:false})
await page.addScriptTag({content:app.outputFiles[0].text})
await page.click('#start')
await page.keyboard.press('Space')
await page.waitForFunction(()=>window.test.player.y>.2)
await page.waitForFunction(()=>window.test.player.y===0)
for(const [i,x,z,yaw] of process.argv.includes("--service")?[]:[[0,-1.55,-.4,0],[1,3.28,-2.5,0],[2,3.15,.4,-Math.PI/2],[3,-1.6,1.76,Math.PI],[4,-2.57,-.44,1.57],[5,1.6,1.64,-1.12],[6,7.8,1.6,1.24],[7,0,1.62,0],[8,-1.47,-2.04,1.33],[9,2.33,1.03,-2.63],[10,4,0,-1.57],[11,1,-6, .84]]){
 await page.evaluate(([x,z,yaw])=>Object.assign(window.test.player,{x,z,yaw,pitch:-.29}),[x,z,yaw])
 await page.waitForTimeout(140)
 await page.screenshot({path:'view'+i+'.jpg'})
 if(i>2)continue
 for(const t of [1,0]){
 if(t===0){
 await page.evaluate(i=>{window.test.player.yaw=[-.4,-.39,-.97][i]},i)
 await page.waitForTimeout(120)
}
await page.keyboard.press('e')
 await page.waitForFunction(([i,t])=>window.test.doors[i].t===t,[i,t],{timeout:3000})
 }
 console.log(i,'E passed')
}
async function aimAt(x,z,tx,y,tz){
 await page.evaluate(([x,z,tx,y,tz])=>Object.assign(window.test.player,{x,z,yaw:Math.atan2(x-tx,z-tz),pitch:Math.atan2(y-1.65,Math.hypot(tx-x,tz-z))}),[x,z,tx,y,tz])
 await page.waitForTimeout(110)
}
for(const [i,d] of (await page.evaluate(()=>window.test.doors)).entries()){
 if(process.argv.includes("--quick"))break
 if(i<3)continue
 const x=d.x+(d.id==='cold'?.61:0),z=d.z+d.front*(d.id==='cold'?.805:1.08)
 await aimAt(x,z,d.x,d.y,d.z)
 await page.mouse.down();await page.mouse.up()
 await page.waitForFunction(i=>window.test.doors[i].t===1,i)
 await aimAt(x,z,d.x-(d.travel?0:.42),d.y,d.z+d.front*(d.travel||.415))
 if(['cold','drinks','prep1'].includes(d.id))await page.screenshot({path:d.id+'.jpg'})
 await page.keyboard.press('e')
 await page.waitForFunction(i=>window.test.doors[i].t===0,i)
 console.log('passed',d.id)
}
for(const [x,z,tx,y,tz,label] of [[2.42,-1.91,2.42,1.42,-3.35,'Licht'],[.51,-1.84,.51,1.1,-3,'Wasser'],[1.44,-1.85,1.44,1.12,-2.89,'Teller'],[2.62,1.89,3.77,1.05,1.89,'Papier']]){
 await aimAt(x,z,tx,y,tz)
 await page.locator('span').filter({hasText:label}).waitFor()
 await page.mouse.down();await page.mouse.up()
 await page.waitForTimeout(140)
 await page.screenshot({path:label+'.jpg'})
 if(['Teller','Papier'].includes(label)){
 await aimAt(-.69,1.57,-.69,1,.48)
 await page.locator('span').filter({hasText:'ablegen'}).waitFor()
 await page.keyboard.press('e')
 await page.locator('span').filter({hasText:'nehmen'}).waitFor()
 await page.mouse.down();await page.mouse.up()
 await aimAt(x,z,tx,y,tz)
 await page.locator('span').filter({hasText:/nehmen|zurücklegen/}).waitFor()
 await page.keyboard.press('q')
 console.log(label,'passed')
 continue
 }
 await page.locator('span').filter({hasText:/zurücklegen|ausschalten|einschalten/}).waitFor()
 await page.keyboard.press('e')
 console.log(label,'passed')
}
const rot=await page.evaluate(()=>window.test.spit.rotation.y)
await page.waitForTimeout(300)
if(await page.evaluate(()=>window.test.spit.rotation.y)<=rot)throw Error('spit')
}finally{await browser.close()}
