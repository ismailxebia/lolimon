/** CANDI WENING saat dikunjungi: pindah tempat, matahari rendah keemasan, prasasti yang bisa dibaca, dian, kabut lembah, dan kelopak kamboja. */
import * as THREE from "three";
import { Actor } from "../sprite";
import { Tokoh } from "../tokoh/piksel";
import { cermin } from "./air";
import { ambang, bangunCandi, type IsiCandi } from "./candiBangun";
import { Halangan, L2, tepiAir, tinggi } from "./denah";
import * as C from "./denahCandi";
import * as H from "./denahHutan";
import { batuPertama } from "./batuWening";
import { mintaAir } from "./kendiNaga";
import { kendiPenuh, sudah } from "./tahapAir";
import { PERCIK } from "./pancuran";
import { PENGHUNI } from "./penghuniCandi";
import type { Orang, Peta } from "./peta";

const V = THREE.Vector3, v = (x: number, y: number, z: number) => new V(x, y, z), rnd = (a: number, b: number) => a + Math.random() * (b - a);
/** matahari rendah di kiri depan: bayangan tiang memanjang ke kanan layar, dan sinarnya menyapu relief dari samping. */
export const MATAHARI_CANDI = v(-0.74, 0.57, 0.36).normalize();
/** enam titik jatuh cahaya: [x, z, jari-jari]; jalur ke mataharinya lewat di sela tiang. */
export const SOROT_CANDI = ([[-2.2, -3.6, 1.2], [3.4, -4.6, 1.1], [-8.4, -4.2, 1.1], [0.4, 6.2, 1.35], [5.0, 0.6, 1.15], [-9.2, 3.6, 1.0]] as const).map(([x, z, r]): [number, number, number] => [x + C.HX, z, r]);
/** warna tirai saat berganti tempat: jingga redup, seperti menutup mata menghadap matahari. */
const TIRAI = [0.075, 0.038, 0.022] as const;
const PRASASTI = ["Kalpataru tumbuh di dinding ini sejak batu pertama diletakkan.", "Kartu suci dipahat dari batu yang sama. Bawalah dengan hati-hati.", "Duduklah sampai matahari menyentuh teras. Candi ini senang ditemani."];

/** baris aksara yang sedang ditunjuk pada detik ke-`t` gerak membaca (lihat PEMBACA): tiga sapuan, masing-masing dua baris. */
const telunjuk = (t: number) => { for (const [i, [a, b]] of [[1.7, 3.0], [3.5, 4.9], [5.4, 6.7]].entries()) if (t < b + 0.45) return t < a ? i * 2 : i * 2 + 2 * Math.min(1, (t - a) / (b - a)); return 6 + (t - 7.15) * 1.6; };

export class Candi {
  rintang = new Halangan(C.WILAYAH); isi!: IsiCandi;
  /** Nyi Kenanga dan para Wira. */
  orang: Orang[] = []; private hidup: Tokoh[] = [];
  private pernah = false; /** 0..1: huruf prasasti menyala. */ baca = 0; /** 0..1: pelataran meredup untuk adegan. */ sorotan = 0; /** 0..1: kedua sendang bercahaya biru dari dasarnya. */ nyala = 0; private T = { api: 0, bunga: 0, debu: 0 };
  private pintu!: ReturnType<typeof ambang>;
  /** pembicara tanpa badan: balonnya menempel di batu. */
  private batu = { name: "batu", height: 1.9, pos: v(0, 0, 0), at: (_: number, y: number) => this.batu.pos.clone().setY(this.batu.pos.y + y) } as unknown as Actor;
  constructor(private p: Peta) {}

