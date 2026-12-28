/**
 * KI WANA: begitu pemain yang belum punya monster mendekati kebunnya, adegan ini berjalan sendiri.
 *  bertemu()  : kamera turun dari tajuk, pemain mendekat, Ki Wana berbalik dan membangunkan tiga kartu; bunga berhamburan, kupu-kupu berpusar, tiang cahaya menguat.
 *  memilih()  : tiga kartu berjajar. Yang dilirik hidup dan berwarna, dua lainnya tetap relief batu. Satu-satunya bagian yang dikendalikan pemain.
 *  terpilih() : pintu di kartu terbuka, monster kecilnya melompat keluar, dan kartunya terbang ke tangan pemain.
 * Bagian pertama dan ketiga boleh dilewati; pilihannya sendiri tidak.
 */
import * as THREE from "three";
import { MONSTERS } from "../data";
import { arahKartu, siapkanRelief } from "../kartuSuci";
import { ease, rnd, v } from "../panggung";
import type { Actor } from "../sprite";
import { tinggi, type P2 } from "./denah";
import * as H from "./denahHutan";
import { TRIO } from "./hutan";
import { TAMU, WANA } from "./kebunWana";
import type { Peta } from "./peta";
import { KI_WANA } from "./warga";

const BATAL = Symbol("adegan dihentikan"), W = (x: number) => x + H.HX, lembut = (k: number) => k * k * (3 - 2 * k), rampung = (k: number) => 1 - (1 - k) ** 2;
const KELOPAK = ["#ffd4e2", "#ee94b8", "#fff2d8", "#c9a6f0"], TOSKA = ["#ffffff", "#c8fff0", "#6fc4b0"], KREM = ["#ffffff", "#fff2cf", "#ffedc4"];
const tanah = (x: number, z: number) => v(W(x), tinggi(W(x), z), z), ALTAR = () => tanah(H.ALTAR.x, H.ALTAR.z);
/** arah layar pada sudut adegan ini (45 derajat): kanan dan mendekat ke kamera. */
const KANAN = v(0.7071, 0, -0.7071), DEKAT = v(0.7071, 0, 0.7071);
/** tengah barisan kartu, dan letak tiap kartu di kiri, tengah, kanan. */
const TENGAH = () => ALTAR().add(v(0, 2.5, 0)).addScaledVector(DEKAT, 0.35), SELA = 1.22;
const slot = (i: number) => TENGAH().addScaledVector(KANAN, (i - 1) * SELA).addScaledVector(DEKAT, i === 1 ? 0 : 0.22);
interface Bidikan { f: THREE.Vector3 | (() => THREE.Vector3); h: number; el: number; az: number }

