import {readPreference,rememberPreference} from './preferences'
import {recordAction} from './server-game'

const key='kebap.streamer-mode'
let enabled=readPreference<boolean>(key)===true

export const streamerModeEnabled=()=>enabled
export function setStreamerMode(next:boolean){
 if(enabled===next)return
 enabled=next
 rememberPreference(key,next)
 recordAction({type:'streamer',enabled:next})
 document.dispatchEvent(new Event('streamer-mode-change'))
}
export function syncStreamerMode(){recordAction({type:'streamer',enabled})}