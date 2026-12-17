import {pinching} from './gesture-math.mjs';
const base='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.32';
export async function start({setSpread,active,notice,openInterface}){
 if(!navigator.mediaDevices?.getUserMedia)throw Error('Este navegador não libera a câmera nesta página.');
 let stream,hand,frame,last=-Infinity,current=null,errorNotice=false,palmSince=0,palmUsed=false;
 const video=document.createElement('video');video.muted=true;video.playsInline=true;
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{width:{ideal:320},height:{ideal:240},facingMode:'user'}});
  const {FilesetResolver,HandLandmarker}=await import(base+'/vision_bundle.mjs');
  hand=await HandLandmarker.createFromOptions(await FilesetResolver.forVisionTasks(base+'/wasm'),{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',delegate:'CPU'},runningMode:'VIDEO',numHands:1});
  video.srcObject=stream;await video.play();
 }catch(e){stream?.getTracks().forEach(t=>t.stop());hand?.close();throw Error(e.name==='NotAllowedError'?'A permissão da câmera não foi concedida.':'Não consegui iniciar o rastreamento local da mão.')}
 function tick(ms){frame=requestAnimationFrame(tick);if(document.hidden||ms-last<67||video.readyState<2)return;last=ms;try{const p=hand.detectForVideo(video,ms).landmarks?.[0];if(!p){current=null;palmSince=0;palmUsed=false;return}const dist=(a,b)=>Math.hypot(p[a].x-p[b].x,p[a].y-p[b].y);const open=[8,12,16,20].every((tip,i)=>dist(tip,0)>dist([6,10,14,18][i],0)*1.25)&&dist(4,17)>dist(5,17)*.90; if(open){palmSince ||= ms;if(!palmUsed&&ms-palmSince>750){palmUsed=true;openInterface?.()}return}palmSince=0;palmUsed=false;if(!active())return;let v=pinching(p);if(v===null)return;current=current===null?v:current*.58+v*.42;setSpread(current<4?0:current>96?100:Math.round(current))}catch{if(!errorNotice){errorNotice=true;notice('O rastreamento ficou indisponível. Use o controle manual.')}}}
 frame=requestAnimationFrame(tick);return ()=>{cancelAnimationFrame(frame);stream.getTracks().forEach(t=>t.stop());video.srcObject=null;hand.close()};
}
