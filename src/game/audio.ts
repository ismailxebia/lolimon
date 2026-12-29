/** Semua suara disintesis langsung di WebAudio: tidak ada file audio. */
type Ctx = AudioContext;
const PELOG = [0, 120, 270, 540, 700, 800, 1000]; // sen

export class Sound {
  private c?: Ctx;
  private out!: GainNode;
  private sfx!: GainNode;
  private mus!: GainNode;
  private noiseBuf!: AudioBuffer;
  private timer?: ReturnType<typeof setInterval>;
  private next = 0;
  private stepI = 0;
  private muted = false;

  start(on: boolean) {
    if (!this.c) {
      try { this.c = new AudioContext(); } catch { return; }
      const c = this.c;
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.2;
      this.out = c.createGain();
      this.out.connect(comp).connect(c.destination);
      this.sfx = c.createGain(); this.sfx.gain.value = 0.85;
      this.mus = c.createGain(); this.mus.gain.value = 0.0001;
      // gema ruang batu
      const rev = c.createConvolver(), L = c.sampleRate * 2.2, b = c.createBuffer(2, L, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 3.2); }
      rev.buffer = b;
      const wet = c.createGain(); wet.gain.value = 0.26;
      this.sfx.connect(this.out); this.mus.connect(this.out);
      this.sfx.connect(rev); this.mus.connect(rev); rev.connect(wet).connect(this.out);
      this.noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
      const n = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
    }
    void this.c.resume();
    this.mute(!on);
  }
  mute(m: boolean) { this.muted = m; if (this.c) this.out.gain.setTargetAtTime(m ? 0 : 0.9, this.c.currentTime, 0.03); }
  dispose() { clearInterval(this.timer); clearInterval(this.petaTimer); void this.c?.close(); this.c = undefined; }

  private env(g: AudioParam, t: number, a: number, peak: number, d: number) { g.setValueAtTime(0.0001, t); g.exponentialRampToValueAtTime(peak, t + a); g.exponentialRampToValueAtTime(0.0001, t + a + d); }
  private noise(t: number, dur: number, type: BiquadFilterType, f0: number, f1: number, vol: number, q = 0.8, a = 0.005, dst = this.sfx) {
    const c = this.c!, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; s.loop = true;
    f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    this.env(g.gain, t, a, vol, dur);
    s.connect(f).connect(g).connect(dst);
    s.start(t, Math.random()); s.stop(t + dur + a + 0.05);
  }
  private tone(t: number, dur: number, type: OscillatorType, f0: number, f1: number, vol: number, a = 0.005, dst = this.sfx) {
    const c = this.c!, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(15, f1), t + dur);
    this.env(g.gain, t, a, vol, dur);
    o.connect(g).connect(dst);
    o.start(t); o.stop(t + dur + a + 0.05);
  }
  /** bilah gamelan: FM sederhana dengan rasio logam. */
  private bilah(t: number, f: number, vol: number, dur: number, idx = 2.4, dst = this.mus) {
    const c = this.c!, o = c.createOscillator(), m = c.createOscillator(), mg = c.createGain(), g = c.createGain();
    o.frequency.value = f; m.frequency.value = f * 2.76;
    mg.gain.setValueAtTime(f * idx, t); mg.gain.exponentialRampToValueAtTime(1, t + dur * 0.35);
    m.connect(mg).connect(o.frequency);
    this.env(g.gain, t, 0.003, vol, dur);
    o.connect(g).connect(dst);
    o.start(t); m.start(t); o.stop(t + dur + 0.1); m.stop(t + dur + 0.1);
  }
  private roar(t: number, base: number, dur: number, vol: number, grit: number) {
    const c = this.c!, g = c.createGain(), sh = c.createWaveShaper(), f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(), mix = c.createGain();
    const cv = new Float32Array(257); for (let i = 0; i < 257; i++) { const x = i / 128 - 1; cv[i] = Math.tanh(x * grit); }
    sh.curve = cv;
    for (const [r, v] of [[1, 0.5], [1.52, 0.3], [0.5, 0.5]]) {
      const o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), og = c.createGain();
      o.type = "sawtooth"; o.frequency.setValueAtTime(base * r * 0.8, t); o.frequency.linearRampToValueAtTime(base * r * 1.35, t + dur * 0.25); o.frequency.exponentialRampToValueAtTime(base * r * 0.55, t + dur);
      l.frequency.value = 27 + r * 9; lg.gain.value = base * 0.35; l.connect(lg).connect(o.frequency);
      og.gain.value = v; o.connect(og).connect(sh); o.start(t); l.start(t); o.stop(t + dur + 0.1); l.stop(t + dur + 0.1);
    }
    const n = c.createBufferSource(), ng = c.createGain(); n.buffer = this.noiseBuf; n.loop = true; ng.gain.value = 0.35; n.connect(ng).connect(sh); n.start(t); n.stop(t + dur + 0.1);
    f1.type = "bandpass"; f1.Q.value = 1.3; f1.frequency.setValueAtTime(base * 3, t); f1.frequency.linearRampToValueAtTime(base * 7, t + dur * 0.3); f1.frequency.linearRampToValueAtTime(base * 2.6, t + dur);
    f2.type = "lowpass"; f2.frequency.value = base * 5;
    sh.connect(f1).connect(mix); sh.connect(f2).connect(mix);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.07); g.gain.setValueAtTime(vol, t + dur * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    mix.connect(g).connect(this.sfx);
  }

  play(name: string, p = 1) {
    if (!this.c || this.muted) return;
    const t = this.c.currentTime + 0.005;
    switch (name) {
      case "select": this.bilah(t, 880, 0.07, 0.16, 1, this.sfx); break;
      case "ok": this.bilah(t, 660, 0.12, 0.3, 2, this.sfx); this.bilah(t + 0.07, 990, 0.12, 0.45, 2, this.sfx); break;
      case "perfect": this.bilah(t, 1320, 0.2, 0.7, 2.2, this.sfx); this.bilah(t + 0.05, 1980, 0.16, 0.9, 2.2, this.sfx); this.noise(t, 0.08, "highpass", 7000, 5000, 0.2); break;
      case "miss": this.tone(t, 0.16, "triangle", 190, 120, 0.22); break;
      case "tap": this.bilah(t, 440 + p * 520, 0.09, 0.16, 1.4, this.sfx); this.tone(t, 0.07, "sine", 150, 70, 0.35); break;
      case "guard": this.bilah(t, 392, 0.3, 1.1, 4.5, this.sfx); this.bilah(t, 587, 0.2, 0.9, 5, this.sfx); this.noise(t, 0.12, "highpass", 5200, 2400, 0.4); this.tone(t, 0.3, "sine", 140, 60, 0.7); break;
      case "whoosh": this.noise(t, 0.32, "bandpass", 500, 2600, 0.4, 1.2, 0.08); break;
      case "dash": this.noise(t, 0.5, "bandpass", 3200, 350, 0.55, 0.9, 0.03); this.tone(t, 0.35, "sine", 160, 50, 0.4); break;
      case "growl": this.roar(t, 62, 0.6, 0.2, 5); break;
      case "slash": this.noise(t, 0.16, "highpass", 6500, 1800, 0.42, 1, 0.004); this.tone(t, 0.12, "sawtooth", 1500, 300, 0.07); break;
      case "hit": this.noise(t, 0.14, "lowpass", 2600, 260, 0.75); this.tone(t, 0.18, "sine", 190, 48, 0.75); break;
      case "heavy": this.noise(t, 0.34, "lowpass", 3200, 120, 0.9); this.tone(t, 0.4, "sine", 150, 32, 1); this.noise(t, 0.06, "highpass", 5000, 3000, 0.4); break;
      case "boom": this.noise(t, 1.1, "lowpass", 2200, 60, 1); this.tone(t, 0.9, "sine", 110, 24, 1.1); break;
      case "mega":
        this.noise(t, 0.09, "highpass", 7000, 2500, 0.7); this.noise(t, 2.4, "lowpass", 3400, 45, 1.15); this.noise(t + 0.18, 1.8, "lowpass", 900, 50, 0.7, 0.8, 0.1);
        this.tone(t, 1.9, "sine", 130, 20, 1.3); this.tone(t, 0.3, "square", 70, 28, 0.4); break;
      case "fire": this.noise(t, p, "lowpass", 1900, 700, 0.75, 0.7, 0.08); this.noise(t, p, "bandpass", 480, 260, 0.6, 1.6, 0.1); for (let i = 0; i < p * 16; i++) this.noise(t + Math.random() * p, 0.05, "highpass", 3000, 2000, 0.18); break;
      case "roarLion": this.roar(t, 105, 1.35, 0.5, 7); this.noise(t, 1.1, "bandpass", 900, 380, 0.2, 1, 0.1); break;
      case "roarRhino": this.roar(t, 52, 1.6, 0.62, 9); this.tone(t, 1.5, "sine", 58, 30, 0.6, 0.1); break;
      // Layangga: dua ciutan cepat dan lonceng tas kurir.
      case "derik":
        for (let i=0; i<8; i++) {
          const mulai = t + i * 0.038;
          this.noise(mulai, 0.037, "bandpass", 4100 + i*83, 2350, 0.51, 1.8);
          this.tone(mulai, 0.026, "triangle", 1630, 770, 0.053);
        }
        break;
      case "sarpana":
        // Desis pendek, lalu siulan turun mengikuti gerak rahang.
        this.noise(t, 0.68, "bandpass", 7200, 2500, 0.46, 2.4, 0.09);
        this.tone(t, 0.18, "triangle", 480, 930, 0.12, 0.075);
        this.tone(t + 0.14, 0.47, "triangle", 930, 280, 0.16);
        for (let i = 0; i < 6; i++) this.noise(t + i * 0.054, 0.063, "highpass", 5100, 7500, 0.12);
        break;
      // Beluhima: dua dekut burung hantu yang dalam dan berongga, disusul denting es yang jatuh.
      case "beluhima":
        for (const [d, f, l, k] of [[0, 392, 0.17, 0.5], [0.27, 440, 0.62, 0.72]]) { this.tone(t + d, l, "sine", f * 0.93, f * 0.84, k, 0.05); this.tone(t + d, l * 0.9, "triangle", f * 0.94, f * 0.85, k * 0.24, 0.05); this.noise(t + d, l, "bandpass", f * 1.6, f * 1.3, k * 0.2, 5, 0.06); }
        for (let i = 0; i < 5; i++) this.tone(t + 0.5 + i * 0.07, 0.34, "sine", 2100 + ((i * 7) % 5) * 330, 2060 + ((i * 7) % 5) * 330, 0.05, 0.003);
        break;
      // Walangkaca: bibir gelas yang digosok, lalu sabitnya beradu cepat.
      case "walangkaca":
        for (const [f, d] of [[784, 0], [1175, 0.06], [1571, 0.13]]) this.tone(t + d, 0.95, "sine", f, f * 1.012, 0.15, 0.16);
        for (let i = 0; i < 7; i++) { const q = t + 0.24 + i * 0.045; this.noise(q, 0.02, "bandpass", 5200 + (i % 3) * 700, 4200, 0.4, 5, 0.001); this.bilah(q, 2900 + (i % 2) * 640, 0.045, 0.12, 1.4, this.sfx); } break;
      /** keping jatuh ke lantai batu: makin keras makin terang. */
      case "denting": { const f = 1900 + Math.random() * 3200; this.bilah(t, f, 0.035 + 0.075 * p, 0.14 + 0.34 * p, 1.3, this.sfx); this.tone(t, 0.2 + 0.2 * p, "sine", f * 1.51, f * 1.5, 0.03 * p + 0.01, 0.001); this.noise(t, 0.012, "highpass", 6200, 4600, 0.22 * p + 0.04, 0.8, 0.001); break; }
      /** keping terpasang di tempatnya; nadanya naik mengikuti pelog. */
      case "susun": { const n = Math.floor(p * 13), f = 523 * Math.pow(2, Math.floor(n / 7)) * Math.pow(2, PELOG[n % 7] / 1200); this.bilah(t, f, 0.16, 0.7, 1.6, this.sfx); this.tone(t, 0.5, "sine", f * 2, f * 2, 0.05, 0.003); break; }
      case "gelas": for (const [r, k] of [[1, 0.16], [1.5, 0.1], [2.01, 0.07]]) this.tone(t, p, "sine", 440 * r, 523 * r, k, p * 0.45); break;
      case "gongKaca": this.gong(t, 0.9); for (const [i, n] of [0, 2, 4, 6].entries()) this.bilah(t + i * 0.03, 1046 * Math.pow(2, PELOG[n] / 1200), 0.13, 2.4, 1.8, this.sfx); break;
      case "dengung": this.tone(t, p, "sawtooth", 92, 118, 0.09, p * 0.25); this.noise(t, p, "bandpass", 1900, 2600, 0.12, 2.5, p * 0.25); break;
      // satu dekut bernada, makin tinggi tiap ketukan
      case "dekut": { const f = 330 * (1 + p * 0.34); this.tone(t, 0.26, "sine", f, f * 0.9, 0.8, 0.018); this.tone(t, 0.22, "triangle", f * 1.005, f * 0.9, 0.24, 0.02); this.noise(t, 0.2, "bandpass", f * 1.7, f * 1.4, 0.24, 5, 0.02); this.tone(t + 0.02, 0.4, "sine", f * 6, f * 5.96, 0.06, 0.004); break; }
      // es pecah: denting pendek bernada acak di atas desis kaca
      case "es": this.noise(t, 0.09, "highpass", 5200, 3000, 0.34 * p, 0.8, 0.002); for (let i = 0; i < 6; i++) { const f = 1700 + Math.random() * 2600; this.tone(t + i * 0.022, 0.2 + Math.random() * 0.2, "sine", f, f * 0.985, 0.11 * p, 0.002); } break;
      // angin badai salju: dua siulan yang naik turun di atas deru rendah. p = lamanya
      case "anginEs": this.noise(t, p, "bandpass", 420, 1500, 0.42, 3.2, p * 0.4); this.noise(t + p * 0.15, p * 0.85, "bandpass", 1900, 760, 0.2, 7, p * 0.35); this.noise(t, p, "lowpass", 260, 120, 0.5, 0.7, p * 0.3); break;
      // satu kepakan sayap besar: udara terhempas, lalu bulunya berdesir
      case "kepakBesar": this.noise(t, 0.34, "lowpass", 760, 90, 0.95 * p, 0.8, 0.05); this.tone(t + 0.03, 0.26, "sine", 92, 36, 0.6 * p, 0.03); for (let i = 0; i < 6; i++) this.noise(t + 0.09 + i * 0.03, 0.05, "bandpass", 1900 - i * 160, 900, 0.09 * p, 1.1, 0.01); break;
      case "kaldera":
        this.gong(t, 0.57);
        this.tone(t, 2.1, "sine", 56, 119, 0.52, 1.55);
        [392, 466, 587, 784].forEach((f, i) => this.bilah(t + 0.31 * i, f, 0.14, 1.8, 2.5, this.sfx));
        this.noise(t, 2.1, "bandpass", 130, 3900, 0.38, 2.6, 1.62);
        break;
      case "layangga":
        for (const d of [0, 0.19]) {
          this.tone(t + d, 0.14, "triangle", 640 + 720 * d, 1440, 0.19, 0.035);
          this.tone(t + d + 0.075, 0.12, "sine", 1440, 760, 0.13);
        }
        this.bilah(t + 0.34, 1174, 0.15, 0.74, 3.1, this.sfx);
        this.bilah(t + 0.47, 1568, 0.1, 0.6, 3.1, this.sfx);
        break;
      case "cap":
        this.noise(t, 0.11, "lowpass", 1750, 230, 0.48);
        this.tone(t, 0.15, "triangle", 225, 78, 0.55);
        this.bilah(t + 0.045, 784 * (1 + p * 0.16), 0.18, 0.62, 2.5, this.sfx);
        break;
      case "topan":
        this.noise(t, p, "bandpass", 270, 1600, 0.48, 1.8, p * 0.5);
        this.noise(t, p, "bandpass", 1100, 320, 0.32, 3, p * 0.32);
        this.tone(t, p, "sine", 64, 260, 0.3, p * 0.7);
        break;
      // ---- Merakara: pekik merak, kertas, kuas, tinta, nada aksara, kitab
      case "merak":
        for (const [d, f0, f1, f2, l] of [[0, 560, 1080, 700, 0.34], [0.36, 620, 1320, 640, 0.8]]) {
          const c = this.c, o = c.createOscillator(), o2 = c.createOscillator(), b = c.createBiquadFilter(), g = c.createGain();
          o.type = "sawtooth"; o2.type = "square"; b.type = "bandpass"; b.Q.value = 2.2; b.frequency.setValueAtTime(f0 * 2, t + d); b.frequency.linearRampToValueAtTime(f1 * 2, t + d + l * 0.4); b.frequency.linearRampToValueAtTime(f2 * 1.6, t + d + l);
          for (const [q, m] of [[o, 1], [o2, 0.502]] as const) { q.frequency.setValueAtTime(f0 * m, t + d); q.frequency.exponentialRampToValueAtTime(f1 * m, t + d + l * 0.35); q.frequency.exponentialRampToValueAtTime(f2 * m, t + d + l); q.connect(b); q.start(t + d); q.stop(t + d + l + 0.1); }
          this.env(g.gain, t + d, 0.04, 0.3, l); b.connect(g).connect(this.sfx);
        }
        break;
      case "kertas": for (let i = 0; i < 5 + p * 6; i++) this.noise(t + i * 0.045 + Math.random() * 0.02, 0.05, "bandpass", 3200 + Math.random() * 2600, 1500, 0.32, 1.6, 0.004); break;
      case "kuas": this.noise(t, 0.2, "bandpass", 900 + p * 900, 2600 + p * 1200, 0.5, 1.4, 0.03); this.bilah(t, 523 * Math.pow(2, PELOG[Math.min(6, Math.round(p * 6))] / 1200), 0.12, 0.5, 2, this.sfx); break;
      case "tinta": this.tone(t, 0.34, "sine", 340, 64, 0.55, 0.004); this.tone(t + 0.07, 0.2, "sine", 520, 130, 0.25, 0.004); this.noise(t, 0.3, "lowpass", 900, 160, 0.55, 1.2); break;
      case "aksara": this.bilah(t, 523 * Math.pow(2, PELOG[[0, 3, 4, 6][p] ?? 0] / 1200), 0.24, 0.8, 2.2, this.sfx); break;
      case "cincin": { // tiap lingkar ekor terbuka: nada naik, hentakan makin dalam
        const f = 262 * Math.pow(2, PELOG[[0, 2, 3, 4, 6][p] ?? 0] / 1200) * (p > 2 ? 2 : 1);
        this.bilah(t, f, 0.3, 1.5, 2.6, this.sfx); this.bilah(t + 0.03, f * 1.5, 0.16, 1.2, 2, this.sfx); this.tone(t, 0.5 + p * 0.1, "sine", 96 - p * 8, 30, 0.6 + p * 0.12); this.noise(t, 0.4, "bandpass", 700 + p * 300, 3600, 0.3, 1, 0.12);
        for (let i = 0; i < 7; i++) this.noise(t + i * 0.022, 0.03, "bandpass", 3000 + i * 260, 1800, 0.16, 1.8, 0.002);
        break;
      }
      case "tatap": this.gong(t, 0.75); this.bilah(t, 1174, 0.16, 1.8, 3.4, this.sfx); this.bilah(t + 0.02, 1244, 0.13, 1.8, 3.4, this.sfx); this.tone(t, 1.2, "sine", 55, 41, 0.8, 0.02); break;
      case "papan": this.noise(t, 0.05, "highpass", 2600, 1400, 0.5); this.noise(t, 0.45, "lowpass", 1100, 60, 1.1); this.tone(t, 0.55, "sine", 98, 28, 1.2); this.tone(t, 0.1, "square", 150, 60, 0.3); break;
      case "lidi": this.noise(t, 0.05, "bandpass", 1500 + p * 2400, 900 + p * 900, 0.65, 1.6, 0.002); this.tone(t, 0.06, "triangle", 260 + p * 420, 150 + p * 200, 0.4, 0.002); break;
      case "derit": this.tone(t, p, "sawtooth", 38, 74, 0.13, p * 0.5); this.noise(t, p, "bandpass", 260, 760, 0.55, 7, p * 0.4); for (let i = 0; i < p * 9; i++) this.noise(t + Math.random() * p, 0.06, "bandpass", 500 + Math.random() * 500, 300, 0.4, 5, 0.004); this.tone(t, p, "sine", 110, 440, 0.1, p * 0.85); break;
      case "banting":
        this.noise(t, 0.05, "highpass", 3400, 1500, 1.2); this.noise(t, 0.16, "bandpass", 1100, 420, 1.2, 0.8, 0.002); this.noise(t, 2.2, "lowpass", 2400, 40, 1.25); this.noise(t + 0.22, 1.9, "lowpass", 700, 45, 0.6, 0.8, 0.16);
        this.tone(t, 2.1, "sine", 112, 18, 1.5); this.tone(t, 0.22, "square", 66, 24, 0.5); this.gong(t + 0.02, 0.7);
        break;
      // ---- map: langkah di empat permukaan, ayam, sayap, ikan, tanda seru, kaca pecah
      case "langkah-tanah": this.noise(t, 0.07, "lowpass", 900 + Math.random() * 300, 240, 0.2 * p, 0.8, 0.004); this.noise(t + 0.02, 0.06, "bandpass", 2600 + Math.random() * 900, 1500, 0.055 * p, 1.2, 0.006); break;
      case "langkah-rumput": this.noise(t, 0.12, "bandpass", 3400 + Math.random() * 1200, 1800, 0.095 * p, 0.8, 0.02); this.noise(t, 0.06, "lowpass", 620, 200, 0.13 * p); break;
      case "langkah-batu": this.noise(t, 0.035, "bandpass", 1900 + Math.random() * 500, 900, 0.24 * p, 1.6, 0.002); this.tone(t, 0.05, "triangle", 230 + Math.random() * 40, 120, 0.11 * p, 0.002); break;
      case "langkah-kayu": this.tone(t, 0.1, "triangle", 165 + Math.random() * 45, 82, 0.3 * p, 0.002); this.noise(t, 0.045, "bandpass", 760, 420, 0.2 * p, 2, 0.002); break;
      case "huruf": this.tone(t, 0.028, "triangle", 340 + Math.random() * 90, 260, 0.045, 0.002); break;
      case "seru": this.bilah(t, 988, 0.2, 0.35, 2, this.sfx); this.bilah(t + 0.06, 1480, 0.18, 0.5, 2, this.sfx); break;
      // monster imut: mengeong kecil, berkicau, mencicit
      case "imut-singabara": this.tone(t, 0.13, "triangle", 470, 820, 0.15 * p, 0.03); this.tone(t + 0.11, 0.2, "triangle", 820, 520, 0.13 * p, 0.02); this.tone(t + 0.02, 0.24, "sine", 940, 1120, 0.05 * p, 0.04); break;
      case "imut-merakara": for (const d of [0, 0.13, 0.22]) this.tone(t + d, 0.09, "sine", 1500 + d * 1400, 2100 + d * 900, 0.11 * p, 0.012); break;
      case "imut-layangga": for (const d of [0, 0.12]) { this.tone(t + d, 0.1, "triangle", 980 + d * 1600, 1620, 0.12 * p, 0.015); } break;
      case "imut-beluhima": for (const [d, f, l] of [[0, 620, 0.09], [0.14, 700, 0.2]]) { this.tone(t + d, l, "sine", f * 0.94, f, 0.3 * p, 0.02); this.tone(t + d, l, "triangle", f * 0.94, f, 0.07 * p, 0.02); } break;
      case "kepak": for (let i = 0; i < 7; i++) this.noise(t + p * 0.12 + i * 0.055, 0.045, "bandpass", 1500 - i * 80, 700, 0.12 * (1 - i / 9), 0.9, 0.008); break;
      case "ayam": for (let i = 0; i < 4; i++) { const f = 620 + Math.random() * 260; this.tone(t + i * 0.09, 0.07, "sawtooth", f, f * 1.5, 0.045, 0.008); } this.noise(t, 0.3, "bandpass", 1300, 700, 0.1, 1, 0.02); break;
      case "cipratan": this.noise(t, 0.22, "bandpass", 1500, 600, 0.24 * p, 0.8, 0.01); this.tone(t + 0.02, 0.1, "sine", 420, 880, 0.08 * p); this.tone(t + 0.13, 0.08, "sine", 620, 1240, 0.05 * p); break;
      case "pecah":
        this.noise(t, 0.06, "highpass", 5200, 3000, 0.95, 0.7, 0.002); this.noise(t, 0.9, "lowpass", 1800, 60, 0.8); this.tone(t, 0.7, "sine", 120, 26, 0.9);
        for (let i = 0; i < 26; i++) { const q = t + Math.pow(Math.random(), 1.6) * 1.1, f = 1800 + Math.random() * 4600; this.bilah(q, f, 0.05 * (1 - (q - t) * 0.6), 0.18 + Math.random() * 0.3, 1.2, this.sfx); }
        break;
      case "kacaRetak": // satu pukulan pada kaca: benturan tumpul, lalu retakan merambat berderak
        this.noise(t, 0.045, "highpass", 3600, 2200, 0.55 + p * 0.4, 0.8, 0.001); this.tone(t, 0.22, "sine", 190, 48, 0.4 + p * 0.45, 0.002); this.noise(t, 0.16, "lowpass", 900, 120, 0.5 * p, 0.8, 0.002);
        for (let i = 0; i < 7 + p * 17; i++) { const q = t + 0.015 + Math.pow(Math.random(), 1.5) * (0.1 + p * 0.3); this.noise(q, 0.007 + Math.random() * 0.012, "bandpass", 3200 + Math.random() * 5200, 2600, 0.34 * (0.5 + p * 0.5), 3, 0.001); if (i % 3 === 0) this.bilah(q, 2300 + Math.random() * 3600, 0.022 * (0.5 + p), 0.09 + Math.random() * 0.1, 2.2, this.sfx); } break;
      case "kacaPecah": // meledak: dentum, semburan pecahan, lalu denting serpih yang jatuh lama
        this.tone(t, 0.95, "sine", 135, 24, 1, 0.002); this.noise(t, 0.5, "lowpass", 2600, 70, 0.95, 0.8, 0.002); this.noise(t, 0.1, "highpass", 4200, 2600, 1, 0.7, 0.001); this.noise(t + 0.03, 0.55, "highpass", 6400, 3400, 0.5, 0.7, 0.01); this.noise(t + 0.18, 1.1, "bandpass", 5200, 7400, 0.12, 1.4, 0.3);
        for (let i = 0; i < 58; i++) { const q = t + 0.02 + Math.pow(Math.random(), 1.7) * 2.3, u = q - t, f = 1700 + Math.random() * 5600; this.bilah(q, f, 0.05 * Math.max(0.16, 1 - u * 0.42), 0.12 + Math.random() * 0.34, 1.1 + Math.random(), this.sfx); if (i % 2) this.noise(q, 0.012, "highpass", 6000, 4200, 0.2 * Math.max(0.12, 1 - u * 0.45), 0.9, 0.001); } break;
      /* adegan gerbang */
      case "raungKala": // raungan bertumpuk: dada batu, tenggorokan, dan gema yang turun
        this.roar(t, 36, 2.5 * Math.max(0.6, p), 0.7 * p, 11); this.roar(t + 0.05, 55, 2.1 * Math.max(0.6, p), 0.42 * p, 8); this.roar(t + 0.16, 27, 2.8 * Math.max(0.6, p), 0.5 * p, 14); this.tone(t, 2.4, "sine", 62, 21, 0.9 * p, 0.12); this.noise(t + 0.1, 2.2, "bandpass", 420, 130, 0.5 * p, 1.1, 0.2); this.gong(t, 0.5 * p); break;
      case "rantai": for (let i = 0; i < 11; i++) { const q = t + Math.pow(i / 11, 1.5) * 0.55 + Math.random() * 0.02; this.bilah(q, 780 + Math.random() * 1500, 0.085 * (1 - i / 14), 0.1 + Math.random() * 0.14, 4.6, this.sfx); this.noise(q, 0.03, "highpass", 4200, 2600, 0.16); } break;
      case "batu": this.noise(t, 0.05 + p * 0.05, "bandpass", 1500 - p * 900, 300, 0.42 * p, 1.1, 0.002); this.noise(t, 0.12 + p * 0.3, "lowpass", 900 - p * 420, 70, 0.6 * p, 0.8, 0.003); this.tone(t, 0.1 + p * 0.2, "sine", 170 - p * 90, 34, 0.55 * p, 0.003); break;
      case "detak": for (const [d, k] of [[0, 1], [0.21, 0.7]]) { this.tone(t + d, 0.26, "sine", 66, 31, 1.15 * k, 0.012); this.noise(t + d, 0.12, "lowpass", 220, 60, 0.4 * k, 0.8, 0.01); } break;
      case "gumam": this.tone(t, p, "sine", 41, 36, 0.42, p * 0.3); this.tone(t, p, "sawtooth", 55, 49, 0.045, p * 0.4); this.tone(t, p, "sine", 58.5, 51, 0.24, p * 0.35); this.noise(t, p, "bandpass", 190, 120, 0.22, 3, p * 0.4); break;
      case "petir": this.noise(t, 0.05, "highpass", 6200, 2600, 0.8 * p, 0.7, 0.001); this.noise(t + 0.02, 0.3, "bandpass", 2600, 500, 0.5 * p, 0.8, 0.002); this.noise(t + 0.08, 1.7, "lowpass", 520, 50, 0.75 * p, 0.8, 0.03); break;
      case "retakBatu": this.noise(t, 0.05, "highpass", 3800, 1500, 0.7, 0.8, 0.001); this.noise(t + 0.03, 0.22, "bandpass", 1300, 380, 0.6, 1.4, 0.002); this.bilah(t, 523 * Math.pow(2, PELOG[Math.min(6, Math.round(p * 6))] / 1200), 0.2, 1.1, 2.4, this.sfx); break;
      case "runtuh": this.noise(t, p, "lowpass", 480, 60, 1, 0.8, 0.05); for (let i = 0; i < p * 14; i++) { const q = t + 0.15 + Math.pow(Math.random(), 1.4) * p, k = Math.random(); this.noise(q, 0.06 + k * 0.2, "lowpass", 1100 - k * 700, 90, 0.4, 0.8, 0.003); this.tone(q, 0.12 + k * 0.1, "sine", 150 - k * 70, 38, 0.3, 0.003); } break;
      case "rumble": this.noise(t, p, "lowpass", 170, 70, 0.9, 0.7, 0.35); break;
      // segel langit menghantam bumi: gong besar di atas dentum yang turun panjang
      case "segelJatuh": this.tone(t, 1.9, "sine", 118, 19, 1.2, 0.002); this.noise(t, 1.5, "lowpass", 2400, 45, 1, 0.8, 0.002); this.noise(t, 0.09, "highpass", 4600, 2200, 0.7, 0.7, 0.001); this.gong(t, 0.95); this.gong(t + 0.09, 0.5); [0, 3, 6].forEach((n, i) => this.bilah(t + i * 0.03, 196 * Math.pow(2, PELOG[n] / 1200), 0.22, 2.4, 3.6, this.sfx)); break;
      // tersedot: angin dan nada yang naik lalu putus mendadak; p = lamanya
      case "sedot": this.noise(t, p, "bandpass", 180, 6200, 0.62, 1.8, p * 0.92); this.tone(t, p, "sawtooth", 42, 420, 0.11, p * 0.9); this.tone(t, p, "sine", 70, 1180, 0.2, p * 0.92); for (let i = 0; i < 18; i++) { const u = Math.sqrt((i + 1) / 18); this.noise(t + u * p * 0.97, 0.03, "bandpass", 1200 + u * 5200, 2600, 0.26 * u, 2.2, 0.002); } break;
      // celah terbuka: sapuan naik, dengung rendah, lalu denting; p = seberapa besar
      case "portal": this.noise(t, 0.9, "bandpass", 260, 4200, 0.4 * p, 1.6, 0.5); this.tone(t, 1.1, "sine", 58, 132, 0.4 * p, 0.3); this.tone(t, 0.9, "triangle", 196, 784, 0.12 * p, 0.6); [0, 3, 6, 4].forEach((n, i) => this.bilah(t + 0.5 + i * 0.07, 784 * Math.pow(2, PELOG[n] / 1200), 0.09 * p, 1.2, 2.4, this.sfx)); break;
      case "charge": this.tone(t, p, "sawtooth", 80, 640, 0.09, p * 0.7); this.tone(t, p, "sine", 220, 1760, 0.12, p * 0.8); this.noise(t, p, "bandpass", 300, 5200, 0.26, 2.2, p * 0.8); break;
      case "buff": [0, 3, 4, 6].forEach((n, i) => this.bilah(t + i * 0.08, 523 * Math.pow(2, PELOG[n] / 1200), 0.14, 0.7, 2, this.sfx)); break;
      case "spike": this.noise(t, 0.2, "bandpass", 700 * (0.7 + p), 260, 0.8, 1.4); this.tone(t, 0.16, "triangle", 130 * (0.7 + p), 46, 0.6); break;
      case "land": this.noise(t, 0.24, "lowpass", 700, 90, 0.65); this.tone(t, 0.26, "sine", 105, 34, 0.75); break;
      case "fall": this.tone(t, 0.65, "sine", 1250, 170, 0.2, 0.05); this.noise(t, 0.65, "bandpass", 3600, 420, 0.6, 1, 0.2); break;
      case "intro": this.gong(t, 0.7); this.noise(t, 3.5, "lowpass", 260, 90, 0.35, 0.7, 1); [0, 1, 4, 3, 1, 0].forEach((n, i) => this.bilah(t + 0.7 + i * 0.36, 262 * Math.pow(2, PELOG[n] / 1200), 0.12, 1.8, 2, this.sfx)); break;
      case "win": this.gong(t, 0.5); [0, 2, 3, 4, 6, 7].forEach((n, i) => this.bilah(t + i * 0.13, 392 * Math.pow(2, (PELOG[n % 7] + (n > 6 ? 1200 : 0)) / 1200), 0.17, 1.4, 2.2, this.sfx)); break;
      case "lose": this.gong(t, 0.6); [4, 3, 1, 0].forEach((n, i) => this.bilah(t + i * 0.32, 196 * Math.pow(2, PELOG[n] / 1200), 0.16, 1.8, 1.6, this.sfx)); break;
    }
  }
  private gong(t: number, v: number, dst = this.sfx) {
    for (const [r, k] of [[1, 1], [1.48, 0.5], [2.03, 0.35], [2.74, 0.2]]) this.tone(t, 3.6 / r, "sine", 66 * r, 63 * r, v * k, 0.012, dst);
    this.noise(t, 0.3, "lowpass", 800, 100, v * 0.4, 0.8, 0.005, dst);
  }

  music(on: boolean) {
    if (!this.c) return;
    this.mus.gain.setTargetAtTime(on ? 0.34 : 0.0001, this.c.currentTime, on ? 0.4 : 0.5);
    clearInterval(this.timer); this.timer = undefined;
    if (!on) return;
    this.next = this.c.currentTime + 0.1;
    this.stepI = 0;
    this.timer = setInterval(() => { while (this.c && this.next < this.c.currentTime + 0.25) { this.seq(this.stepI++, this.next); this.next += 60 / 140 / 4; } }, 70);
  }
  /** musik menyingkir sebentar supaya benturan besar terdengar sendirian. */
  redam(sec: number) {
    if (!this.c || !this.timer) return;
    const t = this.c.currentTime, g = this.mus.gain;
    g.cancelScheduledValues(t); g.setTargetAtTime(0.012, t, 0.05); g.setTargetAtTime(0.34, t + sec, 0.7);
  }
  private seq(i: number, t: number) {
    const s = i % 16, bar = Math.floor(i / 16) % 8, m = this.mus;
    const f = (n: number, oct = 0) => 220 * Math.pow(2, (PELOG[((n % 7) + 7) % 7] + 1200 * (oct + Math.floor(n / 7))) / 1200);
    const root = [0, 0, 3, 3, 1, 1, 4, 0][bar];
    if (i % 128 === 0) this.gong(t, 0.9, m);
    else if (s === 0 && bar % 2 === 0) this.gong(t, 0.35, m);
    // kendang
    if ([0, 6, 10].includes(s) || (bar % 4 === 3 && s > 11)) this.tone(t, 0.2, "sine", 150, 48, 0.95, 0.003, m);
    if ([4, 12].includes(s)) { this.noise(t, 0.15, "bandpass", 1700, 700, 0.6, 1, 0.003, m); this.tone(t, 0.1, "triangle", 260, 140, 0.35, 0.003, m); }
    if ([3, 7, 9, 14, 15].includes(s)) this.tone(t, 0.07, "triangle", 420, 250, 0.2, 0.002, m);
    if (s % 2 === 0) this.noise(t, 0.035, "highpass", 8200, 7000, s % 4 === 2 ? 0.2 : 0.1, 1, 0.002, m);
    // bas
    if ([0, 3, 6, 8, 11, 14].includes(s)) this.tone(t, 0.2, "sawtooth", f(root, -2), f(root, -2) * 0.995, 0.24, 0.005, m);
    // saron bersahutan
    const pat = [[0, 2, 4, 2, 3, 2, 4, 6], [4, 3, 2, 3, 0, 2, 3, 1], [6, 4, 3, 4, 2, 4, 3, 0], [7, 6, 4, 3, 4, 3, 1, 0]][bar % 4];
    if (s % 2 === 0) this.bilah(t, f(root + pat[s / 2], 1), 0.17, 0.42);
    else if (bar > 3) this.bilah(t, f(root + pat[(s - 1) / 2] + 2, 2), 0.06, 0.25);
    // balungan panjang
    if (s % 8 === 0 && bar > 1) this.bilah(t, f([0, 4, 3, 1, 0, 6, 4, 3][bar] + (s ? 1 : 0), 0), 0.22, 1.6, 1.4);
  }

  /* ---------- kampung: gamelan pelan, suling, burung, air, dan api ---------- */
  private petaTimer?: ReturnType<typeof setInterval>;
  private alam?: { bus: GainNode; terjun: GainNode; air: GainNode; api: GainNode; src: AudioBufferSourceNode[] };
  private nadaP = 0; private burungT = 0; private apiT = 0;
  /** `malam` = situs galian: jangkrik dan burung hantu jauh, musiknya hanya beberapa nada. */
  peta(on: boolean, malam = false) {
    if (!this.c) return;
    const c = this.c, t = c.currentTime;
    clearInterval(this.petaTimer); this.petaTimer = undefined;
    if (!on) { if (this.alam) { const a = this.alam; a.bus.gain.cancelScheduledValues(t); a.bus.gain.setTargetAtTime(0.0001, t, 0.25); a.src.forEach((q) => q.stop(t + 1.5)); this.alam = undefined; } this.mus.gain.setTargetAtTime(0.0001, t, 0.3); return; }
    if (!this.alam) {
      const bus = c.createGain(), src: AudioBufferSourceNode[] = []; bus.gain.value = 0.0001; bus.connect(this.out);
      const aliran = (type: BiquadFilterType, f: number, q: number) => { const s = c.createBufferSource(), l = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noiseBuf; s.loop = true; s.playbackRate.value = 0.8 + Math.random() * 0.3; l.type = type; l.frequency.value = f; l.Q.value = q; g.gain.value = 0; s.connect(l).connect(g).connect(bus); s.start(t, Math.random()); src.push(s); return g; };
      const angin = aliran("bandpass", 320, 0.5); angin.gain.value = 0.05; // angin selalu ada, sangat pelan
      this.alam = { bus, terjun: aliran("lowpass", 1100, 0.4), air: aliran("bandpass", 1500, 0.9), api: aliran("bandpass", 520, 0.8), src };
    }
    this.alam.bus.gain.cancelScheduledValues(t); this.alam.bus.gain.setTargetAtTime(0.8, t, 0.8);
    this.mus.gain.cancelScheduledValues(t); this.mus.gain.setTargetAtTime(0.27, t, 1.1);
    this.next = t + 0.5; this.nadaP = 0;
    this.petaTimer = setInterval(() => { while (this.c && this.next < this.c.currentTime + 0.3) { if (malam) this.seqMalam(this.nadaP++, this.next); else this.seqPeta(this.nadaP++, this.next); this.next += 60 / 76 / 2; } if (malam) this.jangkrik(); else this.kicau(); }, 90);
  }
  /** musik kampung berhenti, angin mereda: sesaat sebelum Ki Arga menghentak. */
  petaRedam() { if (!this.c) return; const t = this.c.currentTime; clearInterval(this.petaTimer); this.petaTimer = undefined; this.mus.gain.setTargetAtTime(0.0001, t, 0.35); this.alam?.bus.gain.setTargetAtTime(0.25, t, 0.5); }
  /** 0..1 kedekatan pemain ke air terjun, air, dan api unggun. */
  jarak(terjun: number, air: number, api: number) {
    if (!this.c || !this.alam) return; const t = this.c.currentTime, a = this.alam;
    a.terjun.gain.setTargetAtTime(terjun * terjun * 0.3, t, 0.2); a.air.gain.setTargetAtTime(air * air * 0.05, t, 0.2); a.api.gain.setTargetAtTime(api * 0.05, t, 0.2);
    if (api > 0.1 && t > this.apiT) { this.apiT = t + 0.05 + Math.random() * 0.3; if (!this.muted) this.noise(t, 0.02, "highpass", 2400 + Math.random() * 2600, 1800, 0.12 * api, 1, 0.002); }
  }
  private kicau() {
    if (!this.c || this.muted || this.c.currentTime < this.burungT) return; const t = this.c.currentTime; this.burungT = t + 1.6 + Math.random() * 4.5;
    const f = 2300 + Math.random() * 1500, n = 2 + Math.floor(Math.random() * 4), v = 0.012 + Math.random() * 0.02; for (let i = 0; i < n; i++) this.tone(t + i * (0.09 + Math.random() * 0.05), 0.07, "sine", f * (1 + Math.random() * 0.2), f * (0.82 + Math.random() * 0.5), v, 0.012);
  }
  private jangkrik() {
    if (!this.c || this.muted || this.c.currentTime < this.burungT) return; const t = this.c.currentTime; this.burungT = t + 0.45 + Math.random() * 0.9;
    const f = 4100 + Math.random() * 700, n = 5 + Math.floor(Math.random() * 6), v = 0.006 + Math.random() * 0.01; for (let i = 0; i < n; i++) this.tone(t + i * 0.034, 0.02, "sine", f, f * 0.985, v, 0.006); if (Math.random() < 0.05) this.play("dekut", 0.12);
  }
  /** malam di situs: dengung rendah, beberapa bilah yang jatuh satu-satu, dan suling jauh. */
  private seqMalam(i: number, t: number) {
    const m = this.mus, s = i % 32, f = (n: number, o = 0) => 196 * Math.pow(2, (PELOG[((n % 7) + 7) % 7] + 1200 * o) / 1200); if (i % 64 === 0) this.gong(t, 0.34, m); if (s === 0) { this.tone(t, 12, "sine", 98, 98, 0.16, 3, m); this.tone(t, 12, "sine", f(4, -1), f(4, -1), 0.08, 4, m); }
    if ([2, 5, 9, 14, 18, 21, 27].includes(s)) this.bilah(t, f([0, 4, 3, 6, 1, 3, 0][(i * 5 + (i >> 5)) % 7], 1), 0.13, 2.6, 1.6, m); if (s === 12 && i > 20) this.suling(t, f(4, 1), 1.5, 0.07); if (s === 16 && i > 20) this.suling(t, f(3, 1), 2.2, 0.06);
  }
  /** suling: nada sinus dengan napas dan getar, masuk pelan. */
  private suling(t: number, f: number, dur: number, vol: number) {
    const c = this.c!, o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), g = c.createGain(), o2 = c.createOscillator(), g2 = c.createGain();
    o.frequency.setValueAtTime(f * 0.965, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.09); l.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.011, t + Math.min(0.6, dur * 0.6)); l.connect(lg).connect(o.frequency);
    o2.type = "triangle"; o2.frequency.value = f * 2; g2.gain.value = 0.12; o2.connect(g2).connect(g);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.08); g.gain.setValueAtTime(vol * 0.85, t + dur * 0.75); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.12);
    o.connect(g).connect(this.mus); for (const q of [o, l, o2]) { q.start(t); q.stop(t + dur + 0.2); } this.noise(t, dur, "bandpass", f * 2, f * 2, vol * 0.13, 3, 0.05, this.mus);
  }
  private seqPeta(i: number, t: number) {
    const m = this.mus, s = i % 8, bar = Math.floor(i / 8) % 16, f = (n: number, o = 0) => 196 * Math.pow(2, (PELOG[((n % 7) + 7) % 7] + 1200 * (o + Math.floor(n / 7))) / 1200), dasar = [0, 0, 4, 3, 1, 3, 4, 0][bar % 8];
    if (i % 64 === 0) this.gong(t, 0.5, m); else if (s === 0 && bar % 2 === 0) this.gong(t, 0.16, m);
    // gender: arpeggio pelan dua oktaf
    const pola = [0, 2, 4, 6, 4, 2, 3, 1][s]; this.bilah(t + (s % 2 ? 0.02 : 0), f(dasar + pola, s % 4 === 3 ? 2 : 1), s % 2 ? 0.05 : 0.085, 1.5, 1.3); if (s === 0) this.bilah(t, f(dasar, 0), 0.17, 2.6, 1.1);
    if (s === 4) this.bilah(t, f(dasar + 4, 0), 0.09, 2, 1.1);
    // suling: dua kalimat bersahutan, lalu jeda
    const lagu: Record<number, [number, number]> = { 32: [4, 3], 35: [6, 1], 36: [7, 3], 40: [6, 2], 42: [4, 2], 44: [3, 4], 52: [3, 1], 53: [4, 1], 54: [3, 2], 56: [1, 3], 60: [0, 5], 96: [7, 3], 99: [9, 1], 100: [8, 2], 102: [7, 2], 104: [6, 4], 108: [4, 3], 112: [3, 2], 114: [4, 2], 116: [1, 3], 120: [0, 6] };
    const L = lagu[i % 128]; if (L) this.suling(t, f(L[0], 1), L[1] * (60 / 76 / 2) * 0.92, 0.12);
    // kendang batangan sangat lembut
    if (bar > 3 && (s === 0 || s === 5)) this.tone(t, 0.22, "sine", 118, 62, 0.22, 0.004, m); if (bar > 3 && s === 3) this.tone(t, 0.06, "triangle", 380, 260, 0.06, 0.003, m);
  }
}
