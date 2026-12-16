/* Two-link leg solver in the source SVG units. No changes to the neutral artwork. */
(() => {
  'use strict';
  const rad = Math.PI/180, clamp=(v,min,max)=>Math.min(max,Math.max(min,v)), mix=(a,b,t)=>a+(b-a)*t;
  const pilots=new WeakMap();
  const legs={
    adiantada:{hip:[448,635],knee:[448,946],ankle:[473,1334],sole:[493,1398],sign:1},
    recuada:{hip:[348,639],knee:[323,954],ankle:[418,1271],sole:[398,1329],sign:1}
  };
  function solve(leg,drop,rearLower) {
    if(Math.abs(drop)+Math.abs(rearLower)<1e-7) return [0,0,0];
    const [hx,hy]=leg.hip,[kx,ky]=leg.knee,[ax,ay]=leg.ankle;
    const dx=ax-hx,dy=ay-hy-drop+rearLower,d=Math.hypot(dx,dy);
    const A=Math.hypot(kx-hx,ky-hy),B=Math.hypot(ax-kx,ay-ky),d2=clamp(d,Math.abs(A-B)+.001,A+B-.001);
    const kneeGlobal=Math.atan2(dy,dx)+leg.sign*Math.acos(clamp((A*A+d2*d2-B*B)/(2*A*d2),-1,1));
    const kneeX=hx+A*Math.cos(kneeGlobal),kneeY=hy+A*Math.sin(kneeGlobal);
    const shinGlobal=Math.atan2(hy+dy*d2/d-kneeY,hx+dx*d2/d-kneeX);
    const hip=(kneeGlobal-Math.atan2(ky-hy,kx-hx))/rad;
    const shin=(shinGlobal-Math.atan2(ay-ky,ax-kx))/rad-hip;
    return [hip,shin,-hip-shin];
  }
  function turn(point,pivot,angle) {
    const a=angle*rad,c=Math.cos(a),s=Math.sin(a),x=point[0]-pivot[0],y=point[1]-pivot[1];
    return [pivot[0]+x*c-y*s,pivot[1]+x*s+y*c];
  }
  function sole(leg,angles){
    return turn(turn(turn(leg.sole,leg.ankle,angles[2]),leg.knee,angles[1]),leg.hip,angles[0]);
  }
  function apply(svg,{x,y,height,air,compress,landing}) {
    let cache=pilots.get(svg);
    if(!cache){cache={parts:Object.fromEntries([...svg.querySelectorAll('[data-pivot]')].map(e=>[e.id,e])),torso:[...svg.querySelectorAll('[data-torso]')]};pilots.set(svg,cache)}
    const poses={
      adiantada:solve(legs.adiantada,compress,0).map((v,i)=>mix(v,[-11,24,-13][i],air)),
      recuada:solve(legs.recuada,compress,landing*Math.min(12,compress*.45)).map((v,i)=>mix(v,[-21,34,-13][i],air))
    };
    const front=sole(legs.adiantada,poses.adiantada),scale=height/1420;
    svg.style.height=height+'px';svg.style.width=(674*scale)+'px';
    svg.style.left=(x-(front[0]-76)*scale)+'px';svg.style.top=(y-(front[1]-44)*scale)+'px';
    svg.style.transform='none';
    const moves={
      'braco-caido':12*air+2*compress/20,'manga-caida':8*air,'antebraco-dobrado':-8*air,
      'painel-esquerdo':-3.2*air-1.5*compress/20,'painel-direito':3.2*air+1.5*compress/20,
      'forro-costas':3*air,'cabeca':3*compress/20-3*air,'gola':1.5*air,'punho':2*air
    };
    for(const [side,a] of Object.entries(poses))['coxa','canela','sandalia'].forEach((k,i)=>moves[k+'-'+side]=a[i]);
    for(const [id,a] of Object.entries(moves)) {
      const e=cache.parts[id];if(e)e.setAttribute('transform',`rotate(${a} ${e.dataset.pivot})`);
    }
    const lean=4*compress/20-1.8*air;
    cache.torso.forEach(e=>e.setAttribute('transform',`rotate(${lean} 387 591)`));
  }
  window.ObitoMissionMotion={apply,flight:(t,a,b)=>clamp((t-a)/(b-a),0,1)};
})();
