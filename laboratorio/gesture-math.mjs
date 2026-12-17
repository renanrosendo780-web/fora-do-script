const distance = (p,a,b,ratio) => Math.hypot((p[a].x - p[b].x) * ratio, p[a].y - p[b].y)
export function pinching(points, ratio = 1) {
  const scale = distance(points,0,9,ratio)
  if (scale < .001) return null
  const fraction = (distance(points,4,8,ratio) / scale - .14) / .68
  return Math.round(100 * Math.max(0, Math.min(1, fraction)))
}

// Uma palma precisa ser solta antes de outro acionamento. Uma pinça começa fechada.
export function tracker() {
  let palmStart, released, pinchStart, smooth, lastFrame
  let used = false, armed = false
  function resetPinch() { armed = false; pinchStart = smooth = undefined }
  return function measure(p, ms, ratio = 1, enabled = true) {
    if (lastFrame != null && ms - lastFrame > 320) { palmStart = undefined; resetPinch() }
    lastFrame = ms
    if (!enabled) {
      // Um diálogo pausa a leitura. Espere observar a mão solta antes de reativar.
      used = true
      released = palmStart = undefined
      resetPinch()
      return {label:'Gestos pausados'}
    }
    const d = (a,b) => distance(p,a,b,ratio)
    const present = p?.length === 21 && d(0,9) > .055
    const palm = present && [8,12,16,20].every(tip => d(tip,0) > d(tip-2,0)*1.22) && d(4,17) > d(5,17)*.9
    if (palm) {
      released = undefined
      resetPinch()
      if (used) { palmStart = undefined; return {label:'Baixe a palma'} }
      palmStart ??= ms
      if (ms - palmStart >= 750) { used = true; return {open:true, label:'Painel aberto'} }
      return {label:'Palma · ' + Math.floor((ms-palmStart)/7.5) + '%'}
    }
    palmStart = undefined
    released ??= ms
    if (ms - released >= 350) used = false
    if (!present) {
      resetPinch()
      return {label:'Mostre a mão'}
    }
    const v = pinching(p,ratio)
    if (!armed) {
      if (v > 12) { pinchStart = undefined; return {label:'Feche a pinça'} }
      pinchStart ??= ms
      if (ms - pinchStart < 180) return {label:'Mantenha a pinça'}
      armed = true
    }
    smooth = smooth == null ? v : smooth*.55 + v*.45
    const value = smooth < 5 ? 0 : smooth > 95 ? 100 : Math.round(smooth)
    return {value, label:'Camadas · ' + value + '%'}
  }
}
