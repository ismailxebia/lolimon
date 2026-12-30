/** HUTAN Alas Wingit saat dimainkan: pindah tempat, cahaya teduh, rumput tinggi yang gemerisik, pertemuan monster liar, dan altar kartu. */
import * as THREE from "three";
import { MONSTERS } from "../data";
import { ease } from "../panggung";
import { aturKantong, KARTU_PENUH, undi, type Liar } from "../kantong";
import { Kartu3, LENTUK, siapkanRelief } from "../kartuSuci";
import { Actor, type Sheet } from "../sprite";
import { cermin } from "./air";
import { angin } from "./angin";
import { GAPURA, Halangan, kini, tepiAir, tinggi } from "./denah";
import * as H from "./denahHutan";
import { bangunHutan, gapura, type IsiHutan } from "./hutanBangun";
import { bangunKebun, KupuBanyak, WANA } from "./kebunWana";
import type { Bagian } from "./antrean";
import { bertemu } from "./kiWana";
import { kebun } from "./tanaman";
import type { Orang, Peta } from "./peta";
import { KI_WANA } from "./warga";

const V = THREE.Vector3, v = (x: number, y: number, z: number) => new V(x, y, z), rnd = (a: number, b: number) => a + Math.random() * (b - a);
/** enam titik jatuh cahaya di hutan: [x, z, jari-jari]. Tiga di celah tajuk sepanjang jalan, tiga di kebun Ki Wana (altar, kiri, dan kanannya). */
export const SOROT_HUTAN = ([[15.4, 3.9, 1.1], [4.9, -2.2, 1.05], [-14.2, -4.3, 1.5], [-11.0, -3.6, 0.95], [-17.0, -3.0, 0.95], [9.4, -7.4, 1.1]] as const).map(([x, z, r]): [number, number, number] => [x + H.HX, z, r]);
/** tiga monster yang ditawarkan di altar; semuanya punya wujud kecil. */
export const TRIO = ["singabara", "merakara", "layangga"];
/** tempat berumput tinggi yang dihuni monster liar: hutan ini, dan tepi jembatan di Lembah. */
interface Ladang { HX: number; SEMAK: { x: number; z: number; r: number; s: number }[]; rimbun: (x: number, z: number) => number; zonaDi: (x: number, z: number) => H.Zona }
const HELAI = ["#cfe070", "#9cc852", "#66a448", "#e0b050"];

export class Hutan {
  rintang = new Halangan(H.WILAYAH, (x, z) => H.tertutup(x - H.HX, z)); isi!: IsiHutan; kartu = TRIO.map(() => new Kartu3(1.3));
  /** Ki Wana menjaga altar; kupu-kupu di bunganya bisa dikumpulkan adegan. */
  wana!: Orang; orang: Orang[] = []; kupu = new KupuBanyak();
  /** 0..1: tiang cahaya di kebun menguat dan sekelilingnya meredup. */ sorotan = 0;
  /** selama adegan memilih, letak ketiga kartu diatur adegannya. */ atur?: (dt: number) => void; pilih?: { lirik: (i: number) => void; ambil: () => void; di: () => THREE.Vector3[] };
  /** jarak yang masih aman ditempuh di rumput tinggi sebelum ada yang muncul. */
  private sisa = 5; private bunyi = 0; private pindahT = false;
  /** petak yang bergoyang sendiri: ada sesuatu di dalamnya. */
  private goyang = { x: 0, z: 0, t: 0, jeda: 4, daun: 0 };
  private ladang: Ladang = H; private guncang = 0; private pijar = 0;
  /** suara pohon sesepuh memakai balon yang sama dengan orang. */
  private sesepuh = { name: "sesepuh", height: 1.7, pos: v(H.HX + H.ALTAR.x, 1, H.ALTAR.z), at: (_: number, y: number) => v(H.HX + H.ALTAR.x, tinggi(H.HX + H.ALTAR.x, H.ALTAR.z) + y, H.ALTAR.z) } as unknown as Actor;
  constructor(private p: Peta) {}

