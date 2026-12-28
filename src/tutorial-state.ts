import {secondarySnapshot,secondaryHasState,restoreSecondaryTutorials} from './secondary-tutorials'
export const tutorialStages=[
 'enter','power','furniture','install','supplies','stock','openShop',
 'bread','plate','placePlate','placeBread','meat','cut','sauce','top','wrap','serve','bell','wash','done'
] as const
export type TutorialStage=typeof tutorialStages[number]
let stage:TutorialStage='enter',purchased=false,roastSeconds=0
const stocked=new Set<string>()
const seenUnlocks=new Set<number>()
function stamp(){document.dispatchEvent(new Event('tutorial-stamp'))}
export const tutorialStage=()=>stage
export const tutorialActive=()=>stage!=='done'
export const tutorialPurchased=()=>purchased
export function advanceTutorial(){const next=tutorialStages[Math.min(tutorialStages.length-1,tutorialStages.indexOf(stage)+1)];if(next!==stage){stage=next;stamp()}}
export function completeTutorial(){stage='done';stamp()}
export function tutorialServed(){if(tutorialActive()&&stage!=='wash'){stage='wash';stamp()}}
const unlockLevels=[3,5,10,20]
export function retryDelivery(equipment:boolean){
 if(stage==='install'&&equipment)stage='furniture'
 if(stage==='stock'&&!equipment){stage='supplies';purchased=false}
}
export function tutorialPurchase(){purchased=true}
export const tutorialStocked=(id:string)=>stocked.has(id)
export function tutorialMarkStocked(id:string){stocked.add(id)}
export function tutorialRoast(dt:number){roastSeconds=Math.min(5,roastSeconds+dt);return roastSeconds}
export function resetTutorial(){restoreSecondaryTutorials();stage='enter';purchased=false;roastSeconds=0;stocked.clear();seenUnlocks.clear()}
export function tutorialSnapshot(){return {stage,purchased,roastSeconds,stocked:[...stocked],seenUnlocks:[...seenUnlocks],guideStep:0,...(secondaryHasState()?{sideTutorials:secondarySnapshot()}:{})}}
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
}
