import {secondarySnapshot,secondaryHasState,restoreSecondaryTutorials} from './secondary-tutorials'
export const tutorialStages=[
 'enter','power','furniture','install','supplies','stock','openShop',
 'bread','plate','placePlate','placeBread','meat','cut','sauce','top','wrap','serve','bell','wash','done'
] as const
export type TutorialStage=typeof tutorialStages[number]
let stage:TutorialStage='enter',purchased=false,roastSeconds=0
const stocked=new Set<string>()
const seenUnlocks=new Set<number>()
let guideStep=0,guideLevel=0
function stamp(){document.dispatchEvent(new Event('tutorial-stamp'))}
export const tutorialStage=()=>stage
export const tutorialActive=()=>stage!=='done'
export const tutorialPurchased=()=>purchased
export function advanceTutorial(){const next=tutorialStages[Math.min(tutorialStages.length-1,tutorialStages.indexOf(stage)+1)];if(next!==stage){stage=next;stamp()}}
export function completeTutorial(){stage='done';stamp()}
export function tutorialServed(){if(tutorialActive()&&stage!=='wash'){stage='wash';stamp()}}
const unlockLevels=[3,5,10,20]
export const unlockGuidePending=(level:number)=>unlockLevels.some(n=>level>=n&&!seenUnlocks.has(n))
export const unlockGuideProduct=()=>guideLevel===20?'cola':guideLevel===3?'ayran':guideLevel===5?'water':'durum'
export const unlockGuideStep=()=>guideStep
export function unlockGuideAction(action:string){
 if(!guideStep)return
 const expected=guideLevel===3?['','home','categories','drinks','ayranPurchased','ayranCollected','ayranStocked'][guideStep]:['','home','categories',guideLevel===10?'food':'drinks',unlockGuideProduct()][guideStep]
 if(action!==expected)return
 stamp();guideStep++
 if(guideStep>(guideLevel===3?6:4)){seenUnlocks.add(guideLevel);guideStep=guideLevel=0}
}
export function beginUnlockGuide(level:number){if(!guideStep&&unlockGuidePending(level)&&!tutorialActive()){guideLevel=unlockLevels.find(n=>level>=n&&!seenUnlocks.has(n))!;guideStep=1}}
export function retryDelivery(equipment:boolean){
 if(!equipment&&guideLevel===3&&guideStep>=5)guideStep=4
 if(stage==='install'&&equipment)stage='furniture'
 if(stage==='stock'&&!equipment){stage='supplies';purchased=false}
}
export function tutorialPurchase(){purchased=true}
export const tutorialStocked=(id:string)=>stocked.has(id)
export function tutorialMarkStocked(id:string){stocked.add(id)}
export function tutorialRoast(dt:number){roastSeconds=Math.min(5,roastSeconds+dt);return roastSeconds}
export function resetTutorial(){restoreSecondaryTutorials();stage='enter';purchased=false;roastSeconds=0;guideStep=guideLevel=0;stocked.clear();seenUnlocks.clear()}
export function tutorialSnapshot(){return {stage,purchased,roastSeconds,stocked:[...stocked],seenUnlocks:[...seenUnlocks],guideStep,...(guideLevel?{guideLevel}:{}),...(secondaryHasState()?{sideTutorials:secondarySnapshot()}:{})}}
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
 restoreSecondaryTutorials(state.sideTutorials)
 stage=normalizeTutorialStage(state.stage)??stage
 purchased=!!state.purchased
 roastSeconds=Number.isFinite(state.roastSeconds)?Math.min(5,Math.max(0,state.roastSeconds)):0
 if(Array.isArray(state.stocked))state.stocked.forEach(id=>stocked.add(id))
 if(Array.isArray(state.seenUnlocks))state.seenUnlocks.forEach(id=>{if(unlockLevels.includes(id))seenUnlocks.add(id)})
 if(unlockLevels.includes(state.guideLevel??0)&&!seenUnlocks.has(state.guideLevel??0)&&state.guideStep>=1&&state.guideStep<=(state.guideLevel===3?6:4)){guideLevel=state.guideLevel??0;guideStep=state.guideStep}
}
