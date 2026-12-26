// The people and places you visit. In every model +z is forward and +x is left.
import * as THREE from 'three';

const M = (color, rough = .6, metal = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
const mesh = (g, m, p, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; p.add(o); return o; };
const up = new THREE.Vector3(0, 1, 0);
function tube(p, m, a, b, r, r2 = r) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), o = mesh(new THREE.CylinderGeometry(r2, r, d.length(), 10), m, p); o.position.copy(A).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(up, d.normalize()); return o; }
const limb = (p, m, a, b, r) => { const o = tube(p, m, a, b, r, r * .88); for (const q of [a, b]) mesh(new THREE.SphereGeometry(r * (q === a ? 1 : .9), 10, 8), m, p, ...q); return o; };
const S = (r, w = 20, h = 14) => new THREE.SphereGeometry(r, w, h), Cy = (a, b, h, s = 16) => new THREE.CylinderGeometry(a, b, h, s), Bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);

// ---------- people and places ----------
export function makePerson(coat, hat) {
  const g = new THREE.Group(), c = M(coat, .9), skin = M('#c08a64', .8); for (const x of [-.09, .09]) mesh(Cy(.07, .08, .8, 8), M('#3a3f48', .9), g, x, .4, 0);
  mesh(new THREE.CapsuleGeometry(.2, .45, 5, 12), c, g, 0, 1.08, 0); mesh(S(.135), skin, g, 0, 1.62, 0); mesh(Cy(.13, .15, .13, 14), M(hat, .9), g, 0, 1.76, 0); mesh(Cy(.23, .23, .02, 16), M(hat, .9), g, 0, 1.7, 0);
  limb(g, c, [.22, 1.35, 0], [.27, .95, .08], .06); const arm = new THREE.Group(); arm.position.set(-.22, 1.35, 0); g.add(arm); limb(arm, c, [0, 0, 0], [-.1, .42, .08], .06); mesh(S(.06, 10, 8), skin, arm, -.11, .5, .09); g.userData.arm = arm; return g;
}
const wood = '#6d5138';
export function makePlace(kind) {
  const g = new THREE.Group(), m = (c, r = .85, e) => M(c, r, 0, e ? { emissive: e, emissiveIntensity: 1.6 } : {}), B = (w, h, d, c, x = 0, y = 0, z = 0, e) => mesh(Bx(w, h, d), m(c, .85, e), g, x, y + h / 2, z);
  const roof = (w, h, d, c, y, z = 0) => { const s = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [0, h]].map(p => new THREE.Vector2(...p))); return mesh(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), m(c), g, 0, y, z - d / 2); };
  if (kind === 'bees') { B(6, 3, 5, '#e9dfc4', 0); roof(7, 2.2, 6, '#8c4638', 3); B(1.1, 2, .1, wood, 0, 0, 2.52); for (let i = 0; i < 5; i++) { B(.7, .9, .7, ['#e8c15a', '#f1ead6', '#8fb0b8'][i % 3], 5 + (i % 3) * 1.3, 0, 1 + (i > 2 ? 1.6 : 0)); B(.8, .1, .8, '#8a8f92', 5 + (i % 3) * 1.3, .9, 1 + (i > 2 ? 1.6 : 0)); } }
  if (kind === 'cabin') { B(6, 2.7, 5, '#6b4b33'); roof(7.4, 2.6, 6.2, '#39453d', 2.7); B(1, 2, .1, '#3a2a1f', 0, 0, 2.52); for (const x of [-1.9, 1.9]) B(1, .9, .12, '#ffd48a', x, 1.1, 2.5, 0, '#ffab4a'); mesh(Cy(1.2, 1.2, 9), m('#6b4b33'), g, 9, 4.5, -3).scale.set(.12, 1, .12); B(2.6, 2, 2.6, '#7a573b', 9, 9, -3); }
  if (kind === 'hut') { B(5, 2.6, 4.4, '#8a5a3c'); roof(7, 3.4, 5.6, '#eef3f8', 2.2); B(1, 2, .1, '#b8463a', 0, 0, 2.22); B(1, .9, .12, '#ffd48a', 1.7, 1, 2.2, '#ffab4a'); mesh(Cy(.05, .05, 6), m('#ddd'), g, -4, 3, 0); B(1.3, .7, .03, '#b8463a', -3.3, 5.1, 0); }
  if (kind === 'tea') { B(6, 2.6, 5, '#efe5d0'); const r = mesh(new THREE.ConeGeometry(5.8, 2, 4), m('#4d5a5e'), g, 0, 3.6, 0, 0, Math.PI / 4); r.scale.set(1, 1, .85); for (const x of [-2.6, 2.6]) mesh(S(.32), m('#e2543f', .8, '#d8402a'), g, x, 2.1, 2.9); for (const x of [-1.9, 1.9]) mesh(Cy(.16, .2, 4.6), m('#c23b2a'), g, x + 7, 2.3, 4); B(5.6, .3, .4, '#c23b2a', 7, 4.4, 4); B(4.4, .22, .3, '#c23b2a', 7, 3.6, 4); }
  if (kind === 'scope') { mesh(new THREE.ConeGeometry(2.4, 2.6, 4), m('#d9b98c'), g, 0, 1.3, 0, 0, Math.PI / 4); mesh(Cy(.2, .28, 2.4, 14), m('#c7a04c', .35), g, 4.5, 2, 1, -.7, .4); for (let i = 0; i < 3; i++) { const a = i * 2.1; tube(g, m(wood), [4.5, 1.9, 1], [4.5 + Math.cos(a) * .9, 0, 1 + Math.sin(a) * .9], .04); } mesh(S(.25), m('#ff9a45', 1, '#ff6a1c'), g, 2.2, .15, 3); }
  if (kind === 'light') { mesh(Cy(1.7, 2.6, 15, 20), m('#f3efe4'), g, 0, 7.5, 0); for (const y of [3.5, 9]) mesh(Cy(2.42 - y * .055, 2.55 - y * .055, 2.4, 20), m('#b8463a'), g, 0, y, 0); mesh(Cy(1.9, 1.9, .3, 20), m('#333'), g, 0, 15, 0); mesh(Cy(1.0, 1.0, 1.8, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.2, 1.1) }), g, 0, 16, 0); mesh(new THREE.ConeGeometry(1.6, 1.3, 20), m('#b8463a'), g, 0, 17.5, 0); B(4, 2.6, 3.4, '#efe9da', 5, 0, 0); }
  if (kind === 'bakery') { B(9, 6, 7, '#5a4a48'); B(7.4, 2.1, .12, '#ffcf87', 0, .7, 3.52, '#ff9d3c'); B(8.4, .18, 1.7, '#b8463a', 0, 3.1, 4.2); const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const x = cv.getContext('2d'); x.font = '700 92px Overpass Variable, sans-serif'; x.fillStyle = '#ffd9a0'; x.textAlign = 'center'; x.fillText('Night Oven', 256, 94); const t = new THREE.CanvasTexture(cv); const s = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.6), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(1.8, 1.5, 1.2), transparent: true })); s.position.set(0, 4.5, 3.56); g.add(s); }
  return g;
}
