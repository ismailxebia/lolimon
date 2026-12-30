/** LEMBAH BANYU UNDAK saat dikunjungi: pindah dari hutan, jembatan yang bergoyang, cahaya siang yang hangat di atas sawah berundak, kupu-kupu dan kelopak di taman bunga, dan unggasnya. */
import * as THREE from "three";
import { Actor } from "../sprite";
import { Tokoh } from "../tokoh/piksel";
import { Halangan, tepiAir } from "./denah";
import * as H from "./denahHutan";
import * as L from "./denahLembah";
import { cermin } from "./air";
import { KupuBanyak } from "./kebunWana";
import { JembatanGantung } from "./jembatanGantung";
import { bangunLembah, type IsiLembah } from "./lembahBangun";
import type { Orang, Peta } from "./peta";
import { airPergi } from "./airPergi";
import { PETANI, RADEN } from "./penghuniLembah";
import { LETAK_PINTU } from "./pintuAir";
import { Titian } from "./titian";
import { keringPetak, PINTU, sudah } from "./tahapAir";
import { Unggas } from "./unggas";

const V = THREE.Vector3, v = (x: number, y: number, z: number) => new V(x, y, z), rnd = (a: number, b: number) => a + Math.random() * (b - a);
/** enam titik jatuh cahaya: dua di dataran utara (satu di taman bunga), tiga di sepanjang jalan turun, satu di dasar lembah. */
export const SOROT_LEMBAH = ([[-3.6, -14.0, 1.15], [7.4, -14.6, 1.25], [-1.2, 1.4, 1.05], [-8.4, 6.8, 1.15], [-12.6, 9.6, 1.2], [2.2, 16.6, 1.25]] as const).map(([x, z, r]): [number, number, number] => [x + L.HX, z, r]);
const TIRAI = [0.03, 0.05, 0.05] as const;
export class Lembah {
  /** Kang Wiji, lalu Raden Surya yang hanya muncul di adegannya. */ orang: Orang[] = []; get raden() { return this.orang[1]; } private badan: Tokoh[] = [];
  /** 0..1 kering tiap undakan, padi yang layu, dan cahaya yang meredup; diatur adegan selama `P.penutup` ada. */ kering = new Array<number>(8).fill(0); layu = 0; murung = 0; private hijau = new THREE.Color(1, 1, 1); private kuyu = new THREE.Color(1.22, 0.98, 0.5);
  rintang = new Halangan(L.WILAYAH, (x, z) => L.tertutup(x - L.HX, z)); isi!: IsiLembah; jembatan!: JembatanGantung; unggas!: Unggas; titian!: Titian; kupu = new KupuBanyak(20, { x: L.HX + L.TAMAN.x, z: L.TAMAN.z }); pernah = false; private T = { kelopak: 0, kabut: 0 };
  constructor(private p: Peta) {}
  private huni(dir: THREE.Vector3) { this.orang = [PETANI, RADEN].map((d) => this.satu(d, dir)); this.raden.a.visible = false; }
  private satu(d: typeof PETANI, dir: THREE.Vector3): Orang {
    const p = this.p, x = L.HX + d.x, y = L.tinggi(d.x, d.z), t = new Tokoh(p.g.renderer, d.badan), a = new Actor(d.id, { meta: t.meta, color: t.color, aux: t.aux, live: t }, p.scene, dir, { near: 0.3, blob: 1.2, height: 1.8 }).place(x, y, d.z, d.hadap);
    a.lantai = y; a.hemat = 5; a.group.visible = false; this.badan.push(t); return { a, d, ke: 0, diam: 0, sibuk: false, badan: this.rintang.tambahBulat(x, d.z, 0.2, true) };
  }
  buang() { for (const t of this.badan) t.buang(); }
  /** setelah adegan: Raden Surya pergi, Kang Wiji kembali ke sawahnya. */
  kembali() { if (!this.orang.length) return; this.raden.a.visible = false; const o = this.orang[0]; o.sibuk = false; o.a.speed = 1; void this.p.hadapkan(o.a, o.a.pos.clone().add(v(Math.sin(o.d.hadap), 0, Math.cos(o.d.hadap))), 0.5); o.a.play(o.d.gerak!); }
  pulih() { this.murung = 0; if (this.isi) { this.kembali(); this.samakan(); } }
  /** sawah dan pintu airnya langsung menurut keadaan cerita, tanpa peralihan. */
  samakan() { const c = this.p.g.store.state.cerita; this.titian.susun(sudah(c, "titian") ? 1 : 0); if (L.TITIAN.jadi !== sudah(c, "titian")) { L.TITIAN.jadi = !L.TITIAN.jadi; this.rintang.perbarui({ x0: L.HX + 5, x1: L.HX + 14, z0: 13, z1: 16.2 }); } this.kering = keringPetak(c); this.layu = sudah(c, "surut") ? 0.8 : 0; const k = keringPetak(c), tutup = k.some((q) => q > 0 && q < 1); this.isi.pintu.buka = LETAK_PINTU.map((_, i) => (tutup && !sudah(c, PINTU[i]) ? 0 : 1)); }
  tampil(ya: boolean) { for (const o of this.orang) { o.sibuk = false; o.a.facing = o.d.hadap; if (ya) o.a.play(o.d.gerak!); o.a.group.visible = ya && o.a.visible; } if (ya && this.isi) this.samakan(); }
  async bangun(jeda: () => Promise<void>, dir: THREE.Vector3) {
    this.huni(dir); await jeda();
    const p = this.p; this.isi = await bangunLembah(this.rintang, p.lod, p.g.camera, jeda); cermin(this.isi.air.reflektor, p.lod);
    this.jembatan = new JembatanGantung(); this.titian = new Titian(); this.unggas = new Unggas({ bunyi: (n, q) => p.g.sound.play(n, q), riak: (x, z, k) => this.isi.air.riak(x, z, k) }); this.isi.grup.add(this.jembatan.grup, this.titian.grup, this.unggas.grup, this.kupu.grup);
    p.scene.add(this.isi.grup); this.isi.grup.visible = false; await jeda(); this.rintang.siapkan(); await jeda();
  }