  /** gapura di sisi kampung; dibangun sebelum tanah kampung dilukis supaya kakinya ikut teduh. */
  gerbang(rintang: Halangan) { const p = this.p, K = kebun(rintang, 2207), daun = new THREE.Group(); gapura(K, rintang, daun, GAPURA.x, GAPURA.z, true); K.selesai(daun, daun, p.lod); p.kampung.add(daun); }
  async bangun(jeda: () => Promise<void>, dir: THREE.Vector3) {
    const p = this.p; this.isi = await bangunHutan(this.rintang, p.lod, p.g.camera, jeda);
    cermin(this.isi.air.reflektor, p.lod); bangunKebun(this.isi.grup, this.rintang, p.lod); this.isi.grup.add(this.kupu.grup); await jeda();
    const x = H.HX + WANA.x, y = tinggi(x, WANA.z), a = new Actor("wana", p["sheets"].wana as Sheet, p.scene, dir, { near: 0.3, blob: 1.25, height: 1.8 }).place(x, y, WANA.z, WANA.hadap); a.lantai = y; a.hemat = 5; a.group.visible = false;
    this.wana = { a, d: { id: "wana", x, z: WANA.z, hadap: WANA.hadap, kata: KI_WANA.kata }, ke: 0, diam: 0, sibuk: false, badan: this.rintang.tambahBulat(x, WANA.z, 0.2, true) }; this.orang = [this.wana];
    this.kartu.forEach((k) => { k.lapisan(1); this.isi.grup.add(k.grup); });
    p.scene.add(this.isi.grup); this.isi.grup.visible = false;
  }

  tampil(ya: boolean) { for (const o of this.orang) o.a.group.visible = ya && o.a.visible; }
  /** kebun seperti biasa: kartu yang sudah dipilih tidak lagi ada di altar, Ki Wana di tempatnya. */
  pulih() {
    if (!this.wana) return; const { a, d } = this.wana, awal = this.p.g.store.state.cerita.awal; this.atur = undefined; this.pilih = undefined; this.sorotan = 0; this.kupu.kumpul = 0; this.wana.sibuk = false; a.pos.set(d.x, tinggi(d.x, d.z), d.z); a.facing = d.hadap; a.speed = 1; a.play("idle");
    this.kartu.forEach((k, i) => { k.cara = "ikut"; k.lentuk = LENTUK; k.grup.visible = TRIO[i] !== awal; k.d.uAda.value = k.d.uBatu.value = k.d.uKilat.value = k.d.uBuka.value = k.d.uHalus.value = k.u.uHilang.value = k.api.uApi.value = k.api.uSinar.value = 0; k.mantra.nyala = 0.8; });
  }
  /** jari atau tetikus menyentuh salah satu dari tiga kartu; menyentuh yang sudah dilirik = mengambilnya. */
  sentuh(x: number, y: number) {
    const q = this.pilih, s = this.p.g.store.state.trio; if (!q || !s) return; let m = 1e9, i = -1; q.di().forEach((t, n) => { const l = this.p.g.project(t), d = Math.hypot(x - l.x * innerWidth, (y - (1 - l.y) * innerHeight) * 0.7); if (d < m) { m = d; i = n; } });
    if (m > innerHeight * 0.13) return; if (i === s.i) q.ambil(); else q.lirik(i);
  }