/** alat satu babak; semua janjinya berhenti begitu babaknya dilewati. */
export function babak(P: Peta) {
  const n = ++P.adegan, g = P.g, S = g.store, sah = () => n === P.adegan, wana = P.hutan.wana, p = P.pemain;
  const tunggu = async <T,>(x: Promise<T>) => { const r = await x; if (!sah()) throw BATAL; return r; }, diam = (s: number) => tunggu(g.wait(s));
  const gerak = (dur: number, fn: (k: number) => void, e = ease.lin) => g.tween(dur, (k) => { if (sah()) fn(k); }, e);
  const menuju = (u: { value: number }, ke: number, dur: number, e = lembut) => { const a = u.value; return gerak(dur, (k) => (u.value = a + (ke - a) * k), e); };
  let dari: { f: THREE.Vector3; h: number; el: number; az: number } = { f: v(0, 0, 0), h: 12, el: 20, az: 45 }, ke: Bidikan = dari, kk = 1, pernah = false;
  const titik = (b: Bidikan) => (typeof b.f === "function" ? b.f() : b.f), c = (a: number, b: number) => a + (b - a) * kk;
  const kini = () => ({ f: dari.f.clone().lerp(titik(ke), kk), h: c(dari.h, ke.h), el: c(dari.el, ke.el), az: c(dari.az, ke.az) }), napas = () => v(Math.sin(g.time * 0.61) * 0.03, Math.sin(g.time * 0.83 + 1) * 0.022, Math.cos(g.time * 0.53) * 0.03);
  /** potong ke `a`, atau lanjut dari letak kamera sekarang, lalu bergerak ke `b`. */
  const kamera = (a: Bidikan | null, b: Bidikan, dur: number, e = lembut) => {
    const K = P.kam; // babak baru selalu menyambung dari letak kamera yang sedang tampak
    dari = pernah ? kini() : { f: K.f.clone(), h: K.h / P.tegak, el: K.el, az: K.az }; pernah = true; ke = b; kk = 0; if (a) { dari = { ...a, f: titik(a).clone() }; K.f.copy(dari.f); K.h = dari.h * P.tegak; K.el = dari.el; K.az = dari.az; }
    P.arahan = { f: () => kini().f.add(napas()), get h() { return kini().h; }, get el() { return kini().el; }, get az() { return kini().az - 45; }, tetap: true, tajam: true, cepat: 60 };
    const milik = b; return g.tween(dur, (k) => { if (sah() && ke === milik) kk = e(k); });
  };
  const ucap = async (a: Actor, t: string) => { a.play("talk"); const j = P.bicara(a, t); void g.wait(Math.min(2.6, t.length * 0.03 + 0.2)).then(() => { if (sah() && a.playing === "talk") a.play("idle"); }); await tunggu(j); a.play("idle"); P.pembicara = undefined; };
  const jalan = async (T: P2[], laju: number) => {
    const n = p.punya("jelajah") ? "jelajah" : "walk"; p.play(n); p.speed = P.tempo(n, laju); let x = p.pos.x, z = p.pos.z, lalu = p.fase;
    for (const [bx, bz] of T) { const ax = x, az = z, L = Math.hypot(bx - ax, bz - az); if (L < 0.03) continue; const w = Math.atan2(bx - ax, bz - az);
      await tunggu(gerak(L / laju, (k) => { x = ax + (bx - ax) * k; z = az + (bz - az) * k; p.pos.set(x, tinggi(x, z), z); p.lantai = p.pos.y; p.facing += Math.atan2(Math.sin(w - p.facing), Math.cos(w - p.facing)) * 0.16; const f = p.fase; if (f < lalu || (lalu < 0.5 && f >= 0.5)) g.sound.play("langkah-tanah", 0.7); lalu = f; })); }
    p.speed = 1; p.play("idle");
  };
  /** kelopak bunga terangkat dari kebun. */
  const kelopak = (n: number, kuat = 1, pusat = ALTAR()) => { for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), r = rnd(1.4, 4.6), x = pusat.x + Math.cos(a) * r, z = pusat.z + Math.sin(a) * r; P.fx.emit({ n: 1, pos: v(x, tinggi(x, z) + rnd(0.3, 0.9), z), dir: v(rnd(-0.3, 0.6), 1, rnd(-0.4, 0.2)), cone: 0.5, speed: [0.8 * kuat, 2.6 * kuat], drag: 1.3, gravity: 0.35, swirl: 2.4, life: [1.8, 3.8], size: [0.12, 0.08], colors: KELOPAK, kind: "leaf", add: false }); } };
  const muka = (angguk = 0.55) => arahKartu((P.kam.az * Math.PI) / 180, (-P.kam.el * Math.PI * angguk) / 180);
  return { g, S, sah, tunggu, diam, gerak, menuju, kamera, ucap, jalan, kelopak, muka, wana, p, F: P.fx, Z: P.hutan, nanti: (s: number, fn: () => void) => void g.wait(s).then(() => { if (sah()) fn(); }) };
}
export const jaga = async (kerja: Promise<void>) => { try { await kerja; } catch (e) { if (e !== BATAL) throw e; } };

/** dipanggil hutan saat pemain masuk radius kebun. */
export function bertemu(P: Peta) {
  P.berhenti(); P.g.store.set({ bars: true, lewati: true, ajak: null, ajakan: null, tempat: null, tugas: null, papan: false }); P.hutan.wana.sibuk = true; for (const id of TRIO) siapkanRelief(id, P.g.renderer);
  const A = babak(P); P.penutup = () => void memilih(P, true); return jaga(temu(P, A));
}