  /* ---------- keluar dan masuk ---------- */
  async masuk() {
    const p = this.p;
    await p.hutan.tirai(() => {
      p.pindah("lembah"); this.unggas.pulih(); p.hutan.taruh(L.HX + L.TIBA.x, L.TIBA.z, 0); p.hutan.sebut("Lembah Banyu Undak", "Di seberang jembatan gantung", p.g.store.state.cerita.kosong ? "Cari Ki Wana di hutan, di bawah pohon terbesar" : p.tujuan("Turuni lembah, lalu ikuti jalan ke selatan menuju Desa Bambu"));
      if (this.pernah) { p.lepas(); return; }
      // kunjungan pertama: kamera naik dari sawah ke jembatan, lalu ke pemain
      this.pernah = true; const id = p.adegan; p.kam.f.set(L.HX - 2, 2.6, 5.4); p.kam.h = 19.5; p.arahan = { f: () => v(L.HX + 1.5, 4.4, -5.2), h: 18.5, ikut: true, cepat: 0.85, tajam: true };
      void p.g.wait(2.6).then(() => { if (id === p.adegan) p.lepas(); });
    }, TIRAI, "lembah");
  }
  private async keHutan() { const p = this.p; await p.hutan.tirai(() => { const q = H.PINTU_SELATAN.tiba; p.pindah("hutan"); p.hutan.taruh(H.HX + q.x, q.z, Math.PI); p.lepas(); p.hutan.sebut("Alas Wingit", "Hutan di barat kampung", p.g.store.state.cerita.kosong ? "Ikuti jalan setapak ke pohon terbesar dan temui Ki Wana" : p.tujuan("Cari monster liar di rumput tinggi")); }, TIRAI, "duel"); }

