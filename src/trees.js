// Trees and plants: real trunks and branches with leaf, blossom and needle cards. Each has a light version for the distance.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, noise } from './world.js';
import { sweep, skin } from './shapes.js';
const PI = Math.PI, C = h => new THREE.Color(h);

// One sheet holds everything: leaves, blossom, a needle bough and a needle tuft. A small opaque patch in the corner lets trunks share the material.
function sheet() {
  const S = 1024, H = S / 2, cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d'), R = rng(77);
  const leaf = (px, py, l, w, a, v) => { x.save(); x.translate(px, py); x.rotate(a); x.fillStyle = `rgb(${v},${v},${v * .97 | 0})`; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * .45, -w, l, 0); x.quadraticCurveTo(l * .45, w, 0, 0); x.fill(); x.strokeStyle = `rgba(${v * .72 | 0},${v * .72 | 0},${v * .7 | 0},.8)`; x.lineWidth = 1.6; x.beginPath(); x.moveTo(2, 0); x.lineTo(l * .9, 0); x.stroke(); x.restore(); };
  // leaves
  for (let i = 0; i < 260; i++) { const a = R() * PI * 2, r = Math.sqrt(R()) * 192, v = 120 + i / 260 * 105 + R() * 30 | 0; leaf(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, 44 + R() * 22, 11 + R() * 5, a + (R() - .5) * 2.4, v); }
  // blossom
  for (let i = 0; i < 250; i++) { const a = R() * PI * 2, r = Math.sqrt(R()) * 212, px = H + 256 + Math.cos(a) * r, py = 256 + Math.sin(a) * r, q = 10 + R() * 7, v = 176 + i / 250 * 60 + R() * 19 | 0, o = R() * 6; for (let k = 0; k < 5; k++) { const b = o + k * PI * .4; x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.ellipse(px + Math.cos(b) * q * .75, py + Math.sin(b) * q * .75, q * .72, q * .5, b, 0, 7); x.fill(); } x.fillStyle = `rgb(${v * .8 | 0},${v * .55 | 0},${v * .62 | 0})`; x.beginPath(); x.arc(px, py, q * .28, 0, 7); x.fill(); }
  // needle bough, stem along the bottom edge going up
  const nd = (ax, ay, a, l, v, w) => { x.strokeStyle = `rgb(${v},${v},${v * .97 | 0})`; x.lineWidth = w; x.beginPath(); x.moveTo(ax, ay); x.lineTo(ax + Math.cos(a) * l, ay + Math.sin(a) * l); x.stroke(); }; x.lineCap = 'round';
  const twig = (ax, ay, a, l, n) => { for (let i = 0; i < n; i++) { const t = i / n, px = ax + Math.cos(a) * l * t, py = ay + Math.sin(a) * l * t; for (const s of [-1, 1]) nd(px, py, a + s * (.62 + R() * .35), (17 + R() * 11) * (1 - t * .45), 120 + R() * 110 | 0, 3.6); } nd(ax, ay, a, l, 120, 5); };
  for (let k = 0; k < 13; k++) { const t = k / 13, y = S - 14 - t * 440; for (const s of [-1, 1]) twig(256, y, -PI / 2 + s * (1.02 - t * .3), (218 * (1 - t) ** .75 + 26), 22 - k); } twig(256, S - 14, -PI / 2, 478, 40);
  // opaque patch
  x.fillStyle = '#fff'; x.fillRect(H + 40, H + 40, H - 40, H - 40);
  const im = x.getImageData(0, 0, S, S), d = im.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) { d[i] = d[i + 1] = d[i + 2] = 165; } x.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const WHITE = [.8, .2], UV = { leaf: [0, .5, .5, 1], blossom: [.5, .5, 1, 1], bough: [0, 0, .5, .5] };

