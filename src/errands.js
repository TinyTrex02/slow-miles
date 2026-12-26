// Seven people, one long chain of small favours. Each delivery leads to the next, all the way around the loop.
import * as THREE from 'three';
import { makePerson, makePlace } from './models.js';
import { clearings, glowTexture } from './scenery.js';
import { roadAt, sOfBiome, heightAt } from './world.js';
export const PEOPLE = [
  { name: 'Ilse', job: 'the beekeeper', f: .32, place: 'bees', coat: '#d9a441', hat: '#efe2bd', gives: 'a jar of honey', line: 'First jar of the season. Take it up to Tam in the pines, would you?', thanks: 'Still warm! You carried this all the way round for me?' },
  { name: 'Tam', job: 'the ranger', f: 1.45, place: 'cabin', coat: '#4f6b45', hat: '#6b4b33', gives: 'a can of lamp oil', line: 'Brandt’s hut goes dark early up on the pass. This will keep his lamp lit.', thanks: 'Ilse’s honey. That’s my winter sorted.' },
  { name: 'Brandt', job: 'the hut keeper', f: 2.5, place: 'hut', coat: '#a4473a', hat: '#e9e4d8', gives: 'a bundle of letters', line: 'The post never makes it up here. Sumi at the tea house will pass these on.', thanks: 'Lamp oil! Now the walkers can find me again.' },
  { name: 'Sumi', job: 'at the tea house', f: 3.45, place: 'tea', coat: '#c8708a', hat: '#4d5a5e', gives: 'a tin of tea', line: 'Nadir watches the stars all night on the mesa. He forgets to drink anything.', thanks: 'Letters from the pass. Sit a minute, the blossom is falling.' },
  { name: 'Nadir', job: 'the stargazer', f: 4.5, place: 'scope', coat: '#4a5f8f', hat: '#d8b98a', gives: 'a polished lens', line: 'I ground this for Maren’s lighthouse. Mind the bumps.', thanks: 'Sumi’s tea. She knows me far too well.' },
  { name: 'Maren', job: 'the lighthouse keeper', f: 5.5, place: 'light', left: true, coat: '#e0b23c', hat: '#e0b23c', gives: 'a box of sea salt', line: 'Otis bakes through the night in the city. He swears by this salt.', thanks: 'Oh, that’s clear as water. The boats will thank you.' },
  { name: 'Otis', job: 'the night baker', f: 6.45, place: 'bakery', coat: '#e9e4d8', hat: '#f6f2e8', gives: 'a warm loaf', line: 'For Ilse, out on the plains. It’s her honey in the dough.', thanks: 'Sea salt, and you’re soaked. Come under the awning.' },
];
export class Errands {
  constructor(scene, store) {
    this.store = store; const sv = store.get('errands', { carrying: -1, done: 0 }); this.carrying = sv.carrying; this.done = sv.done; // carrying = index of the giver, -1 for nothing yet
    const ring = new THREE.MeshBasicMaterial({ map: glowTexture('round'), color: '#ffd27a', transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending });
    this.stops = PEOPLE.map((p, i) => {
      const s = sOfBiome(p.f), c = roadAt(s), side = p.left ? -1 : 1, g = new THREE.Group();
      const a = roadAt(s, c.hw + 3.1), person = makePerson(p.coat, p.hat); person.position.set(a.x, c.y - .3, a.z); person.rotation.y = c.h + Math.PI / 2 + .5; g.add(person);
      const off = p.place === 'light' ? 36 : p.place === 'bakery' ? 15 : 18, b = roadAt(s + (p.place === 'light' ? 40 : 24), side * (c.hw + off)), place = makePlace(p.place); place.position.set(b.x, heightAt(b.x, b.z) + .1, b.z); place.rotation.y = c.h + side * Math.PI / 2;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 7.5, 6, 18), new THREE.MeshLambertMaterial({ color: ['#8f7a45', '#4b5a3c', '#dfe7ee', '#8aa05c', '#b0693f', '#8a8763', '#33383e'][i] })); base.position.y = -3; base.receiveShadow = true; place.add(base); g.add(place);
      clearings.push({ x: b.x, z: b.z, r: 19 }, { x: a.x, z: a.z, r: 9 });
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2), ring); const q = roadAt(s, c.hw + 1); glow.position.set(q.x, c.y + .12, q.z); glow.renderOrder = 3; g.add(glow);
      const lamp = new THREE.PointLight('#ffb765', 0, 30, 1.6); lamp.position.set(a.x, c.y + 3, a.z); g.add(lamp);
      scene.add(g); return { ...p, i, s, group: g, person, glow, lamp, x: c.x, z: c.z };
    });
  }
  get target() { return this.carrying < 0 ? null : this.stops[(this.carrying + 1) % 7]; }
  wants(stop) { return this.carrying < 0 || this.target === stop; }
  visit(stop) {
    const first = this.carrying < 0, from = first ? null : this.stops[this.carrying]; if (!first) this.done++;
    this.carrying = stop.i; this.store.set('errands', { carrying: this.carrying, done: this.done }); const next = this.target;
    return { who: stop.name, thanks: first ? null : stop.thanks, line: stop.line, delivered: from?.gives, gives: stop.gives, next };
  }
  update(t, pos, night, on) {
    for (const s of this.stops) { const d = Math.hypot(s.x - pos.x, s.z - pos.z); s.group.visible = d < 1700; if (d > 400) { s.lamp.intensity = 0; continue; } const w = on && this.wants(s); s.glow.visible = w; s.glow.scale.setScalar(1 + Math.sin(t * 2) * .08); s.lamp.intensity = 10 + night * 50; s.person.userData.arm.rotation.z = w && d < 160 ? -.5 + Math.sin(t * 6) * .28 : -2.6; }
  }
}
