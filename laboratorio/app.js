import {$, all, body, close, dialog, esc, notify, panel, show} from './ui.js?v=3'
import {action, benchClick, initBench, renderBench, sample} from './bench.js?v=webgl-1'
import {commands, intent} from './commands.mjs?v=3'
import {projectClick} from './projects.js?v=3'

import {description, labels, titles} from './catalog.js'

const hall=$('#hall'),canvas=$('#world'),dock=$('#dock'),picker=$('#selector')
const ids=Object.keys(titles)
let selected='bancada',focused=false,toolOpen=false,small=false,spread=0
let mic,camera,world,illustrated=false
const title=$('#projectTitle'),components=$('#pieces'),activate=$('#activate')

function place(positions,parts) {
  for (const [id,{x,y}] of Object.entries(positions)) {
    const tag=$('#tab-'+id)
    tag.style.left=x+'px'
    tag.style.top=y+'px'
  }
  for(const {key,x,y} of parts) {
    const el=$('[data-piece="'+key+'"]',components)
    if(!el) continue
    el.style.left=x+'px'
    el.style.top=y+'px'
  }
}
function paintStill() {
  if (!illustrated) return
  const poster=(!small&&!focused)?'mesa':selected+(spread>=50?'-aberto':'')
  const src='./renders/'+(small?'mobile-':'')+poster+'.webp'
  if ($('#still').getAttribute('src')!==src) $('#still').src=src
  hall.classList.toggle('poster-grid',spread>=50)
}
function fallback(){
  illustrated=true
  canvas.hidden=true
  $('#world').tabIndex=-1
  $('#still').hidden=$('#lite').hidden=false
  hall.classList.add('illustrated')
  small=matchMedia('(max-width:759px),(max-aspect-ratio:112/100)').matches
  hall.classList.toggle('compact',small)
  drawControls()
  paintStill()
}
function restore(){
  illustrated=false
  canvas.hidden=false
  $('#world').tabIndex=0
  $('#still').hidden=$('#lite').hidden=true
  hall.classList.remove('illustrated')
  drawControls()
}
function drawControls(){
  hall.classList.toggle('focused',focused)
  $('#back').hidden=!focused
  $('#stations').hidden=focused||small
  picker.hidden=dock.hidden=!focused&&!small
  $('#welcome').hidden=small||focused
  title.textContent=titles[selected]
  $('#purpose').textContent=focused?description[selected]:''
  $('#control').hidden=!focused||selected==='hq'
  activate.textContent=!focused?'Explorar':({hq:'Ler a HQ',bancada:'Abrir ferramenta',jarvis:'Testar rotina',tupa:'Iniciar treino'})[selected]
  components.innerHTML=Object.entries(labels[selected]).map(([key,label])=>
    `<button data-piece="${key}">${label}</button>`).join('')
  for (const b of all('#stations button')) b.classList.toggle('current',b.dataset.project===selected)
  components.hidden=!(focused && spread>0 && selected!=='hq')
  paintStill()
}
function select(id,detail=true,instant=false) {
  close()
  if (toolOpen) {
    toolOpen=false
    $('#tool').hidden=true
    panel.replaceChildren()
    hall.hidden=false
    world?.pause(false)
  }
  selected=id
  focused=detail
  spread=0
  hall.classList.remove('opening')
  $('#spread').value='0'
  $('#percent').textContent='0%'
  drawControls()
  world?.select(id,focused,0,instant)
  if (focused||small) title.focus({preventScroll:true})
  else $('#tab-'+id).focus({preventScroll:true})
}
function table(){
  stopDevices()
  select(selected,false)
  window.scrollTo(0,0)
}
function tool(){
  close()
  stopDevices()
  toolOpen=true
  selected='bancada'
  world?.pause(true)
  hall.hidden=true
  $('#tool').hidden=false
  renderBench()
  $('.tool-head .back').focus({preventScroll:true})
  window.scrollTo(0,0)
}
initBench(tool)
function setSpread(n) {
  if(!focused||selected==='hq'||toolOpen) return
  spread=Math.max(0,Math.min(100,Math.round(n)))
  $('#spread').value=spread
  $('#percent').textContent=spread+'%'
  components.hidden=spread===0
  hall.classList.toggle('opening',spread>0 && spread<74)
  world?.split(spread)
  paintStill()
}
function part(key) {
  if (selected==='bancada') action(key)
  else if (selected==='hq') readComic(0)
  else projectClick({part:key})
}
function startTool() {
  if (!focused) {select(selected,true);return}
  if (selected==='bancada') tool()
  else part({hq:'book',jarvis:'input',tupa:'practice'}[selected])
}
function next(offset) {
  const id=ids[(ids.indexOf(selected)+offset+ids.length)%ids.length]
  select(id,focused)
}
$('#spread').oninput=e=>setSpread(+e.target.value)
function hover(key) {
  for (const b of all('#stations button')) b.classList.toggle('lit',b.dataset.project===key)
}
async function init() {
  try {
    const {createScene}=await import('./scene.js')
    world=createScene(canvas,{select,activate:startTool,part,place,hover,layout:flag=>{
      small=flag
      drawControls()
    },fallback,restore})
    world.select(selected,focused,spread,true)
    if(toolOpen) world.pause(true)
  } catch(error) {
    console.info('Modo ilustrado',error.message)
    fallback()
  }
  hall.setAttribute('aria-busy','false')
  $('#loading').hidden=true
}
window.addEventListener('resize',()=>{if(illustrated) fallback()})

