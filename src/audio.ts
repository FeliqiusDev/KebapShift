import * as T from 'three'
import {insideShop} from './world'
import {audioSettings} from './audio-settings'
let ctx:AudioContext,master:GainNode,musicMix:GainNode,gameMix:GainNode,sleepMix:GainNode
let sleeping=false
export function audio(){
 if(ctx)return ctx.resume()
 ctx=new AudioContext();master=ctx.createGain();musicMix=ctx.createGain();gameMix=ctx.createGain();sleepMix=ctx.createGain()
 sleepMix.gain.value=sleeping?0:1
 sleepMix.connect(ctx.destination);gameMix.connect(sleepMix)
 master.gain.value=audioSettings.effectsVolume/100;master.connect(gameMix)
 musicMix.gain.value=audioSettings.musicVolume/100;musicMix.connect(gameMix)
 for(const [x,z,f,v] of [[3,3,63,.055],[-4,0,350,.085],[1,1,118,.016],[0,13,170,.34],[7,-6,580,.13],[-8,4,420,.15]])sound(x,z,f,v,0,f>150)
}
export function fadeSleepAudio(muted:boolean,duration=muted?.65:.95){
 if(sleeping===muted)return
 sleeping=muted
 if(!ctx)return
 const now=ctx.currentTime,gain=sleepMix.gain
 if(typeof gain.cancelAndHoldAtTime==='function')gain.cancelAndHoldAtTime(now)
 else{
  const level=gain.value
  gain.cancelScheduledValues(now)
  gain.setValueAtTime(level,now)
 }
 gain.linearRampToValueAtTime(muted?0:1,now+duration)
}
let noiseBuffer:AudioBuffer|undefined
function noiseBufferSource(){
 if(!noiseBuffer){
  noiseBuffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
  const samples=noiseBuffer.getChannelData(0)
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
 }
 return noiseBuffer
}
function sound(x:number,z:number,f:number,v:number,time:number,noise:boolean){
 if(!ctx)return
 const g=ctx.createGain(),p=ctx.createPanner(),a=ctx.currentTime
 p.setPosition(x,1,z);p.rolloffFactor=.67;p.connect(master);g.connect(p)
 g.gain.value=v
 if(time)g.gain.exponentialRampToValueAtTime(.00001,a+time)
 if(noise){
 const s=ctx.createBufferSource();s.buffer=noiseBufferSource();s.loop=true
 const filter=ctx.createBiquadFilter();filter.frequency.value=f;s.connect(filter);filter.connect(g);s.start();if(time){s.stop(a+time);s.onended=()=>{s.disconnect();filter.disconnect();g.disconnect();p.disconnect()}}
 }else{const s=ctx.createOscillator();s.frequency.value=f;s.connect(g);s.start();if(time){s.stop(a+time);s.onended=()=>{s.disconnect();g.disconnect();p.disconnect()}}}
}
export function slide(x:number,z:number,hatch:boolean){sound(x,z,hatch?2800:470,.32,.64,true);sound(x,z,hatch?590:110,.06,hatch?.12:.29,false)}
export function tapTurn(opening:boolean,x:number,z:number){
 sound(x,z,opening?1450:1050,.085,.19,true)
 sound(x,z,opening?330:245,.05,.10,false)
}
type WaterLoop={source:AudioBufferSourceNode,filter:BiquadFilterNode,gain:GainNode,panner:PannerNode}
let waterLoop:WaterLoop|null=null
export function waterFlowing(active:boolean,x:number,z:number){
 if(!ctx)return
 if(active){
  if(waterLoop)return
  const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),panner=ctx.createPanner(),now=ctx.currentTime
  source.buffer=noiseBufferSource();source.loop=true
  filter.type='lowpass';filter.frequency.value=2050;filter.Q.value=.55
  panner.setPosition(x,1,z);panner.rolloffFactor=.67
  gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.075,now+.18)
  source.connect(filter);filter.connect(gain);gain.connect(panner);panner.connect(master)
  source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();panner.disconnect()}
  source.start();waterLoop={source,filter,gain,panner}
  return
 }
 const current=waterLoop
 if(!current)return
 waterLoop=null
 const now=ctx.currentTime
 current.gain.gain.cancelScheduledValues(now);current.gain.gain.setTargetAtTime(.0001,now,.035)
 current.source.stop(now+.16)
}
let last=0
export function listen(x:number,z:number,yaw:number,phase:number|undefined,volume:number){
 if(!ctx)return
 gameMix.gain.value=volume
 master.gain.value=audioSettings.effectsVolume/100
 musicMix.gain.value=audioSettings.musicVolume/100
 listenerX=x;listenerZ=z
 ctx.listener.setPosition(x,1.5,z);ctx.listener.setOrientation(-Math.sin(yaw),0,-Math.cos(yaw),0,1,0)
 if(phase!==undefined&&phase-last>2*Math.PI){last=phase;sound(x,z,insideShop(x,z)?1850:700,.145,.16,true);sound(x,z,85,.045,.13,false)}
}
// One full rotation of the spray jets, with a low pump rumble beneath the water.
let washBuffer:AudioBuffer|undefined
function washSound(){
 if(washBuffer)return washBuffer
 const rate=ctx.sampleRate
 washBuffer=ctx.createBuffer(1,rate*6,rate)
 const samples=washBuffer.getChannelData(0)
 let body=0,spray=0,splash=0
 for(let i=0;i<samples.length;i++){
  const t=i/rate,phase=2*Math.PI*t,noise=Math.random()*2-1
  const sweep=.5+.5*Math.sin(phase*2/3+.6*Math.sin(phase/2))
  body+=.035*(noise-body)
  spray+=(.09+.18*sweep)*(noise-spray)
  splash*=.9992
  if(Math.random()<14/rate)splash=Math.random()*.24
  const pump=.065*Math.sin(phase*58)+.028*Math.sin(phase*116)
  samples[i]=pump+body*.5+(spray-body)*(.18+.42*sweep+splash)
 }
 return washBuffer
}
type WasherSound='off'|'washing'|'finished'
let washerSound:WasherSound='off'
let washerTrack:Promise<AudioBuffer>|undefined
let washerVoice:{source:AudioBufferSourceNode,gain:GainNode}|undefined
function machineLoop(buffer:AudioBuffer,volume:number,x=-.76,y=.7,z=4.33){
 const source=ctx.createBufferSource(),gain=ctx.createGain(),position=ctx.createPanner()
 position.setPosition(x,y,z);position.rolloffFactor=.67
 source.buffer=buffer;source.loop=true
 gain.gain.value=0;gain.gain.linearRampToValueAtTime(volume,ctx.currentTime+.12)
 source.connect(gain).connect(position).connect(master)
 source.onended=()=>{source.disconnect();gain.disconnect();position.disconnect()}
 source.start()
 return {source,gain}
}
function stopMachine({source,gain}:ReturnType<typeof machineLoop>){
 const now=ctx.currentTime,level=gain.gain.value
 gain.gain.cancelScheduledValues(now)
 gain.gain.setValueAtTime(level,now)
 gain.gain.linearRampToValueAtTime(0,now+.04)
 source.stop(now+.04)
}
let mixerTrack:Promise<AudioBuffer>|undefined
let mixerVoice:ReturnType<typeof machineLoop>|undefined
let motorOn=false
export function mixerAudio(active:boolean){
 if(!ctx||active===motorOn)return
 motorOn=active
 if(!active){
  if(mixerVoice)stopMachine(mixerVoice)
  mixerVoice=undefined
  return
 }
 mixerTrack??=loadAudio('mixerTrack','mixer.mp3')
 mixerTrack.then(buffer=>{
  if(motorOn&&!mixerVoice)mixerVoice=machineLoop(buffer,.29,.928,1.24,2.97)
 }).catch(error=>{mixerTrack=undefined;console.warn(error)})
}
export function dishwasherAudio(next:WasherSound){
 if(!ctx||next===washerSound)return
 washerSound=next
 if(washerVoice){
  stopMachine(washerVoice)
  washerVoice=undefined
 }
 if(next==='off')return
 if(next==='washing')washerVoice=machineLoop(washSound(),.36)
 // Decode during washing so the completion signal can start immediately.
 washerTrack??=loadAudio('dishwasherTrack','dishwasher-finished.mp3')
 const track=washerTrack
 track.then(buffer=>{
  if(next==='finished'&&washerSound==='finished'&&!washerVoice)washerVoice=machineLoop(buffer,.42)
 }).catch(error=>{
  if(washerTrack===track){washerTrack=undefined;console.warn(error)}
 })
}
async function loadAudio(id:string,file:string){
 const embedded=document.getElementById(id)?.textContent
 const response=await fetch(embedded||'./audio/'+file)
 if(!response.ok)throw Error('Audio unavailable: '+file)
 return ctx.decodeAudioData(await response.arrayBuffer())
}
let radioBuffer:Promise<AudioBuffer>|undefined
export async function playRadioTrack(x:number,y:number,z:number,isCurrent:()=>boolean){
 await audio()
 if(!isCurrent())return
 radioBuffer??=loadAudio('radioTrack','kitchen-jazz.wav').catch(error=>{radioBuffer=undefined;throw error})
 const buffer=await radioBuffer
 if(!isCurrent())return
 const source=ctx.createBufferSource(),speaker=ctx.createBiquadFilter(),meter=ctx.createAnalyser(),panner=ctx.createPanner()
 source.buffer=buffer;source.loop=true
 speaker.type='lowpass';speaker.frequency.value=4200
 meter.fftSize=256
 const signal=new Uint8Array(meter.fftSize)
 panner.setPosition(x,y,z);panner.refDistance=1.6;panner.rolloffFactor=1.25
 const volume=ctx.createGain();volume.gain.value=.62
 source.connect(speaker).connect(meter).connect(panner).connect(volume).connect(musicMix)
 source.onended=()=>{source.disconnect();speaker.disconnect();meter.disconnect();panner.disconnect();volume.disconnect()}
 source.start()
 return {
  stop:()=>source.stop(),
  energy(){
   meter.getByteTimeDomainData(signal)
   let energy=0
   for(const sample of signal)energy+=(sample-128)**2
   return Math.sqrt(energy/signal.length)/128
  }
 }
}
export function registerSound(){
 sound(5.15,.18,880,.09,.18,false)
 sound(5.15,.18,1320,.06,.36,false)
}
export function rewardPing(xp:boolean,variation:number){
 if(!ctx||ctx.state!=='running')return
 const now=ctx.currentTime
 const frequency=(xp?1120:820)+(variation%7)*43
 for(const [ratio,volume,length] of [[1,.045,.1],[xp?2.04:2.63,.023,.042]]){
  const tone=ctx.createOscillator(),gain=ctx.createGain()
  tone.type='sine'
  tone.frequency.setValueAtTime(frequency*ratio,now)
  tone.frequency.exponentialRampToValueAtTime(frequency*ratio*.94,now+length)
  gain.gain.setValueAtTime(.0001,now)
  gain.gain.exponentialRampToValueAtTime(volume,now+.004)
  gain.gain.exponentialRampToValueAtTime(.0001,now+length)
  tone.connect(gain);gain.connect(master)
  tone.onended=()=>{tone.disconnect();gain.disconnect()}
  tone.start(now);tone.stop(now+length)
 }
}
export function recipeUnlockChime(){
 if(!ctx||ctx.state!=='running')return
 const now=ctx.currentTime
 for(const [index,frequency] of [784,988,1175].entries()){
  const oscillator=ctx.createOscillator(),gain=ctx.createGain(),start=now+index*.085
  oscillator.type='square';oscillator.frequency.setValueAtTime(frequency,start)
  gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(.025,start+.008);gain.gain.exponentialRampToValueAtTime(.0001,start+.16)
  oscillator.connect(gain);gain.connect(master);oscillator.onended=()=>{oscillator.disconnect();gain.disconnect()};oscillator.start(start);oscillator.stop(start+.17)
 }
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
export function spatulaContactSound(x:number,z:number){
 sound(x,z,245,.095,.075,false)
 sound(x,z,1850,.075,.058,true)
}
let hornWave:PeriodicWave|undefined
export function truckHorn(){
 if(!ctx)return
 hornWave??=ctx.createPeriodicWave(new Float32Array(9),new Float32Array([0,1,.62,.43,.21,.16,.08,.05,.025]))
 const position=ctx.createPanner()
 position.setPosition(.2,1,13.1)
 position.rolloffFactor=.67
 position.connect(master)
 let remaining=2
 for(const [hz,delay,level] of [[400,0,.39],[500,.008,.31]]){
  const tone=ctx.createOscillator(),gain=ctx.createGain(),start=ctx.currentTime+delay
  tone.setPeriodicWave(hornWave)
  tone.frequency.setValueAtTime(hz*.975,start)
  tone.frequency.exponentialRampToValueAtTime(hz,start+.018)
  tone.frequency.linearRampToValueAtTime(hz*.994,start+.17)
  gain.gain.setValueAtTime(0,start)
  gain.gain.linearRampToValueAtTime(level,start+.009)
  gain.gain.linearRampToValueAtTime(level*.84,start+.113)
  gain.gain.exponentialRampToValueAtTime(.0001,start+.18)
  tone.connect(gain);gain.connect(position)
  tone.onended=()=>{
   tone.disconnect();gain.disconnect()
   if(--remaining===0)position.disconnect()
  }
  tone.start(start);tone.stop(start+.181)
 }
}
export function cartonSound(x:number,z:number,opened:boolean){
 sound(x,z,opened?840:390,.16,.22,true)
 sound(x,z,opened?145:89,.035,.10,false)
}
export function truckImpact(x:number,z:number){
 sound(x,z,68,.49,.28,false)
 sound(x,z,310,.65,.25,true)
 sound(x,z,2600,.24,.14,true)
 sound(x,z,790,.17,.48,true)
}
export function grillClick(x:number,closing:boolean){
 sound(x,3,closing?138:188,closing?.075:.055,.13,false)
 sound(x,3,closing?1450:1050,closing?.075:.052,.105,true)
}
export function toastReady(x:number){sound(x,3,740,.045,.20,false);sound(x,3,1110,.022,.27,false)}
type GrillLoop={source:AudioBufferSourceNode,high: BiquadFilterNode,low:BiquadFilterNode,gain:GainNode,panner:PannerNode,lfo:OscillatorNode,mod:GainNode}
const grillLoops:(GrillLoop|null)[]=[]
function stopGrillLoop(index:number){
 const current=grillLoops[index]
 if(!current||!ctx)return
 grillLoops[index]=null
 const now=ctx.currentTime
 current.gain.gain.cancelScheduledValues(now)
 current.gain.gain.setTargetAtTime(.0001,now,.045)
 current.mod.gain.setTargetAtTime(.0001,now,.025)
 current.source.stop(now+.19);current.lfo.stop(now+.19)
}
// Short pressure bursts over a steady hiss. Render once per basket, off the frame loop.
const oilBuffers:AudioBuffer[]=[]
function oilSound(index:number){
 if(oilBuffers[index])return oilBuffers[index]
 const rate=ctx!.sampleRate
 const buffer=ctx!.createBuffer(1,rate*6,rate)
 const data=buffer.getChannelData(0)
 // Vary the hiss in short irregular waves with a seamless loop boundary.
 const levels=Array.from({length:72},()=>.28+Math.random()**2*.88)
 for(let i=0;i<data.length;i++){
  const phase=i/data.length*levels.length
  const k=Math.floor(phase)
  const strength=levels[k]+(levels[(k+1)%levels.length]-levels[k])*(phase-k)
  data[i]=(Math.random()-.5)*strength
 }
 for(let i=0;i<2200;i++){
  const start=Math.floor(Math.random()*data.length)
  const size=Math.random()**3
  const length=Math.floor(rate*(.0015+.018*size))
  const pitch=(1300+Math.random()*4900)/rate
  for(let n=0;n<length;n++){
   const t=n/length
   const crackle=Math.sin(2*Math.PI*pitch*n*(1-.18*t))+Math.random()-.5
   data[(start+n)%data.length]+=crackle*(.13+.59*size)*Math.exp(-6*t)*Math.min(1,n/6)
  }
 }
 oilBuffers[index]=buffer
 return buffer
}
export function oilDrop(x:number){
 sound(x,3.10,4800,.032,.066,true)
}
function startGrillLoop(index:number,x:number){
 if(!ctx||grillLoops[index])return
 const source=ctx.createBufferSource(),high=ctx.createBiquadFilter(),low=ctx.createBiquadFilter()
 const gain=ctx.createGain(),panner=ctx.createPanner(),lfo=ctx.createOscillator(),mod=ctx.createGain(),now=ctx.currentTime
 const oil=index>=2
 source.buffer=oil?oilSound(index-2):noiseBufferSource();source.loop=true
 high.type='highpass';high.frequency.value=oil?450:310;high.Q.value=.55
 low.type='lowpass';low.frequency.value=oil?7800:3400;low.Q.value=.48
 panner.setPosition(x,1,3);panner.rolloffFactor=.67
 gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(oil?.086:.037,now+(oil?.09:.32))
 lfo.frequency.value=oil?.73+.17*index:1.35;mod.gain.value=oil?.004:.006
 if(oil)gain.gain.setTargetAtTime(.059,now+.21,1.3)
 source.connect(high);high.connect(low);low.connect(gain);gain.connect(panner);panner.connect(master)
 lfo.connect(mod);mod.connect(gain.gain)
 source.start();lfo.start()
 source.onended=()=>{source.disconnect();high.disconnect();low.disconnect();gain.disconnect();panner.disconnect();lfo.disconnect();mod.disconnect()}
 grillLoops[index]={source,high,low,gain,panner,lfo,mod}
}
export function kitchenAmbience(heating:readonly (number|undefined)[]){
 if(!ctx)return
 heating.forEach((x,i)=>{
  if(x===undefined)stopGrillLoop(i)
  else startGrillLoop(i,x)
 })
}

// Preserve a repeating six-cylinder pulse pattern across the loop boundary.
let dieselLoop:AudioBuffer|undefined
function dieselSample(){
 const buffer=ctx.createBuffer(1,Math.round(ctx.sampleRate*72/34),ctx.sampleRate)
 const data=buffer.getChannelData(0),accent=[1,.92,1.02,.96,.91,.98]
 let low=0,body=0,peak=0,total=0
 const fade=ctx.sampleRate*.018
 for(let i=0;i<data.length;i++){
  const cycle=i/data.length*72,index=Math.floor(cycle),t=(cycle-index)/34
  const noise=Math.random()*2-1
  low+=.035*(noise-low);body+=.19*(noise-body)
  const seam=Math.min(1,i/fade,(data.length-1-i)/fade)
  const combustion=Math.exp(-t*95)*Math.sin(t*2*Math.PI*115)*.40
  const clatter=Math.exp(-t*240)*(Math.sin(t*2*Math.PI*740)*.045+body*.12)*seam
  const exhaust=.22*Math.sin(2*Math.PI*cycle)+.075*Math.sin(4*Math.PI*cycle+.24)
  const crank=.09*Math.sin(2*Math.PI*cycle/3)
  const sample=Math.tanh((combustion+clatter)*accent[index%6]+exhaust+crank+low*.30*seam)
  data[i]=sample;total+=sample
 }
 const mean=total/data.length
 for(let i=0;i<data.length;i++){data[i]-=mean;peak=Math.max(peak,Math.abs(data[i]))}
 const gain=peak>.0001?.78/peak:1
 for(let i=0;i<data.length;i++)data[i]*=gain
 return buffer
}
let motorFilter:BiquadFilterNode,lastMotorTime=0
let gear=0,shiftAt=-1,lastSpeed=0
const ratios=[0,3.2,6.1,8.4]
let motor:AudioBufferSourceNode|undefined,motorVolume:GainNode,motorLocation:PannerNode
export function truckAudio(x:number,z:number,running:boolean,speed:number,beep=false,hiss=false,rearX=x,rearZ=z,restart=-1){
 if(!ctx)return
 if(hiss)sound(x,z,3100,.52,.78,true)
 if(beep){
  const tone=ctx.createOscillator(),gain=ctx.createGain(),source=ctx.createPanner()
  const now=ctx.currentTime
  source.setPosition(rearX,1.1,rearZ);source.rolloffFactor=.67
  tone.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(4),new Float32Array([0,1,.14,.08])))
  tone.frequency.setValueAtTime(1030,now)
  tone.frequency.exponentialRampToValueAtTime(1050,now+.012)
  gain.gain.setValueAtTime(0,now)
  gain.gain.linearRampToValueAtTime(.32,now+.009)
  gain.gain.setValueAtTime(.30,now+.48)
  gain.gain.linearRampToValueAtTime(0,now+.50)
  tone.connect(gain);gain.connect(source);source.connect(master)
  tone.onended=()=>{tone.disconnect();gain.disconnect();source.disconnect()}
  tone.start(now);tone.stop(now+.51)
 }
 if(!running){
  if(motor){
   motorVolume.gain.setTargetAtTime(0,ctx.currentTime,.046)
   motor.stop(ctx.currentTime+.24)
   motor=undefined
  }
  return
 }
 if(!motor){
  motor=ctx.createBufferSource()
  motor.buffer=dieselLoop??=dieselSample()
  motor.loop=true
  gear=0;lastSpeed=0;shiftAt=-1
  motorVolume=ctx.createGain();motorVolume.gain.value=0
  motorLocation=ctx.createPanner();motorLocation.rolloffFactor=.45
  motorFilter=ctx.createBiquadFilter();motorFilter.type='lowpass';motorFilter.frequency.value=1050;motorFilter.Q.value=.55
  motor.connect(motorFilter).connect(motorVolume).connect(motorLocation).connect(master)
  lastMotorTime=ctx.currentTime
  const location=motorLocation,gain=motorVolume,filter=motorFilter
  motor.onended=()=>{location.disconnect();gain.disconnect();filter.disconnect()}
  motor.start()
 }
 motorLocation.setPosition(2*x-rearX,.78,2*z-rearZ)
 const now=ctx.currentTime
 const delta=T.MathUtils.clamp(now-lastMotorTime,1/240,.2);lastMotorTime=now
 speed=Math.abs(speed)
 let rate=1,volume=.32,load=0
 if(restart>=0){
  // First crank catches briefly, stalls, then the second crank settles to idle.
  const keys=[[0,.38,0],[.12,.43,.22],[.36,1.08,.38],[.62,.35,0],[.94,.35,0],[1,.42,.22],[1.32,.52,.25],[1.48,1.25,.42],[1.98,1,.32]]
  for(let i=1;i<keys.length;i++){
   const [a,r,v]=keys[i-1],[b,end,level]=keys[i]
   if(restart>b)continue
   const t=Math.min(1,Math.max(0,(restart-a)/(b-a)))
   rate=r+(end-r)*t;volume=v+(level-v)*t
   break
  }
 }else{
  if(gear>0&&speed<ratios[gear]-.85)gear--
  if(gear<ratios.length-1&&speed>=ratios[gear+1]&&now-shiftAt>.5){
   gear++;shiftAt=now
  }
  load=T.MathUtils.clamp((speed-lastSpeed)/delta/2.5,0,1)
  const shift=Math.max(0,1-(now-shiftAt)/.32)
  const bottom=ratios[gear],top=ratios[gear+1]??12
  const revs=T.MathUtils.clamp((speed-bottom)/(top-bottom),0,1)
  rate=(gear===0?.92:1)+revs*.72+load*.08-shift*.06
  volume=(.32+Math.min(speed,12)*.012+load*.07)*(1-.22*shift)
  lastSpeed=speed
 }
 motor.playbackRate.setTargetAtTime(T.MathUtils.clamp(rate,.25,1.95),now,.12)
 motorFilter.frequency.setTargetAtTime(900+load*400+Math.min(speed,12)*35,now,.16)
 motorVolume.gain.setTargetAtTime(volume,now,.09)
}

