// Terrain, road surface, grass, trees, buildings. Everything streams in around the rider.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeTrees } from './trees.js';
import { BIOMES, LENGTH, TAU, heightAt, colorAt, locate, roadAt, halfWidth, mixAt, noise, rng, clamp, lerp, smooth, mod, biomeMix } from './world.js';

const C = h => new THREE.Color(h);
export function paint(g, color, vary = 0) {
  g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const n = g.attributes.position.count, a = new Float32Array(n * 3), c = C(color);
  for (let i = 0; i < n; i += 3) { const v = 1 + (noise(i * 1.7, n) - .5) * vary; for (let k = 0; k < 3; k++) a.set([c.r * v, c.g * v, c.b * v], (i + k) * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.computeVertexNormals(); return g;
}
const at = (g, x, y, z, rx = 0, ry = 0, rz = 0) => g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
const cone = (r, h, y, s = 7) => new THREE.ConeGeometry(r, h, s).translate(0, y + h / 2, 0);
const cyl = (a, b, h, y = 0, s = 6) => new THREE.CylinderGeometry(a, b, h, s).translate(0, y + h / 2, 0);
const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
function blob(r, x, y, z, seed = 1, sq = .8) { const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = .82 + .36 * noise(p.getX(i) * 2.1 / r + seed * 7, p.getY(i) * 2.1 / r + p.getZ(i) * 1.3 / r); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * sq, p.getZ(i) * k); } return g.translate(x, y, z); }

function windowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), R = rng(9); x.fillStyle = '#000'; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if (R() < .42) { x.fillStyle = ['#ffcf87', '#ffe2b0', '#9fc4ff', '#ffb566'][R() * 4 | 0]; x.globalAlpha = .35 + R() * .65; x.fillRect(i * 16 + 4, j * 16 + 3, 9, 9); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
function tower(w, h, d) { const g = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), u = g.attributes.uv; for (let i = 0; i < u.count; i++) { const f = i >> 2; if (f === 2 || f === 3) u.setXY(i, 0, 0); else u.setXY(i, u.getX(i) * Math.round((f < 2 ? d : w) / 3.4) / 8, u.getY(i) * Math.round(h / 3.6) / 8); } return g; }

export function makeProps(time) {
  const solid = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const bld = new THREE.MeshStandardMaterial({ color: '#4a4f5c', roughness: .8, emissive: '#ffffff', emissiveMap: windowTexture(), emissiveIntensity: 1.5 });
  const T = (...g) => ({ geo: mergeGeometries(g), mat: solid });
  return {
    ...makeTrees(time),
    rock: T(paint(blob(1, 0, .25, 0, 8, .7), '#8c8478', .3), paint(blob(.6, .9, .1, .4, 9, .8), '#7d766c', .3)),
    redrock: T(paint(blob(1, 0, .25, 0, 8, .9), '#a65a38', .3), paint(blob(.6, .9, .1, .4, 9, .8), '#94492c', .3)),
    house: T(paint(box(7, 3.4, 9), '#e6dcc6'), paint(at(new THREE.CylinderGeometry(4.6, 4.6, 9.8, 3), 0, 0, 0, -Math.PI / 2, 0, 0).scale(1.08, .6, 1).translate(0, 4.75, 0), '#8c4638', .1), paint(box(1.1, 2.2, .1, 0, 0, 4.55), '#5b4030'), paint(box(1.2, 1.1, .1, 2.2, 1.3, 4.55), '#ffdf9a'), paint(box(1.2, 1.1, .1, -2.2, 1.3, 4.55), '#ffdf9a')),
    towerA: { geo: tower(17, 24, 15), mat: bld }, towerB: { geo: tower(20, 52, 20), mat: bld }, towerC: { geo: tower(24, 96, 22), mat: bld },
  };
}
// [prop, tries per chunk, min scale, max scale, extra pull towards the road]
const FLORA = [
  [['tree', 9, .9, 1.7], ['bush', 26, .6, 1.4], ['rock', 9, .7, 3.4], ['house', .5, 1, 1.2]],
  [['pine', 210, .8, 1.9], ['bush', 26, .6, 1.3], ['rock', 12, .6, 2.4]],
  [['snowpine', 60, .7, 1.5], ['rock', 16, .8, 3.6]],
  [['cherry', 46, .9, 1.7], ['tree', 12, .8, 1.5], ['bush', 24, .6, 1.2], ['house', 1.2, .9, 1.1], ['rock', 6, .5, 1.6]],
  [['cactus', 17, .7, 1.6], ['redrock', 26, .7, 4.2], ['bush', 16, .5, .9]],
  [['tree', 12, .8, 1.4], ['bush', 34, .6, 1.4], ['rock', 14, .7, 2.8], ['house', .8, .9, 1.1]],
  [['towerA', 11, 1, 1], ['towerB', 6, 1, 1], ['towerC', 3, 1, 1], ['tree', 14, .7, 1]],
];

