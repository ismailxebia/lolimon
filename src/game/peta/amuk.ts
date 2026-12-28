/**
 * DUA ADEGAN GERBANG DI MAP.
 *  bangkit()      : Ki Arga menghentak; pelataran retak, batunya tercabut dan melayang; sesuatu menggedor dari balik pintu sampai rantai segel putus;
 *                   batu-batu itu merakit wajah Batara Kala yang mulutnya adalah pintu gerbang, meraung, lalu menelan semuanya. Gambar pecah ke arena.
 *  pulangMenang() : pemain berjalan keluar dari mulut Kala; Kala menerkam dari belakang, retak emas, lalu runtuh jadi hujan batu. Kampung terang lagi.
 * Dua-duanya bisa dilewati. Ki Arga sengaja nyaris tidak bergerak: satu hentakan, sisanya tegak memegang keris.
 */
import * as THREE from "three";
import { ease, rnd, v } from "../panggung";
import { L2, PUTAR, tinggi } from "./denah";
import { gelombang, GX, Kala, MUKA, petir } from "./murka";
import type { Peta } from "./peta";
import type { Batu } from "./puing";
import { KI_ARGA } from "./warga";

const BATAL = Symbol("adegan dihentikan"), TOSKA = ["#ffffff", "#7affea", "#2ff0cf"], EMAS = ["#fffbe0", "#ffd970", "#ff9a2e"], ASAP = ["#16323a", "#0c1a22", "#060a10"];
/** partikel tidak ikut diterangi lampu, jadi warna debunya diredupkan sendiri saat langit gelap. */
export const debu = (P: Peta) => ["#cdbb95", "#a08a66", "#6b5a44"].map((c) => new THREE.Color(c).multiplyScalar(1 - 0.72 * P.suram).lerp(new THREE.Color("#16302f"), 0.35 * P.suram));
const PINTU = v(GX, L2 + 1.5, -12.2);
/** tempat pemain dan Ki Arga berdiri setelah gerbang ditaklukkan. */
export const USAI = { pemain: v(6.75, L2, -8.75), arga: v(8.3, L2, -9.7) };

/** kosongkan panggung: dipanggil tiap kali map dimasuki, ditinggalkan, atau adegannya dibatalkan. */
export function bersihkan(P: Peta) {
  const p = P.g.post; P.puing.bersih(); P.kala.bersih(); P.retak.bersih(); P.kabut.u.uK.value = 0; P.kabut.u.uWarna.value.set("#2ff0cf"); P.kilat = P.emas = P.getarPintu = 0; P.kam.roll = 0; P.rantai.hisap = 0; p.blur = p.ca = p.lines = 0; p.center.set(0.5, 0.5); P.penutup = undefined;
}

/** alat kedua adegan: semua janji berhenti begitu adegannya dilewati. */
function alat(P: Peta) {
  const { g } = P, n = P.adegan, sah = () => n === P.adegan, tunggu = async <T,>(x: Promise<T>) => { const r = await x; if (!sah()) throw BATAL; return r; };
  return { sah, tunggu, diam: (s: number) => tunggu(g.wait(s)), gerak: (dur: number, fn: (k: number) => void, e = ease.lin) => g.tween(dur, (k) => { if (sah()) fn(k); }, e) };
}
/** pemain terdorong menjauh (+) atau terseret mendekat (-) dari pintu; berhenti di tepi penghalang. */
function geser(P: Peta, jauh: number, dur: number, A: ReturnType<typeof alat>, kepul = true) {
  const p = P.pemain, d = p.pos.clone().sub(PINTU).setY(0).normalize(); let k0 = 0, sisa = 0;
  void A.gerak(dur, (k) => { const s = (k - k0) * jauh; k0 = k; const x = p.pos.x + d.x * s, z = p.pos.z + d.z * s; if (P.rintang.bisa(x, z, p.pos.y, 0.2)) { p.pos.x = x; p.pos.z = z; } p.pos.y = p.lantai = tinggi(p.pos.x, p.pos.z); sisa += Math.abs(s); if (kepul && sisa > 0.07) { sisa = 0; P.fx.dust(p.pos.clone(), 2, 0.5, debu(P)); } }, ease.out);
}
/** debu dan kerikil yang rontok dari ambang gerbang. */
function rontok(P: Peta, n: number) {
  for (let i = 0; i < n; i++) { const q = v(GX + rnd(-1.9, 1.9), L2 + rnd(2.9, 5), -11.5); P.puing.lahir(q, rnd(0.04, 0.12), { v: v(rnd(-0.8, 0.8), rnd(-0.5, 0.8), rnd(0.4, 2)), akhir: rnd(3, 5) }); }
  P.fx.emit({ n: n * 3, pos: v(GX, L2 + 2.9, -11.6), spread: [1.9, 0.5, 0.1], dir: v(0, -1, 0.35), cone: 0.35, speed: [0.4, 1.6], drag: 1, gravity: 1.6, life: [0.7, 1.7], size: [0.16, 0.7], colors: debu(P), kind: "puff", add: false, alpha: 0.5 });
}
const samber = (P: Peta, x: number, y: number, z: number, k = 0.8) => { P.kilat = Math.max(P.kilat, k); petir(P.fx, v(x + rnd(-1.6, 1.6), L2 + 11, z - rnd(0, 2)), v(x, y, z)); P.g.sound.play("petir", k); P.fx.sparks(v(x, y, z), 12, 5, TOSKA); };

