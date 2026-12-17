import {csv, compare, defaults, fields, models, readRecipe, recipe, report, rules} from './data.mjs?v=3'
import {$, all, close, controls, esc, fmt, icon, layers, notify, panel, show, signed} from './ui.js?v=3'

const stages = [
  ['import', 'Importar', 'Arquivos CSV', 'import'],
  ['compare', 'Comparar', 'Chave e regras', 'compare'],
  ['review', 'Revisar', 'Raio-X', 'review'],
  ['export', 'Exportar', 'CSV / JSON', 'export']
]

function example(model, fault = '') {
  const sample = models[model]
  const a = sample.a + (fault === 'duplicada' ? '\n#1026,Outro produto,9' : '')
  const b = fault === 'ausente' ? sample.b.replace('quantidade','contagem') : sample.b
  return {
    model, fault, a: csv(a), b: csv(b), text: [a,b], opts: defaults(model),
    label: 'Exemplo fictício', names: sample.sides
  }
}

function run(input) {
  const rows = compare(input.a, input.b, input.opts, input.model)
  const changes = rows.filter(r => r.kind !== 'Igual')
  return {...input, rows, changes}
}

function download(name, data, type) {
  const url = URL.createObjectURL(new Blob([data], {type}))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}

const limit = 5000000
const maxPage = 50
let result = run(example('estoque'))
let filter = false, term = '', page = 0
let selectProject
export function initBench(select) { selectProject = select }

function commit(next) {
  result = next
  term = ''
  page = 0
  filter = false
  close()
  selectProject('bancada')
  notify(`Comparação concluída. ${result.rows.length} itens no resultado. Abra uma chave para ver o Raio-X.`)
}
export function sample() { commit(run(example('estoque'))) }

export function renderBench(spread) {
  const {changes, label, model, opts} = result
  const only = opts.steps.includes('altered-only')
  const count = changes.length
  panel.innerHTML = `
    <div class="head">
      <h2>BANCADA DE DADOS <span>·</span> ${models[model].title}</h2>
      <button class="guide" data-action="guide">Guia rápido</button>
      <p id="benchStatus">${label} · ${count} ${count === 1 ? 'diferença' : 'diferenças'} · Selecione a chave para ver a origem</p>
    </div>
    <div class="workspace">
      ${layers(stages, spread)}
      <div class="table-region">
        <div class="bar">
          <button data-action="filter" aria-pressed="${filter}">Diferenças (${count})</button>
          <button data-action="all" aria-pressed="${!filter}">${only ? 'Resultado' : 'Todos os itens'}</button>
          <label class="search">${icon('search')}<input type="search" id="search" placeholder="Buscar" aria-label="Buscar por item ou chave" value="${esc(term)}"></label>
        </div>
        <div id="benchTables"></div>
      </div>
    </div>
    <div class="pipe">${stages.map(([k,name,desc,glyph]) =>
      `<button data-action="${k}">${icon(glyph)}<span>${name}<small>${desc}</small></span></button>`).join('')}</div>
    <div class="actions">
      <button class="primary" data-action="model">Usar modelo<small>Estoque ou simulados</small></button>
      <button data-action="blank">Criar do zero<small>Colar ou importar CSV</small></button>
      <button data-action="failures">Bancada de falhas<small>Testar e corrigir</small></button>
    </div>
    ${controls(spread)}`
  tables()
}

const status = r => r.kind === 'Igual' ? '<span class="ok">Igual</span>' : `<mark>${r.kind}</mark>`
function tables() {
  const {rows, changes, model} = result
  const {sides, unit} = models[model]
  const data = filter ? changes : rows
  const query = term.trim().toLocaleLowerCase('pt-BR')
  const matches = query ? data.filter(r => (r.id+' '+r.name).toLocaleLowerCase('pt-BR').includes(query)) : data
  const start = page * maxPage
  const slice = matches.slice(start, start + maxPage)
  const id = r => `<button class="inspect" data-inspect="${esc(r.id)}" aria-label="Raio-X de ${esc(r.id)}">${esc(r.id)}</button>`
  const attr = r => r.kind === 'Igual' ? '' : 'class="diff"'
  const detail = r => `<td>${signed(r.delta)}</td><td>${status(r)}</td>`
  const empty = '<tr><td colspan="5">Nenhum item para mostrar.</td></tr>'
  const source = (r, i) => i === 0 ? r.old : r.new
  const desktop = sides.map((side, i) => `
    <section><h3>${side}</h3>
      <table aria-label="${side}"><thead><tr><th>Chave</th><th>Item</th><th>${unit}</th><th>Dif.</th><th>Status</th></tr></thead>
        <tbody>${slice.map(r => `<tr ${attr(r)}><td>${id(r)}</td>
          <td>${source(r, i) === null ? '—' : esc((i ? r.nameB : r.nameA) || r.id)}</td><td>${fmt(source(r, i))}</td>${detail(r)}</tr>`).join('') || empty}</tbody>
      </table>
    </section>`).join('')
  const mobile = `<table class="combined" aria-label="Comparação das duas fontes">
    <thead><tr><th>Chave / Item</th><th>${sides[0]}</th><th>${sides[1]}</th><th>Dif.</th><th>Status</th></tr></thead>
    <tbody>${slice.map(r => `<tr ${attr(r)}><td>${id(r)}<small>${r.name === r.id ? '' : esc(r.name)}</small></td>
      <td>${fmt(r.old)}</td><td>${fmt(r.new)}</td>${detail(r)}</tr>`).join('') || empty}</tbody>
    </table>`
  $('#benchTables').innerHTML = `<div class="table-wrap" tabindex="0" role="region" aria-label="Prévia dos resultados">
    <div class="tables">${desktop}</div>${mobile}</div>
    ${matches.length > maxPage ? `<div class="pager"><button data-page="-1" ${page ? '' : 'disabled'}>Anterior</button>
      ${start + 1}–${start + slice.length} de ${matches.length} <button data-page="1" ${start + maxPage < matches.length ? '' : 'disabled'}>Próxima</button></div>` : ''}`
}

