/**
 * SI KEDIP: kunjungan pertama ke Padang Watu Tegak. Padangnya mendadak sunyi, lalu seberkas cahaya melompat dari pucuk batu ke pucuk batu dan hilang ke timur.
 * Makhluknya sengaja tidak pernah digambar: yang ada hanya cahaya, percikan di tempat ia menapak, dan batu yang masih hangat. Wujudnya disimpan untuk bab berikutnya.
 */
import * as THREE from "three";
import { ease, v } from "../panggung";
import * as T from "./denahWatu";
import { babak, jaga } from "./kiWana";
import { WATU } from "./naskahTitian";
import type { Peta } from "./peta";

const INTI = ["#fff4c8", "#ffd870", "#f0962e", "#8c3a16"], BARA = ["#fff2b8", "#ffb84a", "#a8481c"], SERPIH = ["#d8cfb8", "#a89c84", "#7c7262"];
/** batu yang dipijak, berurutan: dari sebelah pemain, menyeberangi lingkaran, ke batu tertinggi. */
const NAIK: [number, number][] = [[-14.1, 1.6], [-9.7, 2.7], [-6.2, -1.9], [-2.1, -4.9], [0.7, -5.1]];
/** sesudah menoleh sebentar: lewat puncak punden, lalu hilang di timur. */
const PERGI: [number, number][] = [[5.9, -5.0], [6.0, -16.0], [12.0, -14.6]];
const DEKAT_BATU: [number, number] = [-14.35, 2.75];