// ---------- terrain ----------
export const clearings = []; // keep trees and rocks off the places you visit
const CH = 256;
export class Terrain {
  constructor(scene) {
    this.scene = scene; this.map = new Map(); this.out = [0, 0, 0];
    this.mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.focus = { value: new THREE.Vector3() };
    this.farMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.farMat.onBeforeCompile = s => {
      s.uniforms.uFocus = this.focus;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform vec3 uFocus;').replace('#include <clipping_planes_fragment>', 'if(max(abs(vW.x-uFocus.x),abs(vW.z-uFocus.z))<960.)discard;');
    };
    this.index = {};
    const far = new THREE.Mesh(this.build(-6500, -6500, 13000, 170, 14, 0), this.farMat); far.frustumCulled = false; scene.add(far);
  }
  build(ox, oz, size, n, sink = 0, skirt = 10) {
    const st = size / n, w = n + 3, H = new Float32Array(w * w), Ls = [];
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const x = ox + (i - 1) * st, z = oz + (j - 1) * st, L = locate(x, z); Ls.push(L); H[j * w + i] = heightAt(x, z, L); }
    const m = skirt ? n + 3 : n + 1, pos = new Float32Array(m * m * 3), nor = new Float32Array(m * m * 3), col = new Float32Array(m * m * 3);
    let k = 0;
    for (let j = 0; j < m; j++) for (let i = 0; i < m; i++, k += 3) {
      const a = skirt ? clamp(i, 1, n + 1) : i + 1, b = skirt ? clamp(j, 1, n + 1) : j + 1, q = b * w + a, h = H[q], sk = skirt && (a !== i || b !== j);
      const nx = H[q - 1] - H[q + 1], nz = H[q - w] - H[q + w], l = 1 / Math.hypot(nx, 2 * st, nz), x = ox + (a - 1) * st, z = oz + (b - 1) * st;
      pos[k] = x; pos[k + 1] = h - sink - (sk ? skirt : 0); pos[k + 2] = z; nor[k] = nx * l; nor[k + 1] = 2 * st * l; nor[k + 2] = nz * l;
      colorAt(x, z, h, Math.hypot(nx, nz) / (2 * st), Ls[q], this.out); col.set(this.out, k);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (!this.index[m]) { const id = []; for (let j = 0; j < m - 1; j++) for (let i = 0; i < m - 1; i++) { const a = j * m + i; id.push(a, a + m, a + 1, a + 1, a + m, a + m + 1); } this.index[m] = new THREE.BufferAttribute(new Uint32Array(id), 1); }
    g.setIndex(this.index[m]); return g;
  }
  update(x, z, budget) {
    const cx = Math.floor(x / CH), cz = Math.floor(z / CH), R = 4, want = [];
    this.focus.value.set((cx + .5) * CH, 0, (cz + .5) * CH);
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
      const d = Math.max(Math.abs(i), Math.abs(j)), n = d <= 1 ? 32 : 16, k = (cx + i) + ',' + (cz + j), e = this.map.get(k);
      if (!e || e.n < n) want.push([d, k, cx + i, cz + j, n]);
    }
    want.sort((a, b) => a[0] - b[0]);
    for (const [, k, i, j, n] of want.slice(0, budget)) {
      const old = this.map.get(k), g = this.build(i * CH, j * CH, CH, n);
      if (old) { old.mesh.geometry.dispose(); old.mesh.geometry = g; old.n = n; }
      else { const mesh = new THREE.Mesh(g, this.mat); mesh.receiveShadow = true; this.scene.add(mesh); this.map.set(k, { mesh, n, i, j }); }
    }
    for (const [k, e] of this.map) if (Math.max(Math.abs(e.i - cx), Math.abs(e.j - cz)) > R + 1) { this.scene.remove(e.mesh); e.mesh.geometry.dispose(); this.map.delete(k); }
    return want.length;
  }
}

