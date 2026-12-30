/**
 * MISI TIGA AIR: yang bisa dilakukan pemain di map selama membawa kendi Nyi Kenanga.
 *  hulu  : di utara jembatan hutan; penunggunya harus ditenangkan dulu lewat duel, baru kendinya diisi.
 *  sawah : tiga pintu air di sepanjang jalan Lembah dibuka satu-satu, lalu Kang Wiji mengisi kendinya.
 *  desa  : titipan beras Pak Saka diantar ke Ranti, lalu air diambil di samping titian.
 * Tahapannya dibaca dari `cerita.langkah` (lihat tahapAir.ts). Adegan besarnya ada di kendiNaga.ts, batuWening.ts, dan airPergi.ts.
 */
import * as THREE from "three";
import { ease, rnd, v } from "../panggung";
import { AIR, tinggi, type P2 } from "./denah";
import * as B from "./denahBambu";
import * as H from "./denahHutan";
import * as L from "./denahLembah";
import { buatKendi } from "./kendi";
import { TAMU } from "./airPergi";
import { babak, jaga } from "./kiWana";
import { DESA, GOA_SURUT, HULU, KATA_SURUT, KENANGA_TUNGGU, NAMA_AIR, SAWAH } from "./naskahAir";
import type { Orang, Peta } from "./peta";
import { MisiTitian } from "./misiTitian";
import { LETAK_PINTU } from "./pintuAir";
import { bawaKendi, isiKendi, PINTU, pintuTerbuka, sudah, tugasCerita, type Air3, type Langkah } from "./tahapAir";

export const TETES = ["#ffffff", "#d8f4ff", "#8fd3ec"];
const lembut = (k: number) => k * k * (3 - 2 * k);
/** tempat berdiri dan permukaan air yang dicelup. */
const HULU_DI: P2 = [H.HX - 2.75, -9.0], HULU_AIR = v(H.HX - 3.75, AIR, -9.25), DESA_DI: P2 = [B.HX - 0.75, 10.3], DESA_AIR = v(B.HX - 0.6, AIR, 11.5);

export class Misi {
  kendi = buatKendi();
  /** hasil duel liar terakhir; kosong kalau pemain kabur. Diisi game. */ hasilDuel?: string;
  /** duel yang sedang berjalan adalah melawan penunggu hulu. */ private hadang = false; private kilau = 0;
  /** babak berikutnya: jembatan ke timur. */ titian: MisiTitian;
  constructor(private p: Peta) { p.scene.add(this.kendi); this.titian = new MisiTitian(p, this); }

  private get c() { return this.p.g.store.state.cerita; }
  ada(l: Langkah) { return sudah(this.c, l); }
  /** langkah selesai: keadaan cerita dan papan tugas ikut berubah. */
  catat(...l: Langkah[]) { const S = this.p.g.store, c = this.c, baru = l.filter((q) => !c.langkah.includes(q)); if (baru.length) S.set({ cerita: { ...c, langkah: [...c.langkah, ...baru] } }); this.segarkan(); }
  segarkan() { this.p.g.store.set({ tugas: this.p.tujuan("Enam batu lagi. Tantang Ki Arga kalau kamu siap") }); }
  /** dipanggil setiap kali map ditinggalkan, termasuk ke layar duel; jadi `hadang` tidak dihapus di sini. */
  pulih() { this.kendi.visible = false; this.titian.pulih(); }

