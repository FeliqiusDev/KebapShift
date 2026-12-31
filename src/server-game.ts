import type {generateOrders,FurnitureId,ProductId} from './rules'

export type GameAction=
 | {type:'returnCargo'|'collectCargo',id:ProductId|FurnitureId}
 | {type:'claim'|'key'|'unlock'|'wash'|'sleep'}
 | {type:'furniture'|'install',id:FurnitureId}
 | {type:'supplies',ids:ProductId[]}
 | {type:'outfit',id:number}
 | {type:'streamer',enabled:boolean}
 | {type:'language',language:'en'|'de'}
 | {type:'vipArrival',index:number}
 | {type:'levelBoost'}
 | {type:'cancel'|'expire',index:number}
 | {type:'serve'|'pickup',fries?:'side'|'only',index:number,contents:number[],ayran:boolean,water?:boolean,cola?:boolean,wrapped:boolean,durum?:boolean,timeLeft?:number,vip?:boolean}

type Recipes=ReturnType<typeof generateOrders>
type Run={id:string,revision:number,recipes:Recipes,seed?:number}
let run:Run|undefined,actions:GameAction[]=[]
let session=0
let pending:{id:string,revision:number,actions:GameAction[],state:unknown}|undefined

class GameRequestError extends Error{constructor(public status:number,message:string){super(message)}}
export async function gameRequest<T>(path:string,data:unknown):Promise<T>{
 if(location.protocol==='file:')throw Error('Speichern und Laden sind auf der Online-Version verfügbar.')
 let response:Response
 try{response=await fetch('/api/game/'+path,{method:'POST',credentials:'same-origin',cache:'no-store',
  headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:path.startsWith('room-')?AbortSignal.timeout(6000):undefined})}catch{throw Error('Spielserver nicht verfügbar.')}
 let result
 try{result=await response.json()}catch{throw Error('Spielserver nicht verfügbar.')}
 if(!response.ok)throw new GameRequestError(response.status,typeof result.error==='string'?result.error:'Spielserver nicht verfügbar.')
 return result as T
}
export function clearServerGame(){session++;run=undefined;actions=[];pending=undefined}
export async function startServerGame(){
 clearServerGame()
 const version=session
 const next=await gameRequest<Run>('start',{days:true,privateCodes:true})
 if(version!==session)throw Error('Spiel wurde gewechselt.')
 run=next
 return {recipes:next.recipes,seed:next.seed}
}
export const serverRunId=()=>run?.id
export const hasCurrentSave=()=>!!run&&run.revision>0
export function recordAction(action:GameAction){if(run)actions.push(action)}
export async function storeServerGame(state:unknown){
 if(!run)throw Error(location.protocol==='file:'?'Speichern und Laden sind auf der Online-Version verfügbar.':'Spielserver nicht verfügbar.')
 const current=run
 let actionCount=actions.length
 if(pending){
  const previous=pending
  let receipt:{revision:number}
  try{receipt=await gameRequest('save',previous)}catch(error){if(error instanceof GameRequestError&&error.status<500&&error.status!==429)pending=undefined;throw error}
  if(run!==current)throw Error('Spiel wurde gewechselt.')
  current.revision=receipt.revision;actions.splice(0,previous.actions.length);actionCount-=previous.actions.length;pending=undefined
 }
 const request={id:current.id,revision:current.revision,actions:actions.slice(0,actionCount),state}
 pending=request
 try{
  const result=await gameRequest<{revision:number}>('save',request)
  if(run!==current)throw Error('Spiel wurde gewechselt.')
  current.revision=result.revision;actions.splice(0,request.actions.length);pending=undefined
 }catch(error){if(error instanceof GameRequestError&&error.status<500&&error.status!==429)pending=undefined;throw error}
}
export async function revealSaveCode(){
 const current=run
 if(!current||current.revision===0)throw Error('Spielstand nicht gefunden.')
 const result=await gameRequest<{code:string}>('save-code',{id:current.id,revision:current.revision})
 if(run!==current)throw Error('Spiel wurde gewechselt.')
 return result.code
}
export async function fetchServerGame<T>(code:string){
 const result=await gameRequest<Run&{state:T}>('load',{code,privateCodes:true})
 return {state:result.state,activate:()=>{clearServerGame();run=result}}
}
