import * as T from 'three'
import {box as b,canvas,cyl,group,scene} from './art'
import {playRadioTrack} from './audio'
import {mains} from './electricity'

const radio=new T.Group()
const speaker=new T.Group()
const lamp=new T.Mesh(new T.BoxGeometry(.032,.016,.009),new T.MeshBasicMaterial({color:'#502e23'}))
const origin=new T.Vector3()
const notes:T.Sprite[]=[]
let requested=false,running=false,failed=false,revision=0
let playback:Awaited<ReturnType<typeof playRadioTrack>>
let elapsed=0,emitIn=0,envelope=0

export function mountRadio(x:number,y:number,z:number,front:1|-1){
 radio.name='kitchenRadio'
 radio.position.set(x,y,z)
 radio.rotation.y=front===-1?Math.PI:0
 group(radio)
 b(0,.15,0,.60,.27,.31,'#694631','wood')
 b(0,.15,.152,.565,.225,.025,'#272c28')
 b(.124,.201,.172,.252,.073,.016,'#b99b63')
 b(.124,.201,.182,.220,.054,.009,'#394338')
 for(let i=0;i<8;i++)b(.034+i*.025,.198,.188,.005,.014+(i%3===0?.011:0),.005,'#ddbe7c')
 for(const x of [.067,.218])cyl(x,.105,.174,.037,.025,'#ae8663').rotation.x=Math.PI/2
 for(const x of [-.222,.222])b(x,.021,0,.10,.043,.19,'#222422')
 b(-.185,.318,-.091,.055,.12,.047,'#a5a49b')
 const antenna=b(-.237,.462,-.09,.014,.29,.014,'#aeac9e')
 antenna.rotation.z=.36
 b(-.29,.596,-.091,.029,.03,.028,'#c8beaa')
 group(speaker)
 speaker.name='radioSpeaker';speaker.position.set(-.164,.152,.174)
 const rim=cyl(0,0,0,.091,.022,'#987454')
 rim.rotation.x=Math.PI/2
 cyl(0,0,.015,.076,.016,'#333b34').rotation.x=Math.PI/2
 for(let i=-3;i<=3;i++)b(0,i*.018,.026,.13-Math.abs(i)*.02,.005,.006,'#171c19')
 group(null);radio.add(speaker)
 lamp.position.set(.13,.105,.189);radio.add(lamp)
}

function syncRadio(){
 const active=requested&&mains()&&radio.parent?.visible!==false
 if(active===running)return
 running=active;const attempt=++revision
 if(!active){playback?.stop();playback=undefined;return}
 radio.localToWorld(origin.set(0,0,.19))
 void playRadioTrack(origin.x,origin.y+.16,origin.z,()=>attempt===revision).then(clip=>{
  if(attempt===revision)playback=clip
 }).catch(()=>{
  if(attempt!==revision)return
  requested=running=false;failed=true
 })
}

export function radioUse(act=false){
 if(act){requested=!requested;failed=false;syncRadio()}
 return failed?'Radiomusik nicht verfügbar':requested?'Radio ausschalten':'Radio einschalten'
}

export function resetRadio(){
 requested=false;failed=false;syncRadio()
 for(const note of notes){note.visible=false;note.userData.age=3}
}

function emitNote(){
 let note=notes.find(n=>!n.visible)
 if(!note){
  if(notes.length>=8)return
  const map=canvas(24,24,c=>{
   c.fillStyle='#192e35'
   c.fillRect(10,3,5,14);c.fillRect(12,3,8,7);c.fillRect(4,14,10,7)
   c.fillStyle='#a5e0d9'
   c.fillRect(11,4,3,13);c.fillRect(13,4,6,3);c.fillRect(16,6,3,3);c.fillRect(5,15,8,5)
  })
  note=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}))
  note.name='radioNote';scene.add(note);notes.push(note)
 }
 note.visible=true
 note.userData={age:0,phase:Math.random()*Math.PI*2}
}

export function radioFrame(dt:number){
 syncRadio()
 elapsed+=dt
 const energy=playback?.energy()??0
 envelope=T.MathUtils.lerp(envelope,energy,1-Math.exp(-dt*13))
 const pulse=Math.min(1,envelope*12)
 speaker.scale.setScalar(1+Math.min(.075,pulse*.09))
 speaker.position.z=.174+pulse*.009
 lamp.material.color.setHex(playback?0x9fe0a2:running?0xb6854d:0x502e23)
 if(playback){
  emitIn-=dt
  if(emitIn<=0&&energy>.013){emitNote();emitIn=.36-pulse*.14}
 }
 for(const note of notes){
  if(!note.visible)continue
  const age=note.userData.age+=dt,phase=note.userData.phase+age*3.2
  note.visible=age<1.9
  note.position.set(origin.x+Math.sin(phase)*(.045+age*.07),origin.y+.30+age*.31,origin.z+Math.cos(phase)*.09)
  note.scale.setScalar(.095+age*.045)
  note.material.rotation=Math.sin(phase)*.29
  note.material.opacity=T.MathUtils.smoothstep(age,0,.15)*(1-T.MathUtils.smoothstep(age,.65,1.9))
 }
}
