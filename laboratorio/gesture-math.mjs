export function pinching(p){const d=(a,b)=>Math.hypot(p[a].x-p[b].x,p[a].y-p[b].y);if(d(0,9)<0.001)return null;return Math.round(100*Math.max(0,Math.min(1,(d(4,8)/d(0,9)-.14)/.68)))}
