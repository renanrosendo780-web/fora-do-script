import { GestureSession, readHand } from './gestos-core.mjs';

const intro = document.querySelector('.ak-intro');
const dialog = document.querySelector('#pr3-dialog');
const cards = {
  tupa: document.querySelector('.kam-card[href="#projeto-tupa"]'),
  jarvis: document.querySelector('.kam-card[href="#projeto-jarvis"]')
};
if (intro && dialog && cards.tupa && cards.jarvis) {
  const panel = document.createElement('section');
  panel.className = 'gesture-panel';
  panel.setAttribute('aria-label','Modo gestos');
  panel.innerHTML = `<div class="gesture-heading"><button type="button" class="gesture-toggle" aria-pressed="false">Ativar gestos</button><span class="gesture-privacy">Câmera opcional · direto no navegador</span></div>
  <div class="gesture-active" hidden><div class="gesture-preview"><video autoplay muted playsinline aria-label="Prévia espelhada da câmera"></video><div class="gesture-cross" aria-hidden="true"></div><span class="gesture-marker" hidden></span></div>
  <div class="gesture-guide"><div class="gesture-options" aria-hidden="true"><span data-mission="tupa">← Tupã</span><span data-mission="jarvis">JARVIS →</span></div><p>Leve a mão para um lado. Junte polegar e indicador para abrir.</p><progress max="1" value="0" aria-label="Confirmação do gesto" hidden></progress></div></div>
  <p class="gesture-status" role="status" aria-live="polite">Use a câmera para controlar os projetos sem tocar na tela.</p>`;
  intro.append(panel);
  const modalBar = document.createElement('div');
  modalBar.className = 'gesture-modal';
  modalBar.hidden = true;
  modalBar.innerHTML = '<span>Feche o punho e segure para voltar.</span><button type="button" class="gesture-toggle" aria-pressed="true">Desativar gestos</button>';
  dialog.querySelector('.pr3-head').after(modalBar);
  const toggle = panel.querySelector('.gesture-toggle');
  const body = panel.querySelector('.gesture-active');
  const video = panel.querySelector('video');
  const marker = panel.querySelector('.gesture-marker');
  const progress = panel.querySelector('progress');
  const status = panel.querySelector('.gesture-status');
  const modalHint = modalBar.querySelector('span');
  const session = new GestureSession();
  const cdn = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21';
  let stream, detector, raf, state = 'off', generation = 0, lastTime = -1, lastInference = 0;
  const setStatus = value => { if (status.textContent !== value) status.textContent = value; };
  const sync = () => {
    toggle.textContent = state === 'off' ? 'Ativar gestos' : state === 'loading' ? 'Cancelar' : 'Desativar gestos';
    toggle.setAttribute('aria-pressed', String(state === 'on'));
    body.hidden = state === 'off';
    modalBar.hidden = state !== 'on';
  };
  const highlight = selected => {
    for (const [key,card] of Object.entries(cards)) {
      card.classList.toggle('gesture-selected',selected===key);
      panel.querySelector('[data-mission="'+key+'"]').classList.toggle('selected',selected===key);
    }
  };
  const clear = () => {
    marker.hidden = true; progress.hidden = true; progress.value = 0;
    highlight(null); session.reset();
  };
  function stop(message = 'Câmera desligada. Você ainda pode usar os cliques e toques.') {
    generation++;
    cancelAnimationFrame(raf);
    state = 'off';
    if (stream) { for (const track of stream.getTracks()) track.stop(); stream = null; }
    video.pause(); video.srcObject = null;
    try { detector?.close(); } catch {}
    detector = null; clear(); sync(); setStatus(message);
  }
  async function start() {
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setStatus('A câmera precisa de HTTPS e de um navegador compatível.'); return;
    }
    const id = ++generation;
    state = 'loading'; sync(); setStatus('Permita o acesso à câmera para iniciar.');
    try {
      const camera = await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:640},height:{ideal:480},frameRate:{ideal:24,max:30}}});
      if (id !== generation) { camera.getTracks().forEach(t => t.stop()); return; }
      stream = camera;
      camera.getVideoTracks().forEach(t => t.addEventListener('ended', () => { if (id === generation) stop('A câmera ficou indisponível.'); }, {once:true}));
      video.srcObject = stream; await video.play();
      if (id !== generation) return;
      setStatus('Carregando reconhecimento de mãos…');
      const {FilesetResolver, HandLandmarker} = await import(cdn+'/vision_bundle.mjs');
      if (id !== generation) return;
      const files = await FilesetResolver.forVisionTasks(cdn+'/wasm');
      if (id !== generation) return;
      const model = await HandLandmarker.createFromOptions(files, {
        baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',delegate:'CPU'},
        runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.6,minHandPresenceConfidence:.6,minTrackingConfidence:.6
      });
      if (id !== generation) { model.close(); return; }
      detector = model; state = 'on'; sync(); session.reset();
      lastTime = -1; lastInference = 0; setStatus('Mostre uma mão aberta para começar.'); raf = requestAnimationFrame(frame);
    } catch (error) {
      if (id !== generation) return;
      const message = error.name === 'NotAllowedError' ? 'Permissão de câmera não concedida. Use o mouse ou tente novamente.' :
        error.name === 'NotFoundError' ? 'Nenhuma câmera encontrada.' :
        'Não foi possível iniciar os gestos. Confira a câmera e a conexão e tente novamente.';
      stop(message);
    }
  }
  function frame(now) {
    if (state !== 'on') return;
    // Cap inference at ~16 Hz and only process a new camera frame.
    if (now-lastInference >= 60 && video.readyState >= 2 && video.currentTime !== lastTime) {
      lastInference = now; lastTime = video.currentTime;
      try {
        const result = detector.detectForVideo(video, now);
        const hand = readHand(result.landmarks[0], video.videoWidth/video.videoHeight);
        const mode = dialog.open ? 'close' : 'select';
        const busy = !dialog.open && Object.values(cards).some(c=>c.getAttribute('aria-busy')==='true');
        const outcome = session.update(hand, now, mode, busy);
        marker.hidden = !hand;
        if(hand) marker.style.left = Math.max(0,Math.min(100,hand.x*100))+'%';
        highlight(outcome.selected);
        progress.hidden = !outcome.progress; progress.value = outcome.progress;
        if (mode === 'close') {
          const message = !hand ? 'Mostre a mão à câmera para voltar.' : outcome.ready ? 'Feche o punho e segure para voltar.' : 'Abra a mão antes de fechar o punho.';
          if (modalHint.textContent!==message) modalHint.textContent=message;
        } else {
          const name = outcome.selected==='tupa'?'Tupã':'JARVIS';
          setStatus(busy?'Abrindo a missão…':!hand?'Mostre uma mão aberta para começar.':!outcome.ready?'Abra a mão para habilitar o gesto.':outcome.selected?name+' selecionado · faça a pinça.':'Mova a mão para a esquerda ou direita.');
        }
        if(outcome.action === 'close') dialog.close();
        else if(outcome.action && !dialog.open && !busy) cards[outcome.action].click();
      } catch { stop('O reconhecimento foi interrompido. Tente ativar novamente.'); return; }
    }
    // If the camera freezes, clear any partially held gesture.
    if (now-lastInference>350) clear();
    raf = requestAnimationFrame(frame);
  }
  toggle.addEventListener('click',()=>state==='off'?start():stop());
  modalBar.querySelector('button').addEventListener('click',()=>stop());
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&state!=='off')stop();});
  window.addEventListener('pagehide',()=>{if(state!=='off')stop();});
  dialog.addEventListener('close',()=>{session.reset();highlight(null);});
  sync();
}
