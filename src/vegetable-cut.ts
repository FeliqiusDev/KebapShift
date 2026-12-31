import * as T from 'three'

// All vegetables retain the same transaction time. These profiles change the
// blade path, workpiece orientation and how the support hand feeds it.
export const cutProfiles=[
 {strokes:4,lift:.061,rock:.10,draw:.038,step:.101,gripY:.102,gripX:.054,gripZ:-.024,tilt:.08}, // tomato, draw through the skin
 {strokes:5,lift:.074,rock:.32,draw:.024,step:.097,gripY:.115,gripX:.045,gripZ:-.022,tilt:.32}, // lettuce, rock through the leaves
 {strokes:4,lift:.085,rock:.24,draw:.016,step:.090,gripY:.099,gripX:.048,gripZ:-.021,tilt:1.04}, // onion, crosswise rings
 {strokes:6,lift:.053,rock:.28,draw:.021,step:.099,gripY:.123,gripX:.053,gripZ:-.022,tilt:.47}, // cabbage, short shredding strokes
 {strokes:6,lift:.041,rock:.12,draw:.010,step:.138,gripY:.071,gripX:.065,gripZ:-.016,tilt:0}, // cucumber, even rounds
 {strokes:5,lift:.063,rock:.40,draw:.026,step:.103,gripY:.087,gripX:.052,gripZ:-.026,tilt:1.41} // pepper, flat sections cut into strips
]
const ease=T.MathUtils.smoothstep
export function vegetableCutPose(type:number,elapsed:number,duration:number){
 const profile=cutProfiles[type]
 const settle=ease(elapsed,.02,.28)
 const stroke=Math.max(0,elapsed-.29)/(duration-.29)*profile.strokes
 const phase=stroke%1
 const completed=Math.min(profile.strokes,Math.floor(stroke))
 const feed=(completed+ease(phase,.76,1))/profile.strokes
 const lift=ease(phase,0,.39)-ease(phase,.39,.76)
 const draw=ease(phase,.25,.81)
 const saw=type===0?Math.sin(phase*Math.PI*4)*.009:0
 return {
  profile,settle,completed,feed,lift,
  x:-profile.step*.53+profile.step*feed,
  z:profile.draw*(.5-draw)+saw,
  roll:profile.rock*lift,
  release:ease(duration-elapsed,0,.12)
 }
}
