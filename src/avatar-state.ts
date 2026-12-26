import {baseLook,isLook,outfitAvailable,outfitPrice,type AvatarSave,type Look} from './avatar-catalog'
import {readPreference,rememberPreference} from './preferences'

const key='kebap.look.1'
const stored=readPreference<unknown>(key)
export let rememberAvatar=isLook(stored)
const freeLook=(value:Look):Look=>({...value,outfit:value.outfit<4?value.outfit:0})
export let look=isLook(stored)?freeLook(stored):{...baseLook}
export let ownedOutfits:number[]=[]
let defaultLook=freeLook(look)

export function selectLook(next:Look){
 look=next
 defaultLook={...look,outfit:look.outfit<4?look.outfit:defaultLook.outfit}
 if(rememberAvatar)rememberPreference(key,defaultLook)
}
export function setRememberAvatar(remember:boolean){
 rememberAvatar=remember
 rememberPreference(key,remember?defaultLook:undefined)
}
export const avatarSnapshot=():AvatarSave=>({look,owned:[...ownedOutfits]})
export function restoreAvatar(state?:AvatarSave,tutorialDone=false,day=1){
 ownedOutfits=Array.isArray(state?.owned)?state.owned.filter(id=>outfitPrice(id)!==undefined):[]
 look=isLook(state?.look)?state.look:defaultLook
 if(!outfitAvailable(look.outfit,ownedOutfits,tutorialDone,day))look=freeLook(look)
}
