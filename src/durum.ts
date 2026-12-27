import * as T from 'three'

export function durumBread(){
 const geometry=new T.CylinderGeometry(.185,.185,.006,40,1,false)
 const positions=geometry.attributes.position
 for(let i=0;i<positions.count;i++){
  const angle=Math.atan2(positions.getZ(i),positions.getX(i))
  const radius=1+.016*Math.sin(5*angle)+.01*Math.cos(9*angle)
  positions.setXYZ(i,positions.getX(i)*radius,positions.getY(i)+.0015*Math.sin(6*angle),positions.getZ(i)*radius)
 }
 geometry.computeVertexNormals()
 const surface=document.createElement('canvas')
 surface.width=surface.height=128
 const ctx=surface.getContext('2d')!
 ctx.fillStyle='#efcf94'
 ctx.fillRect(0,0,128,128)
 let seed=42
 const random=()=> (seed=seed*16807%2147483647)/2147483647
 for(let i=0;i<380;i++){
  const size=i<65?2+random()*4:.8
  const x=random()*128,y=random()*128
  ctx.fillStyle=i%3?'#ae622c66':'#fff0bd99'
  ctx.beginPath()
  ctx.ellipse(x,y,size,size*.68,random()*3,0,Math.PI*2)
  ctx.fill()
  if(i<65){
   ctx.fillStyle='#93482088'
   ctx.fillRect(x-1,y-1,size*.7,2)
  }
 }
 const map=new T.CanvasTexture(surface)
 map.colorSpace=T.SRGBColorSpace
 map.magFilter=T.NearestFilter
 return new T.Mesh(geometry,new T.MeshLambertMaterial({map}))
}

export function rolledDurum(grilled:boolean,contents:readonly number[]=[]){
 const roll=new T.Group()
 const bread=durumBread()
 const material=bread.material
 bread.geometry.dispose()
 if(grilled)material.color.setHex(0xda984f)
 const shell=new T.Mesh(new T.CylinderGeometry(.065,.056,.305,32,12,true,Math.PI),material)
 material.side=T.DoubleSide
 shell.name='flatbreadRoll'
 roll.add(shell)
 const base=new T.Mesh(new T.CircleGeometry(.056,16),material)
 base.rotation.x=Math.PI/2
 base.position.y=-.152
 roll.add(base)

 // Use the prep counter ingredient IDs and preserve extra portions.
 const palette=[0xd33821,0x8abd46,0xf1e7de,0x82235a,0x518538,0x97421b,0xfff7ce,0xd5401c,0x89a64c,0xffc32a,0xf1bd23]
 // Keep the same arrangement when rebuilding a saved dish or its ticket.
 let seed=[...contents].sort((a,b)=>a-b).reduce((n,id)=>(Math.imul(n,31)+id+1)>>>0,73)
 function random(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return seed/4294967296
 }
 const portions=contents.filter(id=>id<6||id===9)
 const dressings=contents.filter(id=>id>=6&&id!==9)
 const filling=new T.MeshLambertMaterial({flatShading:true})
 const transform=new T.Object3D()
 const tint=new T.Color()
 // A continuous tapered center closes gaps between individual ingredients.
 if(contents.length){
  const core=new T.CylinderGeometry(.054,.046,.302,20,12)
  const colors=[]
  for(let i=0;i<core.attributes.position.count;i++){
   const choices=portions.length?portions:dressings
   tint.setHex(palette[choices[Math.floor(random()*choices.length)]])
   colors.push(tint.r,tint.g,tint.b)
  }
  core.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  roll.add(new T.Mesh(core,new T.MeshLambertMaterial({vertexColors:true,flatShading:true})))
 }
 const shapes=[
  new T.CylinderGeometry(.012,.012,.005,10),
  new T.BoxGeometry(.012,.009,.023),
  new T.DodecahedronGeometry(.011),
  new T.SphereGeometry(.007,8,5)
 ]
 const batches=shapes.map(()=>[] as number[])
 const count=Math.max(32,portions.length*5)
 for(let i=0;portions.length&&i<count;i++){
  const id=portions[i%portions.length]
  batches[[0,2,4].includes(id)?0:[3,5].includes(id)?1:2].push(id)
 }
 for(const id of dressings)for(let i=0;i<12;i++)batches[3].push(id)
 batches.forEach((ids,kind)=>{
  if(!ids.length)return
  const mesh=new T.InstancedMesh(shapes[kind],filling,ids.length*13)
  for(let layer=0;layer<13;layer++){
   const front=layer===12
   for(const [i,id] of ids.entries()){
    const angle=random()*Math.PI*2
    const radius=(.039+layer*.0007)*Math.sqrt(random())
    const y=front?.153+random()*.009+(kind===3?.009:0):-.137+layer*.024+(random()-.5)*.012
    transform.position.set(radius*Math.cos(angle),y,radius*Math.sin(angle))
    transform.rotation.set(random()*2.5,random()*6.28,random()*2.5)
    transform.scale.set(.74+random()*.44,.75+random()*.45,.78+random()*.38)
    transform.updateMatrix()
    const slot=layer*ids.length+i
    mesh.setMatrixAt(slot,transform.matrix)
    mesh.setColorAt(slot,tint.setHex(palette[id]).multiplyScalar(.84+.22*random()))
   }
  }
  roll.add(mesh)
 })
 if(grilled){
  const char=new T.MeshLambertMaterial({color:0x71391d})
  for(let i=-3;i<=3;i++){
   const stripe=new T.Mesh(new T.CylinderGeometry(.0615+i*.0012,.0612+i*.0012,.008,16,1,true),char)
   stripe.position.y=i*.036
   roll.add(stripe)
  }
 }
 const paper=new T.Mesh(new T.CylinderGeometry(.068,.060,.18,32,1,false),new T.MeshLambertMaterial({color:0xfff3d9,side:T.DoubleSide}))
 paper.position.y=-.066
 paper.name='sleeve'
 roll.add(paper)
 roll.rotation.set(-.58,0,-.36)
 return roll
}
