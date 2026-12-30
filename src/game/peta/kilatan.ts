/**
 * KEDIPA: kunjungan pertama ke Padang Watu Tegak. Udara mendadak penuh listrik, lalu seekor cheetah petir melesat dari puncak batu ke puncak batu dan hilang ke timur.
 *  - Ia cahaya, bukan bayangan: yang tampak hanya garis cahaya yang melesat dan petir bercabang yang menyusul di belakangnya (petir.ts). Bentuknya terbaca sekejap, saat waktu melambat ketika ia melewati kepala pemain.
 *  - Lintasannya mengikuti sifat petir: lurus, patah, lurus lagi, selalu lewat pucuk batu. Guntur menyusul belakangan.
 */
import * as THREE from "three";
import { Petir, type AturPetir } from "./petir";
import { ease, rnd, v } from "../panggung";
import * as T from "./denahWatu";
import { babak, jaga } from "./kiWana";
import { WATU } from "./naskahTitian";
import { TEGAK } from "./watuBangun";
import type { Peta } from "./peta";

type V3 = THREE.Vector3;
const LISTRIK = ["#ffffff", "#fff0a8", "#ffd23a", "#e07a12"], SERPIH = ["#d8cfb8", "#a89c84", "#7c7262"], ARANG = ["#ffb030", "#a03c10", "#2a1a18"], NYALA = "#ffdc6a";
/** datang dari punden di timur laut, singgah di batu sebelah pemain. */
const DATANG: [number, number][] = [[12.0, -14.6], [6.0, -16.0], [0.7, -5.1], [-6.2, -1.9], [-9.7, 2.7], [-14.1, 1.6]];
/** seberang jalan: lompatan ke sini lewat di atas kepala pemain. */
const SEBERANG: [number, number] = [-15.7, 5.9];
/** mengitari lingkaran batu sampai ke batu tertinggi, lalu hilang ke timur. */
const KELILING: [number, number][] = [[-12.0, 6.9], [-7.3, 3.8], [-6.3, 1.0], [-4.6, -4.0], [-2.1, -4.9], [0.7, -5.1]], PERGI: [number, number][] = [[5.9, -5.0], [10.7, -2.6], [16.4, 0.2]];
const DEKAT_BATU: [number, number] = [-14.35, 2.75];

