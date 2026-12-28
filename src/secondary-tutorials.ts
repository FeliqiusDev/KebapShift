type SecondaryState={closingPending:boolean;closingSeen:boolean;recallPending:boolean;recallSeen:boolean}
let state:SecondaryState={closingPending:false,closingSeen:false,recallPending:false,recallSeen:false}
export const secondarySnapshot=()=>({...state})
export const secondaryHasState=()=>Object.values(state).some(Boolean)
export function restoreSecondaryTutorials(saved?:SecondaryState){
 state={closingPending:!!saved?.closingPending,closingSeen:!!saved?.closingSeen,recallPending:!!saved?.recallPending,recallSeen:!!saved?.recallSeen}
}
export function requestClosingTutorial(){if(!state.closingSeen)state.closingPending=true}
export function finishClosingTutorial(){if(state.closingPending){state.closingPending=false;state.closingSeen=true}}
export function requestRecallTutorial(){if(!state.recallSeen)state.recallPending=true}
export function finishRecallTutorial(){if(state.recallPending){state.recallPending=false;state.recallSeen=true}}
export const recallTutorialRequired=()=>state.recallPending
export const closingTutorialPending=()=>state.closingPending
