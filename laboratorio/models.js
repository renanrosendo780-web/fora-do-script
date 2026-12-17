import * as T from './vendor/three.js'
import {add,group,solid,box,ball,drum,hoop,link,edges,slab,lit,metal,ink,glass,glow,tau,batch,vec} from './optics.js'

import {labels} from './catalog.js'
export const colors={tupa:0x4af6e0,bancada:0x5bdcff,jarvis:0x72b5ff,hq:0xffce83}

function materials(color) {
  return {
    color, blue:lit(color),white:lit(0xe1fcff),warm:lit(0xffc989),
    neon:glass(color,.94), clear:glass(color,.52), deep:glass(0x2178c9,.96),
    steel:metal(0x14344c,0x6efaff), dark:metal(0x071829), edge:ink(0xb3efff,.87),line:ink(color,.65)
  }
}

function contour(node,mesh,m) {edges(node,mesh,m);return mesh}
function dial(node,m,r,n,thickness=.016) {
  for (let i=0;i<n;i++) {
    const angle=i*tau/n
    const pin=box(node,i%5 ? m.blue : m.white,thickness,thickness,(i%5 ? .04 : .11),Math.sin(angle)*r,0,Math.cos(angle)*r)
    pin.rotation.y=angle
  }
}
function crystal(node,m,r,h,n=6) {
  const geo=new T.OctahedronGeometry(r)
  geo.scale(1,h/r,1)
  const mesh=solid(node,geo,m.neon)
  mesh.rotation.y=tau/n
  contour(node,mesh,m.edge)
  const seed=solid(node,new T.OctahedronGeometry(r*.56),m.blue)
  seed.scale.y=h/r
  seed.rotation.y=.24
  glow(node,m.color,r*5,r*5,.55)
}
function spark(node,m,r) {
  ball(node,m.white,r)
  glow(node,m.color,r*10,r*10,.95)
  glow(node,0xdeffff,r*4.5,r*4.5,.6,0,0,r)
}

// Observatory. The cap and the lens, the inclined orbital cage and the
// engraved lower instrument are three separate articulated assemblies.
function observatory(parts,m) {
  const {practice:top,mistakes:orbit,progress:foot}=parts
  const dome=solid(top,new T.SphereGeometry(.59,48,24,0,tau,0,Math.PI/2),m.clear,0,.32)
  dome.scale.y=.91
  drum(top,m.neon,.59,.62,.01)
  contour(top,drum(top,m.steel,.61,.10,.33,48,.585),m.edge)
  drum(top,m.blue,.613,.024,.302)
  for (let i=0;i<8;i++) {
    const meridian=group(top)
    meridian.rotation.y=i*tau/8
    const arch=solid(meridian,new T.TorusGeometry(.59,.008,5,22,Math.PI/2),m.blue,0,.32)
    arch.scale.y=.92
    link(meridian,m.steel,[.586,.32,0],[.586,-.28,0],.022)
  }
  drum(top,m.steel,.155,.085,.873,12,.115)
  hoop(top,m.white,.157,.014,.856)
  link(top,m.blue,[0,.89,0],[0,1.07,0],.014)
  ball(top,m.white,.042,0,1.07)
  spark(top,m,.19)
  const star=solid(top,new T.IcosahedronGeometry(.39,1),m.neon)
  star.rotation.z=.3
  contour(top,star,m.edge)
  for (const y of [-.21,-.11,.11,.21]) hoop(top,m.white,.43,.009,y)
  for (let i=0;i<2;i++) {
    const path=group(orbit)
    path.rotation.set(i ? .32 : -.4,i ? -.34 : .15,i ? -.67 : .51)
    const r=1.17-i*.13
    hoop(path,m.blue,r,.018)
    hoop(path,m.white,r+.046,.006)
    if (!i) dial(path,m,r+.075,64,.011)
    const lens=group(path,i ? .74*r : -.9*r,0,i ? .673*r : .436*r)
    spark(lens,m,i ? .077 : .098)
    hoop(lens,m.warm,.124,.012)
    ball(path,m.blue,.055,r,0,0)
  }
  contour(foot,drum(foot,m.deep,.48,.32,-.47,12,.59),m.edge)
  hoop(foot,m.white,.59,.016,-.303)
  drum(foot,m.steel,.53,.13,-.59,32,.58)
  const gauge=group(foot,0,-.52)
  dial(gauge,m,.59,42,.02)
  for (let i=0;i<3;i++) {
    const y=-.69-i*.105, r=.505-i*.10
    drum(foot,i===1 ? m.neon : m.steel,r-.055,.09,y,16,r)
    hoop(foot,m.blue,r,.016,y+.04)
  }
  drum(foot,m.white,.12,.09,-.992,16,.22)
  glow(foot,m.color,1.4,.55,.56,0,-1)
}

