import * as THREE from 'three';
import { makeVehicle, streakM, streakW } from './vehicles.js';
import { LENGTH, roadAt, gradeAt, halfWidth, thetaAt, mod, lerp } from './world.js';
const COL = ['#a83d33', '#d9d5c8', '#3d5a72', '#6f7f63', '#c59a3e', '#2c3036', '#8b9aa3', '#7d4a35', '#b9c2c4'];
export const gap = (a, b) => mod(a - b + LENGTH / 2, LENGTH) - LENGTH / 2; // signed distance along the loop
export class Traffic {
  constructor(scene) {
    this.list = []; const kinds = ['car', 'car', 'van', 'car', 'truck', 'car', 'car', 'van', 'car', 'car', 'car', 'truck', 'car', 'van', 'car', 'car', 'car', 'car'];
    kinds.forEach((k, i) => { const g = makeVehicle(k, COL[i % COL.length], i % 2); g.rotation.order = 'YXZ'; g.visible = false; scene.add(g); this.list.push({ g, k, len: g.userData.len, w: g.userData.w, on: false, i }); });
  }
  reset(s, n) { this.n = n; this.list.forEach((c, i) => { c.on = i < n; c.g.visible = false; if (c.on) this.place(c, s, true); }); }
  place(c, s, any, v = 20) {
    c.dir = Math.random() < .5 ? 1 : -1; c.outer = Math.random() < .5; c.base = (c.k === 'truck' ? 17 : 19) + Math.random() * 6; c.v = c.base; c.passed = false;
    for (let k = 0; k < 14; k++) { const ahead = any ? (Math.random() < .5 ? -1 : 1) * (70 + Math.random() * 650) : (c.dir < 0 || v > c.base ? 1 : -1) * (600 + Math.random() * 260); c.s = mod(s + ahead, LENGTH); if (!this.list.some(o => o !== c && o.on && o.dir === c.dir && o.s !== undefined && Math.abs(gap(o.s, c.s)) < 24)) break; }
    c.lat = this.lane(c);
  }
  lane(c) { const hw = halfWidth(thetaAt(c.s)); return c.dir * (c.outer ? hw - 2.1 : 2.1); }
  update(dt, me, night) {
    streakM.opacity = night * .75; streakW.opacity = night * .4;
    for (const c of this.list) {
      if (!c.on) continue; let d = gap(c.s, me.s); if (Math.abs(d) > 900) { this.place(c, me.s, false, me.v); d = gap(c.s, me.s); }
      let want = c.base * me.flow;
      const check = (s, lat, v, half) => { const g = gap(s, c.s) * c.dir - half - c.len / 2; if (g > -2 && g < 34 && Math.abs(lat - c.lat) < 1.9) want = Math.min(want, Math.max(0, v + (g - 7) * .5)); };
      for (const o of this.list) if (o !== c && o.on && o.dir === c.dir) check(o.s, o.lat, o.v, o.len / 2);
      check(me.s, me.lat, c.dir > 0 ? me.v : 0, 1.2);
      c.v += (want - c.v) * Math.min(1, dt * (want < c.v ? 2.6 : .7)); c.s = mod(c.s + c.dir * c.v * dt, LENGTH); c.lat = lerp(c.lat, this.lane(c), Math.min(1, dt * .8));
      const p = roadAt(c.s, c.lat), g = c.g; for (const q of g.userData.spin) q.rotation.x += c.v / g.userData.r * dt; g.visible = Math.abs(d) < 850; g.position.set(p.x, p.y + .02, p.z); g.rotation.set(-Math.atan(gradeAt(c.s)) * c.dir, p.h + (c.dir < 0 ? Math.PI : 0), 0);
    }
  }
}