async function temu(P: Peta, A: ReturnType<typeof babak>) {
  const { g, S, F, Z, p, diam, tunggu, gerak, menuju, ucap, nanti } = A, w = A.wana.a, altar = ALTAR(), kartu = Z.kartu;

  /* --- 1. dari tajuk ke kebun: cahaya turun lebih dulu, baru orangnya --- */
  void A.kamera({ f: altar.clone().add(v(-0.6, 5.4, 0.2)), h: 13.6, el: 9, az: 58 }, { f: altar.clone().add(v(0.1, 1.45, 0.1)), h: 10.4, el: 17, az: 45 }, 5.0); g.flash("#f6ffe8", 0.55, 0.9); g.sound.play("whoosh", 0.6);
  void gerak(4.2, (k) => (Z.sorotan = 0.62 * k), lembut); Z.kupu.pusat.copy(w.pos).add(v(0, 1.3, 0)); Z.kupu.jari = 1.15; void gerak(3, (k) => (Z.kupu.kumpul = 0.42 * k)); A.kelopak(16, 0.6);
  nanti(0.9, () => S.set({ tempat: { nama: "Kebun Ki Wana", sub: "Di bawah pohon sesepuh Alas Wingit" } }));
  await A.jalan([...P.rintang.jalur(p.pos.x, p.pos.z, W(TAMU.x), TAMU.z), [W(TAMU.x), TAMU.z]], 1.75); void P.hadapkan(p, w.pos, 0.4); await diam(0.7);

  /* --- 2. Ki Wana tahu siapa yang datang tanpa menoleh --- */
  S.set({ tempat: null }); const berdua = () => p.pos.clone().lerp(w.pos, 0.5).add(v(0, 1.35, 0)); void A.kamera(null, { f: berdua, h: 8.8, el: 17, az: 40 }, 2.2); await diam(0.5); await ucap(w, KI_WANA.punggung);
  void P.kaget(p); await diam(0.45); void gerak(1.4, (k) => (Z.kupu.kumpul = 0.42 * (1 - k))); await tunggu(P.hadapkan(w, p.pos, 0.75)); await diam(0.2);
  await ucap(p, KI_WANA.tanya); for (const t of KI_WANA.jawab) await ucap(w, t);

  /* --- 3. membangunkan kartu: tongkat menghentak, kebunnya ikut bernapas --- */
  void P.hadapkan(p, altar, 0.4); await tunggu(P.hadapkan(w, altar, 0.45)); void A.kamera(null, { f: altar.clone().add(v(0.1, 1.55, 0)), h: 9.6, el: 15, az: 47 }, 1.6); await ucap(w, KI_WANA.bangun);
  g.sound.petaRedam(); w.play("command", { restart: true }); g.sound.play("charge", 1.1); await diam(0.62);
  const kaki = w.pos.clone(); g.sound.play("land"); g.sound.play("buff"); g.shake(0.28); g.shockwave(altar.clone().setY(altar.y + 0.4), 0.02, 0.9); F.dustRing(kaki, 1.5, 22, ["#cfe070", "#9cc852", "#e0cc9c"]); A.kelopak(54, 1.35); P.badai = 0.8; void gerak(3.4, (k) => (P.badai = 0.8 * (1 - k)));
  void gerak(2.4, (k) => (Z.sorotan = 0.62 + 0.38 * k), lembut); Z.kupu.jari = 1.9; const awalK = Z.kupu.kumpul; void gerak(1.6, (k) => { Z.kupu.kumpul = awalK + (1 - awalK) * k; Z.kupu.pusat.copy(altar).setY(altar.y + 1.6 + 0.9 * k); });

  // ketiga kartu naik berputar sebagai satu gugus, lalu berpencar ke tempatnya dengan punggung menghadap kita
  const K = { naik: 0, sebar: 0, balik: [0, 0, 0] }, mulai = kartu.map((k) => ({ p: k.grup.position.clone(), s: k.grup.scale.x })), pusat = altar.clone().setY(altar.y + 1.75); let sudut = 0;
  kartu.forEach((k, i) => { const m = MONSTERS[TRIO[i]].gaya; k.isi(TRIO[i], m.inti, m.panas); k.d.uBatu.value = 1; k.d.uHalus.value = 1; });
  Z.atur = (dt) => { sudut += dt * (1.2 + 7.5 * K.naik * (1 - K.sebar)); kartu.forEach((k, i) => { const a = sudut + i * 2.0944, r = 0.5 + 0.35 * Math.sin(K.naik * Math.PI), q = pusat.clone().add(v(Math.cos(a) * r, K.naik * 0.95, Math.sin(a) * r)).lerp(slot(i).setY(slot(i).y + Math.sin(g.time * 1.7 + i * 1.9) * 0.05), K.sebar); k.grup.position.copy(mulai[i].p).lerp(q, Math.min(1, K.naik * 4 + K.sebar)); k.grup.scale.setScalar(mulai[i].s + (0.86 - mulai[i].s) * (0.45 * K.naik + 0.55 * K.sebar)); k.badan.quaternion.copy(A.muka()).premultiply(new THREE.Quaternion().setFromAxisAngle(v(0, 1, 0), Math.PI * (1 - K.balik[i]) + (1 - K.sebar) * (a * 1.6))); }); };
  g.sound.play("sedot", 1.5); void gerak(1.7, (k) => (K.naik = k), ease.io); for (let i = 0; i < 9; i++) { F.gather(pusat.clone().setY(pusat.y + K.naik), 5, 2.2, TOSKA, 0.08); await diam(0.17); }
  g.sound.play("dash"); g.shake(0.16); F.sparks(pusat.clone().setY(pusat.y + 0.9), 26, 4.5, TOSKA); F.glow(pusat.clone().setY(pusat.y + 0.9), "#c8fff0", 1.6, 0.7, 0.9); void A.kamera(null, { f: TENGAH().add(v(0, -0.62, 0)), h: 7.9, el: 13, az: 45 }, 1.7); await tunggu(gerak(0.95, (k) => (K.sebar = k), ease.out)); await diam(0.35);
  // dibalik satu per satu: reliefnya tampak, sapuan cahaya lewat
  for (const [i, k] of kartu.entries()) { g.sound.play("aksara", i + 1); g.sound.play("whoosh", 0.4); nanti(0.13, () => { k.d.uAda.value = 1; k.mantra.nyala = 0; }); void gerak(0.62, (q) => (K.balik[i] = q), ease.io).then(() => { if (!A.sah()) return; k.pukul(0.45); g.sound.play("batu", 0.5); F.dust(k.grup.position.clone().add(v(0, -0.5, 0)), 4, 0.4, ["#d8ccb0", "#a89a80"]); void menuju(k.d.uKilat, 1.6, 0.8, ease.io); }); await diam(0.42); }
  await diam(0.85); await ucap(w, KI_WANA.pilih); void memilih(P, false);
}

