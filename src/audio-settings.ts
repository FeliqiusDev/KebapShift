const key='kebap-audio-mix'
export const audioSettings={effectsVolume:100,musicVolume:65}
export type AudioSetting=keyof typeof audioSettings

try{
 const saved=JSON.parse(localStorage.getItem(key)??'{}')
 for(const name of ['effectsVolume','musicVolume'] as const){
  if(typeof saved?.[name]==='number'&&Number.isFinite(saved[name]))audioSettings[name]=Math.max(0,Math.min(100,saved[name]))
 }
}catch{}

export function setAudioSetting(name:AudioSetting,value:number){
 audioSettings[name]=Math.max(0,Math.min(100,value))
 try{localStorage.setItem(key,JSON.stringify(audioSettings))}catch{}
}
