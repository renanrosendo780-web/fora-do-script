// Stateful gesture recognition over MediaPipe's normalized hand landmarks.
// No browser or model dependencies; independently testable.
export function readHand(points, aspect = 1) {
  if (!Array.isArray(points) || points.length !== 21 || points.some(p => !Number.isFinite(p.x) || !Number.isFinite(p.y))) return null;
  const dist = (a,b) => Math.hypot((points[a].x-points[b].x)*aspect, points[a].y-points[b].y);
  const scale = (dist(0,9)+dist(5,17))/2;
  if (scale < 0.035) return null;
  const folded = [[8,5],[12,9],[16,13],[20,17]].every(([tip,base]) => dist(tip,0) < dist(base,0)*1.15);
  return {
    x: 1 - (points[0].x + points[5].x + points[9].x + points[17].x)/4,
    pinch: dist(4,8)/scale,
    fist: folded
  };
}
export class GestureSession {
  constructor(){ this.reset(); }
  reset(){
    this.mode = null; this.selected = null; this.selectedAt = 0;
    this.heldAt = null; this.neutralAt = null; this.armed = false; this.latched = false;
    this.last = null;
  }
  update(hand, now, mode, busy = false) {
    if (mode !== this.mode || !hand || busy || (this.last !== null && now-this.last>250)) {
      this.reset(); this.mode = mode;
      if (!hand || busy) return { selected: null, action: null, progress: 0, ready:false };
    }
    this.last = now;
    const neutral = !hand.fist && hand.pinch > .40;
    if (neutral) {
      this.neutralAt ??= now; this.heldAt = null; this.latched = false;
      if (now-this.neutralAt>=200) this.armed = true;
    } else this.neutralAt = null;
    if (mode === 'select' && !this.latched && this.heldAt === null) {
      // Center dead zone prevents accidental choice; hysteresis limits jitter.
      const side = hand.x < .44 ? 'tupa' : hand.x > .56 ? 'jarvis' : this.selected;
      if (side !== this.selected) { this.selected = side; this.selectedAt = now; }
    }
    const active = mode === 'select'
      ? !!this.selected && !hand.fist && hand.pinch < .25 && now-this.selectedAt>=250
      : hand.fist;
    const duration = mode === 'select' ? 260 : 700;
    let action = null, progress = 0;
    if (active && this.armed && !this.latched) {
      this.heldAt ??= now;
      progress = Math.min(1,(now-this.heldAt)/duration);
      if (progress === 1) {
        action = mode === 'select' ? this.selected : 'close';
        this.latched = true; this.armed = false; this.heldAt = null;
      }
    } else this.heldAt = null;
    return {selected: mode === 'select' ? this.selected:null, action, progress, ready:this.armed};
  }
}
