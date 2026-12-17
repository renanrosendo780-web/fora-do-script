import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from "node:fs"
import {csv,compare,defaults,models,recipe,readRecipe,report} from './data.mjs'
import {commands,intent} from './commands.mjs'
import {pinching,tracker} from './gesture-math.mjs'

function sample(model) {
  const {a,b} = models[model]
  return {a: csv(a), b: csv(b), opts: defaults(model), model}
}
const base = sample('estoque')
const {a,b,opts} = base

test('estoque identifica entradas, saídas, alterações, registros e itens iguais', () => {
  const rows = compare(a,b,opts)
  assert.deepEqual(rows.map(r=>r.delta),[0,0,-3,0,-13,6])
  assert.equal(rows[2].lineA,4)
  assert.equal(rows[2].b.quantidade,'15')
  assert.equal(rows[5].kind,'Adicionado')
  assert.equal(compare(b,a,opts)[5].kind,'Removido')
  assert.deepEqual(compare(a,a,{...opts,steps:['altered-only']}),[])
})
test('simulados aceitam vírgula decimal e mostram a variação da nota', () => {
  const t = sample('simulados')
  const rows = compare(t.a,t.b,t.opts,t.model)
  assert.deepEqual(rows.map(r=>r.delta),[1,0,1.5,-1,0])
  assert.equal(rows[2].name,'Biologia')
  assert.match(report(rows,'simulados'), /Simulado 1;Simulado 2/)
})
test('CSV lê BOM, aspas escapadas, quebra de linha, separadores e registros em branco', () => {
  const source = csv('\uFEFFid;produto;quantidade\r\n\r\n1;"Mesa; ""azul""\nA";0,2\r\n')
  assert.equal(source.rows[0].produto,'Mesa; "azul"\nA')
  assert.deepEqual(source.numbers,[3])
  const target = csv('id\tquantidade\n1\t0.3')
  assert.equal(compare(source,target,opts)[0].delta,0.1)
})
test('rejeita cabeçalhos repetidos, CSVs vazios, aspas abertas e número de campos errado', () => {
  for (const input of ['a,a\n1,2','a,b','a,b\n"a,2','a,b\n1,2,3','a,,c\n1,2,3']) assert.throws(()=>csv(input))
})
test('exige chaves e valores válidos mesmo após normalização', () => {
  assert.throws(()=>compare(a,b,{...opts,qa:'id'}),/diferentes/)
  assert.throws(()=>compare(a,b,{...opts,kb:'sku'}),/ausente/)
  for (const x of ['','NaN','-1','6.3.2','0.0000001','1e2','9000000001']) {
    assert.throws(()=>compare(csv('id;quantidade\nx;'+x),b,opts),/Valor inválido/)
  }
  assert.throws(()=>compare(csv('id;quantidade\n ;1'),b,opts),/vazia/)
  const duplicate = csv('id,quantidade\nab,1\n AB ,2')
  assert.throws(()=>compare(duplicate,b,{...opts,steps:['trim','uppercase']}),/duplicada.*2 e 3/)
})
test('receita portátil usa só modelo, posições e regras, aceita V1 e rejeita JSON estranho', () => {
  const table = csv('chave particular,nome privado\nsegredo,1')
  const saved = recipe({a:table,b,opts:{...opts,ka:'chave particular',qa:'nome privado'},model:'livre'})
  assert.deepEqual(saved,{format:'fora-workflow/2',model:'livre',columns:[1,2,1,3],steps:['trim']})
  assert.deepEqual(readRecipe(JSON.stringify(recipe(base)),a,b),{model:'estoque',opts})
  assert.deepEqual(readRecipe(JSON.stringify({...opts,format:'fora-workflow/1'}),a,b).opts,opts)
  for (const raw of ['{}','bad',JSON.stringify({...saved,model:'__proto__'}),JSON.stringify({...saved,steps:['send']}),
    JSON.stringify({...saved,columns:[0,1,2,1]})]) assert.throws(()=>readRecipe(raw,a,b))
})
test('relatório protege fórmulas e preserva nomes com aspas', () => {
  const t = csv('id;produto;quantidade\n=1+1;" @CMD ""x""";2')
  const row = csv(report(compare(t,t,opts))).rows[0]
  assert.equal(row.Chave,"'=1+1")
  assert.equal(row['Descrição'],"' @CMD \"x\"")
})
test('comandos de texto e voz aceitam o prefixo opcional, acentos e pontuação', () => {
  for (const [key,name] of commands) {
    assert.equal(intent(name),key)
    assert.equal(intent('Jarvis, '+name.toUpperCase()+'!'),key)
  }
  assert.equal(intent('abrir raio x.'),'inspect')
  assert.equal(intent('jarvis abrir tupa'),'tupa')
  assert.equal(intent('Comando inventado'), undefined)
})
const hand = (gap,open=false) => {
  const p = Array.from({length:21},()=>({x:.5,y:.5}))
  p[0].y=.9
  p[4].x=.5-gap
  if (open) for (const tip of [8,12,16,20]) p[tip].y=.2
  return p
}
test('a palma precisa ficar aberta durante 750 ms, sem repetição até ser liberada', () => {
  const track = tracker(), palm = hand(.4,true)
  for (let t=0;t<750;t+=150) assert.ok(!track(palm,t).open)
  assert.ok(track(palm,750).open)
  for (let t=900;t<2300;t+=150) assert.ok(!track(palm,t).open)
  track(null,2400)
  track(null,2800)
  for (let t=3000;t<3750;t+=150) assert.ok(!track(palm,t).open)
  assert.ok(track(palm,3750).open)
})
test('a pinça exige início deliberado e controla toda a faixa de abertura', () => {
  const track = tracker()
  assert.equal(pinching(hand(.01)),0)
  assert.equal(pinching(hand(.192)),50)
  assert.equal(pinching(hand(.36)),100)
  assert.equal(track(hand(.36),0).value,undefined)
  assert.equal(track(hand(.01),100).value,undefined)
  assert.equal(track(hand(.01),300).value,0)
  for (let t=400;t<1300;t+=100) track(hand(.36),t)
  assert.equal(track(hand(.36),1300).value,100)
  assert.equal(track(hand(.3),1400,1,false).value,undefined)
  assert.equal(track(hand(.3),1500).value,undefined)
})

test('uma palma mantida durante um diálogo não reabre o painel', () => {
  const track = tracker(), palm = hand(.4,true)
  for (let t=0;t<750;t+=150) track(palm,t)
  assert.ok(track(palm,750).open)
  for (let t=800;t<=1600;t+=100) track(null,t,1,false)
  for (let t=1700;t<=3000;t+=100) assert.ok(!track(palm,t).open)
})

test('modo ilustrado inclui renderizações WebP em todos os estados e tamanhos', () => {
  const scenes = ['mesa', 'hq', 'tupa', 'tupa-aberto', 'jarvis', 'jarvis-aberto', 'bancada', 'bancada-aberto']
  for (const key of [...scenes, ...scenes.slice(1).map(k => 'mobile-' + k)]) {
    const bytes = readFileSync(new URL('./renders/' + key + '.webp', import.meta.url))
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', key)
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', key)
    assert.ok(bytes.length > 4096 && bytes.length < 250000, key)
  }
})
