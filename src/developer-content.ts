import {isLocalDeveloperHost,isOfficialHost} from './developer-host'

declare const __DEVELOPER_BUILD__:boolean

// Source-based browser tests run without Vite's build flag.
export const developerContent=typeof __DEVELOPER_BUILD__==='undefined'
 ?location.protocol==='file:'||isLocalDeveloperHost(location.hostname)
 :__DEVELOPER_BUILD__&&!isOfficialHost(location.hostname)