function record(item, line, name, key, quantity) {
  const list = item ? `<p>Registro ${line} · chave <b>${esc(key)}</b> · valor <b>${esc(quantity)}</b></p>
    <dl>${Object.entries(item).map(([k,v]) =>
      `<dt>${esc(k)}</dt><dd>${esc(v) || '—'}</dd>`).join('')}</dl>` : '<p>Sem registro nesta fonte. O cálculo usa zero.</p>'
  return `<section class="source"><h3>${esc(name)}</h3>${list}</section>`
}
function inspect(row) {
  if (!row) { show('Raio-X', '<p>Não há itens no resultado. Confira as regras da comparação.</p><button data-action="compare">Ver regras</button>'); return }
  const {names, opts} = result
  show('Raio-X · ' + row.id, `<p>${esc(row.name)} · ${row.kind} · ${result.label}</p>
    <p class="equation">B − A &nbsp; ${fmt(row.new ?? 0)} − ${fmt(row.old ?? 0)} = <strong>${signed(row.delta)}</strong></p>
    <div class="cols">
      ${record(row.a, row.lineA, names[0], opts.ka, opts.qa)}
      ${record(row.b, row.lineB, names[1], opts.kb, opts.qb)}
    </div>
    <p>Regras aplicadas · ${opts.steps.map(k => rules[k]).join(' · ') || 'Nenhuma'}</p>
    <p class="muted">A contagem de registros inclui o cabeçalho.</p>
    <div class="inline"><button data-action="review">Ver diferenças</button><button data-action="export">Exportar</button></div>`)
}

function review(offset = 0) {
  const {changes} = result
  const list = changes.slice(offset, offset + maxPage)
  show('Revisar diferenças', changes.length ? `<p>Abra um item para ver onde os valores apareceram nos arquivos.</p>
    <div class="review-list">${list.map(r => `<button data-inspect="${esc(r.id)}"><b>${esc(r.id)} · ${esc(r.name)}</b>
      <span>${r.kind} · ${fmt(r.old)} → ${fmt(r.new)}</span></button>`).join('')}</div>
    <div class="inline">${offset ? `<button data-offset="${offset - maxPage}">Anterior</button>` : ''}
    ${offset + maxPage < changes.length ? `<button data-offset="${offset + maxPage}">Próxima</button>` : ''}</div>` :
    '<p>Nenhuma diferença nesta comparação.</p><button data-action="compare">Ver regras</button>')
}

