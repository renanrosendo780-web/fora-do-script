import * as T from './vendor/three.js'
import {buildModel} from './models.js'
import {room,locations,rotations} from './room.js'
import {vec,release} from './optics.js'

const ids=Object.keys(locations)
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
const mix=(a,b,t)=>a+(b-a)*t
const smooth=t=>t*t*(3-2*t)
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const origin=()=>vec(0,0,0)

export function createScene(canvas,callbacks) {
  const context=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'})
  if (!context) throw new Error('WebGL2 indisponível')
  const renderer=new T.WebGLRenderer({canvas,context,antialias:true,alpha:false})
  renderer.outputColorSpace=T.SRGBColorSpace
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.06,68)
  const ray=new T.Raycaster()
  let width=0,height=0,small=false,selected='bancada',focus=false,spread=0
  let frame=0,suspended=false,lost=false,animation,hover='',drag
  const models=new Map()
  const roomSet=room(scene,canvas.clientWidth<760)
  const rotation=Object.fromEntries(ids.map(k=>[k,{yaw:0,pitch:0}]))
  const vantage={pos:origin(),look:origin(),solo:0}
  function invalidate(){
    if (!frame && !lost && !suspended && !document.hidden && document.hasFocus()) frame=requestAnimationFrame(draw)
  }
  function project(point){
    const v=point.clone().project(camera)
    return {x:(.5+v.x*.5)*width,y:(.5-v.y*.5)*height}
  }
  function syncModels(){
    for(const id of ids){
      if (small && id!==selected){
        if(models.has(id)) release(models.get(id).root)
        models.delete(id)
      }else if(!models.has(id)){
        models.set(id,buildModel(scene,id,invalidate))
      }
    }
  }
  function goal(){
    const [x,y,z]=locations[selected]
    const aspect=width/height
    if(!focus&&!small){
      const distance=14.45*Math.max(1,1.56/aspect)
      return {pos:vec(0,1.46+distance*.192,distance),look:vec(0,1.46,0),solo:0}
    }
    const wide=width>=760 && aspect>=1.12
    const dist=selected==='hq' ? Math.max(5.84,3.87/aspect) :
      Math.max(wide ? 7.7 : 8.37,(focus ? 5.25 : 5.87)/aspect)
    const left=selected==='hq'?.25:0
    return {pos:vec(x+dist*left,y+dist*(selected==='hq'?.054:.141),z+dist),
      look:vec(x,y-dist*(focus?.063:.019),z),solo:1}
  }
  function move(instant=false){
    const target=goal()
    const snap=instant||reduced.matches||suspended
    if(snap){
      animation=null
      Object.assign(vantage,target)
    } else {
      animation={from:{pos:vantage.pos.clone(),look:vantage.look.clone(),solo:vantage.solo},to:target,start:performance.now(),duration:560}
    }
    invalidate()
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight
    if (!w||!h||w===width&&h===height) return
    width=w;height=h
    small=w<760||w/h<1.12
    canvas.parentElement.classList.toggle('compact',small)
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,small?1.45:1.6,Math.sqrt(2450000/(w*h))))
    renderer.setSize(w,h,false)
    camera.aspect=w/h
    camera.updateProjectionMatrix()
    syncModels()
    move(true)
    callbacks.layout?.(small)
  }

  function positionModels(){
    const {solo}=vantage
    const poses={},tags=[]
    for(const id of ids){
      const active=id===selected
      const hide=!active && (small||solo>.995)
      roomSet.projectors[id] && (roomSet.projectors[id].visible=!hide)
      if(id==='hq') roomSet.cabinet.visible=!hide
      if (!models.has(id)) continue
      const {root,components}=models.get(id)
      root.visible=!hide
      if (hide) continue
      const [x,y,z]=locations[id]
      root.position.set(x,y,z)
      const rot=rotation[id]
      root.rotation.set(rot.pitch,rotations[id]+rot.yaw,0,'YXZ')
      root.scale.setScalar(active ? 1 : 1-solo)
      const t=active&&focus ? spread/100 : 0
      const radius=vantage.pos.distanceTo(vantage.look)*Math.tan(camera.fov*Math.PI/360)
      const span=radius*camera.aspect
      const stacked=small && camera.aspect<.86
      for (const [i,{node,size,center}] of components.entries()){
        const count=components.length
        const right=stacked ? count===3&&i===2?0:(i%2-.5)*span*.97 :
          (i-(count-1)/2)*Math.min(2.28,span*1.81/count)
        const up=stacked ? (i<2 ? .228:-.206)*radius : .08
        const inner=stacked ? Math.min(span*.77,radius*.296) : Math.min(1.71,span*1.46/count)
        const scale=1+t*(Math.min(1.29,inner/Math.max(size.x,size.y,size.z)) - 1)
        const relative=vec(right,up,0).applyQuaternion(root.quaternion.clone().invert())
        node.scale.setScalar(scale)
        node.position.copy(relative).addScaledVector(center,-scale).multiplyScalar(t)
        if(t>0) {
          const point=vec(x+right,y+up,z)
          point.y-=stacked ? radius*.182: Math.min(.99,radius*.39)
          tags.push({...project(point),key:node.name})
        }
      }
      if (!small&&!focus) {
        const point=id==='hq'?vec(x,y-1.72,z+.74):vec(x,3.64,z)
        poses[id]=project(point)
      }
    }
    callbacks.place?.(poses,tags)
  }

  function draw(ms=performance.now()){
    frame=0
    if(lost||suspended||document.hidden) return
    if(animation) {
      const {from,to,start,duration}=animation
      const t=smooth(clamp((ms-start)/duration,0,1))
      vantage.pos.lerpVectors(from.pos,to.pos,t)
      vantage.look.lerpVectors(from.look,to.look,t)
      vantage.solo=mix(from.solo,to.solo,t)
      if(t<1) invalidate()
      else animation=null
    }
    camera.position.copy(vantage.pos)
    camera.lookAt(vantage.look)
    camera.updateMatrixWorld()
    positionModels()
    renderer.render(scene,camera)
    canvas.dataset.ready=animation?'moving':'still'
    canvas.dispatchEvent(new Event('roomrender'))
  }

  function pick(clientX,clientY){
    const rect=canvas.getBoundingClientRect()
    const xy=new T.Vector2((clientX-rect.left)/rect.width*2-1,1-(clientY-rect.top)/rect.height*2)
    ray.setFromCamera(xy,camera)
    const roots=[]
    for (const {root,id} of models.values()) {
      if(root.visible && (!focus||id===selected)) roots.push(root)
    }
    return ray.intersectObjects(roots,true).find(hit=>hit.object.isMesh && hit.object.userData.part)
  }
  function start(e){
    if (!e.isPrimary||e.button!==0||animation) return
    const hit=pick(e.clientX,e.clientY)
    const id=hit?.object.userData.key || ((small||focus)?selected:null)
    if(!id) return
    drag={id,hit,pointer:e.pointerId,x:e.clientX,y:e.clientY,rot:{...rotation[id]},moved:false}
    canvas.setPointerCapture(e.pointerId)
  }
  function motion(e){
    if (!drag){
      if (e.pointerType!=='mouse' || animation) return
      const data=pick(e.clientX,e.clientY)?.object.userData
      const key=data?.key||''
      canvas.style.cursor=key?'pointer':(small||focus?'grab':'default')
      if (key!==hover) {hover=key;callbacks.hover?.(key)}
      return
    }
    if (e.pointerId!==drag.pointer) return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(Math.hypot(dx,dy)>5) drag.moved=true
    if(!drag.moved) return
    canvas.style.cursor='grabbing'
    rotation[drag.id].yaw=drag.rot.yaw+dx*(small?.015:.011)
    rotation[drag.id].pitch=clamp(drag.rot.pitch+dy*.007,-1.09,1.09)
    invalidate()
  }
  function end(e){
    if (!drag||e.pointerId!==drag.pointer) return
    const {hit,moved}=drag
    drag=null
    canvas.style.cursor=''
    if (!hit || moved) return
    const object=hit.object, {key,part}=object.userData
    canvas.dispatchEvent(new CustomEvent('meshselect',{detail:{key,part,face:hit.faceIndex,triangles:(object.geometry.index||object.geometry.attributes.position).count/3}}))
    if(!focus) callbacks.select(key)
    else if(spread>0 || key==='hq') callbacks.part(part)
    else callbacks.activate(key)
  }
  canvas.addEventListener('pointerdown',start)
  canvas.addEventListener('pointermove',motion)
  canvas.addEventListener('pointerup',end)
  canvas.addEventListener('lostpointercapture',()=>{drag=null})
  canvas.addEventListener('pointerleave',()=>{hover='';callbacks.hover?.('')})
  function pause() {
    cancelAnimationFrame(frame)
    frame=0
    drag=null
  }
  function resume(){ resize(); invalidate() }
  const observer=new ResizeObserver(resize)
  observer.observe(canvas)
  document.addEventListener('visibilitychange',()=>document.hidden?pause():resume())
  window.addEventListener('blur',pause)
  window.addEventListener('focus',resume)
  window.addEventListener('pageshow',resume)
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;pause();callbacks.fallback()})
  canvas.addEventListener('webglcontextrestored',()=>{lost=false;callbacks.restore();resume()})
  resize()
  draw()

  return {
    select(id,detail=false,amount=0,instant=false) {
      if (selected!==id || !detail) rotation[id]={yaw:0,pitch:0}
      selected=id
      focus=detail
      spread=amount
      syncModels()
      move(instant)
    },
    rotate(yaw,pitch=0) {
      rotation[selected].yaw+=yaw
      rotation[selected].pitch=clamp(rotation[selected].pitch+pitch,-1.09,1.09)
      invalidate()
    },
    split(n){spread=n;invalidate()},
    pause(on){suspended=on;if(on)pause();else resume()},
    inspect(){
      return [...models.values()].map(({id,root,components})=>({
        id,visible:root.visible,rotation:root.rotation.toArray().slice(0,3),
        parts:components.map(({node,size,center})=>{
          let triangles=0,meshes=0,normals=true
          node.traverse(o=>{
            if(!o.isMesh) return
            meshes++
            triangles+=(o.geometry.index||o.geometry.attributes.position).count/3
            normals&&=!!o.geometry.attributes.normal
          })
          return {part:node.name,extent:size.toArray(),meshes,triangles,normals,projected:project(node.localToWorld(center.clone()))}
        })
      }))
    }
  }
}
