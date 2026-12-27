type NpcBody={x:number,z:number,radius:number}
type NpcSource=()=>NpcBody|null
const sources=new Set<NpcSource>()
export function registerNpcBody(source:NpcSource){sources.add(source);return ()=>sources.delete(source)}
export function npcBodies(){
 const bodies:NpcBody[]=[]
 for(const source of sources){const body=source();if(body)bodies.push(body)}
 return bodies
}
