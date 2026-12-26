// Modelling helpers: smooth surfaces built from cross-sections, swept limbs and pipes, and mesh merging.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// ---------- materials that reflect the sky ----------
const shiny = new Set();
export function M(color, rough = .6, metal = 0, extra = {}) {
  const { env = metal > .5 ? .62 : .34, ...rest } = extra, m = new (rest.clearcoat ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({ color, roughness: rough, metalness: metal, envMapIntensity: env, ...rest }); shiny.add(m); return m;
}
export class Reflections {
  constructor(renderer, dome) {
    this.pm = new THREE.PMREMGenerator(renderer); this.scene = new THREE.Scene(); this.sky = new THREE.Mesh(dome.geometry, dome.material); this.sky.scale.setScalar(.005); this.sky.frustumCulled = false; this.scene.add(this.sky);
    this.ground = new THREE.Mesh(new THREE.CircleGeometry(40, 40).rotateX(-Math.PI / 2).translate(0, -1.1, 0), new THREE.MeshBasicMaterial()); this.scene.add(this.ground); this.at = -9;
  }
  update(f, color, night) {
    if (Math.abs(f - this.at) < .035) return; this.at = f; this.ground.material.color.copy(color).multiplyScalar(night > .5 ? .5 : .38);
    const rt = this.pm.fromScene(this.scene, .015, .1, 100); for (const m of shiny) { if (!m.envMap) m.needsUpdate = true; m.envMap = rt.texture; m.userData.env ??= m.envMapIntensity; m.envMapIntensity = m.userData.env * (1 + night * 3); } // city glow is dim, so lean on it more at night this.rt?.dispose(); this.rt = rt;
  }
}

// ---------- surfaces ----------
// Skins a list of rings (each a closed loop of points, counter-clockwise when looking back along the direction of travel).
export function skin(rings, caps = true) {
  const n = rings[0].length, p = [], id = []; for (const r of rings) for (const q of r) p.push(...q);
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; id.push(a, b, a + n, b, b + n, a + n); }
  if (caps) for (const e of [0, 1]) { const r = rings[e ? rings.length - 1 : 0], o = p.length / 3, c = [0, 1, 2].map(k => r.reduce((s, q) => s + q[k], 0) / n); p.push(...c); for (const q of r) p.push(...q); for (let j = 0; j < n; j++) { const a = o + 1 + j, b = o + 1 + (j + 1) % n; e ? id.push(o, a, b) : id.push(o, b, a); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); g.computeVertexNormals(); return g;
}
// Smoothly interpolates a table of numbers, row to row.
export function spline(rows, n) {
  const out = [], m = rows.length - 1; for (let i = 0; i <= n; i++) { const u = i / n * m, k = Math.min(m - 1, u | 0), t = u - k, P = j => rows[Math.max(0, Math.min(m, j))], a = P(k - 1), b = P(k), c = P(k + 1), d = P(k + 2); out.push(b.map((_, q) => { const s0 = (c[q] - a[q]) / 2 * (k > 0 ? 1 : .6), s1 = (d[q] - b[q]) / 2 * (k < m - 1 ? 1 : .6), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b[q] + (t3 - 2 * t2 + t) * s0 + (3 * t2 - 2 * t3) * c[q] + (t3 - t2) * s1; })); } return out;
}
// Rounded rectangle ring at depth z. top narrows the upper edge.
export function ring(z, hw, y0, y1, r, top = 1, k = 5, cx = 0) {
  const o = [], h = (y1 - y0) / 2, c = (y0 + y1) / 2; r = Math.max(.001, Math.min(r, hw * .98, h * .98));
  for (let q = 0; q < 4; q++) for (let i = 0; i <= k; i++) { const a = (q + i / k) * Math.PI / 2, sx = q === 0 || q === 3 ? 1 : -1, sy = q < 2 ? 1 : -1, y = c + sy * (h - r) + Math.sin(a) * r; o.push([cx + (sx * (hw - r) + Math.cos(a) * r) * (1 + (top - 1) * (y - y0) / (y1 - y0)), y, z]); } return o;
}
// Body from stations [z, half width, bottom, top, corner radius, top taper]
export const loft = (rows, n = 24, k = 5, mod) => skin(spline(rows.map(r => [r[0], r[1], r[2], r[3], r[4] ?? .1, r[5] ?? 1]), n).map((r, i) => { if (mod) mod(r, i / n); return ring(r[0], r[1], r[2], r[3], r[4], r[5], k); }));
// Pipe or limb along a curve with changing thickness
export function sweep(pts, radii, { seg = 10, steps = 0, squash = 1, ribs = 0, depth = 0, caps = true } = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'centripetal'), n = steps || Math.max(2, (pts.length - 1) * 5), f = c.computeFrenetFrames(n, false), R = Array.isArray(radii) ? radii : [radii, radii], rings = [];
  for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n), u = i / n * (R.length - 1), k = Math.min(R.length - 2, u | 0), t = u - k, r = R[k] + (R[k + 1] - R[k]) * (t * t * (3 - 2 * t)), o = []; for (let j = 0; j < seg; j++) { const a = j / seg * Math.PI * 2, q = r * (ribs ? 1 - depth * (.5 + .5 * Math.cos(a * ribs)) : 1), N = f.normals[i], B = f.binormals[i], x = Math.cos(a) * q, y = Math.sin(a) * q * squash; o.push([p.x + N.x * x + B.x * y, p.y + N.y * x + B.y * y, p.z + N.z * x + B.z * y]); } rings.push(o); } return skin(rings, caps);
}
export const rb = (w, h, d, r = .02, s = 2) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const ball = (r, w = 22, h = 16) => new THREE.SphereGeometry(r, w, h);
export const cyl = (a, b, h, s = 20) => new THREE.CylinderGeometry(a, b, h, s);
// Spun profile. Faces point outwards whichever way the profile was listed; pass inside = true for bowls seen from within.
export const lathe = (pts, s = 28, inside = false) => { let a = 0; for (let i = 1; i < pts.length; i++) a += (pts[i][1] - pts[i - 1][1]) * (pts[i][0] + pts[i - 1][0]); const p = (a < 0) !== inside ? [...pts].reverse() : pts; return new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), s); };

