// O parser mantém o número do registro, inclusive após uma linha em branco.
export function csv(raw, source = 'CSV') {
  function fail(message) { throw new Error(source + ' • ' + message) }
  const s = raw.replace(/^\uFEFF/, '')
  if (s.includes('\u0000') || s.includes('\uFFFD')) fail('Salve o arquivo em UTF-8 e tente novamente.')
  const head = s.split(/[\r\n]/, 1)[0].replace(/"(?:[^"]|"")*"/g, '')
  const delim = [';', ',', '\t'].sort((a, b) => head.split(b).length - head.split(a).length)[0]
  const rows = [], numbers = []
  let headers, row = [], value = '', quoted = false, closed = false, number = 1
  function field() {
    if (row.length >= 200) fail('Mantenha até 200 colunas por arquivo.')
    row.push(value)
    value = ''
    closed = false
  }
  function record() {
    field()
    if (row.length > 1 || row[0].trim()) {
      if (!headers) {
        headers = row.map(x => x.trim())
        if (headers.length < 2 || headers.some(h => !h || h.length > 200) || new Set(headers).size !== headers.length) {
          fail('Use pelo menos dois cabeçalhos distintos com 1 a 200 caracteres cada.')
        }
      } else {
        if (row.length !== headers.length) {
          fail('Registro ' + number + ' com ' + row.length + ' campos. Confira os separadores e preencha as ' + headers.length + ' colunas.')
        }
        if (rows.length >= 50000 || (rows.length + 1) * headers.length > 500000) {
          fail('Divida o CSV em partes de até 50 mil registros e 500 mil células.')
        }
        rows.push(Object.fromEntries(headers.map((key, i) => [key, row[i]])))
        numbers.push(number)
      }
    }
    number++
    row = []
  }
  for (let i = 0; i < s.length; i++) {
    const ch = s[i]
    if (quoted) {
      if (ch !== '"') value += ch
      else if (s[i + 1] === '"') { value += '"'; i++ }
      else { quoted = false; closed = true }
      continue
    }
    if (ch === delim) { field(); continue }
    if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && s[i + 1] === '\n') i++
      record()
      continue
    }
    if (ch === '"' && !value && !closed) { quoted = true; continue }
    if (closed || ch === '"') fail('Confira as aspas no registro ' + number + '.')
    value += ch
  }
  if (quoted) fail('Feche as aspas no registro ' + number + '.')
  if (row.length || value || closed) record()
  if (!rows.length) fail('Inclua o cabeçalho e pelo menos um registro.')
  return { headers, rows, numbers }
}

export const models = {
  estoque: {
    title: 'Conciliação de estoques', sides: ['Estoque matriz', 'Estoque filial'],
    key: 'id', value: 'quantidade', unit: 'Qtd.',
    a: 'id,produto,quantidade\n#1024,Cabo óptico 10m,240\n#1025,Conectores RJ45,1150\n#1026,Switch L2 24P,18\n#1027,Roteador Mesh V3,42\n#1028,Módulos SFP+ 10G,85',
    b: 'id,produto,quantidade\n#1024,Cabo óptico 10m,240\n#1025,Conectores RJ45,1150\n#1026,Switch L2 24P,15\n#1027,Roteador Mesh V3,42\n#1028,Módulos SFP+ 10G,72\n#1029,Patch panel,6'
  },
  simulados: {
    title: 'Resultados de simulados', sides: ['Simulado 1', 'Simulado 2'],
    key: 'codigo', value: 'nota', unit: 'Nota',
    a: 'codigo;disciplina;nota\nMAT;Matemática;7,5\nLPT;Português;8\nBIO;Biologia;6,5\nGEO;Geografia;7\nHIS;História;9',
    b: 'codigo;disciplina;nota\nMAT;Matemática;8,5\nLPT;Português;8\nBIO;Biologia;8\nGEO;Geografia;6\nHIS;História;9'
  },
  livre: {
    title: 'Comparação personalizada', sides: ['Fonte A', 'Fonte B'],
    key: '', value: '', unit: 'Valor', a: '', b: ''
  }
}

export const rules = {
  trim: 'Remover espaços nas pontas da chave',
  uppercase: 'Converter a chave para maiúsculas',
  'altered-only': 'Incluir somente diferenças no resultado'
}
export const fields = ['ka', 'qa', 'kb', 'qb']
export function defaults(model) {
  const {key, value} = models[model]
  return {ka: key, kb: key, qa: value, qb: value, steps: ['trim']}
}

function steps(list) {
  if (!Array.isArray(list) || list.some(k => typeof k !== 'string' || !Object.hasOwn(rules, k))) {
    throw new Error('Regras desconhecidas. Confira a receita ou importe sem ela.')
  }
  return [...new Set(list)]
}

