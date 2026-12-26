// Three layers: the narrator, the music, and the ride itself (engine, wind, rain).
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('slowmiles.' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('slowmiles.' + k, JSON.stringify(v)); } catch {} } };
export { store };
export class Sound {
  constructor() {
    this.vol = store.get('vol', { voice: .95, music: .5, ride: .45 });
    this.voice = new Audio(); this.voice.preload = 'none'; this.track = new Audio(); this.playlist = []; this.ti = 0; this.story = null; this.part = 0; this.musicOn = true; this.duck = 1; this.error = '';
    this.voice.addEventListener('ended', () => this.skip(1));
    this.voice.addEventListener('playing', () => { this.error = ''; });
    this.voice.addEventListener('error', () => { if (this.story) this.error = 'Can’t reach this recording. Check your connection.'; });
    this.voice.addEventListener('timeupdate', () => { const t = this.voice.currentTime | 0; if (this.story && t && t % 5 === 0 && t !== this.saved) { this.saved = t; this.save(); } });
    this.track.addEventListener('ended', () => this.nextTrack());
  }
  save() { const p = store.get('progress', {}); p[this.story.id] = { part: this.part, t: this.voice.currentTime }; store.set('progress', p); }
  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const c = this.ctx = new AudioContext(), G = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
    this.master = G(1, c.destination); this.mg = G(0, this.master); this.rg = G(this.vol.ride, this.master);
    // soft reverb
    const len = c.sampleRate * 4, ir = c.createBuffer(2, len, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3; }
    const rv = c.createConvolver(); rv.buffer = ir; const rvg = G(.55, this.mg); rv.connect(rvg); this.send = G(1, rv); this.dry = G(.5, this.mg);
    // engine
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220; this.eg = G(0, this.rg); lp.connect(this.eg); this.elp = lp; this.osc = [1, 1.505, .5].map((m, i) => { const o = c.createOscillator(); o.type = i === 1 ? 'triangle' : 'sawtooth'; o.frequency.value = 40 * m; o.m = m; o.connect(lp); o.start(); return o; });
    // wind and rain from one noise loop
    const nb = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const noise = (type, f, q) => { const s = c.createBufferSource(); s.buffer = nb; s.loop = true; const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = G(0, this.rg); s.connect(b); b.connect(g); s.start(); return { b, g }; };
    this.wind = noise('bandpass', 300, .5); this.rain = noise('highpass', 2400, .3);
    this.nextChord = c.currentTime + .2; this.ci = 0;
    if (this.playlist.length && this.musicOn) this.playTrack();
  }
  setPlaylist(l) { this.playlist = l; if (this.ctx && l.length) this.playTrack(); }
  playTrack() { const t = this.playlist[this.ti % this.playlist.length]; this.track.src = t.url; if (this.musicOn) this.track.play().catch(() => {}); }
  nextTrack() { this.ti++; if (this.playlist.length) this.playTrack(); else this.ci += 2; }
  toggleMusic() { this.musicOn = !this.musicOn; if (this.playlist.length) this.musicOn ? (this.track.src ? this.track.play().catch(() => {}) : this.playTrack()) : this.track.pause(); return this.musicOn; }
  get trackName() { return !this.musicOn ? 'Music off' : this.playlist.length ? this.playlist[this.ti % this.playlist.length].name : 'Built-in ambient'; }
  // Built-in music: slow pads with a few plucked notes, so there is something calm before you add your own.
  compose() {
    const c = this.ctx; if (!this.musicOn || this.playlist.length) { this.nextChord = c.currentTime + .3; return; } if (c.currentTime < this.nextChord - .4) return;
    const CH = [[50, 57, 61, 66], [47, 54, 57, 62], [43, 50, 54, 59], [45, 52, 57, 61], [47, 54, 61, 64], [43, 50, 57, 62]], PL = [62, 64, 66, 69, 71, 74, 76, 78], f = n => 440 * 2 ** ((n - 69) / 12), t = Math.max(this.nextChord, c.currentTime + .05), D = 9.5;
    for (const [i, n] of CH[this.ci++ % CH.length].entries()) for (const dt of [-4, 4]) { const o = c.createOscillator(), g = c.createGain(), l = c.createBiquadFilter(); o.type = i ? 'triangle' : 'sine'; o.frequency.value = f(n); o.detune.value = dt; l.type = 'lowpass'; l.frequency.setValueAtTime(420, t); l.frequency.linearRampToValueAtTime(1000, t + 4); l.frequency.linearRampToValueAtTime(400, t + D); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.045, t + 3.2); g.gain.setValueAtTime(.045, t + D - 3); g.gain.linearRampToValueAtTime(0, t + D + 1.5); o.connect(l); l.connect(g); g.connect(this.send); g.connect(this.dry); o.start(t); o.stop(t + D + 1.6); }
    let u = t + 1; while (u < t + D) { if (Math.random() < .62) { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f(PL[Math.random() * PL.length | 0]); g.gain.setValueAtTime(0, u); g.gain.linearRampToValueAtTime(.05, u + .015); g.gain.exponentialRampToValueAtTime(.0004, u + 2.6); o.connect(g); g.connect(this.send); g.connect(this.dry); o.start(u); o.stop(u + 2.7); } u += 1.1875; }
    this.nextChord = t + D;
  }
  chime() { const c = this.ctx; if (!c) return; [74, 78, 81, 86].forEach((n, i) => { const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + i * .11; o.frequency.value = 440 * 2 ** ((n - 69) / 12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.09, t + .01); g.gain.exponentialRampToValueAtTime(.0005, t + 1.8); o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 2); }); }
  // narrator
  load(story, part, play = true) { this.story = story; const p = store.get('progress', {})[story.id]; const at = part === undefined ? p : null; this.part = part ?? p?.part ?? 0; if (this.part >= story.parts.length) this.part = 0; this.error = ''; this.voice.src = story.parts[this.part].url; if (at?.t > 3) this.voice.addEventListener('loadedmetadata', () => { this.voice.currentTime = Math.max(0, at.t - 3); }, { once: true }); if (play) this.voice.play().catch(() => {}); }
  toggleVoice() { if (!this.story) return; this.voice.paused ? this.voice.play().catch(() => {}) : this.voice.pause(); }
  skip(d) { if (!this.story) return; const n = this.part + d; if (n < 0 || n >= this.story.parts.length) { this.voice.pause(); return; } this.load(this.story, n); }
  seek(d) { if (this.story && isFinite(this.voice.duration)) this.voice.currentTime = Math.max(0, Math.min(this.voice.duration - 1, this.voice.currentTime + d)); }
  stopVoice() { this.voice.pause(); this.story = null; }
  update(dt, v, throttle, rain, riding) {
    const talking = this.story && !this.voice.paused; this.duck += ((talking ? .42 : 1) - this.duck) * Math.min(1, dt * 1.5);
    this.voice.volume = this.vol.voice; this.track.volume = Math.min(1, this.vol.music * this.duck); if (!this.ctx) return; this.compose();
    const t = this.ctx.currentTime, k = .12, gear = v < 9 ? v / 9 : v < 18 ? .45 + (v - 9) / 17 : v < 30 ? .5 + (v - 18) / 25 : .55 + (v - 30) / 80, f = 34 + gear * 62;
    this.mg.gain.setTargetAtTime(this.vol.music * this.duck * 1.5, t, .3); this.rg.gain.setTargetAtTime(this.vol.ride * (talking ? .6 : 1), t, .3);
    this.osc.forEach(o => o.frequency.setTargetAtTime(f * o.m, t, k)); this.elp.frequency.setTargetAtTime(150 + gear * 240 + throttle * 160, t, k); this.eg.gain.setTargetAtTime(riding ? .07 + throttle * .07 : 0, t, k * 2);
    this.wind.g.gain.setTargetAtTime(Math.min(.55, v * v / 3800) + .012, t, k); this.wind.b.frequency.setTargetAtTime(240 + v * 11, t, k); this.rain.g.gain.setTargetAtTime(rain * .07, t, .4);
  }
}
