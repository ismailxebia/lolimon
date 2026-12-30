/**
 * PADANG WATU TEGAK saat dikunjungi: datang dari jembatan timur Lembah, pulang lewat jalan yang sama.
 * Teka-tekinya memakai bayangan sungguhan: tiga batu digeser di alurnya sampai bayangan mereka bersambung ke Watu Peta. Letak batunya dihitung di denahWatu.ts dari arah matahari yang sama dengan yang menerangi map ini.
 */
import * as THREE from "three";
import { ease, rnd, v } from "../panggung";
import { Actor } from "../sprite";
import { Kedipa, cahayaKedipa } from "../tokoh/kedipa";
import { Tokoh } from "../tokoh/piksel";
import { laras2 } from "../tokoh/karakter/laras2";
import { wiji } from "../tokoh/karakter/wiji";
import type { Karakter } from "../tokoh/templat";
import { Halangan } from "./denah";
import * as L from "./denahLembah";
import * as T from "./denahWatu";
import { KupuBanyak } from "./kebunWana";
import { babak, jaga } from "./kiWana";
import { PEDATI } from "./naskahTelaga";
import { WATU } from "./naskahTitian";
import { kilatan } from "./kilatan";
import type { Orang, Peta } from "./peta";
import { sudah } from "./tahapAir";
import type { Warga } from "./warga";
import type { IsiWatu } from "./watuBangun";

const TIRAI = [0.055, 0.05, 0.03] as const, warna = (h: string) => new THREE.Color(h);
export const MATAHARI_WATU = v(...T.SURYA).normalize();
/** enam titik jatuh cahaya: gerbang batu, kubur, pelataran, punden, trembesi, dan jalan timur. */
export const SOROT_WATU = ([[-8.4, 4.4, 1.2], [-14.2, -4.6, 1.3], [-3.6, 0.4, 1.1], [3.8, -13.8, 1.2], [12.8, -5.6, 1.4], [11.6, 5.0, 1.1]] as const).map(([x, z, r]): [number, number, number] => [T.HX + x, z, r]);
const SASI: Warga = { id: "sasi", nama: "Sasi", x: -5.4, z: 3.3, hadap: 1.3, gerak: "idle", kata: { awal: WATU.sasi, win: WATU.sasi, lose: WATU.sasi } };
const KARTA: Warga = { id: "karta", nama: "Pak Karta", x: 13.5, z: 4.3, hadap: -1.0, gerak: "idleKhas", kata: { awal: WATU.karta, win: WATU.karta, lose: WATU.karta } };
const DEBU = ["#e8dcb8", "#c8b48a"], EMAS = ["#ffffff", "#ffe6a0", "#ffc85a"];

export class PadangWatu {
  isi!: IsiWatu; rintang = new Halangan(T.WILAYAH, (x, z) => T.tertutup(x - T.HX, z)); orang: Orang[] = []; private badan: Tokoh[] = [];
  /** perhentian tiap batu sekarang. */ henti = T.GESER.map((q) => q.awal); private padat = T.GESER.map((q) => this.rintang.tambahBulat(T.HX + q.x, q.z, 0.4, true));
  private kupu = new KupuBanyak(12, { x: T.HX - 13.4, z: 0.2 }); /** sudah pernah datang; dan sudah mengobrol dengan Sasi. */ pernah = false; kenal = false; private nyala = 0; private angin = 0;
  /** siluet Kedipa untuk kunjungan pertama; hanya tampil selama adegan kilatan. */ kedipa!: Actor; wujud!: Kedipa; cahaya!: ReturnType<typeof cahayaKedipa>; /** laju Kedipa (satuan per detik) dan panjang seretan cahayanya paling jauh (piksel). */ laju = v(0, 0, 0); seret = 130;
  constructor(private p: Peta) {}