/* ================= memilih ================= */
export async function memilih(P: Peta, lompat: boolean) {
  const A = babak(P), { g, S, Z, F, p } = A, w = A.wana.a, altar = ALTAR(), kartu = Z.kartu; P.penutup = undefined;
  // keadaan awal babak ini tidak bergantung pada babak sebelumnya, supaya aman kalau dilewati di detik mana pun
  P.kunci = true; P.badai = 0; Z.sorotan = 1; Z.kupu.kumpul = 1; Z.kupu.jari = 1.9; Z.kupu.pusat.copy(altar).setY(altar.y + 2.5); p.pos.copy(tanah(TAMU.x, TAMU.z)); p.lantai = p.pos.y; p.speed = 1; p.play("idle"); w.play("idle");
  if (lompat) { g.flash("#f6ffe8", 0.7, 0.6); p.facing = Math.atan2(altar.x - p.pos.x, altar.z - p.pos.z); w.facing = Math.atan2(altar.x - w.pos.x, altar.z - w.pos.z); }
  const bidik = { f: TENGAH().add(v(0, -0.62, 0)), h: 7.9, el: 13, az: 45 }; void A.kamera(lompat ? bidik : null, bidik, 1);
  const T = kartu.map(() => ({ k: 0 })); let i = 1, siap = 0;
  kartu.forEach((k, n) => { const m = MONSTERS[TRIO[n]].gaya; k.isi(TRIO[n], m.inti, m.panas); k.cara = "ikut"; k.mantra.nyala = 0; k.d.uAda.value = 1; k.d.uHalus.value = 1; k.d.uKilat.value = 0; k.u.uHilang.value = 0; });
  Z.atur = (dt) => { siap += dt; kartu.forEach((k, n) => { const q = T[n], t = g.time; q.k += ((n === i ? 1 : 0) - q.k) * (1 - Math.exp(-dt * 7)); const e = q.k;
    k.grup.position.copy(slot(n)).addScaledVector(DEKAT, 0.42 * e).add(v(0, Math.sin(t * 1.7 + n * 1.9) * 0.05 + 0.1 * e, 0)); k.grup.scale.setScalar(0.86 + 0.2 * e);
    k.badan.quaternion.copy(A.muka()).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(t * 1.1 + n) * 0.05, (1 - n) * 0.14 * (1 - e) + Math.sin(t * 0.9 + n) * (0.05 + 0.09 * e), 0)));
    k.d.uBatu.value = 1 - e; k.u.uPijar.value = 0.05 + 0.16 * e; k.api.uSinar.value = 0.55 * e; k.api.uApi.value = 0.32 * e; if (n === i && Math.random() < dt * 16) F.emit({ n: 1, pos: k.grup.position.clone().add(v(rnd(-0.5, 0.5), rnd(-0.8, 0.2), rnd(-0.3, 0.3))), dir: v(0, 1, 0), cone: 0.3, speed: [0.3, 0.9], life: [0.7, 1.4], size: [0.06, 0.02], colors: ["#ffffff", MONSTERS[TRIO[n]].gaya.inti], gain: 2 }); }); };
  const suara = () => g.sound.play(`imut-${TRIO[i]}`, 0.8);
  const pilihan = await new Promise<number>((ok) => {
    Z.pilih = {
      di: () => kartu.map((k) => k.grup.position), lirik: (n) => { const q = (n + 3) % 3; if (!A.sah() || q === i) return; i = q; const k = kartu[i]; g.sound.play("select"); suara(); k.pukul(0.35); void A.gerak(0.8, (e) => (k.d.uKilat.value = e * 1.6), ease.io); S.set({ trio: { isi: TRIO, i } }); },
      // tekanan lanjut dari balon sebelumnya tidak boleh langsung memilih
      ambil: () => { if (A.sah() && siap > 0.45) ok(i); },
    };
    S.set({ trio: { isi: TRIO, i }, lewati: false, bars: true, balon: null, narasi: null, tempat: null }); suara();
  });
  Z.pilih = undefined; if (!A.sah()) return; S.set({ trio: null }); await terpilih(P, pilihan);
}

