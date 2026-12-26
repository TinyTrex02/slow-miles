// Cars, hatchbacks, vans and lorries. +z is forward, +x is left.
import * as THREE from 'three';
import { M, contact, loft, spline, sweep, rb, ball, cyl, lathe, add, bake, skin, ring } from './shapes.js';
import { glowTexture } from './scenery.js';
const PI = Math.PI;
const glass = M('#10171d', .06, .5), rubber = M('#17181a', .9, 0, { env: .2 }), trim = M('#1d2023', .6, .1), chrome = M('#cfd3d7', .16, 1), alloy = M('#83888d', .32, .85), seam = M('#0b0c0d', .9, 0, { env: .2 }), plate = M('#ece8da', .5), canvasM = M('#cfc8b4', .82), steel = M('#4b5056', .5, .6);
const headM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.6, 1.35) }), tailM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, .06, .04) }), amber = M('#d9822b', .25);
export const streakM = new THREE.MeshBasicMaterial({ map: glowTexture('streak'), color: '#ff2a18', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
export const streakW = streakM.clone(); streakW.color.set('#ffe6bb');

const wheelCache = {};
function wheel(r, w, big) {
  const key = r + '|' + w; if (wheelCache[key]) return wheelCache[key].clone(); const g = new THREE.Group(), R = r * .66, h = w / 2;
  add(g, lathe([[R, -h * .9], [R + .02, -h], [r - .035, -h], [r - .008, -h * .8], [r, -h * .5], [r, h * .5], [r - .008, h * .8], [r - .035, h], [R + .02, h], [R, h * .9]], 40).rotateZ(-PI / 2), rubber);
  add(g, lathe([[R * .3, h * .1], [R * .9, h * .1], [R * .93, h * .8], [R, h * .92]], 36, true).rotateZ(-PI / 2), big ? steel : alloy); add(g, cyl(R * .92, R * .92, .02, 32).rotateZ(PI / 2), seam, h * .02);
  if (big) { add(g, lathe([[0, h * .9], [R * .3, h * .85], [R * .36, h * .2], [R * .9, h * .1]], 28).rotateZ(-PI / 2), steel); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; add(g, cyl(.02, .02, .03, 6).rotateZ(PI / 2), chrome, h * .35, Math.cos(a) * R * .55, Math.sin(a) * R * .55); } }
  else { for (let i = 0; i < 5; i++) for (const o of [-.13, .13]) { const a = i / 5 * PI * 2, c = (q, k) => [h * k, Math.cos(q) * R, Math.sin(q) * R]; const e = c(a + o, .62); add(g, sweep([[h * .7, Math.cos(a) * R * .16, Math.sin(a) * R * .16], [h * .72, e[1] * .55, e[2] * .55], [e[0], e[1] * .96, e[2] * .96]], [.05, .038, .046], { seg: 8, steps: 6, squash: .75 }), alloy); } add(g, lathe([[0, .02], [R * .2, .015], [R * .27, -.02]], 20).rotateZ(-PI / 2), alloy, h * .72); }
  wheelCache[key] = bake(g); return g.clone();
}
// Thin shell sitting just proud of a body's roofline between two stations: windscreens, painted roofs.
const shell = (st, z0, z1, n, half, up, drop) => { const rows = spline(st, 80), at = z => { let i = 1; while (i < 80 && rows[i][0] < z) i++; const a = rows[i - 1], b = rows[i], t = (z - a[0]) / (b[0] - a[0] || 1); return a.map((v, q) => v + (b[q] - v) * t); }; const rs = []; for (let i = 0; i <= n; i++) { const r = at(z0 + (z1 - z0) * i / n); rs.push(ring(r[0], half(r, i / n), r[3] - drop, r[3] + up, .03, 1, 4)); } return skin(rs); };

export function makeVehicle(kind, color, variant = 0) {
  const g = new THREE.Group(), paint = M(color, .3, .3, { clearcoat: 1, clearcoatRoughness: .06 }); let len, w, r, wz, wx;
  const arch = (x, z, rad) => { const s = Math.sign(x); add(g, new THREE.CircleGeometry(rad, 28, -.22, PI + .44).rotateY(s * PI / 2), seam, x, r, z); add(g, sweep(Array.from({ length: 13 }, (_, i) => { const a = -.15 + i / 12 * (PI + .3); return [x, r + Math.sin(a) * rad, z + Math.cos(a) * rad]; }), .014, { seg: 6, steps: 26 }), kind === 'car' && !variant ? paint : trim); };
  const mirror = (x, y, z) => { const s = Math.sign(x); add(g, loft([[-.05, .07, -.05, .05, .04], [.0, .09, -.06, .06, .05], [.07, .05, -.035, .035, .03]], 8, 4), paint, x + s * .1, y, z); add(g, sweep([[x, y - .06, z - .01], [x + s * .06, y - .03, z]], .018, { seg: 6 }), trim); add(g, rb(.13, .085, .006, .003), glass, x + s * .1, y, z - .055); };
  if (kind === 'car') {
    const H = variant === 1; len = H ? 4.15 : 4.5; w = 1.82; r = .33; const f = len / 2, b = -f; wz = [f - .82, b + (H ? .7 : .92)]; wx = .8;
    const top = H ? 1.02 : .985;
    add(g, loft([[b, .7, .42, .84, .1, .96], [b + .07, .82, .33, H ? 1.0 : .93, .13, .95], [b + .5, .885, .25, top, .15, .94], [b + 1.4, .9, .235, top - .01, .15, .94], [.55, .9, .235, .965, .15, .94], [f - 1.05, .895, .24, .925, .16, .92], [f - .5, .87, .26, .845, .17, .88], [f - .12, .8, .33, .755, .15, .86], [f, .66, .43, .67, .09, .9]], 44, 6), paint);
    const gh = H ? [[b + .1, .66, .92, .97, .03, .86], [b + .28, .74, .9, 1.26, .1, .82], [b + .6, .765, .9, 1.45, .12, .79], [-.45, .77, .9, 1.5, .12, .78], [.15, .77, .9, 1.475, .12, .78], [.62, .765, .9, 1.25, .1, .82], [1.06, .73, .88, .93, .02, .9]] : [[b + .5, .7, .9, .96, .03, .86], [b + .85, .75, .9, 1.2, .1, .82], [b + 1.25, .765, .9, 1.39, .12, .78], [-.4, .77, .9, 1.435, .12, .77], [.12, .77, .9, 1.415, .12, .77], [.6, .765, .9, 1.2, .1, .82], [1.08, .72, .88, .92, .02, .9]];
    add(g, loft(gh, 36, 6), glass); add(g, shell(gh, H ? b + .52 : b + 1.2, .2, 14, q => q[1] * q[5] * 1.005, .012, .055), paint);
    for (const s of [-1, 1]) {
      const px = (y, k = 1) => s * (.775 - (y - .9) * .31) * k; const A = H ? 1.45 : 1.385;
      add(g, sweep([[px(.93), .93, 1.0], [px(1.2), 1.2, .59], [px(A), A, .17]], .024, { seg: 8 }), paint); add(g, sweep(H ? [[px(.96), .96, b + .16], [px(1.25), 1.25, b + .31], [px(1.42), 1.42, b + .58]] : [[px(.95), .95, b + .56], [px(1.17), 1.17, b + .84], [px(1.35), 1.35, b + 1.2]], H ? .06 : .045, { seg: 8 }), paint); add(g, sweep([[px(A), A + .01, .17], [px(A + .03), A + .025, -.4], [px(A), A, H ? b + .58 : b + 1.2]], .022, { seg: 8 }), paint);
      for (const z of H ? [-.32, -1.1] : [-.3, -1.02]) add(g, sweep([[px(.95), .95, z], [px(1.4), 1.4, z + (z < -.9 ? .1 : .02)]], z < -.9 ? .02 : .028, { seg: 6 }), trim);
      add(g, sweep([[s * .84, .972, b + .55], [s * .845, .972, -.3], [s * .83, .955, .95]], .009, { seg: 5, steps: 16 }), H ? trim : chrome);
      for (const z of [.72, -.32, H ? -1.12 : -1.1]) add(g, rb(.006, z === .72 ? .52 : .6, .009, .002, 1), seam, s * .897, .62, z); add(g, rb(.006, .008, 1.84, .002, 1), seam, s * .899, .335, -.2); for (const z of [-.18, -.95]) add(g, rb(.022, .024, .17, .008), H ? paint : chrome, s * .9, .8, z);
      add(g, rb(.05, .1, wz[0] - wz[1] - .8, .02), trim, s * .875, .255, (wz[0] + wz[1]) / 2); mirror(s * .79, 1.0, .72);
      // lights set into the corners
      add(g, ball(1, 20, 14), trim, s * .6, .665, f - .115, 0, s * .32, 0, .19, .088, .1); add(g, ball(1, 20, 14), headM, s * .6, .665, f - .085, 0, s * .32, 0, .135, .058, .085); add(g, ball(1, 14, 10), chrome, s * .6, .665, f - .1, 0, s * .32, 0, .172, .076, .092); add(g, ball(1, 10, 8), amber, s * .755, .655, f - .175, 0, s * .8, 0, .06, .045, .05);
      add(g, rb(H ? .17 : .32, H ? .25 : .13, .13, .04), tailM, s * (H ? .7 : .58), H ? .76 : .74, b + (H ? .055 : .05), 0, s * .22); add(g, rb(.08, .06, .02, .01), amber, s * .66, H ? .58 : .62, b + .01, 0, s * .2);
      add(g, sweep([[s * .5, .3, b + .1], [s * .5, .3, b - .01]], .028, { seg: 12, steps: 1 }), chrome);
    }
    add(g, loft([[-.02, .5, .47, .62, .05], [.03, .45, .48, .61, .05]], 3, 4), seam, 0, 0, f - .035); for (let i = 0; i < 4; i++) add(g, rb(.84 - i * .02, .009, .012, .003, 1), chrome, 0, .5 + i * .03, f - .003); add(g, rb(1.1, .1, .1, .03), trim, 0, .345, f - .1); add(g, rb(1.2, .12, .1, .03), trim, 0, .34, b + .09); add(g, rb(.46, .105, .012, .004), plate, 0, .4, f + .0); add(g, rb(.46, .105, .012, .004), plate, 0, H ? .6 : .66, b - .004); add(g, lathe([[0, .01], [.035, .008], [.04, 0]], 20).rotateX(PI / 2), chrome, 0, .665, f - .015);
    for (const s of [-1, 1]) add(g, sweep([[s * .4, .945, f - 1.0], [s * .36, .87, f - .5], [s * .3, .77, f - .13]], .006, { seg: 5, steps: 12 }), seam); add(g, sweep([[-.05, .955, 1.03], [-.3, .985, .97], [-.62, .96, 1.0]], .008, { seg: 5 }), trim); add(g, sweep([[.4, .955, 1.03], [.2, .985, .97], [-.05, .96, 1.02]], .008, { seg: 5 }), trim);
  }
  if (kind === 'van') {
    len = 5.2; w = 2; r = .35; wz = [1.65, -1.6]; wx = .86; const st = [[-2.6, .84, .42, 1.98, .08, .93], [-2.54, .93, .34, 2.12, .12, .92], [-1.8, .96, .3, 2.17, .15, .92], [.2, .965, .3, 2.17, .16, .92], [.95, .96, .3, 2.08, .16, .9], [1.45, .955, .3, 1.68, .14, .86], [1.85, .945, .3, 1.24, .13, .92], [2.3, .92, .32, 1.06, .14, .9], [2.52, .84, .38, .93, .12, .9], [2.6, .72, .46, .8, .08, .92]];
    add(g, loft(st, 60, 6), paint); add(g, shell(st, 1.02, 1.82, 14, (q, t) => q[1] * q[5] * .93, .008, .04), glass);
    for (const s of [-1, 1]) {
      const pane = (z0, z1, y0, y1, cut = 0) => { const X = y => s * (.968 - (y - .3) * .0415 + .004), o = [[z0, y0], [z1 + cut, y0], [z1, y1], [z0, y1]], c = new THREE.Shape(o.map(([z, y]) => new THREE.Vector2(z, y))), q = new THREE.ShapeGeometry(c), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getX(i), y = p.getY(i); p.setXYZ(i, X(y), y, z); } q.computeVertexNormals(); const m = add(g, q, glass); if (q.attributes.normal.getX(0) * s < 0) { q.setIndex([...q.index.array].reverse()); q.computeVertexNormals(); } return m; };
      pane(.42, 1.02, 1.3, 1.93, .42); if (variant) { pane(-.85, .28, 1.32, 1.9); pane(-2.2, -1.0, 1.32, 1.9); }
      for (const z of [.34, 1.52]) add(g, rb(.006, .95, .01, .002, 1), seam, s * .957, .8, z); add(g, rb(.006, 1.55, .01, .002, 1), seam, s * .945, 1.2, -.95); add(g, rb(.02, .02, 1.75, .004, 1), trim, s * .955, 1.18, -1.7); add(g, rb(.03, .11, 4.3, .012), trim, s * .962, .62, -.2); for (const z of [.48, -.75]) add(g, rb(.028, .03, .17, .01), trim, s * .962, 1.06, z); mirror(s * .93, 1.36, 1.42);
      add(g, ball(1, 18, 12), chrome, s * .68, .83, 2.44, -.2, s * .3, 0, .19, .12, .1); add(g, ball(1, 18, 12), headM, s * .68, .83, 2.505, -.2, s * .3, 0, .13, .08, .09); add(g, rb(.09, .5, .05, .02), tailM, s * .83, 1.1, -2.575); add(g, rb(.62, .52, .01, .01), glass, s * .37, 1.66, -2.6, .03); add(g, rb(.05, .05, .025, .01), trim, s * .1, 1.12, -2.6);
    }
    add(g, rb(.009, 1.6, .012, .002, 1), seam, 0, 1.2, -2.592); add(g, rb(1.1, .17, .08, .03), seam, 0, .74, 2.55); for (let i = 0; i < 3; i++) add(g, rb(1.05, .014, .02, .004), chrome, 0, .69 + i * .05, 2.592); add(g, loft([[-.1, .9, .34, .54, .06], [.08, .84, .35, .53, .06]], 4, 4), trim, 0, 0, 2.53); add(g, rb(1.8, .19, .16, .05), trim, 0, .44, -2.56); add(g, rb(.48, .105, .012, .004), plate, 0, .45, 2.625); add(g, rb(.48, .105, .012, .004), plate, 0, .7, -2.612);
  }
  if (kind === 'truck') {
    len = 8.6; w = 2.45; r = .48; wz = [3.0, -2.15, -3.2]; wx = 1.02; const st = [[2.05, 1.08, .62, 2.86, .1, .97], [2.12, 1.14, .6, 2.95, .14, .96], [3.0, 1.15, .6, 2.98, .16, .95], [3.75, 1.14, .6, 2.86, .16, .93], [4.08, 1.12, .6, 2.3, .14, .95], [4.24, 1.1, .6, 1.72, .12, .98], [4.3, 1.04, .62, 1.6, .1, .98]];
    add(g, loft(st, 40, 6), paint); add(g, shell(st, 3.8, 4.21, 12, (q, t) => q[1] * q[5] * .94, .01, .05), glass);
    add(g, rb(2.42, 2.55, 6.05, .05), canvasM, 0, 2.25, -1.15); for (const s of [-1, 1]) { for (let i = 0; i <= 10; i++) add(g, rb(.03, 2.45, .05, .01, 1), M0, s * 1.215, 2.25, -4.1 + i * .59); add(g, rb(.05, .12, 6.1, .02), steel, s * 1.2, 1.02, -1.15); add(g, rb(.05, .1, 6.1, .02), steel, s * 1.19, 3.5, -1.15); add(g, rb(.03, .32, 2.4, .02), trim, s * 1.13, .68, -.2);
      add(g, rb(.012, .78, .82, .03), glass, s * 1.128, 2.12, 3.18, 0, 0, s * .022); for (const z of [2.68, 3.72]) add(g, rb(.012, 1.75, .012, .002, 1), seam, s * 1.142, 1.75, z, 0, 0, s * .02); add(g, rb(.03, .035, .2, .01), trim, s * 1.15, 1.52, 2.85); add(g, rb(.16, .42, .1, .04), trim, s * 1.34, 2.2, 4.0); add(g, sweep([[s * 1.1, 2.45, 3.95], [s * 1.33, 2.42, 4.0]], .014, { seg: 6 }), trim); add(g, rb(.13, .36, .008, .004), glass, s * 1.34, 2.2, 3.946); add(g, rb(.3, .05, .45, .02), steel, s * 1.02, .56, 3.72);
      add(g, rb(.34, .17, .07, .04), chrome, s * .8, .92, 4.29); add(g, rb(.26, .11, .08, .03), headM, s * .8, .92, 4.3); add(g, rb(.3, .12, .05, .02), tailM, s * .95, .82, -4.2); add(g, rb(.5, .4, .02, .008), rubber, s * .95, .42, -3.8); for (const x of [.25, .75]) add(g, ball(.035, 10, 8), amber, s * x, 2.96, 3.7); }
    add(g, rb(1.5, .5, .06, .03), seam, 0, 1.28, 4.285); for (let i = 0; i < 5; i++) add(g, rb(1.44, .025, .03, .008), chrome, 0, 1.1 + i * .09, 4.32); add(g, rb(2.28, .34, .26, .07), trim, 0, .72, 4.24); add(g, rb(.52, .12, .012, .004), plate, 0, .7, 4.378); add(g, rb(.52, .12, .012, .004), plate, 0, .72, -4.215); add(g, rb(.9, .22, 7.6, .03), steel, 0, .72, -.3); add(g, rb(2.3, .1, .1, .03), steel, 0, .55, -4.15); add(g, cyl(.29, .29, 1.05, 24).rotateX(PI / 2), chrome, .85, .62, 1.0); add(g, rb(.02, 2.3, .02, .004, 1), steel, 0, 2.25, -4.185);
  }
  const R0 = r + (kind === 'truck' ? .1 : .055), ax = kind === 'car' ? .893 : kind === 'van' ? .962 : 1.152; if (kind !== 'truck') for (const z of wz) for (const s of [-1, 1]) arch(s * ax, z, R0); else for (const s of [-1, 1]) arch(s * 1.15, wz[0], .6);
  bake(g); const spin = []; for (const z of wz) for (const s of [-1, 1]) { const q = wheel(r, kind === 'truck' ? .34 : .225, kind === 'truck'); q.position.set(s * (kind === 'truck' ? 1.02 : ax - .095), r, z); if (s < 0) q.scale.x = -1; g.add(q); spin.push(q); }
  const pl = (m, z) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 11).rotateX(-PI / 2), m); o.position.set(0, .1, z); o.renderOrder = 2; g.add(o); }; pl(streakM, -len / 2 - 4); pl(streakW, len / 2 + 4);
  g.add(contact(w * 1.25, len * 1.12)); Object.assign(g.userData, { len, w, spin, r }); return g;
}
const M0 = M('#bdb6a2', .8);