/* ================= sebelum bertarung ================= */
export async function bangkit(P: Peta) {
  const { g } = P, keluar = () => { g.post.potret(); void g.wait(0.034, true).then(() => { P.kam.roll = 0; P.badai = 0; g.keDuel(); }); };
  P.penutup = keluar; try { await murka(P); P.penutup = undefined; keluar(); } catch (e) { if (e !== BATAL) throw e; }
}
async function murka(P: Peta) {
  const { g, arga, pemain: p, pet, puing, rantai, retak, kabut, kala, fx: F } = P, S = g.store, A = alat(P), { diam, gerak, tunggu, sah } = A, K = kabut.u;
  S.set({ bars: true, tugas: null }); g.sound.petaRedam(); arga.play("talk"); await tunggu(P.bicara(arga, KI_ARGA.siap)); arga.play("idle"); S.set({ lewati: true }); P.pembicara = undefined; puing.tubuh = [{ p: p.pos, r: 0.36, h: 1.75 }, { p: arga.pos, r: 0.36, h: 1.85 }];

  /* --- 1. sunyi: burung pergi, cahaya padam --- */
  P.arahan = { f: () => p.pos.clone().lerp(arga.pos, 0.55).lerp(PINTU, 0.42).add(v(0, 1.35, 0)), h: 14, el: 21, az: -13, cepat: 1.3, tajam: true };
  if (P.pintu > 0.1) { g.sound.play("derit", 0.5); await tunggu(gerak(0.4, (k) => (P.pintu = 1 - k), ease.in)); rantai.pasang(); rantai.sentak(1.4); g.sound.play("heavy"); g.sound.play("rantai"); g.shake(0.4); F.dust(v(GX, L2, -11.6), 16, 1, debu(P)); await diam(0.45); }
  g.sound.play("gumam", 6); P.satwa.kaget(arga.pos, 60); void gerak(1.7, (k) => { P.suram = 0.62 * k; K.uK.value = 0.62 * k; K.uNyala.value = 0.5; }, ease.io); K.uSebar.value = 1;
  for (let i = 0; i < 2; i++) { g.sound.play("detak"); void gerak(0.5, (k) => { g.post.ca = 0.004 * (1 - k); }); if (i === 0) pet.takut(); await diam(0.72); }
  void P.hadapkan(p, PINTU, 0.6);

  /* --- 2. satu hentakan: pelataran retak, batunya tercabut --- */
  arga.play("command", { restart: true }); g.sound.play("charge", 0.42); F.gather(arga.at(0.4, 0.2), 30, 2.4, ["#eafffa", "#2ff0cf"], 0.09); await diam(0.42);
  const c = arga.at(0.3, 0).setY(L2); g.sound.play("boom"); g.sound.play("heavy"); g.shake(0.95); g.hitstop(0.09); g.flash("#d8fff4", 0.3, 0.22); g.shockwave(c, 0.065, 0.8); g.punch(0.08, 0.012, 0.5);
  gelombang(F, c, "#c8fff0", 9, 0.9, 1.1, 0.9); gelombang(F, c, "#2ff0cf", 15, 1.9, 0.8, 1.6); F.dustRing(c, 2.3, 44, debu(P)); F.light(c.clone().setY(L2 + 1), "#7affea", 40, 0.8, { dist: 13 }); F.sigil(c, "#2ff0cf", 4.6, 4.2, 1.5); P.kilat = 0.5; P.guncangDaun(46); P.badai = 0.5;
  for (const o of P.orang) if (o.a.visible && o.a.pos.y > 3) { o.a.face(PINTU); o.a.play("brace"); }
  retak.buat(c, 5 + Math.floor(Math.random() * 40)); void gerak(1.5, (k) => (retak.u.uMaju.value = 7.4 * k), ease.out); void gerak(1.2, (k) => { P.suram = 0.62 + 0.24 * k; K.uK.value = 0.62 + 0.24 * k; });
  // batu wajah Kala dan pecahan kecilnya sama-sama berasal dari lantai yang dilewati retakan
  const jauh = retak.titik.filter((t) => t.s > 0.7 && [p, arga].every((a) => Math.hypot(t.p.x - a.pos.x, t.p.z - a.pos.z) > 0.8)), potong = Kala.potong, siap: { k: number; s: number; h: THREE.Vector3; p: THREE.Vector3 }[] = [];
  for (let i = 0; i < potong.length + 52; i++) { const t = jauh[Math.floor(Math.random() * jauh.length)] ?? { p: v(GX, L2, -9.6), s: 1 }, k = potong[i], h = k ? v(...k.h) : v(rnd(0.05, 0.19), rnd(0.05, 0.16), rnd(0.05, 0.18)); siap.push({ k: k ? i : -1, s: t.s + rnd(0, 1.1), h, p: t.p.clone().add(v(rnd(-0.4, 0.4), 0, rnd(-0.4, 0.4))) }); }
  siap.sort((a, b) => a.s - b.s); const milik: (Batu | undefined)[] = []; let ke = 0; p.play("brace"); g.slow(0.5, 0.55);
  for (let t = 0; t < 1.75; t += 0.05) {
    let bunyi = false; while (ke < siap.length && siap[ke].s < 7.6 * (1 - (1 - Math.min(1, t / 1.45)) ** 3)) {
      const q = siap[ke++], besar = q.h.length(), d = q.p.clone().sub(c).setY(0).normalize(), b = puing.lahir(q.p.clone().setY(L2 - q.h.y * 0.7), q.h, { rupa: q.k >= 0 ? potong[q.k].j ?? "balok" : undefined, panas: 1, bara: 0.2, padam: 1.1, tembus: 0.16 + besar * 0.12, v: v(d.x * rnd(0.3, 1.6), rnd(4.6, 7.4), d.z * rnd(0.3, 1.6)), w: v(rnd(-3, 3), rnd(-2, 2), rnd(-3, 3)) });
      if (!b) continue; if (q.k >= 0) milik[q.k] = b; b.orbit.r = rnd(3.4, 6.6); b.orbit.y = rnd(3, 7.4); b.orbit.a = Math.atan2((q.p.z + 10.6) / 0.62, q.p.x - GX); void g.wait(rnd(0.3, 0.55)).then(() => { if (sah() && b.mode === "bebas") b.mode = "apung"; });
      if (besar > 0.4 || Math.random() < 0.3) F.dust(q.p, besar > 0.4 ? 4 : 2, 0.55 + besar * 0.5, debu(P)); if (besar > 0.5 && !bunyi) { bunyi = true; g.sound.play("batu", Math.min(1, besar)); g.shake(0.09); }
    }
    await diam(0.05);
  }

  /* --- 3. sesuatu menggedor dari dalam --- */
  P.arahan = { f: () => v(GX - 0.35, L2 + 2.35, -11), h: 12.8, el: 19, az: -17, cepat: 1.9, tajam: true }; await diam(0.55);
  for (let i = 0; i < 3; i++) {
    g.sound.play(i < 2 ? "heavy" : "banting"); g.sound.play("rantai"); g.sound.play("batu", 1); g.hitstop(0.05 + i * 0.02); g.shake(0.45 + i * 0.2); g.shockwave(PINTU, 0.02 + i * 0.012, 0.5); P.kilat = 0.3 + i * 0.2; const kuat = 0.13 + i * 0.06; void gerak(0.55, (k) => (P.getarPintu = -kuat * Math.sin(k * Math.PI * 3.4) * (1 - k) ** 1.4));
    rantai.nyala = 0.35 + i * 0.32; rantai.sentak(1 + i * 0.7); puing.sentak(0.9 + i * 0.8); rontok(P, 6 + i * 4); F.light(v(GX, L2 + 1.4, -11.2), "#4affdc", 14 + i * 12, 0.5, { dist: 7 }); F.emit({ n: 10 + i * 6, pos: v(GX, L2 + 1.3, -11.8), spread: [0.06, 1.1, 0.05], dir: v(0, 0.1, 1), cone: 0.35, speed: [1.5, 5], drag: 2, life: [0.2, 0.6], size: [0.09, 0.03], colors: TOSKA, gain: 2.4, kind: "spark", stretch: 0.4 });
    if (i === 1) samber(P, GX + 3.4, L2 + 2.6, -12, 0.7); await diam([0.92, 0.66, 0.36][i]); if (i < 2) g.sound.play("growl");
  }

  /* --- 4. rantai putus, pintu jebol --- */
  rantai.putus(); g.sound.play("mega"); g.sound.play("pecah"); g.sound.play("rantai"); g.slow(0.26, 0.75); g.shake(1.1); g.flash("#eafffa", 0.42, 0.16); g.shockwave(PINTU, 0.04, 0.8); g.punch(0.05, 0.014, 0.5); P.kilat = 1; void gerak(0.62, (k) => { P.pintu = k; P.getarPintu = 0; }, ease.back); void gerak(0.5, (k) => { P.suram = 0.86 + 0.14 * k; });
  for (let i = 0; i < 14; i++) puing.lahir(v(GX + rnd(-0.35, 0.35), L2 + 1.4 + rnd(-0.35, 0.35), -11.6), v(rnd(0.08, 0.2), rnd(0.06, 0.16), rnd(0.04, 0.08)), { panas: 1, v: v(rnd(-3.6, 3.6), rnd(1, 5), rnd(4, 9)), w: v(rnd(-14, 14), rnd(-14, 14), rnd(-14, 14)), akhir: rnd(4, 6) });
  puing.ledak(v(GX, L2 + 1.6, -12.4), 9, 8.5, 0.25); F.sparks(v(GX, L2 + 1.4, -11.5), 60, 11, TOSKA, v(0, 0.2, 1), 0.6); gelombang(F, v(GX, L2, -11.2), "#7affea", 17, 1.5, 1.1, 1.4); F.pillar(v(GX, L2, -12), "#2ff0cf", 2.1, 9, 1.5, 1.4); F.light(v(GX, L2 + 1.5, -10.6), "#7affea", 60, 1, { dist: 15 });
  F.emit({ n: 70, pos: v(GX, L2 + 0.9, -11.8), spread: [1, 0.8, 0.1], dir: v(0, 0.12, 1), cone: 0.32, speed: [2, 8], drag: 1.7, gravity: -0.3, life: [0.9, 2.4], size: [0.5, 1.9], colors: ASAP, kind: "puff", add: false, alpha: 0.72 }); P.guncangDaun(40); P.badai = 1;
  geser(P, 0.95, 0.9, A); samber(P, GX - 3.2, L2 + 2.8, -12, 1); void g.wait(0.3).then(() => { if (sah()) samber(P, GX + 1.95, L2 + 5.4, -12.2, 0.8); }); void gerak(1, (k) => { K.uK.value = 0.86 + 0.34 * k; K.uSebar.value = 1 + 0.8 * k; K.uNyala.value = 0.5 + 0.9 * k; }, ease.out); await diam(0.75);

  /* --- 5. batunya merakit wajah --- */
  P.arahan = { f: () => v(GX - 0.35, L2 + 3.3, -10.9), h: 14.6, el: 16, az: -23, cepat: 1.7, tetap: true, tajam: true }; g.sound.play("rumble", 2.4); g.rumble(0.5); void gerak(1.5, (k) => (kala.asap = k), ease.out);
  for (let u = 0; u <= 8; u++) { potong.forEach((k, i) => { if (k.urut !== u) return; let b = milik[i]; if (!b || !puing.batu.includes(b)) b = puing.lahir(v(GX + rnd(-6, 6), L2 + rnd(1, 6), rnd(-11, -8)), v(...k.h), { rupa: k.j ?? "balok", bara: 0.3 }); if (b) { b.bara = 0.22; b.padam = 1.1; kala.ikat(b, k); } }); if (u === 4) samber(P, GX - 1.95, L2 + 5.6, -12.2, 0.55); await diam(0.13); }
  await diam(0.62); g.rumble(0); g.sound.play("detak"); await diam(0.36);
  // matanya terbuka, mencari, lalu terkunci pada pemain
  kala.incar = v(GX - 6, L2 + 2, -7); g.sound.play("tatap"); P.kilat = 0.35; void gerak(0.42, (k) => { kala.mata = Math.min(1, k * 1.6); kala.kelopak = 0.75 * k; }, ease.back); await diam(0.62); kala.incar = p.pos; await diam(0.55);
  // raungan
  g.sound.play("raungKala"); g.sound.play("roarRhino"); g.shake(1); g.rumble(1.5); kala.getar = 0.022; void gerak(0.3, (k) => { kala.buka = k; kala.kelopak = 0.75 + 0.25 * k; kala.maju = 0.45 * k; }, ease.back); g.punch(0.09, 0.018, 0.9); P.kilat = 0.9; geser(P, 0.5, 1.2, A);
  const mulut = v(GX, L2 + 1.7, -11); puing.ledak(mulut, 10, 7, 0.3); F.emit({ n: 60, pos: mulut, spread: [0.9, 0.9, 0.1], dir: v(0, 0.05, 1), cone: 0.3, speed: [4, 13], drag: 1.6, life: [0.5, 1.3], size: [0.3, 1.3], colors: ASAP, kind: "puff", add: false, alpha: 0.5 }); F.sparks(mulut, 50, 13, TOSKA, v(0, 0.1, 1), 0.5);
  for (let i = 0; i < 7; i++) { g.shockwave(mulut, 0.034 - i * 0.003, 0.5); if (i % 2 === 0) gelombang(F, v(GX, L2, -11), "#2ff0cf", 14, 0.9, 0.55, 0.8); P.guncangDaun(8); g.post.lines = 0.16; if (i === 2) samber(P, GX + 4.4, L2 + 2.2, -12, 0.9); if (i === 4) samber(P, GX - 4.6, L2 + 1.9, -12, 0.9); await diam(0.17); }

  /* --- 6. menelan semuanya --- */
  g.sound.play("charge", 1.1); g.sound.play("whoosh"); puing.semua("hisap", (b) => b.mode !== "pasang"); rantai.hisap = 1; kala.getar = 0.03; P.arahan = { f: () => PINTU.clone().add(v(0, 0.3, 0)), h: 7.6, el: 15, az: -PUTAR + 4, cepat: 2.5, tetap: true, tajam: true }; geser(P, -0.9, 1.05, A);
  for (let i = 0; i < 6; i++) void g.wait(i * 0.13).then(() => { if (sah()) { F.gather(PINTU, 8, 5, TOSKA, 0.1); P.guncangDaun(7, PINTU); F.emit({ n: 10, pos: v(GX, L2 + 0.8, -8.6), spread: [3, 0.7, 1.4], cone: 1, speed: [0.2, 1], life: [0.6, 1.2], size: [0.6, 0.2], colors: ASAP, kind: "puff", add: false, alpha: 0.6, attract: PINTU, pull: 24, swirl: 9 }); } });
  await tunggu(gerak(1.08, (k) => { P.kam.roll = -k * k * 17; g.post.blur = k * k * 0.34; g.post.ca = k * k * 0.02; g.post.lines = 0.16 + k * 0.2; kala.maju = 0.45 + 0.5 * k; if (k > 0.86) kala.buka = 1 - ((k - 0.86) / 0.14) * 0.8; })); g.rumble(0); g.sound.play("banting");
}

