import {localized} from './i18n'
import {touchMode} from './mobile'
const wheel = document.getElementById('emoteWheel')!
const ring = document.getElementById('emoteRing')!
const caption = document.getElementById('emoteSelection')!
const cursor = document.getElementById('emoteCursor')!

export const emoteSlots = [
 {id: 1, label: 'Winken'},
 {id: 2, label: 'Handshake'},
 {id: 3, label: 'Breakdance'},
 {id: 4, label: 'Armwelle'},
 {id: 5, label: 'Backflip'},
 {id: 6, label: 'Rauchen'},
 {id: 7, label: 'Hand am Mund'},
 {id: 8, label: 'Twerk'}
]
wheel.addEventListener('pointerdown',e=>{if(touchMode&&(e.target===wheel||e.target===ring||e.target===caption))closeEmoteWheel(false)})
const sectorAngle = 360 / emoteSlots.length
let selected = -1
let x = 0, y = 0

const labels = emoteSlots.map((slot, index) => {
 const label = document.createElement('div')
 label.className = 'emote-slot'
 localized(label,slot.label)
 label.addEventListener('pointerdown',e=>{if(touchMode&&emoteWheelOpen()){e.preventDefault();updateSelection(index);closeEmoteWheel(true)}})
 const angle = index * sectorAngle * Math.PI / 180
 label.style.left = (50 + Math.sin(angle) * 36) + '%'
 label.style.top = (50 - Math.cos(angle) * 36) + '%'
 ring.append(label)
 return label
})
export const emoteWheelOpen = () => !wheel.hidden

function updateSelection(index: number) {
 selected = index
 const stops = emoteSlots.map((_, i) => {
  const start = i * sectorAngle
  const color = i === selected ? '#b67535ed' : '#261e19e8'
  return `${color} ${start + 1.1}deg ${start + sectorAngle - 1.1}deg, transparent ${start + sectorAngle - 1.1}deg ${start + sectorAngle}deg`
 })
 ring.style.background = `conic-gradient(from -${sectorAngle / 2}deg, transparent 0deg 1.1deg, ${stops.join(', ')})`
 labels.forEach((label, i) => label.classList.toggle('selected', i === selected))
 localized(caption,selected < 0 ? 'Emotes' : emoteSlots[selected].label)
}

export function openEmoteWheel() {
 if (emoteWheelOpen()) return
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
 const index = Math.floor((angle + sectorAngle / 2 + 360) / sectorAngle) % emoteSlots.length
 const next = Math.hypot(x, y) < .30 ? -1 : index
 if (selected !== next) updateSelection(next)
}

export function closeEmoteWheel(confirm = false) {
 if (!emoteWheelOpen()) return
 wheel.hidden = true
 const slot = selected >= 0 ? emoteSlots[selected] : null
 selected = -1
 if (!confirm || !slot) return
 document.dispatchEvent(new CustomEvent('emote-select', {detail: slot}))
}

export function cancelEmoteWheel() {
 closeEmoteWheel()

}