/* ================= terpilih ================= */
/** titik mendarat monsternya: di depan altar, di antara pemain dan kamera. */
const DARAT = (P: Peta) => { for (const [a, b] of [[0.55, 1.75], [0.2, 1.7], [0.9, 1.5], [0, 2.0]]) { const q = ALTAR().addScaledVector(KANAN, a).addScaledVector(DEKAT, b); q.y = tinggi(q.x, q.z); if (P.rintang.bisa(q.x, q.z, q.y, 0.18)) return q; } return P.pemain.pos.clone(); };

function selesai(P: Peta, lompat: boolean) {
  const { g, pemain: p, hutan: Z, pet } = P, S = g.store; if (lompat) { P.adegan++; g.flash("#f6ffe8", 0.7, 0.6); p.pos.copy(tanah(TAMU.x, TAMU.z)); p.lantai = p.pos.y; }
  g.rumble(0); P.badai = 0; g.post.lines = g.post.blur = 0; p.speed = p.scale = 1; p.play("idle"); Z.pulih(); if (!lompat) { Z.sorotan = 1; void g.tween(2.2, (k) => { if (!Z.atur) Z.sorotan = 1 - lembut(k); }); }
  if (lompat || pet.diatur || !pet.a.visible) { const d = DARAT(P); pet.pasang(d.x, d.z, p.pos); } P.penutup = undefined; P.selesaiBicara(); g.sound.peta(true);
  S.set({ bars: false, lewati: false, tempat: null, narasi: null, trio: null, tugas: P.tujuan("Cari monster liar di rumput tinggi") }); P.lepas();
}

