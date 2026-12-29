/**
 * BATU SAPTA PERTAMA di Candi Wening. Berjalan sendiri saat pemain mendekati Nyi Kenanga dengan kendi berisi tiga air (lihat misiAir.ts).
 *  1. Nyi Kenanga membaca baris terakhir; tiga air naik dari kendi dan menyatu dengan cahaya hurufnya.
 *  2. cahayanya masuk ke mulut naga, turun lewat tiga palung (satu, dua, tiga), dan menyalakan dasar sendang.
 *  3. airnya terlalu dalam, jadi monster pemain yang terjun, lalu muncul lagi membawa Batu Tirta.
 * Bisa dilewati kapan saja; batunya tetap didapat.
 */
import * as THREE from "three";
import { MONSTERS } from "../data";
import { ease, rnd, v } from "../panggung";
import { AIR, tinggi } from "./denah";
import * as C from "./denahCandi";
import { babak, jaga } from "./kiWana";
import { berjalan } from "./pembuka";
import type { Peta } from "./peta";
import { BatuSapta } from "../tokoh/sapta";
import { SAPTA } from "./sapta";
import { BATU_TIRTA as T } from "./warga";

const W = (x: number) => x + C.HX, tanah = (x: number, z: number) => v(W(x), tinggi(W(x), z), z), lembut = (k: number) => k * k * (3 - 2 * k), rampung = (k: number) => 1 - (1 - k) ** 2;
const KE = SAPTA.findIndex((b) => b.id === "tirta"), TIRTA = SAPTA[KE], BIRU = ["#ffffff", "#c8ecff", TIRTA.warna], TETES = ["#ffffff", "#d8f4ff", "#9fd8e6"];
/** sendang di sisi timur, dilihat dari kanan depan: tepi baratnya tempat semua orang berdiri. */
const SENDANG = v(W(C.KOLAM.x), AIR, 3.3), TAMU = [2.3, 3.35] as const, NYAI = [1.55, 5.05] as const, TEPI = [2.45, 4.6] as const;
const KANAN = v(0.7071, 0, -0.7071);

/** dipanggil Candi begitu pemain masuk radius Nyi Kenanga. */
export function batuPertama(P: Peta) {
  P.berhenti(); P.g.store.set({ bars: true, lewati: true, ajak: null, ajakan: null, tempat: null, tugas: null, papan: false });
  const o = P.candi.orang[0]; o.sibuk = true; const A = babak(P); P.penutup = () => selesai(P, true); return jaga(adegan(P, A));
}

function selesai(P: Peta, lompat: boolean) {
  const { g, pemain: p, pet, candi: Z } = P, S = g.store, o = Z.orang[0], c = S.state.cerita; if (lompat) P.adegan++;
  if (!c.batu.includes(TIRTA.id)) S.set({ cerita: { ...c, batu: [...c.batu, TIRTA.id] } });
  g.rumble(0); p.speed = 1; p.play("idle"); P.penutup = undefined; P.selesaiBicara(); P.misi.pulih(); g.sound.peta(true);
  if (lompat) { g.flash("#fff2d8", 0.8, 0.6); p.pos.copy(tanah(...TAMU)); p.lantai = p.pos.y; const t = tanah(...TEPI); pet.pasang(t.x, t.z, p.pos); Z.pulih(); Z.tampil(true); P.lompatKamera(); }
  else { const n = Z.nyala, s = Z.sorotan; void g.tween(2, (k) => { if (!P.penutup) { Z.nyala = n * (1 - k); Z.sorotan = s * (1 - lembut(k)); } });
    // Nyi Kenanga kembali ke prasastinya sendiri; pemain sudah bebas bergerak
    const sah = () => P.diCandi && o.sibuk; void berjalan(P, o, [W(o.d.x), o.d.z], 1.5, "jelajah", sah).then(() => P.hadapkan(o.a, o.a.pos.clone().add(v(Math.sin(o.d.hadap), 0, Math.cos(o.d.hadap))), 0.4)).then(() => { if (sah()) { o.a.play(o.d.gerak!); o.sibuk = false; } }).catch((e) => { if (sah()) throw e; }); }
  S.set({ bars: false, lewati: false, tempat: null, narasi: null }); P.lepas(); P.misi.segarkan();
}

