/**
 * STANDAR RAMBUT
 * --------------
 * Semua gaya dibuat dari aturan yang sama, seperti rambut asli:
 *   1. Tumbuh dari satu pusar di ubun-ubun belakang, mengalir turun mengikuti tengkorak.
 *   2. Tersusun dari jambak pipih: pangkal ramping, tengah lebar, ujung lancip.
 *   3. Terang-gelap memakai arah tengkorak, bukan arah tiap jambak, jadi rambut terbaca satu massa
 *      dengan satu pita kilau; antar jambak hanya ada garis belahan tipis.
 *   4. Garis rambut (dahi, pelipis, belakang telinga, tengkuk) selalu di tempat yang sama.
 * Gaya baru = daftar jambak: arah (derajat keliling pusar; 0 depan, 90 kiri karakter, 180 belakang) dan panjangnya.
 */
import { Sculpt, norm, type Paint, type V3 } from "./sdf";

/** tengkorak acuan dalam ruang kepala. */
const C: V3 = [0, 0.05, -0.03], R: V3 = [0.262, 0.255, 0.262];
/** arah pusar rambut. */
const W: V3 = norm([0.1, 0.88, -0.44]);
const T0: V3 = (() => { const k = W[2]; return norm([-W[0] * k, -W[1] * k, 1 - W[2] * k]); })();
const T1: V3 = [W[1] * T0[2] - W[2] * T0[1], W[2] * T0[0] - W[0] * T0[2], W[0] * T0[1] - W[1] * T0[0]];
const RAD = Math.PI / 180;
/** titik di kulit kepala: q derajat dari pusar, a derajat keliling, out = jarak keluar dari kulit. */
export function scalp(q: number, a: number, out = 0): V3 {
  const s = Math.sin(q * RAD), c = Math.cos(q * RAD), ca = Math.cos(a * RAD) * s, sa = Math.sin(a * RAD) * s;
  const d: V3 = [W[0] * c + T0[0] * ca + T1[0] * sa, W[1] * c + T0[1] * ca + T1[1] * sa, W[2] * c + T0[2] * ca + T1[2] * sa];
  return [C[0] + d[0] * (R[0] + out), C[1] + d[1] * (R[1] + out), C[2] + d[2] * (R[2] + out)];
}
export interface Lock {
  a: number; // arah di pangkal
  to: number; // ujung, derajat dari pusar (dahi ~78, alis ~95, telinga ~115, tengkuk ~125)
  from?: number; // pangkal
  sweep?: number; // geser arah sampai ujung (sisiran)
  w?: number; // lebar
  lift?: number; // ujung terangkat dari kepala
  thick?: number; // tebal di atas kulit
}
/** warna rambut: normal tengkorak, satu pita kilau bergerigi, sisi jambak sedikit gelap. */
export function tress(s: Sculpt, side?: (p: V3) => number, o: { gloss?: number; dark?: number } = {}): Paint {
  // ruang dunia -> kepala lewat titik acuan
  const O = s.w(C), X = s.w([C[0] + 1, C[1], C[2]]), Y = s.w([C[0], C[1] + 1, C[2]]), Z = s.w([C[0], C[1], C[2] + 1]);
  const ax = [X, Y, Z].map((v) => [v[0] - O[0], v[1] - O[1], v[2] - O[2]] as V3);
  return (_l, p, n) => {
    const d: V3 = [p[0] - O[0], p[1] - O[1], p[2] - O[2]];
    const m: V3 = norm([d[0], d[1] * 0.92 + 0.02, d[2]]);
    const nn = norm([m[0] * 0.86 + n[0] * 0.14, m[1] * 0.86 + n[1] * 0.14, m[2] * 0.86 + n[2] * 0.14]);
    const h = (d[0] * ax[1][0] + d[1] * ax[1][1] + d[2] * ax[1][2]) / Math.hypot(...d);
    const az = Math.atan2(d[0] * ax[0][0] + d[1] * ax[0][1] + d[2] * ax[0][2], d[0] * ax[2][0] + d[1] * ax[2][1] + d[2] * ax[2][2]);
    const u = side ? side(p) : 0;
    const band = Math.abs(h - 0.76 - 0.035 * Math.sin(az * 7)) < 0.045;
    const low = Math.max(0, 0.3 - h) * 0.4 * Math.min(1, Math.max(0, Math.abs(az) - 1.05)); // makin ke tengkuk makin gelap; poni tetap terang
    if (band && u < 0.62) return { n: nn, flat: true, bias: o.gloss ?? 0.06, max: 0.999 };
    return { n: nn, flat: true, bias: -0.15 - low - (u > 0.7 ? 0.3 : 0) + (o.dark ?? 0), max: 0.78 };
  };
}
/** ekor kuda, kepang, rambut panjang: di luar tengkorak, tetap dengan batas terang yang sama. */
export const tail: Paint = () => ({ bias: -0.1, max: 0.78 });
/** massa dasar: menutup tengkorak sampai garis rambut baku. */
export function scalpBase(s: Sculpt, vol = 0, nape = 1) {
  const t = tress(s);
  s.begin(0.05).ell([C[0], C[1] + 0.03, C[2] - 0.032], [R[0] + 0.006 + vol, R[1] + vol, R[2] - 0.012 + vol], "hair", undefined, t);
  if (nape) s.ell([0, -0.055, -0.115], [0.215 + vol, 0.165, 0.16 + vol], "hair", undefined, t);
  return t;
}
/** satu jambak pipih yang menempel ke kepala lalu lepas di ujungnya. */
export function lock(s: Sculpt, L: Lock) {
  const { a, to, from = 18, sweep = 0, w = 0.085, lift = 0.02, thick = 0.03 } = L, n = 6;
  const r = (t: number) => Math.max(0.01, w * (0.62 + 0.9 * t) * Math.pow(1 - t, 0.62) * 1.1);
  const at = (t: number): V3 => scalp(from + (to - from) * t, a + sweep * t * (0.4 + 0.6 * t), thick - r(t) * 0.92 + lift * t * t);
  s.begin(0.012);
  for (let i = 0; i < n; i++) {
    const p = at(i / n), q = at((i + 1) / n);
    const P = s.w(p), Q = s.w(q), O = s.w(C);
    const dir = norm([Q[0] - P[0], Q[1] - P[1], Q[2] - P[2]]), up = norm([P[0] - O[0], P[1] - O[1], P[2] - O[2]]);
    const lat: V3 = norm([up[1] * dir[2] - up[2] * dir[1], up[2] * dir[0] - up[0] * dir[2], up[0] * dir[1] - up[1] * dir[0]]);
    const rad = Math.max(0.03, (r(i / n) + r((i + 1) / n)) / 2);
    s.cap(p, q, r(i / n), r((i + 1) / n), "hair", tress(s, (x) => ((x[0] - P[0]) * lat[0] + (x[1] - P[1]) * lat[1] + (x[2] - P[2]) * lat[2]) / rad));
  }
}
export const locks = (s: Sculpt, l: Lock[]) => { for (const k of l) lock(s, k); };
/** cambang + rambut di atas telinga, sama untuk semua. */
export const temples = (s: Sculpt, to = 126, w = 0.07) => { for (const d of [-1, 1]) locks(s, [{ a: d * 58, from: 40, to, sweep: d * 4, w, lift: 0.004, thick: 0.026 }, { a: d * 76, from: 36, to: to - 14, sweep: d * 8, w: w * 1.1, lift: 0.02, thick: 0.024 }]); };
/** belakang kepala standar: dua lapis jambak yang jatuh ke tengkuk. */
export const backfall = (s: Sculpt, o: { to?: number; lift?: number; w?: number } = {}) => {
  const { to = 124, lift = 0.045, w = 0.095 } = o;
  locks(s, [
    ...[-152, -118, 118, 152, 180].map((a, i) => ({ a, from: 30, to: to - (i === 1 || i === 2 ? 10 : 0), w, lift, thick: 0.02 })),
    ...[-165, -132, -98, 98, 132, 165].map((a) => ({ a, from: 16, to: to - 34, w: w * 1.05, lift: lift * 1.1, thick: 0.034, sweep: a > 0 ? -6 : 6 })),
  ]);
};
