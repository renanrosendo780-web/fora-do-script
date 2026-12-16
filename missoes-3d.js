(()=>{
const $=id=>document.getElementById('pr3-'+id),dialog=$('dialog');let canvas=$('canvas'),root=dialog.querySelector('.pr3-root'),button=dialog.querySelector('.pr3-action'),details=$('details'),reduced=matchMedia('(prefers-reduced-motion: reduce)')
if(!dialog.showModal)return
const projects={
 jarvis:['02 · JARVIS','Susanoo do Kakashi','Obito dá o salto. O Susanoo toma forma. Veja como o JARVIS transforma um pedido em uma rotina.','Do pedido ao retorno',['Pedido','Diga ou escreva o que você quer fazer.'],['Ação','O JARVIS interpreta o pedido e executa a rotina pelos Atalhos do iOS.'],['Retorno','Confira o que foi registrado e o que ainda precisa de confirmação.'],'“Resume meus gastos” → o JARVIS lê apenas os registros disponíveis, resume os gastos e indica o que ficou sem registro.',5.15,'guardiao'],
 tupa:['01 · Tupã','Tupi • Forma de fogo','Tupã é um projeto de estudos em desenvolvimento. Acompanhe o despertar do Tupi.','Como estudar com o Tupã',['Praticar','Escolha um assunto e resolva um bloco de questões.'],['Entender','Revise o raciocínio da resposta e identifique onde errou.'],['Voltar ao que faltou','Use seu progresso para decidir o que revisar.'],'Errou uma questão de músculos? Leia a explicação e tente outra sobre o mesmo tema.',4.6,'tupi']
}
const scripts={}
const dir=new URL('.',document.currentScript.src);
function load(name){
 return scripts[name]??=new Promise((resolve,reject)=>{
 const tag=document.createElement('script');tag.src=new URL(name+'.js',dir);tag.onload=resolve;tag.onerror=()=>{delete scripts[name];reject()};document.head.append(tag)
 })
}
const bundles={};
function assets(k){
 const names=[k==='jarvis'?'susanoo-work.glb':'tupi-work.glb','obito-missoes.svg'];
 return bundles[k]??=Promise.all(names.map(async (name,i)=>{const r=await fetch(new URL(name,dir));if(!r.ok)throw Error(name+' indisponível');return i?r.text():r.arrayBuffer()})).catch(e=>{delete bundles[k];throw e});
}
let source,key,engine,yaw,frame,time,playing,last,clock,pointer,serial=0
const reset=()=>yaw=0
function paint(){
 if(engine&&dialog.open)engine.draw(null,time,yaw,clock)
}
function finish(){
 pose.disabled=false;root.dataset.pose='final';playing=false;time=projects[key][8];details.hidden=false
 button.textContent=reduced.matches?'Detalhes':'Rever transformação';button.setAttribute('aria-expanded','true')
 $('status').textContent=key==='jarvis'?'↔ Arraste para girar':'↔ Arraste para girar';$('live').textContent='Explicação disponível abaixo.'
 paint()
}
function tick(now){
 if(!dialog.open||document.hidden||!engine)return
 let delta=last?(now-last)/1000:0;last=now
 if(playing){
 time+=delta;clock+=delta
 if(time>=projects[key][8])return finish()
 $('status').textContent=time<.56?'Preparação':time<1.6?'Salto':key==='jarvis'?(time<3.15?'Formação':'Abertura das asas'):(time<2.45?'Pouso':'Despertar')
 paint()
 }else if(key==='tupa'&&time<0&&!reduced.matches){clock+=delta;paint()}else return
 frame=requestAnimationFrame(tick)
}
function resume(){cancelAnimationFrame(frame);last=0;if(!document.hidden&&dialog.open)frame=requestAnimationFrame(tick)}
async function open(k,a){
 if(dialog.open)return;
 const id=++serial,d=projects[k];source=a;key=k
 const old=a.getAttribute('aria-busy');a.setAttribute('aria-busy','true');
 try{
 const [_,model]=await Promise.all([load(d[9]),assets(k)]);if(serial!==id)return
 const fresh=canvas.cloneNode(false);canvas.replaceWith(fresh);observer.unobserve(canvas);canvas=fresh;connect();observer.observe(canvas)
 engine=k==='jarvis'?window.Susanoo(canvas,canvas.parentNode,model[0],model[1]):window.TupiRig(canvas,canvas.parentNode,model[0],model[1])
 for(let b of arms.children)b.setAttribute('aria-pressed',+b.value===0);pose.disabled=false;pose.hidden=k!=='jarvis';pose.value=0
 root.dataset.route=k;root.dataset.pose='idle';reset();clock=0;time=-1;playing=false
 for(let [i,n] of ['label','title','brief','flow-title'].entries())$(n).textContent=i?d[i]:'Missão '+d[i]
 $('flow').replaceChildren(...d.slice(4,7).map(([title,text],i)=>{let li=document.createElement('li'),b=document.createElement('strong');b.textContent='0'+(i+1)+' · '+title;li.append(b,text);return li}))
 $('example').textContent=d[7];$('live').textContent='';details.hidden=true;button.textContent=k==='jarvis'?'Detalhes':'Ver detalhes';button.setAttribute('aria-expanded','false')
 $('status').textContent=key==='jarvis'?'↔ Arraste para girar':'↔ Arraste para girar';canvas.setAttribute('aria-label',d[1]+' em três dimensões. Use as setas para girar e Home para centralizar.')
 dialog.showModal();dialog.scrollTop=0
 if(reduced.matches)finish();else{paint();resume()}
 }catch(err){if(id===serial){if(dialog.open)dialog.close();location.hash='projeto-'+k;const card=document.getElementById('projeto-'+k);card.scrollIntoView();let hint=card.querySelector('.pr3-fallback');if(!hint){hint=document.createElement('p');hint.className='pr3-fallback';hint.setAttribute('role','status');card.append(hint)}hint.textContent='A cena em 3D não abriu neste navegador. A descrição do projeto continua disponível aqui.' }}finally{if(old===null)a.removeAttribute('aria-busy');else a.setAttribute('aria-busy',old);}
}
for(let k in projects){
 const a=document.createElement('a');a.href='#projeto-'+k;a.className='pr3-inline';a.textContent='Ver '+projects[k][1]+' em 3D';document.getElementById('projeto-'+k).append(a)
}
document.addEventListener('click',e=>{
 const a=e.target.closest('.kam-card,.pr3-inline')
 if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return
 let k=a.hash.slice(9);if(!projects[k])return;e.preventDefault();open(k,a)
})
button.onclick=()=>{
 if(reduced.matches){details.scrollIntoView({block:'nearest'});return}if(playing){finish();return}
 if(key==='tupa')pick(0);pose.value=0;engine.pose?.(0);pose.disabled=true;pointer=null;root.dataset.pose='jump';playing=true;time=0;clock=0;reset();button.textContent='Pular animação';resume()
}
dialog.querySelector('.pr3-close').onclick=()=>dialog.close()
dialog.onclose=()=>{serial++;cancelAnimationFrame(frame);engine?.dispose();engine=null;pointer=null;source.focus({preventScroll:true})}
function turn(dir){if(playing)return;if(dir)yaw=yaw+dir;else reset();paint()}
dialog.querySelectorAll('[data-turn]').forEach(b=>b.onclick=()=>turn(+b.dataset.turn*Math.PI/8))
const pose=document.createElement('input')
pose.type='range';pose.min=0;pose.max=100;pose.value=0;pose.setAttribute('aria-label','Transição entre pose frontal e avanço')
pose.oninput=()=>engine?.pose?.(+pose.value/100)
const row=document.createElement('label');row.className='pose';row.append('Frontal',pose,'Avanço');root.querySelector('.pr3-controls').after(row)
const arms=document.createElement('div');arms.className='arms';arms.setAttribute('aria-label','Localizar tentáculo')
function pick(i){
 if(playing)return
 yaw=i===8?.96:i===7?-.32:0
 engine.highlight(i);paint()
 for(let b of arms.children)b.setAttribute('aria-pressed',Number(b.value)===i)
}
for(let i=0;i<=8;i++){
 const b=document.createElement('button');b.value=i;b.textContent=i||'Todos';b.setAttribute('aria-label',i?'Destacar tentáculo '+i:'Ver todos os tentáculos');b.onclick=()=>pick(i);arms.append(b)
}
row.after(arms)
function connect(){
canvas.onkeydown=e=>{const dir={Home:0,ArrowLeft:-.2,ArrowRight:.2}[e.key];if(dir!==undefined){e.preventDefault();turn(dir)}}
canvas.onpointerdown=e=>{if(!playing&&e.isPrimary&&e.button===0){pointer=e.clientX;canvas.setPointerCapture(e.pointerId)}}
canvas.onpointermove=e=>{if(!playing&&pointer!=null&&e.isPrimary){yaw=yaw+(e.clientX-pointer)*.013;pointer=e.clientX;paint()}}
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=()=>pointer=null
}
const observer=new ResizeObserver(paint)
document.addEventListener('visibilitychange',resume)
reduced.onchange=()=>{if(dialog.open&&reduced.matches)finish()}
})()
