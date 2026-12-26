import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { BIOMES, LENGTH, TAU, roadAt, curvature, gradeAt, biomeF, sOfBiome, heightAt, clamp, lerp, mod, smooth } from './world.js';
import { Terrain, Flora, Grass, Road, makeProps } from './scenery.js';
import { Sky } from './sky.js';
import { makeBike } from './bike.js';
import { Reflections } from './shapes.js';
import { Traffic, gap } from './traffic.js';
import { Errands } from './errands.js';
import { Sound, store } from './audio.js';
import { STORIES, ownStories } from './stories.js';
import { PaperMap } from './map.js';

const $ = s => document.querySelector(s), body = document.body, esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const canvas = $('#view'), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(58, 1, .08, 12000);
const uni = { time: { value: 0 }, wet: { value: 0 }, snow: { value: 0 }, refl: { value: new THREE.Color() } };
let hq = store.get('hq', true), composer, bloom, res = 1.25;
function setup() {
  const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, hq ? res : Math.min(res, 1))); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  composer?.dispose(); composer = null; if (hq) { const pr = renderer.getPixelRatio(); composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(w * pr, h * pr, { type: THREE.HalfFloatType, samples: 2 })); composer.addPass(new RenderPass(scene, camera)); bloom = new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), .2, .55, 1); composer.addPass(bloom); bloom.setSize(w * pr / 2, h * pr / 2); composer.addPass(new OutputPass()); }
  grass.radius = hq ? 5 : 3;
}

const sky = new Sky(scene, uni), terrain = new Terrain(scene), errands = new Errands(scene, store), flora = new Flora(scene, makeProps(uni.time)), grass = new Grass(scene, uni.time), road = new Road(scene, uni), traffic = new Traffic(scene), bike = makeBike(), sound = new Sound();
scene.add(bike.root); bike.root.rotation.order = 'YXZ';
const START = sOfBiome(.14), shine = new Reflections(renderer, sky.dome), groundC = BIOMES.map(b => new THREE.Color(b.ground[0]));
const me = { s: START, lat: 5.3, v: 0, yaw: 0, lean: 0, steer: 0, thr: 0, flow: 1, wob: 0 };
const G = { state: 'menu', mode: 'free', auto: false, fp: false, look: { x: 0, y: 0, t: 0 }, pull: null, hold: 0, place: -1, dist: 0, pass: 0, best: store.get('best', 0), combo: 0, comboT: 0, t: 0, rideT: 0, hits: 0 };
const keys = new Set(); let own = null, sel = STORIES[0], paper;
const pos = new THREE.Vector3(), vel = new THREE.Vector3(), camP = new THREE.Vector3(), camL = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(); let snap = true, camH = 0, fov = 58;