  async bangun(jeda: () => Promise<void>, dir: THREE.Vector3) {
    const p = this.p, { bangunWatu } = await import("./watuBangun"); await jeda(); this.isi = await bangunWatu(this.rintang, p.lod, jeda); this.isi.grup.add(this.kupu.grup); this.isi.grup.visible = false; p.scene.add(this.isi.grup); await jeda();
    this.huni(SASI, laras2, { N: "#5f8f8a", n: "#40696a", m: "#294648", z: "#9cc4b4", h: "#3a2a2c", j: "#5e4440" }, dir); await jeda();
    this.huni(KARTA, { ...wiji, idleKhas: [{ t: 2.4 }, { t: 3.2, toleh: -18, putar: -6, angguk: 6 }, { t: 4.2, toleh: -16, putar: -5, angguk: 12 }, { t: 5.0, angguk: -6 }, { t: 6.4 }] }, { N: "#9a5a3c", n: "#74402f", m: "#4e2b28", z: "#cf8f5e", w: "#6f8a5a", x: "#526c48", v: "#3a5038" }, dir); await jeda();
    { const k = (this.wujud = new Kedipa(p.g.renderer)), a = (this.kedipa = new Actor("kedipa", { meta: k.meta, color: k.color, aux: k.aux, live: k }, p.scene, dir, { near: 0.25, blob: 0.01, height: 1.15 })); this.cahaya = cahayaKedipa(k); a.mesh.add(this.cahaya.m); a.mat.u.uDissolve.value = 1; a.place(T.HX, 0, 0, 0); a.update(0, p.g.camera); a.visible = a.group.visible = false; await jeda(); }
    this.letak(); this.rintang.siapkan(); await jeda();
  }
  private huni(warga: Warga, badan: Karakter, rona: Partial<Karakter["warna"]>, dir: THREE.Vector3) {
    const p = this.p, d: Warga = { ...warga, x: T.HX + warga.x }, t = new Tokoh(p.g.renderer, { ...badan, nama: d.nama!, warna: { ...badan.warna, ...rona } }), y = T.tinggi(warga.x, d.z); this.badan.push(t);
    const a = new Actor(d.id, { meta: t.meta, color: t.color, aux: t.aux, live: t }, p.scene, dir, { near: 0.3, blob: 1.2, height: 1.8 }).place(d.x, y, d.z, d.hadap); a.lantai = y; a.hemat = 5; a.group.visible = false;
    this.orang.push({ a, d, ke: 0, diam: 3, sibuk: false, badan: this.rintang.tambahBulat(d.x, d.z, 0.2, true) });
  }
  buang() { for (const t of this.badan) t.buang(); this.wujud?.buang(); }
  private get usai() { return sudah(this.p.g.store.state.cerita, "watu"); }
  /** pedatinya sudah beres: gerobak dan Pak Karta pindah ke pasar, jalan timur terbuka. */
  private get jalan() { return sudah(this.p.g.store.state.cerita, "pedati"); }
  private terbuka?: boolean;
  private jalur() {
    if (!this.isi) return; const buka = this.jalan, G = this.isi.gerobak, k = this.orang.find((o) => o.d.id === "karta"); G.grup.visible = !buka; if (k) { k.a.visible = !buka; if (buka) k.a.group.visible = false; k.badan.r = buka ? -9 : 0.2; }
    if (this.terbuka === buka) return; this.terbuka = buka; for (const { b, r } of G.sekat) b.r = buka ? -9 : r; this.rintang.perbarui({ x0: T.HX + 12.5, x1: T.HX + 20, z0: 0, z1: 6.5 });
  }
  /** batunya berdiri di perhentian masing-masing; `geser` = pecahan perjalanan batu ke-`i`. */
  private letak(i = -1, s = 0) { if (!this.isi) return; this.isi.geser.forEach((o, k) => { const [x, z] = T.letakGeser(k, k === i ? s : this.henti[k]); o.position.set(T.HX + x, T.DATAR, z); this.padat[k].x = T.HX + x; this.padat[k].z = z; }); }
  samakan() { if (this.usai) this.henti = T.GESER.map((q) => q.benar); else if (!sudah(this.p.g.store.state.cerita, "titian")) { this.henti = T.GESER.map((q) => q.awal); this.kenal = this.pernah = false; } this.nyala = this.usai ? 1 : 0; this.letak(); this.jalur(); }
  pulih() { for (const o of this.orang) o.sibuk = false; this.samakan(); }
  tampil(ya: boolean) { if (this.kedipa) this.kedipa.visible = this.kedipa.group.visible = false; for (const o of this.orang) { o.sibuk = false; o.a.group.visible = ya; if (ya) { o.a.facing = o.d.hadap; o.a.play(o.d.gerak ?? "idle"); } } if (ya) this.samakan(); }

