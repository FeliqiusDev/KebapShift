export const isOfficialHost=(hostname:string)=>hostname==='kebap-shift.de'||hostname==='www.kebap-shift.de'
export const isLocalDeveloperHost=(hostname:string)=>['localhost','127.0.0.1','[::1]'].includes(hostname)
