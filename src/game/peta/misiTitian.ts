/**
 * MISI JEMBATAN TIMUR: sesudah goa ditemukan.
 *  jembatan : Kang Wiji mengajak membangun lagi jembatan yang hanyut.
 *  bambu    : di Desa Bambu, Pak Saka mengajari mengetuk; satu dari tiga rumpun bunyinya nyaring.
 *  rotan    : di Alas Wingit dekat jalan selatan, dijaga monster liar.
 *  titian   : ketiga tetangga merakitnya bersama pemain, seirama kentongan. Bisa dilewati; jembatannya tetap jadi.
 */
import * as THREE from "three";
import { ease, rnd, v } from "../panggung";
import type { Actor } from "../sprite";
import { tinggi, type P2 } from "./denah";
import * as B from "./denahBambu";
import * as H from "./denahHutan";
import * as L from "./denahLembah";
import { TRIO } from "./hutan";
import { babak, jaga } from "./kiWana";
import { texTali } from "./lembahCat";
import type { Misi } from "./misiAir";
import { BANGUN, KATA_TITIAN, TITIAN_KATA as T } from "./naskahTitian";
import type { Orang, Peta } from "./peta";

const RUMPUN: P2[] = [[3.2, -5.8], [5.8, 5], [2.6, 4.6]], POHON: P2 = [-10.19, 7.68], AMBIL: P2 = [H.HX - 9.35, 8.85], Y = (x: number, z: number, naik = 0) => v(L.HX + x, L.tinggi(x, z) + naik, z);
/** tempat berdiri di tepi kali saat membangun: pemain, Kang Wiji, Pak Saka, Ranti. */
const DIRI: P2[] = [[5.1, 15.75], [4.95, 13.5], [3.9, 12.7], [3.5, 15.6]];
type Titik = { di: THREE.Vector3; r: number; ajak: string; kerja: () => void };

export class MisiTitian {
  private hadang = false; private rotan?: { grup: THREE.Group; gulung: THREE.Object3D }; private tamu?: { o: Orang; pos: THREE.Vector3; hadap: number }[]; private salah = 0;
  constructor(private p: Peta, private m: Misi) {}
  private get boleh() { return this.m.ada("jembatan") && !this.m.ada("titian"); }

  titik(): Titik[] {
    const p = this.p, m = this.m;
    if (p.di === "lembah" && !m.ada("titian")) return [{ di: Y(5.7, 14.6), r: 1.5, ajak: "Lihat jembatan", kerja: () => void this.renung(T.lihat, Y(9, 14.6)) }];
    if (!this.boleh) return [];
    if (p.di === "bambu" && m.ada("bilah") && !m.ada("bambu")) return RUMPUN.map(([x, z], i) => ({ di: v(B.HX + x, B.tinggi(x, z), z), r: 1.7, ajak: "Ketuk bambu", kerja: () => void this.ketuk(i) }));
    if (p.di === "hutan" && !m.ada("rotan")) return [{ di: v(H.HX + POHON[0], tinggi(H.HX + POHON[0], POHON[1]), POHON[1]), r: 1.9, ajak: "Ambil rotan", kerja: () => void this.dihadang() }];
    return [];
  }
  kata(id: string): string[] | undefined {
    const m = this.m; if (m.ada("titian")) return KATA_TITIAN[id]; if (m.ada("goa") && !m.ada("jembatan")) return id === "wiji" ? T.minta : undefined; if (!this.boleh) return;
    if (id === "wiji") return T.tunggu; if (id === "saka" && !m.ada("bambu")) return m.ada("bilah") ? T.sakaTunggu : T.saka; if (id === "ranti") return T.rantiTunggu;
  }
  sesudah(id: string) {
    const m = this.m, g = this.p.g; if (id === "wiji" && m.ada("goa") && !m.ada("jembatan")) { m.catat("jembatan"); g.sound.play("ok"); }
    else if (id === "saka" && this.boleh && !m.ada("bilah")) { m.catat("bilah"); g.sound.play("ok"); }
  }
  ambilAlih(o: Orang) { if (o.d.id !== "wiji" || !this.boleh || !this.m.ada("bambu") || !this.m.ada("rotan")) return false; void this.membangun(o); return true; }