  /* ---------- masuk dan pulang ---------- */
  /** ujung jalan timur di Lembah, sesudah jembatannya jadi. */
  diLembah() {
    const p = this.p, a = p.pemain.pos; if (!p.bebas || a.x < L.HX + L.TIMUR.x || Math.abs(a.z - L.TIMUR.z) > 1.6) return;
    void p.hutan.tirai(() => {
      p.pindah("watu"); p.hutan.taruh(T.HX + T.TIBA.x, T.TIBA.z, Math.PI / 2); p.hutan.sebut("Padang Watu Tegak", "Batu yang lebih tua daripada raja", p.tujuan("Lihat-lihat batu tua, atau pulang ke lembah")); if (this.pernah) { p.lepas(); return; }
      // kunjungan pertama: dari puncak punden, kamera menyusuri lingkaran batu, lalu ada yang melintas (kilatan.ts)
      this.pernah = true; const id = p.adegan; p.kam.f.set(T.HX + 3.6, 2.6, -8); p.kam.h = 20; p.arahan = { f: () => v(T.HX - 5, 1.6, 0.6), h: 18.5, ikut: true, cepat: 0.8, tajam: true }; void p.g.wait(2.6).then(() => { if (id === p.adegan) void kilatan(p); });
    }, TIRAI, "watu");
  }
  private kembali() { const p = this.p; void p.hutan.tirai(() => { const q = L.TIMUR.tiba; p.pindah("lembah"); p.hutan.taruh(L.HX + q.x, q.z, -Math.PI / 2); p.lepas(); p.hutan.sebut("Lembah Banyu Undak", "Di seberang jembatan timur", p.tujuan("Naiki pematang menuju jembatan gantung")); }, TIRAI, "lembah"); }

