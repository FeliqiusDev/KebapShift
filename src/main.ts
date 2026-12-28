import {recordThrowLook,resetThrowMotion} from './throw-motion'
import {boostLevel} from './orders'
import {multiplayerEnabled} from './feature-flags'
import {streamerModeEnabled,syncStreamerMode,setStreamerMode} from './streamer-mode'
import {developerContent} from './developer-content'
import {furniture} from './progression'
import {menuDocumentOpen,setupMenuDocuments} from './legal'
import {doorHandleFrame} from './door-handles'
import {guestAction,hasRoom,isGuest,joinRoom,multiplayerFrame,stopMultiplayer} from './multiplayer'
import {electrical,mains,spitPowered} from './electricity'
import {tr,localized,currentLanguage,setLanguage,refreshLanguage,isLanguageRemembered,setLanguageRemembered,type Language} from './i18n'
import {touchMode,mobileMovement,setupMobile,mobileFrame,clearMobile} from './mobile'
import {servingFrame,servingAppearance,servingActive} from './serving-animation'
import {tutorialFrame} from './tutorial'
import {startTestShift,saveGame,loadGame,startAutosave,stopAutosave,autosaveError,saveAfterDay} from './save'
import {startServerGame,clearServerGame,serverRunId,hasCurrentSave,recordAction} from './server-game'
import {balance,orderSnapshot,restoreOrders,spend} from './orders'
import {deliveryHint,truckContact} from './supply'
import {cancelPanSelection,choosingDish,setup,tick,notice,hotkey,drawBelt,makeOrderImages,makeStockImages,stockEntries,washActive,cancelWash,cuttingKnife,kitchenBusy,washCameraPosition,washCameraTarget,washAppearance,cutCameraPosition,cutCameraTarget} from './cooking'
import {aim,use,serviceFrame,resetKitchen,washUse,interactionIcon,hoverInfo,lights,powerOn,restoreLight,lightingSnapshot} from './service'
import {emoteWheelOpen,openEmoteWheel,moveEmoteCursor,closeEmoteWheel,cancelEmoteWheel} from './emotes'
import {emotePlaying,emoteReady,thirdPerson,startEmote,cancelAnimation,updateAnimation,animateCharacter,animateCamera} from './emote-animation'
import {equipped,canDropHeld,cancelThrow,updateThrow,beginThrow,finishThrow} from './inventory'
import {createUsta} from './usta'
import {outfits,outfitPrice,skinTone} from './avatar-catalog'
import {look,ownedOutfits,restoreAvatar} from './avatar-state'
import {setupAvatarEditor} from './avatar-editor'
import {avatarIcon} from './avatar-icons'
import {tutorialActive} from './tutorial-state'
import * as T from 'three'
import {scene,worldHud,canvas} from './art'
import {renderWithLightVolumes} from './light-volume'
import {build,spit,ventRotor,panels,targets,hideFurniturePreviews,furniturePreview} from './environment'
import {trafficFrame} from './traffic'
import {pedestrianFrame} from './pedestrians'
import {setupYardRegular,yardRegularFrame} from './yard-regular'
import {guestOilFrame} from './guest-oil'
import {daySnapshot,presentDay,setClockMinutes,sleepActive,recapPhase} from './day'
import {guestsInside} from './customer'
import {player as p,jump,step,stepDoors,doors,interact,panel} from './world'
import {input,keys} from './input'
import {audio,fadeSleepAudio,slide,listen,truckImpact} from './audio'
import {setupIntro,introActive as tutorialIntroActive,introFrame,entranceFrame,entranceActive,truckRecoveryActive,beginTruckRecovery,truckRecoveryFrame} from './intro'
import {setupComputer,computerActive,computerOpening,computerEscapeHeld,closeComputer,computerView,computerCamera} from './computer'
import {recipeBookActive,closeRecipeBook,setRecipeBookProductImages} from './recipe-book'
const $=(s:string)=>document.querySelector<HTMLElement>(s)!
const view=document.querySelector('canvas')!,cam=new T.PerspectiveCamera(90,1,.028,85),renderer=new T.WebGLRenderer({canvas:view})
build();if(developerContent)setupYardRegular();setup();setupIntro();lights();setupComputer(stockEntries);setRecipeBookProductImages(makeOrderImages(renderer));makeStockImages(renderer)
// Prepare furniture outlines between frames while the menu is idle.
let previewIndex=0
function warmFurniturePreviews(){
 if(!menu||previewIndex>=furniture.length)return
 furniturePreview(furniture[previewIndex++].id)
 schedulePreviewWarmup()
}
function schedulePreviewWarmup(){
 if('requestIdleCallback' in window)window.requestIdleCallback(warmFurniturePreviews,{timeout:1500})
 else globalThis.setTimeout(warmFurniturePreviews,250)
}
schedulePreviewWarmup()
const grip=new T.Group(),skinMat=new T.MeshLambertMaterial({color:0xc58a68,flatShading:true})
function handPart(x:number,y:number,z:number,w:number,h:number,d:number){
 const part=new T.Mesh(new T.SphereGeometry(1,8,6),skinMat)
 part.position.set(x,y,z);part.scale.set(w,h,d);grip.add(part)
 return part
}
handPart(.066,-.047,.024,.069,.042,.084)
handPart(.113,-.123,.12,.058,.143,.058).rotation.set(-.86,0,.4)
for(let i=0;i<4;i++)handPart(.001,-.034,-.038+i*.031,.065,.016,.015)
handPart(.103,-.012,.077,.022,.021,.051).rotation.y=.34
scene.add(grip);grip.visible=false
let usta=createUsta(look)
let renderedLook=look,renderedOutfit=look.outfit
let avatarZoom=0
const portrait=new T.Scene(),lens=new T.PerspectiveCamera(33,1,.05,12)
portrait.background=new T.Color('#222a2e')
portrait.add(new T.HemisphereLight(0xffefd8,0xb7afbd,1.56))
const keyLight=new T.DirectionalLight(0xffdeb8,1.95)
keyLight.position.set(-2,3,3);portrait.add(keyLight)
const rim=new T.DirectionalLight(0xffab5b,2.1)
rim.position.set(1,1,-2);portrait.add(rim)
scene.add(usta.root)
const opts:Record<string,number>={}
const settings=$('aside')
const game=$('#game'),editor=$('#editor')
const avatar=setupAvatarEditor(editor,$('#avatarDrag'),(category,id)=>avatarIcon(renderer,category,id),()=>({
 active:sessionStarted&&!isGuest(),saved:hasCurrentSave()&&!isGuest()&&!testShift,
 day:daySnapshot().number,tutorialDone:!tutorialActive(),balance:balance()
}),id=>{
 const price=outfitPrice(id)
 if(!hasCurrentSave()||isGuest()||testShift||price===undefined||ownedOutfits.includes(id)||!spend(price))return false
 ownedOutfits.push(id);recordAction({type:'outfit',id})
 return true
})
function rememberRow(id:string,description:string,checked:boolean,change:(remember:boolean)=>void){
 const row=document.createElement('label'),caption=document.createElement('b'),checkbox=document.createElement('input')
 localized(caption,description);caption.style.fontWeight='inherit'
 checkbox.id=id;checkbox.type='checkbox';checkbox.checked=checked
 checkbox.onchange=()=>change(checkbox.checked)
 row.append(caption,checkbox)
 return row
}
function tab(character:boolean){
 game.hidden=character;editor.hidden=!character
 $('#gameTab').setAttribute('aria-pressed',String(!character))
 $('#editTab').setAttribute('aria-pressed',String(character))
 avatar.show(character&&!settings.hidden)
}
$('#gameTab').onclick=()=>tab(false)
$('#editTab').onclick=()=>tab(true)
tab(false)
for(const [key,min,max,value] of [['Sensitivity',1,30,touchMode?30:15],['FOV',55,105,90],['Volume',0,100,100],['Resolution',30,100,100],['High quality',0,1,1],['Head bob',0,1,1],['Retro FX',0,1,1]] as const){
 const l=document.createElement('label'),i=document.createElement('input'),s=document.createElement('output')
 i.type=max===1?'checkbox':'range';i.min=String(min);i.max=String(max);i.value=String(value);i.checked=true;i.dataset.setting=key
 const caption=document.createElement('b');caption.style.fontWeight='inherit';localized(caption,({Sensitivity:'Empfindlichkeit',FOV:'Sichtfeld',Volume:'Lautstärke',Resolution:'Auflösung','High quality':'Hohe Qualität','Head bob':'Kopfbewegung','Retro FX':'Retro-Effekte'})[key]);l.append(caption,s,i);game.append(l)
 opts[key]=value
 i.oninput=()=>{opts[key]=max===1?+i.checked:+i.value;s.value=max===1?'':i.value;resize()}
 s.value=max===1?'':i.value
}
const languageRow=document.createElement('label'),languageLabel=document.createElement('b'),languageSelect=document.createElement('select')
 languageLabel.style.fontWeight='inherit';localized(languageLabel,'Sprache');languageSelect.id='language';languageSelect.add(new Option('English','en'));languageSelect.add(new Option('Deutsch','de'));languageSelect.value=currentLanguage();languageSelect.onchange=()=>setLanguage(languageSelect.value as Language);languageRow.append(languageLabel,languageSelect)