export function add(parent, g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); o.castShadow = o.receiveShadow = true; parent.add(o); return o; }
const plain = (g, mat) => { let q = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'color'].includes(k)) q.deleteAttribute(k); q.applyMatrix4(mat); if (mat.determinant() < 0) { const p = q.attributes; for (const k in p) { const a = p[k].array; for (let i = 0; i < a.length; i += 9) for (let j = 0; j < 3; j++) { const t = a[i + 3 + j]; a[i + 3 + j] = a[i + 6 + j]; a[i + 6 + j] = t; } } } return q; };
// Joins a group's own meshes into one per material. Child groups are left alone so they can still move.
export function bake(group) {
  const by = new Map(); for (const c of [...group.children]) { if (!c.isMesh || c.userData.keep) continue; c.updateMatrix(); if (!by.has(c.material)) by.set(c.material, []); by.get(c.material).push(plain(c.geometry, c.matrix)); group.remove(c); }
  for (const [m, l] of by) { const o = add(group, mergeGeometries(l), m); if (m.transparent) o.castShadow = o.receiveShadow = false; } return group;
}
// Soft dark patch that grounds a vehicle on the road, whatever the sun is doing.
let blobMat; export function contact(w, l) {
  if (!blobMat) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), im = x.createImageData(64, 64); for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) { const u = Math.abs(i / 31.5 - 1), v = Math.abs(j / 31.5 - 1), d = Math.min(1, (u ** 4 + v ** 4) ** .25); im.data[(j * 64 + i) * 4 + 3] = 255 * Math.min(1, (1 - d) * 2.6) ** 1.6; } x.putImageData(im, 0, 0); blobMat = new THREE.MeshBasicMaterial({ color: '#000', map: new THREE.CanvasTexture(c), transparent: true, opacity: .62, depthWrite: false }); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2), blobMat); m.position.y = .045; m.renderOrder = 1; return m;
}