// Os dados em edição só substituem o resultado da mesa depois de uma comparação válida.
function sourceForm(model = 'livre', files = true, draft = null) {
  const ex = models[model]
  const values = draft?.text || [ex.a, ex.b]
  const inputs = ex.sides.map((name,i) => {
    const k = i ? 'b' : 'a'
    return `<label>${name}${files ?
      `<input type="file" name="${k}" accept=".csv,.tsv,text/csv" required>` :
      `<textarea name="${k}" rows="8" spellcheck="false" autocapitalize="off" autocomplete="off" required placeholder="chave,valor&#10;A1,12">${esc(values[i])}</textarea>`}</label>`
  }).join('')
  const subtitle = files ? 'Selecione dois arquivos.' : model === 'livre' ? 'Cole ou digite um CSV de cada lado.' : 'Exemplo fictício editável. Altere os valores antes de comparar.'
  show(files ? 'Importar arquivos' : model === 'livre' ? 'Criar do zero' : ex.title, `
    <p>${subtitle} Inclua o cabeçalho. Use vírgula, ponto e vírgula ou tabulação.</p>
    <p class="muted">Somente neste navegador · Até 5 MB por fonte · UTF-8</p>
    <form id="importForm">
      <div class="cols">${inputs}</div>
      <label>Receita JSON (opcional)<input name="rec" type="file" accept=".json,application/json"></label>
      <p class="error" role="alert" data-error></p>
      <div class="inline"><button class="primary" type="submit">Prévia e colunas</button>
      <button type="button" id="swapSource">${files ? 'Colar ou editar CSV' : 'Escolher arquivos'}</button></div>
    </form>`)
  $('#swapSource').onclick = () => sourceForm(model, !files, draft)
  const form = $('#importForm')
  form.onsubmit = async e => {
    e.preventDefault()
    const fd = new FormData(form)
    const submit = $('button[type=submit]',form)
    submit.disabled = true
    try {
      const inputs = [fd.get('a'), fd.get('b')]
      if (inputs.some(x => !(files ? x.size : x.trim()) || (files ? x.size : new Blob([x]).size) > limit)) {
        throw new Error('Preencha as duas fontes com até 5 MB cada.')
      }
      const text = files ? await Promise.all(inputs.map(x => x.text())) : inputs
      const a = csv(text[0], 'Fonte A'), b = csv(text[1], 'Fonte B')
      const rec = fd.get('rec')
      if (rec.size > 32768) throw new Error('Use uma receita de até 32 KB.')
      if (rec.name && !rec.size) throw new Error('Receita vazia. Selecione outro arquivo.')
      const preset = rec.size ? readRecipe(await rec.text(), a, b) : {model, opts: draft?.opts || defaults(model)}
      if (!form.isConnected) return
      const isDemo = !files && model !== 'livre' && text[0] === ex.a && text[1] === ex.b
      const label = isDemo ? 'Exemplo fictício' : 'Dados locais'
      const names = files ? inputs.map(x => x.name) : models[preset.model].sides
      mapping({...preset, a, b, text, names, label, fromRecipe: !!rec.size})
    } catch (error) {
      $('[data-error]',form).textContent = error.message
    } finally { submit.disabled = false }
  }
}

function preview(t, name, slot, opts) {
  const choice = (key, label) => `<label>${label}<select required name="${key}">
    <option value="">Escolher coluna</option>${t.headers.map(h =>
      `<option value="${esc(h)}" ${opts[key] === h ? 'selected' : ''}>${esc(h)}</option>`).join('')}
  </select></label>`
  return `<section class="source"><h3>${slot.toUpperCase()} · ${esc(name)}</h3>
    <p class="muted">${t.rows.length} ${t.rows.length === 1 ? 'registro' : 'registros'} · Prévia</p>
    <div class="raw" tabindex="0" role="region" aria-label="Prévia da fonte ${slot.toUpperCase()}">
      <table><thead><tr>${t.headers.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>
        ${t.rows.slice(0,3).map(row => `<tr>${t.headers.map(h => `<td>${esc(row[h].slice(0,100))}</td>`).join('')}</tr>`).join('')}
      </tbody></table>
    </div>${choice('k'+slot,'Chave única') }${choice('q'+slot,'Valor numérico')}
  </section>`
}

function mapping(draft) {
  const {a,b,names,opts,fault} = draft
  const missing = fields.find((k,i) => (opts[k] || draft.fromRecipe) && !(i < 2 ? a : b).headers.includes(opts[k]))
  const hint = missing ? `Coluna ${opts[missing] ? '“'+opts[missing]+'”' : 'da receita'} ausente na fonte ${missing[1].toUpperCase()}. Escolha a coluna equivalente.${fault === 'ausente' ? ' Use “contagem” como valor na fonte B.' : ''}` : ''
  show(fault ? 'Bancada de falhas' : 'Comparar e configurar colunas', `
    <p>${draft.label} · Compare a mesma chave nas duas fontes. A diferença é o valor de B menos o de A.</p>
    ${draft.fromRecipe ? '<p class="warning">Receita carregada. Confira as quatro colunas antes de executar, especialmente se a ordem mudou.</p>' : ''}
    <form id="mapForm">
      <p class="error" role="alert" data-error>${esc(hint)}</p>
      <div class="cols">${preview(a,names[0],'a',opts)}${preview(b,names[1],'b',opts)}</div>
      <fieldset><legend>Regras</legend>${Object.entries(rules).map(([k,v]) =>
        `<label><input name="steps" type="checkbox" value="${k}" ${opts.steps.includes(k) ? 'checked' : ''}> ${v}</label>`).join('')}</fieldset>
      <p class="muted">Até a validação, a mesa mantém a última comparação concluída.</p>
      <div class="inline">
        <button class="primary" type="submit">Executar comparação</button>
        <button type="button" id="editSources">Editar fontes</button><button type="button" data-action="import">Trocar arquivos</button>
        ${fault === 'duplicada' ? '<button type="button" id="restore">Remover duplicata do exemplo</button>' : ''}
      </div>
    </form>`)
  const form = $('#mapForm')
  form.onchange = () => { $('[data-error]',form).textContent = '' }
  function read() {
    const fd = new FormData(form)
    return {...Object.fromEntries(fields.map(k => [k, fd.get(k)])), steps: fd.getAll('steps')}
  }
  function execute() {
    try { commit(run({...draft, opts: read(), fault: '', fromRecipe:false})) }
    catch (error) {
      $('[data-error]', form).textContent = error.message
      $('[data-error]', form).scrollIntoView({block:'nearest'})
    }
  }
  form.onsubmit = e => { e.preventDefault(); execute() }
  $('#editSources').onclick = () => sourceForm(draft.model, false, {...draft, opts:read()})
  if (fault === 'duplicada') {
    $('#restore').onclick = () => mapping(example('estoque'))
    execute()
  }
}

