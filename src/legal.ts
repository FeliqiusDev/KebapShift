
import {currentLanguage,localized,tr} from './i18n'
import {legalDocument,provider,type LegalKind} from './legal-content'

const menu=document.querySelector<HTMLElement>('main')!
const panel=document.getElementById('legalPanel')!
const title=document.getElementById('legalTitle')!
const content=document.getElementById('legalContent')!
const back=document.getElementById('legalBack')!
const privacy=document.getElementById('privacyButton')!
const imprint=document.getElementById('imprintButton')!

let view:LegalKind|null=null
let previousFocus:HTMLElement|null=null
let escapeHeld=false
export const legalOpen=()=>view!==null

function externalLink(label:string,href:string){
 const link=document.createElement('a')
 link.href=href
 link.textContent=label
 if(href.startsWith('https://')){
  link.target='_blank'
  link.rel='noopener noreferrer'
 }
 return link
}

function textWithLinks(node:HTMLElement,text:string){
 const tokens=/https:\/\/[^\s]+|[\w.+-]+@[\w.-]+\.[a-z]{2,}|\{\{(?:internationalPhone|phone)\}\}/gi
 let cursor=0
 for(const match of text.matchAll(tokens)){
  const token=match[0],start=match.index!
  node.append(text.slice(cursor,start))
  if(token.startsWith('{{')){
   const label=token==='{{phone}}'?provider.phone:provider.internationalPhone
   node.append(externalLink(label,'tel:'+provider.internationalPhone.replace(/[^\d+]/g,'')))
  }else if(token.startsWith('https://')){
   const href=token.replace(/[.,;)]+$/,'')
   node.append(externalLink(href,href),token.slice(href.length))
  }else node.append(externalLink(token,'mailto:'+token))
  cursor=start+token.length
 }
 node.append(text.slice(cursor))
}

function render(){
 if(!view)return
 localized(title,view==='privacy'?'Datenschutzerklärung':'Impressum')
 content.setAttribute('aria-label',tr('Dokumentinhalt'))
 const fragment=document.createDocumentFragment()
 let container:DocumentFragment|HTMLElement=fragment
 for(const block of legalDocument(view,currentLanguage())){
  if(block.kind==='heading'){
   if(block.level===3){
    container=document.createElement('div')
    container.className=block.callout?'legal-chapter legal-callout':'legal-chapter'
    fragment.append(container)
   }
   const heading=document.createElement(block.level===3?'h3':'h4')
   heading.textContent=block.text
   container.append(heading)
  }else if(block.kind==='list'){
   const list=document.createElement('ul')
   for(const row of block.lines){
    const item=document.createElement('li')
    textWithLinks(item,row);list.append(item)
   }
   container.append(list)
  }else if(block.kind==='license'){
   const notice=document.createElement('pre')
   notice.textContent=block.text
   container.append(notice)
  }else if(block.kind==='privacyLink'){
   const button=document.createElement('button')
   button.type='button';button.className='legal-inline'
   localized(button,'Datenschutzerklärung')
   button.addEventListener('click',()=>open('privacy'))
   container.append(button)
  }else{
   const paragraph=document.createElement('p')
   if(block.kind==='text')textWithLinks(paragraph,block.text)
   else if(block.kind==='lines')block.lines.forEach((line,i)=>{
    if(i)paragraph.append(document.createElement('br'))
    textWithLinks(paragraph,line)
   })
   container.append(paragraph)
  }
 }
 content.replaceChildren(fragment)
}

function open(kind:LegalKind){
 if(!view)previousFocus=document.activeElement instanceof HTMLElement?document.activeElement:null
 view=kind
 panel.hidden=false
 menu.dataset.legalOpen=''
 render()
 content.scrollTop=0
 content.focus({preventScroll:true})
}
function close(){
 if(!view)return
 view=null
 panel.hidden=true
 delete menu.dataset.legalOpen
 if(previousFocus?.getClientRects().length)previousFocus.focus({preventScroll:true})
 previousFocus=null
}

export function setupLegalMenu(canOpen:()=>boolean){
 privacy.addEventListener('click',()=>{if(canOpen())open('privacy')})
 imprint.addEventListener('click',()=>{if(canOpen())open('imprint')})
 back.addEventListener('click',close)
 document.addEventListener('language-change',()=>{
  if(!view)return
  const wasInContent=content.contains(document.activeElement)
  render()
  if(wasInContent)content.focus({preventScroll:true})
 })
 document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&(view||escapeHeld)){
   event.preventDefault();event.stopImmediatePropagation()
   if(!escapeHeld){escapeHeld=true;close()}
   return
  }
  if(!view)return
  if(event.key==='Tab'){
   const stops=Array.from(panel.querySelectorAll<HTMLElement>('[tabindex="0"],a[href],button:not([disabled])'))
   const index=stops.findIndex(node=>node===document.activeElement)
   const next=index<0?(event.shiftKey?stops.length-1:0):(index+(event.shiftKey?-1:1)+stops.length)%stops.length
   event.preventDefault();stops[next]?.focus()
   return
  }
  const page=Math.max(40,content.clientHeight*.9)
  const scrollKeys:Record<string,number>={ArrowDown:42,ArrowUp:-42,PageDown:page,PageUp:-page}
  if(event.key==='Home'||event.key==='End'||Object.hasOwn(scrollKeys,event.key)){
   event.preventDefault();event.stopImmediatePropagation()
   if(event.key==='Home')content.scrollTop=0
   else if(event.key==='End')content.scrollTop=content.scrollHeight
   else content.scrollTop+=scrollKeys[event.key]
  }
 },true)
 document.addEventListener('keyup',event=>{
  if(event.key==='Escape'&&escapeHeld){escapeHeld=false;event.stopImmediatePropagation()}
 },true)
 window.addEventListener('blur',()=>{escapeHeld=false})
}
