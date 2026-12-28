export const tutorialStages=[
 'enter','power','furniture','install','supplies','stock','openShop',
 'bread','plate','placePlate','placeBread','meat','cut','sauce','top','wrap','serve','bell','wash','done'
] as const
export type TutorialStage=typeof tutorialStages[number]
let stage:TutorialStage='enter',purchased=false,roastSeconds=0
const stocked=new Set<string>()
const seenUnlocks=new Set<number>()
let guideStep=0
function stamp(){document.dispatchEvent(new Event('tutorial-stamp'))}
export const tutorialStage=()=>stage
export const tutorialActive=()=>stage!=='done'
export const tutorialPurchased=()=>purchased
export function advanceTutorial(){const next=tutorialStages[Math.min(tutorialStages.length-1,tutorialStages.indexOf(stage)+1)];if(next!==stage){stage=next;stamp()}}
export function completeTutorial(){stage='done';stamp()}
export function tutorialServed(){if(tutorialActive()&&stage!=='wash'){stage='wash';stamp()}}
export const unlockGuidePending=(level:number)=>level>=10&&!seenUnlocks.has(10)
export const unlockGuideStep=()=>guideStep
export function unlockGuideAction(action:string){
 if(!guideStep)return
 const expected=['','home','categories','food','durum','drinks','water'][guideStep]
 if(action!==expected)return
 stamp();guideStep++
 if(guideStep>6){seenUnlocks.add(10);guideStep=0}
}
export function beginUnlockGuide(level:number){if(!guideStep&&unlockGuidePending(level)&&!tutorialActive())guideStep=1}
export function retryDelivery(equipment:boolean){
 if(stage==='install'&&equipment)stage='furniture'
 if(stage==='stock'&&!equipment){stage='supplies';purchased=false}
}
export function tutorialPurchase(){purchased=true}
export const tutorialStocked=(id:string)=>stocked.has(id)
export function tutorialMarkStocked(id:string){stocked.add(id)}
export function tutorialRoast(dt:number){roastSeconds=Math.min(5,roastSeconds+dt);return roastSeconds}
export function resetTutorial(){stage='enter';purchased=false;roastSeconds=0;guideStep=0;stocked.clear();seenUnlocks.clear()}
export function tutorialSnapshot(){return {stage,purchased,roastSeconds,stocked:[...stocked],seenUnlocks:[...seenUnlocks],guideStep}}
export function normalizeTutorialStage(value:unknown):TutorialStage|undefined{
 if(value==='furnitureDelivery')return 'install'
 if(value==='roast')return 'bread'
 if(value==='supplyDelivery')return 'stock'
 if(value==='fillPans')return 'cut'
 return tutorialStages.find(stage=>stage===value)
}
export function restoreTutorial(state?:ReturnType<typeof tutorialSnapshot>){
 resetTutorial()
 if(!state){stage='done';return}
 stage=normalizeTutorialStage(state.stage)??stage
 purchased=!!state.purchased
 roastSeconds=Number.isFinite(state.roastSeconds)?Math.min(5,Math.max(0,state.roastSeconds)):0
 if(Array.isArray(state.stocked))state.stocked.forEach(id=>stocked.add(id))
 if(Array.isArray(state.seenUnlocks))state.seenUnlocks.forEach(id=>{if(id===10)seenUnlocks.add(id)})
 if(Number.isInteger(state.guideStep)&&state.guideStep>=1&&state.guideStep<=6&&!seenUnlocks.has(10))guideStep=state.guideStep
}
