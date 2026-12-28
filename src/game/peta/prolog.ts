/**
 * PROLOG: malam di Situs Gunung Arga. Damar, seorang arkeolog, menggali di depan candi yang runtuh dan menemukan Kartu Sandikala berlambang Beluhima.
 * Kartunya menyala, seribu tahun berputar mundur, candinya kembali utuh, lalu pintunya menariknya ke masa itu. Sambungannya: pembuka.ts di kampung.
 * Seluruhnya berjalan sendiri. Pemain hanya menonton, dan boleh melewatinya kapan saja.
 */
import * as THREE from "three";
import { ease, rnd, v } from "../panggung";
import { GALI } from "../tokoh/gerakSitus";
import { tinggi, type P2 } from "./denah";
import * as D from "./denahSitus";
import { akhiri, pembuka } from "./pembuka";
import type { Peta } from "./peta";
import { LAPIS, Y_TUTUP } from "./situs";
import { PROLOG } from "./warga";

const BATAL = Symbol("prolog dihentikan"), W = (x: number) => x + D.HX, N = PROLOG.narasi;
const TOSKA = ["#ffffff", "#7affea", "#5fd2f2"], TANAH = ["#a37c4c", "#84603c", "#66452f"], DEBU = ["#c9a877", "#a37c4c"];
const lembut = (k: number) => k * k * (3 - 2 * k), rampung = (k: number) => 1 - (1 - k) ** 2;
/** satu letak kamera: pusat pandangan, tinggi pandangan (satuan), sudut turun, dan arah (0 = dari +z, 90 = dari +x). */
interface Bidikan { f: THREE.Vector3 | (() => THREE.Vector3); h: number; el: number; az: number }

/** `true` = selesai wajar dan boleh disambung; `false` = dilewati atau dihentikan. */
export async function prolog(P: Peta): Promise<boolean> {
  const n = P.adegan, sah = () => n === P.adegan, g = P.g;
  const rapikan = () => { P.selesaiBicara(); P.situs.pulih(); const p = P.pemain; p.scale = p.speed = 1; p.guling = p.squash = 0; p.visible = true; P.melayang = false; g.rumble(0); Object.assign(g.post, { blur: 0, ca: 0, lines: 0 }); P.pindah("kampung"); g.sound.peta(true); g.store.set({ prolog: false, narasi: null, tempat: null }); };
  // melewati prolog tidak ikut melewati adegan kampung: di situlah pemain tahu harus ke mana
  P.penutup = () => { rapikan(); P.penutup = () => akhiri(P, true); g.store.set({ bars: true, lewati: true }); void pembuka(P); };
  try { await adegan(P, sah); } catch (e) { if (e !== BATAL) throw e; return false; }
  rapikan(); return true;
}