  /** pemain bicara sendiri sambil memandang sesuatu. */
  private async renung(kata: string[], arah: THREE.Vector3) {
    const P = this.p, p = P.pemain; this.m.mulai(); const A = babak(P); P.penutup = () => this.m.tutup();
    await jaga((async () => { void A.kamera(null, { f: () => p.pos.clone().lerp(arah, 0.5).add(v(0, 0.8, 0)), h: 11, el: 22, az: 45 }, 1.6); await A.tunggu(P.hadapkan(p, arah, 0.3)); for (const t of kata) await A.ucap(p, t); this.m.tutup(); })());
  }
  private kabar(teks: string) { const S = this.p.g.store; S.set({ narasi: teks }); void this.p.g.wait(2.8).then(() => { if (S.state.narasi === teks) S.set({ narasi: null }); }); }

  /* ---------- bambu ---------- */
  private async ketuk(i: number) {
    const P = this.p, g = P.g, p = P.pemain, [x, z] = RUMPUN[i], di = v(B.HX + x, B.tinggi(x, z), z), tua = i === 2; this.m.mulai(); const A = babak(P); P.penutup = () => { if (tua) this.m.catat("bambu"); this.m.tutup(); };
    await jaga((async () => {
      void A.kamera(null, { f: () => p.pos.clone().lerp(di, 0.4).add(v(0, 1.2, 0)), h: 8.8, el: 18, az: 45 }, 1.0); await A.tunggu(P.hadapkan(p, di, 0.3)); const kena = p.pos.clone().lerp(di, 0.7).setY(p.pos.y + 1.15);
      const tok = () => { p.play(p.punya("command") ? "command" : "brace", { restart: true }); if (tua) { g.sound.play("denting", 0.9); g.sound.play("papan", 0.8); P.fx.ring(kena, "#ffe6a0", 0.3, 0.5, 1.2); } else g.sound.play("batu", 0.3); P.fx.emit({ n: 3, pos: di.clone().setY(di.y + 3.2), spread: [0.8, 0.5, 0.8], dir: v(0, -1, 0), cone: 0.6, speed: [0.2, 0.7], drag: 1, gravity: 0.7, swirl: 2, life: [1.4, 2.4], size: [0.12, 0.1], colors: ["#a8cc60", "#5a9648"], kind: "leaf", add: false }); };
      for (let n = 0; n < 3; n++) { tok(); await A.diam(n === 1 ? 0.62 : 0.4); } await A.diam(0.3); await A.ucap(p, tua ? T.ketuk[2] : T.ketuk[this.salah++ % 2]);
      if (tua) { for (let n = 0; n < 3; n++) { p.play(p.punya("command") ? "command" : "brace", { restart: true }); g.sound.play("hit", 0.5); g.shake(0.06); P.fx.emit({ n: 8, pos: kena.clone().setY(p.pos.y + 0.6), spread: 0.1, dir: p.pos.clone().sub(di).setY(0.8).normalize(), cone: 0.6, speed: [1, 2.6], gravity: 6, life: [0.4, 0.8], size: [0.09, 0.05], colors: ["#f4e0a8", "#d8b468"], add: false }); await A.diam(0.36); } g.sound.play("derit"); g.sound.play("ok"); this.m.catat("bambu"); this.kabar(T.bambu); }
      this.m.tutup(tua);
    })());
  }

