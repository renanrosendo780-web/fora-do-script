import * as T from './vendor/three.js'
export const tau = Math.PI * 2
export const vec = (x=0,y=0,z=0) => new T.Vector3(x,y,z)

export function add(parent, object, x=0,y=0,z=0) {
  parent.add(object)
  object.position.set(x,y,z)
  return object
}
export const group = (parent,...at) => add(parent, new T.Group(),...at)
export const solid = (parent,geo,mat,...at) => add(parent,new T.Mesh(geo,mat),...at)
export const box = (parent,mat,w,h,d,...at) => solid(parent,new T.BoxGeometry(w,h,d),mat,...at)
export const drum = (parent,mat,r,h,y,n=64,top=r) => solid(parent,new T.CylinderGeometry(top,r,h,n),mat,0,y)
export const ball = (parent,mat,r,...at) => solid(parent,new T.SphereGeometry(r,24,16),mat,...at)
export function hoop(parent,mat,r,tube,y=0,arc=tau,segments=72) {
  const mesh=solid(parent,new T.TorusGeometry(r,tube,6,Math.ceil(segments*arc/tau)),mat,0,y)
  mesh.rotation.x=Math.PI/2
  return mesh
}
export function link(parent,mat,from,to,r) {
  const a=vec(...from), b=vec(...to)
  const line=solid(parent,new T.CylinderGeometry(r,r,a.distanceTo(b),6),mat)
  line.position.copy(a).lerp(b,.5)
  line.quaternion.setFromUnitVectors(vec(0,1),b.sub(a).normalize())
  return line
}
export function edges(parent,mesh,mat,threshold=18) {
  const wire=add(parent,new T.LineSegments(new T.EdgesGeometry(mesh.geometry,threshold),mat))
  wire.position.copy(mesh.position)
  wire.quaternion.copy(mesh.quaternion)
  wire.scale.copy(mesh.scale)
  return wire
}
export function slab(parent,mat,w,h,d,bevel,y) {
  const a=w/2,b=d/2,c=bevel
  const path=new T.Shape([[-a+c,-b],[a-c,-b],[a,-b+c],[a,b-c],[a-c,b],[-a+c,b],[-a,b-c],[-a,-b+c]].map(([x,z])=>new T.Vector2(x,z)))
  path.closePath()
  const g=new T.ExtrudeGeometry(path,{depth:h,bevelSegments:1,bevelSize:Math.min(.028,h*.14),bevelThickness:Math.min(.028,h*.14)})
  g.rotateX(-Math.PI/2)
  g.center()
  return solid(parent,g,mat,0,y)
}

export const metal=(color,specular=0x63849e,shininess=48) => new T.MeshPhongMaterial({color,specular,shininess,flatShading:false})
export const lit=(color,opacity=1) => new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity===1,side:T.DoubleSide})
export const ink=(color,opacity=.9) => new T.LineBasicMaterial({color,transparent:true,opacity,depthWrite:false})

// The curved surface and facet normals drive the glow. Fine bands are locked to
// object space so a paused object stays perfectly still.
export function glass(tint, strength=.85) {
  return new T.ShaderMaterial({
    transparent:true, depthWrite:false, side:T.FrontSide,
    uniforms:{tint:{value:new T.Color(tint).convertLinearToSRGB()},power:{value:strength}},
    vertexShader:`
      varying vec3 eye, n, point;
      void main(){
        vec4 v = modelViewMatrix*vec4(position,1.);
        eye=-v.xyz; n=normalMatrix*normal; point=position;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      uniform vec3 tint;
      uniform float power;
      varying vec3 eye,n,point;
      void main(){
        vec3 normal = normalize(n);
        float facing = abs(dot(normalize(eye),normal));
        float edge = pow(1.-facing,1.7);
        float light = dot(normal,normalize(vec3(-.46,.8,.42)))*.5+.5;
        float bars = .5+.5*cos((point.y+.09*point.x)*218.);
        float stripe = .10*bars*(1.-smoothstep(.012,.028,fwidth(point.y)));
        vec3 c = tint*(.34+.38*light+edge*.8+stripe)+vec3(.28,.44,.48)*edge*edge;
        gl_FragColor=vec4(c,clamp((.42+edge*.7+.19*light+stripe)*power,0.,.98));
      }`
  })
}
export function beam(parent,tint,r0,r1,height,y,opacity=.13) {
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    uniforms:{tint:{value:new T.Color(tint).convertLinearToSRGB()},amount:{value:opacity}},
    vertexShader:`varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;uniform vec3 tint;uniform float amount;
      void main(){
        float fibers= .75+.15*sin(p.x*188.4956)+.1*sin(p.x*439.823);
        gl_FragColor=vec4(tint,amount*pow(1.-p.y,1.6)*fibers);
      }`
  })
  return solid(parent,new T.CylinderGeometry(r1,r0,height,48,1,true),mat,0,y+height/2)
}

function radial() {
  const c=document.createElement('canvas')
  c.width=c.height=192
  const ctx=c.getContext('2d'), light=ctx.createRadialGradient(96,96,0,96,96,96)
  for (const [r,a] of [[0,1],[.09,.87],[.24,.46],[.42,.21],[.7,.06],[1,0]]) light.addColorStop(r,'rgba(255,255,255,'+a+')')
  ctx.fillStyle=light
  ctx.fillRect(0,0,192,192)
  return new T.CanvasTexture(c)
}
let soft
export function glow(parent,tint,width,height,opacity,x=0,y=0,z=0,flat=false) {
  soft ??= radial()
  const params={color:tint,map:soft,transparent:true,depthWrite:false,opacity,blending:T.AdditiveBlending}
  const item=flat ? solid(parent,new T.PlaneGeometry(1,1),new T.MeshBasicMaterial(params),x,y,z) :
    add(parent,new T.Sprite(new T.SpriteMaterial(params)),x,y,z)
  if (flat) item.rotation.x=-Math.PI/2
  item.scale.set(width,height,1)
  return item
}

// Bake only rigid neighbours into shared draw calls. Articulated components
// keep independent pivots and remain raycastable meshes.
export function batch(node) {
  const buckets=new Map()
  node.updateWorldMatrix(true,true)
  const back=node.matrixWorld.clone().invert()
  node.traverse(mesh=>{
    if ((!mesh.isMesh && !mesh.isLineSegments) || mesh.material.transparent || mesh.userData.keep) return
    const id=mesh.material.uuid
    if (!buckets.has(id)) buckets.set(id,[])
    buckets.get(id).push(mesh)
  })
  for (const list of buckets.values()) {
    if (list.length<2) continue
    const pieces=list.map(obj=>{
      const geo=obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry.clone()
      geo.applyMatrix4(back.clone().multiply(obj.matrixWorld))
      return geo
    })
    const geometry= T.mergeGeometries(pieces)
    pieces.forEach(g=>g.dispose())
    if (!geometry) continue
    solid(node,geometry,list[0].material)
    for (const obj of list) {
      obj.removeFromParent()
      obj.geometry.dispose()
    }
  }
}
export function release(node) {
  const geometries=new Set(), materials=new Set()
  node.traverse(obj=>{
    if (obj.geometry && !obj.isSprite) geometries.add(obj.geometry)
    if (obj.material) materials.add(obj.material)
  })
  geometries.forEach(g=>g.dispose())
  materials.forEach(m=>{if(m.map && m.map!==soft) m.map.dispose();m.dispose()})
  node.removeFromParent()
}
