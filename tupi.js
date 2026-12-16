window.TupiRig=function(canvas,host,raw,svg){
const gl=canvas.getContext('webgl',{alpha:true,antialias:true,preserveDrawingBuffer:true})
if(!gl)throw Error('WebGL indisponível')
const len=new DataView(raw).getUint32(12,true),doc=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,20,len)))
function read(i){let v=doc.bufferViews[doc.accessors[i].bufferView];return new Uint8Array(raw,28+len+v.byteOffset,v.byteLength)}
gl.getExtension('OES_standard_derivatives');const program=gl.createProgram()
function compile(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(program,s);gl.deleteShader(s)}
compile(gl.VERTEX_SHADER,`attribute vec3 p;attribute vec4 color;attribute vec4 wt;uniform mat4 M,A,B;uniform vec4 cam;uniform vec3 view;varying vec3 C,P;
void main(){vec3 a=(((1.-wt.y-wt.z)*M+wt.y*A+wt.z*B)*vec4(p,1.)).xyz;P=a;C=pow(color.rgb,vec3(.4545));
float z=a.z*cam.x-a.x*cam.y;
gl_Position=vec4((a.x*cam.x+a.z*cam.y-view.z)*cam.z,(a.y-view.x-z*view.y)*cam.w,-z*.13,1.);}`)
compile(gl.FRAGMENT_SHADER,`#extension GL_OES_standard_derivatives : enable
precision highp float;varying vec3 C,P;uniform vec4 cam;uniform float pulse;
void main(){
vec3 n=normalize(cross(dFdx(P),dFdy(P)));
vec3 v=vec3(n.x*cam.x+n.z*cam.y,n.y,-n.x*cam.y+n.z*cam.x);
float l=dot(v,normalize(vec3(-.42,.8,.55)));
float shade=.76+.1*smoothstep(-.21,-.1,l)+.17*smoothstep(.04,.74,l)+.055*smoothstep(.84,.96,l);
float grain=fract(sin(dot(floor(P*750.),vec3(11.,127.,41.)))*4837.)-.5;
gl_FragColor=vec4(C*shade+vec3(.045,.016,.004)*pow(1.-abs(v.z),2.)+grain*.023+pulse*vec3(.14,.055,0.),1.);}`)
gl.linkProgram(program);gl.useProgram(program);gl.enable(gl.DEPTH_TEST)
const G=k=>gl.getUniformLocation(program,k),mat=G('M'),cam=G('cam'),view=G('view'),V=gl.ARRAY_BUFFER,I=gl.ELEMENT_ARRAY_BUFFER
const buffers=[],bind=(i,type)=>{let b=gl.createBuffer();buffers.push(b);gl.bindBuffer(type,b);gl.bufferData(type,read(i),gl.STATIC_DRAW);return b}
const meshes=doc.meshes.map(m=>{let a=m.primitives[0];let w=null
if(a.attributes.WEIGHTS_0!=null){
 let b=read(a.attributes.WEIGHTS_0),f=new Float32Array(raw,b.byteOffset,b.byteLength/4),j=read(a.attributes.JOINTS_0),v=new Float32Array(f.length)
 for(let k=0;k<f.length;k++)v[k-k%4+j[k]]+=f[k]
 w=gl.createBuffer();buffers.push(w);gl.bindBuffer(V,w);gl.bufferData(V,v,gl.STATIC_DRAW)
}
return [bind(a.attributes.POSITION,V),bind(a.attributes.COLOR_0,V),bind(a.indices,I),doc.accessors[a.indices].count,w]})
const pos=gl.getAttribLocation(program,'p'),col=gl.getAttribLocation(program,'color')
gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(col)
const {cos:C,sin:S}=Math,E=(x,a,b)=>{let u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u)}
function mul(a,b){let r=[];for(let i=0;i<16;i++){let j=i%4,k=i-j;r.push(a[j]*b[k]+a[j+4]*b[k+1]+a[j+8]*b[k+2]+a[j+12]*b[k+3])}return r}
function matrix([a,b,c],[x,y,z,w],s=1){
return [(1-2*y*y-2*z*z)*s,2*(x*y+w*z)*s,2*(x*z-w*y)*s,0,2*(x*y-w*z)*s,(1-2*x*x-2*z*z)*s,2*(z*y+w*x)*s,0,2*(x*z+w*y)*s,2*(y*z-w*x)*s,(1-2*x*x-2*y*y)*s,0,a,b,c,1]}
const zero=[0,0,0,1],identity=matrix([0,0,0],zero)
const W=gl.getAttribLocation(program,'wt'),A=G('A'),B=G('B'),pulse=G('pulse')
const layer=document.createElement('div');layer.style='position:absolute;inset:0;pointer-events:none;overflow:hidden';layer.innerHTML=svg
host.append(layer);const ob=layer.querySelector('svg');ob.style='position:absolute;width:auto'
const bindPose=doc.skins.map(sk=>{let v=read(sk.inverseBindMatrices);return sk.joints.map((j,k)=>new Float32Array(raw,v.byteOffset+64*k,16))})