function builder() {
  const p = [], n = [], c = [], u = [], push = (v, nn, col, uv) => { p.push(...v); n.push(...nn); c.push(col.r, col.g, col.b); u.push(...uv); };
  return {
    quad(cs, ns, cols, r) { const uv = [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]]; for (const i of [0, 1, 2, 0, 2, 3]) push(cs[i], ns[i], cols[i], uv[i]); },
    solid(g, color, vary = .25) { const q = g.toNonIndexed(), a = q.attributes.position, m = q.attributes.normal, k = C(color); for (let i = 0; i < a.count; i++) { const v = 1 - vary / 2 + vary * noise(a.getX(i) * 9 + a.getZ(i) * 7, a.getY(i) * 3.5); push([a.getX(i), a.getY(i), a.getZ(i)], [m.getX(i), m.getY(i), m.getZ(i)], k.clone().multiplyScalar(v), WHITE); } },
    done() { const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', p, 3], ['normal', n, 3], ['color', c, 3], ['uv', u, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); return g; },
  };
}
const norm = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); };
// Fills a crown made of overlapping puffs with leaf cards. Normals point out from the crown, so it is lit as one soft mass.
function crown(b, puffs, count, size, cols, uv, R, dark = .5) {
  const mid = [0, 1, 2].map(k => puffs.reduce((s, q) => s + q[k] * q[3], 0) / puffs.reduce((s, q) => s + q[3], 0)), lo = Math.min(...puffs.map(q => q[1] - q[3])), hi = Math.max(...puffs.map(q => q[1] + q[3] * .8)), tot = puffs.reduce((s, q) => s + q[3] ** 2, 0);
  for (const [X, Y, Z, r] of puffs) for (let i = 0, m = Math.round(count * r * r / tot); i < m; i++) {
    const y = 1 - 1.8 * (i + .5) / m, a = i * 2.39996 + R(), q = Math.sqrt(1 - y * y), k = r * (.72 + R() * .3), d = [Math.cos(a) * q, y, Math.sin(a) * q], o = [X + d[0] * k, Y + d[1] * k * .82, Z + d[2] * k], s = size * (.75 + R() * .5);
    const f = norm([d[0] + (R() - .5) * 1.1, d[1] * .7 + (R() - .3) * .8, d[2] + (R() - .5) * 1.1]), t = norm([-f[2] + .001, (R() - .5) * .8, f[0]]), w = [f[1] * t[2] - f[2] * t[1], f[2] * t[0] - f[0] * t[2], f[0] * t[1] - f[1] * t[0]];
    const cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([g, h]) => o.map((v, j) => v + (t[j] * g + w[j] * h) * s * .5)), base = C(cols[0]).lerp(C(cols[1]), R());
    b.quad(cs, cs.map(v => norm([v[0] - mid[0], (v[1] - mid[1]) * 1.1 + .25 * r, v[2] - mid[2]])), cs.map(v => base.clone().multiplyScalar(dark + (1.12 - dark) * Math.min(1, Math.max(0, (v[1] - lo) / (hi - lo))) ** .8)), uv);
  }
}
const farPuff = (b, [X, Y, Z, r], cols, seed) => { const g = new THREE.IcosahedronGeometry(r * .98, 1), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const k = .84 + .32 * noise(a.getX(i) * 2.3 / r + seed * 5, a.getY(i) * 2.3 / r + a.getZ(i) / r); a.setXYZ(i, a.getX(i) * k, a.getY(i) * k * .82, a.getZ(i) * k); } g.computeVertexNormals(); for (let i = 0; i < a.count; i += 3) { const cs = [0, 1, 2].map(j => [a.getX(i + j) + X, a.getY(i + j) + Y, a.getZ(i + j) + Z]), ns = [0, 1, 2].map(j => norm([a.getX(i + j), a.getY(i + j) + .2, a.getZ(i + j)])), k = C(cols[0]).lerp(C(cols[1]), noise(i * 1.3, seed)).multiplyScalar(.62 + .3 * (cs[0][1] - Y + r) / (2 * r)); b.quad([...cs, cs[2]], [...ns, ns[2]], [k, k, k, k], [WHITE[0], WHITE[1], WHITE[0], WHITE[1]]); } };

