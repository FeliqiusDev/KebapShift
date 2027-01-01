import {readPreference,rememberPreference} from './preferences'

type GameSettings={
 options:Record<string,number>
 language:'de'|'en'
 streamerMode:boolean
 orderArrows:boolean
}

const key='kebap.game-settings'
export const savedGameSettings=readPreference<Partial<GameSettings>>(key)
export const rememberGameSettings=(settings:GameSettings)=>rememberPreference(key,settings)

let arrowsEnabled=(savedGameSettings?.orderArrows??readPreference<{enabled:boolean}>('kebap.order-arrows')?.enabled)===true
export const orderArrowsEnabled=()=>arrowsEnabled
export function setOrderArrowsEnabled(enabled:boolean){arrowsEnabled=enabled}