async function adegan(P: Peta, sah: () => boolean) {
  const { g, fx: F, pemain: p, pet, situs: Z } = P, S = g.store, I = Z.isi, U = I.susunan.u, C = I.cahaya.u, K = Z.kartu, langit = P.atap.u;
  const tunggu = async <T,>(x: Promise<T>) => { const r = await x; if (!sah()) throw BATAL; return r; }, diam = (s: number) => tunggu(g.wait(s)), nanti = (s: number, fn: () => void) => void g.wait(s).then(() => { if (sah()) fn(); });
  const gerak = (dur: number, fn: (k: number) => void, e = ease.lin) => g.tween(dur, (k) => { if (sah()) fn(k); }, e), kisah = (t: string | null) => S.set({ narasi: t });
  const menuju = (u: { value: number }, ke: number, dur: number, e = lembut) => { const a = u.value; return gerak(dur, (k) => (u.value = a + (ke - a) * k), e); };
  const main = (n: string, ganti: string, o?: { restart?: boolean; speed?: number }) => p.play(p.punya(n) ? n : ganti, o);
  const lubang = v(W(D.GALI.x), 0, D.GALI.z), candi = v(W(D.CANDI.x), 0, D.CANDI.z), tanah = (x: number, z: number) => v(W(x), tinggi(W(x), z), z);
  const taruh = (x: number, z: number, y?: number) => { p.pos.copy(tanah(x, z)); if (y !== undefined) p.pos.y = y; p.lantai = p.pos.y; };

  /* ---------- kamera ---------- */
  let dari: { f: THREE.Vector3; h: number; el: number; az: number } = { f: v(0, 0, 0), h: 14, el: 10, az: 45 }, ke: Bidikan = dari, kk = 1;
  const titik = (b: Bidikan) => (typeof b.f === "function" ? b.f() : b.f), campur = (a: number, b: number) => a + (b - a) * kk;
  // tangan yang memegang kamera tidak pernah benar-benar diam
  const kini = () => ({ f: dari.f.clone().lerp(titik(ke), kk), h: campur(dari.h, ke.h), el: campur(dari.el, ke.el), az: campur(dari.az, ke.az) }), napas = () => v(Math.sin(g.time * 0.61) * 0.035, Math.sin(g.time * 0.83 + 1) * 0.024, Math.cos(g.time * 0.53) * 0.035);
  P.arahan = { f: () => kini().f.add(napas()), get h() { return kini().h; }, get el() { return kini().el; }, get az() { return kini().az - 45; }, tetap: true, tajam: true, cepat: 60 };
  /** potong ke `a`, lalu bergerak ke `b`. Tanpa `a`: lanjut dari letak sekarang. */
  const kamera = (a: Bidikan | null, b: Bidikan, dur: number, e = lembut) => {
    dari = a ? { ...a, f: titik(a).clone() } : kini(); ke = b; kk = 0; if (a) { P.kam.f.copy(dari.f); P.kam.h = dari.h * P.tegak; P.kam.el = dari.el; P.kam.az = dari.az; } const milik = b; return g.tween(dur, (k) => { if (sah() && ke === milik) kk = e(k); });
  };
  const alat = Z.arkeolog && p.name === "damar" ? Z.arkeolog : undefined, pakai = (n: "" | "sekop" | "cangkir" | "kuas") => { if (alat) alat.pakai = n; };
  const ujung = (y: number, z = 0) => (alat?.pakai ? alat.dunia(p, alat.titik(y, z)) : p.at(0.35, 0.3));
  /** berjalan menyusuri titik-titik dengan laju tetap; arah hadapnya menyusul halus. */
  const jalan = async (T: P2[], laju: number, klip: string) => {
    const n = p.punya(klip) ? klip : "walk"; p.play(n); p.speed = P.tempo("jelajah", laju); let lalu = p.fase, x = p.pos.x - D.HX, z = p.pos.z;
    for (const [i, [bx, bz]] of T.entries()) { const ax = x, az = z, L = Math.hypot(bx - ax, bz - az); if (L < 0.02) continue; const lanjut = T[i + 1], w0 = Math.atan2(bx - ax, bz - az);
      await tunggu(gerak(L / laju, (k) => { x = ax + (bx - ax) * k; z = az + (bz - az) * k; p.pos.set(W(x), p.pos.y + (tinggi(W(x), z) - p.pos.y) * 0.35, z); p.lantai = p.pos.y; const sisa = L * (1 - k), w = lanjut && sisa < 0.35 ? Math.atan2(lanjut[0] - x, lanjut[1] - z) : w0; p.facing += Math.atan2(Math.sin(w - p.facing), Math.cos(w - p.facing)) * 0.16;
        const f = p.fase; if (f < lalu || (lalu < 0.5 && f >= 0.5)) { g.sound.play(D.alas(x, z) === "kayu" ? "langkah-kayu" : "langkah-tanah", 0.7); F.dust(p.pos.clone(), 1, 0.22, DEBU); } lalu = f; })); }
    p.speed = 1;
  };

  /* ==================== 1. bulan, lalu turun ke situs ==================== */
  Z.pulih(); Z.siapkan(); P.pindah("situs"); Z.dandani(true); g.sound.peta(true, true); pet.diatur = true; pet.a.visible = false; pet.a.pos.set(D.HX, -60, 0); P.kunci = true; P.melayang = true;
  taruh(D.TIBA.x, D.TIBA.z); p.facing = Math.atan2(D.UNGGUN.x - D.TIBA.x, D.UNGGUN.z - D.TIBA.z); pakai("cangkir"); main("dudukKayu", "idle"); if (alat) alat.batas = -40;
  S.set({ bars: true, lewati: true, prolog: true }); void kamera({ f: v(W(-2), 14.4, -4), h: 14.4, el: -9.5, az: 47 }, { f: v(W(-2), 13.4, -4), h: 13.6, el: -8.2, az: 41 }, 3.7, ease.lin);
  await diam(0.7); kisah(N.bulan); await diam(2.7); kisah(null);
  void kamera(null, { f: v(W(0.2), 2.3, -2.4), h: 14.6, el: 19, az: 36 }, 3.7); await diam(1.5); kisah(N.turun); await diam(3.2);

  /* ==================== 2. perkemahan: Damar duduk di batang kayu, menghangatkan tangan ==================== */
  kisah(null); const api = () => p.pos.clone().lerp(I.api, 0.42).setY(p.pos.y + 1.5);
  Z.tiap = (() => { let t = 0; return (dt: number) => { t += dt; if (t < 0.16 || !alat || alat.pakai !== "cangkir") return; t = 0; F.emit({ n: 1, pos: ujung(3.4), spread: 0.02, dir: v(0.1, 1, 0), cone: 0.2, speed: [0.16, 0.34], drag: 0.5, life: [0.7, 1.4], size: [0.035, 0.17], colors: ["#eef4ff", "#b8c4dc"], kind: "puff", add: false, alpha: 0.32 }); }; })();
  void kamera({ f: api, h: 9.4, el: 18, az: 58 }, { f: api, h: 6.9, el: 12, az: 40 }, 7.6, rampung); S.set({ tempat: { nama: "Situs Gunung Arga", sub: "Perkemahan penggali, lewat tengah malam" } }); await diam(3.2); S.set({ tempat: null }); await diam(0.3);
  { const t = PROLOG.gumam[p.name] ?? PROLOG.gumam.damar, j = P.bicara(p, t, undefined, true); await diam(1.2 + t.length * 0.044); P.selesaiBicara(); await tunggu(j); }
  // sesuatu berdenyut di arah galian
  g.sound.play("gumam", 1.2); main("dudukLirik", "idle", { restart: true }); nanti(0.35, () => void P.kaget(p)); await diam(1.15);
  Z.pusat.copy(lubang).setY(0.35); const kedip = (k: number) => Math.sin(k * Math.PI) ** 0.7 * (0.8 + 0.2 * Math.sin(k * 40));
  void kamera({ f: lubang.clone().add(v(0, 0.6, -0.7)), h: 8.4, el: 25, az: 20 }, { f: lubang.clone().add(v(0, 0.4, -0.4)), h: 6.8, el: 23, az: 28 }, 1.9, ease.lin); g.sound.play("aksara", 0);
  await tunggu(gerak(1.8, (k) => { const q = kedip(k); C.uBuka.value = 0.42; C.uRetak.value = 0.5 * q; C.uBerkas.value = 0.22 * q; Z.pijar = 2.4 * q; })); C.uRetak.value = C.uBerkas.value = Z.pijar = 0;

  /* ==================== 3. menaruh cangkir, mengambil sekop, turun ke galian ==================== */
  void kamera({ f: () => p.pos.clone().add(v(0.3, 1.3, 0.05)), h: 7.0, el: 13, az: 54 }, { f: () => p.pos.clone().add(v(-0.2, 1.3, 0.05)), h: 8.0, el: 16, az: 40 }, 3.6); main("bangkitKayu", "idle", { restart: true });
  await diam(0.6); if (alat) { const q = ujung(0); I.cangkir.position.set(q.x, p.pos.y + D.DUDUK.tinggi + 0.06, q.z); I.cangkir.rotation.y = 1; I.cangkir.visible = true; Z.tiap = undefined; } pakai(""); g.sound.play("tap", 0.1);
  await diam(1.28); I.sekop.visible = !alat; pakai("sekop"); g.sound.play("langkah-tanah", 1.6); F.dust(tanah(D.SEKOP.x, D.SEKOP.z), 3, 0.3, DEBU); await diam(0.5);
  await jalan([[6.95, 6.5], [6.1, 6.75], [4.9, 6.1]], 2.15, "panggul");
  taruh(3.1, 5.2); p.facing = Math.PI; void kamera({ f: () => p.pos.clone().add(v(-0.4, 1.3, -0.4)), h: 9.0, el: 21, az: 34 }, { f: () => p.pos.clone().add(v(-1.0, 1.1, -0.4)), h: 7.6, el: 20, az: 18 }, 3.1, ease.lin); await jalan([[3.1, 1.75], [1.7, 2.35], [0.4, 2.5]], 2.15, "panggul");

  /* ==================== 4. menggali ==================== */
  const [TX, TZ] = [D.TEPI.x, D.TEPI.z], gundukan = v(W(-1.35), 0.34, -0.98), permukaan = (y: number) => { I.tanah.position.y = y; if (alat) alat.batas = (y - 0.02) * 46; };
  /** satu ayunan `gali` (2 detik): bilah masuk, tanah terungkit, lalu terlempar ke gundukan. `y0`→`y1` = permukaannya turun. */
  const ayun = async (y0: number, y1: number, hangat: number) => {
    await diam(GALI.tancap); g.sound.play("langkah-tanah", 2.4); g.sound.play("retakBatu", 0.1); g.shake(0.045); const c = ujung(-44).setY(I.tanah.position.y + 0.04); F.dust(c, 3, 0.35, DEBU); F.emit({ n: 5, pos: c, spread: 0.08, dir: v(0, 1, 0), cone: 0.8, speed: [0.5, 1.4], gravity: 7, life: [0.25, 0.5], size: [0.05, 0.03], colors: TANAH, kind: "square", add: false });
    await diam(GALI.ungkit - GALI.tancap); g.sound.play("batu", 0.12); void gerak(0.4, (k) => { permukaan(y0 + (y1 - y0) * k); if (alat) alat.muatan = Math.min(1, k * 1.6); }, ease.out); F.emit({ n: 7, pos: ujung(-40), spread: 0.1, dir: v(0, 1, 0), cone: 0.7, speed: [0.4, 1.2], gravity: 7, life: [0.3, 0.6], size: [0.055, 0.03], colors: TANAH, kind: "square", add: false }); if (hangat) F.sparks(c, Math.round(4 * hangat), 1.3, TOSKA);
    await diam(GALI.lempar - GALI.ungkit); if (alat) alat.muatan = 0; g.sound.play("whoosh"); const a = ujung(-40, 2);
    for (let i = 0; i < 26; i++) { const t = rnd(0.42, 0.6), q = gundukan.clone().add(v(rnd(-0.34, 0.34), rnd(-0.1, 0.1), rnd(-0.3, 0.3))).sub(a).multiplyScalar(1 / t).add(v(0, 0.5 * 8.5 * t, 0)), L = q.length(); F.emit({ n: 1, pos: a, spread: 0.07, dir: q.divideScalar(L), cone: 0.02, speed: [L, L], gravity: 8.5, life: [t + 0.1, t + 0.35], size: [rnd(0.05, 0.12), 0.05], colors: TANAH, kind: "square", add: false, floor: 0.2 }); }
    nanti(0.48, () => { g.sound.play("langkah-tanah", 1.5); F.dust(gundukan.clone(), 5, 0.5, DEBU); }); await diam(GALI.dur - GALI.lempar);
  };
  taruh(TX, TZ, 0); p.facing = Math.PI / 2; p.play("idle"); main("gali", "command", { restart: true }); const kerja = v(W(-0.95), 0.78, 0.6);
  void kamera({ f: kerja.clone().add(v(0, 0.3, 0)), h: 8.0, el: 17.5, az: 38 }, { f: kerja.clone().add(v(0, 0.15, 0)), h: 6.6, el: 18.5, az: 24 }, 4.1, ease.lin); kisah(N.gali); await ayun(LAPIS[0], -0.024, 0); kisah(null); await ayun(-0.024, LAPIS[1], 0);
  // dari atas: benang cahaya pertama lolos di sela tanah
  Z.pusat.copy(lubang).setY(0.3); void kamera({ f: v(W(-0.85), 0.35, 0.4), h: 7.8, el: 41, az: 52 }, { f: v(W(-0.75), 0.4, 0.5), h: 6.5, el: 33, az: 36 }, 4.1, ease.lin); C.uBuka.value = 0.2;
  nanti(0.95, () => { g.sound.play("aksara", 0); void menuju(C.uBuka, 0.46, 2.4); void menuju(C.uRetak, 0.55, 1.4); void menuju(C.uBerkas, 0.22, 2.2); void gerak(1.8, (k) => (Z.pijar = 1.7 * k)); kisah(N.hangat); });
  await ayun(LAPIS[1], -0.065, 1); await ayun(-0.065, LAPIS[2], 2); kisah(null);
  // bilahnya membentur batu
  I.peti.visible = I.tutup.visible = true; void kamera({ f: v(W(-0.95), 0.95, 0.6), h: 7.4, el: 17, az: 22 }, { f: v(W(-0.85), 0.85, 0.6), h: 6.3, el: 18.5, az: 10 }, 2.7, rampung); main("bentur", "command", { restart: true }); await diam(0.215);
  { const c = ujung(-45).setY(0); g.sound.play("batu", 1.2); g.sound.play("guard"); g.shake(0.2); g.shockwave(c, 0.018, 0.5); F.sparks(c, 16, 3.4, ["#fff6d0", "#ffd070", ...TOSKA]); F.glow(c, "#7affea", 0.8, 0.8, 0.5); }
  void menuju(C.uBuka, 0.95, 1.5, ease.out); void menuju(C.uRetak, 1, 0.7, ease.out); void menuju(C.uBerkas, 0.62, 1.4); void gerak(1.1, (k) => (Z.pijar = 1.7 + 3.3 * k), ease.out); void gerak(0.9, (k) => (Z.nyala[0] = k > 0.92 ? 1 : 0.5 + 0.5 * Math.sign(Math.sin(k * 37)) * (1 - k * 0.6))); kisah(N.bentur); await diam(2.15);

  /* ==================== 5. berlutut dan menyapu tanahnya ==================== */
  kisah(null); if (alat) { I.sekop.position.set(W(-2.25), 0.8, 0.12); I.sekop.rotation.set(-0.12, 0.7, 0.2); I.sekop.visible = true; } pakai("kuas"); taruh(-1.5, 0.84, 0); if (alat) alat.batas = -40; main("sapu", "command", { restart: true, speed: 1.12 });
  void kamera({ f: v(W(-0.85), 0.6, 0.65), h: 7.2, el: 29, az: 40 }, { f: v(W(-0.75), 0.5, 0.68), h: 6.2, el: 23, az: 24 }, 4.6, rampung); let sapuan = 0; const L0 = 1.5 / 1.12;
  void menuju(C.uSela, 0.42, 3.2); void menuju(C.uBerkas, 0.3, 3.2); void gerak(3.3, (k) => { permukaan(LAPIS[2] + (LAPIS[3] - LAPIS[2]) * k); Z.pijar = 5 + 2.5 * k; C.uRetak.value = 1 - 0.72 * k; const n = Math.floor((k * 3.3) / (L0 / 4)); if (n > sapuan) { sapuan = n; g.sound.play("kuas", 0.3 + 0.2 * (n % 2)); const arah = n % 2 ? 1 : -1, c = ujung(-8).add(v(0.1, 0, 0)).setY(I.tanah.position.y + 0.09); F.emit({ n: 9, pos: c, spread: [0.1, 0.02, 0.2], dir: v(0.35, 0.55, -arah), cone: 0.5, speed: [0.5, 1.5], drag: 1.6, gravity: 2.4, life: [0.4, 0.9], size: [0.06, 0.03], colors: TANAH, kind: "square", add: false }); F.emit({ n: 3, pos: c, spread: 0.12, dir: v(0.3, 0.6, -arah), cone: 0.5, speed: [0.3, 0.8], drag: 2, life: [0.5, 1], size: [0.1, 0.3], colors: DEBU, kind: "puff", add: false, alpha: 0.3 }); } }, lembut);
  await diam(1.2); kisah(N.peripih); await diam(2.2);
  // tutupnya bergetar, cahayanya mencari jalan keluar
  main("tengok", "brace", { restart: true }); const T0 = I.tutup.position.clone(); g.sound.petaRedam(); g.sound.play("gumam", 1.8); g.sound.play("charge", 1.8); void menuju(C.uSela, 1.25, 1.8, ease.in2); void menuju(C.uBerkas, 0, 1.2); void menuju(C.uRetak, 0.1, 1.4);
  await tunggu(gerak(1.8, (k) => { const q = k * k; g.rumble(0.05 + 0.2 * q); U.uGetar.value = 0.5 * q; I.tutup.position.set(T0.x + Math.sin(k * 130) * 0.012 * k, T0.y + q * 0.07 + Math.abs(Math.sin(k * 47)) * 0.016 * k, T0.z); I.tutup.rotation.z = Math.sin(k * 61) * 0.02 * k; Z.pijar = 7.5 + 9 * q; }));

  /* ==================== 6. peripihnya terbuka ==================== */
  kisah(null); g.rumble(0); U.uGetar.value = 0; pakai(""); const mundur = p.pos.clone(), jauh = tanah(-2.8, 0.95); g.sound.play("boom"); g.sound.play("portal", 0.8); g.flash("#cffaff", 0.32, 0.4); g.shake(0.5); g.shockwave(lubang.clone().setY(0.3), 0.045, 0.7); I.sumbat.visible = false; C.uSela.value = 1.25; C.uRetak.value = C.uBerkas.value = 0; void menuju(C.uSela, 0, 0.5); void menuju(C.uPilar, 1.15, 0.22, ease.out).then(() => { if (sah()) void menuju(C.uPilar, 0.55, 1.6); });
  F.dustRing(lubang.clone().setY(0.08), 2.4, 34, DEBU); F.sparks(lubang.clone().setY(0.3), 46, 6, TOSKA); F.glow(lubang.clone().setY(0.4), "#7affea", 2.6, 0.9, 0.9); P.guncangDaun(14);
  const dua = v(W(-1.55), 1.78, 0.8); void kamera({ f: dua, h: 9.0, el: 17, az: 36 }, { f: dua.clone().add(v(0.06, 0.12, 0)), h: 7.6, el: 17, az: 22 }, 4.4, rampung);
  void gerak(0.95, (k) => { I.tutup.position.set(T0.x + 1.95 * k, T0.y + 0.07 + 0.28 * k + Math.sin(k * Math.PI) * 1.7, T0.z - 0.75 * k); I.tutup.rotation.set(Math.sin(k * Math.PI) * 1.2, 0.12 + 2.2 * k, -k * Math.PI * 2); }, rampung).then(() => { if (!sah()) return; g.sound.play("batu", 0.9); g.shake(0.16); F.dust(I.tutup.position.clone(), 6, 0.6, TANAH); });
  main("terhempas", "lose", { restart: true }); void gerak(0.62, (k) => { p.pos.lerpVectors(mundur, jauh, rampung(k)); p.pos.y = Math.sin(Math.min(1, k * 1.25) * Math.PI) * 0.34; }).then(() => { if (!sah()) return; p.pos.y = 0; g.sound.play("land"); F.dust(p.pos.clone(), 7, 0.7, DEBU); }); void P.hadapkan(p, lubang, 0.2);

  /* kartunya naik; lampu situs padam satu per satu, tinggal cahaya kartu */
  const apung = lubang.clone().setY(2.15), k0 = lubang.clone().setY(-0.45); let melayang = false; K.cara = "ikut"; K.d.uAda.value = 1; K.d.uBatu.value = 1; K.mantra.nyala = 0; K.u.uPijar.value = 0.3; K.u.uHilang.value = 0; K.api.uApi.value = K.api.uSinar.value = 0; K.d.uHalus.value = 1; K.grup.position.copy(k0); K.grup.scale.setScalar(0.3); K.grup.visible = true;
  void gerak(2.5, (k) => { K.grup.position.lerpVectors(k0, apung, k); K.grup.scale.setScalar(0.3 + 0.75 * Math.min(1, k * 1.3)); K.badan.quaternion.copy(Z.muka()).premultiply(new THREE.Quaternion().setFromAxisAngle(v(0.06, 1, 0).normalize(), (1 - k) * Math.PI * 5)); Z.pijar = 20 + 6 * k; Z.pusat.copy(K.grup.position).add(v(-0.35, 0.05, 0.75)); K.u.uPijar.value = 0.3 - 0.18 * k; }, ease.out).then(() => { if (sah()) melayang = true; });
  void g.tween(40, () => { if (sah() && melayang) { const t = g.time; K.grup.position.copy(apung).add(v(0, Math.sin(t * 1.7) * 0.06, 0)); K.badan.quaternion.copy(Z.muka()).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(t * 1.1) * 0.06, Math.sin(t * 0.9) * 0.16, 0))); } });
  await diam(0.6); main("silau", "brace"); await diam(0.35);
  for (const i of [0, 1, 2]) { g.sound.play("tap", 0.7); const a = Z.nyala[i]; void gerak(0.36, (k) => (Z.nyala[i] = a * (k < 0.5 ? (Math.sin(k * 60) > 0 ? 0.8 : 0.15) : 1 - k))); if (i < 2) await diam(0.4); }
  await diam(0.35); void menuju(C.uPilar, 0.24, 1.6); main("takjub", "idle", { restart: true }); await diam(1.45);
  g.sound.play("dekut", 0.9); g.sound.play("aksara", 5); K.pukul(0.5); F.sparks(apung, 26, 3.6, TOSKA); void gerak(1.5, (k) => { K.d.uKilat.value = k * 1.6; }, ease.io); void gerak(0.8, (k) => (K.api.uSinar.value = 0.5 * k)); S.set({ tempat: { nama: "Kartu Sandikala", sub: "Lambang Beluhima, penjaga batas terang dan gelap" } });
  void kamera(null, { f: v(W(-1.05), 1.62, 0.8), h: 6.9, el: 18, az: 6 }, 6.4); await diam(2.9); S.set({ tempat: null });

  /* ia mendekat dan mengulurkan tangan; kartunya turun menyambut */
  void gerak(2.4, (k) => (apung.y = 2.15 - 0.42 * k), lembut); await jalan([[-1.82, 0.9]], 0.92, "jelajah"); { const b0 = apung.clone(), b1 = v(W(-0.86), 1.5, 0.92); nanti(0.75, () => void gerak(1.55, (k) => { apung.lerpVectors(b0, b1, k); K.grup.scale.setScalar(1.05 - 0.2 * k); }, lembut)); } void P.hadapkan(p, lubang, 0.25); main("raih", "talk", { restart: true }); g.sound.play("charge", 1.7); void gerak(2, (k) => (K.api.uSinar.value = 0.5 + 0.4 * k)); await diam(2.4);

  /* ==================== 7. waktu berputar mundur ==================== */
  kisah(N.jawab); g.sound.play("perfect"); g.shockwave(apung, 0.03, 0.9); F.glow(p.at(0.62, 1.34), "#7affea", 1.1, 0.9, 0.7); F.sparks(p.at(0.62, 1.34), 22, 3, TOSKA); K.pukul(0.7); void gerak(0.9, (k) => { U.uGetar.value = k; g.rumble(0.32 * k); }); g.sound.play("rumble", 2.2); await diam(1.15);
  melayang = false; const a0 = K.grup.position.clone(), puncak = v(candi.x, 9.5, candi.z + 0.4); g.sound.play("dash"); g.shockwave(a0, 0.045, 0.8); g.shake(0.4); main("takjub", "idle"); void menuju(C.uPilar, 0, 0.7); kisah(null);
  void kamera(null, { f: v(candi.x - 0.2, 4.6, candi.z + 1.6), h: 15, el: 10, az: 20 }, 1.5); nanti(0.35, () => void P.hadapkan(p, candi, 0.5));
  await tunggu(gerak(1.15, (k) => { K.grup.position.lerpVectors(a0, puncak, k); K.badan.quaternion.copy(Z.muka(1)).premultiply(new THREE.Quaternion().setFromAxisAngle(v(0, 1, 0), k * Math.PI * 4)); Z.pusat.copy(K.grup.position).add(v(0.6, -0.4, 1.2)); Z.pijar = 26 + 30 * k; }, ease.io));
  kisah(N.mundur); I.ruang.visible = true; g.flash("#cffaff", 0.28, 0.35); F.sparks(puncak, 40, 8, TOSKA); F.glow(puncak.clone(), "#7affea", 4.5, 1, 1.4); g.sound.play("sedot", 6.2); g.sound.play("boom"); let denting = 0;
  void kamera(null, { f: v(candi.x + 0.1, 4.75, candi.z + 1.3), h: 14.8, el: 14, az: 52 }, 7.6);
  await tunggu(gerak(6.2, (k) => {
    const e = lembut(k); U.uK.value = e; U.uGetar.value = 1 - e; langit.uPutar.value = -e * 7; langit.uSeret.value = Math.min(1, Math.sin(k * Math.PI) * 1.9); Z.hari = k < 0.94 ? (0.5 - 0.5 * Math.cos(k * k * Math.PI * 7)) * 0.85 : 0.85 * Math.min(1, (k - 0.94) / 0.06 + 0.1); g.rumble(0.12 + 0.24 * Math.sin(k * Math.PI)); g.post.ca = 0.003 * Math.sin(k * Math.PI);
    K.badan.quaternion.copy(Z.muka(1)).premultiply(new THREE.Quaternion().setFromAxisAngle(v(0, 1, 0), Math.sin(k * 5) * 0.35)); K.grup.position.y = puncak.y + Math.sin(k * 9) * 0.12;
    if (k > denting) { denting += 0.022; g.sound.play("batu", 0.25 + e * 0.5); const y = e * 7.6, a = rnd(0, 6.28); F.emit({ n: 5, pos: v(candi.x + Math.cos(a) * (3.4 - e * 1.8), y + rnd(-0.4, 0.6), candi.z + Math.sin(a) * (3.4 - e * 1.8)), cone: 1, speed: [0.4, 1.6], swirl: 4, drag: 1, life: [0.6, 1.4], size: [0.1, 0.03], colors: TOSKA, gain: 2.4 }); if (e < 0.6) F.dust(v(candi.x + rnd(-4, 4), 0.2, candi.z + rnd(1, 5)), 3, 0.9, ["#c9b48e", "#a08a68"]); }
  }));
  U.uK.value = 1; langit.uSeret.value = 0; g.rumble(0); g.post.ca = 0; g.sound.play("segelJatuh"); g.shake(0.6); g.shockwave(candi.clone().setY(4), 0.05, 1); F.dustRing(candi.clone().setY(0.1), 4.4, 46, ["#f0dcb4", "#c9b48e", "#a08a68"]); kisah(N.utuh); await diam(2.2);

  /* ==================== 8. pintunya terbuka dan menarik ==================== */
  const pintu = Z.portal.mesh.position, p0 = p.pos.clone(); kisah(null); void gerak(0.8, (k) => { K.grup.position.lerpVectors(puncak, pintu, k); K.grup.scale.setScalar(1.05 - 0.8 * k); K.badan.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(v(0, 1, 0), 0.3)); Z.pusat.copy(K.grup.position).add(v(0.3, 0, 1)); }, ease.io).then(() => { if (!sah()) return; K.grup.visible = false; g.sound.play("portal"); g.flash("#d8fff4", 0.25, 0.2); F.sparks(pintu, 34, 7, TOSKA); void gerak(0.35, (k) => (Z.portal.buka = k), ease.out5); nanti(0.25, () => void gerak(0.6, (k) => (Z.portal.lebar = k), ease.back)); });
  void kamera({ f: pintu.clone().lerp(p.pos, 0.5).setY(1.75), h: 10.6, el: 11, az: 58 }, { f: pintu.clone().lerp(p.pos, 0.45).setY(1.75), h: 9.4, el: 12, az: 48 }, 4.6, ease.lin); void P.hadapkan(p, pintu, 0.3); main("silau", "brace"); await diam(1.5);
  g.sound.play("sedot", 2.4); g.rumble(0.4); main("terseret", "brace"); kisah(N.pintu); void gerak(2.4, (k) => { Z.pijar = 40 + 30 * k; g.post.lines = 0.3 * k; });
  const hisap = () => { for (let i = 0; i < 3; i++) F.emit({ n: 1, pos: pintu.clone().add(v(rnd(-4.5, 4.5), rnd(-2, 2.6), rnd(1, 5))), cone: 1, speed: [0, 0.4], attract: pintu, pull: 15, swirl: 7, drag: 0.6, life: [0.5, 1.1], size: [0.08, 0.03], colors: TOSKA, gain: 2.4, stretch: 0.25 }); };
  // bertahan sebentar: tumitnya terseret di tanah, lalu terangkat
  const p1 = p0.clone().lerp(pintu, 0.24).setY(p0.y); let debu = 0; await tunggu(gerak(1.45, (k) => { p.pos.lerpVectors(p0, p1, k); p.pos.y = p0.y; hisap(); if (k > debu) { debu += 0.1; F.dust(p.at(0.2, 0.02), 2, 0.5, TANAH); } }, ease.in2));
  const q0 = p.pos.clone(), tuju = pintu.clone().setY(pintu.y - p.height * 0.5); g.sound.play("whoosh"); main("lempar", "lose", { restart: true });
  await tunggu(gerak(0.95, (k) => { p.pos.lerpVectors(q0, tuju, k); p.pos.y += Math.sin(k * Math.PI) * 0.8; p.guling = k * Math.PI * 2; p.scale = 1 - 0.72 * Math.max(0, (k - 0.55) / 0.45); p.lantai = 0; Z.portal.kilat = k * 0.7; g.post.blur = 0.05 * k; hisap(); }, ease.in));
  p.visible = false; g.sound.play("boom"); g.shake(0.8); g.post.blur = g.post.lines = 0; void gerak(0.4, (k) => { Z.portal.lebar = 1 - k; Z.portal.buka = 1 - 0.5 * k; }, ease.in2); kisah(null); g.flash("#e6fffb", 1, 1.5); await diam(0.3);
}