// ---------- trees, rocks, houses, towers ----------
const PC = 192, tintC = new THREE.Color();
export class Flora {
  constructor(scene, props) { this.scene = scene; this.props = props; this.map = new Map(); this.m = new THREE.Object3D(); }
  fill(ci, cj) {
    const R = rng(ci * 7919 ^ cj * 104729), lists = {}, group = new THREE.Group(), o = this.m, x0 = ci * PC, z0 = cj * PC;
    const L0 = locate(x0 + PC / 2, z0 + PC / 2), near = Math.abs(L0.d) < 900;
    const [bi] = mixAt(x0 + PC / 2, z0 + PC / 2, L0.t); const mixed = new Set([bi]);
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const x = x0 + a * PC, z = z0 + b * PC; mixed.add(mixAt(x, z, locate(x, z).t)[0]); }
    for (const b of mixed) for (const [name, count, s0, s1] of FLORA[b]) {
      const isT = name.startsWith('tower'), n = Math.floor(count * (near ? 1 : .45) + R());
      for (let k = 0; k < n; k++) {
        const x = x0 + R() * PC, z = z0 + R() * PC, L = locate(x, z), rot = R() * TAU, sc = lerp(s0, s1, R() ** 1.6), pick = R(), a = Math.abs(L.d);
        const [i, j, w] = mixAt(x, z, L.t); if ((pick < w ? i : j) !== b) continue;
        const hw = halfWidth(L.foot), big = sc > 2.2 ? 4 : 0;
        if (a < hw + (isT ? 24 : name === 'house' ? 26 : name === 'bush' ? 4.5 : 8 + big)) continue;
        if (isT && (a > 420 || L.d > 190)) continue;
        if (name === 'towerC' && a < 60) continue;
        if ((name === 'tree' || name === 'cherry' || name === 'pine') && noise(x / 60, z / 60) < (b === 1 ? .25 : .4) && a > 30) continue;
        if (clearings.some(c => Math.hypot(c.x - x, c.z - z) < c.r)) continue;
        const h = heightAt(x, z, L); if (h < 3) continue;
        const sl = Math.hypot(heightAt(x + 3, z) - h, heightAt(x, z + 3) - h) / 3; if (sl > (name.includes('rock') ? 1.2 : name === 'house' || isT ? .22 : .75)) continue;
        o.position.set(x, h - .15 * sc - (isT ? 2 : name === 'house' ? .5 : 0), z);
        o.rotation.set(0, isT || name === 'house' ? L.t * -1 + Math.round(rot / TAU * 4) * Math.PI / 2 : rot, 0); o.scale.set(sc, sc * (isT ? 1 : lerp(.85, 1.15, R())), sc); o.updateMatrix();
        (lists[name] ||= []).push(o.matrix.clone());
      }
    }
    for (const name in lists) {
      const P = this.props[name], im = new THREE.InstancedMesh(P.geo, P.mat, lists[name].length); lists[name].forEach((m, i) => im.setMatrixAt(i, m));
      if (P.tint) for (let i = 0; i < lists[name].length; i++) { const v = R(); im.setColorAt(i, tintC.setRGB(.84 + v * .3, .86 + R() * .24, .84 + (1 - v) * .22)); }
      if (P.far) { im.userData.P = P; im.geometry = P.far; im.material = P.farMat; }
      im.castShadow = true; im.receiveShadow = name === 'house'; im.computeBoundingSphere(); group.add(im);
    }
    return group;
  }
  update(x, z, budget) {
    const cx = Math.floor(x / PC), cz = Math.floor(z / PC), R = 5, want = [];
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) if (i * i + j * j <= R * R + 1 && !this.map.has((cx + i) + ',' + (cz + j))) want.push([i * i + j * j, cx + i, cz + j]);
    want.sort((a, b) => a[0] - b[0]);
    for (const [, i, j] of want.slice(0, budget)) { const g = this.fill(i, j); g.userData = { i, j }; this.scene.add(g); this.map.set(i + ',' + j, g); }
    // full detail close by, light versions further out
    for (const g of this.map.values()) { const d = Math.max(Math.abs((g.userData.i + .5) * PC - x), Math.abs((g.userData.j + .5) * PC - z)) - PC / 2, near = d < (g.userData.near ? 66 : 50); if (near !== !!g.userData.near) { g.userData.near = near; for (const m of g.children) if (m.userData.P) { m.geometry = near ? m.userData.P.geo : m.userData.P.far; m.material = near ? m.userData.P.mat : m.userData.P.farMat; } } }
    for (const [k, g] of this.map) if (Math.hypot(g.userData.i - cx, g.userData.j - cz) > R + 1.6) { this.scene.remove(g); g.children.forEach(c => c.dispose()); this.map.delete(k); }
    return want.length;
  }
}