  /* ---------- titik di map ---------- */
  /** yang bisa dikerjakan di tempat ini sekarang: letaknya, ajakannya, dan kerjanya. */
  private titik(): { di: THREE.Vector3; r: number; ajak: string; kerja: () => void }[] {
    const c = this.c, p = this.p; if (p.di === "watu") return p.watu.titik(); if (p.di === "telaga") return p.telaga.titik(); if (!bawaKendi(c)) return this.titian.titik();
    if (p.di === "hutan" && !this.ada("hulu")) return [{ di: v(HULU_DI[0], tinggi(...HULU_DI), HULU_DI[1]), r: 2.4, ajak: "Isi kendi di hulu", kerja: () => void (this.ada("hadang") ? this.isi("hulu") : this.dihadang()) }];
    if (p.di === "lembah" && this.ada("wiji") && !this.ada("sawah")) return LETAK_PINTU.flatMap((q, i) => (this.ada(PINTU[i]) ? [] : [{ di: v(L.HX + q.x, q.y, q.z), r: 1.75, ajak: "Buka pintu air", kerja: () => void this.bukaPintu(i) }]));
    if (p.di === "bambu" && this.ada("ranti") && !this.ada("desa")) return [{ di: v(DESA_DI[0], tinggi(...DESA_DI), DESA_DI[1]), r: 1.9, ajak: "Isi kendi", kerja: () => void this.isi("desa") }];
    return [];
  }
  private dekat() { const a = this.p.pemain.pos; return this.titik().find((t) => Math.hypot(t.di.x - a.x, t.di.z - a.z) < t.r); }
  /** tulisan tombol di titik ini; kosong kalau tidak ada yang bisa dikerjakan. */
  ajakan() { return this.p.terdekat() || this.p.g.store.state.narasi ? null : this.dekat()?.ajak ?? null; }
  sapa() { if (this.p.terdekat()) return false; const t = this.dekat(); if (!t) return false; t.kerja(); return true; }

  /* ---------- obrolan ---------- */
  kata(id: string): string[] | undefined {
    const c = this.c, t = this.p.watu.kata(id) ?? this.p.telaga.kata(id) ?? this.titian.kata(id); if (t) return t; if (this.ada("surut")) return KATA_SURUT[id]; if (!bawaKendi(c)) return;
    if (id === "kenanga") return KENANGA_TUNGGU;
    if (id === "wiji" && !this.ada("sawah")) return this.ada("wiji") ? SAWAH.tunggu : SAWAH.minta;
    if (id === "saka" && !this.ada("desa")) return this.ada("saka") ? (this.ada("ranti") ? undefined : DESA.sakaTunggu) : DESA.saka;
    if (id === "ranti" && this.ada("saka") && !this.ada("desa")) return this.ada("ranti") ? DESA.rantiTunggu : DESA.ranti;
  }
  /** obrolan selesai: permintaannya diterima. */
  sesudah(id: string) {
    this.p.watu.sesudah(id); this.p.telaga.sesudah(id); this.titian.sesudah(id); if (!bawaKendi(this.c)) return; const g = this.p.g;
    if (id === "wiji" && !this.ada("wiji")) { this.catat("wiji"); g.sound.play("ok"); }
    else if (id === "saka" && !this.ada("saka")) { this.catat("saka"); g.sound.play("ok"); }
    else if (id === "ranti" && this.ada("saka") && !this.ada("ranti")) { this.catat("ranti"); g.sound.play("buff"); }
  }
  /** orang ini punya adegan sendiri sekarang, jadi obrolan biasanya tidak jalan. */
  ambilAlih(o: Orang) { if (this.titian.ambilAlih(o)) return true; if (o.d.id !== "wiji" || !bawaKendi(this.c) || this.ada("sawah") || pintuTerbuka(this.c) < 3) return false; void this.panen(o); return true; }
  /** kalimat saat batu goa diperiksa sesudah air pergi. */
  goa() { return this.ada("surut") ? GOA_SURUT : null; }

  /* ---------- hulu: penunggunya ---------- */
  private async dihadang() {
    const P = this.p, g = P.g; this.mulai(); const A = babak(P), p = P.pemain;
    await jaga((async () => {
      void A.kamera(null, { f: () => p.pos.clone().lerp(HULU_AIR, 0.4).add(v(0, 1.0, 0)), h: 9.4, el: 22, az: 45 }, 1.4); await A.jalan([HULU_DI], 2.2); await A.tunggu(P.hadapkan(p, HULU_AIR, 0.3)); await A.ucap(p, HULU.haus);
      g.sound.play("langkah-rumput", 1); await A.diam(0.35); void P.kaget(P.pet.a); await A.ucap(p, HULU.curiga);
      g.store.set({ bars: false }); this.hadang = true; this.hasilDuel = undefined; const id = this.c.awal === "merakara" ? "layangga" : "merakara";
      await P.hutan.temu({ id, lv: 4, langka: 1 }, v(p.pos.x + 2.6, 0, p.pos.z + 1.6));
    })());
  }
  /** kembali dari duel, pemain sudah berdiri lagi di hulu. */
  pulangDuel() {
    const P = this.p, h = this.hasilDuel, q = P.pemain.pos; if (this.titian.pulangDuel() || !this.hadang) return; this.hadang = false; if (!bawaKendi(this.c) || Math.hypot(q.x - HULU_DI[0], q.z - HULU_DI[1]) > 4) return;
    if (h === "menang" || h === "tangkap") { this.catat("hadang"); void this.isi("hulu", h === "menang" ? HULU.usai : undefined); }
    else { const S = P.g.store; S.set({ narasi: HULU.gagal }); void P.g.wait(2.6).then(() => { if (S.state.narasi === HULU.gagal) S.set({ narasi: null }); }); }
  }