// Nomes de coluna podem conter dados pessoais. Só salvamos posições (a partir de 1).
export function recipe({model, a, b, opts}) {
  if (!Object.hasOwn(models, model)) throw new Error('Modelo desconhecido.')
  const columns = fields.map((k, i) => (i < 2 ? a : b).headers.indexOf(opts[k]) + 1)
  if (columns.includes(0) || columns[0] === columns[1] || columns[2] === columns[3]) {
    throw new Error('Selecione chaves e valores distintos.')
  }
  return {format:'fora-workflow/2', model, columns, steps: steps(opts.steps)}
}

export function readRecipe(raw, a, b) {
  function invalid() { throw new Error('Receita inválida. Selecione um JSON do Fora do Script ou retire a receita.') }
  let data
  try { data = JSON.parse(raw.replace(/^\uFEFF/, '')) } catch { invalid() }
  if (!data || typeof data !== 'object') invalid()
  const opts = {steps: steps(data.steps)}
  if (data.format === 'fora-workflow/1') {
    for (const k of fields) {
      if (typeof data[k] !== 'string' || !data[k] || data[k].length > 200) invalid()
      opts[k] = data[k]
    }
    return {model: 'livre', opts}
  }
  const {model, columns} = data
  if (data.format !== 'fora-workflow/2' || typeof model !== 'string' || !Object.hasOwn(models, model) ||
      !Array.isArray(columns) || columns.length !== 4 || columns.some(i => !Number.isInteger(i) || i < 1 || i > 200)) invalid()
  fields.forEach((k, i) => { opts[k] = (i < 2 ? a : b).headers[columns[i] - 1] || '' })
  return {model, opts}
}

function side(table, key, quantity, label, opts) {
  for (const field of [key, quantity]) {
    if (!field || !table.headers.includes(field)) {
      throw new Error(label + ' • ' + (field ? 'Coluna “' + field + '” ausente. ' : '') + 'Selecione a coluna correspondente ou corrija o cabeçalho.')
    }
  }
  if (key === quantity) throw new Error(label + ' • Escolha colunas diferentes para a chave e o valor.')
  const index = new Map()
  const name = table.headers.find(h => /^(produto|disciplina|nome|item|descri[cç][aã]o)$/i.test(h) && h !== quantity)
  table.rows.forEach((record, i) => {
    const number = table.numbers[i]
    let id = record[key]
    if (opts.steps.includes('trim')) id = id.trim()
    if (opts.steps.includes('uppercase')) id = id.toUpperCase()
    if (!id.trim()) throw new Error(label + ' • Chave vazia no registro ' + number + '. Preencha “' + key + '”.')
    if (index.has(id)) {
      throw new Error(label + ' • Chave duplicada “' + id.slice(0,80) + '” nos registros ' +
        index.get(id).number + ' e ' + number + '. Corrija um código, escolha outra chave ou confira as regras de espaços e maiúsculas.')
    }
    const raw = record[quantity].trim().replace(',', '.')
    const [whole, frac = ''] = raw.split('.')
    const units = Number(whole + frac.padEnd(6, '0'))
    if (!/^\d+(\.\d{1,6})?$/.test(raw) || !Number.isSafeInteger(units) || units > 9e15) {
      throw new Error(label + ' • Valor inválido em “' + quantity + '”, registro ' + number +
        '. Use um número de 0 a 9 bilhões, sem separador de milhar e com até 6 casas decimais.')
    }
    index.set(id, {units, record, number, name: name ? record[name] : ''})
  })
  return index
}

export function compare(a, b, opts, model = 'livre') {
  const [left, right] = models[model].sides
  const from = side(a, opts.ka, opts.qa, left, opts)
  const to = side(b, opts.kb, opts.qb, right, opts)
  const rows = []
  // A diferença é feita em inteiros para evitar resíduos como 0,3 − 0,2 = 0,0999…
  for (const id of new Set([...from.keys(), ...to.keys()])) {
    const l = from.get(id), r = to.get(id)
    const delta = ((r?.units ?? 0) - (l?.units ?? 0)) / 1e6
    const kind = !l ? 'Adicionado' : !r ? 'Removido' : delta ? 'Alterado' : 'Igual'
    if (opts.steps.includes('altered-only') && kind === 'Igual') continue
    rows.push({
      id, name: r?.name || l?.name || id, nameA:l?.name, nameB:r?.name, kind, delta,
      old: l ? l.units / 1e6 : null, new: r ? r.units / 1e6 : null,
      a: l?.record, b: r?.record, lineA: l?.number, lineB: r?.number
    })
  }
  return rows
}

const safe = text => '"' + String(text).replace(/^[\s\u0000-\u001f]*[=+@-]/, match => "'" + match).replace(/"/g, '""') + '"'
const decimal = n => n === null ? '' : String(n).replace('.', ',')
export function report(rows, model = 'estoque') {
  const [left, right] = models[model].sides
  const header = ['Chave','Descrição',left,right,'Diferença','Status','Registro A','Registro B']
  return '\uFEFF' + header.join(';') + '\r\n' + rows.map(r =>
    [safe(r.id),safe(r.name),decimal(r.old),decimal(r.new),decimal(r.delta),safe(r.kind),r.lineA,r.lineB].join(';')
  ).join('\r\n')
}