  private huni(dir: THREE.Vector3) {
    for (const d of PENGHUNI) {
      // tiap orang punya badan sendiri: arah hadap dan geraknya berbeda pada saat yang sama
      const t = new Tokoh(this.p.g.renderer, d.badan), a = new Actor(d.id, { meta: t.meta, color: t.color, aux: t.aux, live: t }, this.p.scene, dir, { near: 0.3, blob: 1.15, height: 1.72 }), x = C.HX + d.x, y = tinggi(x, d.z); this.hidup.push(t);
      a.place(x, y, d.z, d.hadap); a.lantai = y; a.hemat = 5; a.mat.u.uKey.value = 1.02; a.group.visible = false; this.orang.push({ a, d, ke: 0, diam: 0, sibuk: false, badan: this.rintang.tambahBulat(x, d.z, 0.2, true) });
    }
  }
  buang() { for (const t of this.hidup) t.buang(); }
  pulih() { this.baca = this.sorotan = this.nyala = 0; }
  /** dipanggil tiap pindah tempat. Yang sedang dimainkan pemain tidak muncul dua kali. */
  tampil(ya: boolean) { for (const [i, o] of this.orang.entries()) { o.a.visible = !(o.d.id === "kenanga" && this.p.g.store.state.trainer === "kenanga"); o.sibuk = false; o.a.facing = o.d.hadap; o.a.speed = 1; o.a.pos.set(C.HX + PENGHUNI[i].x, tinggi(C.HX + PENGHUNI[i].x, o.d.z), o.d.z); o.a.lantai = o.a.pos.y; if (ya) o.a.play(o.d.gerak!, { fase: PENGHUNI[i].fase }); o.a.group.visible = ya && o.a.visible; } }
  async bangun(jeda: () => Promise<void>, dir: THREE.Vector3) {
    const p = this.p; this.huni(dir); this.isi = await bangunCandi(this.rintang, p.lod, p.g.camera, p.batu, jeda);
    cermin(this.isi.air.reflektor, p.lod);
    p.scene.add(this.isi.grup); this.isi.grup.visible = false; this.tampil(false);
  }
  /** sisi hutannya, dibangun bersama hutan. */
  pasangAmbang() {
    const p = this.p;
    // jalan belakang: reruntuhan kecil di hutan menjadi ambang yang bisa dilewati. Kotak penghalangnya diganti dua kaki dan dinding belakang.
    this.pintu = ambang(p.batu); p.hutan.isi.grup.add(this.pintu.grup); const k = p.hutan.rintang.kotak, A = H.AMBANG, i = k.findIndex((q) => Math.abs((q.x0 + q.x1) / 2 - H.HX - 10.3) < 0.01 && Math.abs((q.z0 + q.z1) / 2 + 9.5) < 0.01); if (i >= 0) k.splice(i, 1);
    for (const [x0, x1, z0, z1] of [[8.75, A.x - A.w, -10.3, -8.72], [A.x + A.w, 11.86, -10.3, -8.72], [8.75, 11.86, -10.5, -9.85]]) k.push({ x0: H.HX + x0, x1: H.HX + x1, z0, z1 });
  }

  /* ---------- keluar dan masuk ---------- */
  get terbuka() { return this.p.hasil === "win"; }
  async masuk(dari: "kampung" | "hutan") {
    const p = this.p, q = dari === "kampung" ? C.GERBANG.tiba : C.TANGGA_BARAT.tiba;
    await p.hutan.tirai(() => {
      p.pindah("candi"); this.isi.palang.visible = !this.terbuka; p.hutan.taruh(C.HX + q.x, q.z, dari === "kampung" ? Math.PI : Math.PI / 2); p.hutan.sebut("Candi Wening", "Reruntuhan di balik gerbang", p.tujuan("Baca prasasti di antara dua pilar"));
      if (this.pernah) { p.lepas(); return; }
      // kunjungan pertama: kamera turun pelan dari puncak pilar ke pemain
      this.pernah = true; const id = p.adegan, awal = v(C.HX, 6.2, -6.4); p.kam.f.copy(awal); p.kam.h = 17; p.arahan = { f: () => v(C.HX, 3.6, -5.2), h: 15.6, ikut: true, cepat: 0.7, tajam: true };
      void p.g.wait(2.3).then(() => { if (id === p.adegan) p.lepas(); });
    }, TIRAI, "candi");
  }
  private async keHutan() { const p = this.p; await p.hutan.tirai(() => { p.pindah("hutan"); p.hutan.taruh(H.HX + H.AMBANG.x, -7.7, 0); p.lepas(); p.hutan.sebut("Alas Wingit", "Hutan di barat kampung", p.tujuan("Cari monster liar di rumput tinggi")); }, TIRAI, "duel"); }
  private async keKampung() { const p = this.p; await p.hutan.tirai(() => { p.pindah("kampung"); p.hutan.taruh(7.5, -10.5, 0); p.lepas(); p.hutan.sebut("Kampung Lereng Arga", "Kaki gerbang candi", "Gerbang terbuka. Candi Wening bisa dikunjungi kapan saja"); }, TIRAI, "duel"); }