  /* ---------- sawah: pintu air ---------- */
  private async bukaPintu(i: number) {
    const P = this.p, g = P.g, S = g.store, q = LETAK_PINTU[i], pintu = P.lembah.isi.pintu, petak = v(L.HX + q.petak[0], q.y, q.petak[1]), di = v(L.HX + q.x, q.y, q.z); this.mulai(); const A = babak(P), p = P.pemain;
    P.penutup = () => { pintu.buka[i] = 1; this.catat(PINTU[i]); this.tutup(); };
    await jaga((async () => {
      void A.kamera(null, { f: di.clone().lerp(petak, 0.7).add(v(0, 0.6, 0)), h: 9.6, el: 27, az: 45 }, 1.3); await A.tunggu(P.hadapkan(p, di, 0.3));
      p.play(p.punya("command") ? "command" : "brace", { restart: true }); g.sound.play("derit"); await A.tunggu(A.gerak(0.7, (k) => (pintu.buka[i] = 0.25 * k + Math.sin(k * 34) * 0.02), ease.lin)); await A.diam(0.18);
      g.sound.play("batu", 0.6); g.shake(0.12); void A.gerak(0.4, (k) => (pintu.buka[i] = 0.25 + 0.75 * k), ease.out); g.sound.play("cipratan", 1.2); this.catat(PINTU[i]);
      // airnya menyembur dari bawah papan, lalu mengalir ke tengah petak
      const arah = petak.clone().sub(di).setY(0).normalize(); for (let n = 0; n < 9; n++) { P.fx.emit({ n: 7, pos: di.clone().addScaledVector(arah, 0.15 + n * 0.05).setY(q.y + 0.1), spread: [0.22, 0.03, 0.22], dir: arah.clone().setY(0.35), cone: 0.3, speed: [1.0, 2.6], gravity: 6, drag: 0.5, life: [0.4, 0.8], size: [0.09, 0.04], colors: TETES, gain: 1.2 }); if (n % 3 === 0) g.sound.play("cipratan", 0.4); await A.diam(0.16); }
      const n = pintuTerbuka(this.c); g.sound.play("aksara", n); await A.diam(0.9); P.penutup = undefined; this.tutup(); S.set({ narasi: SAWAH.buka[n - 1] }); void g.wait(2.4).then(() => { if (S.state.narasi === SAWAH.buka[n - 1]) S.set({ narasi: null }); });
    })());
  }
  /** ketiga pintu terbuka: kamera menuruni undakan yang berair, lalu Kang Wiji mengisi kendinya. */
  private async panen(o: Orang) {
    const P = this.p, g = P.g, p = P.pemain, n = o.a; o.sibuk = true; this.mulai(); const A = babak(P), Y = (x: number, z: number) => v(L.HX + x, L.tinggi(x, z), z);
    P.penutup = () => { o.sibuk = false; this.terisi("sawah"); };
    await jaga((async () => {
      g.sound.play("cipratan", 0.5); void P.hadapkan(n, Y(...TAMU)); void A.jalan([...P.rintang.jalur(p.pos.x, p.pos.z, L.HX + TAMU[0], TAMU[1]), [L.HX + TAMU[0], TAMU[1]]], 2.4).then(() => P.hadapkan(p, n.pos));
      void A.kamera({ f: Y(-3.4, 0.4).add(v(0, 0.6, 0)), h: 12, el: 25, az: 38 }, { f: Y(-8, 5).add(v(0, 0.9, 0)), h: 11, el: 21, az: 45 }, 5.2); for (const t of SAWAH.panen) await A.ucap(n, t);
      void A.kamera(null, { f: () => p.pos.clone().lerp(n.pos, 0.5).add(v(0, 1.05, 0)), h: 8, el: 18, az: 45 }, 1.4);
      const K = this.kendi, a = p.at(0.3, 1.02), b = n.at(0.3, 0.98); K.visible = true; K.scale.setScalar(1); await A.tunggu(A.gerak(0.7, (k) => { K.position.lerpVectors(a, b, k); K.position.y += Math.sin(k * Math.PI) * 0.35; }, lembut)); g.sound.play("cap");
      await this.serap(A, () => v(L.HX - 10.3, L.dasar(-10.3, 5.2) + 0.3, 5.2), b); await A.ucap(n, SAWAH.isi); await A.tunggu(A.gerak(0.7, (k) => { K.position.lerpVectors(b, p.at(0.3, 1.02), k); K.position.y += Math.sin(k * Math.PI) * 0.35; }, lembut));
      await this.pamer(A, "sawah"); await A.ucap(p, SAWAH.balas); await A.ucap(n, SAWAH.janji); P.penutup = undefined; o.sibuk = false; n.play(o.d.gerak ?? "idle"); this.terisi("sawah");
    })());
  }

