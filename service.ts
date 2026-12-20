import {cook,mealFrame,resetMeal,occupied,useLoose,canWash,startWash,washActive,cuttingKnife,strikeGuest} from './cooking'
import * as T from 'three'
import {controls,targets,stream,props,switchKey,ceiling,tubes,clockHands} from './environment'
import {doors,interact,player} from './world'
import {trace,place,canPlace,equipped,drawerTarget,storeInDrawer,looseItem} from './inventory'
import {waterFrame} from './water'
import {guestTarget} from './customer'
import {slide} from './audio'
import {supplyBox,openPackage} from './supply'
import {openComputer,computerHint,resetShop} from './computer'

const ray=new T.Raycaster()
ray.far=2.16
const center=new T.Vector2()
let focus='',lit=true
const names:Record<string,string>={tap:'Spülbecken',light:'Licht'}
function reachableGuest(){
 if(equipped()?.kind!=='knife')return null
 const hit=guestTarget(ray.ray)
 if(!hit)return null
 // Guests stand outside the building. A knife can only reach through the open hatch or from outside.
 if(player.x<4.58&&player.z>-3.58&&player.z<3.58&&player.x>-4.58){
 const hatch=doors.find(d=>d.id==='hatch')!
 if(!hatch.open||hatch.t<.95||ray.ray.direction.x<=0)return null
 const t=(4.5-ray.ray.origin.x)/ray.ray.direction.x
 if(t<0||t>hit.distance)return null
 const crossing=ray.ray.at(t,new T.Vector3())
 if(crossing.z<.02||crossing.z>.79||crossing.y<1.08||crossing.y>1.91)return null
 }
 return hit
}
export function aim(cam:T.PerspectiveCamera){
 ray.setFromCamera(center,cam)
 const object=trace(ray)
 const hits=ray.intersectObjects([...targets,...controls],false)
 focus=''
 const guest=reachableGuest()
 if(guest&&(!object.id||guest.distance<object.distance)){
 const label=strikeGuest(guest.index)
 if(label){focus='guest'+guest.index;return label}
 }
 if(object.id){
 focus=object.id;return useLoose(focus)
 }
 if(equipped()&&drawerTarget(ray)){
 focus='putAway';return equipped()!.label+' in Schublade legen'
 }
 for(const hit of hits){
 const id=hit.object.userData.id
 const o=doors.find(d=>d.id===id)
 if(o?.travel&&(player.z-o.z)*o.front<0)continue
 if((id==='light'||id==='tap'||id==='plate'||id.startsWith('sink'))&&player.z< -3.4)continue
 if((id==='cold'||id==='drinks')&&(player.z-o!.z)*o!.front<0)continue
 if((id==='cold'||id.startsWith('coldShelf')||id.startsWith('spitRack')||id.startsWith('supplyShelf'))&&player.z> -1.35)continue
 if((id==='paper'||id==='drinks')&&player.x>4.4)continue
 if(id==='hatch'&&occupied()){focus='';return 'Zuerst Döner abholen'}
 if(id==='computer'){focus=id;return computerHint()}
 if(id==='drinks'&&supplyBox(equipped())&&o?.open)continue
 if(!o&&!names[id]){
 if(id.startsWith('outdoorTrash')?(player.z> -3.57):(player.x>4.47||player.z>3.5||player.z< -3.5||player.x< -4.5))continue
 let station=id
 if(id==='toolBoard'){
 const z=ray.ray.direction.y<-.01?ray.ray.origin.z+(1.035-ray.ray.origin.y)/ray.ray.direction.y*ray.ray.direction.z:hit.point.z
 if(z<.48)station='toolBoardFar'
 }
 const label=cook(station)
 if(!label)continue
 focus=station;return label
 }
 focus=id
 if(id==='tap'){if(canWash())return 'Teller spülen';focus='';continue}
 if(names[id])return names[id]+(lit?' ausschalten':' einschalten')
 if(o)return o.label+(o.open?' schließen':' öffnen')
 }
 if(canPlace()){focus='place';return equipped()!.label+' ablegen'}
 return ''
}
function lights(){
 ceiling.forEach(l=>{if(!l.userData.power)l.userData.power=l.intensity;l.intensity=lit?l.userData.power:0})
 tubes.forEach(t=>(t.material as T.MeshBasicMaterial).color.set(lit?'#fff9de':'#535355'))

}
export function washUse(){if(focus.startsWith('loose')&&supplyBox(looseItem(focus))){openPackage(focus);return}if(focus==='tap'&&canWash()){player.vx=player.vz=0;startWash()}}
export function use(){
 if(washActive()||cuttingKnife())return
 const id=focus
 if(!id)return
 focus=''
 if(id.startsWith('guest')){const guest=reachableGuest();if(guest&&id==='guest'+guest.index)strikeGuest(guest.index,true);return}
 if(id==='place'){place();return}
 if(id.startsWith('loose')){useLoose(id,true);return}
 if(id==='putAway'){storeInDrawer(ray);return}
 if(id==='hatch'&&occupied())return
 if(id==='computer'){void openComputer();return}
 const o=doors.find(d=>d.id===id)
 if(o){interact(id);slide(o.x,o.z,!o.hinge);return}
 if(id==='light'){lit=!lit;lights()}
 else if(id==='tap'){if(canWash()){player.vx=player.vz=0;startWash()}}
 else cook(id,true)
 focus=''
}
let lastClock=0,clockTime=0
export function serviceFrame(cam:T.Camera,now:number){
 const dt=lastClock?Math.min(.10,Math.max(0,(now-lastClock)/1000)):0
 lastClock=now;clockTime+=dt
 const phase=clockTime%23
 const speed=phase<6?1:phase<9?120:phase<12?-90:phase<17?1:phase<19?250:-35
 clockHands.forEach((hand,i)=>hand.rotation.z-=dt*speed*Math.PI*2/(Math.abs(speed)>1?[480,120,60]:[43200,3600,60])[i])
 switchKey.rotation.x=T.MathUtils.lerp(switchKey.rotation.x,lit?.22:-.22,1-Math.exp(-dt*20))
 waterFrame(now,washActive())
 mealFrame(cam)
}
export function resetKitchen(){
 lit=true;lights();switchKey.rotation.x=.22;stream.visible=false;focus='';resetShop();resetMeal()
}