// ---------- riding ----------
const MODES = { calm: { top: 27, acc: 4.2, max: 120, cars: 11 }, fast: { top: 66, acc: 11, max: 240, cars: 18 } };
const spec = () => G.mode === 'fast' ? MODES.fast : MODES.calm;
function ride(dt) {
  const M = spec(), c = roadAt(me.s), hw = c.hw, riding = G.state === 'ride';
  let up = keys.has('KeyW') || keys.has('ArrowUp'), dn = keys.has('KeyS') || keys.has('ArrowDown'), st = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
  if (!riding) { up = dn = false; st = 0; }
  if (G.pull && (up || dn || st)) { G.pull = null; prompt(''); }
  let want = null, aim = null;
  if (G.hold > 0) { G.hold -= dt; want = 0; aim = me.lat; if (G.hold <= 0) say(''); }
  else if (G.pull) { const d = gap(G.pull.s, me.s) - 1.5; aim = lerp(2.1, hw + 1, smooth(90, 25, d)); want = d < 1.2 ? 0 : Math.min(me.v < 6 && d > 25 ? 12 : Math.max(me.v, 9), Math.sqrt(2 * 2.4 * Math.max(0, d - .6))); if (me.v < .5 && d < 3) visit(G.pull); else if (d < -6) G.pull = null; }
  else if (G.auto && riding) { want = G.mode === 'fast' ? 38 : 20; aim = 2.1; for (const o of traffic.list) if (o.on && Math.abs(o.lat - me.lat) < 1.8) { const d = gap(o.s, me.s) - o.len / 2; if (d > 0 && d < 40) want = Math.min(want, Math.max(0, (o.dir > 0 ? o.v : 0) + (d - 9) * .4)); } if (up) want = null; if (dn) want = null; if (st) aim = null; }
  if (want !== null) { me.v += clamp(want - me.v, -5.5 * dt, M.acc * .7 * dt); me.thr = lerp(me.thr, want > me.v + .2 ? .6 : .15, dt * 3); }
  else { me.thr = lerp(me.thr, up ? 1 : 0, Math.min(1, dt * 5)); if (up) me.v += M.acc * Math.max(0, 1 - (me.v / M.top) ** 2) * dt; if (dn) me.v -= (G.mode === 'fast' ? 14 : 9) * dt; me.v -= (.12 + me.v * .02) * dt * (up ? 0 : 1); me.v -= gradeAt(me.s) * 2.2 * dt * (up || me.v < 1 ? 0 : 1); }
  if (Math.abs(me.lat) > hw + .5) me.v -= me.v * .55 * dt * (me.v > 7 ? 1 : 0);
  me.v = clamp(me.v, 0, M.top);
  if (aim !== null && !st) st = clamp((aim - me.lat) * .32 - me.yaw * 2.4, -.8, .8);
  me.steer = lerp(me.steer, st, Math.min(1, dt * 5));
  const maxYaw = lerp(.34, .085, clamp(me.v / 45, 0, 1)); me.yaw = lerp(me.yaw, me.steer * maxYaw, Math.min(1, dt * 4));
  const edge = hw + 2.6, dl = me.v * Math.sin(me.yaw) * dt; me.lat = clamp(me.lat + dl, -edge, edge);
  const ds = me.v * Math.cos(me.yaw) * dt; me.s = mod(me.s + ds, LENGTH); if (riding) G.dist += ds;
  const curve = -curvature(me.s) * me.v * me.v / 9.8; me.lean = lerp(me.lean, clamp(Math.atan(curve) * 1.25 + me.steer * clamp(me.v / 22, 0, 1) * .42, -.72, .72), Math.min(1, dt * 4.5));
  me.wob = Math.max(0, me.wob - dt); me.flow = G.mode === 'fast' ? 1.25 : .85;
  // traffic contact: a wobble and a slow-down, never a game over
  if (riding) for (const o of traffic.list) if (o.on) {
    const d = gap(o.s, me.s), side = Math.abs(o.lat - me.lat);
    if (Math.abs(d) < o.len / 2 + .9 && side < o.w / 2 + .34 && me.wob <= 0) { me.wob = 1.1; G.combo = 0; G.hits++; me.v *= .35; const push = Math.sign(me.lat - o.lat) || 1; me.lat = clamp(o.lat + push * (o.w / 2 + .75), -edge, edge); if (G.mode === 'fast') flash('Contact. Ease back in.'); }
    else if (G.mode === 'fast' && !o.passed && d < 0 && d > -9 && side < o.w / 2 + 1.35 && me.v > 24 && me.wob <= 0) { o.passed = true; G.combo = G.comboT > 0 ? G.combo + 1 : 1; G.comboT = 6; const pts = Math.round(me.v * 3.6 / 10) * 10 * G.combo; G.pass += pts; if (G.pass > G.best) { G.best = G.pass; store.set('best', G.best); } }
    if (d > 20) o.passed = false;
  }
  G.comboT -= dt; if (G.comboT <= 0) G.combo = 0;
}
function place(dt) {
  const c = roadAt(me.s, me.lat), a = Math.abs(me.lat) - c.hw, y = c.y - Math.max(0, a) * .1; pos.set(c.x, y, c.z);
  const w = me.wob > 0 ? Math.sin(me.wob * 26) * me.wob * .13 : 0, b = bike; b.root.position.copy(pos); b.root.position.y += Math.sin(G.t * 31) * .0035 * clamp(me.v / 10, 0, 1) * (a > 0 ? 5 : 1);
  b.root.rotation.set(-Math.atan(gradeAt(me.s)), c.h - me.yaw, 0); const parked = me.v < .3 && G.state === 'menu'; b.lean.rotation.z = parked ? -.13 : me.lean + w; b.front.rotation.y = parked ? .28 : -me.steer * lerp(.35, .05, clamp(me.v / 20, 0, 1)) - w * .6;
  b.wheels.forEach(q => q.rotation.x += me.v / .36 * dt); b.torso.rotation.x = clamp(me.v / 66, 0, 1) * .12; b.head.rotation.z = -me.lean * .45; b.head.rotation.y = -me.steer * .3; b.speedo(me.v * 3.6, spec().max); b.beam.intensity = smooth(.3, 1, sky.now.night) * 190; b.cargo.visible = errands.carrying >= 0 && G.mode !== 'fast';
  vel.set(Math.sin(c.h - me.yaw), 0, Math.cos(c.h - me.yaw)); return c;
}
function look(dt, c) {
  const k = x => snap ? 1 : 1 - Math.exp(-x * dt), h = c.h - me.yaw * .6, sp = clamp(me.v / 66, 0, 1); let d = mod(h - camH + Math.PI, TAU) - Math.PI; camH += d * k(5);
  if (G.look.t > 0) G.look.t -= dt; else if (me.v > 3) { G.look.x *= 1 - Math.min(1, dt * 1.6); G.look.y *= 1 - Math.min(1, dt * 1.6); }
  let f = 58; camera.up.set(0, 1, 0);
  const fp = G.fp && G.state === 'ride'; body.classList.toggle('fp', fp); bike.head.visible = bike.torso.visible = !fp; bike.rider.visible = G.state !== 'menu';
  if (G.state === 'menu') {
    const o = Math.sin(G.t * .07) * .22, L = roadAt(me.s, 0), a = L.h - .62 + o; // looks across the bike towards the sun, with the bike to the right of the menu
    const fx = Math.sin(a), fz = Math.cos(a), nar = innerWidth < 900 ? 0 : 1; v1.set(pos.x - fx * 4.3 + fz * .1, pos.y + 1.45 + Math.sin(G.t * .1) * .12, pos.z - fz * 4.3 - fx * .1); v2.set(pos.x + fz * 1.35 * nar, pos.y + 1.05, pos.z - fx * 1.35 * nar); camera.position.copy(v1); camera.lookAt(v2); f = 50;
  } else if (fp) {
    bike.root.updateMatrixWorld(true); v1.set(0, 1.66 - sp * .1, -.17); bike.lean.localToWorld(v1); camera.position.copy(v1); const a = c.h - me.yaw - curvature(me.s + me.v * .6) * -me.v * .35 + G.look.x, p = -.115 + G.look.y - Math.atan(-gradeAt(me.s + 10)); v2.set(v1.x + Math.sin(a) * Math.cos(p), v1.y + Math.sin(p), v1.z + Math.cos(a) * Math.cos(p));
    const r = me.lean * .62; camera.up.set(-Math.cos(a) * Math.sin(r), Math.cos(r), Math.sin(a) * Math.sin(r)); camera.lookAt(v2); f = 70 + sp * 24;
  } else {
    const a = camH + G.look.x, dist = 5.1 + sp * 1.6, hgt = 2.05 + G.look.y * -5; v1.set(pos.x - Math.sin(a) * dist, pos.y + Math.max(.5, hgt), pos.z - Math.cos(a) * dist); v1.y = Math.max(v1.y, heightAt(v1.x, v1.z) + .6);
    if (snap) camP.copy(v1); camP.x = v1.x; camP.z = v1.z; camP.y += (v1.y - camP.y) * k(6); camera.position.copy(camP); v2.set(pos.x + Math.sin(a) * 5, pos.y + 1.35, pos.z + Math.cos(a) * 5); camera.up.set(-Math.cos(a) * me.lean * .16, 1, Math.sin(a) * me.lean * .16); camera.lookAt(v2); f = 58 + sp * 26;
  }
  if (window.game?.shot) { const q = window.game.shot; bike.root.updateMatrixWorld(true); camera.up.set(0, 1, 0); camera.position.copy(q.on.localToWorld(v1.set(...q.from))); camera.lookAt(q.on.localToWorld(v2.set(...q.to))); f = q.fov || 35; snap = true; } // fixed camera for checking models up close
  if (me.wob > 0) camera.position.y += Math.sin(me.wob * 40) * me.wob * .04;
  fov = snap ? f : lerp(fov, f, Math.min(1, dt * 3)); if (Math.abs(camera.fov - fov) > .01) { camera.fov = fov; camera.updateProjectionMatrix(); } snap = false;
}

