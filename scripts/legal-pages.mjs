import {writeFileSync} from 'node:fs'
import {build} from 'esbuild'

const directory=process.argv[2]??'dist'
const {outputFiles}=await build({
 entryPoints:['src/legal-html.ts'],bundle:true,format:'esm',platform:'node',write:false
})
const {legalFile,legalHtml,legalTitle}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))

for(const language of ['de','en']){
 const other=language==='de'?'en':'de'
 for(const kind of ['imprint','privacy']){
  const title=legalTitle(kind,language)
  const href=key=>'./'+legalFile(key,language)
  writeFileSync(directory+'/'+legalFile(kind,language),`<!doctype html>
<html lang="${language}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} | Kebap Shift</title>
<link rel="icon" type="image/png" href="./kebap-shift-icon.png">
<style>
body{background:#1c120d;color:#fff0cd;font:16px/1.65 monospace;margin:0}
main,nav{max-width:76ch;margin:auto;padding:16px 20px;overflow-wrap:anywhere}
nav{display:flex;flex-flow:row wrap;gap:8px 18px;border-bottom:1px solid #805632}
a{color:#ffcb87;text-underline-offset:.2em}
a:focus-visible{outline:2px solid #ffab41}
h1,h2,h3{color:#ffbb69;line-height:1.2}
pre{white-space:pre-wrap;background:#18100c;padding:12px;border:1px solid #805632;font:inherit}
.legal-callout{padding:0 12px;border:1px solid #ad7948;background:#2c1e15}
</style>
</head>
<body>
<nav aria-label="${language==='de'?'Rechtliche Informationen':'Legal information'}">
<a href="./">${language==='de'?'Zum Spiel':'Back to game'}</a>
<a href="${href('imprint')}">${legalTitle('imprint',language)}</a>
<a href="${href('privacy')}">${legalTitle('privacy',language)}</a>
<a href="./${legalFile(kind,other)}" lang="${other}" hreflang="${other}">${other==='de'?'Deutsch':'English'}</a>
</nav>
<main><h1>${title}</h1>${legalHtml(kind,language)}</main>
</body>
</html>
`)
 }
}
