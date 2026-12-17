export const commands = [
  ['hq', 'Abrir a HQ', 'abrir hq', 'ver hq', 'abrir a agá quê', 'abrir a história em quadrinhos'],
  ['projects', 'Mostrar projetos', 'abrir projetos', 'projetos'],
  ['sample', 'Testar a bancada com dados de exemplo', 'testar bancada', 'testar a bancada'],
  ['tupa', 'Abrir Tupã', 'mostrar tupã'],
  ['jarvis', 'Abrir Jarvis', 'mostrar jarvis'],
  ['inspect', 'Abrir Raio-X', 'abrir o raio x', 'abrir raiox', 'raio x'],
  ['model', 'Usar modelo', 'abrir modelos'],
  ['failures', 'Abrir bancada de falhas', 'abrir a bancada de falhas'],
  ['review', 'Revisar diferenças', 'mostrar divergências'],
  ['split', 'Desmontar projeto', 'abrir camadas'],
  ['join', 'Montar projeto', 'fechar camadas'],
  ['table', 'Voltar para a mesa', 'voltar pra mesa', 'voltar a mesa'],
  ['close', 'Fechar painel', 'fechar o painel', 'fechar']
]

function normalize(text) {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
    .replace(/[^a-z0-9]+/g,' ').trim().replace(/^jarvis /,'')
}
export function intent(input) {
  const phrase = normalize(input)
  return commands.find(([, ...names]) => names.some(name => normalize(name) === phrase))?.[0]
}