export async function kilatan(P: Peta) {
  const g = P.g, S = g.store, M = P.misi, p = P.pemain, F = P.fx, W = P.watu, a = W.kedipa, badan = W.wujud, u = W.cahaya.u, puncak = (q: [number, number]) => W.isi.pucuk(...q), petir = new Petir(P, 60);
  const reda = () => { P.suram = P.kilat = P.badai = 0; a.visible = a.group.visible = false; petir.selesai(); badan.toleh = badan.condong = 0; g.rumble(0); g.slow(1, 0); g.post.blur = g.post.ca = 0; };
  M.mulai(); const A = babak(P), K = WATU.kilat; P.penutup = () => { reda(); g.sound.peta(true); M.tutup(); P.lompatKamera(); };
  const dada = (q: V3) => q.clone().setY(q.y + 0.55);
  const suram = (ke: number, dur: number) => { const s = P.suram; return A.gerak(dur, (k) => (P.suram = s + (ke - s) * k), ease.io); };
  const guntur = (kuat: number, telat: number) => A.nanti(telat, () => { g.sound.play("petir", 0.3 + kuat * 0.6); g.shake(0.06 + kuat * 0.24); });
  /** arus merayap turun di permukaan batu yang menghadap kamera, lalu menyebar sebentar di tanah. */
  const rayap = (q: V3, n: number, tebal = 0.013) => {
    const x = q.x - T.HX, B = TEGAK.reduce((m, o) => (Math.hypot(o[0] - x, o[1] - q.z) < Math.hypot(m[0] - x, m[1] - q.z) ? o : m)), lebar = B[3] * 0.5, tanah = T.dasar(x, q.z), c = P.g.camera.position.clone().sub(q).setY(0).normalize(), k = v(c.z, 0, -c.x);
    for (let i = 0; i < n; i++) { let s = rnd(-0.25, 0.25); const Q: V3[] = [q.clone()], m = 5; for (let j = 1; j <= m; j++) { const u = j / m; s = Math.max(-0.6, Math.min(0.6, s + rnd(-0.42, 0.42))); Q.push(q.clone().setY(q.y + (tanah + 0.04 - q.y) * u).addScaledVector(k, s * lebar).addScaledVector(c, lebar * (0.72 + 0.4 * u))); } const z = Q[m].clone().addScaledVector(k, rnd(-0.7, 0.7)).addScaledVector(c, rnd(0.15, 0.5)); z.y = T.dasar(z.x - T.HX, z.z) + 0.05; Q.push(z); petir.alur(Q.map((p, j) => ({ p, t: petir.kini + 1e-4 + j * 0.012 })), { tebal, kacau: 0.13, cabang: 2, usia: rnd(0.22, 0.36), ulang: 1 }); }
  };
  /** busur yang menyambar berulang selama `dur`. */
  const busur = (titik: () => [V3, V3][], dur: number, o: AturPetir) => { let lagi = 0; return P.fx.run(dur, (_k, _d, t) => { if (t < lagi) return; lagi = t + rnd(0.07, 0.16); for (const [a, b] of titik()) petir.sambar(a, b, o); }); };
  /** menapak sekejap: arusnya turun lewat batu ke tanah. */
  const tapak = (q: V3, kuat: number) => { rayap(q, kuat > 0.6 ? 3 : 2); F.emit({ n: Math.round(6 + kuat * 8), pos: q, spread: 0.08, dir: v(0, 1, 0), cone: 1, speed: [1.5, 5], drag: 1.5, gravity: 8, life: [0.2, 0.5], size: [0.04, 0.015], colors: LISTRIK, gain: 1, kind: "square" }); F.emit({ n: 4, pos: q, spread: 0.15, dir: v(0, 1, 0), cone: 0.9, speed: [0.8, 2.4], gravity: 9, life: [0.4, 0.8], size: [0.07, 0.04], colors: SERPIH, add: false }); P.kilat = Math.max(P.kilat, 0.16 + kuat * 0.4); g.sound.play("denting", 0.3 + kuat * 0.5); g.sound.play("retakBatu", 0.2 + kuat * 0.3); };
  /**
   * melesat lewat pucuk-pucuk batu tanpa berhenti. Di antara dua batu lintasannya patah `patahan` kali ke atas dan ke bawah, seperti petir.
   * Badannya menghadap garis lurus antar-batu, jadi patahannya tidak membuatnya terguling.
   */
  const melesat = async (dari: V3, tuju: V3[], dur: number, patahan: number, tinggi: number, kuat: number, tebal = 0.022) => {
    const R: { q: V3; s: number; batu?: V3; arah: number; naik: number; u: number; laju: V3 }[] = [{ q: dari.clone(), s: 0, arah: 0, naik: 0, u: 0, laju: v(0, 0, 0) }], pandang = P.g.camera.getWorldDirection(v(0, 0, 0)); let s = 0, x = dari.clone();
    for (const b of tuju) { const d = b.clone().sub(x), L = d.length(), arah = Math.atan2(d.x, d.z), sisi = d.clone().cross(pandang).normalize(), n = patahan ? Math.max(3, patahan * 2) : 12; for (let i = 1; i <= n; i++) { const k = i / n, q = x.clone().lerp(b, k); q.y += Math.sin(k * Math.PI) * tinggi * Math.min(1, L / 4); if (patahan && i < n) { q.addScaledVector(sisi, (rnd(-1, 1) + rnd(-1, 1)) * 0.42 * Math.min(1, L / 5)); } s += q.distanceTo(R[R.length - 1].q); R.push({ q, s, arah, u: k, laju: patahan ? d.clone().normalize() : q.clone().sub(R[R.length - 1].q).normalize(), naik: patahan ? 0 : (Math.cos(k * Math.PI) * 24), batu: i === n ? b : undefined }); } x = b; }
    for (const r of R) r.laju.multiplyScalar(s / dur);
    let i = 1; a.visible = true; const mulai = petir.kini + 1e-4;
    // saluran petirnya menyusul badan, satu per lompatan; seutas yang lebih halus melilit di sampingnya
    for (let x = 0, y = 1; y < R.length; y++) if (R[y].batu || y === R.length - 1) { const Q = R.slice(x, y + 1).map((o) => ({ p: dada(o.q), t: mulai + (o.s / s) * dur })); petir.alur(Q, { tebal, kacau: 0.12, cabang: patahan ? 4 : 5, usia: 0.55, ulang: 3 }); petir.alur(Q.map((o) => ({ p: o.p.clone().add(v(0, rnd(-0.18, 0.12), 0)), t: o.t })), { tebal: tebal * 0.4, kacau: 0.22, cabang: 2, usia: 0.3, ulang: 2 }); x = y; }
    a.facing = R[1].arah;
    await A.tunggu(A.gerak(dur, (k) => {
      const j = k * s; while (i < R.length - 1 && R[i].s < j) { if (R[i].batu) tapak(R[i].batu!, kuat); i++; } const o = R[i - 1], e = R[i], f = e.s > o.s ? Math.min(1, (j - o.s) / (e.s - o.s)) : 1; a.pos.lerpVectors(o.q, e.q, f); a.lantai = a.pos.y - 3; a.facing = e.arah; W.laju.copy(e.laju); badan.condong = e.naik; const uu = (o.u > e.u ? 0 : o.u) + (e.u - (o.u > e.u ? 0 : o.u)) * f, nama = uu < 0.82 ? "lontar" : "lipat"; if (a.playing !== nama) a.play(nama);
      if (Math.random() < 0.7) F.emit({ n: 1, pos: dada(a.pos), spread: 0.25, speed: [0.2, 1.2], gravity: 1.5, life: [0.25, 0.7], size: [0.035, 0.012], colors: LISTRIK, gain: 1, kind: "square" });
    }, ease.lin)); const z = R[R.length - 1]; a.pos.copy(z.q); W.laju.set(0, 0, 0); a.lantai = z.q.y; tapak(z.q, kuat);
  };
  await jaga((async () => {
    F.light(() => (a.visible ? dada(a.pos).add(v(0.5, 0.3, 0.5)) : v(0, -60, 0)), NYALA, 30, 60, { dist: 9, hold: true });
    /* --- 1. udara bermuatan: padang meredup, percikan statis di pucuk batu dan rambut pemain --- */
    g.sound.petaRedam(); void suram(0.55, 2.2); void A.kamera(null, { f: () => p.pos.clone().add(v(1.2, 1.1, -0.5)), h: 9.4, el: 17, az: 45 }, 2); g.sound.play("dengung", 2.2); await A.diam(1); await A.ucap(p, K.sepi[0]);
    let statis = true; void (async () => { while (statis && A.sah()) { const c = Math.random() < 0.45 ? p.pos.clone().setY(p.pos.y + 1.68) : puncak(DATANG[5]); petir.sambar(c.clone().add(v(rnd(-0.25, 0.25), 0, rnd(-0.25, 0.25))), c.clone().add(v(rnd(-0.32, 0.32), rnd(0.12, 0.4), rnd(-0.32, 0.32))), { tebal: 0.007, kacau: 0.2, cabang: 1, usia: 0.14, ulang: 1, jalar: 0.02 }); g.sound.play("denting", 0.08); await g.wait(rnd(0.14, 0.34)); } })();
    await A.ucap(p, K.sepi[1]);
    /* --- 2. jauh di punden: dua kedipan kecil --- */
    const jauh = DATANG.map(puncak); badan.sentak("tatap"); a.play("tatap"); u.uUtuh.value = 0.25; void A.kamera(null, { f: () => v(T.HX + 6.4, 2.4, -11.5), h: 13.5, el: 14, az: 45 }, 1.15); g.sound.play("detak", 0.8); await A.diam(1.05);
    for (const i of [0, 1]) { a.pos.copy(jauh[i]); a.lantai = a.pos.y; a.facing = i ? -1.9 : -1.2; a.visible = true; u.uK.value = 0.9; g.sound.play("denting", 0.6); P.kilat = 0.35; rayap(jauh[i], 2, 0.015); await A.diam(0.13); a.visible = false; await A.diam(i ? 0.1 : 0.34); }
    P.pet.takut(); void P.hadapkan(p, jauh[2], 0.2); await A.ucap(p, K.kaget); statis = false;
    /* --- 3. melesat ke arah pemain, kamera menyusul --- */
    const fokus = jauh[1].clone(); let kejar = 1; void A.gerak(12, () => { if (kejar && a.visible) fokus.lerp(a.pos, kejar * 0.2); }); a.pos.copy(jauh[1]); u.uK.value = 1.15; u.uUtuh.value = 0.2; g.sound.play("charge", 0.4); a.visible = true; badan.sentak("jongkok"); a.play("jongkok"); void suram(0.72, 0.4); await A.diam(0.26);
    void A.kamera(null, { f: () => fokus.clone().add(v(0, 0.1, 0)), h: 10.5, el: 13, az: 45 }, 0.3); g.sound.play("dash"); guntur(0.7, 0.35); g.rumble(0.25); await melesat(jauh[1], jauh.slice(2), 0.7, 2, 1.1, 0.5);
    /* --- 4. waktu melambat: cahaya lewat di atas kepala pemain --- */
    const q0 = jauh[5], q1 = puncak(SEBERANG), pas = p.pos.clone().add(v(0.75, 1.75, 0.5)); g.rumble(0); void A.kamera(null, { f: () => pas, h: 7.4, el: 8, az: 45 }, 0.05); void A.gerak(0.3, () => p.face(a.pos)); if (p.punya("hurt")) p.play("hurt"); g.slow(0.2, 0.75); g.sound.play("sedot", 0.5); g.sound.play("detak", 1); u.uUtuh.value = 0.72; u.uK.value = 1.15; W.seret = 80; await melesat(q0, [q1], 0.16, 0, 0.95, 1, 0.016);
    u.uUtuh.value = 0.2; u.uK.value = 1.1; W.seret = 130; g.slow(1, 0); g.sound.play("dash"); g.sound.play("petir", 1); g.shake(0.4); g.shockwave(dada(q1), 0.03, 0.5); P.guncangDaun(34); F.dustRing(p.pos.clone(), 1.6, 20, ["#d8c89a", "#a89870", "#7c8a50"]); void A.gerak(0.5, () => p.face(a.pos)); p.play("idle");
    /* --- 5. mengitari lingkaran batu, petirnya tertinggal di udara --- */
    kejar = 0; void A.kamera(null, { f: () => v(T.HX - 5.6, 1.9, 0.2), h: 14.5, el: 20, az: 45 }, 0.4); guntur(0.6, 0.3); await melesat(q1, KELILING.map(puncak), 0.56, 2, 1.0, 0.55);
    /* --- 6. sekejap berhenti di batu tertinggi, terlalu silau untuk dilihat jelas --- */
    const t0 = a.pos.clone(); a.facing = -1.0; badan.sentak("lipat"); a.play("tatap"); badan.toleh = 34; void A.kamera(null, { f: () => t0.clone().add(v(-1.2, 0.1, 0)), h: 9.2, el: 11, az: 45 }, 0.5); void A.gerak(0.36, (k) => { u.uK.value = 0.62 + 1.5 * Math.max(0, k * 3 - 2) ** 2; u.uUtuh.value = 0.42 + 0.25 * Math.sin(g.time * 38); }); g.sound.play("charge", 0.36); busur(() => ([[-2.1, -4.9], [5.9, -5.0]] as [number, number][]).filter(() => Math.random() < 0.75).map((c) => [dada(t0), puncak(c)] as [V3, V3]), 0.36, { tebal: 0.013, kacau: 0.16, cabang: 3, usia: 0.2, ulang: 1 }); rayap(t0, 3, 0.015); await A.diam(0.36);
    /* --- 7. hilang ke timur; gunturnya baru sampai belakangan --- */
    void A.kamera(null, { f: () => v(T.HX + 6.5, 2.2, -3), h: 15.5, el: 19, az: 45 }, 0.35); u.uK.value = 1.3; u.uUtuh.value = 0.12; g.sound.play("dash"); g.sound.play("whoosh"); await melesat(t0, [...PERGI.map(puncak), v(T.HX + 33, 5, 4)], 0.42, 2, 1.0, 0.7); a.visible = false; await A.diam(0.7); g.sound.play("petir", 0.7); g.sound.play("rumble", 1.8); P.kilat = 0.5; g.shake(0.14); void suram(0, 2.4); await A.diam(1.1);
    /* --- 8. yang tertinggal hanya batu yang hangat --- */
    void A.kamera({ f: p.pos.clone().add(v(0.9, 1.1, -0.4)), h: 10.5, el: 21, az: 45 }, { f: () => p.pos.clone().add(v(0.4, 1.15, -0.4)), h: 9.2, el: 19, az: 45 }, 2.4); for (const t of K.hilang) await A.ucap(p, t);
    await A.jalan([[T.HX + DEKAT_BATU[0], DEKAT_BATU[1]]], 2.3); await A.tunggu(P.hadapkan(p, q0, 0.25)); F.emit({ n: 14, pos: q0, spread: [0.2, 0.04, 0.2], dir: v(0, 1, 0), cone: 0.3, speed: [0.15, 0.6], life: [0.9, 2.2], size: [0.06, 0.03], colors: ARANG, gain: 1.4, kind: "square" }); busur(() => [[q0.clone().add(v(-0.22, 0.02, 0.1)), q0.clone().add(v(0.22, 0.08, -0.1))]], 0.3, { tebal: 0.007, kacau: 0.2, cabang: 0, usia: 0.14, ulang: 1 }); g.sound.play("denting", 0.3); await A.diam(0.4);
    for (const t of K.hangat) await A.ucap(p, t); reda(); g.sound.peta(true); P.penutup = undefined; M.tutup(); P.hutan.sebut("Padang Watu Tegak", "Ada yang tinggal di antara batunya", S.state.tugas ?? "");
  })());
}