game.prepend(languageRow,rememberRow('remember-language','Sprache auf diesem Gerät 30 Tage merken',isLanguageRemembered(),setLanguageRemembered))
game.append(rememberRow('streamer-mode','Streamermodus',streamerModeEnabled(),setStreamerMode))
const back=document.createElement('button');localized(back,'← Zurück');settings.append(back)
function options(show:boolean){
 document.body.classList.toggle('portrait',show)
 ;(show?portrait:scene).add(usta.root)
 settings.hidden=!show;$('section').hidden=show;$('h1').hidden=show
 if(!show)avatarZoom=0
 avatar.show(show&&!editor.hidden)
}
function backFromOptions(){if(!avatar.back())options(false)}
back.onclick=backFromOptions;$('#options').onclick=()=>options(true)
const lamps=scene.children.filter(x=>x instanceof T.PointLight)
function resize(){
 cam.aspect=innerWidth/innerHeight;cam.fov=opts.FOV;cam.updateProjectionMatrix()
 const k=Math.min(opts.Resolution/100,(touchMode?960:opts['High quality']?1600:900)/innerWidth)
 renderer.setSize(innerWidth*k,innerHeight*k,false)
 lamps.forEach((v,i)=>v.visible=!!opts['High quality']||i<4)
 $('#fx').hidden=!opts['Retro FX']
}
const grain=canvas(128,128,c=>{for(let i=0;i<16384;i++){c.fillStyle=Math.random()>.5?'#ffffff06':'#00000009';c.fillRect(i%128,i>>7,1,1)}})
$('#fx').style.backgroundImage='url('+grain.image.toDataURL()+'),'+getComputedStyle($('#fx')).backgroundImage
resize();window.onresize=resize;document.addEventListener('input-mode-change',resize)
let playing=false,menu=true
const localTesting=location.protocol==='file:'||['localhost','127.0.0.1','[::1]'].includes(location.hostname)
const introActive=()=>tutorialIntroActive()||truckRecoveryActive()
let captureView=false
// Only the camera flies. Physics, saves and guest AI keep the player's real position.
let spectator:{position:T.Vector3,velocity:T.Vector3,yaw:number,pitch:number,showSkin:boolean,returning?:{position:T.Vector3,yaw:number,pitch:number,elapsed:number,duration:number}}|null=null
const flightTarget=new T.Vector3()
let flightMultiplier=1,flightNoticeUntil=0
const flightNotice=document.createElement('div')
flightNotice.style.cssText='position:fixed;left:50%;bottom:12%;transform:translateX(-50%);z-index:20;pointer-events:none;background:#17130ed9;border:1px solid #c69b58;color:#ffe4a1;padding:5px 10px;font:bold 14px monospace;display:none'
document.body.appendChild(flightNotice)
// Capture before the inventory wheel handler while free flight owns the mouse.
document.addEventListener('wheel',event=>{
 if(!spectator||spectator.returning||!playing||document.pointerLockElement!==view||document.hidden||!event.deltaY)return
 event.preventDefault();event.stopImmediatePropagation()
 const pixels=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?window.innerHeight:1)
 const change=T.MathUtils.clamp(-pixels/100,-2,2)
 flightMultiplier=T.MathUtils.clamp(flightMultiplier*Math.pow(1.25,change),.1,8)
 flightNotice.textContent='×'+flightMultiplier.toFixed(2)
 flightNoticeUntil=performance.now()+1200
 flightNotice.style.display='block'
},{capture:true,passive:false})
function flyCamera({position,velocity,yaw}:NonNullable<typeof spectator>,dt:number){
 flightNotice.style.display=performance.now()<flightNoticeUntil?'block':'none'
 const x=key('KeyD')-key('KeyA'),z=key('KeyS')-key('KeyW')
 const speed=6*flightMultiplier/Math.max(1,Math.hypot(x,z))
 const cos=Math.cos(yaw),sin=Math.sin(yaw)
 const vertical=key('Space')-Math.max(key('ShiftLeft'),key('ShiftRight'))
 // Integrate the smoothed velocity over the frame, including a short braking tail.
 flightTarget.set((x*cos+z*sin)*speed,vertical*3*flightMultiplier,(z*cos-x*sin)*speed)
 const rate=flightTarget.lengthSq()>velocity.lengthSq()?2.8:2.2
 const response=1-Math.exp(-dt*rate),blendTime=response/rate
 position.addScaledVector(velocity,blendTime).addScaledVector(flightTarget,dt-blendTime)
 velocity.lerp(flightTarget,response)
}
document.addEventListener('keydown',event=>{
 if(!developerContent||event.repeat||!playing||event.ctrlKey||event.metaKey||event.altKey)return
 if(event.code==='KeyU')captureView=!captureView
 else if(event.code==='KeyI'&&spectator)spectator.showSkin=!spectator.showSkin
 else if(event.code==='KeyO'){
  if(introActive()||entranceActive()||computerFocused()||sleepActive()||emoteWheelOpen()||emotePlaying()||washActive()||kitchenBusy())return
  if(spectator){
   if(spectator.returning)spectator.returning=undefined
   else{
    const distance=spectator.position.distanceTo(new T.Vector3(p.x,p.y+p.eye,p.z))
    spectator.returning={position:spectator.position.clone(),yaw:spectator.yaw,pitch:spectator.pitch,elapsed:0,duration:T.MathUtils.clamp(.8+distance*.035,.8,2.4)}
    spectator.velocity.set(0,0,0)
   }
  }else {flightMultiplier=1;spectator={position:cam.position.clone(),velocity:new T.Vector3(),yaw:p.yaw,pitch:p.pitch,showSkin:true}}
  cancelThrow();cancelPanSelection();clearMobile()
  p.vx=p.vz=0
 }else return
 event.preventDefault()
 event.stopImmediatePropagation()
},true)
let sessionStarted=false,testShift=false
function menuButtons(){
 localized($('#start'),sessionStarted?'Fortsetzen':'Neues Spiel')
 $('#skip').hidden=sessionStarted||!localTesting
 $('#load').hidden=sessionStarted;$('#save').hidden=!sessionStarted||testShift||isGuest();$('#return').hidden=!sessionStarted
}
for(const [id,label] of Object.entries({load:'Spiel laden / beitreten',save:'Spiel speichern',options:'Einstellungen',return:'Hauptmenü',gameTab:'Spiel',editTab:'Charakter',saveBack:'Zurück'}))localized($('#'+id),label)
 $('#saveCode').setAttribute('data-translation-label','Speicher- oder Beitrittscode')
 refreshLanguage();menuButtons()