  /* ---------- pindah tempat ---------- */
  /** layar menutup jadi hijau tua, tempat berganti, lalu terbuka lagi. */
  async tirai(ganti: () => void, [r, gr, b]: readonly [number, number, number] = [0.012, 0.035, 0.034], perlu?: Bagian) {
    if (this.pindahT) return; const { g } = this.p, f = g.post.flash, id = ++this.p.adegan; this.pindahT = true; this.p.berhenti(); g.sound.play("whoosh", 0.7);
    await g.tween(0.34, (k) => f.set(r, gr, b, k), ease.out, true); if (perlu) await this.p.antrean.perlu(perlu); if (id === this.p.adegan) ganti(); await g.wait(0.12, true);
    void g.tween(0.7, (k) => f.set(r, gr, b, (1 - k) ** 1.4), ease.lin, true); this.pindahT = false;
  }
  /** sebut nama tempat sekejap di atas layar. */
  sebut(nama: string, sub: string, tugas: string) { const S = this.p.g.store, id = this.p.adegan; S.set({ tempat: { nama, sub }, tugas }); void this.p.g.wait(4.4).then(() => { if (id === this.p.adegan && S.state.tempat?.nama === nama) S.set({ tempat: null }); }); }
  taruh(x: number, z: number, hadap: number) { const { pemain: a, pet } = this.p, y = tinggi(x, z); a.pos.set(x, y, z); a.lantai = y; a.facing = hadap; a.play("idle"); angin.uJejak.value.copy(a.pos); pet.taruh(a.pos, 0.9, 0.25); this.p.lompatKamera(); }
  /** dari gapura kampung masuk ke hutan. */
  async masuk() {
    await this.tirai(() => { this.p.pindah("hutan"); this.taruh(H.HX + H.TIBA.x, H.TIBA.z, -Math.PI / 2); this.sisa = 6; this.goyang.t = 0; this.goyang.jeda = 3.5; this.p.lepas();
      this.sebut("Alas Wingit", "Hutan di barat kampung", this.kosong ? "Ikuti jalan setapak ke pohon terbesar dan temui Ki Wana" : this.p.tujuan("Cari monster liar di rumput tinggi")); if (this.kosong) for (const id of TRIO) siapkanRelief(id, this.p.g.renderer); }, undefined, "duel");
  }
  /** kembali ke perkemahan kampung. */
  async keluar() { await this.tirai(() => { this.p.pindah("kampung"); this.taruh(GAPURA.x + 1.5, GAPURA.z, Math.PI / 2); this.p.lepas(); this.sebut("Kampung Lereng Arga", "Kaki gerbang candi", this.kosong ? "Cari Ki Wana di hutan, lewat gapura di barat" : this.p.tujuan("Tantang Ki Arga di gerbang candi")); }); }
  /** pulang dari duel liar, berdiri di tempat semula, di map mana pun duelnya dimulai. */
  pulang(pos: THREE.Vector3, hadap: number) {
    const p = this.p, S = p.g.store; p.batal(); p.pindah(p.di); S.set({ phase: "peta", hud: false, bars: false, line: null, card: null, prompt: null, popups: [], tugas: p.tujuan("Cari monster liar di rumput tinggi") });
    this.taruh(pos.x, pos.z, hadap); this.sisa = 6 + Math.random() * 6; this.goyang.t = 0; this.goyang.jeda = 5; angin.uGoyang.value.w = 0; p.g.sound.peta(true); p.g.flash("#fff3d4", 1, 1.0); p.lepas(); p.misi.pulangDuel();
  }

  private get kosong() { return this.p.g.store.state.cerita.kosong; }

  /* ---------- pertemuan ---------- */
  private daun(p: THREE.Vector3, n: number, kuat = 1) { this.p.fx.emit({ n, pos: p, spread: [0.35 * kuat, 0.2, 0.35 * kuat], dir: v(0, 1, 0), cone: 0.9, speed: [0.7, 2.4 * kuat], drag: 1.5, gravity: 3.2, life: [0.5, 1.2], size: [0.1, 0.06], colors: HELAI, kind: "leaf", add: false, swirl: 2 }); }
  /** rumput bergoyang mendekat, tanda seru, semburan daun, lalu layar pecah. */
  async temu(liar: Liar, dari?: THREE.Vector3) {
    // melanjutkan simpanan langsung di lembah: alat duelnya belum tentu siap
    if (!this.p.antrean.siap("duel")) { this.p.berhenti(); const n = this.p.adegan; await this.p.antrean.perlu("duel"); if (n !== this.p.adegan) return; }
    const p = this.p, { g, pemain: a } = p, id = ++p.adegan, sah = () => id === p.adegan; siapkanRelief(liar.id, g.renderer); void g.siapkanLembar(liar.id); p.berhenti(); p.kunci = true; p.pembicara = undefined; g.store.set({ ajak: null, ajakan: null, tempat: null, balon: null, papan: false });
    const w = Math.random() * 6.283, awal = (dari ?? v(a.pos.x + Math.sin(w) * 3.4, 0, a.pos.z + Math.cos(w) * 3.4)).clone(), arah = awal.clone().sub(a.pos).setY(0); if (arah.length() < 1.6) awal.copy(a.pos).addScaledVector(arah.normalize(), 1.6); const akhir = a.pos.clone().addScaledVector(arah.normalize(), 1.15), q = angin.uGoyang.value, titik = v(0, 0, 0);
    p.arahan = { f: () => a.pos.clone().lerp(akhir, 0.5).add(v(0, 0.95, 0)), h: 10.8, ikut: true, cepat: 3.2 }; void p.kaget(a); p.pet.takut(); g.sound.play("growl", 0.6); void p.hadapkan(a, akhir, 0.2); a.play(a.punya("brace") ? "brace" : "idle");
    let j = 0; await g.tween(0.95, (k) => { titik.lerpVectors(awal, akhir, k * k); q.set(titik.x, titik.z, 1.25, 0.7 + k * 1.1); if (k - j > 0.11) { j = k; this.daun(titik.clone().setY(tinggi(titik.x, titik.z) + 0.7), 4); g.sound.play("langkah-rumput", 0.7 + k * 0.8); g.shake(0.03 + k * 0.05); } }); if (!sah()) return;
    // dua mata menyala sekejap di balik rumput
    const m = akhir.clone().setY(tinggi(akhir.x, akhir.z) + 0.82), inti = MONSTERS[liar.id].gaya.inti; for (const s of [-1, 1]) p.fx.emit({ n: 2, pos: v(m.x + kini.kanan.x * 0.17 * s, m.y, m.z + kini.kanan.z * 0.17 * s), speed: [0, 0.02], life: [0.42, 0.5], size: [0.15, 0.11], colors: ["#ffffff", inti], gain: 3.4, kind: "square" }); g.sound.play("tatap", 0.8);
    await g.wait(0.36); if (!sah()) return; q.w = 2.6; this.daun(m, 34, 1.8); p.fx.ring(akhir.clone().setY(tinggi(akhir.x, akhir.z) + 0.06), inti, 2.2, 0.5, 1.6, tinggi(akhir.x, akhir.z) + 0.06); g.sound.play("roarLion", 0.7); g.shake(0.4); void g.tween(0.3, (k) => { q.w = 2.6 * (1 - k * 0.6); });
    await g.wait(0.16); if (!sah()) return; await g.keLiar(liar, a.pos.clone(), a.facing);
  }

