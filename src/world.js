// The shape of the world: one long loop road through seven climates, around a central mountain.
export const TAU = Math.PI * 2;
export const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const mod = (a, n) => ((a % n) + n) % n;

export const BIOMES = [
  { id:'plains',  name:'Golden Plains',  weather:'Clear morning',  alt:34,  ground:['#b99a45','#8f8a3c'], rock:'#8d7f63', grass:['#d9b34c','#c49a3a'], grassH:1.15, grassD:1,
    sky:{ top:'#3f86d6', hor:'#eedfc4', sun:'#ffe0a6', el:20, power:3.2, hemi:2.0, fog:.00018, clouds:.47, night:0 } },
  { id:'pines',   name:'Misty Pines',    weather:'Low mist',       alt:78,  ground:['#4d6239','#39502f'], rock:'#5f6460', grass:['#6d8a48','#55763d'], grassH:.55, grassD:.7,
    sky:{ top:'#8aa4af', hor:'#c3d0cc', sun:'#f3efdc', el:32, power:1.7, hemi:2.1, fog:.0019, clouds:.75, night:0 } },
  { id:'snow',    name:'Whitehorn Pass', weather:'Light snow',     alt:225, ground:['#eef3f8','#d8e3ee'], rock:'#6a7280', grass:['#cfd3c4','#b9bfae'], grassH:.35, grassD:.12,
    sky:{ top:'#3f7cc6', hor:'#dbe8f4', sun:'#fff3df', el:28, power:2.6, hemi:1.7, fog:.00045, clouds:.5, night:0 } },
  { id:'blossom', name:'Blossom Valley', weather:'Warm breeze',    alt:96,  ground:['#7f9c53','#94aa5f'], rock:'#7b776b', grass:['#93b35a','#b5c46a'], grassH:.6, grassD:.8,
    sky:{ top:'#5a9fe4', hor:'#ffe0da', sun:'#ffeccd', el:36, power:2.8, hemi:2.3, fog:.0004, clouds:.5, night:0 } },
  { id:'desert',  name:'Red Mesa',       weather:'Dry heat',       alt:62,  ground:['#c98d5e','#bb7748'], rock:'#b0653f', grass:['#bb9a5a','#a3834b'], grassH:.45, grassD:.16,
    sky:{ top:'#4b86c6', hor:'#f5c99c', sun:'#ffbe78', el:15, power:3.2, hemi:2.2, fog:.00024, clouds:.34, night:0 } },
  { id:'coast',   name:'Lantern Coast',  weather:'Sunset',         alt:24,  ground:['#8f9256','#c0a873'], rock:'#7a6a5c', grass:['#a5a45c','#c0ab66'], grassH:.7, grassD:.6,
    sky:{ top:'#43589c', hor:'#ff9f6e', sun:'#ff9552', el:6, power:3.0, hemi:1.9, fog:.0003, clouds:.55, night:.25 } },
  { id:'city',    name:'Rain City',      weather:'Night rain',     alt:18,  ground:['#30363c','#3a4043'], rock:'#3b3f45', grass:['#3f5240','#4b5c46'], grassH:.3, grassD:.3,
    sky:{ top:'#10162e', hor:'#37365a', sun:'#8fa4ff', el:40, power:.5, hemi:1.5, fog:.0015, clouds:.95, night:1 } },
];
const NB = BIOMES.length;

