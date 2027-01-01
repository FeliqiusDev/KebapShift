import {readPreference} from './preferences'
import {savedGameSettings} from './game-settings'
import {recordAction} from './server-game'
import {currentLanguage} from './i18n'

const key='kebap.streamer-mode'
let enabled=(savedGameSettings?.streamerMode??readPreference<boolean>(key))===true

export const streamerModeEnabled=()=>enabled
export function setStreamerMode(next:boolean){
 if(enabled===next)return
 enabled=next
 recordAction({type:'streamer',enabled:next})
 document.dispatchEvent(new Event('streamer-mode-change'))
}
export function syncStreamerMode(){recordAction({type:'streamer',enabled});recordAction({type:'language',language:currentLanguage()})}
document.addEventListener('language-change',()=>recordAction({type:'language',language:currentLanguage()}))
