// The motorbike and its rider. +z is forward, +x is left.
import * as THREE from 'three';
import { M, contact, loft, sweep, rb, ball, cyl, lathe, add, bake, skin } from './shapes.js';
const PI = Math.PI, G = () => new THREE.Group();

export function makeBike() {
  const root = G(), lean = G(), body = G(); root.add(lean, contact(.62, 2.1)); lean.add(body);
  const black = M('#1b1d20', .38, .4), satin = M('#26282b', .62, .2), rubber = M('#161617', .92, 0, { env: .2 }), chrome = M('#a4a9af', .1, 1), steel = M('#6c7075', .34, .9), alloy = M('#787c81', .42, .8), iron = M('#35383b', .55, .7), gold = M('#b98a45', .35, .8),
    leather = M('#5b3420', .62), stitch = M('#c9a679', .8), tank = M('#cfd8d8', .22, .25, { clearcoat: 1, clearcoatRoughness: .06 }), stripe = M('#a93f33', .3, .1, { clearcoat: 1, clearcoatRoughness: .08 }), bag = M('#b9602c', .88), strap = M('#3a2519', .7), canvasM = M('#7a6b4d', .95), amber = M('#e8892a', .2, 0, { emissive: '#7a3200', emissiveIntensity: .4 }), lens = M('#dfe8ee', .06, .1, { transparent: true, opacity: .35, depthWrite: false });
  const P = (a, b, r, m = black, p = body, r2 = r) => add(p, sweep([a, b], [r, r2], { seg: 12, steps: 1 }), m);
  const tube = (pts, r, m = black, p = body, o = {}) => add(p, sweep(pts, r, { seg: 12, steps: pts.length * 6, ...o }), m);

  // ---------- wheels ----------
  const wheels = [], wheel = (parent, y, z, front) => {
    const g = G(); g.position.set(0, y, z); parent.add(g); wheels.push(g); const w = front ? .052 : .066;
    const prof = []; for (let i = 0; i <= 14; i++) { const a = -1.25 + i / 14 * 2.5; prof.push([.29 + Math.cos(a) * .07, Math.sin(a) * w * 1.05]); }
    add(g, lathe([[.262, -w * .72], ...prof, [.262, w * .72]], 56).rotateZ(PI / 2), rubber);
    for (let i = 0; i < 44; i++) { const a = i / 44 * PI * 2, s = i % 2 ? 1 : -1; add(g, rb(w * .62, .006, .02, .002, 1), rubber, s * w * .4, Math.cos(a) * .3535, Math.sin(a) * .3535).rotation.set(a, 0, -s * .36, 'XYZ'); }
    add(g, lathe([[.262, -w * .7], [.272, -w * .74], [.268, -w * .5], [.247, -w * .3], [.247, w * .3], [.268, w * .5], [.272, w * .74], [.262, w * .7]], 56).rotateZ(PI / 2), chrome);
    add(g, lathe([[.0, -.075], [.028, -.075], [.03, -.055], [.062, -.05], [.062, -.036], [.034, -.03], [.034, .03], [.062, .036], [.062, .05], [.03, .055], [.028, .075], [0, .075]], 28).rotateZ(PI / 2), alloy);
    for (let i = 0; i < 36; i++) { const s = i % 2 ? 1 : -1, a = i / 36 * PI * 2, b = a + (i % 4 < 2 ? .42 : -.42); add(g, sweep([[s * .043, Math.sin(a) * .058, Math.cos(a) * .058], [s * .008, Math.sin(b) * .248, Math.cos(b) * .248]], .0024, { seg: 5, steps: 1, caps: false }), chrome); }
    const dx = front ? .07 : .078; add(g, new THREE.RingGeometry(.092, .135, 44).rotateY(PI / 2), steel, dx, 0, 0); add(g, new THREE.RingGeometry(.092, .135, 44).rotateY(-PI / 2), steel, dx - .005, 0, 0); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; add(g, rb(.005, .05, .012, .002, 1), black, dx - .003, Math.cos(a) * .078, Math.sin(a) * .078, a); }
    if (!front) add(g, cyl(.088, .088, .008, 36).rotateZ(PI / 2), iron, -.08);
    return bake(g);
  };
  wheel(lean, .36, -.72, false);

  // ---------- frame, swingarm, shocks ----------
  for (const s of [-1, 1]) {
    tube([[s * .035, .93, .47], [s * .1, .7, .4], [s * .115, .4, .3], [s * .115, .315, .16], [s * .115, .31, -.18], [s * .115, .42, -.3], [s * .12, .66, -.3], [s * .13, .84, -.36]], .0165);
    tube([[s * .03, .96, .44], [s * .075, .86, .2], [s * .12, .835, -.2], [s * .125, .85, -.6], [s * .1, .875, -.83]], .0155);
    P([s * .1, .42, -.26], [s * .1, .365, -.72], .02, satin); add(body, rb(.018, .06, .11, .008), steel, s * .1, .364, -.735); add(body, cyl(.017, .017, .02, 6).rotateZ(PI / 2), chrome, s * .113, .36, -.72);
    // coil-over shock
    const a = [s * .13, .405, -.67], b = [s * .135, .8, -.52], L = t => a.map((v, i) => v + (b[i] - v) * t); P(L(0), L(.55), .013, chrome); P(L(.5), L(1), .02, black); const hx = []; for (let i = 0; i <= 84; i++) { const t = i / 84, w = t * PI * 14, c = L(.14 + t * .72); hx.push([c[0] + Math.cos(w) * .029, c[1] + Math.sin(w) * .029 * .36, c[2] + Math.sin(w) * .029]); } add(body, sweep(hx, .0052, { seg: 6, steps: 168 }), chrome); for (const t of [.12, .88]) add(body, cyl(.034, .034, .012), black, ...L(t), -.36);
    // foot pegs
    P([s * .11, .355, -.03], [s * .25, .355, -.05], .011, steel); P([s * .16, .355, -.035], [s * .25, .355, -.05], .0165, rubber);
  }
  add(body, cyl(.018, .018, .25).rotateZ(PI / 2), steel, 0, .42, -.26); add(body, cyl(.034, .034, .15), black, 0, .94, .485, .36);
  // chain and sprocket on the right
  const chain = []; for (let i = 0; i <= 40; i++) { const t = i / 40 * PI * 2; chain.push([-.082, .4 + Math.sin(t) * (.046 + .036 * (Math.cos(t) < 0 ? 1 : 0)) - (Math.cos(t) < 0 ? .04 : 0), -.42 + Math.cos(t) * .3]); } add(body, sweep(chain, .0075, { seg: 6, steps: 90, caps: false }), iron);
  add(body, loft([[-.62, .012, .425, .47, .01], [-.5, .015, .435, .485, .012], [-.2, .015, .45, .5, .012]], 8, 3), black, -.09, .005, 0);

  // ---------- engine: air-cooled parallel twin ----------
  add(body, loft([[-.26, .1, .36, .5, .05], [-.2, .125, .33, .57, .07], [-.05, .13, .315, .6, .07], [.12, .13, .315, .56, .07], [.22, .12, .33, .5, .07], [.27, .09, .37, .46, .05]], 20, 5), alloy); add(body, rb(.2, .05, .32, .02), iron, 0, .3, .0);
  for (const s of [-1, 1]) { // side covers
    add(body, lathe([[0, .034], [.05, .033], [.082, .024], [.098, .006], [.1, 0]], 36).rotateZ(-s * PI / 2), chrome, s * .128, .43, .1); add(body, lathe([[0, .03], [.055, .028], [.078, .016], [.085, 0]], 32).rotateZ(-s * PI / 2), alloy, s * .128, .46, -.12); add(body, cyl(.03, .03, .008, 24).rotateZ(PI / 2), black, s * .162, .43, .1);
    for (const [r, x, y, z] of [[.088, .128, .43, .1], [.073, .128, .46, -.12]]) for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2 + .3; add(body, cyl(.006, .006, .012, 6).rotateZ(PI / 2), steel, s * (x + .014), y + Math.cos(a) * r, z + Math.sin(a) * r); }
  }
  const eng = G(); eng.position.set(0, .555, .085); eng.rotation.x = .2; body.add(eng);
  for (const s of [-1, 1]) { add(eng, cyl(.056, .056, .2), iron, s * .066, .1, 0); for (let i = 0; i < 9; i++) add(eng, rb(.13 - (i > 6 ? .006 : 0), .0075, .172 - (i > 6 ? .012 : 0), .003, 1), i > 5 ? alloy : iron, s * .066, .012 + i * .0205, 0); add(eng, sweep([[s * .066, .16, -.07], [s * .068, .15, -.13], [s * .068, .13, -.17]], .024), black); add(eng, rb(.052, .075, .08, .014), alloy, s * .068, .13, -.19); add(eng, sweep([[s * .068, .13, -.22], [s * .07, .125, -.27]], [.026, .04]), black); add(eng, cyl(.005, .007, .05), chrome, s * .1, .225, .04, 0, 0, -s * .5); tube([[s * .115, .25, .04], [s * .1, .31, .0], [s * .03, .32, -.1]], .004, black, eng); }
  add(eng, loft([[-.09, .115, .19, .222, .012], [-.06, .125, .188, .243, .022], [.06, .125, .188, .243, .022], [.09, .115, .19, .222, .012]], 14, 4), alloy); for (const s of [-1, 1]) for (const z of [-.05, .05]) add(eng, cyl(.008, .008, .01, 6), chrome, s * .09, .246, z); bake(eng);
  // exhausts: one per side, blueing at the bend
  for (const s of [-1, 1]) { tube([[s * .066, .73, .19], [s * .085, .72, .265], [s * .125, .6, .33], [s * .15, .43, .325], [s * .158, .335, .22], [s * .16, .315, .02], [s * .163, .325, -.2]], .0205, chrome, body, { steps: 44 }); add(body, cyl(.029, .029, .014), steel, s * .067, .73, .2, PI / 2 - .2); tube([[s * .163, .323, -.16], [s * .167, .335, -.27], [s * .172, .365, -.55], [s * .176, .39, -.8], [s * .177, .4, -.89]], [.021, .038, .042, .04, .024], chrome, body, { seg: 18, steps: 30 }); add(body, cyl(.017, .017, .012), rubber, s * .177, .401, -.893, PI / 2 - .11); add(body, rb(.006, .02, .2, .003), black, s * .211, .362, -.5, .09); }

  // ---------- tank, seat, panels ----------
  add(body, loft([[-.1, .06, .86, .925, .03], [-.05, .1, .84, .965, .05], [.08, .125, .825, 1.03, .085], [.25, .155, .825, 1.075, .11], [.4, .158, .84, 1.085, .115], [.5, .125, .87, 1.055, .09], [.545, .07, .91, 1.005, .045]], 36, 8), tank);
  for (const s of [-1, 1]) { // painted flash, knee pad and badge follow the tank side
    const side = (z0, z1, y, h, off, m, n = 14) => { const rs = []; for (let i = 0; i <= n; i++) { const t = i / n, z = z0 + (z1 - z0) * t, u = (z + .1) / .645, hw = .03 + .131 * Math.sin(Math.min(1, u * .98 + .1) * PI * .72) ** .8 * (u > .86 ? 1 - (u - .86) * 2.4 : 1), e = Math.sin(t * PI) ** .35; rs.push([hw * e, y, z, h * e]); } const r2 = rs.map(([hw, yy, z, h]) => { const o = []; for (let j = 0; j < 10; j++) { const a = j / 10 * PI * 2; o.push([s * (hw + off * Math.cos(a)), yy + Math.sin(a) * Math.max(.002, h), z]); } return s > 0 ? o : o.reverse(); }); return add(body, skin(r2), m); };
    side(-.02, .2, .915, .038, .008, rubber); add(body, lathe([[0, .007], [.025, .006], [.03, 0]], 24).rotateZ(-s * PI / 2), chrome, s * .156, .96, .325, 0, 0, 0, 1, .7, 1.5);
    add(body, sweep([[s * .1, 1.012, .02], [s * .134, 1.036, .16], [s * .147, 1.044, .32], [s * .128, 1.03, .46]], .0042, { seg: 6, steps: 24 }), stripe); 
    add(body, loft([[-.36, .008, .6, .78, .02], [-.3, .014, .575, .81, .03], [-.12, .014, .59, .8, .03], [-.08, .008, .64, .77, .02]], 10, 4), satin, s * .128, 0, 0); add(body, cyl(.028, .028, .004, 24).rotateZ(PI / 2), gold, s * .142, .7, -.21);
  }
  add(body, lathe([[0, .022], [.026, .021], [.032, .012], [.034, 0]], 28), chrome, 0, 1.078, .3, .05); add(body, cyl(.006, .006, .004), black, 0, 1.101, .301);
  add(body, loft([[-.83, .06, .885, .925, .02], [-.78, .115, .87, .965, .045], [-.62, .135, .865, .975, .05], [-.42, .138, .86, .955, .05], [-.24, .128, .86, .94, .045], [-.1, .1, .87, .95, .04], [-.04, .07, .89, .945, .025]], 72, 6, (r, t) => { if (t > .14 && t < .72) r[3] += .0045 * Math.abs(Math.sin(t * 60)); }), leather);
  for (const s of [-1, 1]) add(body, sweep([[s * .1, .885, -.79], [s * .137, .884, -.6], [s * .14, .879, -.4], [s * .125, .879, -.2], [s * .09, .885, -.08]], .003, { seg: 5, steps: 30 }), stitch);
  // rear mudguard, light and plate
  const guard = (p, m, r, a0, a1, w) => { const rs = []; for (let i = 0; i <= 26; i++) { const a = a0 + (a1 - a0) * i / 26, e = Math.sin(Math.min(1, Math.min(i, 26 - i) / 3) * PI / 2), o = []; for (let j = 0; j < 14; j++) { const inn = j > 6, k = inn ? 13 - j : j, u = k / 6 * 2 - 1, rr = r - u * u * .032 - (inn ? .005 : 0); o.push([-u * w * (.55 + .45 * e), Math.sin(a) * rr, Math.cos(a) * rr]); } rs.push(o); } return add(p, skin(rs), m); };
  guard(body, tank, .405, 1.15, 2.95, .082).position.set(0, .36, -.72);
  const tailMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, .1, .06) }); add(body, sweep([[0, .77, -1.04], [0, .8, -1.1]], [.034, .045]), chrome); add(body, lathe([[0, .022], [.03, .018], [.043, 0]], 24).rotateX(-PI / 2), tailMat, 0, .803, -1.103, -.3); add(body, rb(.17, .115, .006, .004), M('#e9e4d0', .6), 0, .665, -1.115, .16);
  for (const s of [-1, 1]) { P([s * .03, .765, -1.05], [s * .13, .765, -1.05], .006, chrome); add(body, ball(.026, 14, 10), chrome, s * .145, .765, -1.05, 0, 0, 0, 1, 1, 1.3); add(body, ball(.023, 14, 10), amber, s * .145, .765, -1.07, 0, 0, 0, 1, 1, 1.1); }
  tube([[.12, .33, -.12], [.2, .27, -.24], [.215, .25, -.42]], .009, black);

  // ---------- rack and luggage ----------
  const rack = G(); lean.add(rack);
  tube([[.13, .925, -.56], [.16, .985, -.66], [.16, .99, -.98], [.1, .99, -1.05], [-.1, .99, -1.05], [-.16, .99, -.98], [-.16, .985, -.66], [-.13, .925, -.56]], .0085, black, rack, { steps: 60, seg: 8 }); for (let i = 0; i < 4; i++) P([-.16, .989, -.7 - i * .1], [.16, .989, -.7 - i * .1], .006, black, rack); for (const s of [-1, 1]) P([s * .16, .985, -.95], [s * .135, .8, -.56], .008, black, rack);
  add(rack, sweep([[-.245, 1.12, -.8], [-.235, 1.12, -.8], [-.1, 1.118, -.8], [.1, 1.118, -.8], [.235, 1.12, -.8], [.245, 1.12, -.8]], [.075, .118, .124, .126, .124, .118, .075], { seg: 28, steps: 30, squash: .95 }), bag); for (const s of [-1, 1]) for (const r of [.045, .08]) add(rack, new THREE.TorusGeometry(r, .006, 6, 24), strap, s * .243, 1.12, -.8, 0, PI / 2);
  for (const x of [-.12, .12]) { add(rack, new THREE.TorusGeometry(.126, .0075, 6, 36), strap, x, 1.119, -.8, 0, PI / 2, 0, 1, 1, 2.4); add(rack, rb(.036, .03, .01, .004), gold, x, 1.17, -.685, -.4); } add(rack, sweep([[-.06, 1.24, -.8], [-.05, 1.275, -.8], [.05, 1.275, -.8], [.06, 1.24, -.8]], .009), strap);
  // side satchel on the left
  add(rack, loft([[-.9, .04, .56, .82, .03], [-.87, .055, .54, .84, .04], [-.58, .055, .54, .84, .04], [-.55, .04, .56, .82, .03]], 10, 4), canvasM, .215, 0, -.02); add(rack, loft([[-.89, .058, .7, .85, .03], [-.86, .062, .69, .856, .04], [-.59, .062, .69, .856, .04], [-.56, .058, .7, .85, .03]], 8, 4), leather, .215, 0, -.02); for (const z of [-.83, -.67]) { add(rack, rb(.006, .17, .024, .002), strap, .28, .69, z); add(rack, rb(.008, .024, .034, .003), gold, .283, .66, z); }
  bake(rack);
  const cargo = G(); cargo.position.set(0, 1.252, -.8); rack.add(cargo); add(cargo, rb(.27, .16, .21, .012), M('#c9a374', .9), 0, .06); for (const [w, d] of [[.274, .022], [.022, .214]]) add(cargo, rb(w, .164, d, .004), M('#a93f33', .75), 0, .06); bake(cargo); cargo.visible = false;
  bake(body);

  // ---------- front end (turns with the steering) ----------
  const front = G(); front.position.set(0, .95, .52); lean.add(front); const F = G(); front.add(F);
  wheel(front, -.59, .27, true);
  for (const s of [-1, 1]) {
    P([s * .098, -.27, .15], [s * .098, .1, -.03], .0195, chrome, F); add(F, sweep([[s * .098, -.6, .275], [s * .098, -.5, .24], [s * .098, -.23, .115]], [.024, .028, .028], { seg: 14 }), alloy); add(F, sweep([[s * .098, -.25, .135], [s * .098, -.12, .073]], [.03, .027], { seg: 14, ribs: 0 }), rubber); for (let i = 0; i < 6; i++) add(F, new THREE.TorusGeometry(.028, .0045, 6, 18), rubber, s * .098, -.24 + i * .021, .13 - i * .0102, PI / 2 - .45); add(F, cyl(.022, .022, .05).rotateZ(PI / 2), steel, s * .1, -.59, .27);
    P([s * .098, -.42, .2], [s * .08, -.225, .29], .0055, chrome, F); add(F, rb(.04, .1, .035, .01), black, .085, -.5, .145);
  }
  for (const [y, z] of [[.1, -.03], [-.1, .065]]) add(F, loft([[-.045, .125, -.013, .013, .012], [0, .14, -.016, .016, .015], [.04, .1, -.013, .013, .012]], 8, 4), y > 0 ? alloy : black, 0, y, z, .45); add(F, lathe([[0, .012], [.018, .01], [.02, 0]], 20), chrome, 0, .115, -.035, -.45);
  guard(F, tank, .398, .3, 2.25, .07).position.set(0, -.59, .27);
  // headlight
  const lampM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.4, 1.15) }); add(F, lathe([[0, -.125], [.045, -.12], [.085, -.09], [.103, -.04], [.106, 0]], 36).rotateX(PI / 2), black, 0, -.01, .19); add(F, new THREE.TorusGeometry(.104, .0085, 10, 44), chrome, 0, -.01, .192); add(F, lathe([[.0, -.05], [.035, -.045], [.075, -.022], [.1, 0]], 36, true).rotateX(PI / 2), chrome, 0, -.01, .19); add(F, ball(.03, 16, 12), lampM, 0, -.01, .165); add(F, new THREE.SphereGeometry(.16, 36, 10, 0, PI * 2, 0, .69).rotateX(PI / 2), lens, 0, -.01, .068); for (const s of [-1, 1]) P([s * .098, -.01, .05], [s * .104, -.01, .17], .008, black, F);
  // bars, grips, levers, mirrors, cables, indicators
  tube([[-.4, .193, -.165], [-.27, .225, -.07], [-.16, .175, -.02], [-.07, .135, -.02], [.07, .135, -.02], [.16, .175, -.02], [.27, .225, -.07], [.4, .193, -.165]], .0112, chrome, F, { steps: 60 }); for (const s of [-1, 1]) {
    add(F, sweep([[s * .295, .219, -.09], [s * .42, .187, -.18]], [.0175, .0165], { seg: 16, steps: 2 }), rubber); for (let i = 0; i < 8; i++) add(F, new THREE.TorusGeometry(.0172, .0018, 5, 14), rubber, s * (.31 + i * .0142), .215 - i * .0036, -.1 - i * .0102, 0, s * .95); add(F, ball(.0205, 14, 10), chrome, s * .424, .186, -.183, 0, 0, 0, .7, 1, 1); add(F, rb(.042, .038, .034, .009), black, s * .272, .224, -.072, 0, s * -.5);
    tube([[s * .255, .226, -.045], [s * .31, .222, -.035], [s * .41, .196, -.105]], [.0065, .006, .0075], chrome, F, { squash: .6 }); tube([[s * .235, .225, -.05], [s * .25, .3, -.03], [s * .33, .385, .0]], .0052, chrome, F); add(F, lathe([[0, -.022], [.04, -.018], [.058, -.004], [.06, .004]], 32).rotateX(PI / 2), chrome, s * .345, .405, .004, 0, 0, 0, 1.18, .86, 1); const mir = add(F, new THREE.CircleGeometry(.056, 32), M('#8fa3b5', .04, 1), s * .345, .405, -.001, 0, PI, 0, 1.18, .86, 1); mir.castShadow = false;
    P([s * .1, -.055, .1], [s * .175, -.055, .1], .006, chrome, F); add(F, ball(.027, 14, 10), chrome, s * .19, -.055, .098, 0, 0, 0, 1, 1, 1.3); add(F, ball(.024, 14, 10), amber, s * .19, -.055, .116, 0, 0, 0, 1, 1, 1.1); tube([[s * .25, .215, -.04], [s * .19, .16, .0], [s * .1, .04, .03], [s * .05, -.1, .0]], .0042, rubber, F);
  }
  add(F, rb(.05, .03, .045, .008), black, -.225, .245, -.055, .2);
  // twin clocks; the left one is live
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; const c = cv.getContext('2d'); let last = -1;
  add(F, lathe([[0, -.062], [.045, -.056], [.066, -.03], [.07, 0]], 36), black, 0, .205, .035, -.62); add(F, new THREE.TorusGeometry(.069, .0055, 10, 44).rotateX(PI / 2), chrome, 0, .2058, .0345, -.62); P([0, .12, -.01], [0, .165, .05], .011, black, F);
  const dial = add(F, new THREE.CircleGeometry(.066, 40), new THREE.MeshBasicMaterial({ map: tex }), 0, .2065, .034, -PI / 2 - .62, 0, PI); dial.castShadow = dial.receiveShadow = false; dial.userData.keep = true;
  const speedo = (kmh, max) => { const r = Math.round(kmh); if (r === last) return; last = r; const x = 128, A = k => PI * (.78 + 1.44 * k / max); c.fillStyle = '#efe9d6'; c.fillRect(0, 0, 256, 256); c.strokeStyle = c.fillStyle = '#23312d'; c.lineWidth = 5; c.font = '600 24px Overpass Variable, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const st = max > 120 ? 40 : 20; for (let k = 0; k <= max; k += st / 2) { const a = A(k), b = k % st === 0; c.beginPath(); c.moveTo(x + Math.cos(a) * 118, x + Math.sin(a) * 118); c.lineTo(x + Math.cos(a) * (b ? 98 : 107), x + Math.sin(a) * (b ? 98 : 107)); c.stroke(); if (b) c.fillText(k, x + Math.cos(a) * 76, x + Math.sin(a) * 76); } c.font = '700 40px Overpass Variable, sans-serif'; c.fillText(r, x, 196); const a = A(Math.min(max, kmh)); c.strokeStyle = '#b8463a'; c.lineWidth = 8; c.beginPath(); c.moveTo(x, x); c.lineTo(x + Math.cos(a) * 92, x + Math.sin(a) * 92); c.stroke(); c.fillStyle = '#b8463a'; c.beginPath(); c.arc(x, x, 11, 0, 7); c.fill(); tex.needsUpdate = true; };
  bake(F);
  // windscreen for the fast bike: a curved shell with a dark edge
  const screen = G(); front.add(screen); const glass = M('#5c6c80', .05, .1, { transparent: true, opacity: .2, side: THREE.DoubleSide, depthWrite: false }); const sp = [], si = [], U = 24, V = 10, sh = (u, v) => { const a = (u - .5) * PI * .92, w = .275 * (1 - .32 * v * v), top = Math.cos(a) ** .5; return [Math.sin(a) * w, -.05 + v * (.1 + .27 * top), .2 - (1 - Math.cos(a)) * .17 - v * v * .1 * (.4 + .6 * top)]; }; for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) sp.push(...sh(i / U, j / V)); for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const a = j * (U + 1) + i; si.push(a, a + 1, a + U + 1, a + 1, a + U + 2, a + U + 1); } const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setIndex(si); sg.computeVertexNormals(); add(screen, sg, glass).castShadow = false; const ed = []; for (let i = 0; i <= U; i++) ed.push(sh(i / U, 1)); add(screen, sweep([sh(0, 0), ...ed, sh(1, 0)], .0055, { seg: 6, steps: 60 }), black);

  // ---------- rider ----------
  const rider = G(); lean.add(rider);
  const jacket = M('#4d4c34', .66), rib = M('#2c2a1d', .85), denim = M('#33425a', .92), glove = M('#2a1d15', .6), boot = M('#33231a', .48), sole = M('#15120f', .9), helm = M('#e9e4d0', .16, 0, { clearcoat: 1, clearcoatRoughness: .05 }), helmBand = M('#a93f33', .25, 0, { clearcoat: 1 }), visor = M('#11161a', .05, .6), pad = M('#1c1c1d', .9), scarf = M('#b8463a', .9), zip = M('#b8a27a', .3, .8);
  const limbs = G(); rider.add(limbs);
  for (const s of [-1, 1]) {
    add(limbs, sweep([[s * .07, .985, -.3], [s * .13, .985, -.14], [s * .19, .94, .06], [s * .212, .9, .15], [s * .212, .82, .165], [s * .205, .66, .06], [s * .198, .5, -.045]], [.1, .1, .088, .076, .07, .064, .052], { seg: 16, steps: 34 }), denim); add(limbs, sweep([[s * .213, .9, .1], [s * .215, .888, .2]], [.02, .02]), denim);
    add(limbs, sweep([[s * .199, .54, -.02], [s * .198, .45, -.07], [s * .198, .405, -.075]], [.063, .058, .055], { seg: 16 }), boot); add(limbs, sweep([[s * .199, .545, -.018], [s * .199, .53, -.026]], [.066, .066], { seg: 16, steps: 2 }), rib);
    add(limbs, loft([[-.13, .03, .372, .43, .025], [-.1, .042, .368, .47, .04], [-.02, .043, .368, .455, .04], [.05, .046, .368, .425, .03], [.1, .042, .368, .412, .025], [.135, .024, .372, .398, .012]], 18, 5), boot, s * .2, 0, 0); add(limbs, loft([[-.135, .034, .352, .374, .008], [-.1, .045, .35, .372, .008], [.05, .05, .35, .372, .008], [.11, .042, .352, .374, .008], [.142, .02, .356, .374, .006]], 14, 3), sole, s * .2, 0, 0);
    add(limbs, sweep([[s * .155, 1.475, -.16], [s * .225, 1.44, -.12], [s * .285, 1.35, -.02], [s * .325, 1.255, .09], [s * .345, 1.2, .2], [s * .355, 1.18, .315]], [.078, .08, .066, .058, .05, .039], { seg: 16, steps: 34 }), jacket); add(limbs, sweep([[s * .354, 1.182, .3], [s * .356, 1.178, .33]], [.041, .039], { seg: 16, steps: 2 }), rib);
    // gloved hand closed around the grip
    add(limbs, sweep([[s * .355, 1.178, .32], [s * .357, 1.183, .36], [s * .358, 1.182, .392]], [.034, .04, .03], { seg: 14, squash: .75 }), glove); for (let i = 0; i < 4; i++) { const x = s * (.325 + i * .0215), z = .425 - i * .013; add(limbs, sweep([[x, 1.19, z - .035], [x, 1.186, z + .012], [x, 1.158, z + .018], [x, 1.135, z - .006]], [.0125, .0125, .0115, .0095], { seg: 8, steps: 10 }), glove); } add(limbs, sweep([[s * .33, 1.17, .37], [s * .313, 1.145, .4], [s * .318, 1.133, .425]], [.014, .013, .01], { seg: 8 }), glove);
  } bake(limbs);
  // torso: shaped jacket with waistband, collar, zip and seams
  const torso = G(); torso.position.set(0, .95, -.32); rider.add(torso); const T = [[0, -.03, -.005, .172, .142], [0, .05, .004, .172, .138], [0, .16, .024, .162, .128], [0, .28, .055, .172, .13], [0, .4, .092, .184, .13], [0, .5, .14, .183, .116], [0, .565, .18, .13, .082], [0, .6, .2, .068, .062]];
  const shape = (rows, n) => { const out = []; for (let i = 0; i <= n; i++) { const u = i / n * (rows.length - 1), k = Math.min(rows.length - 2, u | 0), t = u - k, v = rows[k].map((a, q) => a + (rows[k + 1][q] - a) * (t * t * (3 - 2 * t) * .5 + t * .5)), o = []; for (let j = 0; j < 28; j++) { const a = -j / 28 * PI * 2, ca = Math.cos(a), sa = Math.sin(a), e = 2 / 2.5; o.push([Math.sign(ca) * Math.abs(ca) ** e * v[3], v[1] + (sa > 0 ? -.012 : .012) * Math.abs(sa), v[2] + Math.sign(sa) * Math.abs(sa) ** e * v[4]]); } out.push(o); } return skin(out); };
  add(torso, shape(T, 36), jacket); add(torso, shape([[0, -.042, -.006, .168, .138], [0, -.03, -.005, .178, .147], [0, -.012, -.002, .177, .146]], 4), rib); add(torso, sweep([[.105, .572, .165], [.075, .6, .12], [0, .612, .1], [-.075, .6, .12], [-.105, .572, .165]], [.02, .026, .028, .026, .02], { seg: 8, steps: 24 }), jacket); { const fr = [[0, -.03, .131], [0, .05, .137], [0, .16, .147], [0, .28, .18], [0, .4, .218], [0, .5, .25]]; add(torso, sweep(fr, .017, { seg: 8, steps: 24, squash: .45 }), rib); add(torso, sweep(fr.map(q => [0, q[1], q[2] + .009]), .0045, { seg: 6, steps: 24 }), zip); for (const s of [-1, 1]) { add(torso, rb(.092, .088, .018, .008), jacket, s * .085, .355, .206, -.3, s * .1); add(torso, rb(.096, .032, .022, .008), rib, s * .085, .392, .22, -.3, s * .1); add(torso, ball(.006, 8, 6), zip, s * .085, .386, .234); add(torso, rb(.1, .1, .02, .008), jacket, s * .1, .07, .136, -.1, s * .18); add(torso, rb(.104, .036, .024, .008), rib, s * .1, .112, .142, -.12, s * .18); } }
  for (const s of [-1, 1]) { add(torso, sweep([[s * .085, .47, .025], [s * .1, .3, -.068], [s * .095, .1, -.112]], .0035, { seg: 5, steps: 20 }), rib); } add(torso, sweep([[-.165, .435, .03], [-.08, .45, -.012], [0, .452, -.022], [.08, .45, -.012], [.165, .435, .03]], .0035, { seg: 5, steps: 24 }), rib); add(torso, sweep([[-.15, .14, -.05], [-.07, .14, -.097], [.07, .14, -.097], [.15, .14, -.05]], .0035, { seg: 5, steps: 24 }), rib);
  add(torso, new THREE.TorusGeometry(.073, .032, 10, 30), scarf, 0, .625, .205, PI / 2 + .25, 0, 0, 1.08, 1, 1.1); add(torso, new THREE.TorusGeometry(.066, .024, 10, 30), scarf, 0, .655, .21, PI / 2 + .1, .12, 0, 1.08, 1, 1); add(torso, loft([[-.02, .035, -.15, .0, .01], [0, .04, -.16, 0, .012], [.018, .03, -.14, 0, .008]], 4, 3), scarf, .045, .61, .1, -.3, 0, .2); bake(torso);
  // helmet: retro full-face
  const head = G(); head.position.set(0, 1.695, -.075); rider.add(head); const hg = ball(.15, 40, 30), hp = hg.attributes.position; for (let i = 0; i < hp.count; i++) { let x = hp.getX(i), y = hp.getY(i), z = hp.getZ(i); const f = Math.max(0, z / .15), lo = Math.max(0, -y / .15); z *= 1.06 + (lo > .25 && f > .1 ? .16 * f * Math.min(1, lo * 1.6) : 0); if (y < -.095) y = -.095 - (-.095 - y) * .35; x *= .93 - lo * .06; hp.setXYZ(i, x, y * 1.04, z); } hg.computeVertexNormals(); add(head, hg, helm);
  const vs = (r, t0, t1, p0, p1, m, k = 1) => { const g = new THREE.SphereGeometry(r, 36, 12, p0, p1 - p0, t0, t1 - t0), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const e = Math.abs(q.getX(i)) / r, yc = Math.cos((t0 + t1) / 2) * r; q.setXYZ(i, q.getX(i) * .935, (yc + (q.getY(i) - yc) * (1 - .55 * e ** 5)) * 1.04, q.getZ(i) * 1.065 * k); } g.computeVertexNormals(); return add(head, g, m); }; vs(.1525, 1.09, 1.84, PI * .5 - 1.18, PI * .5 + 1.18, pad); vs(.1545, 1.14, 1.79, PI * .5 - 1.12, PI * .5 + 1.12, visor); for (const s of [-1, 1]) add(head, lathe([[0, .008], [.018, .007], [.022, 0]], 20).rotateZ(-s * PI / 2), chrome, s * .136, .012, .045);
  const band = (x, w) => { const pts = []; for (let i = 0; i <= 24; i++) { const a = .62 + i / 24 * 2.75; pts.push([x, Math.sin(a) * .1575 * Math.sqrt(1 - (x / .14) ** 2), Math.cos(a) * .1605 * Math.sqrt(1 - (x / .14) ** 2)]); } add(head, sweep(pts, w, { seg: 8, steps: 40, squash: .25 }), helmBand); }; band(0, .017); add(head, sweep([[-.05, -.082, .163], [0, -.084, .172], [.05, -.082, .163]], .006, { seg: 6 }), pad); add(head, new THREE.TorusGeometry(.093, .014, 8, 30), pad, 0, -.108, .008, PI / 2, 0, 0, 1, 1.12, 1); bake(head);

  const beam = new THREE.SpotLight('#ffe9c4', 0, 120, .36, .8, .95); beam.position.set(0, 1, .8); beam.target.position.set(0, -.1, 22); lean.add(beam, beam.target);
  return { root, lean, front, wheels, rider, head, torso, screen, cargo, beam, speedo, tailMat,
    style(fast) { tank.color.set(fast ? '#173a86' : '#cfd8d8'); tank.metalness = fast ? .45 : .25; stripe.color.set(fast ? '#d9dde2' : '#a93f33'); leather.color.set(fast ? '#1d1f22' : '#5b3420'); stitch.color.set(fast ? '#8792a3' : '#c9a679'); jacket.color.set(fast ? '#23262b' : '#4d4c34'); rib.color.set(fast ? '#121417' : '#2c2a1d'); helm.color.set(fast ? '#173a86' : '#e9e4d0'); helmBand.color.set(fast ? '#d9dde2' : '#a93f33'); screen.visible = fast; rack.visible = !fast; last = -1; } };
}
