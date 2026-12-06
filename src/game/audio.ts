// Procedural WebAudio sound engine – every sound is synthesized, no assets.
type SfxName =
  | 'pop' | 'popBig' | 'blimpPop' | 'dart' | 'bolt' | 'gun' | 'snipe' | 'boom' | 'boomBig' | 'thump'
  | 'zap' | 'freeze' | 'flame' | 'laser' | 'plasma' | 'rail' | 'orbital' | 'whoosh' | 'clink'
  | 'place' | 'upgrade' | 'sell' | 'click' | 'wave' | 'leak' | 'win' | 'lose' | 'ability' | 'coin' | 'magic' | 'glue' | 'saw'
  | 'firework' | 'tick' | 'buzz' | 'fanfare' | 'achieve' | 'slice' | 'match' | 'ding' | 'go' | 'bonus' | 'whistle';

class Audio {
  ctx: AudioContext | null = null;
  master!: GainNode;
  sfxBus!: GainNode;
  musicBus!: GainNode;
  comp!: DynamicsCompressorNode;
  noise!: AudioBuffer;
  sfxOn = true;
  musicOn = false; // music is permanently off
  last: Record<string, number> = {};
  active: Record<string, number> = {};
  musicTimer: number | null = null;
  musicStep = 0;
  musicCfg = { root: 60, tempo: 112, scale: [0, 2, 4, 7, 9] };
  nextNote = 0;

  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      const AC = (window as any).AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AC();
    } catch { return; }
    const c = this.ctx!;
    this.comp = c.createDynamicsCompressor();
    this.comp.threshold.value = -18; this.comp.ratio.value = 6;
    this.master = c.createGain(); this.master.gain.value = 0.7;
    this.sfxBus = c.createGain(); this.sfxBus.gain.value = 0.55;
    this.musicBus = c.createGain(); this.musicBus.gain.value = 0.22;
    this.sfxBus.connect(this.comp); this.musicBus.connect(this.comp);
    this.comp.connect(this.master); this.master.connect(c.destination);
    const len = c.sampleRate * 1.5;
    this.noise = c.createBuffer(1, len, c.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }

  setSfx(on: boolean) { this.sfxOn = on; }
  setMusic(on: boolean) {
    this.musicOn = false; void on;
    if (!on) this.stopMusic();
  }

  private env(g: GainNode, t: number, a: number, peak: number, dcy: number) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dcy);
  }
  private osc(type: OscillatorType, f0: number, f1: number, dur: number, vol: number, t = 0, bus?: AudioNode) {
    const c = this.ctx!; const now = c.currentTime + t;
    const o = c.createOscillator(); const g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, now);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + dur);
    this.env(g, now, 0.005, vol, dur);
    o.connect(g); g.connect(bus ?? this.sfxBus);
    o.start(now); o.stop(now + dur + 0.05);
  }
  private nz(dur: number, vol: number, filt: BiquadFilterType, f0: number, f1: number, q = 1, t = 0) {
    const c = this.ctx!; const now = c.currentTime + t;
    const s = c.createBufferSource(); s.buffer = this.noise;
    const f = c.createBiquadFilter(); f.type = filt; f.Q.value = q;
    f.frequency.setValueAtTime(f0, now); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), now + dur);
    const g = c.createGain(); this.env(g, now, 0.004, vol, dur);
    s.connect(f); f.connect(g); g.connect(this.sfxBus);
    s.start(now, Math.random() * 0.5); s.stop(now + dur + 0.05);
  }

  play(name: SfxName, vol = 1) {
    if (!this.ctx || !this.sfxOn || this.ctx.state !== 'running') return;
    const now = performance.now();
    const gap: Record<string, number> = { pop: 28, dart: 45, gun: 40, clink: 80, flame: 90, zap: 50, laser: 60, coin: 60, boom: 60, saw: 120, glue: 70, magic: 50 };
    if (now - (this.last[name] ?? 0) < (gap[name] ?? 30)) return;
    this.last[name] = now;
    const r = 0.9 + Math.random() * 0.2;
    switch (name) {
      case 'pop':
        this.osc('sine', 900 * r, 300 * r, 0.06, 0.25 * vol);
        this.nz(0.04, 0.18 * vol, 'highpass', 2500, 1500, 0.7);
        break;
      case 'popBig':
        this.osc('triangle', 500 * r, 120, 0.12, 0.35 * vol);
        this.nz(0.1, 0.25 * vol, 'bandpass', 1800, 600, 1.2);
        break;
      case 'blimpPop':
        this.osc('sawtooth', 160, 40, 0.6, 0.35 * vol);
        this.nz(0.7, 0.5 * vol, 'lowpass', 3000, 100, 0.8);
        this.osc('square', 80, 30, 0.5, 0.2 * vol, 0.05);
        break;
      case 'dart': this.nz(0.05, 0.12 * vol, 'bandpass', 4000 * r, 2000, 3); break;
      case 'bolt': this.nz(0.12, 0.2 * vol, 'bandpass', 1200 * r, 400, 2); this.osc('triangle', 220, 110, 0.08, 0.15 * vol); break;
      case 'gun': this.nz(0.045, 0.16 * vol, 'highpass', 1800 * r, 900, 1); this.osc('square', 180 * r, 80, 0.03, 0.06 * vol); break;
      case 'snipe': this.nz(0.25, 0.35 * vol, 'lowpass', 6000, 300, 1); this.osc('sawtooth', 300, 60, 0.12, 0.2 * vol); break;
      case 'boom':
        this.nz(0.45, 0.45 * vol, 'lowpass', 1400 * r, 80, 1);
        this.osc('sine', 120 * r, 35, 0.35, 0.45 * vol);
        break;
      case 'boomBig':
        this.nz(1.2, 0.7 * vol, 'lowpass', 2200, 50, 0.9);
        this.osc('sine', 90, 25, 1, 0.7 * vol);
        this.osc('sawtooth', 60, 25, 0.8, 0.2 * vol, 0.03);
        break;
      case 'thump': this.osc('sine', 140 * r, 40, 0.25, 0.5 * vol); this.nz(0.15, 0.2 * vol, 'lowpass', 600, 80); break;
      case 'zap':
        for (let i = 0; i < 3; i++) this.osc('sawtooth', 1200 * Math.random() + 400, 100 + Math.random() * 300, 0.06, 0.08 * vol, i * 0.025);
        this.nz(0.12, 0.15 * vol, 'highpass', 5000, 2000, 2);
        break;
      case 'freeze':
        this.nz(0.35, 0.18 * vol, 'highpass', 6000, 3000, 4);
        [1568, 2093, 2637].forEach((f, i) => this.osc('sine', f * r, f * r, 0.25, 0.05 * vol, i * 0.03));
        break;
      case 'flame': this.nz(0.2, 0.12 * vol, 'bandpass', 900 * r, 500, 0.8); break;
      case 'laser': this.osc('sawtooth', 1800 * r, 400, 0.15, 0.08 * vol); this.osc('sine', 900 * r, 300, 0.15, 0.1 * vol); break;
      case 'plasma': this.osc('square', 400 * r, 1200, 0.12, 0.1 * vol); this.osc('sine', 200, 600, 0.2, 0.15 * vol); break;
      case 'rail':
        this.osc('sawtooth', 3000, 200, 0.3, 0.2 * vol);
        this.nz(0.35, 0.3 * vol, 'bandpass', 3000, 400, 2);
        this.osc('sine', 80, 40, 0.3, 0.3 * vol);
        break;
      case 'orbital':
        this.osc('sawtooth', 2400, 120, 0.7, 0.15 * vol);
        this.osc('sine', 1200, 60, 0.7, 0.2 * vol);
        break;
      case 'whoosh': this.nz(0.4, 0.22 * vol, 'bandpass', 400 * r, 1600, 1.5); break;
      case 'clink': this.osc('triangle', 2400 * r, 2200, 0.08, 0.08 * vol); break;
      case 'place': this.osc('sine', 220, 110, 0.15, 0.35 * vol); this.nz(0.1, 0.2 * vol, 'lowpass', 1200, 200); this.osc('triangle', 660, 660, 0.08, 0.12, 0.05); break;
      case 'upgrade': [523, 659, 784, 1047].forEach((f, i) => this.osc('triangle', f, f, 0.18, 0.16 * vol, i * 0.06)); break;
      case 'sell': [784, 523].forEach((f, i) => this.osc('triangle', f, f, 0.12, 0.14 * vol, i * 0.07)); break;
      case 'click': this.osc('sine', 880, 660, 0.05, 0.12 * vol); break;
      case 'coin': this.osc('square', 1318, 1318, 0.06, 0.06 * vol); this.osc('square', 1760, 1760, 0.12, 0.06 * vol, 0.05); break;
      case 'wave':
        [392, 523, 659].forEach((f, i) => this.osc('sawtooth', f, f, 0.35, 0.08 * vol, i * 0.08));
        this.osc('sine', 196, 196, 0.6, 0.15 * vol);
        break;
      case 'leak': this.osc('square', 300, 120, 0.25, 0.12 * vol); break;
      case 'win': [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => this.osc('triangle', f, f, 0.3, 0.16, i * 0.12)); break;
      case 'lose': [392, 349, 311, 262].forEach((f, i) => this.osc('sawtooth', f, f * 0.98, 0.45, 0.12, i * 0.25)); break;
      case 'ability':
        this.osc('sawtooth', 200, 1600, 0.5, 0.12 * vol);
        this.nz(0.6, 0.2 * vol, 'bandpass', 500, 4000, 2);
        break;
      case 'magic': this.osc('sine', 1200 * r, 1800 * r, 0.12, 0.08 * vol); this.osc('triangle', 600 * r, 900 * r, 0.12, 0.06 * vol); break;
      case 'glue': this.nz(0.1, 0.12 * vol, 'lowpass', 600, 200, 4); break;
      case 'saw': this.osc('sawtooth', 140 * r, 160 * r, 0.12, 0.04 * vol); break;
      case 'firework':
        this.osc('sine', 300, 2400, 0.5, 0.06 * vol);
        this.nz(0.9, 0.35 * vol, 'lowpass', 4000, 200, 0.7, 0.5);
        for (let i = 0; i < 6; i++) this.nz(0.05, 0.12 * vol, 'highpass', 6000, 3000, 1, 0.55 + Math.random() * 0.5);
        break;
      case 'tick': this.osc('square', 1600, 1600, 0.04, 0.08 * vol); break;
      case 'buzz': this.osc('sawtooth', 140, 110, 0.35, 0.16 * vol); this.osc('square', 147, 117, 0.35, 0.1 * vol); break;
      case 'fanfare': [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach((f, i) => { this.osc('square', f, f, 0.16, 0.07 * vol, i * 0.09); this.osc('triangle', f / 2, f / 2, 0.2, 0.08 * vol, i * 0.09); }); break;
      case 'achieve': [784, 988, 1175, 1568].forEach((f, i) => this.osc('triangle', f, f, 0.25, 0.14 * vol, i * 0.07)); this.osc('sine', 2093, 2093, 0.5, 0.06 * vol, 0.28); break;
      case 'slice': this.nz(0.16, 0.22 * vol, 'bandpass', 2500 * r, 6000, 3); this.osc('sine', 1800 * r, 600, 0.1, 0.05 * vol); break;
      case 'match': [0, 4, 7].forEach((s, i) => this.osc('triangle', 660 * Math.pow(2, s / 12) * r, 660 * Math.pow(2, s / 12) * r, 0.16, 0.1 * vol, i * 0.04)); break;
      case 'ding': this.osc('sine', 1760, 1760, 0.5, 0.16 * vol); this.osc('sine', 2637, 2637, 0.35, 0.06 * vol); break;
      case 'go': this.osc('square', 880, 880, 0.3, 0.12 * vol); this.osc('square', 1320, 1320, 0.3, 0.06 * vol); break;
      case 'bonus': [1047, 1319, 1568, 2093].forEach((f, i) => this.osc('square', f, f, 0.08, 0.06 * vol, i * 0.04)); break;
      case 'whistle': this.osc('sine', 600, 2200, 0.5, 0.08 * vol); break;
    }
  }

  /** Musical pop: step through the current music scale so combos play a melody. */
  noteStep(step: number, vol = 1, type: OscillatorType = 'triangle') {
    if (!this.ctx || !this.sfxOn || this.ctx.state !== 'running') return;
    const now = performance.now();
    if (now - (this.last['note'] ?? 0) < 25) return;
    this.last['note'] = now;
    const sc = this.musicCfg.scale;
    const oct = Math.floor(step / sc.length), deg = ((step % sc.length) + sc.length) % sc.length;
    const midi = this.musicCfg.root + 12 + sc[deg] + oct * 12;
    const f = 440 * Math.pow(2, (Math.min(midi, 108) - 69) / 12);
    this.osc(type, f, f, 0.22, 0.13 * vol);
    this.osc('sine', f * 2, f * 2, 0.12, 0.04 * vol);
  }
  /** Rising pump squeak for Pump It (k = 0..1 inflation). */
  squeak(k: number) {
    if (!this.ctx || !this.sfxOn || this.ctx.state !== 'running') return;
    const now = performance.now();
    if (now - (this.last['sq'] ?? 0) < 90) return;
    this.last['sq'] = now;
    const f = 220 + k * 900;
    this.osc('sawtooth', f, f * 1.05, 0.09, 0.05);
    this.nz(0.08, 0.05, 'bandpass', 1200 + k * 2000, 800, 4);
  }

  // ─── Music: a simple generative groove (bass + chords + arpeggio + hats) ───
  startMusic(cfg?: { root: number; tempo: number; scale: number[] }) {
    if (cfg) this.musicCfg = cfg;
    if (!this.ctx || !this.musicOn) return;
    this.stopMusic();
    this.musicStep = 0;
    this.nextNote = this.ctx.currentTime + 0.1;
    this.musicTimer = window.setInterval(() => this.schedule(), 50);
  }
  stopMusic() { if (this.musicTimer) clearInterval(this.musicTimer); this.musicTimer = null; }

  private note(midi: number, t: number, dur: number, type: OscillatorType, vol: number, cutoff = 2400) {
    const c = this.ctx!;
    const o = c.createOscillator(); const g = c.createGain(); const f = c.createBiquadFilter();
    o.type = type; o.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
    f.type = 'lowpass'; f.frequency.value = cutoff;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f); f.connect(g); g.connect(this.musicBus);
    o.start(t); o.stop(t + dur + 0.05);
  }
  private schedule() {
    const c = this.ctx!; if (!c) return;
    const { root, tempo, scale } = this.musicCfg;
    const sixteenth = 60 / tempo / 4;
    const prog = [0, 5, 3, 4]; // scale-degree roots of a 4-bar progression
    while (this.nextNote < c.currentTime + 0.2) {
      const s = this.musicStep;
      const bar = Math.floor(s / 16) % 4;
      const deg = prog[bar] % scale.length;
      const chordRoot = root + scale[deg];
      const t = this.nextNote;
      if (s % 4 === 0) this.note(chordRoot - 24, t, sixteenth * 3, 'triangle', 0.3, 600);
      if (s % 8 === 6) this.note(chordRoot - 12, t, sixteenth * 1.5, 'triangle', 0.18, 800);
      if (s % 16 === 0) [0, 2, 4].forEach((k) => this.note(root + scale[(deg + k) % scale.length] + (deg + k >= scale.length ? 12 : 0), t, sixteenth * 14, 'sine', 0.05, 1500));
      if (s % 2 === 0) {
        const pattern = [0, 2, 4, 2, 1, 3, 4, 3];
        const k = pattern[(s / 2) % 8];
        const n = root + 12 + scale[(deg + k) % scale.length];
        this.note(n, t, sixteenth * 1.6, 'square', 0.035, 1800);
      }
      // hats
      if (s % 2 === 1) {
        const src = c.createBufferSource(); src.buffer = this.noise;
        const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7000;
        const g = c.createGain(); g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
        src.connect(f); f.connect(g); g.connect(this.musicBus); src.start(t, Math.random()); src.stop(t + 0.06);
      }
      // kick
      if (s % 8 === 0) {
        const o = c.createOscillator(); const g = c.createGain();
        o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.15);
        g.gain.setValueAtTime(0.4, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
        o.connect(g); g.connect(this.musicBus); o.start(t); o.stop(t + 0.25);
      }
      this.nextNote += sixteenth;
      this.musicStep++;
    }
  }
}

export const audio = new Audio();