async function adegan(P: Peta, A: ReturnType<typeof babak>) {
  const { g, S, F, p, sah, diam, tunggu, gerak, ucap, nanti } = A, Z = P.candi, pet = P.pet, a = pet.a, o = Z.orang[0], n = o.a, M = MONSTERS[pet.jenis] ?? MONSTERS.singabara, kisah = (t: string | null) => S.set({ narasi: t });
  const batu = v(W(C.PRASASTI.x), C.TERAS.t, C.PRASASTI.z), cipta: THREE.Mesh[] = [], grup = new THREE.Group(), rupa = new BatuSapta(g.renderer); P.scene.add(grup); rupa.tampil(0);
  const percik = (q: THREE.Vector3, banyak: number, kuat: number) => { F.emit({ n: banyak, pos: q, spread: [0.3, 0.05, 0.3], dir: v(0, 1, 0), cone: 0.5, speed: [kuat * 0.35, kuat], gravity: 7.5, drag: 0.4, life: [0.5, 1.1], size: [0.09, 0.04], colors: TETES, gain: 1.2 }); F.emit({ n: Math.round(banyak / 4), pos: q, spread: 0.3, dir: v(0, 1, 0), cone: 0.8, speed: [0.3, 0.9], drag: 1.4, life: [0.7, 1.3], size: [0.2, 0.5], colors: TETES, kind: "puff", add: false, alpha: 0.28 }); };
  const riak = (x: number, z: number, k: number) => Z.isi.air.riak(x, z, k);
  try {
    /* --- 1. baris terakhir --- */
    void A.kamera(null, { f: () => p.pos.clone().lerp(n.pos, 0.55).add(v(0.1, 1.5, -0.2)), h: 8.2, el: 16, az: 12 }, 2.0);
    { const q = tanah(0.72, -6.35); await A.jalan([...P.rintang.jalur(p.pos.x, p.pos.z, q.x, q.z), [q.x, q.z]], 1.7); } void P.hadapkan(p, n.pos, 0.35);
    await ucap(n, T.buka); await tunggu(P.hadapkan(n, p.pos, 0.5)); await ucap(p, T.tanya); await ucap(n, T.jawab); await tunggu(P.hadapkan(n, batu, 0.4)); void P.hadapkan(p, batu, 0.4);
    n.play(n.punya("idleKhas") ? "idleKhas" : "idle"); void A.kamera(null, { f: batu.clone().add(v(0.05, 1.4, 0.6)), h: 6.9, el: 14, az: 6 }, 2.2); g.sound.play("charge", 1.4); void gerak(2, (k) => (Z.baca = k), lembut); void gerak(2.6, (k) => (Z.sorotan = 0.7 * k), lembut);
    kisah(T.baris); for (let i = 0; i < 9; i++) { if (i % 3 === 0) g.sound.play("aksara", i / 3); F.gather(batu.clone().add(v(0, 1.55, 0.45)), 6, 1.7, BIRU, 0.08); await diam(0.3); }

    /* --- 2. cahaya masuk ke mulut naga dan menuruni tiga palung --- */
    // kendinya terbuka: tiga helai air naik satu per satu dan bergulung jadi satu bola
    kisah(null); { const K = P.misi.kendi, a0 = p.at(0.3, 1.02), a1 = batu.clone().add(v(0, 1.15, 0.85)), atas = batu.clone().add(v(0, 1.95, 0.6)); K.scale.setScalar(1); K.rotation.set(0, 0, 0); K.visible = true; g.sound.play("whoosh", 0.5); await tunggu(gerak(1.0, (k) => { K.position.lerpVectors(a0, a1, k); K.position.y += Math.sin(k * Math.PI) * 0.4; K.rotation.y = k * 3.14; }, lembut));
      for (let i = 0; i < 3; i++) { g.sound.play("aksara", i + 1); g.sound.play("cipratan", 0.6); kisah(T.tuang[i]); for (let q = 0; q < 7; q++) { F.emit({ n: 5, pos: K.position.clone().add(v(0, 0.32, 0)), spread: 0.05, dir: v(Math.cos(i * 2.1) * 0.5, 1, Math.sin(i * 2.1) * 0.5), cone: 0.2, speed: [1.6, 2.4], attract: atas, pull: 9, swirl: 7, drag: 0.9, life: [0.8, 1.3], size: [0.11, 0.05], colors: [TETES, BIRU, ["#ffffff", "#e6fff2", "#8fe0c4"]][i], gain: 1.8 }); await diam(0.13); } await diam(0.35); }
      kisah(null); void gerak(0.7, (k) => { K.scale.setScalar(Math.max(0.001, 1 - k)); K.position.y = a1.y - 0.3 * k; }).then(() => { if (sah()) K.visible = false; }); }
    const mulut = v(SENDANG.x, 2.62, -1.95), bola = batu.clone().add(v(0, 1.95, 0.6)), awal = bola.clone(), lintas = new THREE.CatmullRomCurve3([awal, v(W(0.5), 3.3, -5.2), v(W(2.9), 3.5, -1.0), v(SENDANG.x - 0.25, 3.1, -0.5), mulut]); let nyala = true;
    g.sound.play("dash"); g.shake(0.2); g.shockwave(awal, 0.025, 0.6); F.sparks(awal, 22, 4, BIRU); F.glow(() => bola, TIRTA.warna, 1.5, 6.2, 1.5, 0.05); F.light(() => bola, TIRTA.warna, 11, 6.2, { dist: 7 }); void gerak(0.9, (k) => (Z.baca = 1 - 0.6 * k)); void P.hadapkan(p, SENDANG, 0.5); void P.hadapkan(n, SENDANG, 0.6);
    void g.tween(6.2, () => { if (nyala && sah()) F.emit({ n: 3, pos: bola, spread: 0.07, cone: 1, speed: [0.05, 0.5], drag: 1.4, life: [0.45, 1.1], size: [0.12, 0.03], colors: BIRU, gain: 2.1 }); });
    void A.kamera(null, { f: () => bola.clone().lerp(v(SENDANG.x, 1.1, 0.2), 0.5), h: 8.2, el: 16, az: 40 }, 1.7); await tunggu(gerak(1.75, (k) => bola.copy(lintas.getPoint(k)), ease.io));
    g.sound.play("gumam", 1); g.sound.play("land"); g.shake(0.22); F.sparks(mulut, 16, 3, BIRU); await diam(0.42);
    const undak = [v(SENDANG.x, 1.56, -1.4), v(SENDANG.x, 1.12, -0.55), v(SENDANG.x, 0.66, 0.35)];
    for (const [i, q] of undak.entries()) { const q0 = bola.clone(); await tunggu(gerak(0.34, (k) => { bola.lerpVectors(q0, q, k); bola.y += Math.sin(k * Math.PI) * 0.16; }, ease.in2)); kisah(T.hitung[i]); g.sound.play("aksara", i + 1); g.sound.play("cipratan", 0.5); percik(q, 12, 2.2); F.glow(q.clone(), TIRTA.warna, 1.1, 0.7, 1); await diam(0.52); }
    { const q0 = bola.clone(), q1 = SENDANG.clone().add(v(0, 0.1, 0)); void A.kamera(null, { f: SENDANG.clone().add(v(0, 0.95, -0.5)), h: 7.4, el: 24, az: 42 }, 1.6); await tunggu(gerak(0.5, (k) => { bola.lerpVectors(q0, q1, k); bola.y += Math.sin(k * Math.PI) * 0.7; }, ease.in2)); }
    nyala = false; kisah(null); g.sound.play("cipratan", 1); g.sound.play("boom"); riak(SENDANG.x, SENDANG.z, 1.4); percik(SENDANG, 34, 3.6); void gerak(1.6, (k) => { Z.nyala = k; Z.sorotan = 0.7 + 0.3 * k; }, lembut); await diam(0.5); riak(SENDANG.x + 0.4, SENDANG.z + 0.3, 0.9); bola.y = -30; await diam(1.0);

    /* --- 3. tiba di tepi sendang --- */
    const t = tanah(...TAMU), ny = tanah(...NYAI), tp = tanah(...TEPI); p.pos.copy(tanah(0.5, 1.7)); p.lantai = p.pos.y; p.facing = 0.9; n.pos.copy(ny); n.lantai = ny.y; n.play("idle"); n.facing = Math.atan2(SENDANG.x - ny.x, SENDANG.z - ny.z);
    pet.diatur = true; a.pos.copy(tanah(0.9, 3.3)); a.lantai = a.pos.y; a.facing = 0.9; a.guling = 0; a.play("lari"); void gerak(0.85, (k) => { const s = tanah(0.9, 3.3); a.pos.lerpVectors(s, tp, k); a.pos.y = a.lantai = tinggi(a.pos.x, a.pos.z); }).then(() => { if (sah()) a.play("idle"); });
    const dekat = { f: v(W(3.45), 0.95, 3.45), h: 7.4, el: 19, az: 48 }; void A.kamera({ ...dekat, h: 8.6 }, dekat, 2.4); await A.jalan([[t.x, t.z]], 2.2); void P.hadapkan(p, SENDANG, 0.3); void P.hadapkan(a, SENDANG, 0.3); await diam(0.3);
    await ucap(p, T.dalam); await tunggu(P.hadapkan(a, p.pos, 0.3)); g.sound.play(`imut-${pet.jenis}`); a.play("goyang"); void P.hadapkan(p, a.pos, 0.3); await diam(0.7); await ucap(n, T.lirik);

    /* --- 4. monsternya terjun --- */
    await tunggu(P.hadapkan(a, SENDANG, 0.25)); a.play("lari"); g.sound.play(`imut-${pet.jenis}`); g.sound.play("whoosh", 0.7); void P.hadapkan(p, SENDANG, 0.3);
    const q0 = a.pos.clone(), cemplung = v(SENDANG.x - 0.55, AIR, SENDANG.z + 0.25); a.squash = -0.2; await tunggu(gerak(0.72, (k) => { a.pos.lerpVectors(q0, cemplung, k); a.pos.y += Math.sin(k * Math.PI) * 1.55; a.lantai = -60; a.guling = Math.PI * 0.72 * k * k; }));
    a.visible = false; a.guling = 0; a.pos.y = -60; g.sound.play("cipratan", 1.4); g.shake(0.16); percik(cemplung, 46, 4.6); riak(cemplung.x, cemplung.z, 1.7); nanti(0.35, () => riak(cemplung.x + 0.3, cemplung.z - 0.2, 1)); void gerak(1.1, (k) => (Z.nyala = 1 - 0.65 * k)); await diam(0.9);
    // hening: hanya gelembung
    g.sound.petaRedam(); void A.kamera(null, { ...dekat, f: v(W(3.75), 0.75, 3.4), h: 6.7 }, 4.2); const gelembung = (k: number) => { const x = SENDANG.x + rnd(-0.5, 0.4), z = SENDANG.z + rnd(-0.4, 0.4); riak(x, z, 0.4 * k); g.sound.play("cap"); F.emit({ n: 4, pos: v(x, AIR + 0.05, z), spread: 0.1, dir: v(0, 1, 0), cone: 0.4, speed: [0.3, 0.8], gravity: 2, life: [0.4, 0.8], size: [0.08, 0.04], colors: TETES }); };
    gelembung(1); await diam(0.65); gelembung(0.8); await diam(0.5); await ucap(p, `${M.name}?`); await diam(0.3); gelembung(0.6); await ucap(n, T.tunggu);

    /* --- 5. batunya naik dari dasar --- */
    g.sound.play("charge", 1.1); g.sound.play("gumam", 1.1); void gerak(1.1, (k) => { Z.nyala = 0.35 + 0.65 * k; g.rumble(0.14 * k); }); for (let i = 0; i < 6; i++) { gelembung(0.7 + i * 0.12); await diam(0.17); }
    g.rumble(0); g.sound.play("cipratan", 1.6); g.sound.play("perfect"); g.sound.play("boom"); g.shake(0.4); g.flash("#d8f2ff", 0.24, 0.35); g.shockwave(SENDANG, 0.035, 0.8); F.pillar(SENDANG, TIRTA.warna, 0.9, 5, 1.1, 1.1); percik(SENDANG, 80, 6.6); riak(SENDANG.x, SENDANG.z, 2); nanti(0.3, () => riak(SENDANG.x, SENDANG.z, 1.4));
    // enam batu yang belum ditemukan melengkung di atas batu pertama
    const pusat = v(SENDANG.x - 0.3, 1.78, SENDANG.z + 0.1), slot = (i: number) => { const u = ((i > KE ? i - 1 : i) - 2.5) / 2.5 * 1.06; return pusat.clone().addScaledVector(KANAN, Math.sin(u) * 1.72).add(v(0, Math.cos(u) * 1.2 + 0.42, 0)); };
    SAPTA.forEach((_, i) => { const m = rupa.batu(i, i !== KE); cipta.push(m); grup.add(m); }); const B = cipta[KE], R = { naik: 0, kawan: 0, ambil: 0 };
    void g.tween(60, () => { if (!sah() || !cipta.length) return; const w = g.time; rupa.putar[KE] = (1 - R.naik) * 9 + R.ambil * R.ambil * 9; rupa.tampil(w); cipta.forEach((m, i) => { if (i !== KE) { m.position.copy(slot(i)).setY(slot(i).y + Math.sin(w * 1.8 + i) * 0.05); m.scale.setScalar(Math.max(1e-3, R.kawan * 0.78)); } }); B.position.lerpVectors(SENDANG.clone().setY(AIR - 0.4), pusat, R.naik).lerp(p.at(0.3, 1.05), R.ambil); B.position.y += Math.sin(w * 1.8) * 0.05 * (1 - R.ambil) + Math.sin(R.ambil * Math.PI) * 0.55; B.scale.setScalar(Math.max(1e-3, Math.min(1, R.naik * 3) * 1.22 * (1 - 0.8 * R.ambil))); if (R.ambil < 1 && Math.random() < 0.5) F.emit({ n: 1, pos: B.position, spread: 0.2, cone: 1, speed: [0.1, 0.5], life: [0.6, 1.2], size: [0.07, 0.02], colors: BIRU, gain: 2 }); });
    void gerak(1.0, (k) => (R.naik = k), rampung); F.light(() => B.position, TIRTA.warna, 9, 9, { dist: 6 }); void A.kamera(null, { f: v(W(3.6), 1.25, 3.4), h: 7.4, el: 16, az: 48 }, 1.6);
    // monsternya melompat balik ke tepi, lalu mengibaskan air
    const y0 = v(cemplung.x, AIR, cemplung.z); a.pos.copy(y0); a.scale = 1; a.visible = true; a.facing = Math.atan2(tp.x - y0.x, tp.z - y0.z); a.play("lari"); g.sound.play(`imut-${pet.jenis}`); await tunggu(gerak(0.8, (k) => { a.pos.lerpVectors(y0, tp, k); a.pos.y += Math.sin(k * Math.PI) * 1.75; a.guling = -Math.PI * 2 * lembut(Math.min(1, k * 1.12)); a.lantai = k > 0.7 ? tp.y : -60; if (Math.random() < 0.6) F.emit({ n: 2, pos: a.at(0, a.height * 0.5), spread: 0.15, cone: 1, speed: [0.1, 0.6], gravity: 5, life: [0.3, 0.7], size: [0.07, 0.03], colors: TETES }); }));
    a.guling = 0; a.squash = 0.32; g.sound.play("land"); percik(tp, 12, 1.8); a.play("goyang"); for (let i = 0; i < 5; i++) { F.emit({ n: 9, pos: a.at(0, a.height * 0.55), spread: 0.12, dir: v(0, 0.5, 0), cone: 1, speed: [1.2, 2.6], gravity: 6, drag: 0.6, life: [0.3, 0.6], size: [0.06, 0.03], colors: TETES }); g.sound.play("cipratan", 0.25); await diam(0.15); }
    void P.hadapkan(p, a.pos, 0.3); await tunggu(P.hadapkan(a, p.pos, 0.3)); pet.pasang(tp.x, tp.z, p.pos); pet.elus(); await diam(0.9); void P.hadapkan(p, pusat, 0.4);

    /* --- 6. satu dari tujuh --- */
    void A.kamera(null, { f: pusat.clone().add(v(-1.0, -0.25, 0)), h: 6.7, el: 14, az: 48 }, 1.6); g.sound.play("aksara", 0); await tunggu(gerak(0.9, (k) => (R.kawan = k), ease.out)); g.sound.play("win"); F.sparks(pusat, 26, 3.4, BIRU); F.glow(pusat.clone(), TIRTA.warna, 1.8, 0.9, 1.1);
    S.set({ tempat: { nama: TIRTA.nama!, sub: "Batu Sapta pertama, 1 dari 7" } }); await diam(3.1); S.set({ tempat: null }); void gerak(0.7, (k) => (R.kawan = 1 - k));
    g.sound.play("whoosh", 0.6); await tunggu(gerak(0.95, (k) => (R.ambil = k), ease.io)); B.visible = false; g.sound.play("cap"); g.sound.play("buff"); F.sparks(p.at(0.3, 1.05), 16, 2.4, BIRU); { const c = S.state.cerita; S.set({ cerita: { ...c, batu: [...c.batu, TIRTA.id] } }); } p.play(p.punya("win") ? "win" : "idle"); void gerak(1.6, (k) => { Z.nyala = 1 - 0.7 * k; Z.sorotan = 1 - 0.6 * k; Z.baca = 0.4 * (1 - k); }); await diam(1.5); p.play("idle");
    void A.kamera(null, { f: () => p.pos.clone().lerp(n.pos, 0.5).add(v(0.3, 1.3, 0)), h: 8.6, el: 18, az: 42 }, 1.5); void P.hadapkan(p, n.pos, 0.4); await tunggu(P.hadapkan(n, p.pos, 0.4)); for (const q of T.tutup) await ucap(n, q); await ucap(p, T.pamit); selesai(P, false);
  } finally { P.scene.remove(grup); cipta.length = 0; rupa.buang(); }
}
