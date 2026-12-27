import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'

const names=['doener','ayran','dueruem','slogan','ks','alle-produkte']
const standalone=readFileSync('Spielen.html','utf8')
const embedded=JSON.parse(standalone.match(/<script type="application\/json" id="posterAssets">([^<]+)<\/script>/)[1])
for(const name of names){
 const filename=name+'.png'
 const original=readFileSync('public/posters/'+filename)
 assert.deepEqual(readFileSync('dist/posters/'+filename),original)
 assert.deepEqual(Buffer.from(embedded[filename].split(',')[1],'base64'),original)
}

const app=await build({stdin:{resolveDir:process.cwd()+'/src',contents:`
 import './main'
 import {scene} from './art'
 import {player} from './world'
 window.posterTest={scene,player}
`},bundle:true,write:false})
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1366,height:840},hasTouch:true})
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 const url='http://localhost:5173/'
 const html=readFileSync('index.html','utf8').replace(/<script type="module".*<\/script>/,'')
 await page.route(url,route=>route.fulfill({contentType:'text/html',body:html}))
 await page.route(url+'posters/*.png',route=>route.fulfill({
  contentType:'image/png',body:readFileSync('dist'+new URL(route.request().url()).pathname)
 }))
 await page.goto(url)
 await page.addScriptTag({content:app.outputFiles[0].text})
 await page.waitForFunction(()=>posterTest.scene.children.filter(node=>node.name.startsWith('poster:')).every(
  node=>node.getObjectByName('posterImage').material.map.image?.naturalHeight===2000))
 const placements=await page.evaluate(()=>{
  const frames=posterTest.scene.children.filter(node=>node.name.startsWith('poster:'))
  const side=(sign)=>frames.filter(node=>Math.sign(node.position.x)===sign)
   .sort((a,b)=>sign*(a.position.z-b.position.z)).map(node=>node.name.slice(7))
  const proportions=frames.map(node=>{
   const image=node.getObjectByName('posterImage'),{width,height}=image.geometry.parameters
   return width/height
  })
  return {left:side(-1),right:side(1),proportions}
 })
 assert.deepEqual(placements.left,names.slice(0,3))
 assert.deepEqual(placements.right,names.slice(3))
 assert.ok(placements.proportions.every(ratio=>Math.abs(ratio-1414/2000)<1e-10))
 if(process.env.KEBAP_POSTER_REVIEW){
  await page.locator('#skip').tap()
  await page.waitForFunction(()=>document.querySelector('main').hidden)
  await page.keyboard.press('u')
  for(const [side,yaw] of [['left',Math.PI/2],['right',-Math.PI/2]]){
   await page.evaluate(yaw=>Object.assign(posterTest.player,{x:0,z:-4.43,yaw,pitch:.03}),yaw)
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
   await page.screenshot({path:process.env.KEBAP_POSTER_REVIEW+'/kebap-posters-'+side+'.jpg'})
  }
 }
 assert.deepEqual(errors,[])
}finally{
 await browser.close()
}
console.log('Six original posters, wall order, image proportions and both build outputs passed')