  /* ---------- yang bisa dibaca ---------- */
  private get diPrasasti() { return Math.hypot(this.p.pemain.pos.x - C.HX - C.PRASASTI.x, (this.p.pemain.pos.z - C.PRASASTI.z) * 0.9) < 1.6; }
  private get diPalang() { const a = this.p.pemain.pos; return !this.terbuka && a.z > 11.7 && Math.abs(a.x - C.HX) < 2; }
  private ajakan() { return this.p.terdekat() ? null : this.diPrasasti ? "Baca prasasti" : this.diPalang ? "Periksa palang" : null; }
  sapa() { const o = this.p.terdekat(); if (o && o !== "arga") void this.p.obrol(o); else if (this.diPrasasti) void this.bacakan("Prasasti", PRASASTI, v(C.HX + C.PRASASTI.x, C.TERAS.t, C.PRASASTI.z - 0.3)); else if (this.diPalang) void this.bacakan("Palang batu", ["Palangnya terkunci dari sisi kampung. Ki Arga yang memegang gerbangnya."], v(C.HX, -0.4, 13.7)); }
  private async bacakan(nama: string, teks: string[], titik: THREE.Vector3) {
    const p = this.p, { g } = p, S = g.store, id = ++p.adegan; p.berhenti(); p.kunci = true; this.batu.pos.copy(titik); p.arahan = { f: () => p.pemain.pos.clone().lerp(titik, 0.5).add(v(0, 1.3, 0)), h: 11.2, ikut: true, cepat: 2.4 }; void p.hadapkan(p.pemain, titik);
    if (nama === "Prasasti") { g.sound.play("charge", 0.5); void g.tween(0.9, (k) => (this.baca = k)); }
    for (const t of teks) { p.pembicara = this.batu; S.set({ balon: { id: Date.now() + Math.random(), nama, teks: t }, ajak: null, ajakan: null }); await new Promise<void>((ok) => p.tungguJawab(() => ok())); if (id !== p.adegan) return; }
    void g.tween(1.6, (k) => (this.baca = Math.min(this.baca, 1 - k))); p.lepas();
  }

