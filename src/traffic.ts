import * as T from 'three'
import {box,cyl,group,shape} from './art'

const colors=['#8c4d44','#487565','#8d7643','#596f90','#8d8a82','#664c67']
const carLimit=28
const cars:{root:T.Group;body:T.MeshLambertMaterial;velocity:number}[]=[]
const nextInterval=()=>10+Math.random()*5
let arrival=nextInterval()

export function buildTraffic(){
 for(const hatchback of [true,false]){
  const root=new T.Group()
  root.name='streetCar';root.visible=false;group(root)
  const length=hatchback?3.5:4.25,width=hatchback?1.54:1.72,end=length/2
  const body=box(0,.39,0,length,.51,width,colors[0]).material as T.MeshLambertMaterial
  box(0,.26,0,length+.06,.13,width+.025,'#2d3237')
  const cabin=new T.BoxGeometry(hatchback?1.96:2.26,.46,width*.89)
  const vertices=cabin.attributes.position
  for(let i=0;i<vertices.count;i++)if(vertices.getY(i)>0){
   vertices.setX(i,vertices.getX(i)*(vertices.getX(i)>0?.64:.84)-.09)
   vertices.setZ(i,vertices.getZ(i)*.83)
  }
  cabin.computeVertexNormals()
  shape(cabin,-.11,.86,0,1,1,1,'#3e4f61')
  box(-.23,1.091,0,hatchback?1.49:1.7,.05,width*.74,'#555c64')
  for(const zSide of [-1,1]){
   const z=zSide*width/2
   for(const xSide of [-1,1]){
    const x=xSide*(end-.61)
    cyl(x,.234,z,.26,.17,'#171a20').rotation.x=Math.PI/2
    cyl(x,.234,z+zSide*.093,.132,.022,'#7c8086').rotation.x=Math.PI/2
   }
   box(.36,.67,z*.92,.17,.07,.14,'#32343c')
   box(end+.012,.46,z*.76,.043,.144,.28,'#fff0c8','lit')
   box(-end-.015,.45,z*.76,.045,.111,.24,'#ed5a44','lit')
  }
  box(end+.008,.36,0,.045,.118,width*.41,'#292d34')
  box(-end-.022,.42,0,.041,.087,.33,'#bbb69b')
  group(null)
  cars.push({root,body,velocity:0})
 }
}

function enter(car:typeof cars[number],direction:number){
 car.root.position.set(-direction*carLimit,-.022,direction>0?-12.65:-15.35)
 car.root.rotation.y=direction>0?0:Math.PI
 car.body.color.set(colors[Math.floor(Math.random()*colors.length)])
 car.velocity=direction*(8+Math.random()*3)
 car.root.visible=true
}

export function trafficFrame(dt:number){
 for(const car of cars)if(car.root.visible){
  car.root.position.x+=car.velocity*dt
  if(car.root.position.x*car.velocity>=carLimit*Math.abs(car.velocity))car.root.visible=false
 }
 arrival-=dt
 if(arrival>0||cars.length<2)return
 arrival=nextInterval()
 const first=Math.random()<.5?0:1,direction=Math.random()<.5?-1:1
 enter(cars[first],direction)
 if(Math.random()<.26)enter(cars[1-first],-direction)
}