// ---------- grass ----------
const GC = 24;
export class Grass {
  constructor(scene, time) {
    this.scene = scene; this.cells = new Map(); this.free = []; this.max = 760; this.radius = 5;
    const p = [], c = [], R = rng(4);
    for (let b = 0; b < 8; b++) { const a = R() * TAU, r = R() * .75, x = Math.cos(a) * r, z = Math.sin(a) * r, t = R() * TAU, w = .035 + R() * .03, h = .6 + R() * .5, lx = (R() - .5) * .5, lz = (R() - .5) * .5, dx = Math.cos(t) * w, dz = Math.sin(t) * w;
      p.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x + lx, h, z + lz); const v = .85 + R() * .3; c.push(.42 * v, .42 * v, .4 * v, .42 * v, .42 * v, .4 * v, 1.25 * v, 1.25 * v, 1.2 * v); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); this.geo = g;
    this.mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    this.mat.onBeforeCompile = s => {
      s.uniforms.uT = time;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>
        vec2 wp=instanceMatrix[3].xz; float gust=sin(uT*1.3+wp.x*.045+wp.y*.03)*.5+sin(uT*2.7+wp.x*.16-wp.y*.11)*.22; float k=position.y*position.y;
        transformed.x+=k*(gust*.28+.12); transformed.z+=k*gust*.16;`);
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);');
    };
    this.o = new THREE.Object3D(); this.col = new THREE.Color(); this.pal = BIOMES.map(b => b.grass.map(C));
  }
  fill(mesh, ci, cj) {
    const x0 = ci * GC, z0 = cj * GC, H = [], S = GC / 3, R = rng(ci * 92821 ^ cj * 68917), o = this.o; let n = 0;
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) H.push(heightAt(x0 + i * S, z0 + j * S));
    const L0 = locate(x0 + 12, z0 + 12); 
    if (Math.abs(L0.d) < 4000) for (let k = 0; k < this.max; k++) {
      const x = R() * GC, z = R() * GC, wx = x0 + x, wz = z0 + z, L = locate(wx, wz), a = Math.abs(L.d), hw = halfWidth(L.foot), pick = R(), q = R(), s = R();
      if (a < hw + 2.3 + noise(wx / 5, wz / 5) * 1.6) continue;
      const [i, j, w] = mixAt(wx, wz, L.t), b = pick < w ? i : j, B = BIOMES[b]; if (q > B.grassD * (.45 + noise(wx / 17, wz / 17))) continue;
      const fx = x / S, fz = z / S, ix = Math.min(2, fx | 0), iz = Math.min(2, fz | 0), u = fx - ix, v = fz - iz, e = iz * 4 + ix;
      const y = lerp(lerp(H[e], H[e + 1], u), lerp(H[e + 4], H[e + 5], u), v); if (y < 2) continue;
      const g = B.grassH * (.65 + s * .6) * smooth(hw + .2, hw + 5.5, a);
      o.position.set(wx, y - .04, wz); o.rotation.y = s * 40; o.scale.set(1 + s * .5, g, 1 + s * .5); o.updateMatrix(); mesh.setMatrixAt(n, o.matrix);
      const P = this.pal[b]; this.col.copy(P[0]).lerp(P[1], noise(wx / 23, wz / 23)).multiplyScalar(.85 + s * .3); mesh.setColorAt(n, this.col); n++;
    }
    mesh.count = n; mesh.visible = n > 0; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(x0 + 12, (H[0] + H[15]) / 2, z0 + 12), 22);
  }
  update(x, z, budget) {
    const cx = Math.floor(x / GC), cz = Math.floor(z / GC), R = this.radius, want = [];
    for (const [k, c] of this.cells) if (Math.hypot(c.i - cx, c.j - cz) > R + 1.5) { c.mesh.visible = false; this.free.push(c.mesh); this.cells.delete(k); }
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) if (i * i + j * j <= R * R + 2 && !this.cells.has((cx + i) + ',' + (cz + j))) want.push([i * i + j * j, cx + i, cz + j]);
    want.sort((a, b) => a[0] - b[0]);
    for (const [, i, j] of want.slice(0, budget)) {
      let mesh = this.free.pop(); if (!mesh) { mesh = new THREE.InstancedMesh(this.geo, this.mat, this.max); mesh.receiveShadow = true; this.scene.add(mesh); }
      this.fill(mesh, i, j); this.cells.set(i + ',' + j, { mesh, i, j });
    }
    return want.length;
  }
}

// ---------- road ----------
const NR = Math.round(LENGTH / 200), RL = LENGTH / NR;
export function glowTexture(kind) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d');
  if (kind === 'round') { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.height = 64; x.fillStyle = g; x.fillRect(0, 0, 64, 64); }
  else { const im = x.createImageData(64, 128); for (let j = 0; j < 128; j++) for (let i = 0; i < 64; i++) { const u = Math.abs(i / 31.5 - 1), v = j / 127, a = Math.exp(-u * u * 7) * Math.sin(v * Math.PI) ** 1.5 * (.75 + .25 * noise(i / 3, j / 2)) * smooth(1, .7, u); const k = (j * 64 + i) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = 255; im.data[k + 3] = a * 255; } x.putImageData(im, 0, 0); }
  return new THREE.CanvasTexture(c);
}
export class Road {
  constructor(scene, uni) {
    this.scene = scene; this.map = new Map(); this.uni = uni;
    this.mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .9 });
    this.mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uWet: uni.wet, uSnow: uni.snow });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aRoad;varying vec3 vR;varying vec2 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=aRoad;vP=position.xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vR;varying vec2 vP;uniform float uWet,uSnow;
        float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
        float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
        float ln(float d,float w){float a=fwidth(d);return 1.-smoothstep(w-a,w+a,abs(d));}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        float lat=vR.x,hw=vR.z,al=abs(lat); float gr=n2(vP*9.)*.5+n2(vP*2.)*.5, big=n2(vP*.16);
        vec3 tar=mix(vec3(.060,.063,.070),vec3(.105,.104,.105),gr*.6+big*.4);
        float lane=hw>6.?mod(al,4.2)-2.1:al-2.1; tar*=1.-.22*exp(-pow(abs(abs(lane)-.75)*3.,2.));
        vec3 dirt=mix(vec3(.20,.135,.075),vec3(.33,.235,.13),gr); dirt=mix(dirt,vec3(.78,.83,.9),uSnow*.85); dirt=mix(dirt,vec3(.07,.075,.08),uWet);
        float e=hw+.5+(n2(vP*.9)-.5)*.5; vec3 c=mix(tar,dirt,smoothstep(e-.08,e+.12,al));
        float wear=.55+.45*n2(vP*5.); float two=step(6.,hw);
        float dash=step(fract(vR.y/12.),.36);
        c=mix(c,vec3(.75),ln(al-hw+.3,.075)*wear);
        c=mix(c,vec3(.75),(1.-two)*ln(lat,.07)*dash*wear);
        c=mix(c,vec3(.72,.47,.07),two*ln(al-.16,.07)*wear);
        c=mix(c,vec3(.75),two*ln(al-4.2,.07)*dash*wear);
        diffuseColor.rgb=c; float pud=uWet*(.55+.45*smoothstep(.35,.65,n2(vP*.35)))*(1.-smoothstep(hw,hw+1.,al));`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.93,.16,pud);')
        .replace('#include <opaque_fragment>', `float fr=pow(1.-max(dot(normalize(vViewPosition),normal),0.),4.); outgoingLight=mix(outgoingLight,uRefl*(.8+.4*n2(vec2(vP.x*.5,vP.y*.5))),pud*fr*.75);\n#include <opaque_fragment>`)
        .replace('uniform float uWet,uSnow;', 'uniform float uWet,uSnow;uniform vec3 uRefl;');
      s.uniforms.uRefl = uni.refl;
    };
    const std = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    this.lampOn = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.3, 1.3) });
    this.pool = new THREE.MeshBasicMaterial({ map: glowTexture('round'), color: '#ffc48a', transparent: true, opacity: .13, blending: THREE.AdditiveBlending, depthWrite: false });
    this.streak = new THREE.MeshBasicMaterial({ map: glowTexture('streak'), color: '#ffd09a', transparent: true, opacity: .36, blending: THREE.AdditiveBlending, depthWrite: false });
    this.g = {
      lamp: [mergeGeometries([paint(cyl(.07, .13, 8.4), '#3d4550'), paint(box(3.1, .1, .12, -1.5, 8.3, 0), '#3d4550'), paint(box(.9, .14, .34, -2.9, 8.22, 0), '#3d4550')]), std],
      bulb: [box(.75, .05, .26, -2.9, 8.15, 0), this.lampOn],
      pool: [new THREE.PlaneGeometry(17, 24).rotateX(-Math.PI / 2).translate(-3.6, .07, 0), this.pool],
      streak: [new THREE.PlaneGeometry(1.5, 17).rotateX(-Math.PI / 2).translate(-3.2, .09, 0), this.streak],
      pole: [mergeGeometries([paint(cyl(.1, .15, 8), '#6b5440'), paint(box(2.2, .14, .14, 0, 7.2, 0), '#6b5440'), paint(cyl(.05, .05, .2, 7.35), '#c9d6d2'), paint(cyl(.05, .05, .2, 7.35).translate(.95, 0, 0), '#c9d6d2'), paint(cyl(.05, .05, .2, 7.35).translate(-.95, 0, 0), '#c9d6d2')]), std],
      rail: [mergeGeometries([paint(box(.06, .32, 8, 0, .5, 0), '#b9c0c4'), paint(box(.12, .8, .12, .08, 0, 0), '#7d8487')]), std],
      post: [mergeGeometries([paint(box(.12, .95, .12), '#e9e6dc'), paint(box(.13, .16, .13, 0, .68, 0), '#b8463a')]), std],
    };
  }
  build(idx) {
    const s0 = idx * RL, n = 34, G = new THREE.Group(), pos = [], nor = [], rd = [], id = [];
    for (let i = 0; i <= n; i++) {
      const s = s0 + RL * i / n, c = roadAt(s), hw = c.hw, a = roadAt(s - 2).y, b = roadAt(s + 2).y, gr = (b - a) / 4, l = Math.hypot(gr, 1);
      const lat = [-hw - 5.5, -hw - 1.4, -hw - .2, 0, hw + .2, hw + 1.4, hw + 5.5], dy = [-1.5, -.16, 0, .05, 0, -.16, -1.5], ns = [-.32, -.1, -.02, 0, .02, .1, .32];
      for (let k = 0; k < 7; k++) { pos.push(c.x - c.tz * lat[k], c.y + dy[k], c.z + c.tx * lat[k]); nor.push(-c.tx * gr / l - c.tz * ns[k], 1 / l, -c.tz * gr / l + c.tx * ns[k]); rd.push(lat[k], s, hw); }
      if (i < n) for (let k = 0; k < 6; k++) { const q = i * 7 + k; id.push(q, q + 1, q + 7, q + 1, q + 8, q + 7); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aRoad', new THREE.Float32BufferAttribute(rd, 3)); g.setIndex(id);
    const m = new THREE.Mesh(g, this.mat); m.receiveShadow = true; G.add(m);
    const L = {}, o = new THREE.Object3D(); o.rotation.order = 'YXZ';
    const put = (n, s, lat, flip, dy = 0, tilt = false) => { const c = roadAt(s, lat); o.position.set(c.x, c.y + dy, c.z); const gr = (roadAt(s + 2).y - roadAt(s - 2).y) / 4; o.rotation.set(tilt ? (flip ? 1 : -1) * Math.atan(gr) : 0, c.h + (flip ? Math.PI : 0), 0); o.updateMatrix(); (L[n] ||= []).push(o.matrix.clone()); };
    // local +x is the LEFT of travel, so an un-flipped lamp on the left reaches its arm (-x) back over the road
    for (let d = 0; d < 5; d++) {
      const s = s0 + (d + .5) * RL / 5, c = roadAt(s), [b] = biomeMix(c.t / TAU * 7);
      if (b === 6) for (const side of [-1, 1]) { const ss = s + (side > 0 ? 0 : RL / 10); for (const n of ['lamp', 'bulb', 'pool', 'streak']) put(n, ss, side * (c.hw + 1.2), side > 0, 0, n !== 'lamp' && n !== 'bulb'); }
      if ((b === 0 || b === 4) && d % 2 === 0) put('pole', s, -(c.hw + 7.5), false, -.6);
      if (b === 1 || b === 3) { put('post', s, c.hw + 1.3, false, -.2); put('post', s, -c.hw - 1.3, false, -.2); }
    }
    for (let d = 0; d < 25; d++) { const s = s0 + (d + .5) * RL / 25, c = roadAt(s), [b] = biomeMix(c.t / TAU * 7); if (b === 5 || b === 2) put('rail', s, -(c.hw + 1.5), false, -.2, true); }
    for (const n in L) { const im = new THREE.InstancedMesh(this.g[n][0], this.g[n][1], L[n].length); L[n].forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = !['pool', 'streak', 'bulb'].includes(n); im.computeBoundingSphere(); if (n === 'pool' || n === 'streak') im.renderOrder = 2; G.add(im); }
    return G;
  }
  update(s, budget) {
    const c = Math.floor(s / RL), keep = new Set(); let left = 0;
    for (const d of [0, 1, -1, 2, 3, -2, 4, 5, 6, 7, -3, 8]) { const i = mod(c + d, NR); keep.add(i); if (!this.map.has(i)) { if (budget-- > 0) { const g = this.build(i); this.map.set(i, g); this.scene.add(g); } else left++; } }
    for (const [i, g] of this.map) if (!keep.has(i)) { this.scene.remove(g); g.children[0].geometry.dispose(); g.children.slice(1).forEach(c => c.dispose()); this.map.delete(i); }
    return left;
  }
}