  /* ---------- mengisi kendi ---------- */
  private async isi(ke: "hulu" | "desa", kata?: string) {
    const P = this.p, g = P.g, p = P.pemain, [di, air] = ke === "hulu" ? [HULU_DI, HULU_AIR] : [DESA_DI, DESA_AIR], A0 = ke === "hulu" ? P.hutan.isi.air : P.bambu.isi.air; this.mulai(); const A = babak(P);
    P.penutup = () => this.terisi(ke);
    await jaga((async () => {
      const dekat = { f: () => p.pos.clone().lerp(air, 0.42).add(v(0, 0.95, 0)), h: 7.8, el: 19, az: ke === "hulu" ? 8 : -6 };
      // hulu: menyusuri kali dari mata airnya. desa: menuruni lereng dari kincir sampai ke titian
      if (ke === "hulu") void A.kamera({ f: v(H.HX - 5.4, 0.7, -11.5), h: 11, el: 25, az: 45 }, dekat, 3.0); else void A.kamera({ f: P.bambu.isi.kincir.position.clone(), h: 12.5, el: 22, az: 45 }, dekat, 5.4);
      await A.jalan([di], 2.0); await A.tunggu(P.hadapkan(p, air, 0.3)); if (kata) await A.ucap(p, kata); else if (ke === "desa") await A.diam(2.6); else await A.diam(1.2); if (ke === "desa") await A.ucap(p, DESA.tepi);
      const K = this.kendi, tangan = p.at(0.3, 1.02), celup = air.clone().setY(AIR + 0.12); K.visible = true; K.rotation.set(0, 0, 0); K.scale.setScalar(1); g.sound.play("whoosh", 0.4);
      await A.tunggu(A.gerak(0.95, (k) => { K.position.lerpVectors(tangan, celup, k); K.position.y += Math.sin(k * Math.PI) * 0.28; K.rotation.z = -0.95 * k * k; }, lembut)); g.sound.play("cipratan", 0.9); A0.riak(air.x, air.z, 1.1);
      for (let i = 0; i < 5; i++) { g.sound.play("cap"); A0.riak(air.x + rnd(-0.12, 0.12), air.z + rnd(-0.12, 0.12), 0.5); P.fx.emit({ n: 6, pos: v(air.x, AIR + 0.06, air.z), spread: 0.12, dir: v(0, 1, 0), cone: 0.5, speed: [0.4, 1.2], gravity: 4, life: [0.3, 0.7], size: [0.08, 0.03], colors: TETES }); K.position.y = celup.y + Math.sin(i * 1.7) * 0.03; await A.diam(0.24); }
      g.sound.play("cipratan", 0.5); await A.tunggu(A.gerak(0.95, (k) => { K.position.lerpVectors(celup, tangan, k); K.position.y += Math.sin(k * Math.PI) * 0.3; K.rotation.z = -0.95 * (1 - k) ** 2; if (Math.random() < 0.5) P.fx.emit({ n: 1, pos: K.position, spread: 0.08, dir: v(0, -1, 0), cone: 0.2, speed: [0.1, 0.4], gravity: 6, life: [0.3, 0.6], size: [0.06, 0.03], colors: TETES }); }, lembut));
      await this.pamer(A, ke); if (ke === "desa") await A.ucap(p, DESA.harap); P.penutup = undefined; this.terisi(ke);
    })());
  }
  /** air melengkung naik dari petak ke kendi yang dipegang Kang Wiji. */
  private async serap(A: ReturnType<typeof babak>, dari: () => THREE.Vector3, ke: THREE.Vector3) {
    const mulut = ke.clone().add(v(0, 0.34, 0)); for (let i = 0; i < 16; i++) { const q = dari(); this.p.fx.emit({ n: 5, pos: q, spread: 0.12, dir: v(0, 1, 0), cone: 0.25, speed: [2.2, 3.4], attract: mulut, pull: 9, drag: 0.6, life: [0.7, 1.05], size: [0.1, 0.05], colors: TETES, gain: 1.4 }); if (i % 4 === 0) this.p.g.sound.play("cipratan", 0.35); await A.diam(0.11); } await A.diam(0.5);
  }
  /** kendi berpijar sebentar sambil nama airnya disebut. */
  private async pamer(A: ReturnType<typeof babak>, ke: Air3) {
    const g = this.p.g, S = g.store, K = this.kendi, F = this.p.fx, n = isiKendi(this.c).filter((a) => a !== ke).length + 1, dasar = K.position.clone(); g.sound.play("aksara", n); g.sound.play("perfect"); F.glow(dasar.clone(), "#8fd3ec", 1.2, 1.2, 1.1); F.sparks(dasar, 18, 2.6, TETES);
    S.set({ tempat: { nama: NAMA_AIR[ke], sub: `Kendi terisi, ${n} dari 3` } }); await A.tunggu(A.gerak(2.5, (k) => { K.position.y = dasar.y + 0.95 * Math.min(1, 2.2 * Math.sin(k * Math.PI)); K.rotation.y = k * 6.283; K.scale.setScalar(1 + 0.35 * Math.sin(k * Math.PI)); }, lembut)); S.set({ tempat: null });
  }
  private terisi(ke: Air3) { this.catat(ke); this.tutup(); }