  /* ---------- yang bisa dikerjakan ---------- */
  titik() {
    const Q = T.PETA_BATU, o = [{ di: v(T.HX + Q.x, T.DATAR, Q.z), r: 1.75, ajak: "Baca batu bundar", kerja: () => void this.baca() }];
    if (!this.usai) T.GESER.forEach((_, i) => { const [x, z] = T.letakGeser(i, this.henti[i]); o.unshift({ di: v(T.HX + x, T.DATAR, z), r: 1.35, ajak: "Dorong batu", kerja: () => void this.dorong(i) }); }); return o;
  }
  kata(id: string) { return id === "sasi" ? (this.usai ? WATU.sasiUsai : this.kenal ? WATU.sasiLagi : WATU.sasi) : id === "karta" && this.usai ? PEDATI.minta : undefined; }
  sesudah(id: string) { if (id === "sasi") this.kenal = true; else if (id === "karta" && this.usai && !this.jalan) this.pasangRoda(); }
  /** layar menutup sebentar: rodanya dipasang berdua, lalu pedatinya jalan duluan. */
  private pasangRoda() {
    const p = this.p, g = p.g, S = g.store; g.sound.play("derit"); void p.hutan.tirai(() => {
      p.misi.catat("pedati"); this.jalur(); p.hutan.taruh(T.HX + 13.4, 3.5, Math.PI / 2); g.sound.play("papan", 0.8); p.lepas(); const t = PEDATI.jadi; S.set({ narasi: t }); void g.wait(3.4).then(() => { if (S.state.narasi === t) S.set({ narasi: null }); });
    }, TIRAI);
  }
  private async baca() {
    const P = this.p, M = P.misi, p = P.pemain, q = v(T.HX + T.PETA_BATU.x, T.DATAR, T.PETA_BATU.z); M.mulai(); const A = babak(P); P.penutup = () => M.tutup();
    await jaga((async () => { void A.kamera(null, { f: () => p.pos.clone().lerp(q, 0.6).add(v(0, 0.7, 0)), h: 8.6, el: 32, az: 45 }, 1.2); await A.tunggu(P.hadapkan(p, q, 0.3)); for (const t of this.usai ? WATU.ingat : WATU.pudar) await A.ucap(p, t); M.tutup(); })());
  }
  /** pemain mendorong dari sisi tempat ia berdiri; sekali dorong satu perhentian. */
  private async dorong(i: number) {
    const P = this.p, g = P.g, M = P.misi, p = P.pemain, s0 = this.henti[i], [x0, z0] = T.letakGeser(i, s0), [ax, az] = T.ALUR, sisi = (p.pos.x - T.HX - x0) * ax + (p.pos.z - z0) * az >= 0 ? 1 : -1, s1 = s0 - sisi, S = g.store;
    const kabar = (t: string) => { S.set({ narasi: t }); void g.wait(2).then(() => { if (S.state.narasi === t) S.set({ narasi: null }); }); };
    if (s1 < 0 || s1 >= T.HENTI) { g.sound.play("batu", 0.4); g.shake(0.05); kabar(WATU.mentok); return; }
    M.mulai(); S.set({ lewati: false }); const A = babak(P), berdiri = (s: number) => { const [x, z] = T.letakGeser(i, s); return v(T.HX + x + ax * sisi * 0.74, T.DATAR, z + az * sisi * 0.74); };
    const akhir = () => { this.henti[i] = s1; this.letak(); const q = berdiri(s1); p.pos.copy(q); p.lantai = q.y; }; P.penutup = () => { akhir(); M.tutup(); };
    await jaga((async () => {
      void A.kamera(null, { f: v(T.HX + 1.6, 0.9, 0.3), h: 12.6, el: 30, az: 45 }, 1.0); const a = p.pos.clone(), b = berdiri(s0), hadap = Math.atan2(-ax * sisi, -az * sisi), jalan = p.punya("jelajah") ? "jelajah" : "walk"; p.play(jalan); p.speed = P.tempo(jalan, 1.6); await A.tunggu(A.gerak(0.3, (k) => { p.pos.lerpVectors(a, b, k); p.pos.y = p.lantai = T.tinggi(p.pos.x - T.HX, p.pos.z); p.facing += Math.atan2(Math.sin(hadap - p.facing), Math.cos(hadap - p.facing)) * 0.3; }));
      p.facing = hadap; p.play(p.punya("brace") ? "brace" : "idle"); await A.diam(0.14); p.play(jalan); p.speed = P.tempo(jalan, 0.95); g.sound.play("batu", 0.9); g.sound.play("rumble", 0.5); let d = 0;
      await A.tunggu(A.gerak(1.0, (k) => { const s = s0 + (s1 - s0) * k, q = berdiri(s); this.letak(i, s); this.isi.geser[i].rotation.z = Math.sin(k * 46) * 0.008 * (1 - k); p.pos.copy(q); p.lantai = q.y; g.rumble(0.05 * Math.sin(k * Math.PI)); if (k - d > 0.12) { d = k; const o = this.isi.geser[i].position; P.fx.emit({ n: 4, pos: o.clone().add(v(rnd(-0.3, 0.3), 0.05, rnd(-0.3, 0.3))), spread: 0.25, dir: v(-ax * sisi, 0.6, -az * sisi), cone: 0.7, speed: [0.2, 0.8], drag: 2, life: [0.5, 1.1], size: [0.14, 0.42], colors: DEBU, kind: "puff", add: false, alpha: 0.45 }); } }, ease.io));
      g.rumble(0); g.shake(0.1); g.sound.play("heavy", 0.35); p.speed = 1; p.play("idle"); akhir(); this.isi.geser[i].rotation.z = 0; await A.diam(0.25);
      const pas = T.GESER.map((q, k) => this.henti[k] === q.benar); if (pas.every(Boolean)) { await this.terbaca(A); return; } P.penutup = undefined; M.tutup();
      if (pas[i]) { g.sound.play("aksara", pas.filter(Boolean).length); const o = this.isi.geser[i].position; P.fx.ring(o.clone().setY(T.DATAR + 0.08), "#ffe6a0", 0.5, 0.8, 1.6); kabar(WATU.pas[pas.filter(Boolean).length - 1]); }
    })());
  }
  /** ketiga bayangan bersambung: cahaya berjalan menyusurinya sampai ke Watu Peta. */
  private async terbaca(A: ReturnType<typeof babak>) {
    const P = this.p, g = P.g, M = P.misi, p = P.pemain, S = g.store, Q = T.PETA_BATU, peta = v(T.HX + Q.x, T.DATAR + 0.12, Q.z), pangkal = v(T.HX + T.GESER[0].x, T.DATAR + 0.08, T.GESER[0].z), o = this.orang[0], n = o.a; o.sibuk = true;
    const di = v(T.HX + Q.x - 0.95, T.DATAR, Q.z + 1.35), diN = v(T.HX + Q.x + 1.55, T.DATAR, Q.z + 0.75), usai = () => { M.catat("watu"); this.samakan(); g.rumble(0); g.sound.peta(true); n.pos.set(o.d.x, T.tinggi(o.d.x - T.HX, o.d.z), o.d.z); n.lantai = n.pos.y; n.facing = o.d.hadap; o.sibuk = false; n.play("idle"); M.tutup(); };
    P.penutup = () => { usai(); P.lompatKamera(); }; S.set({ lewati: true, bars: true });
    g.sound.petaRedam(); void A.kamera(null, { f: pangkal.clone().lerp(peta, 0.4).add(v(0, 0.9, 0)), h: 13, el: 31, az: 45 }, 1.8); await A.diam(1.5); g.sound.play("charge", 0.7);
    const q = pangkal.clone(); P.fx.light(() => q, "#ffd98a", 9, 3.4, { dist: 5 }); P.fx.glow(() => q, "#ffe6a0", 1.0, 3.2, 1.2, 0.05); let d = 0; void A.kamera(null, { f: () => q.clone().add(v(0, 0.8, 0)), h: 10.4, el: 28, az: 45 }, 1.6);
    await A.tunggu(A.gerak(3.0, (k) => { q.lerpVectors(pangkal, peta, k); if (k - d > 0.02) { d = k; P.fx.emit({ n: 5, pos: q, spread: [0.25, 0.03, 0.25], dir: v(0, 1, 0), cone: 0.4, speed: [0.2, 1.0], life: [0.7, 1.7], size: [0.11, 0.03], colors: EMAS, gain: 2 }); } T.GESER.forEach((_, i) => { if (Math.abs(k - i / 3) < 0.012) { g.sound.play("aksara", i + 1); g.shake(0.06); } }); }, ease.io));
    g.sound.play("perfect"); g.sound.play("aksara", 7); g.shake(0.16); P.fx.sparks(peta, 34, 3.2, EMAS); P.fx.ring(peta, "#ffe6a0", 1.2, 1.1, 2.6); void A.gerak(1.6, (k) => (this.nyala = k), ease.out); void A.kamera(null, { f: peta.clone().add(v(0, 0.25, 0)), h: 7.4, el: 44, az: 45 }, 2.0); await A.diam(2.4);
    // pemain dan Sasi mendekat
    p.pos.copy(di); p.lantai = di.y; n.pos.copy(diN); n.lantai = diN.y; p.facing = Math.atan2(peta.x - di.x, peta.z - di.z); n.facing = Math.atan2(peta.x - diN.x, peta.z - diN.z); P.pet.pasang(di.x - 0.9, di.z + 0.2, p.pos); void A.kamera(null, { f: peta.clone().add(v(0, 0.75, 0.6)), h: 8.6, el: 27, az: 45 }, 1.6); await A.diam(0.8);
    for (const t of WATU.baca) await A.ucap(p, t); await A.ucap(p, WATU.arah); await A.ucap(p, WATU.searah); await A.tunggu(P.hadapkan(n, p.pos, 0.3)); void P.hadapkan(p, n.pos, 0.3); for (const t of WATU.beringin) await A.ucap(n, t);
    S.set({ tempat: { nama: WATU.tamat[0], sub: WATU.tamat[1] } }); void A.kamera(null, { f: v(T.HX + 9, 1.4, 0), h: 17, el: 20, az: 45 }, 3.0); await A.diam(3.0); usai();
  }