  /* ---------- rotan ---------- */
  /** sulur rotan yang melilit pohon, dan gulungan yang sudah lepas di kakinya. */
  private tumbuh() {
    if (this.rotan || !this.p.hutan.isi) return; const grup = new THREE.Group(), kulit = new THREE.MeshLambertMaterial({ map: texTali(), color: "#c79a58" }), [x, z] = POHON, y = tinggi(H.HX + x, z), lilit = (r0: number, naik: number, putar: number, a0: number, r: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 22 }, (_, i) => { const k = i / 21, a = a0 + k * putar, q = r0 * (1.5 - 0.6 * Math.min(1, k * 3)) + 0.03 * Math.sin(k * 17); return v(Math.cos(a) * q, naik * k, Math.sin(a) * q); })), 90, r, 6);
    for (const g of [lilit(0.4, 3.0, 15, 0, 0.05), lilit(0.43, 2.4, -11, 2, 0.04), lilit(0.46, 1.6, 9, 4, 0.045)]) { const o = new THREE.Mesh(g, kulit); o.castShadow = o.receiveShadow = true; grup.add(o); }
    const gulung = new THREE.Group(); for (let i = 0; i < 5; i++) { const o = new THREE.Mesh(new THREE.TorusGeometry(0.34 - i * 0.02, 0.045, 6, 22), kulit); o.rotation.set(Math.PI / 2 + Math.sin(i * 2.1) * 0.1, Math.cos(i * 1.7) * 0.1, 0); o.position.set(Math.sin(i) * 0.03, 0.06 + i * 0.075, Math.cos(i) * 0.03); o.castShadow = true; gulung.add(o); } gulung.position.set(-0.35, 0, 1.15); grup.add(gulung);
    grup.position.set(H.HX + x, y, z); this.p.hutan.isi.grup.add(grup); this.rotan = { grup, gulung };
  }
  private async dihadang() {
    const P = this.p, g = P.g, p = P.pemain; this.m.mulai(); const A = babak(P), batang = v(H.HX + POHON[0], p.pos.y, POHON[1]);
    await jaga((async () => {
      void A.kamera(null, { f: () => p.pos.clone().lerp(batang, 0.4).add(v(0, 1.0, 0)), h: 9.4, el: 21, az: 45 }, 1.3); await A.jalan([AMBIL], 2.2); await A.tunggu(P.hadapkan(p, batang, 0.3)); for (const t of T.rotan) await A.ucap(p, t);
      g.sound.play("derit", 0.8); g.sound.play("langkah-rumput", 1); await A.diam(0.35); void P.kaget(P.pet.a); await A.ucap(p, T.curiga); const awal = g.store.state.cerita.awal, hulu = awal === "merakara" ? "layangga" : "merakara", id = TRIO.find((q) => q !== awal && q !== hulu) ?? TRIO[0];
      g.store.set({ bars: false }); this.hadang = true; this.m.hasilDuel = undefined; await P.hutan.temu({ id, lv: 6, langka: 1 }, v(p.pos.x - 2.4, 0, p.pos.z + 1.7));
    })());
  }
  pulangDuel() {
    if (!this.hadang) return false; this.hadang = false; const P = this.p, h = this.m.hasilDuel, q = P.pemain.pos; if (!this.boleh || Math.hypot(q.x - AMBIL[0], q.z - AMBIL[1]) > 4) return true;
    if (h === "menang" || h === "tangkap") void this.gulung(h === "menang"); else this.kabar(T.gagal); return true;
  }
  private async gulung(menang: boolean) {
    const P = this.p, p = P.pemain, g = P.g; this.m.mulai(); const A = babak(P); P.penutup = () => { this.m.catat("rotan"); this.m.tutup(); }; this.tumbuh();
    await jaga((async () => { const G = this.rotan!.gulung; void A.kamera(null, { f: () => p.at(0, 1.0), h: 8.4, el: 19, az: 45 }, 1.0); await A.tunggu(P.hadapkan(p, G.getWorldPosition(v(0, 0, 0)), 0.3)); if (menang) await A.ucap(p, T.usai);
      const a = G.position.clone(), b = this.rotan!.grup.worldToLocal(p.at(0, 1.2)); g.sound.play("whoosh", 0.5); await A.tunggu(A.gerak(0.7, (k) => { G.position.lerpVectors(a, b, k); G.position.y += Math.sin(k * Math.PI) * 0.5; G.scale.setScalar(1 - 0.75 * k * k); }, ease.io)); G.visible = false; G.position.copy(a); G.scale.setScalar(1); g.sound.play("cap"); g.sound.play("ok"); this.m.catat("rotan"); this.kabar(T.dapat); this.m.tutup(true); })());
  }

  /* ---------- membangun ---------- */
  private undang() {
    const P = this.p, Z = P.lembah; this.tamu = P.bambu.orang.map((o) => ({ o, pos: o.a.pos.clone(), hadap: o.a.facing })); for (const { o } of this.tamu) { o.sibuk = true; Z.orang.push(o); }
    [Z.orang[0], ...this.tamu.map((q) => q.o)].forEach((o, i) => { const q = Y(...DIRI[i + 1]); o.sibuk = true; o.a.pos.copy(q); o.a.lantai = q.y; o.a.facing = Math.PI / 2; o.a.group.visible = true; o.a.speed = 1; o.a.play("idle"); });
  }
  /** semua kembali ke tempatnya. Dipanggil juga kalau adegannya ditinggalkan di tengah jalan. */
  pulih() {
    const Z = this.p.lembah, t = this.tamu; if (!t) return; this.tamu = undefined; Z.orang.length = 2;
    for (const { o, pos, hadap } of t) { o.a.pos.copy(pos); o.a.lantai = pos.y; o.a.facing = hadap; o.sibuk = false; o.a.speed = 1; o.a.play("idle"); o.a.group.visible = this.p.di === "bambu"; o.badan.x = pos.x; o.badan.z = pos.z; }
    const w = Z.orang[0], q = Y(w.d.x, w.d.z); w.a.pos.copy(q); w.a.lantai = q.y; w.a.facing = w.d.hadap; w.sibuk = false;
  }
  private selesai() { const P = this.p, p = P.pemain; this.m.catat("titian"); P.lembah.samakan(); const q = Y(4.9, 14.6); if (p.pos.distanceTo(q) > 2) { p.pos.copy(q); p.lantai = q.y; p.facing = Math.PI / 2; P.pet.pasang(q.x - 0.9, q.z + 0.5, p.pos); P.lompatKamera(); } P.g.post.flash.set(0, 0, 0, 0); P.g.sound.peta(true); this.pulih(); P.lembah.kembali(); P.pet.diatur = false; this.m.tutup(); }
  private async membangun(o: Orang) {
    const P = this.p, g = P.g, S = g.store, p = P.pemain, Z = P.lembah, w = o.a, f = g.post.flash; o.sibuk = true; this.m.mulai(); const A = babak(P); P.penutup = () => this.selesai();
    await jaga((async () => {
      void A.kamera(null, { f: () => p.pos.clone().lerp(w.pos, 0.5).add(v(0, 1.2, 0)), h: 9.2, el: 20, az: 45 }, 1.4); void P.hadapkan(p, w.pos); await A.tunggu(P.hadapkan(w, p.pos)); for (const t of BANGUN.terima) await A.ucap(w, t);
      g.sound.petaRedam(); await A.tunggu(A.gerak(0.7, (k) => f.set(0.02, 0.025, 0.05, k), ease.out)); S.set({ narasi: BANGUN.pagi }); if (P.bambu.isi) this.undang(); else { const q = Y(...DIRI[1]); w.pos.copy(q); w.lantai = q.y; w.facing = Math.PI / 2; this.tamu = []; }
      const q = Y(...DIRI[0]); p.pos.copy(q); p.lantai = q.y; p.facing = Math.PI / 2; const e = Y(4.0, 16.7); P.pet.pasang(e.x, e.z, p.pos); const [saka, ranti] = this.tamu!.map((t) => t.o.a), semua = [w, saka, ranti, p].filter(Boolean) as Actor[], J = Z.titian;
      await A.diam(1.5); g.sound.peta(true); void A.kamera({ f: Y(9.4, 14.4).setY(0.6), h: 14, el: 26, az: 38 }, { f: Y(6.6, 14.4).setY(0.9), h: 11.5, el: 20, az: 45 }, 4.6); void A.gerak(1.0, (k) => f.set(0.02, 0.025, 0.05, 1 - k), ease.lin); await A.diam(1.4); S.set({ narasi: null });
      if (ranti) await A.ucap(ranti, BANGUN.ranti); await A.ucap(saka ?? w, BANGUN.aba); await A.ucap(p, BANGUN.damar);
      // seirama kentongan: tiap ketukan rakitannya maju selangkah, dan satu orang bergerak
      const pukul = 26, pandang = [Y(8.4, 14.5).setY(0.4), Y(9.6, 14.5).setY(0.5), Y(8.6, 14.5).setY(0.9)]; void A.kamera(null, { f: pandang[0], h: 10.6, el: 19, az: 45 }, 3.0);
      for (let n = 0; n < pukul; n++) {
        const cepat = n < 6 ? 0.52 : n < 18 ? 0.42 : 0.36, a = n / pukul, b = (n + 1) / pukul; g.sound.play("papan", n % 4 ? 0.7 : 1.1); if (n % 4 === 0) g.sound.play("denting", 0.35); if (n === 8) void A.kamera(null, { f: pandang[1], h: 10.2, el: 22, az: 38 }, 4.2); if (n === 18) void A.kamera(null, { f: pandang[2], h: 12, el: 20, az: 48 }, 3.4);
        const s = semua[n % semua.length]; s.play(s.punya("command") ? "command" : "brace", { restart: true });
        await A.tunggu(A.gerak(cepat, (k) => { const t = J.susun(a + (b - a) * Math.min(1, k * 1.5)); if (!t) return; if (a < 0.2) { g.sound.play("cipratan", 0.5); Z.isi.air.riak(t.x, t.z, 0.9); P.fx.emit({ n: 8, pos: v(t.x, -0.42, t.z), spread: 0.15, dir: v(0, 1, 0), cone: 0.6, speed: [0.9, 2.4], gravity: 6, life: [0.4, 0.8], size: [0.1, 0.04], colors: ["#ffffff", "#d8f4ff"] }); } else P.fx.emit({ n: 2, pos: t, spread: 0.2, dir: v(0, 1, 0), cone: 0.7, speed: [0.2, 0.7], life: [0.4, 0.8], size: [0.08, 0.2], colors: ["#f0dcae", "#d2b47c"], kind: "puff", add: false, alpha: 0.4 }); }));
      }
      J.susun(1); g.sound.play("perfect"); g.sound.play("aksara", 3); for (const s of semua) s.play(s.punya("win") ? "win" : "idle"); for (let i = 0; i < 5; i++) P.fx.emit({ n: 6, pos: v(L.HX + rnd(6.5, 12.5), rnd(1.5, 3), 14.6 + rnd(-1, 1)), spread: 0.6, dir: v(0.3, 0.2, 0), cone: 1, speed: [0.3, 1], gravity: 0.6, swirl: 2, life: [1.6, 3], size: [0.12, 0.1], colors: ["#ffe08a", "#ffc4da", "#c4dc8c"], kind: "leaf", add: false }); await A.diam(1.5);
      void A.kamera(null, { f: Y(5.6, 14.4).setY(1.0), h: 10, el: 19, az: 45 }, 2.0); for (const s of semua) s.play("idle"); for (const t of BANGUN.jadi) await A.ucap(saka ?? w, t); if (ranti) await A.ucap(ranti, BANGUN.selamat); void P.hadapkan(w, p.pos); await A.tunggu(P.hadapkan(p, w.pos)); for (const t of BANGUN.wiji) await A.ucap(w, t); await A.ucap(p, BANGUN.damar2);
      S.set({ tempat: { nama: BANGUN.tamat[0], sub: BANGUN.tamat[1] } }); void A.kamera(null, { f: Y(9.6, 14.4).setY(1.0), h: 13, el: 20, az: 45 }, 2.6); await A.diam(2.6); void A.gerak(0.45, (k) => f.set(0.02, 0.025, 0.05, k)); await A.diam(0.5); this.selesai(); P.lompatKamera(); g.flash("#050608", 1, 0.8);
    })());
  }
  update() { if (this.p.di !== "hutan") return; this.tumbuh(); const r = this.rotan; if (r && this.p.bebas) r.gulung.visible = !this.m.ada("rotan"); }
}