function draw(_,t,yaw,clock=0){
 const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,devicePixelRatio,1280/w)
 if(!w||!h)return
 if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}
 const j=ObitoMissionMotion.flight(t,.60,1.65),land=Math.max(0,t-1.65),impact=land<.85?S(land*13)*Math.exp(-5*land):0
 const wake=t>=2.54,blink=E(t,2.28,2.54)-E(t,2.54,2.81),phase=E(t,0,.82)-.46*E(t,1.8,3.15)
 const scale=Math.min(w/(1.55+.25*Math.abs(S(yaw))+.31*phase),(h-30)/(1.12+1.12*phase)),center=.003+.34*phase
 gl.viewport(0,Math.round(d*12),canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 gl.uniform4f(cam,C(yaw),S(yaw),scale*2/w,2*scale/h)
 gl.uniform3f(view,center,0,0)
 const worlds=[]
 doc.nodes.forEach((n,i)=>{
 let x=n.translation.slice(),q=zero,tag=n.name,e=n.extras
 if(tag==='Cabeca')x[1]-=impact*.047
 if(tag==='Cabeca')x[1]+=.013*S(Math.PI*E(t,2.77,4.45));
 if(tag.startsWith('Orelha'))q=[0,0,(tag.endsWith("E")?1:-1)*S(.072*impact+.043*S(Math.PI*E(t,2.6,4.4))),C(.072*impact+.043*S(Math.PI*E(t,2.6,4.4)))]
 if(e.control){
 let u=land-.08*(e.control%3)-.145*e.segment
 let wave=land>0&&u>0&&u<1.28?S(u*10)*Math.exp(-3*u):0
 const parity=e.control%2?1:-1;
 const response=E(u,0,.22)*(1-E(u,.64,1.3))*S(u*7.4-e.segment*.52);
 const roll=E(t,2.63+.073*e.control,2.98+.073*e.control)*(1-E(t,3.34+.05*e.control,4.35+.026*e.control));
 let a=parity*(.105*wave+.19*response+.19*roll*(.50+.26*e.segment));
 q=[S(a*.38)*C(a),-S(a*.38)*S(a),C(a*.38)*S(a),C(a*.38)*C(a)]
 }
 if(e.flame){let a=.077*S(clock*4+e.flame);q=[0,0,S(a),C(a)]}
 let m=matrix(x,q)
 if(tag.startsWith('Olho')||tag.startsWith('Palpebra')){m[5]=1-.97*blink;m[1]=.32*blink*e.side}
 worlds[i]=mul(worlds[n.parent]||identity,m)
 })
 doc.nodes.forEach((n,i)=>{
 if(n.mesh==null||n.name.startsWith(wake?'normal':'ativo'))return
 let [p,c,u,count,weights]=meshes[n.mesh]
 if(weights){
 let m=doc.skins[n.skin].joints.map((j,k)=>mul(worlds[j],bindPose[n.skin][k]))
 ;[mat,A,B].forEach((v,k)=>gl.uniformMatrix4fv(v,false,m[k]))
 gl.bindBuffer(V,weights);gl.enableVertexAttribArray(W);gl.vertexAttribPointer(W,4,gl.FLOAT,false,0,0)
 }else{gl.disableVertexAttribArray(W);gl.vertexAttrib4f(W,1,0,0,0);gl.uniformMatrix4fv(mat,false,worlds[i])}
 gl.uniform1f(pulse,0)
 gl.bindBuffer(V,p);gl.vertexAttribPointer(pos,3,gl.FLOAT,false,0,0)
 gl.bindBuffer(V,c);gl.vertexAttribPointer(col,4,gl.UNSIGNED_BYTE,true,0,0)
 gl.bindBuffer(I,u);gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0)
 })
 ob.style.display=t<0?'none':'block'
 if(t>=0){
 const air=4*j*(1-j),compress=20*(E(t,.12,.38)-E(t,.39,.60))+28*Math.max(0,impact),
   x=-1.034*(1-E(j,0,1)), Y=-.37*(1-j)+(.45-.047*impact)*j+.68*air;
   ObitoMissionMotion.apply(ob,{x:w/2+scale*(x-.009*j),y:h/2-12+(center-Y)*scale,height:scale*.405,air,compress,landing:E(j,.72,1)});

 }
}
doc.nodes.forEach((n,i)=>(n.children||[]).forEach(k=>doc.nodes[k].parent=i))
return {draw,dispose(){layer.remove();buffers.forEach(b=>gl.deleteBuffer(b));gl.deleteProgram(program);canvas.width=1}}
}