async function terpilih(P: Peta, i: number) {
  const id = TRIO[i], M = MONSTERS[id], A = babak(P), { g, S, F, Z, p, gerak, diam, tunggu, ucap } = A, w = A.wana.a, pet = P.pet, K = Z.kartu[i], lain = Z.kartu.filter((_, n) => n !== i), altar = ALTAR(), INTI = ["#ffffff", M.gaya.panas, M.gaya.inti];
  // pilihannya langsung tercatat, jadi melewati adegannya tidak menghilangkannya
  g.aturCerita(false, id); pet.pakai(id); pet.a.mat.u.uKey.value = 1.02; pet.a.mat.u.uTint.value.setScalar(1.12); pet.diatur = true; pet.a.visible = false; pet.a.pos.copy(altar).setY(-60);
  S.set({ lewati: true }); P.penutup = () => selesai(P, true);
  await jaga((async () => {
    /* --- dua yang lain kembali tidur di altar, yang terpilih maju --- */
    const p0 = Z.kartu.map((k) => k.grup.position.clone()), s0 = Z.kartu.map((k) => k.grup.scale.x), b0 = lain.map((k) => k.d.uBatu.value), depan = TENGAH().addScaledVector(DEKAT, 0.75).add(v(0, -0.12, 0)), R = { maju: 0, tidur: 0, putar: 0, getar: 0, ambil: 0 }; let tangan = () => p.at(0.3, 1.05);
    Z.atur = () => {
      const t = g.time; lain.forEach((k, n) => { const j = Z.kartu.indexOf(k), rumah = Z.isi.kartuAltar.clone().addScaledVector(KANAN, n ? 0.42 : -0.42).setY(Z.isi.kartuAltar.y + 0.05 * Math.sin(t * 1.6 + n * 2)); k.grup.position.lerpVectors(p0[j], rumah, R.tidur); k.grup.scale.setScalar(s0[j] + (0.4 - s0[j]) * R.tidur); k.badan.quaternion.copy(A.muka()).premultiply(new THREE.Quaternion().setFromAxisAngle(v(0, 1, 0), R.tidur * Math.PI * 2)); k.d.uBatu.value = b0[n] + (1 - b0[n]) * Math.min(1, R.tidur * 2); k.api.uApi.value = k.api.uSinar.value = 0; });
      const q = p0[i].clone().lerp(depan, R.maju), h = tangan(); K.grup.position.copy(q).lerp(h, R.ambil).add(v(Math.sin(t * 71) * 0.022 * R.getar, Math.sin(t * 1.7) * 0.04 * (1 - R.ambil) + Math.sin(R.ambil * Math.PI) * 0.7, Math.sin(t * 83) * 0.022 * R.getar)); K.grup.scale.setScalar((s0[i] + (1.12 - s0[i]) * R.maju) * (1 - 0.86 * R.ambil)); K.badan.quaternion.copy(A.muka()).premultiply(new THREE.Quaternion().setFromAxisAngle(v(0, 1, 0), R.putar * Math.PI * 2));
    };
    g.sound.play("perfect"); K.pukul(0.7); F.sparks(p0[i], 24, 4, INTI); void gerak(1.1, (k) => (R.maju = k), ease.io); void gerak(1.0, (k) => (R.putar = k), ease.io); void gerak(1.5, (k) => (R.tidur = k), ease.io); void P.hadapkan(p, altar, 0.3);
    void A.kamera(null, { f: TENGAH().add(v(0, -0.5, 0)), h: 7.2, el: 14, az: 42 }, 1.5); await diam(1.2); Z.kupu.jari = 1.15; Z.kupu.pusat.copy(depan);

    /* --- pintunya terbuka dari dalam --- */
    g.sound.play("charge", 1.5); g.sound.play("gumam", 1.4); void gerak(1.4, (k) => { R.getar = k * k; K.u.uPijar.value = 0.2 + 0.55 * k * k; K.api.uSinar.value = 0.55 + 0.75 * k; K.api.uApi.value = 0.32 + 0.7 * k; g.rumble(0.12 * k); });
    for (let n = 0; n < 8; n++) { F.gather(depan, 6, 2.6, INTI, 0.09); await diam(0.17); }
    R.getar = 0; g.rumble(0); g.sound.play("portal", 1); g.sound.play("boom"); g.shake(0.45); g.flash(M.gaya.panas, 0.32, 0.3); g.shockwave(depan, 0.045, 0.8); K.pukul(1); K.d.uAda.value = 0; void gerak(0.26, (k) => (K.d.uBuka.value = k), ease.out); F.glow(depan.clone(), M.gaya.inti, 2.4, 0.9, 1.2); F.light(depan.clone(), M.gaya.inti, 18, 1.4, { dist: 9 }); F.sparks(depan, 44, 7, INTI); A.kelopak(46, 1.5); Z.kupu.jari = 2.6; void gerak(1.6, (k) => (Z.kupu.kumpul = 1 - 0.75 * k)); await diam(0.2);

    /* --- monsternya melompat keluar dan mendarat di rumput --- */
    const a = pet.a, d = DARAT(P), arah = d.clone().sub(depan); void A.kamera(null, { f: () => d.clone().lerp(p.pos, 0.45).add(v(0, 1.25, 0)), h: 7.4, el: 16, az: 40 }, 1.5); a.pos.copy(depan).setY(depan.y - a.height * 0.5); a.scale = 0.12; a.tebal = 0.34; a.facing = Math.atan2(arah.x, arah.z); a.visible = true; a.play("lari"); g.sound.play(`imut-${id}`); const y0 = a.pos.clone();
    await tunggu(gerak(0.86, (k) => { a.pos.lerpVectors(y0, d, k); a.pos.y += Math.sin(k * Math.PI) * 1.0; a.scale = Math.min(1, 0.12 + k * 1.7); a.guling = -Math.PI * 2 * lembut(Math.min(1, k * 1.15)); a.lantai = tinggi(a.pos.x, a.pos.z); F.emit({ n: 2, pos: a.at(0, a.height * 0.5), spread: 0.14, cone: 1, speed: [0.1, 0.6], life: [0.4, 0.9], size: [0.1, 0.02], colors: INTI, gain: 2 }); }));
    a.guling = 0; a.scale = 1; a.squash = 0.34; g.sound.play("land"); g.shake(0.18); F.dustRing(d, 0.9, 18, ["#e0cc9c", "#b89c6c", "#cfe070"]); void menujuTutup(); a.play("goyang"); await diam(0.75);
    void P.hadapkan(p, d, 0.35); await tunggu(P.hadapkan(a, p.pos, 0.35)); a.play("idle"); await diam(0.25);
    S.set({ tempat: { nama: M.name, sub: `${M.title}, kini berjalan bersamamu` } }); pet.pasang(d.x, d.z, p.pos); pet.elus(); g.sound.play("win"); p.play(p.punya("win") ? "win" : "idle"); await diam(2.5); S.set({ tempat: null });

    /* --- kartunya mengecil ke tangan pemain, lalu pesan Ki Wana --- */
    p.play("idle"); g.sound.play("whoosh", 0.6); tangan = () => p.at(0.28, 1.0); await tunggu(gerak(0.8, (k) => (R.ambil = k), ease.io)); K.grup.visible = false; g.sound.play("cap"); F.sparks(tangan(), 14, 2.4, KREM); await diam(0.35);
    void A.kamera(null, { f: () => p.pos.clone().lerp(w.pos, 0.5).add(v(0, 1.35, 0)), h: 8.8, el: 17, az: 40 }, 1.6); void P.hadapkan(p, w.pos, 0.4); await tunggu(P.hadapkan(w, p.pos, 0.5));
    await ucap(w, KI_WANA.sambut[id]); for (const t of KI_WANA.pesan) await ucap(w, t); selesai(P, false);
    async function menujuTutup() { await gerak(0.5, (k) => { K.d.uBuka.value = 1 - k; K.api.uApi.value = 1 - k; K.api.uSinar.value = 1.3 - k; }, ease.in); if (A.sah()) { g.sound.play("batu", 0.6); K.pukul(0.4); } }
  })());
}