  /* ---------- altar ---------- */
  get diAltar() { return Math.hypot(this.p.pemain.pos.x - H.HX - H.ALTAR.x, this.p.pemain.pos.z - H.ALTAR.z) < 1.75; }
  async doa() {
    const p = this.p, { g } = p, S = g.store, id = ++p.adegan, ucap = (teks: string) => { p.pembicara = this.sesepuh; S.set({ balon: { id: Date.now(), nama: "Pohon Sesepuh", teks }, ajak: null, ajakan: null }); return new Promise<void>((ok) => p.tungguJawab(() => ok())); };
    p.berhenti(); p.kunci = true; p.arahan = { f: () => p.pemain.pos.clone().lerp(this.sesepuh.pos, 0.5).setY(tinggi(p.pemain.pos.x, p.pemain.pos.z) + 1.4), h: 11.4, ikut: true, cepat: 2.6 }; void p.hadapkan(p.pemain, this.sesepuh.pos);
    const k = S.state.kantong, kurang = KARTU_PENUH - k.kartu; await ucap(kurang > 0 ? "Hutan ini mengenali langkahmu, Nak. Ambillah kertas aksara ini." : "Kartumu masih cukup. Kembalilah kalau sudah menipis."); if (id !== p.adegan) return;
    if (kurang > 0) {
      g.sound.play("charge", 0.8); void g.tween(1.5, (t) => (this.pijar = Math.sin(t * Math.PI) * 2.4)); const pusat = this.isi.kartuAltar; p.fx.gather(pusat, 30, 1.8, ["#fff0a8", "#6fc4b0"], 0.09); await g.wait(0.75); if (id !== p.adegan) return;
      const ke = p.pemain.at(0.1, 1.1); p.fx.emit({ n: 26, pos: pusat, spread: 0.3, cone: 1, speed: [0.6, 1.8], attract: ke, pull: 13, life: [0.6, 1.0], size: [0.12, 0.05], colors: ["#fff0a8", "#ffedc4", "#6fc4b0"], gain: 2.4, kind: "square" }); await g.wait(0.6); if (id !== p.adegan) return;
      aturKantong(S, { kartu: KARTU_PENUH }); g.sound.play("buff"); p.fx.ring(p.pemain.pos.clone(), "#ffe6a0", 1.3, 0.6, 1.8, p.pemain.pos.y + 0.04); await ucap(`Sekarang kamu membawa ${KARTU_PENUH} kartu suci. Lemahkan dulu, baru lemparkan.`); if (id !== p.adegan) return;
    }
    p.lepas();
  }

