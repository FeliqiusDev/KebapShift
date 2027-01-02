import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {preview} from 'vite'

const official='https://kebap-shift.de/'
const title='Kebap Shift – Free 3D Kebab Shop Simulator'
const description='Run your own retro 3D kebab shop. Make kebabs, serve customers and play for free right in your browser.'
const server=await preview({preview:{host:'127.0.0.1',port:0,strictPort:true}})
const local='http://127.0.0.1:'+server.httpServer.address().port
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const robots=await fetch(local+'/robots.txt')
 assert.equal(robots.status,200)
 assert.match(robots.headers.get('content-type'),/^text\/plain/)
 const rules=await robots.text()
 assert.match(rules,/^User-agent: \*\r?\nAllow: \//m)
 assert.match(rules,/^Sitemap: https:\/\/kebap-shift\.de\/sitemap\.xml$/m)
 assert.doesNotMatch(rules,/^Disallow: \//m)

 const sitemap=await fetch(local+'/sitemap.xml')
 assert.equal(sitemap.status,200)
 assert.match(sitemap.headers.get('content-type'),/^(?:text|application)\/xml/)
 const xml=await sitemap.text()
 assert.ok(xml.includes('http://www.sitemaps.org/schemas/sitemap/0.9'))
 assert.deepEqual([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(match=>match[1]),[official])

 const crawler=await browser.newPage({javaScriptEnabled:false,viewport:{width:1366,height:768}})
 const response=await crawler.goto(local+'/?from=check')
 assert.equal(response.status(),200)
 assert.doesNotMatch(response.headers()['x-robots-tag']??'',/noindex/i)
 assert.equal(await crawler.locator('html').getAttribute('lang'),'en')
 assert.equal(await crawler.title(),title)
 const meta=(attr,key)=>crawler.locator('meta['+attr+'="'+key+'"]').getAttribute('content')
 assert.equal(await meta('name','description'),description)
 assert.equal(await crawler.locator('#gameDescription').count(),0)
 assert.equal(await crawler.locator('link[rel="canonical"]').getAttribute('href'),official)
 assert.equal(await crawler.locator('meta[name=robots][content*="noindex" i]').count(),0)

 const game=JSON.parse(await crawler.locator('script[type="application/ld+json"]').textContent())
 assert.equal(game['@type'],'VideoGame')
 assert.equal(game.url,official)
 assert.deepEqual(game.inLanguage,['de','en'])
 assert.equal(game.isAccessibleForFree,true)
 assert.equal(game.offers.price,0)
 assert.equal(game.description,description)
 assert.equal(await meta('property','og:url'),official)
 assert.equal(await meta('property','og:title'),'Kebap Shift')
 assert.equal(await meta('property','og:description'),description)
 assert.equal(await meta('property','og:locale'),'en_US')
 assert.equal(await meta('property','og:image:alt'),'Gold and orange KS initials on a dark brown background')
 assert.equal(await meta('name','twitter:image:alt'),await meta('property','og:image:alt'))
 assert.equal(await meta('name','twitter:description'),description)
 assert.equal(await meta('name','twitter:card'),'summary_large_image')
 const image=await meta('property','og:image')
 assert.equal(await meta('name','twitter:image'),image)
 assert.equal(game.image,image)
 const imageUrl=new URL(image)
 assert.equal(imageUrl.origin,new URL(official).origin)
 const asset=await fetch(local+imageUrl.pathname+imageUrl.search)
 assert.equal(asset.status,200)
 assert.match(asset.headers.get('content-type'),/^image\/png/)
 const png=Buffer.from(await asset.arrayBuffer())
 assert.deepEqual(png,read('public/kebap-shift-share.png'))
 assert.equal(png.readUInt32BE(16),1200)
 assert.equal(png.readUInt32BE(20),630)
 await crawler.locator('#imprintButton').click()
 assert.equal(await crawler.locator('h1').textContent(),'Impressum')
 await crawler.locator('nav a[href="./datenschutz.html"]').click()
 assert.equal(await crawler.locator('h1').textContent(),'Datenschutzerklärung')
 await crawler.close()

 const page=await browser.newPage()
 const offsite=[]
 page.on('request',req=>{
  if(/^https?:/.test(req.url())&&new URL(req.url()).origin!==local)offsite.push(req.url())
 })
 await page.goto(local)
 await page.waitForFunction(()=>document.querySelector('#start').textContent==='New game')
 for(const [width,height] of [[1366,768],[844,390],[390,844],[320,568]]){
  await page.setViewportSize({width,height})
  const reflows=await page.evaluate(()=>{
   const buttons=document.querySelector('main > section').getBoundingClientRect()
   const footer=document.getElementById('legalFooter').getBoundingClientRect()
   return buttons.width>0&&buttons.left>=0&&buttons.right<=innerWidth&&buttons.bottom<=footer.top
  })
  assert.ok(reflows,'menu and legal links at '+width+'x'+height)
 }
 await page.locator('#options').click()
 await page.locator('#language').selectOption('de')
 await page.locator('aside > button').click()
 assert.equal(await page.locator('#start').textContent(),'Neues Spiel')
 assert.equal(await page.locator('html').getAttribute('lang'),'de')
 assert.deepEqual(offsite,[])
 await page.goto(pathToFileURL(process.cwd()+'/Spielen.html').href)
 assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'),official)
 assert.equal(await page.locator('.menu-version').textContent(),'Version 1.0.5')
 console.log('SEO: crawlable HTML, canonical, sitemap, robots, VideoGame, cards, legal links and responsive DE/EN menu passed')
}finally{
 await browser.close()
 await new Promise(resolve=>server.httpServer.close(resolve))
}
