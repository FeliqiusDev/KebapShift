import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'

const names=['doener','ayran','dueruem','slogan','ks','alle-produkte']
const standalone=readFileSync('Spielen.html','utf8')
const embedded=JSON.parse(standalone.match(/<script type="application\/json" id="posterAssets">([^<]+)<\/script>/)[1])
for(const name of [...names,'book-logo','facade-panorama','facade-pattern','facade-wide']){
 const filename=name+'.png'
 const original=readFileSync('public/posters/'+filename)
 assert.deepEqual(readFileSync('dist/posters/'+filename),original)
 assert.deepEqual(Buffer.from(embedded[filename].split(',')[1],'base64'),original)
}

const app=await build({stdin:{resolveDir:process.cwd()+'/src',contents:`
 import './main'
 import {scene} from './art'
 import {player} from './world'
 const frames=[]
 scene.traverse(node=>{if(node.name.startsWith('poster:'))frames.push(node)})
 window.posterTest={scene,player,frames}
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
 await page.waitForFunction(()=>posterTest.scene.getObjectByName('facadeSignArtwork')?.material.map.image?.naturalWidth===2487)
 const facade=await page.evaluate(()=>{
  const panel=posterTest.scene.getObjectByName('facadeSignArtwork')
  const {width,height}=panel.geometry.parameters
  const image=panel.material.map.image
  const canvas=document.createElement('canvas')
  canvas.width=image.naturalWidth;canvas.height=image.naturalHeight
  const ctx=canvas.getContext('2d')
  ctx.drawImage(image,0,0)
  const seam=(x)=>{
   const data=ctx.getImageData(x-1,0,2,image.height).data
   let difference=0,channels=0
   for(let y=0;y<canvas.height;y++){
    // The added logos cross the seam and have their own painted edges.
    if(y>=69&&y<110||y>=243&&y<284)continue
    for(let channel=0;channel<3;channel++){
     const i=y*8+channel
     difference+=Math.abs(data[i]-data[i+4]);channels++
    }
   }
   return difference/channels
  }
  const frame=posterTest.scene.getObjectByName('facadeSignFrame')
  const rails=frame.children.filter(node=>node.name==='facadeFrameRail')
  return {x:panel.position.x,aspect:width/height,imageWidth:image.naturalWidth,imageHeight:image.naturalHeight,seams:[seam(818),seam(1669)],rails:rails.length}
 })
 assert.equal(facade.x,0)
 assert.ok(Math.abs(facade.aspect-2487/315)<1e-10)
 assert.equal(facade.imageWidth,2487)
 assert.equal(facade.imageHeight,315)
 assert.equal(facade.rails,4)
 assert.ok(facade.seams.every(difference=>difference<3),'Visible color jump at panorama seam')
 await page.waitForFunction(()=>posterTest.frames.length===6&&posterTest.frames.every(
  node=>node.getObjectByName('posterImage').material.map.image?.naturalHeight===2000))
 const placements=await page.evaluate(()=>{
  const {frames}=posterTest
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