export function action(key) {
  switch (key) {
    case 'guide':
    case 'lab':
      show('Primeiro teste em menos de um minuto', `
        <ol class="steps"><li>Escolha um modelo e confira os exemplos editáveis.</li>
        <li>Em <b>Prévia e colunas</b>, confira a chave e o valor das duas fontes. Execute a comparação.</li>
        <li>Abra uma chave para ver o <b>Raio-X</b>. Em <b>Exportar</b>, salve o resultado ou apenas as regras.</li></ol>
        <div class="inline"><button class="primary" data-action="model">Usar modelo</button>
        <button data-action="import">Meus CSVs</button><button data-action="failures">Bancada de falhas</button></div>
        <p>Seus dados ficam na memória desta aba. Recarregue para limpar a sessão.</p>`)
      break
    case 'model':
      show('Escolha um modelo', `<p>Comece com dados fictícios. Você pode alterar os exemplos ou usar seus próprios arquivos.</p>
        <div class="choices"><button data-model="estoque"><b>Comparação de estoque</b>Compare matriz e filial por código e quantidade.</button>
        <button data-model="simulados"><b>Resultados de simulados</b>Veja como a nota de cada disciplina variou entre duas provas.</button></div>
        <button data-action="blank">Criar do zero</button>`)
      break
    case 'failures':
      show('Bancada de falhas', `<p>Reproduza um erro com dados fictícios. A correção só vale depois de executar a comparação.</p>
        <div class="choices"><button data-fault="duplicada"><b>Chave duplicada</b>Encontre dois registros com o mesmo código.</button>
        <button data-fault="ausente"><b>Coluna ausente</b>Associe um cabeçalho que mudou de nome.</button></div>`)
      break
    case 'blank': sourceForm('livre', false); break
    case 'import': sourceForm(); break
    case 'compare': mapping(result); break
    case 'review': review(); break
    case 'inspect': inspect(result.changes[0] || result.rows[0]); break
    case 'export':
      show('Exportar comparação', `<p>${result.label} · ${result.rows.length} itens · ${result.changes.length} diferenças</p>
        <p>O CSV inclui o resultado completo, sem os filtros visuais. Revise os dados antes de compartilhar.</p>
        <p>A receita guarda só o modelo, as posições das colunas e as regras. Importe o JSON junto com os próximos CSVs e confira as posições.</p>
        <div class="inline"><button class="primary" data-download="csv">Baixar relatório CSV</button>
        <button data-download="recipe">Baixar receita JSON</button></div>`)
      break
    case 'filter':
    case 'all':
      filter = key === 'filter'
      page = 0
      all('.bar button').forEach(b => b.setAttribute('aria-pressed', b.dataset.action === key))
      tables()
      break
  }
}

export function benchClick(d) {
  if (d.model) sourceForm(d.model, false)
  if (d.fault) mapping(example('estoque',d.fault))
  if (d.inspect !== undefined) inspect(result.rows.find(r => r.id === d.inspect))
  if (d.offset !== undefined) review(Number(d.offset))
  if (d.page) { page += Number(d.page); tables(); $('.table-wrap').focus({preventScroll:true}) }
  if (d.download === 'csv') download('fora-do-script-'+result.model+'.csv', report(result.rows, result.model), 'text/csv;charset=utf-8')
  if (d.download === 'recipe') download('fora-do-script-receita.json',JSON.stringify(recipe(result),null,2),'application/json')
}
panel.addEventListener('input', e => {
  if (e.target.id === 'search') { term = e.target.value; page = 0; tables() }
})
