export const $ = (s, root = document) => root.querySelector(s)
export const all = (s, root = document) => [...root.querySelectorAll(s)]
export const esc = value => String(value ?? '').replace(/[&<>"']/g,
  c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[c])
const number = new Intl.NumberFormat('pt-BR', {maximumFractionDigits: 6})
export const fmt = n => n == null ? '—' : number.format(n)
export const signed = n => (n > 0 ? '+' : '') + fmt(n)
export const dialog = $('#popup')
export const body = $('#dialogBody')
export const panel = $('#panelContent')

const paths = {
  import: 'M14 3H5v18h14V8l-5-5v5h5M12 11v7m-3-3 3 3 3-3',
  compare: 'M3 7h18l-4-4m4 14H3l4 4M17 11l4-4M7 13l-4 4',
  review: 'M15 4H4v16h16V10M9 15l1-4L19 2l3 3-9 9z',
  export: 'M4 14v6h16v-6M12 16V3m-5 5 5-5 5 5',
  book: 'M12 6c-3-3-7-3-10-2v15c3-1 7-1 10 2 3-3 7-3 10-2V4c-3-1-7-1-10 2v15',
  progress: 'M4 4v16h17M8 15l5-6 3 2 5-7m-5 0h5v5',
  list: 'M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1',
  clock: 'M12 3a9 9 0 1 0 .1 0M12 7v5l4 2',
  check: 'M4 12l5 5L20 6',
  plus: 'M4 12h16M12 4v16',
  layers: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  alert: 'M12 3l10 18H2L12 3zm0 6v5m0 3v.2',
  search: 'M10 3a7 7 0 1 0 .1 0M15 15l6 6'
}
export function icon(name) {
  return `<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none"
    stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`
}

let returnFocus, timer
export function show(title, html) {
  if (!dialog.open) returnFocus = document.activeElement
  dialog.dispatchEvent(new Event('panelchange'))
  $('#dialogTitle').textContent = title
  body.innerHTML = html
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
  $('#close').focus({preventScroll: true})
}
export function close() {
  if (dialog.open) {
    dialog.dispatchEvent(new Event('panelchange'))
    dialog.close()
    body.replaceChildren()
    if (returnFocus?.isConnected) returnFocus.focus({preventScroll:true})
    else $('#projectPanel').focus({preventScroll:true})
  }
}
$('#close').onclick = close
dialog.addEventListener('cancel', e => { e.preventDefault(); close() })
dialog.addEventListener('click', e => {
  if (e.target !== dialog) return
  const r = dialog.getBoundingClientRect()
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close()
})

export function notify(message) {
  clearTimeout(timer)
  $('#notice').textContent = message
  timer = setTimeout(() => { $('#notice').textContent = '' }, 5000)
}

export function layers(entries, spread) {
  return `<div class="layers" style="--spread:${spread / 100}">${entries.map(([id, label, description, glyph], i) =>
    `<button class="layer" data-part="${id}" style="--x:${i - (entries.length - 1) / 2}">
      <span>0${i+1}</span>${icon(glyph)}<b>${label}</b><small>${description}</small>
    </button>`).join('')}</div>`
}

export function controls(spread) {
  return `<div class="view-controls">
    <button data-spread="0">${icon('layers')}Montado</button>
    <input id="spread" type="range" min="0" max="100" value="${spread}" aria-label="Separação das camadas">
    <output for="spread" id="percent">${spread}%</output>
    <button data-spread="100">Desmontado</button>
  </div>`
}