let listenerX=0,listenerZ=0
function roadVoice(){
 const noise=ctx.createBufferSource(),low=ctx.createBiquadFilter(),tires=ctx.createBiquadFilter()
 const level=ctx.createGain(),position=ctx.createPanner()
 noise.buffer=noiseBufferSource();noise.loop=true
 low.type='highpass';low.frequency.value=80
 tires.type='lowpass';tires.Q.value=.45
 level.gain.value=0
 position.rolloffFactor=0
 noise.connect(low).connect(tires).connect(level).connect(position).connect(master)
 noise.start(0,Math.random()*2)
 return {noise,tires,level,position}
}
const roadVoices:ReturnType<typeof roadVoice>[]=[]
export function passBy(index:number,x:number,z:number,velocity:number){
 if(!ctx)return
 const dx=x-listenerX,dz=z-listenerZ,distance=Math.hypot(dx,dz,1)
 const speed=Math.abs(velocity)
 const volume=speed*.022*(1-T.MathUtils.smoothstep(distance,6,31))/(1+.035*distance*distance)
 const now=ctx.currentTime
 if(!volume){
  const voice=roadVoices[index]
  if(voice){
   voice.level.gain.setTargetAtTime(0,now,.04)
   voice.noise.stop(now+.24)
   voice.noise.onended=()=>voice.position.disconnect()
   delete roadVoices[index]
  }
  return
 }
 const {noise,tires,level,position}=roadVoices[index]??=roadVoice()
 const doppler=343/(343+velocity*dx/distance)
 position.setPosition(x,.28,z)
 noise.playbackRate.setTargetAtTime(doppler*speed/9,now,.04)
 tires.frequency.setTargetAtTime((insideShop(listenerX,listenerZ)?720:2200)*doppler,now,.06)
 level.gain.setTargetAtTime(volume,now,.055)
}