async function readComic(step) {
  if (!step) show('Vitrine', '<p>Carregando a HQ…</p>')
  const current = body.firstElementChild
  try {
    const {comic} = await import('./hq.js?v=3')
    if (dialog.open && current === body.firstElementChild) comic(step)
  } catch {
    if (dialog.open && current === body.firstElementChild) show('Vitrine', '<p>Confira a conexão e tente abrir a HQ novamente.</p>')
  }
}

function open(which) {
  switch (which) {
    case 'lab': table(); break
    case 'sobre':
      show('Sobre mim', `<p>Sou Renan Rosendo. Trabalho com desenvolvimento web, automação e IA aplicada. Criei o Fora do Script para você experimentar as ferramentas e conhecer minha história em quadrinhos.</p>
        <div class="inline"><button data-dialog="resultados">Projetos</button><button data-dialog="hq">Ler a HQ</button><button data-dialog="contato">Contato</button></div>`)
      break
    case 'resultados':
      show('Resultados e projetos', `<div class="choices">
        <button data-jump="bancada"><b>Bancada de Dados</b>Compare dois arquivos, confira a origem de cada diferença e exporte o resultado.</button>
        <button data-jump="tupa"><b>Tupã · Em desenvolvimento</b>Treino e revisão com perguntas de exemplo.</button>
        <button data-jump="jarvis"><b>JARVIS · Demonstração</b>Simule uma rotina de organização de tarefas.</button>
        <button data-dialog="hq"><b>Fora do Script</b>Leia as páginas da HQ autoral.</button></div>`)
      break
    case 'contato':
      show('Contato', `<p>Acompanhe o trabalho de Renan Rosendo no GitHub.</p><div class="inline">
        <a href="https://github.com/renanrosendo780-web" target="_blank" rel="noopener">Perfil do Renan ↗︎</a>
        <a href="https://github.com/renanrosendo780-web/fora-do-script" target="_blank" rel="noopener">Código do portfólio ↗︎</a></div>`)
      break
    case 'hq': select('hq',true); readComic(0); break
    case 'comandos':
      show('Painel de comandos', `<p>Digite, toque ou fale. O prefixo “Jarvis” é opcional.</p>
        <form id="commandForm">
          <label>Comando<input name="cmd" placeholder="Jarvis, abrir a HQ" autocomplete="off" maxlength="160"></label>
          <div class="inline"><button type="submit" class="primary">Executar</button>
            <button id="voice" type="button" aria-pressed="false">Falar comando</button></div>
          <p id="cmdStatus" role="status">O microfone só liga ao pedir, com permissão e voz local em português. Uma frase por vez.</p>
        </form>
        <div class="suggestions">${commands.map(([k,name]) =>
          `<button data-command="${k}">${name}</button>`).join('')}</div>
        <p class="muted">Use a barra de camadas com toque ou setas. A palma aberta chama este painel.</p>
        <button data-dialog="gestos">Como usar gestos</button>`)
      $('#commandForm').onsubmit = e => { e.preventDefault(); execute(intent(e.target.elements.cmd.value)) }
      if (matchMedia('(pointer:fine)').matches) $('#commandForm input').focus()
      break
    case 'gestos':
      show('Controle por gestos', `<ol class="steps">
        <li>Mostre a palma aberta por 750 ms para chamar o painel de comandos. Abaixe a mão antes de repetir.</li>
        <li>Escolha um holograma. Com o painel fechado, junte o polegar e o indicador por um instante. Afaste os dedos para abrir as camadas.</li>
        <li>Varie a distância ou feche a pinça para remontar. Você também pode usar a barra, o toque ou as setas.</li></ol>
        <p>A câmera é opcional. O detector é baixado ao ativar. Os quadros são processados no aparelho. Sair da aba desliga a câmera.</p>
        <button class="primary" id="enableCamera">${camera ? 'Desligar gestos' : 'Ativar câmera'}</button>`)
      break
  }
}


