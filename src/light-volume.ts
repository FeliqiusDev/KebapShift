import * as T from 'three'
import {street} from './layout'

const volumes=new T.Scene()
const bounds=new T.BoxGeometry(2,1,2)
const target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
const screen=new T.Camera()
const copy=new T.Scene()
const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
 uniforms:{
  image:{value:target.texture},opaqueDepth:{value:target.depthTexture},
  worldFromClip:{value:new T.Matrix4()},
  fogColor:{value:new T.Color()},fogRange:{value:new T.Vector2(street.fogStart,street.fogEnd)}
 },depthTest:false,depthWrite:false,
 vertexShader:`
  varying vec2 uvScreen;
  void main(){uvScreen=uv;gl_Position=vec4(position.xy,0.0,1.0);}`,
 fragmentShader:`
  uniform sampler2D image;
  uniform sampler2D opaqueDepth;
  uniform mat4 worldFromClip;
  uniform vec3 fogColor;
  uniform vec2 fogRange;
  varying vec2 uvScreen;
  void main(){
   gl_FragColor=texture2D(image,uvScreen);
   float depth=texture2D(opaqueDepth,uvScreen).r;
   if(depth<1.0){
    vec4 world=worldFromClip*vec4(uvScreen*2.0-1.0,depth*2.0-1.0,1.0);
    vec3 surface=world.xyz/world.w;
    float streetFog=smoothstep(fogRange.x,fogRange.y,abs(surface.x))*(1.0-smoothstep(-8.0,-6.0,surface.z));
    float forestFog=max(smoothstep(26.0,42.0,abs(surface.x)),smoothstep(20.0,34.0,surface.z));
    float fog=max(max(streetFog,forestFog),smoothstep(22.0,33.0,-surface.z));
    // Blend the two street haze layers by surface depth, including through tree crowns.
    float haze=0.56*smoothstep(17.45,25.0,-surface.z);
    haze+=0.94*(1.0-haze)*smoothstep(25.0,33.0,-surface.z);
    fog=max(fog,haze*(1.0-smoothstep(2.15,9.35,surface.y)));
    gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fog);
   }
   #include <colorspace_fragment>
  }`
}))
quad.frustumCulled=false
copy.add(quad)

export type LightFace={width:number,depth:number,spacing?:number}
export function lightVolume(color:T.Color,origin:T.Vector3,aim:T.Vector3,angle:number,strength:number,face?:LightFace,parent:T.Object3D=volumes){
 const axis=aim.clone().sub(origin)
 const length=axis.length(),radius=length*Math.tan(angle*.84)
 const halfWidth=(face?.width??0)/2,halfDepth=(face?.depth??0)/2,offset=(face?.spacing??0)/2
 const width=radius+halfWidth,depth=radius+halfDepth+offset
 const localEye=new T.Vector3(),clip=new T.Vector2()
 const beam=new T.Mesh(bounds,new T.ShaderMaterial({
  uniforms:{
   tint:{value:color},strength:{value:strength},opaqueDepth:{value:target.depthTexture},
   viewport:{value:new T.Vector2()},clip:{value:clip},localEye:{value:localEye},
   crossSection:{value:new T.Vector2(width/radius,depth/radius)},
   sourceHalf:{value:new T.Vector2(halfWidth/radius,halfDepth/radius)},sourceOffset:{value:offset/radius}
  },
  transparent:true,depthTest:false,depthWrite:false,side:T.BackSide,
  vertexShader:`
   varying vec3 exitPoint;
   varying float exitDepth;
   void main(){
    vec4 view=modelViewMatrix*vec4(position,1.0);
    exitPoint=position;
    exitDepth=-view.z;
    gl_Position=projectionMatrix*view;
   }`,
  fragmentShader:`
   #include <common>
   #include <packing>
   uniform sampler2D opaqueDepth;
   uniform vec2 viewport,clip;
   uniform vec3 tint,localEye;
   uniform vec2 crossSection,sourceHalf;
   uniform float strength,sourceOffset;
   varying vec3 exitPoint;
   varying float exitDepth;
   void main(){
    vec3 ray=exitPoint-localEye;
    vec3 reciprocal=mix(vec3(-1.0),vec3(1.0),step(vec3(0.0),ray))/max(abs(ray),vec3(0.00001));
    vec3 nearFace=(vec3(-1.0,-0.5,-1.0)-localEye)*reciprocal;
    vec3 farFace=(vec3(1.0,0.5,1.0)-localEye)*reciprocal;
    vec3 entry=min(nearFace,farFace);
    float start=max(0.0,max(entry.x,max(entry.y,entry.z)));
    float depth=texture2D(opaqueDepth,gl_FragCoord.xy/viewport).r;
    float end=min(1.0,-perspectiveDepthToViewZ(depth,clip.x,clip.y)/exitDepth);
    if(end<=start)discard;
    // Integrate through the air up to the first opaque surface.
    const int steps=16;
    float increment=(end-start)/float(steps);
    float density=0.0;
    for(int i=0;i<steps;i++){
     vec3 samplePoint=localEye+ray*(start+(float(i)+0.5)*increment);
     float down=0.5-samplePoint.y;
     float spread=max(0.025,down);
     // Spread outward from the nearest point of the luminous face or tube pair.
     vec2 crossPoint=abs(samplePoint.xz*crossSection);
     crossPoint.y=abs(crossPoint.y-sourceOffset);
     float radial=length(max(crossPoint-sourceHalf,0.0))/spread;
     float edge=1.0-smoothstep(0.18,1.0,radial);
     float nearFade=sourceHalf.x>0.0?0.035:0.08;
     float axial=smoothstep(0.0,nearFade,down)*(1.0-smoothstep(0.48,1.0,down));
     density+=edge*edge*axial/(0.55+down*down);
    }
    float opticalDepth=density*increment*length(ray)*strength;
    gl_FragColor=vec4(tint,1.0-exp(-opticalDepth));
    #include <colorspace_fragment>
   }`
 }))
 beam.position.copy(origin).addScaledVector(axis,.5)
 beam.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),axis.normalize())
 beam.scale.set(width,length,depth)
 beam.onBeforeRender=(_renderer,_scene,camera)=>{
  const perspective=camera as T.PerspectiveCamera
  clip.set(perspective.near,perspective.far)
  localEye.setFromMatrixPosition(camera.matrixWorld)
  beam.worldToLocal(localEye)
  beam.material.uniforms.viewport.value.set(target.width,target.height)
 }
 parent.add(beam)
 return beam
}
export function lightVolumeGroup(){
 const group=new T.Group()
 volumes.add(group)
 return group
}

let initialized=false
export function renderWithLightVolumes(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.PerspectiveCamera){
 if(!initialized){
  if(renderer.extensions.has('EXT_color_buffer_float'))target.texture.type=T.HalfFloatType
  initialized=true
 }
 const {width,height}=renderer.domElement
 if(width!==target.width||height!==target.height)target.setSize(width,height)
 renderer.setRenderTarget(target)
 renderer.render(scene,camera)
 renderer.setRenderTarget(null)
 quad.material.uniforms.worldFromClip.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse)
 quad.material.uniforms.fogColor.value.copy(scene.background as T.Color)
 renderer.render(copy,screen)
 const autoClear=renderer.autoClear
 renderer.autoClear=false
 renderer.render(volumes,camera)
 renderer.autoClear=autoClear
}