/* ================= sesudah menang ================= */
/** keadaan akhir: gerbang jinak terbuka, Ki Arga menepi di sampingnya. */
function usai(P: Peta, lompat: boolean) {
  const { g, arga, pemain: p, pet } = P, S = g.store; if (lompat) { bersihkan(P); g.flash("#0a0805", 1, 0.7); g.sound.play("select"); p.pos.copy(USAI.pemain); p.facing = 0.5; pet.taruh(p.pos, -0.9, 0.2); P.warga(); }
  P.penutup = undefined; P.suram = P.badai = P.emas = P.getarPintu = 0; P.pintu = 1; P.kabut.u.uK.value = 0; P.melayang = pet.diatur = false; g.rumble(0); g.post.blur = g.post.ca = g.post.lines = 0;
  p.visible = true; p.mat.u.uDissolve.value = 0; p.speed = 1; p.play("idle"); p.lantai = p.pos.y = L2; arga.pos.copy(USAI.arga); arga.play("idle"); if (lompat) { arga.face(p.pos); P.lompatKamera(); }
  S.set({ bars: false, lewati: false, tugas: "Gerbang sudah terbuka. Lihat apa yang ada di baliknya" }); P.lepas();
}
export async function pulangMenang(P: Peta) {
  P.penutup = () => usai(P, true); try { await runtuh(P); usai(P, false); } catch (e) { if (e !== BATAL) throw e; }
}
async function runtuh(P: Peta) {
  const { g, arga, pemain: p, pet, puing, retak, kabut, kala, fx: F } = P, S = g.store, A = alat(P), { diam, gerak, tunggu, sah } = A, K = kabut.u;
  // panggung sudah murka sejak gambar pertama
  P.suram = 1; P.badai = 0.75; P.pintu = 1; K.uK.value = 1.15; K.uSebar.value = 1.7; K.uNyala.value = 1.3; retak.buat(v(GX, L2, -10.5), 23); retak.u.uMaju.value = 9; retak.u.uPanas.value = 0.85; g.sound.petaRedam();
  for (const k of Kala.potong) { if (k.bawah && Math.abs(k.x) < 0.9) continue; const b = puing.lahir(v(GX, L2 + 3, MUKA), v(...k.h), { rupa: k.j ?? "balok", bara: 0.24, panas: 0.24 }); if (b) kala.ikat(b, k, true); }
  for (let i = 0; i < 44; i++) { const b = puing.lahir(v(GX, L2 + 4, -10.6), rnd(0.06, 0.2), { mode: "apung", bara: 0.3, panas: 0.3 }); if (b) { b.orbit.r = rnd(2.6, 5.8); b.orbit.y = rnd(2, 6.6); b.p.set(GX + Math.cos(b.orbit.a) * b.orbit.r, L2 + b.orbit.y, -10.6 + Math.sin(b.orbit.a) * b.orbit.r * 0.62); } }
  kala.asap = 1; kala.mata = 1; kala.kelopak = 0.6; kala.buka = 0.3; kala.incar = v(GX, L2 + 0.5, -8); p.visible = pet.a.visible = false; pet.diatur = true; P.melayang = true; p.pos.set(GX, L2, -11.75); p.lantai = L2; p.facing = 0; arga.pos.copy(USAI.arga); arga.face(v(GX, L2, -11)); arga.facing = 0.35; arga.play("lose"); puing.tubuh = [{ p: p.pos, r: 0.42, h: 1.75 }, { p: arga.pos, r: 0.42, h: 1.5 }];
  P.kam.f.set(GX - 0.3, L2 + 3.4, -10.8); P.kam.h = 18; P.kam.el = 16; P.kam.az = PUTAR - 26; P.arahan = { f: () => v(GX - 0.3, L2 + 3.1, -10.6), h: 14.4, el: 16, az: -23, cepat: 0.55, tetap: true, tajam: true }; S.set({ bars: true, lewati: true }); g.sound.play("gumam", 7); g.rumble(0.35);
  for (const o of P.orang) if (o.a.visible && o.a.pos.y > 3) { o.a.face(PINTU); o.a.play("brace"); }
  await diam(0.75); g.sound.play("raungKala", 0.7); void gerak(0.35, (k) => (kala.buka = 0.3 + 0.6 * k), ease.back); kala.getar = 0.014; g.shake(0.5); samber(P, GX + 3.6, L2 + 2.6, -12, 0.8); await diam(1.15); void gerak(0.6, (k) => { kala.buka = 0.9 - 0.45 * k; kala.getar = 0.014 * (1 - k); }, ease.io);

  /* --- 1. sesosok berjalan keluar dari mulutnya --- */
  const mulut = v(GX, L2 + 1.3, -11.4); F.light(mulut, "#b8fff0", 46, 1.6, { dist: 9 }); F.sparks(mulut, 34, 6, TOSKA, v(0, 0.2, 1), 0.6); g.sound.play("portal", 0.7); g.flash("#d8fff4", 0.2, 0.25); p.visible = true; p.mat.u.uDissolveCol.value.set("#2ff0cf"); void gerak(0.8, (k) => (p.mat.u.uDissolve.value = 1 - k));
  const dari = p.pos.clone(), ke = USAI.pemain, L = dari.distanceTo(ke), laju = 1.05, langkah = p.punya("jelajah") ? "jelajah" : "walk"; p.play(langkah); p.speed = P.tempo(langkah, laju); p.facing = Math.atan2(ke.x - dari.x, ke.z - dari.z); let tiba = false;
  const jalan = gerak(L / laju, (k) => { p.pos.lerpVectors(dari, ke, k); p.pos.y = L2; }).then(() => { tiba = true; if (!sah()) return; p.speed = 1; p.play("idle"); P.melayang = false; });
  void g.wait(0.9).then(() => { if (!sah()) return; pet.pasang(GX + 0.15, -11.6, p.pos); g.sound.play(`imut-${pet.jenis}`); F.sparks(v(GX, L2 + 0.5, -11.4), 12, 3, TOSKA); });
  P.arahan = { f: () => v(GX - 0.3, L2 + 2.85, -10.4), h: 13.6, el: 16, az: -22, cepat: 0.9, tetap: true, tajam: true }; await diam(1.45); kala.incar = p.pos;

  /* --- 2. Kala menerkam punggungnya --- */
  g.sound.play("raungKala"); g.sound.play("roarRhino"); g.rumble(1.5); g.shake(0.8); g.punch(0.12, 0.016, 0.9); kala.getar = 0.03; P.badai = 1; void gerak(1.1, (k) => { kala.maju = 1.35 * k; kala.kelopak = 0.6 + 0.4 * k; }, ease.in2); void gerak(0.4, (k) => (kala.buka = 0.45 + 0.65 * k), ease.back); puing.sentak(2.6); samber(P, GX - 4.2, L2 + 2, -12, 0.9);
  for (let i = 0; i < 5; i++) { P.guncangDaun(8); g.shockwave(v(GX, L2 + 3, -11), 0.026, 0.5); g.post.lines = 0.14; F.emit({ n: 14, pos: v(GX, L2 + 2, -10.8), spread: [1.4, 1, 0.1], dir: v(0, 0, 1), cone: 0.35, speed: [3, 9], drag: 1.6, life: [0.5, 1.2], size: [0.3, 1.2], colors: ASAP, kind: "puff", add: false, alpha: 0.45 }); if (i === 3) samber(P, GX + 4.4, L2 + 2, -12, 0.8); await diam(0.2); }
  if (!tiba) await tunggu(jalan); g.post.lines = 0; g.rumble(0.4);

  /* --- 3. retak emas, lalu sunyi --- */
  const T0 = new THREE.Color("#2ff0cf"), E = new THREE.Color("#ffb52e");
  for (let i = 0; i < 4; i++) {
    const w = T0.clone().lerp(E, (i + 1) / 4); puing.urat.value.copy(w); kala.warna.value.copy(w); retak.u.uWarna.value.copy(w); K.uWarna.value.copy(w); P.emas = (i + 1) / 4; for (const b of kala.semua()) { b.bara = 0.3 + i * 0.24; b.panas = 1; }
    const q = v(GX + rnd(-1.8, 1.8), L2 + rnd(2.8, 5.6), MUKA + 1.7); g.sound.play("retakBatu", (i + 1) / 4); g.sound.play("batu", 0.8); g.shake(0.3 + i * 0.1); g.hitstop(0.05); kala.getar = 0.02 + i * 0.012; kala.buka = 1.1 - i * 0.2; kala.maju = 1.35 - i * 0.12; F.sparks(q, 26, 8, EMAS); F.light(q, "#ffc24a", 26 + i * 12, 0.45, { dist: 10 }); F.pillar(q.clone().add(v(0, -0.5, 0)), "#ffc24a", 0.24, 3.4, 0.7, 1.4);
    for (let j = 0; j < 3; j++) puing.lahir(q, rnd(0.04, 0.1), { panas: 1, v: v(rnd(-3, 3), rnd(1, 4), rnd(1, 5)), akhir: rnd(3, 5) }); await diam([0.46, 0.34, 0.24, 0.16][i]);
  }
  g.rumble(0); g.sound.play("detak"); kala.getar = 0; void gerak(0.3, (k) => (kala.mata = 1 - 0.6 * k)); await diam(0.42);

  /* --- 4. runtuh --- */
  const pusat = v(GX, L2 + 3.4, -12.4); g.sound.play("mega"); g.sound.play("banting"); g.sound.play("runtuh", 2.6); g.slow(0.2, 0.95); g.shake(1.15); g.flash("#fff2c8", 0.6, 0.4); g.shockwave(pusat, 0.04, 0.8); g.punch(0.07, 0.014, 0.6); P.kilat = 0.8;
  kala.lepas((b) => { const d = b.p.clone().sub(pusat), s = rnd(3.2, 7.6); d.z = Math.abs(d.z) + 0.9; d.normalize(); b.v.set(d.x * s * 1.25 + rnd(-1, 1), d.y * s * 0.6 + rnd(1.5, 4.6), d.z * s * 0.95); b.w.set(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)); b.panas = 1; b.bara = 0; b.padam = 0.34; });
  puing.semua("bebas"); for (const b of puing.batu) { b.bara = 0; b.padam = Math.max(b.padam, 0.34); } for (let i = 0; i < 70; i++) { const q = v(GX + rnd(-2.6, 2.6), L2 + rnd(1.6, 7), MUKA + rnd(0, 0.8)), d = q.clone().sub(pusat).normalize(); puing.lahir(q, rnd(0.04, 0.17), { panas: 1, padam: 0.4, v: v(d.x * rnd(3, 9), rnd(1, 7), rnd(1.5, 9)), akhir: rnd(5, 9) }); }
  kala.mata = 0; void gerak(0.75, (k) => (kala.asap = 1 - k), ease.out); F.emit({ n: 90, pos: v(GX, L2 + 3.6, -11), spread: [2.8, 2.6, 0.4], dir: v(0, 0.3, 0.5), cone: 0.8, speed: [1, 7], drag: 1.9, gravity: -0.4, life: [0.9, 2.6], size: [0.6, 2.2], colors: ["#3a3630", "#1c2024", "#0a0d12"], kind: "puff", add: false, alpha: 0.6 }); F.sparks(v(GX, L2 + 3.6, -10.8), 130, 14, EMAS); F.emit({ n: 90, pos: v(GX, L2 + 3.5, -10.8), spread: [2.6, 2.4, 0.4], cone: 1, speed: [0.6, 4], drag: 1.2, gravity: -0.5, life: [1.4, 3.6], size: [0.1, 0.03], colors: EMAS, gain: 2.4 });
  F.glow(v(GX, L2 + 3.2, -10.8), "#ffd970", 9, 0.9, 1.4); F.light(v(GX, L2 + 3, -10), "#ffd070", 70, 1.5, { dist: 20 }); gelombang(F, v(GX, L2, -10.8), "#fff0c0", 30, 2.6, 1.5, 2.2); gelombang(F, v(GX, L2, -10.8), "#ffb52e", 26, 3.4, 0.9, 5); for (const o of P.orang) if (o.a.visible && o.a.pos.y > 3) o.a.play(o.a.punya("terkapar") ? "brace" : "brace");
  P.arahan = { f: () => p.pos.clone().lerp(PINTU, 0.42).add(v(0, 1.15, 0)), h: 14.2, el: 21, az: -17, cepat: 0.8, tajam: true };

  /* --- 5. cahaya kembali --- */
  await diam(0.5); void gerak(2.6, (k) => { P.suram = 1 - k; K.uK.value = 1.15 * (1 - Math.min(1, k * 1.5)); P.badai = 1 - k; }, ease.io); void gerak(3, (k) => { retak.u.uPanas.value = 0.85 * (1 - k); P.emas = 1 - k; }); void gerak(6, (k) => (retak.u.uAda.value = 1 - Math.max(0, k * 2 - 1))).then(() => { if (sah()) retak.bersih(); });
  await diam(1.5); puing.sapu(3.5, 5); for (const o of P.orang) if (o.a.visible && o.a.pos.y > 3) { o.a.face(p.pos); o.a.play(o.a.punya("win") ? "win" : "idle"); } P.guncangDaun(34); g.sound.play("win"); g.sound.peta(true); P.satwa.kaget(v(GX, L2, -9), 14); void P.hadapkan(p, p.pos.clone().add(v(0.7, 0, 1)), 0.5); p.play("win", { restart: true }); await diam(1.9); p.play("idle"); pet.elus();

  /* --- 6. Ki Arga berdiri, mengakui --- */
  P.arahan = { f: () => p.pos.clone().lerp(arga.pos, 0.5).add(v(0, 1.2, 0)), h: 10.8, el: 24, az: -8, cepat: 1.6 }; arga.play("idle"); void P.hadapkan(p, arga.pos, 0.5); await tunggu(P.hadapkan(arga, p.pos, 0.8)); await diam(0.35); arga.play("talk"); await tunggu(P.bicara(arga, KI_ARGA.win[0])); P.warga();
}