function execute(key) {
  stopVoice()
  switch(key) {
    case 'hq': open('hq'); break
    case 'tupa':
    case 'jarvis': select(key); break
    case 'sample': sample(); break
    case 'model':
    case 'failures':
    case 'review':
    case 'inspect': action(key); break
    case 'projects':
    case 'table': table(); break
    case 'split':
    case 'join':
      if(!focused||selected==='hq'||toolOpen) select(selected==='hq'?'bancada':selected)
      close()
      setSpread(key==='split'?100:0)
      break
    case 'close': close(); break
    default:
      $('#cmdStatus').textContent='Comando não reconhecido. Tente “abrir a HQ” ou escolha uma opção abaixo.'
      $('#commandForm input').focus()
  }
}

function stopVoice(message = 'Microfone desligado.') {
  if (!mic) return
  const current = mic
  mic = null
  current.abort()
  if ($('#voice')) {
    $('#voice').textContent = 'Falar comando'
    $('#voice').setAttribute('aria-pressed','false')
    $('#cmdStatus').textContent = message
  }
}
async function toggleVoice() {
  if (mic) { stopVoice(); return }
  const session = mic = new AbortController()
  const status = msg => { if (mic === session) $('#cmdStatus').textContent = msg }
  const finish = (msg, text) => {
    if (mic !== session) return
    stopVoice(msg)
    if (text && dialog.open && !document.hidden) execute(intent(text))
  }
  $('#voice').textContent = 'Interromper'
  $('#voice').setAttribute('aria-pressed','true')
  status('Verificando voz local…')
  const timer = setTimeout(() => finish('Tempo esgotado. Microfone desligado.'),15000)
  session.signal.addEventListener('abort', () => clearTimeout(timer), {once:true})
  try {
    const {listen} = await import('./voice.js?v=3')
    await listen({signal:session.signal,status,finish})
  } catch { finish('Voz indisponível. Digite ou escolha um comando.') }
}
dialog.addEventListener('panelchange', () => stopVoice())
window.addEventListener('blur', () => stopVoice())

