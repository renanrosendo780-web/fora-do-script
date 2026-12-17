const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const html = `<!doctype html><html><head><link href="/gestos.css" rel="stylesheet"></head><body style="background:#100b0b;color:white">
<div class="ak-intro"><h1>Projetos</h1></div><a class="kam-card" href="#projeto-tupa">Tupã</a> <a class="kam-card" href="#projeto-jarvis">JARVIS</a>
<dialog id="pr3-dialog"><div class="pr3-head">Missão</div></dialog>
<script>window.opens=[];document.querySelectorAll('.kam-card').forEach(card=>card.addEventListener('click',e=>{e.preventDefault();window.opens.push(card.hash);document.querySelector('dialog').showModal()}));</script>
<script type="module" src="/gestos.js"></script></body></html>`;
const mock = `
export const FilesetResolver={forVisionTasks:async()=>({})};
export const HandLandmarker={createFromOptions:async()=>({
 detectForVideo(){
  const kind=window.gesture||'none';
  if(kind==='none')return {landmarks:[]};
  let x=kind.includes('right')?.25:.75;
  let p=Array.from({length:21},()=>({x,y:.5}));
  p[0]={x,y:.8};p[5]={x:x-.07,y:.60};p[9]={x,y:.57};p[17]={x:x+.07,y:.60};
  [8,12,16,20].forEach((tip,i)=>p[tip]={x:x+(i-1.5)*.04,y:kind==='fist'?.67:.25});
  p[4]={x:x-.16,y:.50};if(kind.includes('pinch'))p[4]={...p[8]};
  return {landmarks:[p]};
 },close(){}
})};`;
const server=http.createServer((req,res)=>{
 if(req.url==='/'){res.setHeader('Content-Type','text/html');res.end(html);return;}
 const file=path.join(__dirname,req.url);
 if(!fs.existsSync(file)){res.statusCode=404;res.end();return;}
 res.setHeader('Content-Type',req.url.endsWith('.css')?'text/css':'text/javascript');res.end(fs.readFileSync(file));
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});
 try{
 const page=await browser.newPage({permissions:['camera']});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/vision_bundle.mjs',r=>r.fulfill({contentType:'text/javascript',body:mock,headers:{'Access-Control-Allow-Origin':'*'}}));
 await page.goto('http://127.0.0.1:'+server.address().port);
 await page.getByRole('button',{name:'Ativar gestos'}).click();
 await page.getByRole('button',{name:'Desativar gestos'}).first().waitFor();
 async function gesture(g,ms){await page.evaluate(g=>window.gesture=g,g);await page.waitForTimeout(ms)}
 await gesture('left-open',600);
 await gesture('left-pinch',650);
 await page.locator('dialog[open]').waitFor();
 assert.deepEqual(await page.evaluate(()=>opens),['#projeto-tupa']);
 await gesture('left-open',400);
 await gesture('fist',1050);
 await page.locator('dialog[open]').waitFor({state:'hidden'});
 await gesture('right-open',600);
 await gesture('right-pinch',650);
 await page.locator('dialog[open]').waitFor();
 assert.deepEqual(await page.evaluate(()=>opens),['#projeto-tupa','#projeto-jarvis']);
 const track=await page.evaluateHandle(()=>document.querySelector('video').srcObject.getVideoTracks()[0]);
 await page.locator('dialog').getByRole('button',{name:'Desativar gestos'}).click();
 assert.equal(await track.evaluate(t=>t.readyState),'ended');
 assert.equal(await page.evaluate(()=>document.querySelector('video').srcObject),null);
 assert.deepEqual(errors,[]);
 console.log('Browser integration passed: camera opt-in, left/right pinches, fist close, camera stop, no page errors (mock ML, fake camera).');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
