import {fileURLToPath} from 'node:url'
import {defineConfig} from 'vite'

export default defineConfig(({command,mode})=>{
 const developer=command==='serve'||mode==='developer'
 return {
  // Keep runtime secrets out of both browser builds, even if named VITE_*.
  envPrefix:[],
  define:{__DEVELOPER_BUILD__:JSON.stringify(developer)},
  resolve:{alias:developer?[]:[{
   find:/^\.\/(?:yard-regular|guest-oil)$/,
   replacement:fileURLToPath(new URL('./src/public-build-effects.ts',import.meta.url))
  }]}
 }
})