// Faceted spectrometer. Two separate source cartridges feed the paired
// waveguides. The cut prism, its inner beam and the output wafer are solids.
function spectrometer(parts,m) {
  const {import:sources,compare:rails,inspect:optic,export:plate}=parts
  for (const sign of [-1,1]) {
    const port=group(sources,sign*1.035,.06,0)
    port.rotation.set(.18,.28*sign,-sign*.11)
    const cube=slab(port,m.neon,.49,.66,.55,.095,0)
    contour(port,cube,m.edge)
    for (let i=-1;i<=1;i++) {
      const gate=slab(port,m.steel,.56,.05,.615,.10,i*.277)
      contour(port,gate,m.line)
      box(port,m.white,.27,.014,.012,.015,i*.277,.32)
      box(port,m.blue,.038,.016,.19,.29*sign,i*.277,.05)
    }
    for (let i=0;i<5;i++) {
      box(port,m.blue,.024,.128,.024,-.127+i*.065,.142,.287)
      box(port,m.white,.016,.033,.03,-.127+i*.065,-.142,.287)
    }
    for (const z of [-.13,0,.13]) {
      const a=[sign*.91,.015,z],b=[sign*.58,.015,z],c=[sign*.28,.31,z]
      link(rails,m.blue,a,b,.016)
      link(rails,m.white,b,c,.013)
      ball(rails,m.white,.038,...b)
    }
    const rail=group(rails,0,-.20)
    rail.rotation.y=sign===1 ? .19 : Math.PI+.19
    hoop(rail,m.steel,.846,.053,0,2.75)
    hoop(rail,m.blue,.91,.022,0,2.75)
    hoop(rail,m.white,.80,.008,0,2.75)
    hoop(rail,m.blue,.95,.008,.065,1.4)
    for (let i=0;i<8;i++) {
      const a=i*.135+.48
      link(rail,m.blue,[.75*Math.cos(a),.06,.75*Math.sin(a)],[.91*Math.cos(a),.06,.91*Math.sin(a)],.012)
    }
    const bracket=group(rails,sign*.51,-.26,.13)
    link(bracket,m.blue,[0,0,0],[-sign*.24,-.34,0],.027)
    link(bracket,m.white,[0,-.04,-.22],[-sign*.24,-.38,-.22],.013)
  }
  const facet=group(optic,0,.44)
  facet.rotation.y=.34
  const top=drum(facet,m.neon,.56,.47,.26,6,.088)
  const bottom=drum(facet,m.deep,.055,.76,-.35,6,.56)
  for (const g of [top,bottom]) contour(facet,g,m.edge)
  for (let i=0;i<6;i++) {
    const x=Math.sin(tau*i/6)*.56,z=Math.cos(tau*i/6)*.56
    link(facet,m.white,[x,.03,z],[x*.15,.5,z*.15],.009)
    link(facet,m.blue,[x,.03,z],[0,-.8,0],.012)
  }
  crystal(facet,m,.32,.46)
  hoop(facet,m.white,.58,.012,.03)
  hoop(facet,m.blue,.603,.012,.08)
  beamCore(optic,m)
  const target=group(plate,0,-.81)
  target.rotation.y=Math.PI/4
  for (let i=0;i<3;i++) {
    const wafer=slab(target,i===1 ? m.neon : m.steel,.94,.055,.94,.135,.11-i*.11)
    contour(target,wafer,m.edge)
    box(target,m.blue,.49,.024,.018,0,.11-i*.11,.48)
    box(target,m.blue,.018,.024,.43,-.48,.11-i*.11,0)
  }
  hoop(target,m.white,.293,.018,.16)
  glow(target,m.color,1.7,.65,.6,0,.18)
  for (let i=0;i<9;i++) box(target,m.white,.025,.017,.084,-.18+i*.045,-.11,.49)
}
function beamCore(node,m) {
  link(node,m.white,[0,-.68,0],[0,.8,0],.023)
  link(node,m.neon,[0,-.68,0],[0,.8,0],.088)
  for (const y of [-.55,-.48,-.41]) hoop(node,m.blue,.16,.009,y)
  glow(node,m.color,.6,2,.84)
  glow(node,0xdcffff,.09,1.85,.77)
}