function broadleaf({ bark, puffs, cols, uv, count, size, limbs, seed, trunk }) {
  const R = rng(seed), hi = builder(), lo = builder();
  hi.solid(sweep(trunk, [.34, .24, .19, .12], { seg: 9, steps: 9, caps: false }), bark, .5); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2 + .4; hi.solid(sweep([[Math.cos(a) * .12, .42, Math.sin(a) * .12], [Math.cos(a) * .3, .13, Math.sin(a) * .3], [Math.cos(a) * .56, -.1, Math.sin(a) * .56]], [.13, .11, .05], { seg: 5, steps: 4, caps: false }), bark, .5); }
  for (const l of limbs) hi.solid(sweep(l, [.15, .1, .04], { seg: 6, steps: 7, caps: false }), bark, .5); crown(hi, puffs, count, size, cols, uv, R);
  lo.solid(sweep(trunk, [.3, .2, .14], { seg: 5, steps: 2, caps: false }), bark, 0); puffs.forEach((p, i) => farPuff(lo, p, cols, seed + i)); return { geo: hi.done(), far: lo.done() };
}
function conifer({ cols, tip, snow, seed, lean = 1 }) {
  const R = rng(seed), hi = builder(), lo = builder(), H = 9.6, bark = '#59422f'; hi.solid(sweep([[0, -.3, 0], [.03, 3, .02], [0, H - .4, 0]], [.27, .17, .03], { seg: 7, steps: 6, caps: false }), bark, .5); const A = C(cols[0]), B = C(cols[1]), T = C(tip);
  const tiers = 11; for (let t = 0; t < tiers; t++) { const f = t / (tiers - 1), y = 1.35 + f * (H - 2.1), len = (2.75 * (1 - f) ** .82 + .42) * lean, m = Math.round(8 - f * 3.5), off = t * 1.37; for (let i = 0; i < m; i++) {
    const a = off + i / m * PI * 2 + (R() - .5) * .3, L = len * (.84 + R() * .3), dr = -.5 + f * .75 + (R() - .5) * .16, d = [Math.cos(a) * Math.cos(dr), Math.sin(dr), Math.sin(a) * Math.cos(dr)], sd = [-Math.sin(a), 0, Math.cos(a)], up = [-Math.cos(a) * Math.sin(dr), Math.cos(dr), -Math.sin(a) * Math.sin(dr)], base = A.clone().lerp(B, R()), wd = L * .5;
    for (const r of [.5, -.5]) { const w = sd.map((v, k) => v * Math.cos(r) + up[k] * Math.sin(r)), o = [0, y, 0], P = (g, h) => o.map((v, k) => v + d[k] * L * h + w[k] * wd * g - (k === 1 ? h * h * L * .1 : 0)), N = h => norm([Math.cos(a) * .8, .75 + h * .2, Math.sin(a) * .8]), inner = snow ? base.clone().multiplyScalar(.6).lerp(T, .16) : base.clone().multiplyScalar(.42), outer = snow ? T.clone().multiplyScalar(.9 + R() * .15) : base.clone().lerp(T, .55), mid = snow ? base.clone().lerp(T, .78) : base.clone().multiplyScalar(.95), [u0, v0, u1, v1] = UV.bough, vm = (v0 + v1) / 2;
      hi.quad([P(-1, 0), P(1, 0), P(1, .5), P(-1, .5)], [N(0), N(0), N(.5), N(.5)], [inner, inner, mid, mid], [u0, v0, u1, vm]); hi.quad([P(-1, .5), P(1, .5), P(1, 1), P(-1, 1)], [N(.5), N(.5), N(1), N(1)], [mid, mid, outer, outer], [u0, vm, u1, v1]); } } }
  for (const r of [0, PI / 2]) { const w = [Math.cos(r) * .42, 0, Math.sin(r) * .42], P = (g, h) => [w[0] * g, H - 1.5 + h * 1.75, w[2] * g], N = [0, 1, 0]; hi.quad([P(-1, 0), P(1, 0), P(1, 1), P(-1, 1)], [N, N, N, N], [B, B, T, T], UV.bough); }
  // distance version: ragged stacked skirts
  lo.solid(sweep([[0, -.3, 0], [0, 2.4, 0]], [.25, .2], { seg: 5, steps: 1, caps: false }), bark, 0); const LT = 5; for (let t = 0; t < LT; t++) { const f = t / LT, y0 = 1.15 + f * 7.1, r0 = (2.45 * (1 - f) ** .82 + .25) * lean, y1 = y0 + 2.75 - f * .9, M = 11; for (let i = 0; i < M; i++) { const q = j => { const a = j / M * PI * 2 + t, r = r0 * (j % 2 ? .74 : 1.02); return [[Math.cos(a) * r, y0 - (j % 2 ? 0 : .28), Math.sin(a) * r], norm([Math.cos(a), .7, Math.sin(a)])]; }, a = q(i), b = q((i + 1) % M), k = snow ? A.clone().lerp(T, .5) : A.clone().lerp(B, .5).multiplyScalar(.9), top = snow ? T : A.clone().lerp(B, .4).multiplyScalar(.62); lo.quad([a[0], [0, y1, 0], b[0], b[0]], [a[1], [0, 1, 0], b[1], b[1]], [k, top, k, k], [...WHITE, ...WHITE]); } }
  return { geo: hi.done(), far: lo.done() };
}