function stopCamera() {
  if (!camera) return
  camera.abort()
  camera = null
  $('#gestureLabel').textContent = 'Gestos'
  $('#gesture').setAttribute('aria-label','Ativar gestos')
  $('#gestureState').textContent = 'Câmera desligada'
  $('#gesture').setAttribute('aria-pressed','false')
  $('#stopCamera').hidden = true
  if ($('#enableCamera')) $('#enableCamera').textContent = 'Ativar câmera'
}
async function toggleCamera() {
  if (camera) { stopCamera(); return }
  const session = camera = new AbortController()
  const status = text => {
    if (camera === session && $('#gestureState').textContent !== text) $('#gestureState').textContent = text
  }
  const fail = message => {
    if (camera !== session) return
    stopCamera()
    const fallback = ' Use o controle de camadas com toque, mouse ou teclado.'
    if (dialog.open) {
      const info = document.createElement('p')
      info.setAttribute('role','alert')
      info.textContent = message + fallback
      body.append(info)
    } else show('Gestos indisponíveis', '<p>' + esc(message) + fallback + '</p>')
  }
  $('#gestureLabel').textContent = 'Desligar'
  $('#gesture').setAttribute('aria-label','Desligar gestos e câmera')
  $('#gesture').setAttribute('aria-pressed','true')
  $('#stopCamera').hidden = false
  status('Iniciando…')
  const timer = setTimeout(() => fail('Tempo de ativação esgotado.'),90000)
  session.signal.addEventListener('abort', () => clearTimeout(timer), {once:true})
  try {
    const {start} = await import('./gestures.js?v=3')
    await start({
      signal:session.signal, status, fail,
      setSpread:value=>{
        if (selected==='hq'||toolOpen) return
        if (!focused && value>3) select(selected,true)
        if (focused) setSpread(value)
      },
      openInterface:() => open('comandos'),
      active:() => !dialog.open && !document.hidden && !toolOpen
    })
    if (camera === session) notify('Câmera ativa. Junte os dedos para iniciar a pinça ou mostre a palma por 750 ms.')
  } catch (error) { fail(error.message.startsWith('Failed') ? 'Não foi possível carregar os gestos.' : error.message) }
  finally { clearTimeout(timer) }
}
function stopDevices() { stopVoice(); stopCamera() }
document.addEventListener('visibilitychange', () => { if (document.hidden) stopDevices() })
window.addEventListener('pagehide', stopDevices)


document.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b||b.disabled) return
  const d=b.dataset
  if(d.back!==undefined) table()
  if(d.project||d.jump) select(d.project||d.jump)
  if(d.dialog) open(d.dialog)
  if(d.next) next(+d.next)
  if(d.turn) world?.rotate(Number(d.turn)*Math.PI/6)
  if(d.piece) part(d.piece)
  if(d.command) execute(d.command)
  if(d.spread!==undefined) setSpread(Number(d.spread))
  if(d.hq) readComic(Number(d.hq))
  if(d.action) action(d.action)
  benchClick(d)
  projectClick(d)
  if(b.id==='activate') startTool()
  if(b.id==='gesture') camera?stopCamera():open('gestos')
  if(b.id==='enableCamera'){close(); toggleCamera()}
  if(b.id==='stopCamera') stopCamera()
  if(b.id==='voice') toggleVoice()
})

document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.target.closest('input,select,textarea,[contenteditable]')) return
  if(dialog.open){
    if($('.comic-page')&&['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault()
      readComic(e.key==='ArrowLeft'?-1:1)
    }
    return
  }
  if(e.key==='Escape') { table();return }
  if(e.key==='1') {table();return}
  const target={'2':'resultados','3':'sobre','4':'resultados','5':'contato','/':'comandos'}[e.key]
  if(target){e.preventDefault(); open(target);return}
  if(toolOpen) return
  if(e.key==='Enter'&&(e.target===canvas||e.target===title)) {e.preventDefault();startTool();return}
  if((e.target===canvas||e.target===title)&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
    e.preventDefault()
    const sign=e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:1
    if(!focused || e.key==='ArrowUp'||e.key==='ArrowDown') next(sign)
    else world?.rotate(sign*Math.PI/12)
  }
})
init()

// Read-only mesh inventory used by integration tests and the geometry inspector.
export function inspectScene(){ return world?.inspect() || [] }
