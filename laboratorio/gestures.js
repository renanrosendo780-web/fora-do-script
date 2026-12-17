import {tracker} from './gesture-math.mjs?v=3'

const base = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.32'
const model = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'

export async function start({signal, setSpread, active, status, openInterface, fail}) {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('A câmera não está disponível nesta página.')
  if (signal.aborted) return
  const video = document.createElement('video')
  video.muted = video.playsInline = true
  const measure = tracker()
  let stream, hand, frame, last = -Infinity, videoTime = -1
  function stop() {
    cancelAnimationFrame(frame)
    stream?.getTracks().forEach(track => track.stop())
    video.srcObject = null
    hand?.close()
    hand = null
  }
  signal.addEventListener('abort', stop, {once:true})
  try {
    status('Permissão da câmera')
    stream = await navigator.mediaDevices.getUserMedia({
      audio:false, video:{width:{ideal:480}, height:{ideal:360}, facingMode:'user'}
    })
    if (signal.aborted) { stop(); return }
    stream.getVideoTracks()[0].addEventListener('ended', () => fail('A câmera foi desligada.'), {once:true, signal})
    status('Carregando detector')
    const {FilesetResolver, HandLandmarker} = await import(base + '/vision_bundle.mjs')
    if (signal.aborted) return
    const files = await FilesetResolver.forVisionTasks(base + '/wasm')
    if (signal.aborted) return
    hand = await HandLandmarker.createFromOptions(files,{
      baseOptions:{modelAssetPath:model,delegate:'CPU'}, runningMode:'VIDEO', numHands:1,
      minHandDetectionConfidence:.65, minHandPresenceConfidence:.65, minTrackingConfidence:.6
    })
    if (signal.aborted) { stop(); return }
    video.srcObject = stream
    await video.play()
    if (signal.aborted) return
  } catch (error) {
    stop()
    if (signal.aborted) return
    if (error.name === 'NotAllowedError') throw new Error('A câmera está sem permissão.')
    if (error.name === 'NotFoundError') throw new Error('Nenhuma câmera disponível.')
    throw new Error('Não consegui iniciar o detector local. Confira a conexão e a câmera.')
  }
  function tick(ms) {
    if (signal.aborted) return
    frame = requestAnimationFrame(tick)
    if (!active()) { measure(null,ms,1,false); status('Gestos pausados'); return }
    if (ms-last < 75 || video.readyState < 2 || video.currentTime === videoTime) return
    last = ms
    videoTime = video.currentTime
    try {
      const points = hand.detectForVideo(video,ms).landmarks?.[0]
      const effect = measure(points,ms,video.videoWidth / video.videoHeight)
      status(effect.label)
      if (effect.open) openInterface()
      if (effect.value !== undefined) setSpread(effect.value)
    } catch { fail('O rastreamento parou. Use o controle de camadas.') }
  }
  status('Mostre a mão')
  frame = requestAnimationFrame(tick)
}