  /* ---------- tiap frame ---------- */
  suasana() {
    const p = this.p, siang = 1 - p.waktu * 0.7; p.suasana(); p.surya.color.lerp(warna("#ffdc9a"), 0.5 * siang); p.surya.intensity *= 1.06; p.langit.color.lerp(warna("#e6ecd8"), 0.4 * siang); p.langit.groundColor.lerp(warna("#c0b070"), 0.5 * siang); p.langit.intensity *= 1.02;
    const f = p.scene.fog as THREE.Fog; f.color.lerp(warna("#dfe3c0"), 0.6 * siang); f.near += 2; p.unggun.intensity = 0; p.gaib.intensity = 0; p.sinar.redup(0.7); if (this.isi) this.isi.peta.mat.emissiveIntensity = this.nyala * (2.4 + 0.4 * Math.sin(p.g.time * 2.2));
    // saat Kedipa lewat: padang meredup kebiruan, jadi cahaya badannya yang paling terang
    const g = p.suram; if (g > 0.01) { const m = warna("#22324a"), f = p.scene.fog as THREE.Fog; f.color.lerp(m, 0.92 * g); p.surya.intensity *= 1 - 0.5 * g; p.surya.color.lerp(warna("#9fb4e8"), 0.6 * g); p.langit.intensity *= 1 - 0.3 * g; p.langit.color.lerp(warna("#6f8cd0"), 0.6 * g); p.langit.groundColor.lerp(warna("#3a4668"), 0.6 * g); p.sinar.redup(1 - 0.9 * g); }
  }
  update(dt: number) {
    if (this.kedipa.visible) {
      // seretan cahaya mengikuti laju antar-batu, bukan patahan kecilnya; dihitung di bidang layar dalam piksel badannya
      const k = this.kedipa, u = this.cahaya.u, c = this.p.g.camera, d = this.laju; k.update(dt, c); u.uT.value = this.p.g.time;
      const e = c.matrixWorld.elements, q = 0.055 * 64; u.uArah.value.set((d.x * e[0] + d.y * e[1] + d.z * e[2]) * q, (d.x * e[4] + d.y * e[5] + d.z * e[6]) * q).clampLength(0, this.seret);
    } this.p.kilat *= Math.exp(-dt * 7);
    const p = this.p, g = p.g, a = p.pemain.pos, f = p.kam.f; if (p.bebas && a.x < T.HX + T.PINTU.x && Math.abs(a.z - T.PINTU.z) < 2) this.kembali();
    this.kupu.update(dt, g.time, f); { const n = p.bebas ? p.misi.ajakan() : null; if (g.store.state.ajakan !== n) g.store.set({ ajakan: n }); }
    // biji ilalang hanyut melintasi padang
    this.angin += dt; while (this.angin > 0.12) { this.angin -= 0.12; const x = f.x + rnd(-13, 9), z = f.z + rnd(-10, 9); p.fx.emit({ n: 1, pos: v(x, T.tinggi(x - T.HX, z) + rnd(0.4, 2.2), z), dir: v(1, 0.12, -0.35), cone: 0.25, speed: [0.7, 1.7], swirl: 0.6, life: [3, 5.5], size: [0.06, 0.05], colors: ["#fffbe6", "#f4e6b4"], add: false, alpha: 0.85 }); }
    g.sound.jarak(0, 0, 0);
  }
}
