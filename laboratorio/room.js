import * as T from './vendor/three.js'
import {vec,add,group,solid,box,drum,hoop,link,slab,lit,metal,glow,beam,tau,batch} from './optics.js'
import {colors} from './models.js'

export const locations = {
  tupa: [-3.03,1.86,0], bancada:[.48,1.96,.17], jarvis:[3.99,1.86,0], hq:[-6.78,1.35,-2.44]
}
export const rotations={tupa:-.18,bancada:-.115,jarvis:-.37,hq:.28}

export function room(scene,compact) {
  scene.background=new T.Color(0x050c14)
  scene.fog=new T.FogExp2(0x071522,.027)
  scene.add(new T.HemisphereLight(0xb6e4ff,0x426891,1.32))
  add(scene,new T.DirectionalLight(0xe5f6ff,2.18),-4,8,3)
  add(scene,new T.DirectionalLight(0x7eaeff,1.56),4,3,-6)
  const root=group(scene)
  const black=metal(0x060a10,0x2e4258),steel=metal(0x1a2c3e,0x778ba2),iron=metal(0x0d1826,0x294458)
  const rim=lit(0x52738a),dim=lit(0x26435b),led=lit(0x9ce5ff),slate=lit(0x152538)
  const amber=lit(0xf3b674), frost=lit(0xbfe9ff)
  const deck=group(root,0,-1.95)
  box(deck,iron,50,.09,48,0,-.06)
  for (let i=-10;i<11;i++) {
    box(deck,dim,.014,.003,36,i*2.2,0,-2)
    box(deck,dim,40,.003,.015,0,0,i*2.2)
  }
  glow(deck,0x4389bb,22,12,.24,.5,.012,2,true)
  glow(deck,0x7fc8f1,3.6,10,.13,-7,.025,.15,true)
  glow(deck,0x64bcff,3.8,10,.12,7.6,.015,.15,true)
  // Back wall, recesses, ribs, overhead suspended strips and vanishing lines.
  box(root,black,44,18,.4,0,4.6,-10)
  for (let i=-9;i<=9;i++) {
    const x=2.4*i
    box(root,iron,2.38,8,.11,x,2.13,-9.68)
    box(root,slate,.012,7.97,.03,x+1.16,2.13,-9.61)
    box(root,black,2.38,1.69,.22,x,-.72,-9.57)
    box(root,dim,2.37,.018,.032,x,.14,-9.43)
  }
  for(const s of [-1,1]) {
    const outer=group(root)
    outer.scale.x=s
    box(outer,iron,1.3,10,27,10.88,2.5,0)
    for (let i=0;i<6;i++) {
      const z=-8+i*3.2
      box(outer,black,.65,9.4,.68,9.84,2.5,z)
      box(outer,steel,.27,9,.42,9.52,2.5,z)
      box(outer,dim,.022,5,.088,9.35,2,z)
      if(i%2===0) box(outer,led,.033,3.3,.024,9.36,2.13,z+.205)
      box(outer,iron,19,.23,.18,0,6.47,z)
    }
    const path=[[4.1,-1.9,-9.19],[6.85,.62,-9.19],[6.85,4.66,-9.19],[4.77,6.29,-9.19],[0,6.29,-9.19]]
    for(let i=1;i<path.length;i++){
      link(outer,black,path[i-1],path[i],.23)
      const edge=a=>[a[0]-.04,a[1],a[2]+.215]
      link(outer,dim,edge(path[i-1]),edge(path[i]),.031)
    }
    box(outer,black,.78,8,.56,8.64,2.4,-8.98)
    box(outer,rim,.046,5.63,.018,8.37,2.57,-8.66)
    box(outer,led,.052,2.34,.05,8.37,3.25,-8.6)
    glow(outer,0x60caff,1.7,6,.34,8.37,3.11,-8.52)
    for (let i=0;i<4;i++){
      box(outer,steel,.8,.07,9,3.5+i*1.4,6.17,-3)
      box(outer,i===0 ? frost:dim,.053,.038,7,3.63+i*1.4,6.1,-3.4)
    }
    for(let i=0;i<3;i++){
      const z=-5+i*4
      box(outer,dim,.04,.012,3.85,8.57,-1.92,z)
      box(outer,led,.04,.016,.36,8.57,-1.916,z)
    }
    for (let i=0;i<2;i++){
      box(outer,black,.45,8,.26,6.8+i*.88,2.6,-6.5)
      box(outer,dim,.035,6.7,.03,6.7+i*.88,2.6,-6.34)
      box(outer,steel,.51,.07,.45,6.8+i*.88,4.8,-6.53)
    }
  }
  glow(root,0x244c70,19,13,.76,.3,3.3,-8.75)
  glow(root,0x326b96,10,12,.24,.3,5,-6)
  const roof=group(root,.48,6.03,-1.68)
  drum(roof,black,4.8,.37,0,64)
  drum(roof,iron,4.49,.16,-.23)
  hoop(roof,led,4.15,.032,-.34)
  hoop(roof,rim,3.96,.015,-.35)
  hoop(roof,dim,3.83,.017,-.36)
  drum(roof,black,3.4,.16,-.37)
  for(let i=0;i<24;i++) {
    const rib=group(roof)
    rib.rotation.y=i*tau/24
    box(rib,steel,.057,.042,.48,0,-.33,4.44)
    if (i%2===0) box(rib,led,.12,.03,.025,0,-.46,3.34)
  }
  glow(roof,0x62beee,10,2.2,.19,0,-.48,0)
  const shaft=beam(roof,0x89d8ff,2.8,5.6,6.7,0,.022)
  shaft.rotation.z=Math.PI
  shaft.position.y=-3.86

  const table=group(root,.48)
  slab(table,black,9.2,.26,2.88,.51,-1.8)
  slab(table,dim,9.05,.028,2.74,.51,-1.635)
  slab(table,iron,8.94,.14,2.6,.51,-1.56)
  for(const side of [-1,1]) {
    const leg=group(table,3.62*side,-1.17,0)
    leg.rotation.z=side*-.24
    slab(leg,black,.74,1.13,2.31,.23,0)
    slab(leg,steel,.52,1.10,2.4,.16,0)
    box(leg,black,.335,.65,.03,0,0,1.22)
    box(leg,dim,.026,.51,.014,0,0,1.242)
    box(leg,led,.026,.15,.016,0,.18,1.245)
  }
  slab(table,black,9.65,.43,3,.61,-.65)
  slab(table,steel,10.49,.12,3.45,.53,-.47)
  slab(table,black,10.63,.12,3.56,.53,-.35)
  slab(table,dim,10.84,.025,3.67,.56,-.273)
  slab(table,steel,10.93,.162,3.77,.6,-.166)
  slab(table,black,11,.048,3.8,.61,-.058)
  slab(table,iron,10.92,.038,3.74,.61,-.025)
  for (const side of [-1,1]) {
    box(table,rim,4.14,.016,.02,2.55*side,-.085,1.91)
    box(table,led,1.66,.027,.016,3.65*side,-.284,1.879)
    box(table,led,.73,.012,.02,1.02*side,-.282,1.88)
    box(table,black,2.7,.065,.022,2.09*side,-.182,1.915)
    for (let i=0;i<26;i++) box(table,dim,.014,.041,.012,(.89+i*.093)*side,-.18,1.93)
    glow(table,0x76c4ff,3.3,.38,.29,3.75*side,-.29,1.93)
    const leg=group(table,side*1.5,-.66)
    box(leg,rim,1.78,.008,.07,0,.672,1.53)
    box(table,rim,.018,.01,2.4,5.17*side,.014)
    for(const z of [-1.63,1.63]) box(table,dim,4.2,.01,.014,side*2.54,.012,z)
    for(let i=0;i<6;i++) box(table,i===0?amber:dim,.077,.017,.024,side*(4.23+.085*i),-.18,1.924)
  }
  for(let i=0;i<3;i++) box(table,led,.114,.045,.032,-.16+i*.16,-.173,1.92).rotation.z=.6
  // Grounded contact shadow and lens reflections on the dark table.
  const shade=lit(0x010611,.82)
  slab(deck,shade,9.51,.006,3.44,.71,.01).position.x=.48

  const projectors={}
  for(const key of ['tupa','bancada','jarvis']){
    const [x,,z]=locations[key],c=colors[key]
    const source=group(root,x,.012,z)
    const light=lit(c)
    drum(source,black,1.22,.084,.042,64,1.185)
    drum(source,steel,1.175,.068,.107,64,1.13)
    drum(source,black,1.084,.047,.148)
    drum(source,iron,.89,.027,.18)
    hoop(source,rim,1.187,.011,.087)
    hoop(source,light,1.071,.012,.174)
    hoop(source,dim,.90,.024,.19)
    hoop(source,light,.772,.016,.197)
    hoop(source,rim,.742,.009,.199)
    for(let i=0;i<48;i++) {
      const a=i*tau/48
      const notch=box(source,i%4===0?light:rim,.016,.015,i%4===0?.126:.064,.981*Math.sin(a),.187,.981*Math.cos(a))
      notch.rotation.y=a
    }
    drum(source,black,.61,.037,.195)
    drum(source,light,.29,.01,.219)
    hoop(source,light,.446,.016,.226)
    hoop(source,frost,.307,.017,.226)
    const projection=projectors[key]=group(source)
    glow(projection,c,3.5,3.5,.38,0,.096,0,true)
    glow(projection,c,2.5,2.5,.85,0,.246,0,true)
    glow(projection,c,2.6,.46,.65,0,.26,.1)
    glow(projection,c,2.4,2.4,.29,0,1.32,0)
    glow(projection,0xe3ffff,1.3,.143,.69,0,.244,.18)
    beam(projection,c,.325,1.17,1.96,.23,.136)
    beam(projection,c,.106,.42,1.61,.23,.19)
    for(let i=0;i<12;i++) {
      const a=i*tau/12
      const line=lit(c,i%3===0?.12:.046)
      link(projection,line,[.294*Math.sin(a),.23,.294*Math.cos(a)],[.719*Math.sin(a),1.34,.719*Math.cos(a)],.004)
    }
  }

  const [x,y,z]=locations.hq
  const cabinet=group(root,x,y,z)
  cabinet.rotation.y=.28
  const caseMat=lit(0x446586,.07)
  box(cabinet,black,2.03,2.1,1.12,0,-2.19)
  box(cabinet,iron,1.9,1.97,1.16,0,-2.28)
  box(cabinet,black,2.1,.27,1.28,0,-1.23)
  box(cabinet,steel,2.04,.16,1.25,0,1.46)
  box(cabinet,black,2.06,.19,1.32,0,1.35)
  box(cabinet,amber,1.76,.016,.75,0,1.246)
  box(cabinet,amber,1.71,.024,.7,0,-1.077)
  box(cabinet,iron,1.96,2.46,.08,0,.09,-.51)
  box(cabinet,caseMat,1.93,2.41,1.01,0,.094,.07)
  for(const s of [-1,1]){
    box(cabinet,steel,.053,2.43,.072,.952*s,.086,.54)
    box(cabinet,rim,.012,2.36,.014,.913*s,.086,.57)
    box(cabinet,amber,.014,2.23,.016,.86*s,.083,-.34)
    box(cabinet,dim,.054,1.4,.02,s*.88,-2.28,.586)
  }
  glow(cabinet,0xffb752,2.35,.44,.66,0,1.18,.19)
  glow(cabinet,0xffba67,2.68,.33,.67,0,-1.03,.24)
  glow(cabinet,0xe9ac63,3.13,3.81,.18,0,.2,-.28)
  glow(cabinet,0xffbc83,2.03,4.6,.12,.2,-3.26,1.05,true)
  // Do not batch the cabinet or projector lights into the fixed architecture.
  cabinet.removeFromParent()
  for(const [id,p] of Object.entries(projectors)){
    p.removeFromParent()
    const [x,,z]=locations[id]
    p.position.set(x,.012,z)
  }
  batch(root)
  root.add(cabinet,...Object.values(projectors))
  cabinet.visible=!compact
  return {root,cabinet,projectors}
}
