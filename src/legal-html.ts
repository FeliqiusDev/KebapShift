import {legalDocument,provider,type LegalKind} from './legal-content'
import type {Language} from './i18n'

export const legalTitle=(kind:LegalKind,language:Language)=>
 kind==='privacy'?(language==='de'?'Datenschutzerklärung':'Privacy Policy'):(language==='de'?'Impressum':'Legal Notice')

export const legalFile=(kind:LegalKind,language:Language)=>
 kind==='privacy'?(language==='de'?'datenschutz.html':'privacy-policy.html'):(language==='de'?'impressum.html':'legal-notice.html')

export function escapeHtml(text:string){
 return text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
}

function textWithLinks(text:string){
 const tokens=/https:\/\/[^\s]+|[\w.+-]+@[\w.-]+\.[a-z]{2,}|\{\{(?:internationalPhone|phone)\}\}/gi
 let html='',cursor=0
 for(const match of text.matchAll(tokens)){
  const token=match[0],start=match.index!
  html+=escapeHtml(text.slice(cursor,start))
  if(token.startsWith('{{')){
   const label=token==='{{phone}}'?provider.phone:provider.internationalPhone
   html+=`<a href="tel:${provider.internationalPhone.replace(/[^\d+]/g,'')}">${escapeHtml(label)}</a>`
  }else if(token.startsWith('https://')){
   const href=token.replace(/[.,;)]+$/,'')
   html+=`<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(href)}</a>`+escapeHtml(token.slice(href.length))
  }else html+=`<a href="mailto:${escapeHtml(token)}">${escapeHtml(token)}</a>`
  cursor=start+token.length
 }
 return html+escapeHtml(text.slice(cursor))
}

export function legalHtml(kind:LegalKind,language:Language,dialog=false){
 let html='',chapter=false
 for(const block of legalDocument(kind,language)){
  if(block.kind==='heading'){
   if(block.level===3){
    if(chapter)html+='</div>'
    html+=`<div class="legal-chapter${block.callout?' legal-callout':''}">`
    chapter=true
   }
   const level=dialog?block.level:block.level-1
   html+=`<h${level}>${escapeHtml(block.text)}</h${level}>`
  }else if(block.kind==='list')html+='<ul>'+block.lines.map(line=>'<li>'+textWithLinks(line)+'</li>').join('')+'</ul>'
  else if(block.kind==='license')html+='<pre>'+escapeHtml(block.text)+'</pre>'
  else if(block.kind==='privacyLink'){
   const label=legalTitle('privacy',language)
   html+=dialog?`<button type="button" class="legal-inline">${label}</button>`:`<p><a href="./${legalFile('privacy',language)}">${label}</a></p>`
  }else if(block.kind==='text')html+='<p>'+textWithLinks(block.text)+'</p>'
  else if(block.kind==='lines')html+='<p>'+block.lines.map(textWithLinks).join('<br>')+'</p>'
 }
 return chapter?html+'</div>':html
}
