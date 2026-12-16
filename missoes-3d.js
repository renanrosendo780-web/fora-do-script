(()=>{
 'use strict';
 const dialog=document.getElementById('pr3-dialog');
 if(!dialog||typeof dialog.showModal!=='function')return;
 const $=id=>document.getElementById(id), root=dialog.querySelector('.pr3-root'),cn=$('pr3-canvas'),g=cn.getContext('2d',{alpha:true}),action=dialog.querySelector('.pr3-action'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
 if(!g)return;
 const data={
  jarvis:{id:'jarvis',label:'Missão 02 · JARVIS',title:'Susanoo',brief:'O avatar 3D do JARVIS é uma recriação do Susanoo alado do Kakashi. Em Detalhes, a armadura se forma ao redor do Obito.',alt:'Susanoo azul com capacete, armadura, asas e shuriken',phase:['Obito se prepara','Obito salta','A armadura se forma','Susanoo pronto'],flowTitle:'Do comando à ação',flow:[['01 · Comando','Você faz um pedido por voz ou texto. A IA interpreta o que você quer fazer.'],['02 · Atalho','O fluxo escolhido organiza os dados ou dispara uma ação pelos Atalhos do iOS.'],['03 · Retorno','O JARVIS mostra o que foi registrado e o que ainda depende de você.']],example:['Exemplo','“Como foram meus gastos?” → consulta os registros disponíveis → devolve um resumo sem inventar dados.']},
  tupa:{id:'tupa',label:'Missão 01 · Tupã',title:'Tupi × Kurama',brief:'Tupi mantém o corpo de polvo e ganha orelhas, marcas e energia inspiradas na Kurama. Em Detalhes, Obito salta para o topo do mascote e o Sharingan desperta.',alt:'Mascote Tupi em três dimensões, polvo alaranjado com orelhas e marcas de raposa',phase:['Obito se prepara','Obito salta','O Sharingan desperta','Tupi pronto'],flowTitle:'Questão, revisão e próximo passo',flow:[['01 · Praticar','Escolha o que quer estudar e resolva um bloco de questões.'],['02 · Entender','Leia a explicação e veja o que acertou e o que ainda precisa revisar.'],['03 · Voltar aos erros','Use o progresso para decidir o que praticar de novo, em vez de recomeçar do zero.']],example:['Exemplo','Fez um bloco de Biologia e errou sobre músculos? Use a correção para orientar a revisão e tente outra questão sobre o tema. Projeto em desenvolvimento.']}
 };
 const V=(x=0,y=0,z=0)=>[x,y,z],add=(a,b)=>V(a[0]+b[0],a[1]+b[1],a[2]+b[2]),sub=(a,b)=>V(a[0]-b[0],a[1]-b[1],a[2]-b[2]),scale=(a,s)=>V(a[0]*s,a[1]*s,a[2]*s),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>V(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]),unit=a=>scale(a,1/(Math.hypot(...a)||1));
 const TAU=Math.PI*2,limit=(n,min=0,max=1)=>Math.max(min,Math.min(max,n)),sm=(a,b,x)=>{const t=limit((x-a)/(b-a));return t*t*(3-2*t)}, lerp=(a,b,t)=>a+(b-a)*t,M=(n)=>[(n>>16)&255,(n>>8)&255,n&255];
 const ry=(p,a)=>V(p[0]*Math.cos(a)+p[2]*Math.sin(a),p[1],p[2]*Math.cos(a)-p[0]*Math.sin(a));
 const rz=(p,a)=>V(p[0]*Math.cos(a)-p[1]*Math.sin(a),p[0]*Math.sin(a)+p[1]*Math.cos(a),p[2]);
 const rx=(p,a)=>V(p[0],p[1]*Math.cos(a)-p[2]*Math.sin(a),p[1]*Math.sin(a)+p[2]*Math.cos(a));
 let group,depth=[],size,yy=.24,pitch=.06,state='idle',route='jarvis',raf=0,start=0,last=0,pointer=null,source=null,geom=0;
 function model(){return {pts:[],faces:[]}}
 function addShape(points,faces,color,emit=.0,alpha=1){
  const p=group.pts.length;group.pts.push(...points);const rgb=M(color);
  for(const face of faces)group.faces.push({idx:face.map(x=>x+p),rgb,emit,alpha});
 }
 function bulb(p,r,color,n=12,lat=8,emit=0,rot=0){
  let vs=[],fs=[];
  for(let j=0;j<=lat;j++){const a=j/lat*Math.PI;for(let i=0;i<n;i++){const b=i/n*TAU,v=rz(V(r[0]*Math.sin(a)*Math.cos(b),r[1]*Math.cos(a),r[2]*Math.sin(a)*Math.sin(b)),rot);vs.push(add(p,v));}}
  for(let j=0;j<lat;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n;fs.push([a,b,b+n,a+n]);}
  addShape(vs,fs,color,emit);
 }
 function tube(a,b,r1,r2,c,n=8,emit=0){
  const y=unit(sub(b,a)),u=unit(cross(y,Math.abs(y[1])>.92?V(1,0,0):V(0,1,0))),v=cross(y,u),pts=[],fs=[];
  for(const [p,r] of [[a,r1],[b,r2]])for(let i=0;i<n;i++){const w=i/n*TAU;pts.push(add(p,add(scale(u,Math.cos(w)*r),scale(v,Math.sin(w)*r))));}
  for(let i=0;i<n;i++)fs.push([i,(i+1)%n,(i+1)%n+n,i+n]);
  fs.push(Array.from({length:n},(_,i)=>i).reverse(),Array.from({length:n},(_,i)=>i+n));
  addShape(pts,fs,c,emit);
 }
 function slab(path,z,thickness,c,emit=0){
  const n=path.length,vs=path.map(a=>V(a[0],a[1],z)).concat(path.map(a=>V(a[0],a[1],z-thickness))),f=[path.map((_,i)=>i),path.map((_,i)=>n+i).reverse()];
  for(let i=0;i<n;i++)f.push([i,(i+1)%n,(i+1)%n+n,i+n]);addShape(vs,f,c,emit);
 }
 function ridge(s,p,k,color){
  slab(p.map(v=>[s*v[0],v[1]]),k,.085,color,.12);
 }
 function shuriken(x,y,z,r){
  for(let a=0;a<4;a++){const w=a*TAU/4;
   const pts=[[.113,0],[.45,.13],[.97,.02],[.73,-.21],[.36,-.32],[.13,-.15]].map(([u,v])=>[x+r*(u*Math.cos(w)-v*Math.sin(w)),y+r*(u*Math.sin(w)+v*Math.cos(w))]);
   slab(pts,z,.09,0x64e6ff,.52);}
  bulb(V(x,y,z+.02),V(.15*r,.15*r,.05),0x102e56,10,5,.08);
 }
 function buildSus(){
  const a={wings:[model(),model()],core:model(),arms:[model(),model()],sigil:model()};
  [-1,1].forEach((s,j)=>{
   group=a.wings[j];
   ridge(s,[[.59,2.65],[1.51,3.55],[2.84,3.74],[2.89,2.98],[2.1,2.98],[1.24,2.39]],-.40,0x2754ab);
   for(let i=0;i<8;i++){
    const x=.85+i*.22,y=2.94+i*.088,reach=.91+i*.075,f=.50-i*.036;
    ridge(s,[[x,y],[x+.30,y+.39],[x+reach,y-.08],[x+reach*.88,y-.78+f],[x+.50,y-.64],[x+.18,y-.44]],-.34-i*.025,[0x1e4e9b,0x2564b3,0x2777c7,0x338bd0,0x3a9de4][Math.min(4,Math.floor(i/1.7))]);
    ridge(s,[[x+.21,y+.25],[x+.29,y+.34],[x+reach*.94,y-.075],[x+reach*.78,y-.14]],-.27-i*.025,0x8af0ff);
   }
   ridge(s,[[.83,3.05],[1.71,3.58],[3.07,3.83],[2.85,3.50],[1.85,3.26]],-.26,0x4bd4ff);
   group=a.arms[j];
   tube(V(s*.68,2.68,0),V(s*1.23,1.94,.08),.31,.27,0x2c6dcc,6);
   bulb(V(s*1.18,1.92,.13),V(.25,.22,.23),0x17478f,8,6);
   tube(V(s*1.19,1.93,.11),V(s*1.39,1.34,.55),.28,.22,0x398fc9,7);
   ridge(s,[[.62,2.91],[.93,3.0],[1.32,2.67],[1.28,2.32],[.98,2.22],[.67,2.44]],.39,0x63c3fe);
   ridge(s,[[1.10,1.82],[1.32,1.87],[1.60,1.54],[1.46,1.30],[1.21,1.44]],.47,0x59caf2);
   bulb(V(s*1.41,1.25,.60),V(.20,.20,.19),0x457db6,8,5);
   for(let j=0;j<4;j++)tube(V(s*(1.28+j*.08),1.28,.69),V(s*(1.27+j*.09),1.13,.75),.048,.04,0x7bdfff,5,.22);
  });
  group=a.core;
  for(const s of [-1,1]){
   tube(V(s*.38,1.38,-.04),V(s*.55,.40,0),.33,.22,0x193a73,7);
   bulb(V(s*.56,.27,.15),V(.25,.21,.41),0x3878ab,8,5);
   ridge(s,[[.29,.25],[.36,.89],[.67,1.22],[.77,.82],[.69,.35],[.79,.13],[.30,.13]],.39,0x3291d1);
  }
  tube(V(0,1.30,0),V(0,2.66,0),.54,.77,0x1a376c,8);
  for(let j=0;j<3;j++)for(const s of [-1,1])ridge(s,[[.15,1.50+j*.33],[.64,1.59+j*.34],[.70,1.89+j*.29],[.51,2.02+j*.25],[.20,1.88+j*.29]],.56+j*.025,[0x2752a1,0x2a76cc,0x51b7f3][j]);
  slab([[-.21,2.49],[0,2.65],[.23,2.48],[.18,2.22],[0,2.09],[-.19,2.24]],.74,.11,0x8bffff,.60);
  tube(V(0,2.68,0),V(0,2.93,0),.22,.20,0x275a98,7);
  bulb(V(0,3.20,-.03),V(.49,.55,.45),0x326ec1,10,8);
  slab([[-.48,3.31],[-.35,3.63],[-.10,3.78],[0,3.96],[.10,3.78],[.35,3.63],[.48,3.31],[.35,3.03],[.19,2.89],[-.20,2.89],[-.38,3.05]],.40,.19,0x4caae9);
  slab([[-.38,3.26],[-.19,3.58],[0,3.72],[.20,3.58],[.38,3.26],[.27,3.12],[0,3.04],[-.27,3.12]],.48,.10,0x1f468d);
  slab([[-.32,3.28],[-.15,3.29],[-.04,3.21],[-.23,3.18]],.57,.021,0xa9ffff,.8);
  slab([[.32,3.28],[.15,3.29],[.04,3.21],[.23,3.18]],.57,.021,0xa9ffff,.8);
  slab([[-.11,3.12],[0,3.27],[.12,3.10],[.04,2.90],[-.08,2.91]],.55,.08,0x70c6ff,.16);
  group=a.sigil;shuriken(0,0,0,1);
  return a;
 }
 function buildTupi(){
  const o={head:model(),eye:[model(),model()],tentacles:[]};
  group=o.head;
  bulb(V(0,1.90,0),V(1.18,1.04,.98),0xda662a,19,14);
  bulb(V(0,1.44,.39),V(.83,.60,.68),0xf79042,16,9);
  bulb(V(0,1.56,.93),V(.44,.23,.17),0xffb87b,13,7);
  bulb(V(0,1.56,1.10),V(.24,.065,.018),0x49253f,11,5);
  const marks=[[[.50,1.58],[.95,1.69],[.83,1.53],[.56,1.50]],[[.48,1.41],[.88,1.48],[.77,1.31],[.50,1.33]],[[.46,1.27],[.74,1.26],[.61,1.15],[.47,1.20]]];
  for(const s of [-1,1]){
   addShape([V(s*.44,2.61,.34),V(s*.93,2.48,.28),V(s*1.05,3.48,-.12),V(s*.77,2.73,-.58)],[[0,1,2],[0,2,3],[1,3,2],[0,3,1]],0xf48742);
   addShape([V(s*.58,2.66,.37),V(s*.86,2.57,.32),V(s*.99,3.29,-.08)],[[0,1,2]],0x572840);
   for(const a of marks)ridge(s,a,.91,0x4e2b43);
   ridge(s,[[.25,2.17],[.52,2.21],[.80,2.08],[.67,1.98],[.31,2.06]],.92,0x4a2439);
   const j=s<0?0:1;group=o.eye[j];
   bulb(V(),V(.34,.19,.12),0x2a1728,18,8,0,s*.16);
   bulb(V(0,0,.105),V(.18,.15,.035),0xf5444b,18,8,.30);
   bulb(V(0,0,.137),V(.040,.063,.017),0x260c21,10,6);
   for(let i=0;i<3;i++){const a=i*TAU/3+.60,x=.105*Math.cos(a),y=.086*Math.sin(a); bulb(V(x,y,.139),V(.029,.025,.012),0x1f0b21,8,5,.03); slab([[x,y],[x+.044,y+.011],[x+.011,y+.041]],.151,.005,0x280b20);}
   bulb(V(-.053,.069,.150),V(.034,.024,.008),0xffd7b4,10,5,.6);
   group=o.head;
  }
  for(let i=0;i<8;i++){
   group=model();o.tentacles.push(group);const arch=i%2===1;
   const pts=[V(0,.84,0),V(.48,.50,.02),V(.90,.28,.14),V(1.42,arch?.53:.22,.20),V(1.91,arch?1.07:.55,.20),V(2.24,arch?1.29:.80,.02),V(2.51,arch?1.61:.88,-.10)];
   pts.forEach((v,j)=>{
    if(j===pts.length-1)return;
    const next=pts[j+1],rad=.39-j*.052; tube(v,next,rad,Math.max(.04,rad-.06),[0xaa392d,0xb84c27,0xc25c31,0xdc6931,0xeb7f39,0xffa54d][j],9);
    if(j>0){bulb(v,V(rad,rad,rad),0xcd5d31,8,6);for(const k of [-1,1])bulb(add(v,V(.19,-rad*.24,k*rad*.78)),V(.096,.054,.067),0xffb17b,8,5);}
   });
  }
  return o;
 }
 function buildObito(){
  const o=model();group=o;
  tube(V(0,.23,0),V(0,.87,0),.29,.23,0x161625,9);
  for(const s of [-1,1]){tube(V(s*.14,.38,0),V(s*.20,.035,.12),.083,.074,0x151520,7);bulb(V(s*.19,.045,.16),V(.10,.056,.16),0x282539,8,5);tube(V(s*.19,.75,0),V(s*.37,.47,.09),.093,.091,0x25223d,7);bulb(V(s*.38,.44,.09),V(.073,.089,.073),0x474052,9,5);}
  bulb(V(0,1.01,0),V(.224,.257,.19),0x212134,13,9);
  bulb(V(0,1.02,.15),V(.189,.215,.105),0xe58a39,13,10);
  bulb(V(-.035,1.035,.252),V(.048,.035,.010),0x1f1027,11,7);
  for(let i=0;i<18;i++){const a=i/18*TAU*2.3,r=.03+i*.008,b=(i+1)/18*TAU*2.3;
   tube(V(-.035+r*Math.cos(a),1.035+r*Math.sin(a),.250-Math.min(.06,r*r*2)),V(-.035+(r+.008)*Math.cos(b),1.035+(r+.008)*Math.sin(b),.250-Math.min(.06,(r+.008)**2*2)),.008,.008,0x783b2f,5);}
  slab([[-.19,.55],[-.11,.60],[-.03,.56],[.07,.62],[.17,.57],[.18,.51],[-.18,.49]],.25,.024,0x9f2d49);
  return o;
 }
 const sus=buildSus(), tupi=buildTupi(),obito=buildObito();
 const ground=model();group=ground;
 tube(V(0,-.12,0),V(0,.0,0),2.94,2.97,0x252336,36);tube(V(0,-.052,0),V(0,-.027,0),3.02,3.025,0x4f516d,36,.2);
 const light=unit(V(-.43,.72,.72)),project=(p)=>{const w=rx(ry(p,yy),pitch),k=size.scale*12.5/(12.5-w[2]);return [size.w*.5+w[0]*k,size.floor-w[1]*k,w[2]];};
 function put(m,tr=(p)=>p,alpha=1,tint=null){
  if(alpha<.015)return;
  const world=m.pts.map(tr),pts=world.map(project);
  for(const f of m.faces){
   const a=world[f.idx[0]],b=world[f.idx[1]],c=world[f.idx[2]];
   const normal=unit(cross(sub(b,a),sub(c,a))),brightness=.27+.57*Math.abs(dot(normal,light))+.14*Math.max(0,normal[1])+f.emit*.54;
   const rgb=tint||f.rgb;
   const rgbstr='rgb('+rgb.map(v=>limit(Math.round(v*brightness+f.emit*45),0,255)).join(',')+')';
   const v=f.idx.map(i=>pts[i]);if(v.some(p=>!Number.isFinite(p[0])||!Number.isFinite(p[1])))continue;
   depth.push([v.reduce((sum,q)=>sum+q[2],0)/v.length,v,rgbstr,alpha*f.alpha]);
  }
  geom+=m.faces.length;
 }
 function raster(){
  depth.sort((a,b)=>a[0]-b[0]);
  for(const [,p,c,a] of depth){g.globalAlpha=a;g.fillStyle=c;g.strokeStyle=c;
   g.beginPath();g.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)g.lineTo(p[i][0],p[i][1]);g.closePath();g.fill();if(a>.92){g.lineWidth=.55;g.stroke();}}
  g.globalAlpha=1;
 }
 function ring(y,r,color,rot,t,alpha){
  if(alpha<.01)return;
  g.save();g.globalAlpha=alpha;g.strokeStyle=color;g.lineWidth=1;
  for(let j=0;j<4;j++){g.beginPath();for(let i=0;i<24;i++){
   const a=j*TAU/4+rot+i*.047,p=project(V(r*Math.cos(a),y+Math.sin(a*3+t)*.02,r*Math.sin(a)));
   if(i===0)g.moveTo(p[0],p[1]);else g.lineTo(p[0],p[1]);
  }g.stroke();}
  g.restore();
 }
 function burst(t,blue,weight){
  if(!weight)return;g.save();const c=blue?'112,223,255':'255,145,65';
  for(let j=0;j<28;j++){
   const a=j*2.3999+t*.23,r=1.6+(j%8)*.18,y=.22+(j%15)*.24+(reduce.matches?0:(Math.sin(t*2+j)*.19));
   const p=project(V(Math.cos(a)*r,y,Math.sin(a)*r));
   g.fillStyle='rgba('+c+','+(weight*(.24+(j%5)*.10))+')';g.fillRect(p[0],p[1],j%6===0?2.7:1.4,j%6===0?2.7:1.4);
  }g.restore();
 }
 function draw(t=0,idle=0){
  if(!dialog.open||!size)return;
  g.setTransform(size.dpr,0,0,size.dpr,0,0);g.clearRect(0,0,size.w,size.h);
  const isJarvis=route==='jarvis',details=state!=='idle',settled=state==='ready';
  const a=details?limit(t/2.85):1,jump=details?Math.sin(Math.PI*sm(.26,1.37,t)):0;
  const color=isJarvis?'#85edff':'#ffab76';
  depth=[];geom=0;
  put(ground, p=>p,1,isJarvis?M(0x394967):M(0x60403b));
  if(isJarvis){
   const form=details?sm(.69,2.28,t):1;
   const part=(m,shift,progress,deform=p=>p)=>{
    const f=details?sm(0,1,progress):1;if(f<.04)return;
    put(m,p=>add(scale(deform(p),.71+.29*f),scale(shift,1-f)),Math.min(1,.33+f*.85));
   };
   if(details&&!settled)put(obito,p=>add(scale(p,.85),V(0,.18+jump*1.52,1.16+Math.sin(t*2)*.13)),1-sm(1.37,2.58,t));
   part(sus.core,V(0,-.55,0),form);
   for(let i=0;i<2;i++){
    const wing=details?sm(1.03+i*.07,2.32,t):1,sgn=i?1:-1;
    const fold=(1-wing)*sgn*.52+(reduce.matches?0:Math.sin(idle*2.1+i)*.025);
    const hinge=V(sgn*.73,2.67,-.28);
    part(sus.wings[i],V(sgn*-.74,-.32,0),wing,p=>add(hinge,ry(sub(p,hinge),fold)));
    const arm=details?sm(.94+i*.15,2.10,t):1;
    part(sus.arms[i],V(sgn*-.50,-.67,0),arm);
   }
   if(form>.4)put(sus.sigil,p=>add(rz(scale(p,.54+.25*form),reduce.matches?.54:idle*.52+.39),V(1.68,1.30,.74)),form);
  }else{
   const awake=details?sm(1.13,1.96,t):0;
   const breathing=reduce.matches?0:Math.sin(idle*2)*.026;
   put(tupi.head,p=>add(p,V(0,breathing,0)));
   for(let i=0;i<8;i++){
    const a=i*TAU/8+.34,wave=reduce.matches?0:Math.sin(idle*2.3+i)*(.031+.064*awake);
    put(tupi.tentacles[i],p=>ry(V(p[0],p[1]+p[0]*wave,p[2]*.90),a));
   }
   for(let i=0;i<2;i++){
    const s=i?1:-1;
    if(awake>.19)put(tupi.eye[i],p=>add(ry(p,s*.21),V(s*.53,1.91+breathing,.93)));
    else{
     const temp=model(),prev=group;group=temp;bulb(V(s*.53,1.90+breathing,.94),V(.31,.16,.12),0x2a1730,12,7,0,s*.16);
     bulb(V(s*.53-.035,1.91+breathing,1.05),V(.103,.093,.027),0xfeb64e,11,6,.12);
     bulb(V(s*.53-.035,1.91+breathing,1.073),V(.019,.072,.010),0x261228,9,5);
     group=prev;put(temp);
    }
   }
   if(details){
    const lift=sm(.31,1.48,t),zenith=Math.sin(Math.PI*lift)*1.28;
    put(obito,p=>add(rz(scale(p,.75),-.19*Math.sin(Math.PI*lift)),V(lerp(-1.34,0,lift),lerp(.13,2.78,lift)+zenith,lerp(.98,-.10,lift))));
   }
  }
  ring(.018,2.88,color,-.72*idle,idle,.24);raster();
  ring(.43,isJarvis?1.95:2.31,color,idle*.41,idle,details?.31:.20);
  ring(isJarvis?2.10:2.83,isJarvis?1.22:1.53,color,-idle*.67,idle,(details?.55:.14)*Math.min(1,a+.27));
  burst(idle,isJarvis,(details?.6:.38)*(size.w<500?.75:1));
  cn.dataset.meshFaces=String(geom);
  cn.dataset.orientation=yy.toFixed(3);
 }
 function status(text){$('pr3-status').textContent=text;}
 function updateSize(){if(!dialog.open)return;const r=cn.getBoundingClientRect();if(!r.width||!r.height)return;const dpr=Math.min(devicePixelRatio||1,1.6);size={w:r.width,h:r.height,dpr,scale:Math.min(r.width/(route==='jarvis'?8.35:7.15),r.height/(route==='tupa'?5.75:5.60)),floor:r.height*.84};cn.width=Math.round(r.width*dpr);cn.height=Math.round(r.height*dpr);}
 function tick(now){
  raf=0;if(!dialog.open||document.hidden)return;
  const t=state==='ready'?2.85:state==='detail'?(now-start)/1000:0;
  if(now-last>28||state==='detail'&&t>=2.85){last=now;
   if(state==='detail'){
    let ix=t<.31?0:t<1.10?1:t<2.65?2:3;
    status(data[route].phase[ix]);root.dataset.cut=['setup','jump','reveal','land'][ix];
    if(t>=2.85){state='ready';root.dataset.cut='ready';$('pr3-details').hidden=false;action.textContent='Rever transformação';action.removeAttribute('aria-disabled');$('pr3-live').textContent='Detalhes do projeto disponíveis abaixo.';status('↔ Arraste para girar o modelo');}
   }
   draw(t,reduce.matches?0:now/1000);
  }
  if(!reduce.matches||state==='detail')raf=requestAnimationFrame(tick);
 }
 function render(){if(!raf&&!document.hidden)raf=requestAnimationFrame(tick);}
 function letters(el,s){el.textContent=s;}
 function routeOpen(key,button){
  if(!data[key])return;const d=data[key];
  source=button;route=key;root.dataset.route=key;root.dataset.cut='preview';state='idle';yy=.24;pitch=.06;
  letters($('pr3-label'),d.label);letters($('pr3-title'),d.title);letters($('pr3-brief'),d.brief);letters($('pr3-flow-title'),d.flowTitle);
  $('pr3-flow').replaceChildren(...d.flow.map(([h,b])=>{const a=document.createElement('li'),s=document.createElement('strong');s.textContent=h;a.append(s,document.createTextNode(b));return a;}));
  const eg=document.createElement('strong');eg.textContent=d.example[0]+': ';$('pr3-example').replaceChildren(eg,document.createTextNode(d.example[1]));
  $('pr3-details').hidden=true;$('pr3-live').textContent='';
  action.removeAttribute('aria-disabled');action.setAttribute('aria-expanded','false');action.textContent='Ver detalhes';
  status('↔ Arraste para girar o modelo');
  cn.setAttribute('aria-label',d.alt+'. Use as setas para girar.');
  dialog.showModal();dialog.scrollTop=0;updateSize();draw(0,0);render();dialog.querySelector('.pr3-close').focus({preventScroll:true});
 }
 function reveal(){
  if(state==='detail'&&!reduce.matches)return;
  action.setAttribute('aria-expanded','true');
  if(reduce.matches){state='ready';root.dataset.cut='ready';$('pr3-details').hidden=false;action.textContent='Ver detalhes';draw(2.85,0);$('pr3-flow-title').focus({preventScroll:true});return;}
  $('pr3-details').hidden=true;state='detail';root.dataset.cut='setup';start=performance.now();last=0;yy=.24;pitch=.06;action.textContent='Em cena…';action.setAttribute('aria-disabled','true');render();
 }
 function rotate(delta){yy+=delta;draw(state==='ready'?2.85:state==='detail'?(performance.now()-start)/1000:0,0);}
 document.addEventListener('click',e=>{
  const a=e.target.closest('.kam-card[href="#projeto-tupa"],.kam-card[href="#projeto-jarvis"],.pr3-inline');
  if(!a||e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
  const key=a.getAttribute('href').slice('#projeto-'.length);
  if(!data[key])return;e.preventDefault();routeOpen(key,a);
 });
 for(const [key,d] of Object.entries(data)){
  const area=$('projeto-'+key);if(!area)continue;
  const a=document.createElement('a');a.href='#projeto-'+key;a.className='pr3-inline';a.textContent='Ver '+d.title+' em 3D';area.append(a);
 }
 dialog.querySelector('.pr3-close').addEventListener('click',()=>dialog.close());action.addEventListener('click',reveal);
 dialog.addEventListener('close',()=>{if(raf)cancelAnimationFrame(raf);raf=0;pointer=null;size=null;source?.focus({preventScroll:true});});
 dialog.querySelectorAll('[data-turn]').forEach(b=>b.addEventListener('click',()=>rotate(Number(b.dataset.turn)*.34)));
 cn.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key))return;e.preventDefault();
  if(e.key==='Home'){yy=.24;pitch=.06;rotate(0);}
  if(e.key==='ArrowLeft'||e.key==='ArrowRight')rotate(e.key==='ArrowLeft'?-.21:.21);
  if(e.key==='ArrowUp'||e.key==='ArrowDown'){pitch=limit(pitch+(e.key==='ArrowUp'?-.14:.14),-.42,.42);rotate(0);}
 });
 cn.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button>0)return;pointer={id:e.pointerId,x:e.clientX,y:e.clientY};cn.setPointerCapture?.(e.pointerId);});
 cn.addEventListener('pointermove',e=>{if(pointer?.id!==e.pointerId)return;const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;yy+=dx*.011;pitch=limit(pitch+dy*.005,-.42,.42);pointer.x=e.clientX;pointer.y=e.clientY;rotate(0);});
 for(const x of ['pointerup','pointercancel','lostpointercapture'])cn.addEventListener(x,()=>{pointer=null;});
 new ResizeObserver(()=>{if(dialog.open){updateSize();rotate(0);}}).observe(cn);
 reduce.addEventListener('change',()=>{if(!dialog.open)return;if(raf){cancelAnimationFrame(raf);raf=0;}if(reduce.matches&&state==='detail')reveal();else{rotate(0);render();}});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&dialog.open)render();});
})();