  /* ---------- tiap frame ---------- */
  suasana() {
    const p = this.p, w = p.waktu, t = 1 - w, T = p.g.time, C = (c: THREE.Color, h: string, k: number) => c.lerp(new THREE.Color(h), k * t); p.suasana();
    // teduh tajuk: cahaya sedikit lebih rendah dan lebih hijau, kabut tipis mint di kejauhan
    p.surya.intensity *= 0.95; C(p.langit.color, "#b4e2dc", 0.55); C(p.langit.groundColor, "#7c9a58", 0.6); p.langit.intensity *= 1.04; C(p.balik.color, "#d8f8e4", 0.7);
    const f = p.scene.fog as THREE.Fog; C(f.color, "#a4d4bc", 0.75); f.near -= 3; f.far -= 20; const A = this.isi.air; A.uSurya.value.copy(p.air.uSurya.value); A.uDalam.value.copy(p.air.uDalam.value).lerp(new THREE.Color("#176a72"), 0.75 * t); A.uDangkal.value.copy(p.air.uDangkal.value).lerp(new THREE.Color("#86b890"), 0.75 * t);
    C(p.atap.u.uGunung.value, "#4b8f6c", 0.6); C(p.atap.u.uBawah.value, "#bfe8d4", 0.45);
    const k = 0.8 + 0.2 * Math.sin(T * 2.1); p.gaib.position.copy(this.isi.kartuAltar).add(v(0.4, 0.3, 0.8)); p.gaib.color.set("#7fe8cc"); p.gaib.intensity = 5.5 * k + this.pijar * 14; p.unggun.intensity = 0;
    // adegan di kebun: sekelilingnya meredup, tiang cahayanya menguat dan menghangat
    const s = this.sorotan; if (s > 0) { p.surya.intensity *= 1 - 0.34 * s; p.langit.intensity *= 1 - 0.42 * s; p.balik.intensity *= 1 - 0.3 * s; f.color.lerp(new THREE.Color("#3f6f66"), 0.4 * s); }
    p.sinar.redup(0.74 + 0.5 * s);
    const R = p.g.post.rona; if (R) R.gelap.lerp(new THREE.Color().setRGB(0.0, 0.008, 0.010), 0.6 * t);
  }
  /** rumput tinggi: gemerisik saat dilewati, sesekali bergoyang sendiri, dan kadang ada yang melompat keluar. */
  rumput(dt: number, D: Ladang = H) {
    if (D !== this.ladang) { this.ladang = D; this.sisa = 6; this.goyang.t = 0; this.goyang.jeda = 3; }
    const p = this.p, a = p.pemain.pos, x = a.x - D.HX, k = D.rimbun(x, a.z), L = p.lajuHal, G = this.goyang, q = angin.uGoyang.value;
    if (p.bebas) {
      if (k > 0.05 && L > 0.8) {
        this.bunyi += L * dt; if (this.bunyi > 0.62) { this.bunyi = 0; p.g.sound.play("langkah-rumput", 0.8); this.daun(v(a.x, a.y + 0.75, a.z), 3, 0.7); }
        // belum punya monster: rumputnya hanya bergemerisik
        if (!this.kosong) this.sisa -= L * dt; const dekat = !this.kosong && G.t > 0 && Math.hypot(G.x - a.x, G.z - a.z) < 1.0; if (dekat || this.sisa <= 0) { const titik = dekat ? v(G.x, 0, G.z) : undefined; G.t = 0; this.sisa = 99; void this.temu(undi(D.zonaDi(x, a.z), dekat), titik); return; }
      }
      if (G.t > 0) { G.t -= dt; const n = Math.max(0, Math.sin(G.t * 2.6)) ** 0.5 * Math.min(1, G.t); q.set(G.x, G.z, 0.95, n * 1.3); if ((G.daun += dt * n) > 0.3) { G.daun = 0; this.daun(v(G.x, tinggi(G.x, G.z) + 0.8, G.z), 3); if (Math.hypot(G.x - a.x, G.z - a.z) < 8) p.g.sound.play("langkah-rumput", 0.4); } if (G.t <= 0) { q.w = 0; G.jeda = rnd(5, 11); } }
      else if ((G.jeda -= dt) <= 0) { // pilih petak di dekat pemain, tidak persis di kakinya
        for (let i = 0; i < 24; i++) { const s = D.SEMAK[Math.floor(Math.random() * D.SEMAK.length)], gx = s.x + rnd(-0.6, 0.6) * s.r, gz = s.z + rnd(-0.6, 0.6) * s.s, d = Math.hypot(gx - x, gz - a.z); if (d > 2.4 && d < 9.5 && D.rimbun(gx, gz) > 0.2) { G.x = gx + D.HX; G.z = gz; G.t = rnd(4.5, 7); G.daun = 0; break; } } if (G.t <= 0) G.jeda = 1.5; }
    }
  }
  update(dt: number) {
    const p = this.p, T = p.g.time, a = p.pemain.pos, f = p.kam.f; this.rumput(dt);
    if (p.bebas) { if (a.x - H.HX > H.PINTU.x) void this.keluar(); if (this.kosong && Math.hypot(a.x - H.HX - H.ALTAR.x, a.z - H.ALTAR.z) < 4.4) void bertemu(p); const n = this.diAltar && !this.kosong && !p.g.store.state.ajak ? "Berdoa di altar" : p.misi.ajakan(); if (p.g.store.state.ajakan !== n) p.g.store.set({ ajakan: n }); } else if (p.g.store.state.ajakan) p.g.store.set({ ajakan: null });
    // tiga kartu melayang di atas altar
    this.kupu.update(dt, T, f); const c = this.isi.kartuAltar; if (this.atur) { this.atur(dt); for (const k of this.kartu) k.update(dt); } else this.kartu.forEach((k, i) => { if (!k.grup.visible) return; k.grup.scale.setScalar(i ? 0.385 : 0.477); const s = T * 0.7 + i * 2.094, r = i ? 0.52 : 0; k.grup.position.set(c.x + Math.cos(s) * r, c.y + 0.14 * Math.sin(T * 1.6 + i * 1.7) + (i ? -0.1 : 0.1), c.z + Math.sin(s) * r); k.badan.rotation.set(Math.sin(T * 1.1 + i) * 0.12, T * (i ? 0.9 : 0.6) + i, 0); k.u.uPijar.value = 0.22 + 0.12 * Math.sin(T * 2.3 + i) + this.pijar; k.update(dt); });
    if (Math.hypot(c.x - f.x, c.z - f.z) < 15 && Math.random() < dt * 7) p.fx.emit({ n: 1, pos: v(c.x + rnd(-0.9, 0.9), c.y - 0.9, c.z + rnd(-0.7, 0.7)), dir: v(0, 1, 0), cone: 0.2, speed: [0.2, 0.55], life: [1.4, 2.6], size: [0.06, 0.03], colors: ["#fff0a8", "#6fc4b0"], gain: 2.2, kind: "square" });
    // spora dari jamur pijar dan kunang siang di tempat teduh
    if (Math.random() < dt * 5) { const j = this.isi.jamur[Math.floor(Math.random() * this.isi.jamur.length)]; if (j && Math.hypot(j.x - f.x, j.z - f.z) < 14) p.fx.emit({ n: 1, pos: j, spread: 0.12, dir: v(0.1, 1, 0), cone: 0.4, speed: [0.1, 0.35], swirl: 0.6, life: [2, 3.6], size: [0.055, 0.02], colors: ["#d8fff0", "#7fe0c4"], gain: 2 }); }
    if (Math.random() < dt * 4) { const x = f.x + rnd(-10, 10), z = f.z + rnd(-9, 8); if (H.rimbun(x - H.HX, z) > 0) p.fx.emit({ n: 1, pos: v(x, tinggi(x, z) + rnd(0.7, 1.5), z), cone: 1, speed: [0.1, 0.4], swirl: 1.2, life: [2, 4], size: [0.06, 0.025], colors: ["#fff6b0", "#cfe070"], gain: 2 }); }
    this.isi.air.update(dt); const R = this.isi.air.reflektor; R.visible = p.lod.tampak(this.isi.air.titik, 1.6);
    p.g.sound.jarak(0, Math.max(0, 1 - Math.max(0, tepiAir(a.x, a.z)) / 7), 0);
  }
}
