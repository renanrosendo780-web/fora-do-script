window.Susanoo=function(canvas,host,raw,svg){
const gl=canvas.getContext('webgl',{alpha:true,antialias:true,preserveDrawingBuffer:true})
if(!gl)throw Error('WebGL indisponível')
const len=new DataView(raw).getUint32(12,true),doc=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,20,len)))
function read(i){let v=doc.bufferViews[doc.accessors[i].bufferView];return new Uint8Array(raw,28+len+v.byteOffset,v.byteLength)}
const program=gl.createProgram()
function compile(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(program,s);gl.deleteShader(s)}
compile(gl.VERTEX_SHADER,`attribute vec3 p;attribute vec4 color;uniform mat4 M;uniform vec4 cam;uniform vec3 view;varying vec3 C,P;
void main(){vec3 a=(M*vec4(p,1.)).xyz;P=a;C=pow(color.rgb,vec3(.4545));
float z=a.z*cam.x-a.x*cam.y;
gl_Position=vec4((a.x*cam.x+a.z*cam.y-view.z)*cam.z,(a.y-view.x-z*.025)*cam.w,-z*.13,1.);}`)
compile(gl.FRAGMENT_SHADER,`precision highp float;varying vec3 C,P;uniform vec3 view;
float hash(vec3 p){return fract(sin(dot(p,vec3(13.42,53.13,71.7)))*4471.37);}
float cloud(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 u=vec2(0,1);
return mix(mix(mix(hash(i),hash(i+u.yxx),f.x),mix(hash(i+u.xyx),hash(i+u.yyx),f.x),f.y),mix(mix(hash(i+u.xxy),hash(i+u.yxy),f.x),mix(hash(i+u.xyy),hash(i+u.yyy),f.x),f.y),f.z);}
void main(){float m=cloud(P*9.)*.59+cloud(P*29.)*.41;
gl_FragColor=vec4(C*(.77+.42*m)+vec3(.01,.17,.18)*smoothstep(.48,.83,m)*C.b+view.y*vec3(.1,.28,.35),1.);}`)
gl.linkProgram(program);gl.useProgram(program);gl.enable(gl.DEPTH_TEST)
const G=k=>gl.getUniformLocation(program,k),mat=G('M'),cam=G('cam'),view=G('view'),V=gl.ARRAY_BUFFER,I=gl.ELEMENT_ARRAY_BUFFER
const buffers=[],bind=(i,type)=>{let b=gl.createBuffer();buffers.push(b);gl.bindBuffer(type,b);gl.bufferData(type,read(i),gl.STATIC_DRAW);return b}
const meshes=doc.meshes.map(m=>{let a=m.primitives[0];return [bind(a.attributes.POSITION,V),bind(a.attributes.COLOR_0,V),bind(a.indices,I),doc.accessors[a.indices].count]})
const pos=gl.getAttribLocation(program,'p'),col=gl.getAttribLocation(program,'color')
gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(col)
const {cos:C,sin:S}=Math,E=(x,a,b)=>{let u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u)}
function mul(a,b){let r=[];for(let i=0;i<16;i++){let j=i%4,k=i-j;r.push(a[j]*b[k]+a[j+4]*b[k+1]+a[j+8]*b[k+2]+a[j+12]*b[k+3])}return r}
function matrix([a,b,c],[x,y,z,w],s=1){
return [(1-2*y*y-2*z*z)*s,2*(x*y+w*z)*s,2*(x*z-w*y)*s,0,2*(x*y-w*z)*s,(1-2*x*x-2*z*z)*s,2*(z*y+w*x)*s,0,2*(x*z+w*y)*s,2*(y*z-w*x)*s,(1-2*x*x-2*y*y)*s,0,a,b,c,1]}
const zero=[0,0,0,1],identity=matrix([0,0,0],zero)
const anim=doc.animations[0]
for(let ch of anim.channels){let b=read(anim.samplers[ch.sampler].output);doc.nodes[ch.target.node].goal=Array.from(new Float32Array(raw,b.byteOffset+16,4))}
const layer=document.createElement('div');layer.style='position:absolute;inset:0;pointer-events:none;overflow:hidden';layer.innerHTML=svg
host.append(layer);const ob=layer.querySelector('svg');ob.style='position:absolute;transform:translate(-50%,-95%);width:auto'
const particles=document.createElement('canvas');particles.style='position:absolute;inset:0;width:100%;height:100%';layer.append(particles)
let advance=0,prev
function draw(_,t,yaw,clock){
 prev=[_,t,yaw,clock]
 let w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return
 let d=Math.min(devicePixelRatio+0.6,2)
 if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){particles.width=canvas.width=Math.round(w*d);particles.height=canvas.height=Math.round(h*d)}
 let idle=t<0,action=!idle&&t<4.8,zoom=action?1-E(t,2.39,3.45):0
 const scale=Math.min(w/(7.82-5.27*zoom),(h-35)/(4.24-zoom*.09)),center=1.89-.27*(action?1-E(t,1.5,2.03):0)
 gl.viewport(0,Math.round(12*d),canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 gl.uniform4f(cam,C(yaw),S(yaw),scale*2/w,scale*2/h)
 gl.uniform3f(view,center,action?.34*S(Math.PI*E(t,1.38,3.6)):0,0)
 function visit(i,parent){
 let n=doc.nodes[i],phase=n.extras.phase,f=action&&i?E(t,phase,phase+.45):1
 if(!f)return
 let q=n.rotation||zero,x=n.translation.slice(),wing=/^(Raiz|Meio|Ponta|Placas)/.test(n.name),s=n.name.endsWith('_E')?1:-1
 if(n.goal){let a=action?0:advance;q=q.map((k,j)=>k+(n.goal[j]-k)*a);let mag=Math.hypot(...q);q=q.map(v=>v/mag)}
 if(wing){let angle=(1-f)*s*(n.name.startsWith('Placas')?.15:.56);q=[S(angle)*q[2],C(angle)*q[1]+S(angle)*q[3],C(angle)*q[2],C(angle)*q[3]-S(angle)*q[1]]}
 else if(i){x[0]+=s*.26*(1-f);x[2]+=(1-f)*.73;x[1]+=(1-f)*(n.name==='Elmo'?.18:-.15)}
 let M=mul(parent,matrix(x,q,wing?1:.1+.9*f))
 if(n.mesh!=null){
 let [p,c,u,count]=meshes[n.mesh];gl.uniformMatrix4fv(mat,false,M)
 gl.bindBuffer(V,p);gl.vertexAttribPointer(pos,3,gl.FLOAT,false,0,0)
 gl.bindBuffer(V,c);gl.vertexAttribPointer(col,4,gl.UNSIGNED_BYTE,true,0,0)
 gl.bindBuffer(I,u);gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0)
 }
 for(let k of n.children||[])visit(k,M)
 }
 if(idle||t>1.41)visit(0,identity)
 let ctx=particles.getContext('2d');ctx.clearRect(0,0,particles.width,particles.height)
 ob.style.display=action&&t<1.99?'block':'none'
 if(action&&t<3.15){
 const j=ObitoMissionMotion.flight(t,.42,1.54),air=4*j*(1-j),
   compress=22*(E(t,.02,.28)-E(t,.29,.42)),
   y=h/2-12+scale*(center-.13-1.49*j-.55*air);
 ObitoMissionMotion.apply(ob,{x:w/2,y,height:scale*1.75,air,compress,landing:0});
 ob.style.opacity=1-E(t,1.64,2.03)
 ctx.setTransform(d,0,0,d,0,0)
 for(let i=0;i<48;i++){
 let a=i*2.4+t*4,r=scale*(1.2-.4*S(i*23))*(1-E(t,.54+i*.012,2.09+i*.02)),X=w/2+r*C(a),Y=h/2-12+scale*(center-2.44)+r*S(a)
 ctx.strokeStyle='rgba(110,238,255,'+(.8*S(Math.PI*E(t,.4,3)))+')';ctx.lineWidth=1+i%3;ctx.beginPath();ctx.moveTo(X,Y);ctx.lineTo(X+r*.12*S(a),Y-r*.12*C(a));ctx.stroke()
 }
 ctx.resetTransform()
 }
}
return {draw,pose(a){advance=a;if(prev)draw(...prev)},dispose(){layer.remove();buffers.forEach(b=>gl.deleteBuffer(b));gl.deleteProgram(program);canvas.width=1}}
}
