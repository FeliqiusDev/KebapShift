import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {testApi} from './d1-test-adapter.mjs'
const origin='https://kebap-shift.de',api=await testApi(),errors=[],requests=[]
const headers=Object.fromEntries(readFileSync('dist/_headers','utf8').trim().split(/\r?\n/).slice(1).map(line=>{
 const sep=line.indexOf(':');return [line.slice(0,sep).trim(),line.slice(sep+1).trim()]
}))
const mime={html:'text/html',js:'application/javascript',png:'image/png',wav:'audio/wav'}
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({hasTouch:true,viewport:{width:1280,height:840}})
 await page.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>console.error('CSP '+e.violatedDirective+' '+e.blockedURI)))
 page.on('console',message=>{if(message.text().startsWith('CSP '))errors.push(message.text())})
 page.on('pageerror',error=>errors.push(error.message))
 await page.route('**/*',async route=>{
  const request=route.request(),url=new URL(request.url())
  if(url.origin!==origin)return route.abort()
  if(url.pathname.startsWith('/api/')){
   const body=request.postData()
   requests.push([url.pathname.split('/').pop(),JSON.parse(body)])
   const response=await api(new Request(url,{method:'POST',headers:await request.allHeaders(),body}))
   return route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:await response.text()})
  }
  const file='dist'+(url.pathname==='/'?'/index.html':url.pathname)
  try{return await route.fulfill({headers:{...headers,'Content-Type':mime[file.split('.').at(-1)]||'application/octet-stream'},body:readFileSync(file)})}
  catch{return route.fulfill({status:404})}
 })
 await page.goto(origin)
 await page.locator('#start').tap()
 await page.waitForFunction(()=>document.querySelector('main').hidden)
 await page.keyboard.press('Escape')
 await page.locator('#save').tap({timeout:8000})
 await page.getByText('Game saved',{exact:true}).waitFor()
 assert.equal(await page.locator('#saveCode').inputValue(),'')
 assert.equal(requests.some(([op])=>op==='save-code'),false)
 const request=requests.find(([op])=>op==='save')[1]
 assert.equal(request.code,undefined)
 const reveal=page.waitForResponse(r=>r.url().endsWith('/api/game/save-code'))
 await page.locator('#saveAction').tap()
 assert.match((await (await reveal).json()).code,/^[a-f0-9]{32}$/)
 await page.locator('#saveBack').tap()
 assert.equal(await page.locator('#saveCode').inputValue(),'')
 assert.deepEqual(errors,[])
 console.log('Production CSP and explicit save-code export passed')
}finally{await browser.close()}
