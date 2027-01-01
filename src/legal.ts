
import {currentLanguage,localized,tr} from './i18n'
import {provider,type LegalKind} from './legal-content'
import {legalFile,legalHtml} from './legal-html'
import {currentVersion,releaseHistory} from './release-notes'

const menu=document.querySelector<HTMLElement>('main')!
const panel=document.getElementById('legalPanel')!
const title=document.getElementById('legalTitle')!
const content=document.getElementById('legalContent')!
const back=document.getElementById('legalBack')!
const privacy=document.querySelector<HTMLAnchorElement>('#privacyButton')!
const imprint=document.querySelector<HTMLAnchorElement>('#imprintButton')!
const patchNotes=document.querySelector<HTMLButtonElement>('#patchNotesButton')!

type MenuDocument=LegalKind|'patchNotes'
let view:MenuDocument|null=null
let previousFocus:HTMLElement|null=null
let escapeHeld=false
export const menuDocumentOpen=()=>view!==null

function render(){
 if(!view)return
 content.setAttribute('aria-label',tr('Dokumentinhalt'))
 if(view==='patchNotes'){
  localized(title,'Versionshinweise')
  content.replaceChildren(...releaseHistory(currentLanguage()))
  return
 }
 localized(title,view==='privacy'?'Datenschutzerklärung':'Impressum')
 content.innerHTML=legalHtml(view,currentLanguage(),true)
 content.querySelector('.legal-inline')?.addEventListener('click',()=>open('privacy'))
}

function updateLegalLinks(){
 const base=location.protocol==='file:'?provider.website+'/':'./'
 privacy.href=base+legalFile('privacy',currentLanguage())
 imprint.href=base+legalFile('imprint',currentLanguage())
}

function open(kind:MenuDocument){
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

export function setupMenuDocuments(canOpen:()=>boolean){
 menu.querySelector('.menu-version')!.textContent='Version '+currentVersion
 localized(patchNotes,'Versionshinweise')
 patchNotes.setAttribute('aria-haspopup','dialog')
 patchNotes.addEventListener('click',()=>{if(canOpen())open('patchNotes')})
 updateLegalLinks()
 for(const [link,kind] of [[privacy,'privacy'],[imprint,'imprint']] as const){
  link.setAttribute('aria-haspopup','dialog')
  link.addEventListener('click',event=>{
   if(!canOpen()||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return
   event.preventDefault()
   open(kind)
  })
 }
 back.addEventListener('click',close)
 document.addEventListener('language-change',()=>{
  updateLegalLinks()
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
