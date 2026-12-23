import {insideShop} from './world'
let ctx:AudioContext,master:GainNode
export function audio(){
 if(ctx)return ctx.resume()
 ctx=new AudioContext();master=ctx.createGain();master.connect(ctx.destination)
 for(const [x,z,f,v] of [[3,3,63,.055],[-4,0,350,.085],[1,1,118,.016],[0,13,170,.34],[7,-6,580,.13],[-8,4,420,.15]])sound(x,z,f,v,0,f>150)
}
let noiseBuffer:AudioBuffer|undefined
function sound(x:number,z:number,f:number,v:number,time:number,noise:boolean){
 if(!ctx)return
 const g=ctx.createGain(),p=ctx.createPanner(),a=ctx.currentTime
 p.setPosition(x,1,z);p.rolloffFactor=.67;p.connect(master);g.connect(p)
 g.gain.value=v
 if(time)g.gain.exponentialRampToValueAtTime(.00001,a+time)
 if(noise){
 const s=ctx.createBufferSource()
 if(!noiseBuffer){
  noiseBuffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
  const samples=noiseBuffer.getChannelData(0)
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
 }
 s.buffer=noiseBuffer;s.loop=true;const filter=ctx.createBiquadFilter();filter.frequency.value=f;s.connect(filter);filter.connect(g);s.start();if(time){s.stop(a+time);s.onended=()=>{s.disconnect();filter.disconnect();g.disconnect();p.disconnect()}}
 }else{const s=ctx.createOscillator();s.frequency.value=f;s.connect(g);s.start();if(time){s.stop(a+time);s.onended=()=>{s.disconnect();g.disconnect();p.disconnect()}}}
}
export function slide(x:number,z:number,hatch:boolean){sound(x,z,hatch?2800:470,.32,.64,true);sound(x,z,hatch?590:110,.06,hatch?.12:.29,false)}
let last=0
export function listen(x:number,z:number,yaw:number,phase:number,volume:number){
 if(!ctx)return
 master.gain.value=volume
 ctx.listener.setPosition(x,1.5,z);ctx.listener.setOrientation(-Math.sin(yaw),0,-Math.cos(yaw),0,1,0)
 if(phase-last>Math.PI){last=phase;sound(x,z,insideShop(x,z)?1850:700,.29,.16,true);sound(x,z,85,.09,.13,false)}
}
export function registerSound(){
 sound(5.15,.18,880,.09,.18,false)
 sound(5.15,.18,1320,.06,.36,false)
}
export function entryChime(){
 sound(4.75,-8,1175,.48,.52,false);sound(4.75,-8,1568,.24,.8,false)
}
export function bellSound(){
 sound(4.34,.35,1780,.12,.65,false)
 sound(4.34,.35,2670,.045,.36,false)
 sound(4.34,.35,170,.08,.08,false)
}
export function recallSound(){
 sound(5.41,6.85,155,.10,.08,false)
 sound(5.41,6.85,2100,.07,.07,true)
 sound(5.41,6.85,740,.065,.22,false)
 sound(5.41,6.85,1110,.045,.30,false)
}
export function angrySound(){
 sound(3.55,-.79,137,.16,.48,false)
 sound(3.55,-.79,151,.12,.43,false)
 sound(3.55,-.79,530,.12,.33,true)
}
export function transformSound(x:number,z:number){
 sound(x,z,850,.15,.13,true)
 sound(x,z,240,.12,.19,false)
 sound(x,z,660,.08,.23,false)
}
export function truckHorn(){
 sound(.2,13.1,225,.37,.22,false)
 sound(-4,9,290,.24,.22,false)
}
export function cartonSound(x:number,z:number,opened:boolean){
 sound(x,z,opened?840:390,.16,.22,true)
 sound(x,z,opened?145:89,.035,.10,false)
}
export function grillClick(x:number){sound(x,3,155,.085,.15,false);sound(x,3,1030,.13,.18,true)}
export function toastReady(x:number){sound(x,3,725,.11,.21,false);sound(x,3,1450,.035,.32,false)}
let washNext=0
const grillNext=[0,0]
export function kitchenAmbience(wash:boolean,heating:readonly (number|undefined)[]){
 if(!ctx)return
 const now=ctx.currentTime
 if(!wash)washNext=0
 else if(now>=washNext){washNext=now+.16;sound(.51,4,2700,.11,.33,true)}
 heating.forEach((x,i)=>{
  if(x===undefined){grillNext[i]=0;return}
  if(!grillNext[i])sound(x,2.75,1680,.17,.19,true)
  if(now<grillNext[i])return
  grillNext[i]=now+.10+Math.random()*.05
  sound(x,2.75,2900+Math.random()*1600,.072+Math.random()*.035,.16,true)
 })
}
