import {controls, icon, layers, panel, show} from './ui.js?v=3'

const projects = {
  tupa: {
    title: 'TUPÃ · Estudo e revisão',
    copy: 'Resolva uma questão curta, confira a explicação e refaça as que errou. A plataforma está em desenvolvimento. Esta demonstração usa só perguntas de exemplo.',
    parts: [
      ['practice','Treino','Responder','book'],
      ['mistakes','Caderno de erros','Revisar','review'],
      ['progress','Progresso','Ver tentativas','progress']
    ],
    cta: 'Iniciar treino'
  },
  jarvis: {
    title: 'JARVIS · Assistente e automação',
    copy: 'Escolha uma rotina, defina como ordenar as tarefas e veja o próximo passo. Esta simulação local é inspirada nos atalhos do Renan. Usa uma agenda fictícia, sem acessar o iPhone ou o assistente pessoal.',
    parts: [
      ['input','Entrada','Escolher rotina','list'],
      ['shortcuts','Atalhos','Definir ordem','clock'],
      ['output','Saída','Usar checklist','check']
    ],
    cta: 'Experimentar rotina'
  }
}

const questions = [
  {text:'Uma moeda equilibrada é lançada duas vezes. Qual a chance de sair cara nas duas?',
   choices:['50%','25%','75%'], answer:1, why:'Os lançamentos são independentes. A chance é 1/2 × 1/2 = 1/4 (25%).'},
  {text:'Uma peça de R$ 80 teve desconto de 15%. Qual o preço final?',
   choices:['R$ 65','R$ 72','R$ 68'], answer:2, why:'15% de R$ 80 são R$ 12. Subtraindo o desconto, sobram R$ 68.'},
  {text:'Em uma escala de 1 para 100, quantos metros representa um trecho de 3 cm?',
   choices:['3 m','30 m','300 m'], answer:0, why:'3 × 100 = 300 centímetros, que equivalem a 3 metros.'}
]
let current = 0, attempts = 0, correct = 0
const mistakes = new Set()
function practice(i) {
  current = i
  show('Tupã · Treino', `<p class="eyebrow">Questão de exemplo · ${i+1} de ${questions.length}</p>
    <p>${questions[i].text}</p><div class="inline">${questions[i].choices.map((c,index) =>
    `<button data-choice="${index}">${c}</button>`).join('')}</div>`)
}
function answer(choice) {
  const q = questions[current]
  const hit = q.answer === choice
  attempts++
  if (hit) { correct++; mistakes.delete(current) } else mistakes.add(current)
  show(hit ? 'Resposta correta' : 'Questão salva para revisar', `<p>${q.why}</p>
    <div class="inline"><button class="primary" data-question="${(current+1)%questions.length}">Próxima questão</button>
    <button data-part="mistakes">Caderno de erros</button><button data-part="progress">Ver progresso</button></div>`)
}

const routines = {
  morning: {
    title:'Manhã',
    tasks:[['09:00','Conferir a agenda',2],['10:00','Revisar o projeto',1],['11:30','Organizar arquivos',3]]
  },
  weekly: {
    title:'Revisão semanal',
    tasks:[['Seg','Separar entregas',2],['Qua','Conferir prazos',3],['Sex','Enviar o relatório',1]]
  }
}
let selected = 'morning', byPriority = false
const done = new Set()
function checklist() {
  const routine = routines[selected]
  const order = [0,1,2]
  if (byPriority) order.sort((a,b) => routine.tasks[a][2] - routine.tasks[b][2])
  const next = order.find(i => !done.has(i))
  show('JARVIS · Saída', `<p class="eyebrow">${routine.title} · Exemplo fictício · Ordem por ${byPriority ? 'prioridade' : 'agenda'}</p>
    <p>${next == null ? 'Rotina concluída nesta sessão.' : 'Próximo passo · ' + routine.tasks[next][1]}</p>
    <div class="review-list">${order.map(i => {
      const [time, text, priority] = routine.tasks[i]
      return `<button aria-pressed="${done.has(i)}" data-task="${i}">${done.has(i) ? icon('check') : time}
        <b>${text}</b><span>Prioridade ${priority}</span></button>`
    }).join('')}</div>
    <div class="inline"><button data-part="shortcuts">Mudar ordem</button><button data-part="input">Escolher rotina</button></div>`)
}

export function renderProject(key, spread) {
  const p = projects[key]
  panel.innerHTML = `<div class="head"><h2>${p.title}</h2></div>
    <p class="project-copy">${p.copy}</p>${layers(p.parts,spread)}
    <div class="actions"><button class="primary" data-part="${p.parts[0][0]}">${p.cta}</button></div>${controls(spread)}`
}

export function projectClick(d) {
  if (d.choice !== undefined) answer(Number(d.choice))
  if (d.question !== undefined) practice(Number(d.question))
  if (d.routine) {
    selected = d.routine
    done.clear()
    projectClick({part:'shortcuts'})
  }
  if (d.order) { byPriority = d.order === 'priority'; checklist() }
  if (d.task !== undefined) {
    const i = Number(d.task)
    if (done.has(i)) done.delete(i)
    else done.add(i)
    checklist()
  }
  switch (d.part) {
    case 'practice': practice(current); break
    case 'mistakes':
      show('Tupã · Caderno de erros', mistakes.size ?
        `<p>Refaça uma questão para tirá-la do caderno.</p><div class="choices">${[...mistakes].map(i =>
          `<button data-question="${i}"><b>${questions[i].text}</b>${questions[i].why}</button>`).join('')}</div>` :
        '<p>Não há questões pendentes nesta sessão.</p><button data-part="practice">Treinar</button>')
      break
    case 'progress':
      show('Tupã · Progresso da sessão', `<p>${correct} ${correct === 1 ? 'acerto' : 'acertos'} em ${attempts} ${attempts === 1 ? 'tentativa' : 'tentativas'}. Questões para revisar · ${mistakes.size}.</p>
        <div class="inline"><button data-part="practice">Treinar</button><button data-part="mistakes">Caderno de erros</button></div>`)
      break
    case 'input':
      show('JARVIS · Entrada', `<p>Escolha uma agenda fictícia para iniciar uma nova lista.</p>
        <div class="choices">${Object.entries(routines).map(([k,r]) =>
          `<button data-routine="${k}"><b>${r.title}</b>${r.tasks.map(t => t[1]).join(' · ')}</button>`).join('')}</div>`)
      break
    case 'shortcuts':
      show('JARVIS · Atalhos', `<p>${routines[selected].title} · Como organizar a agenda de exemplo?</p>
        <div class="inline"><button data-order="time">Por agenda</button><button data-order="priority">Por prioridade</button></div>`)
      break
    case 'output': checklist(); break
  }
}