// A horizontal-axis command engine with a rear pickup, an open turbine
// enclosing a geodesic core and a forward return rail.
function reactor(parts,m) {
  const {input:rear,shortcuts:fan,output:front}=parts
  rear.rotation.z=.14
  for (const sign of [-1,1]) {
    const arm=group(rear,sign*.965,0,-.21)
    box(arm,m.steel,.26,.79,.43)
    for (let i=0;i<6;i++) {
      box(arm,i===2 ? m.white : m.blue,.19,.042,.07,0,-.27+.108*i,.239)
      box(arm,m.blue,.027,.055,.32,.14*sign,-.27+.108*i,.015)
    }
    for(const y of [-.36,.36]){
      const strut=box(rear,m.steel,.77,.18,.20,sign*.708,y*1.39,-.32)
      strut.rotation.z=-sign*Math.sign(y)*.44
      contour(rear,strut,m.line)
      link(rear,m.white,[sign*.91,y,-.19],[sign*.41,y*1.7,-.19],.015)
    }
  }
  const intake=group(rear,0,0,-.34)
  intake.rotation.x=Math.PI/2
  drum(intake,m.neon,.51,.32,0,12,.61)
  hoop(intake,m.blue,.56,.035,0)
  hoop(intake,m.white,.44,.016,-.168)
  dial(intake,m,.45,32)
  spark(fan,m,.182)
  const globe=solid(fan,new T.IcosahedronGeometry(.474,2),m.deep)
  contour(fan,globe,m.edge)
  const geodesic=add(fan,new T.LineSegments(new T.WireframeGeometry(new T.IcosahedronGeometry(.49,1)),m.edge))
  geodesic.rotation.y=.31
  for (let i=0;i<12;i++) {
    const angle=i*tau/12,blade=group(fan)
    blade.rotation.z=angle
    const prism=box(blade,i%3===0 ? m.neon : m.steel,.213,.208,.223,0,.728,0)
    prism.rotation.z=.32
    contour(blade,prism,m.edge)
    box(blade,m.blue,.155,.035,.035,0,.816,.12)
    box(blade,m.white,.026,.069,.018,0,.678,.128)
  }
  for (const z of [-.13,.15]){
    const collar=group(fan,0,0,z)
    collar.rotation.x=Math.PI/2
    hoop(collar,m.blue,.883,.021)
    hoop(collar,m.white,.58,.013)
  }
  for (let i=0;i<3;i++) {
    const carrier=group(front,0,0,.337)
    carrier.rotation.z=tau*i/3+.22
    const path=group(carrier)
    path.rotation.x=-Math.PI/2
    hoop(path,m.neon,.952,.058,0,1.53)
    hoop(path,m.white,.922,.012,.055,1.49)
    hoop(path,m.blue,1.023,.014,.02,1.69)
    hoop(path,m.blue,.65,.015,.02,.91)
    ball(path,m.warm,.043,1.024,.03,0)
    for (let j=0;j<7;j++) {
      const r=group(carrier)
      r.rotation.z=j*.072+.33
      box(r,m.white,.072,.012,.016,1.068,0,.02)
    }
  }
  const emitter=group(front,0,0,.472)
  emitter.rotation.x=Math.PI/2
  hoop(emitter,m.blue,.33,.027)
  hoop(emitter,m.white,.255,.009)
  ball(emitter,m.white,.093)
  glow(front,0x79dfff,1.16,1.16,.76,0,0,.51)
}

function book(parts,m,invalidate) {
  const unit=parts.book
  const map=new T.TextureLoader().load('./assets/hq-capa.webp',invalidate)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  const cover=new T.MeshBasicMaterial({map})
  const paper=metal(0xc8baa0,0x212221)
  box(unit,paper,1.26,1.901,.129,0,0,0)
  for(let i=0;i<6;i++) box(unit,m.steel,.003,1.896,.002,.632,0,(i-2.5)*.021)
  box(unit,m.dark,1.31,1.95,.025,0,0,-.078)
  box(unit,m.steel,.059,1.95,.164,-.628,0,0)
  for(const y of [-.76,.76]) box(unit,m.warm,.065,.019,.175,-.628,y,0)
  box(unit,m.dark,1.31,1.95,.018,0,0,.072)
  const print=solid(unit,new T.PlaneGeometry(1.3,1.95),cover,0,0,.082)
  print.userData.keep=true
}

export function buildModel(scene,id,invalidate) {
  const root=group(scene)
  root.name=id
  const parts={}
  for (const key of Object.keys(labels[id])) {
    const piece=parts[key]=group(root)
    piece.name=key
    piece.userData.part=key
  }
  const m=materials(colors[id])
  ;({tupa:observatory,bancada:spectrometer,jarvis:reactor,hq:book})[id](parts,m,invalidate)
  const components=Object.values(parts).map(node=>{
    batch(node)
    const box=new T.Box3()
    node.updateMatrixWorld(true)
    node.traverse(obj=>{
      if(!obj.isMesh) return
      obj.userData.key=id
      obj.userData.part=node.name
      obj.geometry.computeBoundingBox()
      box.union(obj.geometry.boundingBox.clone().applyMatrix4(obj.matrixWorld))
    })
    return {node,center:box.getCenter(vec()),size:box.getSize(vec())}
  })
  return {root,components,id}
}
