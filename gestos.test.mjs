import assert from 'node:assert/strict';
import { GestureSession, readHand } from './gestos-core.mjs';
const s=new GestureSession();
const left={x:.25,pinch:.7,fist:false}, right={...left,x:.8};
const pinL={...left,pinch:.1}, pinR={...right,pinch:.1};
const fist={...right,fist:true,pinch:.1};
let t=0;
function run(hand,ms,mode='select',busy=false){
  const actions=[];
  for(let i=0;i<=ms;i+=65){
    const a=s.update(hand,t,mode,busy); if(a.action)actions.push(a.action); t+=65;
  }
  return actions;
}
assert.deepEqual(run(pinL,650),[],'pinch before neutral must not open');
run(left,325);
assert.deepEqual(run(pinL,130),[],'brief pinch must not open');
run(left,325);
assert.deepEqual(run(pinL,780),['tupa'],'long pinch opens Tupã only once');
run(left,325);run(right,325);
assert.deepEqual(run(pinR,650),['jarvis'],'right opens JARVIS');
assert.deepEqual(run(fist,900,'close'),[],'requires neutral after changing mode');
run(right,325,'close');
assert.deepEqual(run(fist,455,'close'),[],'brief fist does not close');
run(right,325,'close');
assert.deepEqual(run(fist,975,'close'),['close'],'long fist closes once');
run(left,325);
assert.deepEqual(run(pinL,600,'select',true),[],'busy mission prevents open');
run(left,325);run(null,130);
assert.deepEqual(run(pinL,650),[],'loss of hand requires rearming');
assert.equal(readHand(null),null);
assert.equal(readHand(Array(21).fill({x:.5,y:.5})),null);
console.log('10 checks passed');
function landmarks(x, pose){
  const p=Array.from({length:21},()=>({x,y:.5}));
  p[0]={x,y:.8};p[5]={x:x-.07,y:.60};p[9]={x,y:.57};p[17]={x:x+.07,y:.60};
  [8,12,16,20].forEach((tip,i)=>p[tip]={x:x+(i-1.5)*.04,y:pose==='fist'?.67:.25});
  p[4]={x:x-.16,y:.50};if(pose==='pinch')p[4]={...p[8]};
  return p;
}
assert(readHand(landmarks(.75,'open'),4/3).x<.44);
assert(readHand(landmarks(.25,'open'),4/3).x>.56);
assert(readHand(landmarks(.75,'pinch'),4/3).pinch<.25);
assert(readHand(landmarks(.75,'fist'),4/3).fist);
assert(!readHand(landmarks(.75,'open'),4/3).fist);
console.log('5 landmark checks passed');