export async function kilatan(P: Peta) {
  const g = P.g, S = g.store, M = P.misi, p = P.pemain, F = P.fx, pucuk = (q: [number, number]) => P.watu.isi.pucuk(...q).add(v(0, 0.22, 0));
  M.mulai(); const A = babak(P), K = WATU.kilat; P.penutup = () => { g.sound.peta(true); M.tutup(); P.lompatKamera(); };
  const q = pucuk(NAIK[4]);
  /** jejak cahaya padat di antara dua letak, supaya lompatan secepat apa pun tetap tersambung. */
  const ekor = (a: THREE.Vector3, b: THREE.Vector3) => { const n = Math.max(1, Math.ceil(a.distanceTo(b) / 0.1)), c = v(0, 0, 0); for (let i = 0; i < n; i++) { c.lerpVectors(a, b, i / n); F.emit({ n: 1, pos: c, spread: 0.1, speed: [0, 0.35], life: [0.16, 0.55], size: [0.21, 0.03], colors: INTI, gain: 1.95, kind: "square" }); if (Math.random() < 0.36) F.emit({ n: 1, pos: c, spread: 0.12, cone: 1, speed: [0.3, 1.5], gravity: 2.2, drag: 1, life: [0.5, 1.2], size: [0.085, 0.03], colors: BARA, gain: 2.4, kind: "square" }); } };
  /** menapak: percik, serpih batu, dan bekas hangat yang padam pelan. */
  const tapak = (t: THREE.Vector3, kuat: number, nada: number) => {
    F.ring(t, "#ffe08a", 0.55 + kuat * 0.5, 0.42, 2.2, -0.12); F.sparks(t, Math.round(8 + kuat * 10), 3 + kuat * 2, INTI); F.light(t.clone().add(v(0.3, 0.5, 0.3)), "#ffd98a", 16 * kuat, 0.5, { dist: 7 }); F.emit({ n: 7, pos: t.clone().setY(t.y - 0.2), spread: 0.16, dir: v(0, 1, 0), cone: 0.9, speed: [0.6, 2.2], gravity: 8, life: [0.5, 0.95], size: [0.09, 0.05], colors: SERPIH, add: false }); F.emit({ n: 5, pos: t.clone().setY(t.y - 0.2), spread: [0.16, 0.03, 0.16], speed: [0, 0.05], life: [1.4, 2.8], size: [0.15, 0.04], colors: ["#ffd070", "#e0701c", "#5a2414"], gain: 1.5, kind: "square" });
    g.sound.play("denting", 0.55 + kuat * 0.4); g.sound.play("batu", 0.22 + kuat * 0.2); if (nada >= 0) g.sound.play("aksara", nada); g.shake(0.05 + kuat * 0.09);
  };
  const lompat = async (ke: THREE.Vector3, dur: number, lengkung: number) => { const a = q.clone(), lalu = a.clone(); F.glow(() => q, "#fff0b0", 1.5, dur + 0.05, 1.5, 0.05); g.sound.play("whoosh"); await A.tunggu(A.gerak(dur, (k) => { q.lerpVectors(a, ke, k); q.y += Math.sin(k * Math.PI) * lengkung; ekor(lalu, q); lalu.copy(q); }, ease.lin)); q.copy(ke); };
  await jaga((async () => {
    // sunyi lebih dulu: musiknya turun, pemain sadar ada yang aneh
    g.sound.petaRedam(); void A.kamera(null, { f: () => p.pos.clone().add(v(1.4, 1.1, -0.6)), h: 11.5, el: 20, az: 45 }, 1.5); await A.diam(1.3); await A.ucap(p, K.sepi);
    // kedipan pertama jauh di batu tertinggi, belum jelas apa
    const jauh = pucuk(NAIK[4]); F.glow(jauh, "#fff0b0", 1.7, 0.4, 1.6, 0.05); F.light(jauh, "#ffd98a", 12, 0.4, { dist: 7 }); g.sound.play("denting", 0.7); await A.diam(0.4); P.pet.takut(); void P.kaget(p); await A.tunggu(P.hadapkan(p, jauh, 0.22)); await A.ucap(p, K.kaget);
    // muncul di sebelahnya, lalu melesat
    q.copy(pucuk(NAIK[0])); F.glow(() => q, "#fff6d0", 2.2, 0.36, 1.9, 0.2); tapak(q, 1, 0); g.sound.play("petir", 0.35); const fokus = q.clone(); let jejak = true;
    void A.gerak(30, () => { if (jejak) fokus.lerp(q, 0.13); }); void A.kamera(null, { f: () => fokus.clone().add(v(0, -0.7, 0.6)), h: 13, el: 19, az: 45 }, 0.5); void P.hadapkan(p, q, 0.12); await A.diam(0.3);
    for (let i = 1; i < NAIK.length; i++) { const t = pucuk(NAIK[i]), L = t.distanceTo(q); await lompat(t, 0.13 + L * 0.021, 0.5 + L * 0.13); tapak(q, 0.55 + i * 0.1, i % 4); void P.hadapkan(p, q, 0.16); await A.diam(i === NAIK.length - 1 ? 0.02 : 0.075); }
    // berhenti di batu tertinggi: terlalu silau untuk dilihat, seperti sedang menoleh balik
    void A.kamera(null, { f: () => q.clone().add(v(0, -0.9, 0)), h: 9.6, el: 15, az: 45 }, 0.9); g.sound.play("dengung", 1.0); F.light(() => q, "#ffe2a0", 15, 1.35, { dist: 9, hold: true });
    for (let i = 0; i < 3; i++) { F.glow(() => q, "#fff4c8", 2.1 + i * 0.35, 0.44, 1.7, 0.25); g.sound.play("detak", 0.8); await A.tunggu(A.gerak(0.4, () => { q.y += Math.sin(g.time * 30) * 0.004; F.emit({ n: 4, pos: q, spread: [0.2, 0.26, 0.2], dir: v(0, 1, 0), cone: 0.5, speed: [0.2, 1.1], life: [0.2, 0.5], size: [0.18, 0.03], colors: INTI, gain: 1.6, kind: "square" }); })); }
    void A.kamera(null, { f: () => fokus.clone().add(v(0, -0.6, 0)), h: 16, el: 21, az: 45 }, 0.7);
    for (const [i, c] of PERGI.entries()) { const t = pucuk(c), L = t.distanceTo(q); await lompat(t, 0.11 + L * 0.016, 0.7 + L * 0.12); tapak(q, 0.9, 3 - i); await A.diam(0.05); }
    jejak = false; await lompat(q.clone().add(v(13, 5.5, -3)), 0.3, 1.2); g.flash("#fff6d8", 0.3, 0.35); g.sound.play("petir", 0.5); g.shake(0.18); await A.diam(1.1);
    // yang tertinggal hanya batu yang hangat
    void A.kamera({ f: p.pos.clone().add(v(0.9, 1.1, -0.4)), h: 11, el: 21, az: 45 }, { f: () => p.pos.clone().add(v(0.4, 1.15, -0.4)), h: 9.4, el: 19, az: 45 }, 2.4); await A.ucap(p, K.hilang);
    const batu = pucuk(NAIK[0]); await A.jalan([[T.HX + DEKAT_BATU[0], DEKAT_BATU[1]]], 2.3); await A.tunggu(P.hadapkan(p, batu, 0.25)); F.emit({ n: 14, pos: batu.clone().setY(batu.y - 0.3), spread: [0.2, 0.05, 0.2], dir: v(0, 1, 0), cone: 0.3, speed: [0.2, 0.7], life: [0.8, 1.8], size: [0.1, 0.03], colors: BARA, gain: 2, kind: "square" }); await A.diam(0.4);
    for (const t of K.hangat) await A.ucap(p, t); g.sound.peta(true); P.penutup = undefined; M.tutup(); P.hutan.sebut("Padang Watu Tegak", "Ada yang tinggal di antara batunya", S.state.tugas ?? "");
  })());
}
