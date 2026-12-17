import {show} from './ui.js?v=3'
let index = 0
const pages = ['capa', 'pagina-1', 'pagina-2', 'pagina-3', 'pagina-4']

export function comic(step = 0) {
  index = step ? Math.max(0, Math.min(index + step, pages.length-1)) : 0
  const name = index ? 'Página ' + index + ' de ' + (pages.length-1) : 'Capa'
  const src = './assets/hq-' + pages[index] + '.webp'
  show('Vitrine · Fora do Script', `<div class="reader">
    <img class="comic-page" src="${src}" alt="${name} da HQ Fora do Script">
    <div class="inline"><button data-hq="-1" ${!index ? 'disabled' : ''}>Anterior</button><span>${name}</span>
      <button data-hq="1" ${index === pages.length-1 ? 'disabled' : ''}>Próxima</button></div>
    <a href="${src}" target="_blank" rel="noopener">Ampliar imagem ↗︎</a></div>`)
}