  /* ---------- tiap frame ---------- */
  suasana() {
    const p = this.p, c = (h: string) => new THREE.Color(h); p.suasana();
    // siang yang hangat: matahari keemasan, teduhnya hijau lembut, dan kabut pucat kekuningan di kejauhan
    p.surya.intensity *= 1.04; p.surya.color.lerp(c("#ffe0a6"), 0.35); p.langit.color.lerp(c("#ffeecb"), 0.35); p.langit.groundColor.lerp(c("#b4b26a"), 0.55); p.langit.intensity *= 1.1;
    const f = p.scene.fog as THREE.Fog; f.color.lerp(c("#d9e4bc"), 0.62); f.near += 1; const A = this.isi.air; A.uSurya.value.copy(p.air.uSurya.value); A.uDalam.value.copy(p.air.uDalam.value).lerp(c("#35806f"), 0.8); A.uDangkal.value.copy(p.air.uDangkal.value).lerp(c("#b4cf9c"), 0.6);
    const S = this.isi.langit; S.uAtas.value.copy(p.atap.u.uAtas.value).lerp(c("#8cbcae"), 0.75 * (1 - p.waktu * 0.6)); S.uBawah.value.copy(p.atap.u.uBawah.value).lerp(c("#e6efcf"), 0.7 * (1 - p.waktu * 0.6)); p.unggun.intensity = 0; p.gaib.intensity = 0; p.sinar.redup(0.8 - 0.45 * this.murung);
    // airnya pergi: awan menutup matahari sebentar
    const m = this.murung; if (m > 0) { p.surya.intensity *= 1 - 0.42 * m; p.langit.intensity *= 1 - 0.18 * m; p.surya.color.lerp(c("#cfd8e0"), 0.35 * m); f.color.lerp(c("#a9b6ae"), 0.5 * m); A.uSurya.value.multiplyScalar(1 - 0.3 * m); }
  }
  update(dt: number) {
    const p = this.p, { g, fx: F } = p, T = g.time, a = p.pemain.pos, f = p.kam.f, x = a.x - L.HX, q = this.T, di = L.diJembatan(x, a.z);
    this.jembatan.update(dt, T, di ? L.letakJembatan(a.z) : -1, p.lajuHal); this.unggas.update(dt, T, a);
    p.hutan.rumput(dt, L);
    // di atas jembatan pandangannya melebar supaya jurang dan sawahnya ikut terlihat
    p.lapang = Math.max(0, 1 - Math.max(0, Math.abs(a.z - (L.JEMBATAN.z0 + L.JEMBATAN.z1) / 2) - 3.2) / 3.2) * 0.2;
    if (p.bebas && a.z < L.PINTU.z && Math.abs(x - L.PINTU.x) < 1.6) void this.keHutan();
    // kelopak lepas dari taman dan juntaian bunga, hanyut melintasi jurang
    this.kupu.update(dt, T, f); q.kelopak += dt; while (q.kelopak > 0.22) { q.kelopak -= 0.22; const X = L.HX + L.TAMAN.x, Z = L.TAMAN.z; if (Math.hypot(X - f.x, Z - f.z) > 22) continue; F.emit({ n: 1, pos: v(X + rnd(-5, 4), L.UTARA + rnd(0.3, 2.4), Z + rnd(-2, 4.4)), dir: v(-0.8, -0.25, 0.7), cone: 0.35, speed: [0.4, 1.0], life: [4, 7.5], size: [0.1, 0.1], colors: Math.random() < 0.6 ? ["#ffc4da", "#f08cb4"] : ["#fff2dc", "#f4d8a8"], kind: "leaf", add: false }); }
    // kabut tipis hanyut di dasar jurang
    q.kabut += dt; while (q.kabut > 0.3) { q.kabut -= 0.3; const kx = f.x - L.HX + rnd(-11, 11); if (Math.abs(f.z + 6) < 15) F.emit({ n: 1, pos: v(L.HX + kx, rnd(0.2, 1.3), -6.6 + rnd(-1.4, 1.4)), dir: v(1, 0.12, 0), cone: 0.2, speed: [0.25, 0.6], life: [4, 7], size: [0.8, 2.4], colors: ["#f6f6e0", "#d8e4cc"], kind: "puff", add: false, alpha: 0.1 }); }
    // air sawah mengikuti ceritanya: pintu yang dibuka mengairi undakannya pelan-pelan
    const cerita = g.store.state.cerita; if (!p.penutup || !cerita.batu.length) { const t = keringPetak(cerita); for (let i = 0; i < 8; i++) this.kering[i] += Math.max(-dt * 0.34, Math.min(dt * 0.34, t[i] - this.kering[i])); this.murung = Math.max(0, this.murung - dt * 0.3); }
    for (let i = 0; i < 8; i++) this.isi.langit.uKering.value[i] = this.kering[i]; this.isi.padi.color.lerpColors(this.hijau, this.kuyu, this.layu); this.isi.pintu.update();
    if (p.bebas && cerita.batu.length && !sudah(cerita, "surut") && Math.hypot(a.x - this.orang[0].a.pos.x, a.z - this.orang[0].a.pos.z) < 3.2) void airPergi(p);
    { const n = p.bebas ? p.misi.ajakan() : null; if (g.store.state.ajakan !== n) g.store.set({ ajakan: n }); }
    const A = this.isi.air; A.update(dt); A.reflektor.visible = p.lod.tampak(A.titik, 1.6);
    g.sound.jarak(0, Math.max(0, 1 - Math.max(0, tepiAir(a.x, a.z)) / 7) * (a.y > 2 ? 0.5 : 1), 0);
  }
  /** ujung jalan selatan di hutan. */
  diHutan() { const p = this.p, a = p.pemain.pos; if (p.bebas && a.z > H.PINTU_SELATAN.z && Math.abs(a.x - H.HX - H.PINTU_SELATAN.x) < 1.4) void this.masuk(); }
}