// ---- noise ----
function hash(ix, iz) { let h = Math.imul(ix, 374761393) + Math.imul(iz, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
export function noise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash(ix, iz), b = hash(ix + 1, iz), c = hash(ix, iz + 1), d = hash(ix + 1, iz + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, z, o = 4) { let s = 0, a = .5, n = 0; for (let i = 0; i < o; i++) { s += a * noise(x, z); n += a; a *= .5; x = x * 2.03 + 17.1; z = z * 2.03 - 9.7; } return s / n; }
export function rng(seed) { let a = seed | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---- the road: a radius for every angle, so it always closes on itself ----
const K = [[3, 260, .4], [5, 190, 2.1], [9, 170, 1.2], [14, 75, 4.0], [23, 34, .7]];
export const roadR = t => { let r = 3600; for (const [k, a, p] of K) r += a * Math.sin(k * t + p); return r; };
const roadRp = t => { let r = 0; for (const [k, a, p] of K) r += a * k * Math.cos(k * t + p); return r; };
export function roadH(t) {
  const f = mod(t / TAU * NB - .5, NB), i = Math.floor(f), u = (1 - Math.cos((f - i) * Math.PI)) / 2;
  const calm = i === 5 ? 1 - u * .7 : i === 6 ? .3 + u * .7 : 1;
  return lerp(BIOMES[i].alt, BIOMES[(i + 1) % NB].alt, u) + calm * (4.5 * Math.sin(31 * t + 1) + 3 * Math.sin(53 * t + 2));
}
const cityness = t => { const f = mod(t / TAU * NB, NB); return smooth(5.93, 6.07, f) * (1 - smooth(6.9, 6.99, f)); };
export const halfWidth = t => lerp(4.2, 8.4, cityness(t));

const N = 16384, cum = new Float64Array(N + 1);
for (let i = 1; i <= N; i++) { const t = (i - .5) / N * TAU, r = roadR(t), rp = roadRp(t); cum[i] = cum[i - 1] + Math.hypot(r, rp) * TAU / N; }
export const LENGTH = cum[N];
export function thetaAt(s) { s = mod(s, LENGTH); let lo = 0, hi = N; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; } return (lo + (s - cum[lo]) / (cum[hi] - cum[lo])) / N * TAU; }
export const sOfBiome = f => { const x = mod(f, NB) / NB * N, i = Math.floor(x); return lerp(cum[i], cum[Math.min(i + 1, N)], x - i); };
export const biomeF = s => thetaAt(s) / TAU * NB;
const headingT = t => { const r = roadR(t), p = roadRp(t), c = Math.cos(t), n = Math.sin(t); return Math.atan2(p * c - r * n, p * n + r * c); };

// Position on the road. lat is metres to the right of the centre line. Right points to the middle of the map.
export function roadAt(s, lat = 0) {
  const t = thetaAt(s), r = roadR(t), h = headingT(t);
  const tx = Math.sin(h), tz = Math.cos(h);
  return { x: r * Math.cos(t) - tz * lat, z: r * Math.sin(t) + tx * lat, y: roadH(t), h, tx, tz, t, hw: halfWidth(t) };
}
export function curvature(s) { let d = headingT(thetaAt(s + 8)) - headingT(thetaAt(s - 8)); d = mod(d + Math.PI, TAU) - Math.PI; return d / 16; }
export function gradeAt(s) { return (roadH(thetaAt(s + 3)) - roadH(thetaAt(s - 3))) / 6; }

// ---- biomes ----
export function biomeMix(f, w = .1) {
  f = mod(f, NB); const i = Math.floor(f), u = f - i;
  if (u < w) return [i, (i + NB - 1) % NB, .5 + u / w / 2];
  if (u > 1 - w) return [i, (i + 1) % NB, .5 + (1 - u) / w / 2];
  return [i, i, 1];
}
export function locate(x, z) {
  const r = Math.hypot(x, z) || 1, t = mod(Math.atan2(z, x), TAU), R = roadR(t), p = roadRp(t), hyp = Math.hypot(R, p), c = R / hyp, n = p / hyp, dr = r - R;
  return { r, t, d: dr * c, foot: t + clamp(dr, -200, 200) * n * c / Math.max(r, 400) };
}
const ridge = (x, z) => { const n = 1 - Math.abs(fbm(x, z, 5) * 2 - 1) ; return n * n; };
function shape(b, x, z, d, a) {
  switch (b) {
    case 0: return (fbm(x / 340, z / 340, 3) - .42) * 30 + smooth(300, 1500, a) * fbm(x / 900, z / 900, 3) * 110;
    case 1: return (fbm(x / 260, z / 260, 4) - .36) * 95 + smooth(150, 900, a) * ridge(x / 800, z / 800) * 170;
    case 2: return smooth(10, 700, a) * ridge(x / 720 + 5, z / 720) * 470 + (fbm(x / 90, z / 90, 3) - .4) * 22;
    case 3: return (fbm(x / 300 + 40, z / 300, 3) - .4) * 75 + smooth(200, 1100, a) * ridge(x / 900, z / 900 + 9) * 210;
    case 4: { const m = fbm(x / 420 + 11, z / 420 + 3, 4), g = smooth(35, 160, a); return fbm(x / 70, z / 70, 3) * 7 - 3 + g * (smooth(.53, .575, m) * 75 + smooth(.62, .65, m) * 60); }
    case 5: return d > 0 ? -42 * smooth(10, 150, d) : (fbm(x / 260, z / 260 + 21, 4) - .3) * 80;
    default: return d > 0 ? -34 * smooth(230, 420, d) : fbm(x / 200, z / 200, 2) * 5 + smooth(500, 1400, a) * fbm(x / 500, z / 500, 3) * 150;
  }
}
const mixAt = (x, z, t) => biomeMix(t / TAU * NB + (noise(x / 210, z / 210) - .5) * .09, .09);
export function heightAt(x, z, L = locate(x, z)) {
  const { r, t, d, foot } = L, a = Math.abs(d);
  const base = lerp(120, roadH(foot), smooth(500, 2100, r)), flat = halfWidth(foot) + 5;
  const k = smooth(flat, flat + 95, a);
  let h = base - .55;
  if (k > 0) {
    const [i, j, w] = biomeMix(t / TAU * NB, .13);
    let n = shape(i, x, z, d, a); if (w < 1) n = n * w + shape(j, x, z, d, a) * (1 - w);
    h += k * n;
  }
  if (r < 2700) h += Math.exp(-((r / 1000) ** 2)) * (520 + 760 * ridge(x / 900, z / 900)) * smooth(2700, 2000, r);
  return h;
}
const hex = h => { const n = parseInt(h.slice(1), 16), f = c => { c /= 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }; return [f(n >> 16), f(n >> 8 & 255), f(n & 255)]; };
const GC = BIOMES.map(b => ({ a: hex(b.ground[0]), b: hex(b.ground[1]), r: hex(b.rock) })), SNOW = hex('#eef3f8'), SAND = hex('#d8bd8a');
export function colorAt(x, z, h, slope, L, out) {
  const [i, j, w] = mixAt(x, z, L.t), n = smooth(.3, .7, fbm(x / 60, z / 60, 3)), st = smooth(.42, .8, slope);
  for (let c = 0; c < 3; c++) {
    const g = b => lerp(lerp(GC[b].a[c], GC[b].b[c], n), GC[b].r[c], st);
    let v = lerp(g(j), g(i), w);
    v = lerp(v, SAND[c], smooth(7, 3, h));
    v = lerp(v, SNOW[c], smooth(400, 520, h) * (1 - st * .8));
    if (i === 4 && st > .3) v *= .86 + .28 * noise(3, h / 5);
    out[c] = v;
  }
  return out;
}
export { mixAt };