let wantsLock=false,requesting=false,lockVersion=0,pcReturn=false,bookReturn=false
let lockTimeout=0
function clearLockTimeout(){
 window.clearTimeout(lockTimeout);lockTimeout=0
}
function showMenu(){
 if(recipeBookActive())return
 resetThrowMotion()
 playing=false
 spectator=null;flightNotice.style.display='none'
 closeComputer(false)
 keys.clear();clearMobile()
 cancelEmoteWheel();cancelAnimation();cancelWash();cancelThrow();cancelPanSelection();hideFurniturePreviews()
 p.vx=p.vz=0
 $('main').hidden=false;$('#hud').hidden=true;$('#cash').hidden=true
 menuButtons()
 if(autosaveError())localized($('#error'),autosaveError())
 listen(p.x,p.z,p.yaw,p.phase,0)
}
function releaseMouse(){
 if((recipeBookActive()||computerActive()||computerOpening()||computerEscapeHeld()||pcReturn)&&!document.hidden&&document.hasFocus())return
 bookReturn=false
 revealGame()
 pcReturn=false
 wantsLock=false;requesting=false;lockVersion++;clearLockTimeout()
 if(document.pointerLockElement===view)document.exitPointerLock()
 showMenu()
}
// OS overlays can emit blur before hasFocus() or pointerLockElement updates.
// Always leave a visible way to resume after a screenshot or app switch.
function pauseForFocusLoss(){
 keys.clear();clearMobile();cancelThrow()
 if(!playing&&!requesting&&!pcReturn&&!bookReturn){if(document.pointerLockElement===view)document.exitPointerLock();return}
 bookReturn=pcReturn=false
 wantsLock=requesting=false;lockVersion++;clearLockTimeout()
 if(recipeBookActive())closeRecipeBook()
 closeComputer(false);revealGame()
 if(document.pointerLockElement===view)document.exitPointerLock()
 showMenu()
}
function lockFailed(){
 if(pcReturn&&playing&&document.hasFocus()&&!document.hidden){
  requesting=wantsLock=false
  clearLockTimeout()
  return
 }
 if(document.pointerLockElement===view&&playing)return
 if(sleepActive()&&playing){requesting=wantsLock=false;clearLockTimeout();return}
 releaseMouse()
 localized($('#error'),'Mausbindung fehlgeschlagen. Klicke erneut auf Fortsetzen.')
}
function beginPlay(){
 requesting=false;clearLockTimeout()
 if(!wantsLock||document.hidden||!document.hasFocus()){
 releaseMouse();return
 }
 pcReturn=false;playing=true;menu=false;sessionStarted=true;keys.clear()
 $('main').hidden=true;$('#hud').hidden=false;$('#cash').hidden=false;$('#return').hidden=false
 menuButtons();localized($('#error'),'')
 audio()
 revealGame()
}
view.tabIndex=-1
document.addEventListener('pointerlockerror',()=>{
 // A failed request is also handled by the promise or its timeout.
 if(!requesting&&wantsLock)lockFailed()
})
async function requestPlay(){
 if(menuDocumentOpen()||requesting||computerActive()||computerOpening()||playing&&document.pointerLockElement===view||document.hidden||!document.hasFocus())return
 if(touchMode||recapPhase()==='review'&&!isGuest()){wantsLock=true;beginPlay();return}
 requesting=true;wantsLock=true
 const version=++lockVersion
 $('#error').textContent=''
 view.focus({preventScroll:true})
 lockTimeout=window.setTimeout(()=>{if(requesting&&version===lockVersion)lockFailed()},1800)
 try{
 // Request unaccelerated relative input where supported.
 try{await view.requestPointerLock({unadjustedMovement:true})}
 catch(error){
  if(version!==lockVersion)return
  if(!(error instanceof DOMException)||error.name!=='NotSupportedError')throw error
  await view.requestPointerLock()
 }
 }catch{if(version===lockVersion)lockFailed()}
}
$('#skip').onclick=()=>{
 if(!localTesting||sessionStarted)return
 stopAutosave();clearServerGame()
 startTestShift()
 testShift=sessionStarted=true;menuButtons()
 void requestPlay()
}
const curtain=document.createElement('div')
curtain.style.cssText='position:fixed;inset:0;background:black;z-index:2147483647;opacity:0'
function revealGame(){
 if(!curtain.isConnected)return
 fadeSleepAudio(false,1.6)
 curtain.animate([{opacity:1},{opacity:0}],1600).onfinish=()=>curtain.remove()
}
$('#start').onclick=async()=>{
 if(!sessionStarted){
  const button=$('#start') as HTMLButtonElement;button.disabled=true;($('#skip') as HTMLButtonElement).disabled=true
  try{
   document.body.append(curtain)
   void audio()
   fadeSleepAudio(true,.45)
   const blackout=curtain.animate([{opacity:0},{opacity:1}],{duration:450,fill:'forwards'})
   await blackout.finished
   resetKitchen();electrical.breakers[3]=false;lights()
   doors.forEach(o=>{o.open=false;o.t=0;o.swingSide=-1})
   if(location.protocol==='file:')clearServerGame()
   else{const orderSetup=await startServerGame();restoreOrders({...orderSnapshot(),...orderSetup});syncStreamerMode()}
   sessionStarted=true;menuButtons();startAutosave()
  }catch(e){revealGame();localized($('#error'),'Spielserver nicht verfügbar.');return}
  finally{button.disabled=false;($('#skip') as HTMLButtonElement).disabled=false}
 }
 void requestPlay()
}
const savePanel=$('#savePanel'),saveCode=$('#saveCode') as HTMLInputElement
setupMenuDocuments(()=>!playing&&!requesting&&settings.hidden&&savePanel.hidden&&!$('main').hidden)
let saveMode:'save'|'load'='load'
function closeSavePanel(){savePanel.hidden=true;$('section').hidden=false;localized($('#saveMessage'),'');menuButtons()}
$('#saveBack').onclick=closeSavePanel
async function showSavePanel(mode:'save'|'load'){
 saveMode=mode;savePanel.hidden=false;$('section').hidden=true;$('#error').textContent=''
 localized($('#saveTitle'),mode==='save'?'Speichern …':'Spiel laden / beitreten')
 localized($('#saveAction'),mode==='save'?'Code kopieren':'Spiel laden / beitreten')
 saveCode.readOnly=mode==='save';saveCode.value='';localized($('#saveMessage'),mode==='save'?'Mit dem Code kannst du deinen Spielstand auf anderen Geräten laden.':'32 Zeichen zum Laden oder sechs Ziffern zum Beitreten.')
 if(mode==='save'){
 const action=$('#saveAction') as HTMLButtonElement,back=$('#saveBack') as HTMLButtonElement
 action.disabled=back.disabled=true
 try{saveCode.value=await saveGame();localized($('#saveTitle'),'Spiel gespeichert')}catch(e){localized($('#saveTitle'),'Speichern fehlgeschlagen');localized($('#saveMessage'),e instanceof Error?e.message:'Speichern fehlgeschlagen.')}
 finally{action.disabled=back.disabled=false}
 }
 saveCode.focus();if(mode==='save')saveCode.select()
}
$('#save').onclick=()=>showSavePanel('save')
$('#load').onclick=()=>showSavePanel('load')
$('#saveAction').onclick=async()=>{
 if(saveMode==='save'){
 if(!saveCode.value)return
 saveCode.select()
 if(navigator.clipboard)navigator.clipboard.writeText(saveCode.value).then(()=>localized($('#saveMessage'),'Code kopiert.')).catch(()=>localized($('#saveMessage'),'Code markiert. Mit Strg+C kopieren.'))
 else localized($('#saveMessage'),document.execCommand('copy')?'Code kopiert.':'Code markiert. Mit Strg+C kopieren.')
 return
 }
 const action=$('#saveAction') as HTMLButtonElement,back=$('#saveBack') as HTMLButtonElement
 if(action.disabled)return
 action.disabled=back.disabled=true
 try{
  const code=saveCode.value.trim()
  if(/^\d{6}$/.test(code)){if(!multiplayerEnabled)throw new Error('Coming Soon');await joinRoom(code)}
  else{await loadGame(code);syncStreamerMode()}
  sessionStarted=true;closeSavePanel();void requestPlay()
 }
 catch(e){localized($('#saveMessage'),e instanceof Error?e.message:'Laden fehlgeschlagen.')}
 finally{action.disabled=back.disabled=false}
}
saveCode.addEventListener('keydown',e=>{if(e.key==='Enter')$('#saveAction').click()})
document.addEventListener('computer-open',()=>{
 if(!playing){closeComputer(false);return}
 pcReturn=false;wantsLock=false;requesting=false;lockVersion++;clearLockTimeout()
 keys.clear();clearMobile();cancelThrow();cancelEmoteWheel();cancelAnimation();p.vx=p.vz=0
 $('#hud').hidden=true;$('#cash').hidden=true
 if(document.pointerLockElement===view)document.exitPointerLock()
})
document.addEventListener('computer-close',event=>{
 if(!(event as CustomEvent<{resume:boolean}>).detail.resume||!playing||document.hidden||!document.hasFocus())return
 if(touchMode){clearMobile();pcReturn=false;return}
 // Let the browser finish Escape and the previous unlock before reacquiring.
 pcReturn=true;window.setTimeout(resumeComputer,0)
})
function resumeComputer(){
 if(!pcReturn||computerEscapeHeld()||requesting||!playing||document.hidden||!document.hasFocus()||document.pointerLockElement===view)return
 void requestPlay()
}
// Browsers can require a fresh click after Escape before locking again.
view.addEventListener('pointerdown',event=>{
 if(!pcReturn||!playing||computerActive())return
 event.stopImmediatePropagation()
 resumeComputer()
},true)
document.addEventListener('computer-escape-release',()=>{window.setTimeout(resumeComputer,0)})
document.addEventListener('recipe-book-open',()=>{
 bookReturn=playing&&!touchMode;keys.clear();clearMobile();cancelThrow();cancelEmoteWheel();cancelAnimation();p.vx=p.vz=0
 $('#hud').hidden=true;$('#cash').hidden=true
 if(document.pointerLockElement===view)document.exitPointerLock()
})
function resumeBook(){
 if(!bookReturn||recipeBookActive()||!playing||document.hidden||!document.hasFocus())return
 bookReturn=false
 void requestPlay()
}
window.addEventListener('keyup',event=>{
 if(event.code==='Escape'&&bookReturn&&!recipeBookActive()){
  event.preventDefault()
  event.stopImmediatePropagation()
  window.setTimeout(resumeBook,0)
 }
},true)
document.addEventListener('recipe-book-close',event=>{
 if((event as CustomEvent).detail?.escape)return
 if(!bookReturn||!playing||document.hidden||!document.hasFocus())return
 bookReturn=false;void requestPlay()
})
document.addEventListener('keydown',e=>{
 if(developerContent&&playing&&!e.repeat&&e.code==='KeyL'&&!computerFocused()&&!recipeBookActive()&&!introActive())boostLevel()
 if(e.code!=='Escape'||e.repeat||e.defaultPrevented||computerEscapeHeld()||computerActive()||computerOpening()||pcReturn||bookReturn||recipeBookActive())return
 if(!settings.hidden){backFromOptions();e.preventDefault();return}
 if(playing||requesting)releaseMouse()
})
window.addEventListener('blur',pauseForFocusLoss)
window.addEventListener('pagehide',pauseForFocusLoss)
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseForFocusLoss()})
window.addEventListener('focus',()=>{
 if(document.pointerLockElement===view&&!playing)pauseForFocusLoss()
 window.setTimeout(()=>{
  if(playing&&!touchMode&&!requesting&&!computerActive()&&!computerOpening()&&!recipeBookActive()&&!sleepActive()&&document.pointerLockElement!==view)pauseForFocusLoss()
 },0)
})
document.addEventListener('keydown',event=>{
 if(event.code==='KeyS'&&event.shiftKey&&event.metaKey)pauseForFocusLoss()
},true)
document.addEventListener('fullscreenchange',()=>{if(playing||requesting)releaseMouse()})
window.addEventListener('resize',()=>{if(!touchMode&&(playing||requesting)&&!computerActive())releaseMouse()})
document.onpointerlockchange=()=>{
 if(touchMode||computerActive())return
 if(!document.pointerLockElement&&pcReturn){window.setTimeout(resumeComputer,0);return}
 if(!document.pointerLockElement&&bookReturn)return
 if(!document.pointerLockElement&&requesting)return
 if(document.pointerLockElement===view){
  // A request can finish after blur, pause or a timeout. Never retain that lock.
  if(!wantsLock||document.hidden||!document.hasFocus()){
   document.exitPointerLock();releaseMouse();return
  }
  beginPlay()
 }else if(!sleepActive())releaseMouse()
}
$('#return').onclick=()=>{stopMultiplayer();menu=true;sessionStarted=testShift=captureView=false;stopAutosave();clearServerGame();$('#error').textContent='';closeSavePanel()
 cancelAnimation();resetKitchen();restoreAvatar()
 doors.forEach(o=>{o.open=false;o.t=0;o.swingSide=-1});menuButtons()}
