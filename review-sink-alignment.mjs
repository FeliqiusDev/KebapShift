import {chromium} from 'playwright-core'

const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1400,height:900}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto('http://127.0.0.1:5173/')
 await page.evaluate(async()=>{const {player}=await import('/src/world.ts');window.test={player}})
 await page.click('#skip')
 await page.waitForTimeout(700)
 const pose=async(x,z,yaw,pitch)=>{
  await page.evaluate(([x,z,yaw,pitch])=>Object.assign(window.test.player,{x,z,yaw,pitch,y:0}),[x,z,yaw,pitch])
  await page.waitForTimeout(250)
 }
 await pose(2.5,4.8,1.02,-.25)
 await page.screenshot({path:'review-sink-front-aligned.png'})
 await pose(.51,3.05,Math.PI,.72)
 await page.screenshot({path:'review-sink-floor-aligned.png'})
 if(errors.length)throw Error(errors.join('\n'))
 console.log('Sink alignment captures completed without browser errors')
}finally{await browser.close()}