  /* ---------- tiap frame ---------- */
  suasana() {
    const p = this.p, T = p.g.time, c = (h: string) => new THREE.Color(h); p.suasana();
    // matahari keemasan, bayangannya hijau toska dan tetap terbaca
    p.surya.color.set("#ffb869"); p.surya.intensity = 13.5; p.langit.color.set("#7fc0cc"); p.langit.groundColor.set("#a09a8c"); p.langit.intensity = 1.42; p.balik.color.set("#a4cfe0"); p.balik.intensity = 0.75;
    const f = p.scene.fog as THREE.Fog; f.color.set("#dcb79c"); f.near = p.jarakKam + 6; f.far = p.jarakKam + 50;
    const A = p.atap.u; A.uAtas.value.set("#8c93bd"); A.uBawah.value.set("#ecc7a6"); A.uAwan.value.set("#fff0d6"); A.uTeduh.value.set("#c0a3b4"); A.uGunung.value.set("#a07f92"); A.uTurun.value = 0.2; A.uBulan.value = 1;
    const W = this.isi.air; W.uSurya.value.set("#ffe0a8"); W.uDalam.value.set("#1f6f7c"); W.uDangkal.value.set("#8fb8a0");
    // adegan batu: matahari tertahan sebentar, sendangnya yang menerangi
    const s = this.sorotan, y = this.nyala; if (s > 0) { p.surya.intensity *= 1 - 0.5 * s; p.langit.intensity *= 1 - 0.34 * s; f.color.lerp(c("#5f7f9c"), 0.4 * s); } if (y > 0) { W.uDalam.value.lerp(c("#3fb4ff"), 0.85 * y).multiplyScalar(1 + 0.9 * y); W.uDangkal.value.lerp(c("#9fe0ff"), 0.7 * y); }
    const P = C.PRASASTI; p.gaib.position.set(C.HX + P.x, C.TERAS.t + 1.5, P.z + 0.8); p.gaib.color.set("#ffb45a"); p.gaib.intensity = 3 + this.baca * 16; p.unggun.intensity = 0; if (y > 0.02) { p.gaib.position.set(C.HX + C.KOLAM.x, 0.7, C.KOLAM.z); p.gaib.color.set("#62b8ff"); p.gaib.intensity = 16 * y; }
    this.isi.pijar.value = 0.34 + 0.1 * Math.sin(T * 1.3) + this.baca * 0.6;
    // aksara menyala satu-satu mengikuti telunjuk Nyi Kenanga: dua baris tiap sapuan, seirama kliplnya
    { const o = this.orang[0]; this.isi.telunjuk.value = o.a.visible && !o.sibuk && o.a.playing === "idleKhas" ? telunjuk(o.a.fase * 10) : -9; }
    p.sinar.atur(c("#ffc674").multiplyScalar(0.5), 0.6, 0); p.awan.u.uKelam.value = 0.3;
    const G = p.g.post; G.rona = { ...G.rona!, gelap: new THREE.Color().setRGB(0.0, 0.008, 0.013), terang: new THREE.Color().setRGB(0.03, 0.012, -0.018), bloom: 0.92, kontras: 0.5 }; G.sat = 1.1; G.vig = 0.56;
    for (const a of [p.pemain, p.pet.a, ...this.orang.map((o) => o.a)]) { a.mat.u.uTint.value.setRGB(1.13, 1.26, 1.38); a.rim(1, 0.78, 0.5, 0.36); }
  }
  update(dt: number) {
    const p = this.p, { g, fx: F } = p, a = p.pemain.pos, f = p.kam.f, x = a.x - C.HX, S = g.store, T = this.T;
    { const c = S.state.cerita, o = this.orang[0]; if (p.bebas && c.awal && !c.batu.length && o.a.visible && Math.hypot(a.x - o.a.pos.x, a.z - o.a.pos.z) < 3.6) { if (!sudah(c, "kendi")) void mintaAir(p); else if (kendiPenuh(c)) void batuPertama(p); } }
    if (p.bebas) { if (x < C.TANGGA_BARAT.x && Math.abs(a.z - 4) < 1.7) void this.keHutan(); else if (this.terbuka && a.z > C.GERBANG.z && Math.abs(x) < 1.8) void this.keKampung(); const n = p.bebas ? this.ajakan() : null; if (S.state.ajakan !== n) S.set({ ajakan: n }); } else if (S.state.ajakan) S.set({ ajakan: null });
    T.api += dt; while (T.api > 0.05) { T.api -= 0.05; for (const o of this.isi.dian) if (o.distanceTo(f) < 16) { F.emit({ n: 1, pos: o, spread: [0.06, 0.02, 0.06], dir: v(0.1, 1, 0), cone: 0.12, speed: [0.6, 1.2], drag: 0.9, life: [0.28, 0.55], size: [0.28, 0.06], colors: ["#fff0a8", "#ffae2e", "#ff5a18", "#7a1a18"], gain: 1.25, kind: "flame" }); if (Math.random() < 0.03) F.emit({ n: 1, pos: o, dir: v(0.2, 1, 0), cone: 0.3, speed: [0.5, 1.1], drag: 0.3, life: [1, 2], size: [0.04, 0.02], colors: ["#ffd070", "#ff6a20"], gain: 2.4 }); } }
    // bunga kamboja lepas satu-satu dari ujung cabangnya
    T.bunga += dt; while (T.bunga > 0.34) { T.bunga -= 0.34; const k = this.isi.kuntum[Math.floor(Math.random() * this.isi.kuntum.length)]; if (k && Math.hypot(k.x - f.x, k.z - f.z) < 15) F.emit({ n: 1, pos: k, spread: 0.4, dir: v(0.5, -0.5, 0.1), cone: 0.4, speed: [0.3, 0.8], swirl: 1.2, life: [4, 7], size: [0.13, 0.12], colors: Math.random() < 0.6 ? ["#fffaf0", "#ffe6b0"] : ["#ffe0a0", "#f6b890"], kind: "leaf", add: false }); }
    // debu keemasan melayang di seluruh pelataran, seperti sore di ruangan tua
    T.debu += dt; while (T.debu > 0.09) { T.debu -= 0.09; F.emit({ n: 1, pos: v(f.x + rnd(-10, 10), Math.max(0, f.y) + rnd(-0.5, 5), f.z + rnd(-8, 8)), dir: v(0.6, 0.12, -0.2), cone: 0.8, speed: [0.05, 0.3], life: [3, 6], size: [0.04, 0.022], colors: ["#fff2c8", "#ffc878"], gain: 1.9, alpha: 0.7 }); }
    this.isi.air.update(dt); const R = this.isi.air.reflektor; R.visible = p.lod.tampak(this.isi.air.titik, 1.6); if (Math.random() < dt * 0.6) this.isi.air.riak(C.HX + (Math.random() < 0.5 ? -1 : 1) * C.KOLAM.x + rnd(-1.4, 1.4), C.KOLAM.z + rnd(-0.6, 2), 0.4);
    // percik dan uap tipis di tempat air mendarat
    for (const q of PERCIK) if (q.p.distanceTo(f) < 13) { if (Math.random() < dt * 26 * q.k) F.emit({ n: 1, pos: v(q.p.x + rnd(-q.w, q.w), q.p.y, q.p.z), dir: v(0, 1, 0.35), cone: 0.55, speed: [0.5, 1.5 * Math.min(1.2, q.k)], gravity: 6.5, life: [0.2, 0.42], size: [0.05, 0.03], colors: ["#fff6de", "#cfeee6"], gain: 1.15 }); if (Math.random() < dt * 2.4 * q.k) F.emit({ n: 1, pos: v(q.p.x + rnd(-q.w, q.w), q.p.y + 0.05, q.p.z + 0.06), dir: v(0.2, 0.5, 0.4), cone: 0.8, speed: [0.08, 0.3], drag: 1, life: [0.8, 1.6], size: [0.16, 0.42], colors: ["#fff2d8", "#dcefe6"], kind: "puff", add: false, alpha: 0.2 }); }
    const api = Math.min(...this.isi.dian.map((o) => o.distanceTo(a))); g.sound.jarak(0, Math.max(0, 1 - Math.max(0, tepiAir(a.x, a.z)) / 7), Math.max(0, 1 - api / 4) * 0.6);
  }
  /** ambang di hutan: butir cahaya hangat merembes keluar, dan melangkah ke dalamnya membawa pemain ke candi. */
  diHutan(dt: number) {
    const p = this.p, A = H.AMBANG, a = p.pemain.pos, x = H.HX + A.x; this.pintu.u.uT.value = p.g.time;
    if (Math.hypot(x - p.kam.f.x, -9.4 - p.kam.f.z) < 15 && Math.random() < dt * 9) p.fx.emit({ n: 1, pos: v(x + rnd(-0.5, 0.5), 0.85 + rnd(0, 1.2), -9.4), dir: v(0, 0.25, 1), cone: 0.4, speed: [0.25, 0.8], drag: 0.4, life: [1.4, 2.8], size: [0.06, 0.025], colors: ["#fff2c0", "#ffc060"], gain: 2.3, kind: "square" });
    if (p.bebas && a.z < A.z && Math.abs(a.x - x) < A.w) void this.masuk("hutan");
  }
  /** gerbang Ki Arga, terbuka sesudah ia dikalahkan. */
  diKampung() { const p = this.p, a = p.pemain.pos; if (p.bebas && this.terbuka && p.pintu > 0.9 && a.y > L2 - 0.5 && a.z < -11.02 && Math.abs(a.x - 7.6) < 1.0) void this.masuk("kampung"); }
}