document.addEventListener('multiplayer-ended',()=>{
 releaseMouse()
 $('#return').click()
 localized($('#error'),'Die Mehrspielerrunde ist beendet.')
})
document.addEventListener('day-ended',()=>{
 if(serverRunId()&&!isGuest())void saveAfterDay().catch(()=>{})
})
document.addEventListener('day-recap-open',()=>{
 keys.clear();clearMobile();p.vx=p.vz=0
 if(document.pointerLockElement===view)document.exitPointerLock()
})
document.addEventListener('day-recap-continue',()=>{
 if(playing&&!touchMode)void requestPlay()
})
document.addEventListener('day-recap-finished',()=>{
 if(playing&&!touchMode&&!requesting&&document.pointerLockElement!==view)releaseMouse()
})
function interactAtCamera(){
 if(guestAction('use'))return
 aim(cam);use()
}
function alternateAtCamera(){
 if(guestAction('alt'))return
 washUse()
}
function selectOrDrop(key:string){
 if(isGuest()){
  if(key==='ReleaseQ')guestAction('drop')
  else if(['Digit1','Digit2','Digit3','next','prev'].includes(key))guestAction(key as 'Digit1'|'Digit2'|'Digit3'|'next'|'prev')
  return
 }
 hotkey(key,cam)
}
document.addEventListener('emote-select',event=>{
 if(playing&&!spectator&&!introActive()&&!entranceActive()&&!washActive()&&!kitchenBusy())startEmote((event as CustomEvent<{id:number}>).detail.id)
})
document.addEventListener('time-select',event=>{
 if(localTesting&&playing&&!isGuest())setClockMinutes((event as CustomEvent<{id:number}>).detail.id)
})
input((x,y)=>{
 if(introActive()||entranceActive()||emotePlaying()||washActive()||kitchenBusy())return
 if(emoteWheelOpen()){moveEmoteCursor(x,y);return}
 if(spectator?.returning)return
 const lookTarget=spectator??p
 const oldYaw=lookTarget.yaw,oldPitch=lookTarget.pitch
 lookTarget.yaw-=x*opts.Sensitivity*.0002
 lookTarget.pitch=T.MathUtils.clamp(lookTarget.pitch-y*opts.Sensitivity*.0002,-1.52,1.52)
 if(!spectator)recordThrowLook(lookTarget.yaw-oldYaw,lookTarget.pitch-oldPitch)
},()=>{if(!spectator&&!introActive()&&!entranceActive()&&!emoteWheelOpen()&&!emotePlaying()&&!washActive()&&!kitchenBusy()){cancelThrow();interactAtCamera()}},()=>{
 if(spectator)return
 if(washActive())cancelWash()
 else if(!introActive()&&!entranceActive()&&!emoteWheelOpen()&&!emotePlaying()&&!kitchenBusy())jump()
},key=>{
 if(spectator&&key!=='KeyT'&&key!=='ReleaseT')return
 if((key==='KeyT'||key==='ReleaseT')&&(!localTesting||isGuest()))return
 if(key==='ReleaseF'||key==='ReleaseT'){closeEmoteWheel(playing&&(touchMode||document.pointerLockElement===view),key==='ReleaseT'?'T':'F');return}
 if(!playing||introActive()||entranceActive()||washActive()||kitchenBusy()){cancelThrow();return}
 cancelPanSelection()
 if(key==='KeyF'){cancelThrow();if(emoteReady())openEmoteWheel();return}
 if(key==='KeyT'){if(!emotePlaying()){cancelThrow();openEmoteWheel('T')}return}
 if(!emoteWheelOpen()&&!emotePlaying()&&!washActive())selectOrDrop(key)
},()=>{if(!spectator&&playing&&!introActive()&&!entranceActive()&&!emotePlaying()&&!emoteWheelOpen()&&!washActive()&&!kitchenBusy()){cancelThrow();alternateAtCamera()}},()=>!computerFocused(),()=>{
 if(spectator)return
 if(!playing||introActive()||entranceActive()||emoteWheelOpen()||emotePlaying()||washActive()||kitchenBusy())return
 if(isGuest()){guestAction('use');return}
 if(canDropHeld())beginThrow('mouse');else interactAtCamera()
},()=>{
 if(spectator)return
 if(!playing||introActive()||entranceActive()||emoteWheelOpen()||emotePlaying()||washActive()||kitchenBusy()){cancelThrow();return}
 if(!isGuest())finishThrow('mouse',cam,interactAtCamera)
},()=>touchMode&&playing&&!computerFocused()&&!document.hidden)
setupMobile({enabled:()=>playing&&!spectator&&!introActive()&&!entranceActive()&&!computerFocused()&&!emotePlaying()&&!emoteWheelOpen()&&!kitchenBusy(),look:(x,y)=>{if(washActive())return;const oldYaw=p.yaw,oldPitch=p.pitch;p.yaw-=x*opts.Sensitivity*.0002;p.pitch=T.MathUtils.clamp(p.pitch-y*opts.Sensitivity*.0002,-1.52,1.52);recordThrowLook(p.yaw-oldYaw,p.pitch-oldPitch)},use:()=>{if(!washActive()&&!kitchenBusy()){cancelThrow();interactAtCamera()}},alternate:()=>{if(!washActive()&&!kitchenBusy()){cancelThrow();aim(cam);alternateAtCamera()}},jump:()=>{if(washActive())cancelWash();else if(!kitchenBusy())jump()},throwStart:()=>{if(!isGuest()&&!washActive()&&!kitchenBusy())beginThrow('q')},throwEnd:()=>{if(!guestAction('drop'))finishThrow('q',cam)},cancel:cancelThrow,slot:i=>{cancelPanSelection();if(!washActive()&&!kitchenBusy())selectOrDrop('Digit'+(i+1))},pause:releaseMouse,emote:()=>{if(emoteReady()&&!kitchenBusy())openEmoteWheel()}})
const key=(s:string)=>introActive()||entranceActive()||computerFocused()||recipeBookActive()||emotePlaying()||emoteWheelOpen()||washActive()||kitchenBusy()?0:+keys.has(s)
let worldTime=0
let last=performance.now(),previous='',previousIcon='',washBlend=0,pcBlend=0,cutBlend=0,bookBlend=0
const iconImage=document.getElementById('interactionIcon') as HTMLImageElement
const itemInfo=document.createElement('div')
itemInfo.id='itemInfo';$('#hud').append(itemInfo)
const iconPatterns={
 grab:['.....##.....','....#..#....','....#..#....','....#..#####','....#......#','##..#......#','#.#.#......#','#..##......#','.#.........#','..#.......#.','...#.....#..','...#######..'],
 place:['.....##.....','.....##.....','.....##.....','..#..##..#..','..########..','...######...','....####....','.....##.....','............','##........##','############','############'],
 use:['##..........','###.........','####........','#####.......','######......','#######.....','########....','#####.......','##.##.......','...##.......','....##......','....##......']
}
const icons=Object.fromEntries(Object.entries(iconPatterns).map(([name,pattern])=>{
 const image=document.createElement('canvas');image.width=image.height=12;const c=image.getContext('2d')!;c.fillStyle='#fff'
 pattern.forEach((row,y)=>[...row].forEach((pixel,x)=>{if(pixel==='#')c.fillRect(x,y,1,1)}))
 return [name,image.toDataURL('image/png')]
}))
const computerFocused=()=>computerActive()||computerOpening()||pcReturn||pcBlend>0
const pcView=new T.PerspectiveCamera()
const washRotation=new T.Quaternion(),washView=new T.PerspectiveCamera(),bookView=new T.PerspectiveCamera()
const movementKeys=['KeyW','KeyA','KeyS','KeyD','Space','ControlLeft']
const moving=()=>movementKeys.some(code=>keys.has(code))||Math.abs(mobileMovement.x)+Math.abs(mobileMovement.z)>.1
document.addEventListener('keydown',e=>{
 if(playing&&washActive()&&movementKeys.includes(e.code))cancelWash()
})
function draw(now:number){
 requestAnimationFrame(draw)
 const elapsed=Math.max(0,(now-last)/1000)
 let dt=Math.min(.09,elapsed);last=now
 const paused=!playing&&!menu||recipeBookActive()
 if(!paused){if(playing&&developerContent&&keys.has('KeyP'))dt*=5;worldTime+=dt*1000}
 if(paused){
  multiplayerFrame(0,now)
  mobileFrame(false,false)
  tutorialFrame(worldTime,false,false)
  presentDay(false,guestsInside())
  if(settings.hidden&&!recipeBookActive()){
   renderWithLightVolumes(renderer,scene,cam)
   return
  }
  dt=0
 }
 if(!paused)doorHandleFrame(dt)
 if(playing||menu){
  trafficFrame(dt)
  pedestrianFrame(dt)
  if(developerContent)yardRegularFrame(dt,isGuest())
 }
 if(!paused)multiplayerFrame(dt,now)
 if(!paused&&developerContent)guestOilFrame(dt)
 if(playing||menu){
  if(spitPowered())spit.rotation.y+=dt*.68
  if(mains())ventRotor.rotation.z+=dt*.85
 }
 if(playing){
 if(washActive()&&moving())cancelWash()
 if(touchMode&&!introActive()&&!entranceActive()&&!computerFocused()&&!washActive()&&!emotePlaying()&&!emoteWheelOpen()){
  const lookTarget=spectator??p
  if(!spectator?.returning)lookTarget.yaw+=(key('ArrowLeft')-key('ArrowRight'))*dt*1.6
  if(!spectator?.returning)lookTarget.pitch=T.MathUtils.clamp(lookTarget.pitch+(key('ArrowUp')-key('ArrowDown'))*dt*1.6,-1.52,1.52)
 }
 const busy=kitchenBusy()
 if(busy){p.vx=p.vz=0;cancelThrow();clearMobile()}
 if(!isGuest()&&!recipeBookActive())tick(dt,computerActive()||computerOpening())
 updateAnimation(dt)
 if(spectator){
  if(spectator.returning){
   const r=spectator.returning
   r.elapsed=Math.min(r.duration,r.elapsed+dt)
   const u=T.MathUtils.smootherstep(r.elapsed/r.duration,0,1)
   spectator.position.copy(r.position).lerp(new T.Vector3(p.x,p.y+p.eye,p.z),u)
   const turn=Math.atan2(Math.sin(p.yaw-r.yaw),Math.cos(p.yaw-r.yaw))
   spectator.yaw=r.yaw+turn*u;spectator.pitch=T.MathUtils.lerp(r.pitch,p.pitch,u)
   if(r.elapsed>=r.duration){spectator=null;flightNotice.style.display='none'}
  }else flyCamera(spectator,dt)
  stepDoors(dt)
 }else if(!introActive()&&!entranceActive()&&!computerFocused()&&!busy&&!kitchenBusy())while(dt>0){const t=Math.min(dt,.008);step(t,key('KeyD')-key('KeyA')+(touchMode&&!washActive()&&!emotePlaying()&&!emoteWheelOpen()?mobileMovement.x:0),key('KeyS')-key('KeyW')+(touchMode&&!washActive()&&!emotePlaying()&&!emoteWheelOpen()?mobileMovement.z:0),!!key('ShiftLeft'),!!key('ControlLeft'));dt-=t}
 if(!spectator&&!introActive()&&!entranceActive()&&!sleepActive()&&truckContact()){
  truckImpact(p.x,p.z);beginTruckRecovery();cancelThrow();cancelWash();cancelAnimation();cancelEmoteWheel()
  cancelPanSelection();clearMobile();keys.clear()
 }
 listen(spectator?.position.x??p.x,spectator?.position.z??p.z,spectator?.yaw??p.yaw,spectator?undefined:p.phase,opts.Volume/100)
 }else if(hasRoom()&&!recipeBookActive()){
  tick(Math.min(elapsed,.15))
 }
 doors.forEach((o,i)=>{const a=panel(o);panels[i].rotation.y=a.angle;panels[i].position.set(a.x,o.y,a.z);panels[i].updateMatrixWorld()})
 washBlend=T.MathUtils.lerp(washBlend,washActive()?1:0,1-Math.exp(-Math.min(.1,elapsed)*15))
 cutBlend=T.MathUtils.lerp(cutBlend,cuttingKnife()?1:0,1-Math.exp(-Math.min(.1,elapsed)*14))
 if(cutBlend<.001)cutBlend=0
 if(washBlend<.001)washBlend=0
 if(washBlend>.999)washBlend=1
 pcBlend=T.MathUtils.lerp(pcBlend,computerActive()?1:0,1-Math.exp(-Math.min(.1,elapsed)*9))
 if(pcBlend<.001)pcBlend=0
 if(pcBlend>.999)pcBlend=1
 cam.fov=opts.FOV;cam.updateProjectionMatrix()
 if(menu){washBlend=pcBlend=cutBlend=0;cam.position.set(4.25,1.52,-13.7);cam.lookAt(.65,1.78,-8)}
 else{
 cam.position.set(p.x,p.y+p.eye+opts['Head bob']*.012*Math.sin(p.phase)*Math.min(1,Math.hypot(p.vx,p.vz)),p.z)
 cam.rotation.set(spectator?.pitch??p.pitch,spectator?.yaw??p.yaw,0,'YXZ')
 if(spectator)cam.position.copy(spectator.position)
 if(cutBlend){washView.position.copy(cutCameraPosition);washView.lookAt(cutCameraTarget);cam.position.lerp(cutCameraPosition,cutBlend);cam.quaternion.slerp(washView.quaternion,cutBlend)}
 if(washBlend){
 washView.position.copy(washCameraPosition);washView.lookAt(washCameraTarget);washRotation.copy(washView.quaternion)
 cam.position.lerp(washCameraPosition,washBlend);cam.quaternion.slerp(washRotation,washBlend)
 }
 if(pcBlend){
 pcView.aspect=cam.aspect;computerCamera(pcView)
 cam.position.lerp(pcView.position,pcBlend);cam.quaternion.slerp(pcView.quaternion,pcBlend)
 cam.fov=T.MathUtils.lerp(opts.FOV,pcView.fov,pcBlend);cam.updateProjectionMatrix()
 }
 bookBlend=T.MathUtils.lerp(bookBlend,recipeBookActive()?1:0,1-Math.exp(-Math.min(.1,elapsed)*9))
 if(bookBlend<.001)bookBlend=0
 if(bookBlend>.999)bookBlend=1
 if(bookBlend){
  bookView.aspect=cam.aspect;bookView.fov=36
  const distance=Math.max(.70/(2*Math.tan(Math.PI/10)*cam.aspect*.82),.46/(2*Math.tan(Math.PI/10)*.78))
  bookView.position.set(1.54,1.04+distance*.72,2.91-distance*.70);bookView.lookAt(1.54,1.04,2.91)
  cam.position.lerp(bookView.position,bookBlend);cam.quaternion.slerp(bookView.quaternion,bookBlend)
  cam.fov=T.MathUtils.lerp(cam.fov,bookView.fov,bookBlend);cam.updateProjectionMatrix()
 }
 document.getElementById('recipeBook')!.toggleAttribute('data-ready',bookBlend>.90)
 if(!menu)introFrame(playing?dt:0,cam)
 const skin=skinTone(look),shirt=outfits[look.outfit].shirt
 if(entranceActive()&&playing&&entranceFrame(dt,cam,skin,shirt)){
  powerOn()
  if(tutorialActive())restoreLight(true,{...lightingSnapshot(),breakers:[true,true,true,false]})
 }
 if(servingActive()){
  servingAppearance(skin,shirt)
  servingFrame(cam)
 }
 if(truckRecoveryActive())truckRecoveryFrame(playing?dt:0,cam)
 cam.updateMatrixWorld()
 if(washActive()||cuttingKnife())washAppearance(skin,shirt)
 if(!paused)serviceFrame(cam,worldTime)
 if(playing){updateThrow(now);drawBelt(renderer)}
 const blocked=!!spectator||introActive()||entranceActive()||computerFocused()||recipeBookActive()||emoteWheelOpen()||emotePlaying()||washActive()||kitchenBusy()
 if(blocked)hideFurniturePreviews()
 const action=blocked?'':aim(cam),icon=interactionIcon(action),hint=blocked?'':choosingDish()?'Döner auswählen':action==='Abgeschlossen'||action==='E/LMB · Aufschließen'?action:action?'':notice()||deliveryHint()
 if(previousIcon!==icon){previousIcon=icon;$('#hud').dataset.action=icon;iconImage.hidden=!icon;if(icon)iconImage.src=icons[icon]}
 const info=blocked?'':hoverInfo()
 if(itemInfo.textContent!==info)itemInfo.textContent=info
 if(previous!==hint+'|'+currentLanguage()){previous=hint+'|'+currentLanguage();$('#hud span').textContent=tr(hint)}
 }
 mobileFrame(playing&&!spectator&&!computerFocused()&&!recipeBookActive(),!introActive()&&!entranceActive()&&!recipeBookActive()&&!emotePlaying()&&!emoteWheelOpen()&&!kitchenBusy())
 const capture=developerContent&&playing&&captureView
 document.body.classList.toggle('capture-view',capture)
 worldHud.visible=!capture
 tutorialFrame(worldTime,playing&&!introActive()&&!entranceActive()&&!servingActive()&&!recipeBookActive(),!capture)
 computerView(cam,pcBlend)
 $('#hud').hidden=!!spectator||!playing||introActive()||entranceActive()||computerFocused()||recipeBookActive();$('#cash').hidden=!playing||introActive()||entranceActive()||computerFocused()||recipeBookActive()
 presentDay(playing&&!introActive()&&!entranceActive()&&!computerFocused(),guestsInside())
 $('#introBlink').hidden=!playing||!introActive();if(!playing||computerFocused())$('#introPrompt').style.visibility='hidden';else $('#introPrompt').style.visibility='visible'
 const held=equipped()
 if(held)held.model.visible=!spectator&&!truckRecoveryActive()&&!computerFocused()&&!emotePlaying()&&!kitchenBusy()
 grip.visible=!!held&&!spectator&&!truckRecoveryActive()&&!computerFocused()&&!menu&&settings.hidden&&!entranceActive()&&!emotePlaying()&&!kitchenBusy()&&!washActive()
 if(held&&grip.visible){
 skinMat.color.setHex(skinTone(look))
 grip.position.copy(held.model.position)
 grip.quaternion.copy(cam.quaternion);grip.rotateX(.29)
 if(held.kind==='tool'||held.kind==='meat'){grip.translateX(.059);grip.translateZ(.069)}
 if(held.kind==='meal')grip.translateZ(.055)
 if(held.kind==='supplyBox')grip.translateY(.035)
 if(held.bulk)grip.translateY(.16)
 if(held.kind==='jar'||held.kind==='fresh'){grip.translateX(-.033);grip.translateY(.023)}
 }
 const preview=!settings.hidden
 const outfit=(preview?avatar.previewOutfit():null)??look.outfit
 if(renderedLook!==look||renderedOutfit!==outfit){
  usta.dispose();usta=createUsta({...look,outfit})
  ;(preview?portrait:scene).add(usta.root)
  renderedLook=look;renderedOutfit=outfit
 }
 const {root,head,arms,legs}=usta
 root.visible=preview||(!menu&&(spectator?.showSkin??true)&&!introActive()&&!entranceActive()&&!washActive()&&!computerFocused()&&!kitchenBusy())
 head.visible=preview||!!spectator
 const stride=preview?0:Math.sin(p.phase*.5)*Math.min(1,Math.hypot(p.vx,p.vz)/3)
 for(let i=0;i<2;i++){
 const swing=stride*(i?1:-1)
 arms[i].rotation.x=-.06+swing*.27
 legs[i].rotation.x=-swing*.36
 }
 if(preview){
 animateCharacter(usta)
 root.position.set(0,0,0);root.scale.setScalar(1)
 const rotation=editor.hidden?{angle:Math.sin(now*.00052)*.33,manual:false}:avatar.rotation(now,elapsed)
 root.rotation.y=rotation.angle
 head.rotation.y=rotation.manual?0:-root.rotation.y*.53
 head.rotation.z=.045
 lens.aspect=cam.aspect
 const wide=innerWidth>=820
 avatarZoom=T.MathUtils.damp(avatarZoom,avatar.headCloseup()?1:0,8,Math.min(elapsed,.08))
 const fullDistance=wide?3.55:Math.max(6,3.8/cam.aspect)
 const headDistance=wide?1.27:Math.max(2.12,1.2/cam.aspect)
 lens.position.set(0,T.MathUtils.lerp(1.16,1.62,avatarZoom),T.MathUtils.lerp(fullDistance,headDistance,avatarZoom))
 lens.lookAt(0,T.MathUtils.lerp(.92,1.62,avatarZoom),0)
 lens.setViewOffset(innerWidth,innerHeight,wide?-innerWidth*.225:0,wide?0:innerHeight*.23,innerWidth,innerHeight)
 renderer.render(portrait,lens)
 }else{
 root.rotation.y=p.yaw+Math.PI
 root.position.set(p.x+.269*Math.sin(p.yaw),p.y,p.z+.269*Math.cos(p.yaw))
 root.scale.set(.86,p.eye/1.65,.86)
 if(spectator||thirdPerson()){
 root.position.set(p.x,p.y,p.z);root.scale.setScalar(1)
 }
 animateCharacter(usta)
 if(spectator)head.rotation.x=p.pitch
 if(emotePlaying())animateCamera(cam)
 renderWithLightVolumes(renderer,scene,cam)
 }
}
requestAnimationFrame(draw)
