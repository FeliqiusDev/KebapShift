import {localized} from './i18n'
import {touchMode} from './mobile'
const wheel = document.getElementById('emoteWheel')!
const ring = document.getElementById('emoteRing')!
const caption = document.getElementById('emoteSelection')!
const cursor = document.getElementById('emoteCursor')!
const releaseHint = wheel.querySelector('small')!

export const emoteSlots = [
 {id: 1, label: 'Winken'},
 {id: 2, label: 'H\u00e4ndesch\u00fctteln'},
 {id: 3, label: 'Breakdance'},
 {id: 4, label: 'Armwelle'},
 {id: 5, label: 'R\u00fcckw\u00e4rtssalto'},
 {id: 6, label: 'Rauchen'},
 {id: 7, label: 'Hand am Mund'},
 {id: 8, label: 'Twerken'}
]
const timeSlots=[420,720,960,1200].map(minute=>({id:minute,label:String(minute/60).padStart(2,'0')+':00'}))
wheel.addEventListener('pointerdown',e=>{if(touchMode&&(e.target===wheel||e.target===ring||e.target===caption))closeEmoteWheel(false)})
let slots=emoteSlots,shortcut:'F'|'T'='F',sectorAngle=360/emoteSlots.length
let selected = -1
let x = 0, y = 0

let labels:HTMLDivElement[]=[]
export const emoteWheelOpen = () => !wheel.hidden

function updateSelection(index: number) {
 selected = index
 const stops = slots.map((_, i) => {
  const start = i * sectorAngle
  const color = i === selected ? '#b67535ed' : '#261e19e8'
  return `${color} ${start + 1.1}deg ${start + sectorAngle - 1.1}deg, transparent ${start + sectorAngle - 1.1}deg ${start + sectorAngle}deg`
 })
 ring.style.background = `conic-gradient(from -${sectorAngle / 2}deg, transparent 0deg 1.1deg, ${stops.join(', ')})`
 labels.forEach((label, i) => label.classList.toggle('selected', i === selected))
 localized(caption,selected < 0 ? shortcut==='T'?'Uhrzeit':'Emotes' : slots[selected].label)
}

export function openEmoteWheel(key:'F'|'T'='F') {
 if (emoteWheelOpen()) return
 shortcut=key
 slots=key==='T'?timeSlots:emoteSlots
 sectorAngle=360/slots.length
 labels.forEach(label=>label.remove())
 labels=slots.map((slot,index)=>{
  const label=document.createElement('div')
  label.className='emote-slot'
  localized(label,slot.label)
  label.addEventListener('pointerdown',e=>{
   if(touchMode&&emoteWheelOpen()){e.preventDefault();updateSelection(index);closeEmoteWheel(true)}
  })
  const angle=index*sectorAngle*Math.PI/180
  label.style.left=(50+Math.sin(angle)*36)+'%'
  label.style.top=(50-Math.cos(angle)*36)+'%'
  ring.append(label)
  return label
 })
 localized(releaseHint,key==='T'?'T loslassen':'F loslassen')
 x = y = 0
 wheel.hidden = false
 cursor.style.left = cursor.style.top = '50%'
 updateSelection(-1)
}

export function moveEmoteCursor(dx: number, dy: number) {
 const radius = Math.max(1, ring.clientWidth / 2)
 x += dx / radius
 y += dy / radius
 const length = Math.hypot(x, y)
 if (length > .96) { x *= .96 / length; y *= .96 / length }
 cursor.style.left = (50 + x * 50) + '%'
 cursor.style.top = (50 + y * 50) + '%'
 const angle = Math.atan2(x, -y) * 180 / Math.PI
 const index = Math.floor((angle + sectorAngle / 2 + 360) / sectorAngle) % slots.length
 const next = Math.hypot(x, y) < .30 ? -1 : index
 if (selected !== next) updateSelection(next)
}

export function closeEmoteWheel(confirm = false,key?:'F'|'T') {
 if (!emoteWheelOpen()||(key&&key!==shortcut)) return
 wheel.hidden = true
 const slot = selected >= 0 ? slots[selected] : null
 selected = -1
 if (!confirm || !slot) return
 document.dispatchEvent(new CustomEvent(shortcut==='T'?'time-select':'emote-select', {detail: slot}))
}

export function cancelEmoteWheel() {
 closeEmoteWheel()

}