// ---------- errands ----------
function visit(stop) { const r = errands.visit(stop); G.pull = null; G.hold = 7; prompt(''); sound.chime(); say(`<b>${r.who}</b>${r.thanks ? esc(r.thanks) + ' ' : ''}${esc(r.line)}<em>You’re carrying ${esc(r.gives)} for ${r.next.name}.</em>`); hudErrand(); }
let near = null;
function stops() {
  near = null; if (G.mode === 'fast' || G.state !== 'ride' || G.pull || G.hold > 0) return; for (const s of errands.stops) { const d = gap(s.s, me.s); if (errands.wants(s) && d > (me.v < 3 ? -12 : 14) && d < 300) near = s; }
  prompt(near ? `<kbd>F</kbd> Pull over for ${near.name}, ${near.job}` : '');
}
function doPull() { if (!near) return; if (me.v < 3 && Math.abs(gap(near.s, me.s)) < 14) visit(near); else { G.pull = near; prompt(`Pulling over for ${near.name}`); } }

// ---------- interface ----------
let pTxt = ''; function prompt(h) { if (h !== pTxt) { pTxt = h; $('#prompt').innerHTML = h; } }
function say(h) { const e = $('#say'); if (h) e.innerHTML = h; e.classList.toggle('on', !!h); }
let fT; function flash(t) { const e = $('#place'); e.innerHTML = `<small>${t}</small>`; e.classList.add('on'); clearTimeout(fT); fT = setTimeout(() => e.classList.remove('on'), 1600); }
function hudErrand() { const t = errands.target; $('#errand').innerHTML = G.mode === 'fast' ? '' : t ? `<b>Take ${esc(errands.stops[errands.carrying].gives)} to ${t.name}</b><span id="edist"></span>` : '<b>Someone is waving ahead</b><span id="edist"></span>'; }
const mmss = t => { t = Math.max(0, t | 0); const h = t / 3600 | 0, m = (t / 60 | 0) % 60, s = String(t % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`; };
let hudT = 0;
function hud(dt) {
  if ((hudT -= dt) > 0) return; hudT = .12; $('#speed b').textContent = Math.round(me.v * 3.6); const f = biomeF(me.s), i = Math.floor(f) % 7, B = BIOMES[i];
  $('#where').textContent = `${B.name}. ${B.weather}.${G.auto ? ' Cruising.' : ''}`;
  if (i !== G.place) { G.place = i; const e = $('#place'); e.innerHTML = `${B.name}<small>${B.weather}</small>`; e.classList.add('on'); clearTimeout(fT); fT = setTimeout(() => e.classList.remove('on'), 4200); }
  const ed = $('#edist'); if (ed) { const t = errands.target || errands.stops.reduce((a, b) => mod(b.s - me.s, LENGTH) < mod(a.s - me.s, LENGTH) ? b : a), d = mod(t.s - me.s, LENGTH); ed.textContent = `${d < 1000 ? Math.round(d / 10) * 10 + ' m' : (d / 1000).toFixed(1) + ' km'} up the road`; }
  $('#pass').innerHTML = G.mode === 'fast' ? `<b>${G.pass}</b>${G.combo > 1 ? `Close pass, ${G.combo} in a row` : `Best ${G.best}`}` : '';
  $('#keys').classList.toggle('off', G.rideT > 22);
  const P = $('#player'), s = sound.story; P.hidden = !s; if (s) { const v = sound.voice, D = v.duration; P.querySelector('.ttl b').textContent = s.parts[sound.part].name; P.querySelector('.ttl span').textContent = sound.error ? 'Offline' : s.title; P.querySelector('.bar i').style.width = D ? v.currentTime / D * 100 + '%' : 0; P.querySelector('time').textContent = sound.error ? 'Check your connection' : D ? `${mmss(v.currentTime)} / ${mmss(D)}` : v.paused ? '' : 'Loading'; P.querySelector('.play').textContent = v.paused ? 'Play' : 'Pause'; }
}
function open(id) { const d = $('#' + id); document.querySelectorAll('dialog[open]').forEach(x => x.close()); if (id === 'library') renderLibrary(); if (id === 'map') renderMap(); if (id === 'sound') renderSound(); d.showModal(); }
const dialogOpen = () => !!document.querySelector('dialog[open]');
document.querySelectorAll('dialog').forEach(d => { d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); }); d.addEventListener('close', () => keys.clear()); });
const all = () => own ? [own, ...STORIES] : STORIES;
function renderLibrary() {
  let shelf = '', h = ''; for (const s of all()) { if (s.shelf !== shelf) h += `<h3>${shelf = s.shelf}</h3>`; h += `<button data-b="${s.id}" class="${s === sel ? 'on' : ''}"><b>${esc(s.title)}</b><span>${esc(s.by)}</span></button>`; } $('#books').innerHTML = h;
  const s = sel, pr = store.get('progress', {})[s.id], cur = sound.story === s ? sound.part : pr?.part, B = BIOMES[s.biome];
  $('#detail').innerHTML = `<h3>${esc(s.title)}</h3><p>${esc(s.blurb)}</p><button class="go" id="goride">${G.state === 'ride' ? 'Play while I ride' : pr ? 'Carry on listening' : 'Start riding'}</button>${G.state === 'ride' ? '' : `<p>This one starts in ${B.name}.</p>`}<ol>${s.parts.map((p, i) => `<li><button data-p="${i}" class="${i === cur ? 'on' : ''}">${esc(p.name)}</button></li>`).join('')}</ol>${s.link ? `<p>Read by <a href="${s.link}" target="_blank" rel="noopener">LibriVox volunteers</a>, public domain.</p>` : ''}`;
}
$('#library').addEventListener('click', e => { const b = e.target.closest('[data-b]'), p = e.target.closest('[data-p]'); if (b) { sel = all().find(s => s.id === b.dataset.b); renderLibrary(); } else if (p || e.target.closest('#goride')) { const s = sel; $('#library').close(); sound.start(); sound.load(s, p ? +p.dataset.p : undefined); if (G.state !== 'ride') begin('story', sOfBiome(s.biome + .16)); } });
let mapPick = null;
function renderMap() {
  paper ||= new PaperMap(); const c = roadAt(me.s, me.lat); paper.draw($('#mapc'), c, errands.stops, errands.target);
  const t = errands.target; $('#mapside').innerHTML = `<p>${t ? `<b>You’re carrying ${esc(errands.stops[errands.carrying].gives)}</b> for ${t.name}, ${t.job}.` : '<b>No errand yet.</b> Stop for anyone who waves.'} ${errands.done ? `${errands.done} delivered so far.` : ''}</p><p>The loop is ${(LENGTH / 1000).toFixed(0)} km. Click the road, or pick a region to start there.</p>` + BIOMES.map((b, i) => `<button data-r="${i}"><b>${b.name}</b><span>${b.weather}</span></button>`).join('');
}
const travel = s => { $('#map').close(); sound.start(); G.state === 'ride' ? warp(s) : begin('free', s); };
$('#mapside').addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b) travel(sOfBiome(+b.dataset.r + .15)); });
$('#mapc').addEventListener('click', e => { const r = e.target.getBoundingClientRect(), z = Math.min(r.width, r.height), p = paper.pick((e.clientX - r.left - (r.width - z) / 2) / z, (e.clientY - r.top - (r.height - z) / 2) / z); if (p) travel(sOfBiome(p.t / TAU * 7)); });
function renderSound() { document.querySelectorAll('[data-vol]').forEach(i => i.value = sound.vol[i.dataset.vol]); $('#trk').textContent = sound.trackName; $('#mus').textContent = sound.musicOn ? 'Turn music off' : 'Turn music on'; $('#hq').checked = hq; }
document.querySelectorAll('[data-vol]').forEach(i => i.addEventListener('input', () => { sound.vol[i.dataset.vol] = +i.value; store.set('vol', sound.vol); }));
$('#mus').onclick = () => { sound.start(); sound.toggleMusic(); renderSound(); }; $('#nxt').onclick = () => { sound.start(); sound.nextTrack(); renderSound(); }; $('#hq').onchange = e => { hq = e.target.checked; store.set('hq', hq); setup(); };
$('#addm').onchange = e => { sound.start(); const l = [...e.target.files].map(f => ({ name: f.name.replace(/\.[^.]+$/, ''), url: URL.createObjectURL(f) })); if (l.length) { sound.ti = 0; sound.setPlaylist([...l, ...sound.playlist]); } renderSound(); };
$('#adds').onchange = e => { const l = [...e.target.files].map(f => ({ name: f.name.replace(/\.[^.]+$/, ''), url: URL.createObjectURL(f) })); if (!l.length) return; own ||= { ...ownStories(['x']), parts: [] }; own.parts.push(...l); sel = own; open('library'); };
$('#menu').addEventListener('click', e => { const g = e.target.closest('[data-go]')?.dataset.go; if (!g) return; sound.start(); if (g === 'story') open('library'); else if (g === 'map' || g === 'sound') open(g); else begin(g); });
$('#tools').addEventListener('click', e => { const u = e.target.closest('[data-ui]')?.dataset.ui; if (u === 'menu') toMenu(); else if (u) open(u); e.target.closest('button')?.blur(); });
$('#player').addEventListener('click', e => { const v = e.target.closest('[data-v]'); if (!v) return; ({ prev: () => sound.skip(-1), next: () => sound.skip(1), back: () => sound.seek(-15), fwd: () => sound.seek(15), play: () => sound.toggleVoice() })[v.dataset.v](); v.blur(); });

// ---------- starting, travelling ----------
const wait = ms => new Promise(r => setTimeout(r, ms)); let warping = false;
async function fill() { for (let n = 0; n < 400; n++) { const t = performance.now(); let left; do left = stream(3, 4, 14, 4); while (left && performance.now() - t < 28); if (!left) break; await wait(0); } }
function stream(a, b, c, d) { const p = roadAt(me.s, me.lat); return terrain.update(p.x, p.z, a) + road.update(me.s, d) + flora.update(p.x, p.z, b) + grass.update(p.x + vel.x * 14, p.z + vel.z * 14, c); }
async function warp(s, then) { if (warping) return; warping = true; $('#fade').classList.add('on'); await wait(460); me.s = mod(s, LENGTH); me.yaw = me.steer = me.lean = 0; G.pull = null; G.hold = 0; say(''); prompt(''); G.place = -1; then?.(); traffic.reset(me.s, spec().cars); snap = true; await fill(); $('#fade').classList.remove('on'); warping = false; }
function begin(mode, s) {
  G.mode = mode; const fast = mode === 'fast'; if (mode !== 'story') sound.stopVoice();
  return warp(s ?? (fast ? sOfBiome(6.1) : START), () => { G.state = 'ride'; G.fp = fast; G.auto = mode === 'story'; G.pass = G.combo = 0; G.rideT = 0; me.lat = 2.1; me.v = fast ? 24 : 9; bike.style(fast); body.classList.add('riding'); $('#hud').hidden = false; hudErrand(); document.activeElement?.blur(); });
}
function toMenu() { sound.voice.pause(); return warp(START, () => { G.state = 'menu'; G.mode = 'free'; me.v = 0; me.lat = 5.3; bike.style(false); body.classList.remove('riding'); $('#hud').hidden = true; }); }

addEventListener('keydown', e => {
  if (G.state !== 'ride' || dialogOpen() || e.metaKey || e.ctrlKey) return; keys.add(e.code); if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); if (e.repeat) return;
  const k = e.code; if (k === 'KeyC') { G.fp = !G.fp; snap = true; } else if (k === 'KeyE') G.auto = !G.auto; else if (k === 'KeyF') doPull(); else if (k === 'KeyM') open('map'); else if (k === 'KeyL') open('library'); else if (k === 'KeyO') open('sound'); else if (k === 'Space') sound.toggleVoice(); else if (k === 'Escape') toMenu();
});
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear()); addEventListener('resize', setup);
canvas.addEventListener('pointerdown', e => canvas.setPointerCapture(e.pointerId));
canvas.addEventListener('pointermove', e => { if (!e.buttons || G.state !== 'ride') return; G.look.x -= e.movementX * .005; G.look.y = clamp(G.look.y - e.movementY * .003, -.6, .35); G.look.t = 2.5; });

// ---------- loop ----------
function step(dt) {
  G.t += dt; uni.time.value = G.t; if (G.state === 'ride' && !dialogOpen()) G.rideT += dt;
  const paused = dialogOpen() && !G.auto; if (!warping && !paused) { ride(dt); traffic.update(dt, me, sky.now.night); }
  const c = place(paused ? 0 : dt); if (!warping) stream(1, 1, 5, 1); stops(); look(dt, c);
  sky.update(biomeF(me.s), pos, camera.position, v2.copy(vel).multiplyScalar(me.v), dt); shine.update(biomeF(me.s), groundC[Math.floor(biomeF(me.s)) % 7], sky.now.night); errands.update(G.t, pos, sky.now.night, G.mode !== 'fast'); sound.update(dt, me.v, me.thr, sky.now.rain, G.state === 'ride'); if (G.state === 'ride') hud(dt);
}
function draw() { if (composer) { bloom.strength = .1 + sky.now.night * .42; composer.render(); } else renderer.render(scene, camera); }
// If the picture can't keep up, lower the resolution a notch rather than stutter.
let fN = 0, fT0 = 0, tried = null, settled = false; function pace(t) { if (warping || document.hidden || t - last > 250) { fN = 0; fT0 = t; return; } fN++; if (t - fT0 > 2500) { const fps = fN / (t - fT0) * 1000; if (tried && fps < tried.fps * 1.12) { res = tried.res; settled = true; setup(); } // no gain: the display is capped, so keep the sharp picture
    else if (!settled && fps < 48 && res > .8) { tried = { fps, res }; res = Math.max(.8, res - .35); setup(); } else tried = null; fN = 0; fT0 = t; } }
let last = 0; function frame(t) { requestAnimationFrame(frame); pace(t); const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; step(dt); draw(); }
setup(); bike.style(false); traffic.reset(me.s, MODES.calm.cars);
fetch('api/library').then(r => r.json()).then(l => { own = ownStories(l.stories); if (l.music.length) sound.setPlaylist(l.music.map(f => ({ name: f.replace(/\.[^.]+$/, ''), url: 'music/' + encodeURIComponent(f) }))); }).catch(() => {});
await wait(30); await fill(); step(.016); draw(); body.classList.remove('loading'); requestAnimationFrame(frame);
window.game = { bike, shot: null, get res() { return res; }, G, me, step, draw, fill, warp, begin, toMenu, keys, renderer, scene, camera, sky, sound, traffic, errands, sOfBiome, doPull };
