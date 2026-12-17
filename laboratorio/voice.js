// Uma sessão equivale a um comando. Não há fallback para reconhecimento remoto.
export async function listen({signal, status, finish}) {
  const R = window.SpeechRecognition || window.webkitSpeechRecognition
  const unavailable = 'Voz local em português indisponível neste navegador. Digite ou escolha um comando.'
  if (signal.aborted) return
  // O Shell 141 anuncia a API, mas encerra a aba ao consultar o serviço ausente.
  if (/HeadlessChrome\/141\./.test(navigator.userAgent)) { finish(unavailable); return }
  if (!R?.available || !('processLocally' in R.prototype)) { finish(unavailable); return }
  try {
    const state = await R.available({langs:['pt-BR'], processLocally:true})
    if (signal.aborted) return
    if (state !== 'available' || document.hidden) { finish(unavailable); return }
    const recognition = new R()
    recognition.lang = 'pt-BR'
    recognition.processLocally = true
    if (recognition.processLocally !== true) { finish(unavailable); return }
    recognition.continuous = false
    recognition.interimResults = false
    recognition.maxAlternatives = 1
    signal.addEventListener('abort', () => {
      recognition.onresult = recognition.onstart = recognition.onend = recognition.onerror = null
      recognition.abort()
    }, {once:true})
    recognition.onstart = () => status('Ouvindo apenas um comando…')
    recognition.onresult = event => finish('', event.results[0][0].transcript)
    recognition.onend = () => finish('Microfone desligado. Tente novamente ou digite.')
    recognition.onerror = event => finish(event.error === 'not-allowed' ?
      'Microfone sem permissão. Digite ou escolha um comando.' : 'Não consegui reconhecer a fala localmente. Tente digitar.')
    status('Aguardando permissão do microfone…')
    recognition.start()
  } catch { if (!signal.aborted) finish(unavailable) }
}
