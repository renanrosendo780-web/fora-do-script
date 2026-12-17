import {$, all, body, close, dialog, esc, notify, panel, show} from './ui.js?v=3'
import {action, benchClick, initBench, renderBench, sample} from './bench.js?v=3'
import {commands, intent} from './commands.mjs?v=3'
import {projectClick, renderProject} from './projects.js?v=3'

let project, spread = 0, mic, camera

function selectProject(key) {
  project = key
  all('[data-project]').forEach(b => {
    const active = b.dataset.project === project
    b.setAttribute('aria-selected', active)
    b.tabIndex = active ? 0 : -1
  })
  $('#projectPanel').setAttribute('aria-labelledby','tab-' + key)
  if (key === 'bancada') renderBench(0)
  else renderProject(key, 0)
  setSpread(0)
}
initBench(selectProject)
selectProject('bancada')

function setSpread(value) {
  spread = Math.max(0, Math.min(100, Number(value) || 0))
  panel.classList.toggle('expanded',spread > 0)
  $('.layers',panel).style.setProperty('--spread', spread / 100)
  $('#spread').value = spread
  $('#percent').textContent = spread + '%'
}
$('#projetos').addEventListener('input', e => { if (e.target.id === 'spread') setSpread(e.target.value) })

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
    case 'lab': action('lab'); break
    case 'sobre':
      show('Sobre mim', `<p>Sou Renan Rosendo. Trabalho com desenvolvimento web, automação e IA aplicada. Criei o Fora do Script para você experimentar as ferramentas e conhecer minha história em quadrinhos.</p>
        <div class="inline"><button data-dialog="hq">Ler a HQ</button><button data-dialog="contato">Contato</button></div>`)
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
    case 'hq': readComic(0); break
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
        <li>Com o painel fechado, junte o polegar e o indicador por um instante. Afaste os dedos para abrir as camadas.</li>
        <li>Varie a distância ou feche a pinça para remontar. Você também pode usar a barra, o toque ou as setas.</li></ol>
        <p>A câmera é opcional. O detector é baixado ao ativar. Os quadros são processados no aparelho. Sair da aba desliga a câmera.</p>
        <button class="primary" id="enableCamera">${camera ? 'Desligar gestos' : 'Ativar câmera'}</button>`)
      break
  }
}

function focusTable() {
  $('#projetos').scrollIntoView({block:'start'})
  $('#tab-' + project).focus({preventScroll:true})
}
function execute(key) {
  stopVoice()
  switch (key) {
    case 'hq': open('hq'); break
    case 'tupa':
    case 'jarvis': close(); selectProject(key); focusTable(); break
    case 'sample': sample(); focusTable(); break
    case 'model':
    case 'failures':
    case 'review':
    case 'inspect': action(key); break
    case 'projects': close(); focusTable(); break
    case 'split': close(); setSpread(100); focusTable(); break
    case 'join':
    case 'table': close(); setSpread(0); focusTable(); break
    case 'close': close(); break
    default:
      $('#cmdStatus').textContent = 'Comando não reconhecido. Tente “abrir a HQ” ou escolha uma opção abaixo.'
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
  $('#gestureLabel').textContent = 'Ativar gestos'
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
  $('#gestureLabel').textContent = 'Desligar gestos'
  $('#gesture').setAttribute('aria-pressed','true')
  $('#stopCamera').hidden = false
  status('Iniciando…')
  const timer = setTimeout(() => fail('Tempo de ativação esgotado.'),90000)
  session.signal.addEventListener('abort', () => clearTimeout(timer), {once:true})
  try {
    const {start} = await import('./gestures.js?v=3')
    await start({
      signal:session.signal, status, fail, setSpread,
      openInterface:() => open('comandos'),
      active:() => !dialog.open && !document.hidden && panel.getBoundingClientRect().bottom > 0
    })
    if (camera === session) notify('Câmera ativa. Junte os dedos para iniciar a pinça ou mostre a palma por 750 ms.')
  } catch (error) { fail(error.message.startsWith('Failed') ? 'Não foi possível carregar os gestos.' : error.message) }
  finally { clearTimeout(timer) }
}
function stopDevices() { stopVoice(); stopCamera() }
document.addEventListener('visibilitychange', () => { if (document.hidden) stopDevices() })
window.addEventListener('pagehide', stopDevices)

document.addEventListener('click', e => {
  const b = e.target.closest('button')
  if (!b || b.disabled) return
  const d = b.dataset
  if (d.project) selectProject(d.project)
  if (d.jump) { close(); selectProject(d.jump); focusTable() }
  if (d.dialog) open(d.dialog)
  if (d.command) execute(d.command)
  if (d.spread !== undefined) setSpread(d.spread)
  if (d.hq) readComic(Number(d.hq))
  if (d.action) action(d.action)
  if (d.part && project === 'bancada') action(d.part)
  benchClick(d)
  projectClick(d)
  if (b.id === 'gesture') camera ? stopCamera() : open('gestos')
  if (b.id === 'enableCamera') { close(); toggleCamera() }
  if (b.id === 'stopCamera') stopCamera()
  if (b.id === 'voice') toggleVoice()
})
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input,select,textarea,[contenteditable]')) return
  if (dialog.open) {
    if ($('.comic-page') && ['ArrowLeft','ArrowRight'].includes(e.key)) {
      e.preventDefault()
      readComic(e.key === 'ArrowLeft' ? -1 : 1)
    }
    return
  }
  const tab = e.target.closest('[role=tab]')
  if (tab && ['ArrowRight','ArrowLeft','Home','End'].includes(e.key)) {
    e.preventDefault()
    const tabs = all('[role=tab]')
    const i = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 :
      (tabs.indexOf(tab) + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length
    tabs[i].click()
    tabs[i].focus()
    return
  }
  if (e.key === '1') focusTable()
  const target = {'2':'lab','3':'sobre','4':'resultados','5':'contato','/':'comandos'}[e.key]
  if (target) { e.preventDefault(); open(target) }
})
