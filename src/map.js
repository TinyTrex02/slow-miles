// A folded paper map of the whole loop, drawn from the real terrain.
import { BIOMES, TAU, heightAt, locate, mixAt, roadR, lerp, clamp } from './world.js';
const EXT = 5000, TINT = [[222, 200, 138], [170, 190, 156], [226, 231, 232], [206, 208, 170], [218, 170, 132], [214, 200, 160], [186, 184, 184]];
export class PaperMap {
  constructor(size = 520) {
    const c = this.base = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'), im = x.createImageData(size, size), H = new Float32Array(size * size), st = 2 * EXT / size;
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) H[j * size + i] = heightAt(-EXT + i * st, -EXT + j * st);
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
      const q = j * size + i, h = H[q], X = -EXT + i * st, Z = -EXT + j * st, hx = H[q + (i < size - 1 ? 1 : 0)] - h, hz = H[q + (j < size - 1 ? size : 0)] - h, sh = clamp(1 - (hx + hz) * .011, .66, 1.16); let r;
      if (h < 0) r = [146, 180, 192]; else { const L = locate(X, Z), [a, b, w] = mixAt(X, Z, L.t), hi = clamp((h - 420) / 260, 0, .75), line = Math.floor(h / 40) !== Math.floor((h + hx) / 40) || Math.floor(h / 40) !== Math.floor((h + hz) / 40) ? .9 : 1; r = [0, 1, 2].map(k => lerp(lerp(TINT[b][k], TINT[a][k], w), 238, hi) * sh * line); }
      im.data.set([...r, 255], q * 4);
    }
    x.putImageData(im, 0, 0);
  }
  draw(cv, me, stops, target, carrying) {
    const S = cv.width, x = cv.getContext('2d'), P = (X, Z) => [(X + EXT) / (2 * EXT) * S, (Z + EXT) / (2 * EXT) * S], u = S / 1000; x.imageSmoothingQuality = 'high'; x.drawImage(this.base, 0, 0, S, S);
    const path = () => { x.beginPath(); for (let i = 0; i <= 720; i++) { const t = i / 720 * TAU, r = roadR(t); x.lineTo(...P(r * Math.cos(t), r * Math.sin(t))); } x.closePath(); }; x.lineJoin = 'round';
    path(); x.strokeStyle = '#f7f1df'; x.lineWidth = 11 * u; x.stroke(); path(); x.strokeStyle = '#b8463a'; x.lineWidth = 5.5 * u; x.stroke();
    x.textAlign = 'center'; x.textBaseline = 'middle'; const text = (s, X, Y, f, col = '#2b3a35') => { x.font = f; x.lineWidth = 5 * u; x.strokeStyle = 'rgba(240,233,212,.85)'; x.strokeText(s, X, Y); x.fillStyle = col; x.fillText(s, X, Y); };
    BIOMES.forEach((b, i) => { const t = (i + .5) / 7 * TAU, r = roadR(t) - 1120; text(b.name, ...P(r * Math.cos(t), r * Math.sin(t)), `italic 600 ${29 * u}px Georgia, serif`); });
    text('The Old Mountain', S * .535, S * .5, `italic ${25 * u}px Georgia, serif`);
    for (const s of stops) { const [a, b] = P(s.x, s.z), hot = target === s; x.beginPath(); x.arc(a, b, (hot ? 13 : 9) * u, 0, 7); x.fillStyle = hot ? '#e2a52c' : '#f7f1df'; x.fill(); x.lineWidth = 3 * u; x.strokeStyle = '#2b3a35'; x.stroke(); const t = Math.atan2(s.z, s.x); text(s.name, a + Math.cos(t) * 46 * u, b + Math.sin(t) * 32 * u, `600 ${21 * u}px Overpass Variable, sans-serif`); }
    const [a, b] = P(me.x, me.z); x.save(); x.translate(a, b); x.rotate(Math.atan2(me.tz, me.tx)); x.beginPath(); x.moveTo(20 * u, 0); x.lineTo(-13 * u, 12 * u); x.lineTo(-7 * u, 0); x.lineTo(-13 * u, -12 * u); x.closePath(); x.fillStyle = '#17324d'; x.fill(); x.lineWidth = 3 * u; x.strokeStyle = '#fff'; x.stroke(); x.restore();
  }
  pick(u, v) { const X = (u * 2 - 1) * EXT, Z = (v * 2 - 1) * EXT, L = locate(X, Z); return Math.abs(L.d) < 900 ? { t: L.t, d: Math.abs(L.d) } : null; }
}
