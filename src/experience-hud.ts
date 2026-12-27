import {experienceProgress} from './rules'

const badge=document.getElementById('xpBadge')!
const levelText=document.getElementById('xpLevel')!
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')

let target=0,shown=0,level=1,floor=0,required=50
let animation:
 | {stage:'filling',elapsed:number,from:number,to:number}
 | {stage:'full'|'pulse',elapsed:number}
 | null=null

function renderProgress(progress:number){
 badge.style.setProperty('--xp-fill',100*progress/required+'%')
}

function announceProgress(progress:number){
 levelText.textContent=String(level)
 badge.setAttribute('aria-valuenow',String(progress))
 badge.setAttribute('aria-valuemax',String(required))
 badge.setAttribute('aria-valuetext',`Level ${level} · ${progress} / ${required} XP`)
}

function setLevel(total:number){
 const current=experienceProgress(total)
 level=current.level;required=current.required;floor=total-current.remaining
 renderProgress(current.remaining)
 announceProgress(current.remaining)
}

// Awards update the game state immediately. The HUD follows the cumulative total one level at a time.
export function showExperience(total:number,animate=false){
 target=total
 if(animate&&!reducedMotion.matches)return
 shown=total;animation=null
 badge.classList.remove('xp-level-up')
 setLevel(total)
}

export function updateExperience(dt:number){
 if(reducedMotion.matches){
  if(animation||shown!==target)showExperience(target)
  return
 }
 if(!animation){
  if(shown>=target)return
  animation={stage:'filling',elapsed:0,from:shown,to:Math.min(target,floor+required)}
 }
 animation.elapsed+=dt
 if(animation.stage==='filling'){
  const t=Math.min(1,animation.elapsed/.48)
  const eased=t*t*(3-2*t)
  renderProgress(animation.from-floor+(animation.to-animation.from)*eased)
  if(t===1){
   shown=animation.to
   announceProgress(shown-floor)
   animation=shown===floor+required?{stage:'full',elapsed:0}:null
  }
 }else if(animation.stage==='full'&&animation.elapsed>=.12){
  setLevel(shown)
  badge.classList.add('xp-level-up')
  animation={stage:'pulse',elapsed:0}
 }else if(animation.stage==='pulse'&&animation.elapsed>=.44){
  badge.classList.remove('xp-level-up')
  animation=null
 }
}