  /* ---------- awal dan akhir adegan kecil ---------- */
  mulai() { this.p.berhenti(); this.p.g.store.set({ bars: true, lewati: true, ajak: null, ajakan: null, tempat: null, papan: false }); }
  /** `narasi` = biarkan tulisan yang sedang tampil. */
  tutup(narasi = false) { const P = this.p, p = P.pemain; P.adegan++; P.penutup = undefined; this.kendi.visible = false; this.kendi.rotation.set(0, 0, 0); this.kendi.scale.setScalar(1); p.speed = 1; p.play("idle"); P.g.store.set({ bars: false, lewati: false, tempat: null, balon: null, ...(narasi ? {} : { narasi: null }) }); P.lepas(); this.segarkan(); }

  /** kilau kecil naik dari titik yang bisa dikerjakan, supaya terlihat dari jauh. */
  update(dt: number) {
    this.titian.update();
    if (!this.p.bebas || (this.kilau += dt) < 0.16) return; this.kilau = 0; const f = this.p.kam.f;
    for (const t of this.titik()) if (Math.hypot(t.di.x - f.x, t.di.z - f.z) < 15) this.p.fx.emit({ n: 1, pos: t.di.clone().setY(t.di.y + 0.3), spread: [0.4, 0.2, 0.4], dir: v(0, 1, 0), cone: 0.15, speed: [0.35, 0.8], life: [1.0, 1.8], size: [0.09, 0.03], colors: TETES, gain: 2.2, kind: "square" });
  }
}
