import {electrical} from './electricity'
import {recallTutorialRequired} from './secondary-tutorials'
import {tutorialActive,tutorialStage} from './tutorial-state'
type Held={kind:string;variant?:number;quantity?:number}
// Allow recovery and access actions alongside the current task.
export function tutorialInteractionAllowed(id:string,held?:Held|null,target?:Held|null){
 if(id==='fuseCover'&&electrical.open)return true
 if(recallTutorialRequired())return ['back','recall','fuseCover','breaker3','place','putAway'].includes(id)
 if(!tutorialActive())return true
 const stage=tutorialStage(),kind=held?.kind??''
 if(id==='back')return true
 if(['trash','trash1','trash2','outdoorTrash'].includes(id))return !!held||stage==='stock'
 if(id==='place'||id==='putAway')return !!held
 if(id.startsWith('loose')){
  if(!target)return false
  const allowed:Partial<Record<typeof stage,string[]>>={
   enter:['shopKey'],furniture:['furniturePackage'],install:['furniturePackage'],stock:['supplyBox','trashBag'],
   bread:['raw','toast','burnt'],plate:['plate'],placePlate:['plate'],
   placeBread:['plate','raw','toast','meal'],meat:['tool','meat'],
   cut:['fresh','sliced','knife'],sauce:['sauce'],top:['tool','meat','sauce','portion','tongs','meal','plate'],
   wrap:['paper','meal','plate'],serve:['meal','plate'],bell:['meal','plate'],wash:['dirtyPlate','plate']
  }
  if(!(allowed[stage]??[]).includes(target.kind))return false
  if(stage==='sauce'&&target.variant!==6)return false
  if(stage==='cut'&&target.kind!=='knife'&&![0,1].includes(target.variant??-1))return false
  return true
 }
 switch(stage){
  case 'enter':return id==='introCase'||id==='introKey'
  case 'power':return id==='fuseCover'||id==='breaker3'
  case 'furniture':return id==='computer'||id==='installFurniture'
  case 'supplies':return id==='computer'
  case 'install':return id==='installFurniture'||id==='computer'
  case 'stock':return /^(cold|drinks|supplyShelf|woodShelf|coldShelf|bread|fresh|sauceRefill|spit|plate$|paper$)/.test(id)
  case 'openShop':return id==='shopSign'
  case 'bread':return /^bread[01]$|^grill/.test(id)
  case 'plate':return id==='plate'||/^sink/.test(id)
  case 'placePlate':return id==='board'
  case 'placeBread':return id==='board'||/^bread[01]$|^grill/.test(id)
  case 'meat':return /^(tool|tool2|toolBoard|toolBoardFar|spit)$/.test(id)
  case 'cut':return /^(fresh|chop|food|knifeRack)/.test(id)
  case 'sauce':return id==='sauceRefill0'||id==='food6'||id==='sauce0'||id==='tool6'
  case 'top':return /^(board|food|sauce|tool|spit)/.test(id)
  case 'wrap':return id==='paper'||id==='board'
  case 'serve':case 'bell':return id==='board'||id==='pass'||stage==='bell'&&id==='bell'
  case 'wash':return id==='tap'||id==='dirtyStack'||id==='plate'||/^sink/.test(id)
 }
 return false
}