export function makeTrees(time) {
  const map = sheet(), leafy = far => { const m = new THREE.MeshLambertMaterial({ color: new THREE.Color().setScalar(far ? 1.3 : 2.1), vertexColors: true, map: far ? null : map, alphaTest: far ? 0 : .38, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.uT = time; if (!far) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vec2 wp=instanceMatrix[3].xz;float hh=max(0.,position.y-1.2);transformed.x+=hh*(sin(uT*1.1+wp.x*.05)*.008+sin(uT*2.6+position.x*2.1+position.y+wp.y)*.005);transformed.z+=hh*sin(uT*1.6+position.z*1.8+wp.x)*.005;`); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);'); }; return m; };
  const near = leafy(false), far = leafy(true), T = o => ({ geo: o.geo, far: o.far, mat: near, farMat: far, tint: true });
  const bush = (puffs, cols, seed, count, size) => { const hi = builder(), lo = builder(); crown(hi, puffs, count, size, cols, UV.leaf, rng(seed), .5); puffs.forEach((p, i) => farPuff(lo, p, cols, seed + i)); return { geo: hi.done(), far: lo.done() }; };
  const cactus = () => { const hi = builder(), lo = builder(), arm = [[[0, -.2, 0], [0, 2, 0], [.02, 3.9, 0], [.02, 4.25, 0]], [[.2, 1.75, 0], [.85, 1.8, .02], [1.12, 2.15, .02], [1.14, 3.1, .02], [1.14, 3.35, .02]], [[-.2, 2.3, 0], [-.72, 2.35, -.04], [-.95, 2.65, -.05], [-.96, 3.5, -.05], [-.96, 3.7, -.05]]], rad = [[.31, .35, .33, .1], [.17, .2, .21, .2, .07], [.15, .18, .19, .17, .06]]; arm.forEach((a, i) => { hi.solid(sweep(a, rad[i], { seg: 44, steps: 16, ribs: 11, depth: .2 }), i ? '#6d8a58' : '#5f7d4d', .2); lo.solid(sweep(a, rad[i], { seg: 6, steps: 4 }), '#5a7649', .1); }); return { geo: hi.done(), far: lo.done() }; };
  return {
    pine: T(conifer({ cols: ['#2f5138', '#42674a'], tip: '#7d9a5c', seed: 3 })), snowpine: T(conifer({ cols: ['#31504a', '#3f6157'], tip: '#f2f6fa', snow: true, seed: 5, lean: .92 })),
    tree: T(broadleaf({ bark: '#66503b', seed: 11, trunk: [[0, -.3, 0], [.04, 1.1, .02], [-.05, 2.2, .04], [.08, 3.5, 0]], limbs: [[[0, 1.9, 0], [.7, 2.8, .3], [1.45, 3.6, .55]], [[0, 2.1, 0], [-.7, 2.9, -.3], [-1.35, 3.7, -.6]], [[0, 2.3, 0], [.15, 3.1, -.75], [.3, 3.8, -1.3]], [[0, 2.4, 0], [-.25, 3.2, .7], [-.4, 3.9, 1.2]]], puffs: [[0, 4.9, 0, 1.65], [1.45, 4.1, .5, 1.2], [-1.4, 4.2, -.55, 1.25], [.35, 4.1, -1.4, 1.1], [-.4, 4.15, 1.35, 1.15]], cols: ['#6f8a34', '#93a647'], uv: UV.leaf, count: 150, size: 1.25 })),
    cherry: T(broadleaf({ bark: '#54403b', seed: 21, trunk: [[0, -.3, 0], [.1, .9, .05], [-.06, 1.8, 0], [.05, 3.0, .05]], limbs: [[[0, 1.4, 0], [.95, 2.4, .35], [2.0, 3.2, .6]], [[0, 1.6, 0], [-.95, 2.5, -.3], [-1.95, 3.25, -.6]], [[0, 1.8, 0], [.25, 2.7, -.95], [.45, 3.4, -1.7]], [[0, 1.8, 0], [-.35, 2.7, .9], [-.6, 3.4, 1.65]]], puffs: [[0, 4.3, 0, 1.6], [1.9, 3.7, .6, 1.25], [-1.85, 3.75, -.6, 1.3], [.45, 3.75, -1.75, 1.15], [-.6, 3.7, 1.7, 1.2]], cols: ['#f0a6bd', '#ffd9e2'], uv: UV.blossom, count: 160, size: 1.2 })),
    bush: T(bush([[0, .42, 0, .62], [.62, .3, .2, .42], [-.45, .3, -.35, .42]], ['#6c7f38', '#93994e'], 31, 34, .62)), cactus: T(cactus()),
  };
}
