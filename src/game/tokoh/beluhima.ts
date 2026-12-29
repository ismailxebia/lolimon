/** BELUHIMA, burung hantu embun upas: roh burung hantu bertanduk es. Melayang, tidak pernah menapak; ekornya buyar jadi asap.
 *  +Z ke depan, +X sisi kiri badannya, Y = 0 di ujung asap terbawah. */
import * as THREE from "three";
import { acak, antara, jepit, Jaring, jumlah, Lembaran, Satwa, satuan, type Bahan, type KlipSatwa, type V3 } from "./satwa";

const TAU = Math.PI * 2, RAD = Math.PI / 180, sisi = [-1, 1] as const;
/* ---------- bahan ---------- */
const BAHAN: Record<string, Bahan> = {
  bulu: { w: ["#322f5e", "#423f78", "#53528e", "#6466a3", "#777cb5", "#8d98c8", "#a9bcdd", "#cce3f3"], tepi: "#1f1c42" },
  kerah: { w: ["#2f3562", "#3f497c", "#525f94", "#6777aa", "#7f91bd", "#99aed0", "#b6cce2", "#d8ebf5"], tepi: "#211f48" },
  gelap: { w: ["#28234e", "#363063", "#463f78", "#57508b", "#6a659e", "#807cb1", "#9b9ac6", "#bcc1df"], tepi: "#1d1a3e" },
  putih: { w: ["#8f89b4", "#a9a3c9", "#c1bcda", "#d3cfe5", "#e2e0ee", "#edecf5", "#f6f6fb", "#ffffff"], tepi: "#4d4a80" },
  es: { w: ["#4a86ae", "#5fa6c9", "#78c2dc", "#93d7ea", "#b1e8f4", "#cdf4fa", "#e6fcfe", "#ffffff"], tepi: "#3f6f98", nyala: 0.4 },
  helai: { w: ["#3a386d", "#464e86", "#546b9f", "#648cb7", "#7aaece", "#94cbe0", "#b5e4ef", "#dcf8fc"], tepi: "#2c2d5c" },
  roh: { w: ["#5a5f9a", "#7480b2", "#8f9fc8", "#a9bcdb", "#c2d4ea", "#d7e4f4", "#e8f1fb", "#f8fcff"], tepi: "#8e9ac4", nyala: 0.16 },
  paruh: { w: ["#232039", "#312f4b", "#413f5e", "#535170", "#696884", "#85859c", "#a8a9ba", "#d0d2dc"], tepi: "#1a1830" },
  mata: { w: ["#1d3f72", "#1f7fae", "#27b4da", "#45d8f0", "#84eefa", "#bff9ff", "#e6feff", "#ffffff"], tepi: "#1d3f72", nyala: 0.95 },
};
const B = Object.fromEntries(Object.keys(BAHAN).map((n, i) => [n, i])) as Record<keyof typeof BAHAN, number>;
const POLA = { polos: 0, bulu: 1, kepala: 2, utama: 3, tutup: 4, es: 5, pita: 6, roh: 7, dalam: 8, api: 9 };
const CAT = /* glsl */ `
if (pola == ${POLA.bulu}) t += (v - 0.45) * 1.1 + (abs(u) > 0.62 ? -0.5 : 0.0);
else if (pola == ${POLA.kepala}) {
  vec3 l = L / vec3(0.4, 0.38, 0.37); float a = abs(l.x), y = l.y, gerigi = 0.05 * sin(atan(y, a) * 26.0) + 0.03 * sin(atan(y, a) * 47.0);
  bool muka = l.z > 0.2 && (length(vec2((a - 0.4) / 0.52, (y + 0.02) / 0.6)) < 1.0 + gerigi || (y < 0.1 && y > -0.86 && a < 0.92 * (1.0 - (-y - 0.02) / 0.86) + gerigi)) && y < 0.05 + a * 1.25;
  t += (ns(vec2(atan(l.x, l.z) * 13.0, y * 3.6)) - 0.5) * 1.2 + smoothstep(0.35, 0.0, abs(y - 0.55 + 0.06 * sin(atan(l.x, l.z) * 9.0))) * 0.9;
  if (muka) {
    m = ${B.putih}.0; t = 4.4 + c * 1.9 + (ns(vec2(l.x * 14.0, y * 5.0)) - 0.5) - smoothstep(-0.35, -0.8, y) * 1.4;
    float ex = (a - 0.4) / 0.265, ey = (y - 0.01 - ex * 0.05) / 0.245, pj = l.x > 0.0 ? uA.x : uA.z, e = length(vec2(ex, ey > 0.0 ? ey * 1.12 : ey)), kelopak = 1.2 - pj * 1.86 + ex * ex * (0.55 * pj - 0.1);
    if (e < 1.1 && pj > 0.04 && ey > kelopak) { m = ${B.kerah}.0; t = 3.2 + ey * 1.7 + c * 0.9; if (ey < kelopak + 0.2) { m = ${B.gelap}.0; t = 0.0; } } // kelopak atas turun, tepinya bergaris bulu mata
    else if (e < 1.0) { m = ${B.mata}.0; float q = length(vec2(ex + 0.08, ey + 0.12)); t = q < 0.42 ? 7.0 : q < 0.6 ? 6.0 : q < 0.74 ? 4.0 : q < 0.88 ? 3.0 : 2.0; t += uA.y * 1.5; if (e > 0.86) t = 1.0; }
    else if (e < (ey > 0.0 ? 1.34 : 1.16)) { m = ${B.gelap}.0; t = ey > 0.0 ? 0.0 : 2.0; }
    else if (e < 1.6 && ex > 0.45) { m = ${B.es}.0; t = 3.6 + (e < 1.5 ? 0.0 : 1.6); }
    else if (e < 1.62) t -= 1.5;
  }
}
else if (pola == ${POLA.utama}) { // bulu utama: gelap di pangkal, satu mata merak, ujung es berfaset
  float a = abs(u), k = v + a * 0.05; m = ${B.helai}.0; t = 0.4 + smoothstep(0.3, 0.95, k) * 4.6 + c * 0.9; vec2 q = vec2(u * 0.95, (v - 0.69) * (v < 0.69 ? 6.6 : 7.4)); float e = abs(q.x) * 0.3 + length(q) * 0.8;
  if (v > 0.84 - a * 0.05) { m = ${B.es}.0; t = 1.8 + step(0.0, u) * 1.3 + (v - 0.8) * 13.0; if (abs(v - 0.86 - a * 0.03) < 0.018) t = 6.6; }
  if (e < 0.17) { m = ${B.es}.0; t = 6.0; } else if (e < 0.34) { m = ${B.es}.0; t = 3.4; } else if (e < 0.5) { m = ${B.es}.0; t = 0.6; } else if (e < 0.76) { m = ${B.gelap}.0; t = 2.6 + c * 1.2; } else if (e < 0.9 && v < 0.84) { m = ${B.helai}.0; t = 5.4; } else if (v > 0.42 && v < 0.5 + a * 0.04) { m = ${B.gelap}.0; t = 2.2; }
  if (a > 0.86 && v > 0.55) { m = ${B.es}.0; t = 4.0 + (v - 0.6) * 5.0; }
}
else if (pola == ${POLA.dalam}) { // bulu dalam: memudar ke roh
  m = v > 0.74 ? ${B.roh}.0 : ${B.helai}.0; t = v > 0.74 ? 3.4 + (v - 0.74) * 9.0 : 0.5 + smoothstep(0.15, 0.8, v) * 5.2; t += c * 0.8 + (ns(vec2(u * 3.0, v * 9.0)) - 0.5) * 1.3; if (abs(u) > 0.82 && v > 0.4) t += 1.2;
}
else if (pola == ${POLA.tutup}) { t += (v - 0.4) * 1.5 + (ns(vec2(u * 2.6 + vI.y, v * 5.0)) - 0.5) * 1.5; if (abs(u) < 0.12 && v > 0.2) t -= 0.7; if (abs(u) > 0.84) t += 0.5; }
else if (pola == ${POLA.es}) { t = 1.9 + c * 2.7 + (u > 0.0 ? 1.0 : -0.5) + v * v * 2.2; }
else if (pola == ${POLA.pita}) { // pita: nila di pangkal, bilah es bergerigi di ujung
  float k = v + (ns(vec2(u * 2.0, v * 6.0)) - 0.5) * 0.1, a = abs(u), gigi = fract(v * 6.5 + (u > 0.0 ? 0.5 : 0.0)); if (v > 0.52 && v < 0.93 && a > 1.0 - 0.42 * gigi * smoothstep(0.52, 0.66, v)) discard;
  m = k < 0.44 ? ${B.bulu}.0 : k < 0.58 ? ${B.helai}.0 : ${B.es}.0; t = k < 0.44 ? 1.0 + k * 7.0 : k < 0.58 ? 2.4 + (k - 0.44) * 18.0 : 1.6 + (k - 0.58) * 7.5 + step(0.0, u) * 1.4; if (k > 0.6 && a < 0.16) t = 6.6; t -= k < 0.58 ? u * 0.8 : 0.0;
}
else if (pola == ${POLA.roh}) { // ekor yang buyar: tepinya bergelombang lembut, warnanya memutih
  float k = v + (ns(vec2(u * 2.0 + vI.y, v * 4.0 - uT * 0.3)) - 0.5) * 0.16, ombak = ns(vec2(v * 5.5 + vI.y * 3.0 - uT * 0.55, sign(u) * 4.0)); if (v > 0.3 && abs(u) > 1.0 - ombak * 0.5 * smoothstep(0.3, 0.7, v)) discard;
  m = k < 0.3 ? ${B.bulu}.0 : k < 0.52 ? ${B.helai}.0 : ${B.roh}.0; t = k < 0.3 ? 1.0 + k * 9.0 : k < 0.52 ? 2.2 + (k - 0.3) * 15.0 : 3.6 + (k - 0.52) * 7.0; t += (ns(vec2(u * 3.0 + vI.y, v * 2.2)) - 0.5) * 1.8 - u * 0.5; garis = 1.0;
}
else if (pola == ${POLA.api}) { float sisa = 1.0 - v, f = ns(vec2(v * 4.0 - uT * 2.6 + vI.y * 3.0, u * 1.5)); if (abs(u) > 0.35 + f * 0.8 || f < v * 0.62 - 0.12) discard; m = v < 0.45 ? ${B.es}.0 : ${B.roh}.0; t = v < 0.45 ? 5.2 - v * 3.0 : 4.6 - v * 2.0; garis = 0.0; }
`;

/* ---------- gerak ---------- */
interface Sayap {
  /** pangkal naik (+) dan turun. */ angkat: number; /** tangan terhadap lengan: - terkulai, + melentik ke atas. */ siku: number; /** + ke belakang. */ sapu: number; /** 0 terlipat, 1 terbentang. */ kipas: number;
  /** bidang kepakan miring: + berarti naik ke belakang dan turun ke depan. */ condong: number;
  /** helai rebah ke belakang dari menggantung (0) sampai mendatar (90), berputar pada lengannya. */ puntir: number; /** 0 = helai menggantung seperti jubah, 1 = helai tegak lurus lengannya. */ ikut: number;
}
export interface PoseBeluhima {
  x: number; y: number; z: number; yaw: number; pitch: number; roll: number;
  /** arah pandang: naik-turun, menoleh (boleh sampai ke belakang), memiring. */ hp: number; hy: number; hr: number; /** kepala bergeser dari lehernya. */ kx: number; ky: number; kz: number;
  /** 1 = kepala diam di tempat walau badannya bergerak, seperti burung hantu asli. */ tenang: number;
  paruh: number; pejam: number; nyala: number; kiri: Sayap; kanan: Sayap; /** + terlipat ke belakang, - cakar terulur ke depan. */ kaki: number; /** ekor dan pita terseret ke belakang. */ seret: number; /** bulu mengembang. */ lebar: number;
}
/** sayap setengah terbuka seperti jubah: pose dasar di gambar konsep. */
const JUBAH: Sayap = { angkat: -30, siku: -6, sapu: 14, kipas: 0.72, condong: 6, puntir: 0, ikut: 0 };
const DASAR: PoseBeluhima = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, hp: 0, hy: 0, hr: 0, kx: 0, ky: 0, kz: 0, tenang: 0.35, paruh: 0, pejam: 0, nyala: 0, kiri: JUBAH, kanan: JUBAH, kaki: 0, seret: 0, lebar: 1 };
/** `kaku` = seberapa cepat badan mengejar kunci geraknya; serangan lebih cepat daripada diam. */
type Gerak = KlipSatwa & { kaku: number; /** untuk kepakan: sayap harus tepat di kuncinya, tidak tertinggal pegas. */ sayap?: number; f: (u: number, t: number, T: number) => Partial<PoseBeluhima> };
const duaSayap = (s: Partial<Sayap>, beda: Partial<Sayap> = {}) => ({ kiri: { ...JUBAH, ...s }, kanan: { ...JUBAH, ...s, ...beda } }), halus = (k: number) => k * k * (3 - 2 * k);
const klip = (count: number, fps: number, loop: boolean, kaku: number, f: Gerak["f"], sayap?: number): Gerak => ({ count, fps, loop, kaku, f, sayap });
/** nilai yang melewati titik-titik kunci, melambat di tiap kunci. */
export const kunci = (u: number, K: [number, number][]) => { let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++; const [a, x] = K[i], [b, y] = K[i + 1]; return antara(x, y, halus(jepit((u - a) / (b - a)))); };
/** derau satu arah -1..1, mulus. */
export const usik = (x: number) => { const i = Math.floor(x), f = halus(x - i); return antara(acak(i * 1.7), acak((i + 1) * 1.7), f) * 2 - 1; };
/** nilai berputar yang melewati semua kuncinya tanpa pernah berhenti di tengah jalan. Kunci terakhir disambung ke yang pertama. */
const putaran = (u: number, K: [number, number][]) => {
  const n = K.length, q = (i: number): [number, number] => { const c = Math.floor(i / n), [a, x] = K[i - c * n]; return [a + c, x]; }, v = ((u % 1) + 1) % 1; let i = -1; while (q(i + 1)[0] <= v) i++;
  const [a, x] = q(i), [b, y] = q(i + 1), [c, w] = q(i - 1), [d, z] = q(i + 2), h = b - a, t = (v - a) / h, m0 = ((y - w) / (b - c)) * h, m1 = ((z - x) / (d - a)) * h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * x + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * y + (t3 - t2) * m1;
};
/** satu kepakan burung hantu. `u` 0 = sayap paling bawah, 0,5 = paling atas.
 *  Naik (0..0,5): pergelangan menekuk dulu, tangan terkulai, bulu merapat dan menggantung, jadi udara lolos. Di atas, tangannya melenting terbuka.
 *  Turun (0,5..1): sayap terbentang penuh dan menyapu ke depan bawah; helainya rebah ke belakang ditahan udara, ujungnya melentik ke atas. */
const kepak = (u: number, k = 1, pusat = 0, condong = 24, rebah = 0): Sayap => ({
  angkat: pusat + 13 + k * putaran(u, [[0, -47], [0.12, -31], [0.27, 14], [0.4, 42], [0.5, 49], [0.6, 37], [0.75, -4], [0.9, -40]]),
  siku: k * putaran(u, [[0, -8], [0.1, -40], [0.23, -74], [0.35, -56], [0.46, -8], [0.56, 15], [0.7, 17], [0.88, 5]]),
  sapu: k * putaran(u, [[0, -20], [0.14, -4], [0.3, 17], [0.46, 20], [0.58, 9], [0.76, -10], [0.92, -23]]),
  kipas: 1 - k * putaran(u, [[0, 0.04], [0.12, 0.24], [0.26, 0.46], [0.39, 0.2], [0.5, 0], [0.75, 0], [0.92, 0]]), condong,
  puntir: jepit(rebah + putaran(u, [[0, 33], [0.12, 20], [0.27, 10], [0.4, 16], [0.5, 28], [0.62, 40], [0.77, 45], [0.92, 40]]), 0, 88), ikut: jepit(putaran(u, [[0, 0.9], [0.14, 0.5], [0.28, 0.25], [0.42, 0.75], [0.52, 1], [0.9, 1]])),
});
const KLIP: Record<string, Gerak> = {
  // diam digerakkan Naluri, bukan klip; hitungan ini hanya untuk Actor
  idle: klip(12, 4, true, 1, () => ({ tenang: 0.92 }), 3.4),
  run: klip(10, 17, true, 2.4, (u) => ({ pitch: 38 + 4 * Math.sin((u - 0.05) * TAU), y: 0.06 * Math.cos((u - 0.07) * TAU), hp: -30, tenang: 0.7, seret: 0.95, kaki: 1, kiri: kepak(u, 0.86, 2, 6, -2), kanan: kepak(u + 0.985, 0.86, 2, 6, -2) }), 3.4),
  leap: klip(10, 20, true, 2.4, (u) => ({ pitch: 10 + 5 * Math.sin((u - 0.05) * TAU), y: 0.07 * Math.cos((u - 0.07) * TAU), hp: -10, tenang: 0.75, seret: 0.35, kaki: 0.7, nyala: 0.4, kiri: kepak(u, 1.12, 4), kanan: kepak(u + 0.98, 1.12, 4) }), 3.4),
  // ancang: merunduk dan mengatup dulu, lalu terangkat dengan sayap tinggi
  windup: klip(9, 13, false, 1.9, (u) => { const r = kunci(u, [[0, 0], [0.3, 1], [0.62, 0], [1, 0]]), k = kunci(u, [[0, 0], [0.3, 0], [0.8, 1], [1, 1]]); return { pitch: 20 * r - 20 * k, y: -0.12 * r + 0.13 * k, z: 0.05 * r - 0.16 * k, hp: -14 * r + 18 * k, kz: 0.03 * r, nyala: k, lebar: 1 + 0.05 * r, ...duaSayap({ angkat: -30 - 22 * r + 82 * k, siku: -6 - 22 * r + 34 * k, sapu: 14 + 22 * k, kipas: 0.72 - 0.3 * r + 0.28 * k, condong: 6 + 16 * r - 26 * k }), kaki: 0.5 * r - 0.35 * k, seret: 0.25 * r }; }),
  // sambaran burung hantu: cakar dulu, sayap mengerem di belakang, baru kepak menutup
  strike: klip(8, 17, false, 3.2, (u) => { const c = kunci(u, [[0, 0.2], [0.32, 1], [0.6, 0.9], [1, 0.1]]), s = kunci(u, [[0, 0], [0.34, 0], [0.62, 1], [1, 0.75]]); return { pitch: -34 * c + 40 * s, y: 0.06 + 0.06 * c, z: 0.12 * c + 0.2 * s, hp: 26 * c - 30 * s, tenang: 0.2, paruh: c, nyala: 1 - u * 0.6, ...duaSayap({ angkat: antara(58, -44, s), siku: antara(26, -26, s), sapu: antara(34, -40, s), kipas: 1, condong: antara(-26, 40, s) }), kaki: -c, seret: 0.5 * s - 0.2 * c }; }),
  // gertak khas burung hantu: badan merendah, bulu mengembang, dua sayap jadi perisai lebar sambil bergoyang
  roar: klip(16, 9, true, 1.6, (u, t) => { const g = Math.sin(t), gt = Math.sin(t * 5) * 0.5 + 0.5; return { pitch: 13, y: -0.03 + 0.025 * Math.cos(t * 2), x: 0.05 * g, roll: -9 * g, yaw: 5 * g, hp: -4, hr: 12 * g, hy: -6 * g, kz: 0.04, tenang: 0.6, paruh: gt > 0.45 ? 1 : 0.15, nyala: 0.75 + 0.25 * gt, lebar: 1.12, kiri: { angkat: 30 + 7 * g, siku: 12 + 3 * Math.sin(t * 5), sapu: -10, kipas: 1.0, condong: 16, puntir: 0, ikut: 0 }, kanan: { angkat: 30 - 7 * g, siku: 12 + 3 * Math.sin(t * 5 + 1), sapu: -10, kipas: 1.0, condong: 16, puntir: 0, ikut: 0 }, kaki: 0.15 }; }),
  // menatap: nyaris beku, hanya bulunya yang gemetar
  breath: klip(8, 12, true, 1.8, (_, t, T) => ({ pitch: 12, z: 0.06, y: 0.02 + 0.012 * Math.sin(T * 1.7), hp: -4 + 0.7 * Math.sin(T * 31), kz: 0.055, ky: -0.02, tenang: 0.5, paruh: 0, nyala: 1, lebar: 1.05 + 0.012 * Math.sin(T * 27), ...duaSayap({ angkat: -8 + 2 * Math.sin(T * 1.3) + 1.2 * Math.sin(T * 33), siku: -22, sapu: 26, kipas: 0.92, condong: -14 }), kaki: 0.6 })),
  // dekut: tenggorokan mengembang dan badan membungkuk tepat di ketukan (t = 0), lalu menarik napas
  senandung: klip(8, 12, true, 2.6, (u) => { const k = kunci(u, [[0, 1], [0.16, 0.92], [0.46, 0], [0.78, 0], [1, 1]]), n = kunci(u, [[0, 0], [0.4, 0], [0.72, 1], [0.9, 0.4], [1, 0]]); return { pitch: 24 * k - 9 * n, y: -0.02 * k + 0.05 * n, z: 0.09 * k - 0.04 * n, hp: -20 * k + 12 * n, kz: 0.05 * k, tenang: 0.15, paruh: k > 0.3 ? 1 : 0, pejam: 0.62 * k, nyala: k, lebar: 1 + 0.13 * k - 0.03 * n, seret: -0.35 * k, ...duaSayap({ angkat: -36 + 26 * k + 5 * n, siku: -8 + 14 * k, kipas: 0.52 + 0.4 * k, condong: 16 - 22 * k, sapu: 12 + 12 * k }) }; }),
  hurt: klip(6, 11, false, 2.6, (u) => { const k = kunci(u, [[0, 1], [0.3, 0.9], [1, 0]]); return { pitch: -34 * k, z: -0.18 * k, y: 0.05 * k, roll: 10 * k, yaw: 12 * k, hp: 26 * k, hr: -22 * k, hy: -14 * k, tenang: 0, pejam: u < 0.72 ? 1 : 0, paruh: k > 0.4 ? 1 : 0, lebar: 1 + 0.12 * k, kiri: { ...JUBAH, angkat: antara(-30, 40, k), siku: 26 * k, kipas: 0.95 }, kanan: { ...JUBAH, angkat: antara(-30, 6, k), siku: -26 * k, kipas: 0.9 }, seret: -0.5 * k, kaki: -0.5 * k }; }),
  // jatuh: limbung, satu kepakan yang gagal, lalu terkulai
  faint: klip(9, 8, false, 1.3, (u) => { const k = kunci(u, [[0, 0], [0.25, 0.1], [0.75, 1], [1, 1]]), g = kunci(u, [[0, 0], [0.2, 1], [0.45, 0], [1, 0]]); return { y: -0.52 * k + 0.05 * g, pitch: 28 * k - 16 * g, roll: 9 * k - 12 * g, hp: 26 * k, hr: 14 * k + 16 * g, tenang: 0, pejam: k > 0.35 ? 1 : 0.4 * g, ...duaSayap({ angkat: antara(-30, -20, k) + 40 * g, siku: -34 * k + 20 * g, sapu: antara(14, 4, k), kipas: antara(0.72, 0.86, k), condong: antara(6, 40, k) }, { angkat: antara(-30, -14, k) + 14 * g }), kaki: k, seret: 0.55 * k }; }),
};
export type NamaKlip = keyof typeof KLIP;

/** Naluri burung hantu yang terbang di tempat. Tidak ada klip yang berulang:
 *  - kepakan mendorong badan naik, gaya berat menariknya turun; makin rendah makin kuat ia mengepak, kalau sudah tinggi ia meluncur sebentar.
 *  - badan hanyut pelan dan miring ke arah hanyutnya, sayap kiri dan kanan membetulkan keseimbangan.
 *  - kepala tetap di tempat walau badannya naik turun; menoleh dengan sentakan cepat lalu diam, memiring, kadang menoleh sampai ke belakang. */
class Naluri {
  private t = 0; private r = Math.random() * 1000; private y = 0; private vy = 0; private fase = 0.5; private laju = 1.2; private kuat = 0.85;
  /** cara terbang sekarang: mengepak, meluncur, atau mengerem dengan kepakan pendek. */ private cara = { jenis: "kepak", sampai: 2.2, k: 0, rem: 0 };
  private p = { jenis: "lurus", y: 0, p: 0, r: 0, mulai: 0, sampai: 1.1, sisi: 1 }; private lalu = ""; private kirap = { mulai: -9, lagi: 6 };
  /** diisi saat kepala menyentak jauh: burung berkedip sambil menoleh. */ kedip = false;
  private a(x: number, y: number) { return antara(x, y, Math.random()); }
  /** langsung melakukan satu perilaku; dipakai untuk uji. */
  coba(jenis: string, sisi = 1) { if (jenis === "kirap") this.kirap = { mulai: this.t, lagi: this.t + 9 }; else if (["kepak", "luncur", "rem"].includes(jenis)) { this.cara.jenis = jenis; this.cara.sampai = this.t + { kepak: 3, luncur: 1.5, rem: 1.2 }[jenis]!; } else this.pandang(jenis, sisi); }
  private pandang(jenis: string, sisi: number) {
    const a = this.a, T = this.t, dulu = this.p.y, q: Record<string, [number, number, number, number]> = { lurus: [a(-12, 12), a(-4, 5), a(-4, 4), a(1.3, 3.1)], sisi: [sisi * a(38, 82), a(-8, 8), a(-6, 6), a(0.8, 2.1)], belakang: [sisi * a(128, 160), a(-2, 6), sisi * a(-8, 8), a(1.0, 1.9)], miring: [a(-16, 16), a(-2, 7), sisi * a(22, 36), a(0.9, 1.7)], bawah: [sisi * a(6, 40), a(18, 27), a(-6, 6), a(0.7, 1.4)] };
    const [y, p, r, d] = q[jenis]; this.p = { jenis, y, p, r, mulai: T, sampai: T + d, sisi }; this.lalu = jenis; if (Math.abs(y - dulu) > 48 && Math.random() < 0.7) this.kedip = true;
  }
  isi(q: PoseBeluhima, dt: number) {
    const a = this.a, T = (this.t += dt), d = this.r, C = this.cara;
    // --- cara terbang ---
    if (T > C.sampai || (C.jenis === "luncur" && this.y < -0.11)) {
      const x = Math.random(); if (C.jenis !== "kepak") { C.jenis = "kepak"; C.sampai = T + a(1.8, 4.2); } else if (x < 0.62 && this.y > -0.02) { C.jenis = "luncur"; C.sampai = T + a(0.8, 1.5); } else if (x < 0.8) { C.jenis = "rem"; C.sampai = T + a(0.8, 1.3); } else C.sampai = T + a(0.8, 2);
    }
    const luncur = C.jenis === "luncur", rem = C.jenis === "rem"; C.k += ((luncur ? 1 : 0) - C.k) * (1 - Math.exp(-dt * (luncur ? 5 : 8))); C.rem += ((rem ? 1 : 0) - C.rem) * (1 - Math.exp(-dt * 5));
    this.laju += ((rem ? 2.35 : 1.62 + 0.18 * usik(T * 0.5 + d) - this.y * 1.8) - this.laju) * (1 - Math.exp(-dt * 4)); this.kuat += (jepit((rem ? 0.7 : 0.92) - this.y * 1.8 + 0.1 * usik(T * 0.7 + d + 9), 0.55, 1.15) - this.kuat) * (1 - Math.exp(-dt * 5));
    // meluncur dimulai dari sayap yang baru selesai menekan
    if (!(luncur && C.k > 0.5 && this.fase > 0.02 && this.fase < 0.3)) this.fase = (this.fase + dt * this.laju) % 1;
    const u = this.fase, k = this.kuat, L = C.k, R = C.rem;
    // naik turunnya badan: tiap tekanan sayap mengangkat, tiap ayunan naik membuatnya turun lagi
    this.vy += (0.74 * k * (1 - L) + 0.4 * L - 0.72 - this.y * 3.2 - this.vy * 2.0) * dt; this.y += this.vy * dt; const ayun = k * (1 - L) * (1 - 0.35 * R), bob = 0.052 * ayun * Math.cos((u - 0.07) * TAU), angguk = 4.5 * ayun * Math.sin((u - 0.05) * TAU);
    // --- hanyut ---
    const jalan = (t: number): V3 => [0.13 * usik(t * 0.21 + d), 0, 0.07 * usik(t * 0.17 + d + 40)], h0 = jalan(T), h1 = jalan(T + 0.12), vx = (h1[0] - h0[0]) / 0.12, vz = (h1[2] - h0[2]) / 0.12;
    q.x = h0[0]; q.y = this.y + 0.03 + bob; q.z = h0[2] - 0.03 * R; q.roll = -vx * 95 + 3 * usik(T * 0.6 + d + 120) * (0.5 + L); q.yaw = vx * 50 + 4 * usik(T * 0.23 + d + 80); q.pitch = 11 + vz * 70 - this.vy * 30 - 20 * R + 5 * L + angguk + 2 * usik(T * 0.31 + d + 160);
    q.seret = 0.14 + 0.16 * L - 0.2 * R; q.kaki = 0.34 - 0.5 * R + 0.1 * usik(T * 0.27 + d + 200); q.lebar = 1 + 0.012 * Math.sin(T * 2.6);
    // --- sayap ---
    const sayap = (s: number): Sayap => { const f = kepak(u + (s > 0 ? 0 : 0.988), k * (1 + 0.05 * s * usik(T * 0.8 + d)), 5 * R, 24 + 16 * R, -12 * R), n = (w: number, c: number) => usik(T * w + d + c + s * 50), imbang = s * q.roll * 0.45; f.sapu -= 8 * R; f.angkat += imbang;
      const l: Sayap = { angkat: 13 + imbang + 3 * n(0.9, 1), siku: -9 + 2.4 * n(1.3, 7), sapu: -2 + 3 * n(0.7, 13), kipas: 0.98, condong: 14, puntir: 37 + s * q.roll * 0.4 + 3 * n(1.1, 23), ikut: 1 }; return Object.fromEntries(NS.map((x) => [x, antara(f[x], l[x], L)])) as unknown as Sayap; };
    q.kiri = sayap(1); q.kanan = sayap(-1);
    // --- pandangan ---
    const p = this.p; if (T > p.sampai) { const s = Math.random() < 0.5 ? -1 : 1, x = Math.random(), j = p.jenis === "belakang" ? "lurus" : x < 0.42 ? "lurus" : x < 0.66 ? "sisi" : x < 0.82 ? "miring" : x < 0.91 ? "bawah" : "belakang"; this.pandang(j === this.lalu && j !== "sisi" ? "lurus" : j, j === "sisi" && p.jenis === "sisi" ? -p.sisi : s); }
    q.hy = this.p.y + 1.4 * usik(T * 0.9 + d); q.hp = this.p.p + 1.2 * usik(T * 0.8 + d + 30); q.hr = this.p.r + 1.2 * usik(T * 0.5 + d + 60);
    // --- mengibas bulu di udara ---
    const K = this.kirap; if (T > K.lagi) { K.mulai = T; K.lagi = T + a(7, 14); } const w = (T - K.mulai) / 0.95;
    if (w < 1) { const e = kunci(w, [[0, 0], [0.24, 1], [0.7, 0.9], [1, 0]]), g = kunci(w, [[0, 0], [0.18, 0], [0.34, 1], [0.6, 0.8], [0.8, 0]]), z = Math.sin(T * 58); q.lebar += 0.13 * e; q.yaw += 9 * z * g; q.roll += 4 * Math.sin(T * 58 + 1.2) * g; q.hy -= 22 * Math.sin(T * 58 - 0.9) * g; q.hr += 9 * z * g; q.hp += 7 * e; q.pejam = 0.85 * e; q.tenang = 0.3; }
    return q;
  }
}

/* ---------- badan bertulang ---------- */
const enum Tl { model, badan, kepala, pahaL, pahaR, rahang, N }
/** letak sendi saat diam. */
const PUSAT: V3 = [0, 1.16, 0], KEPALA: V3 = [0, 1.77, 0.06], RK: V3 = [0.4, 0.38, 0.37], BAHU: V3 = [0.25, 1.4, -0.03];
const TANDUK: [V3[], number[]][] = [
  [[[0.035, 0.03, 0.372], [0.13, 0.15, 0.352], [0.245, 0.25, 0.265], [0.375, 0.345, 0.15], [0.45, 0.47, 0.08], [0.455, 0.61, 0.045], [0.36, 0.77, 0.03]], [0.012, 0.036, 0.052, 0.056, 0.053, 0.046, 0.002]],
  [[[0.225, 0.24, 0.27], [0.215, 0.33, 0.235], [0.255, 0.45, 0.2]], [0.03, 0.036, 0.002]],
  [[[0.31, 0.29, 0.2], [0.44, 0.275, 0.14], [0.57, 0.325, 0.1]], [0.036, 0.034, 0.002]],
  [[[0.43, 0.42, 0.1], [0.535, 0.48, 0.07], [0.6, 0.61, 0.05]], [0.04, 0.036, 0.002]],
  [[[0.455, 0.52, 0.065], [0.385, 0.57, 0.09], [0.335, 0.66, 0.1]], [0.036, 0.03, 0.002]],
];
/** titik-titik tersebar rata di elips. */
function sebar(n: number, f: (q: V3, i: number) => void) { for (let i = 0; i < n; i++) { const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), a = i * 2.399963 + acak(i) * 0.5; f([Math.sin(a) * r, y, Math.cos(a) * r], i); } }
const turun = (n: V3): V3 => satuan(jumlah([0, -1, 0], n, n[1]));
function badanDiam() {
  const j = new Jaring(), sinar = (i: number) => (acak(i * 3.7) > 0.9 ? 1.7 : (acak(i * 1.9) - 0.5) * 1.3);
  const selimut = (c: V3, r: V3, n: number, bahan: number, bagian: number, tulang: number, panjang: number, lebar: number, pilih: (q: V3) => boolean, angkat = 0.16) => sebar(n, (q, i) => { if (!pilih(q)) return; const nn = satuan([q[0] / r[0], q[1] / r[1], q[2] / r[2]]), a: V3 = [c[0] + q[0] * r[0], c[1] + q[1] * r[1], c[2] + q[2] * r[2]]; j.jumput(a, turun(nn), nn, panjang * (0.75 + 0.5 * acak(i * 7.3)), lebar, { bahan, bagian, geser: sinar(i + bagian * 91), pola: POLA.bulu }, tulang, angkat); });
  // badan telur, punggungnya berumbai di bawah
  const rb: V3 = [0.31, 0.4, 0.28]; j.elips(PUSAT, rb, { bahan: B.bulu, bagian: 1 }, Tl.badan); selimut(PUSAT, rb, 420, B.bulu, 1, Tl.badan, 0.13, 0.062, (q) => q[1] < 0.75 && !(q[2] > 0.3 && Math.abs(q[0]) < 0.8 && q[1] > -0.45), 0.17);
  for (let i = 0; i < 17; i++) { const a = antara(-2.0, 2.0, i / 16) + Math.PI, n: V3 = [Math.sin(a), 0.05, Math.cos(a)]; j.jumput([Math.sin(a) * 0.25, 0.9, Math.cos(a) * 0.235], [n[0] * 0.12, -1, n[2] * 0.12], satuan(n), 0.17 + 0.09 * Math.cos((a - Math.PI) * 0.6) + 0.07 * acak(i), 0.1, { bahan: B.bulu, bagian: 1, geser: -0.2 + sinar(i) * 0.6, pola: POLA.bulu }, Tl.badan, 0.08); }
  // dada hati
  const cd: V3 = [0, 1.145, 0.1], rd: V3 = [0.25, 0.235, 0.232]; j.elips(cd, rd, { bahan: B.putih, bagian: 3, geser: 1.2 }, Tl.badan, 20, 12);
  selimut(cd, rd, 150, B.putih, 3, Tl.badan, 0.15, 0.056, (q) => q[2] > 0.1 && q[1] < 0.55, 0.14);
  for (let i = -3; i <= 3; i++) j.jumput([i * 0.062, 1.05 + Math.abs(i) * 0.034, 0.315 - Math.abs(i) * 0.02], [i * -0.06, -1, -0.1], satuan([i * 0.16, -0.1, 1]), 0.18 - Math.abs(i) * 0.02, 0.09, { bahan: B.putih, bagian: 3, geser: 0.7 - Math.abs(i) * 0.2, pola: POLA.bulu }, Tl.badan, 0.02);
  // paha menyatu dengan bulu perut, hanya cakarnya yang bergaris
  sisi.forEach((d) => { const t = d > 0 ? Tl.pahaL : Tl.pahaR, b = d > 0 ? 4 : 5, c: V3 = [0.14 * d, 0.83, 0.1], r: V3 = [0.1, 0.13, 0.105]; j.elips(c, r, { bahan: B.bulu, bagian: 1, geser: 0.3 }, t, 16, 10); selimut(c, r, 80, B.bulu, 1, t, 0.13, 0.06, (q) => q[1] < 0.5, 0.1); for (const x of [-0.042, 0, 0.042]) j.kristal([[c[0] + x * 0.6, 0.705, 0.125], [c[0] + x, 0.63, 0.165], [c[0] + x * 1.25, 0.56, 0.135]], [0.024, 0.023, 0.002], { bahan: B.paruh, bagian: b, geser: 0.6 }, t, 4); });
  // kerah: dua baris jumbai dari dagu melingkar ke tengkuk
  j.elips([0, 1.46, -0.025], [0.345, 0.15, 0.325], { bahan: B.kerah, bagian: 6, geser: -0.7 }, Tl.badan, 24, 10);
  for (let baris = 0; baris < 3; baris++) { const n = 17; for (let i = 0; i < n; i++) for (const d of sisi) { const u = (i + baris * 0.33) / n, a = d * u * Math.PI, depan = Math.cos(a), y = [1.39, 1.45, 1.51][baris] - 0.06 * Math.max(0, depan) ** 3 + 0.05 * Math.max(0, -depan), q = [0.335, 0.355, 0.34][baris], p: V3 = [Math.sin(a) * q, y, Math.cos(a) * (q - 0.01) - 0.015 - 0.02 * Math.max(0, -depan)], nn = satuan([Math.sin(a), [-0.25, 0.1, 0.45][baris], Math.cos(a)]), putar: V3 = [Math.cos(a) * d, 0, -Math.sin(a) * d]; const arah = satuan([putar[0] * 0.62 + nn[0] * 0.3, [-0.85, -0.3, 0.3][baris] + (depan > 0.8 ? -0.35 : 0), putar[2] * 0.62 + nn[2] * 0.3]); j.jumput(p, arah, nn, [0.2, 0.2, 0.17][baris] * (0.85 + 0.3 * acak(i + baris * 31)) * (1 - 0.5 * Math.max(0, depan) ** 2), 0.1, { bahan: B.kerah, bagian: 6, geser: sinar(i * 3 + baris * 17 + d) + [-0.6, 0, 0.5][baris], pola: POLA.bulu }, Tl.badan, 0.3); } }
  // kepala: muka dan matanya dilukis di permukaan
  j.elips([0, 0, 0], RK, { bahan: B.bulu, bagian: 7, geser: 0.1, pola: POLA.kepala }, Tl.kepala, 40, 28);
  selimut([0, 0, 0], RK, 330, B.bulu, 7, Tl.kepala, 0.1, 0.05, (q) => q[2] < 0.12 || q[1] > 0.62 + Math.abs(q[0]) * 0.2, 0.09);
  // rumbai kecil di tepi muka
  for (const d of sisi) for (let i = 0; i < 9; i++) { const a = antara(0.95, -0.75, i / 8), q: V3 = satuan([d * Math.cos(a) * 0.93, Math.sin(a), 0.3]); j.jumput([q[0] * RK[0], q[1] * RK[1], q[2] * RK[2]], [d * 0.25, -0.8, -0.4], q, 0.07, 0.05, { bahan: i % 3 ? B.bulu : B.kerah, bagian: 7, geser: sinar(i + d), pola: POLA.bulu }, Tl.kepala, 0.08); }
  // paruh
  j.kristal([[0, -0.055, 0.33], [0, -0.115, 0.4], [0, -0.19, 0.405], [0, -0.265, 0.37]], [0.02, 0.05, 0.044, 0.002], { bahan: B.paruh, bagian: 8, geser: 0.4 }, Tl.kepala, 6); j.kristal([[0, -0.17, 0.33], [0, -0.215, 0.375], [0, -0.25, 0.36]], [0.03, 0.03, 0.002], { bahan: B.paruh, bagian: 8, geser: -1 }, Tl.rahang, 5);
  for (const d of sisi) TANDUK.forEach(([P, R], i) => j.kristal(P.map(([x, y, z]): V3 => [(x + Math.max(0, x - 0.1) * 0.24) * d, y, z + Math.max(0, x - 0.2) * 0.12]), R, { bahan: B.es, bagian: 9 + (i ? 1 : 0), pola: POLA.es }, Tl.kepala, 5));
  return j.geometri();
}

/* ---------- sayap, ekor, asap ---------- */
const UTAMA = 11, DALAM = 3, TUTUP = 7, BAHU_N = 6;
interface Rol { d: 1 | -1; jenis: "utama" | "besar" | "kecil" | "pundak"; i: number; muka: 1 | -1; id: number }
function lembaran() {
  const L = new Lembaran(), S: Rol[] = [];
  for (const d of sisi) { const o = d > 0 ? 20 : 60;
    for (let i = 0; i < UTAMA; i++) S.push({ d, jenis: "utama", i, muka: 1, id: L.bulu({ bahan: B.helai, bagian: o + i, pola: i < DALAM ? POLA.dalam : POLA.utama }) });
    for (const muka of sisi) { const q = o + 12 + (muka > 0 ? 0 : 12);
      for (let i = 0; i < TUTUP; i++) S.push({ d, jenis: "besar", i, muka, id: L.bulu({ bahan: B.gelap, bagian: q + (i % 4), geser: (acak(i + 5) - 0.5) * 0.8, pola: POLA.tutup }) });
      for (let i = 0; i < BAHU_N; i++) S.push({ d, jenis: "kecil", i, muka, id: L.bulu({ bahan: B.kerah, bagian: q + 4 + (i % 3), geser: (acak(i + 9) - 0.5) * 1.1, pola: POLA.tutup }) });
      for (let i = 0; i < 5; i++) S.push({ d, jenis: "pundak", i, muka, id: L.bulu({ bahan: B.kerah, bagian: q + 7 + (i % 2), geser: 0.4 + (acak(i + 2) - 0.5), pola: POLA.tutup }) }); } }
  const pita = sisi.map((d) => L.pita({ bahan: B.bulu, bagian: d > 0 ? 110 : 111, pola: POLA.pita }, 16));
  const ekor = EKOR.map((_, i) => L.pita({ bahan: B.roh, bagian: 112 + i, pola: POLA.roh }, 16));
  const asap = sisi.flatMap((d) => [0, 1, 2].map((i) => ({ d, i, id: L.pita({ bahan: B.roh, bagian: 124 + i + (d > 0 ? 3 : 0), pola: POLA.roh }, 10) })));
  const api = sisi.flatMap((d) => [0, 1].map((i) => ({ d, i, id: L.pita({ bahan: B.es, bagian: 132 + i, pola: POLA.api }, 8) })));
  const serpih = Array.from({ length: 5 }, (_, i) => L.bulu({ bahan: B.es, bagian: 136 + i, geser: 1, pola: POLA.es }));
  return { L, S, pita, ekor, asap, api, serpih, geo: L.jadi() };
}
/** helai ekor: [letak samping, dalam, ujung samping, ujung bawah, setengah lebar, lengkung]. Rumbai lebar dulu, lalu helai asap panjang. */
const LAYANG = 0.17, EKOR: [number, number, number, number, number, number][] = [[0.02, -0.05, 0.16, -0.16, 0.085, 0.34], [-0.13, -0.07, -0.26, 0.16, 0.09, -0.12], [0.14, -0.07, 0.27, 0.24, 0.085, 0.1], [-0.05, -0.1, -0.12, 0.0, 0.085, -0.26], [-0.1, 0.05, -0.13, 0.36, 0.12, 0.05], [0.1, 0.05, 0.14, 0.42, 0.12, -0.05], [0, 0.07, -0.02, 0.24, 0.13, -0.08], [0, -0.14, 0.03, 0.26, 0.15, 0.06]];

export class Pegas { x = 0; private v = 0; constructor(private f: number, private c: number) {} ke(t: number, dt: number, kali = 1) { if (dt >= 0.5) { this.x = t; this.v = 0; return t; } const w = 6.283 * this.f * kali, n = Math.max(1, Math.ceil(dt * 240)), h = dt / n; for (let i = 0; i < n; i++) { this.v += ((t - this.x) * w * w - 2 * this.c * w * this.v) * h; this.x += this.v * h; } return this.x; } }
/** tiap bagian badan mengejar kunci geraknya dengan pegas sendiri: badan berat dan lambat, kepala menyentak, ujung sayap lentur. [kecepatan, redaman] */
const LENTUR: Record<string, [number, number]> = { x: [2, 0.8], y: [3, 0.72], z: [2.2, 0.72], yaw: [2.6, 0.55], pitch: [2.4, 0.58], roll: [2.4, 0.52], hp: [4.4, 0.68], hy: [3.9, 0.74], hr: [3.7, 0.66], kx: [4.6, 0.72], ky: [4.6, 0.72], kz: [3.6, 0.72], tenang: [2, 1], lebar: [3.6, 0.42], kaki: [2.6, 0.5], seret: [1.8, 0.55] }, LENTUR_SAYAP: Record<keyof Sayap, [number, number]> = { angkat: [3.1, 0.52], siku: [2.7, 0.46], sapu: [2.7, 0.55], kipas: [2.9, 0.62], condong: [2.8, 0.5], puntir: [3, 0.6], ikut: [3, 0.8] };
const NS = Object.keys(LENTUR_SAYAP) as (keyof Sayap)[];

export class Beluhima extends Satwa {
  private lembar: ReturnType<typeof lembaran>; private kini: PoseBeluhima = { ...DASAR }; private klip = ""; naluri = new Naluri();
  private pegas = Object.fromEntries(Object.entries(LENTUR).map(([n, [f, c]]) => { const p = new Pegas(f, c); p.x = DASAR[n as "x"]; return [n, p]; })) as Record<string, Pegas>;
  private lengan = sisi.map((d) => Object.fromEntries(NS.map((n) => { const [f, c] = LENTUR_SAYAP[n], p = new Pegas(f * (d > 0 ? 1.04 : 0.96), c); p.x = JUBAH[n]; return [n, p]; })) as Record<keyof Sayap, Pegas>);
  /** sikap sayap beberapa saat terakhir: bulu ujung mengikuti yang di pangkal. */ private jejak: { t: number; s: Sayap[] }[] = [];
  private angin = { x: new Pegas(1.3, 0.42), y: new Pegas(1.4, 0.36), z: new Pegas(1.3, 0.42) }; private letak?: THREE.Vector3; private api = 1; private hadap = 0; private kejap = { mulai: -9, jenis: 0, dulu: false };
  constructor(r: THREE.WebGLRenderer) {
    const l = lembaran(); super(r, { w: 256, h: 232, ox: 128, oy: 204, ppu: 64, besar: 1 }, Object.values(BAHAN), Tl.N, CAT, [badanDiam(), l.geo], Object.fromEntries(Object.entries(KLIP).map(([n, { count, fps, loop }]) => [n, { count, fps, loop }]))); this.lembar = l;
  }
  /** lihat `Satwa.cetakan`. */
  relief(yaw: number, pitch: number, kali: number) { this.api = 0; this.bangun([0, 0, 0]); this.api = 1; return this.cetakan(yaw, pitch, kali, Object.values(BAHAN), CAT); }
  /** kelopak mata kiri dan kanan sekarang: turun cepat, tertahan, naik pelan. */
  private kelopak(kedip: boolean, dasar: number): [number, number] {
    const K = this.kejap, x = Math.random(); if ((kedip && !K.dulu) || this.naluri.kedip) { K.mulai = this.T; K.jenis = this.klip !== "idle" || this.naluri.kedip ? 0 : x < 0.62 ? 0 : x < 0.8 ? 3 : x < 0.9 ? 1 : 2; } K.dulu = kedip; this.naluri.kedip = false;
    const t = this.T - K.mulai, [a, b, c] = K.jenis === 3 ? [0.34, 0.75, 0.42] : K.jenis ? [0.1, 0.22, 0.2] : [0.08, 0.05, 0.17], q = t < a ? halus(t / a) : t < a + b ? 1 : t < a + b + c ? 1 - halus((t - a - b) / c) : 0, k = q * (K.jenis === 3 ? 0.78 : 1);
    return [Math.max(dasar, K.jenis === 2 ? k * 0.12 : k), Math.max(dasar, K.jenis === 1 ? k * 0.12 : k)];
  }
  pose(nama: string, t: number, dt: number, kedip = false, pos?: THREE.Vector3, hadap = 0) {
    const K = KLIP[nama] ?? KLIP.idle; this.klip = nama; this.T += dt; const q: PoseBeluhima = { ...DASAR, ...K.f(t, t * TAU, this.T) }; if (K === KLIP.idle) this.naluri.isi(q, dt);
    const o = { ...q }, g = K.kaku, lama = this.kini; for (const n in LENTUR) o[n as "x"] = this.pegas[n].ke(q[n as "x"], dt, g); const S = this.lengan.map((l, i) => { const s = i ? q.kiri : q.kanan; return Object.fromEntries(NS.map((n) => [n, l[n].ke(s[n], dt, K.sayap ?? g)])) as unknown as Sayap; }); o.kanan = S[0]; o.kiri = S[1];
    if (dt >= 0.5) this.jejak = []; this.jejak.unshift({ t: this.T, s: S }); while (this.jejak.length > 2 && this.jejak[this.jejak.length - 1].t < this.T - 0.3) this.jejak.pop();
    [o.pejam, this.pejamKanan] = this.kelopak(kedip, q.pejam); this.kini = o;
    // angin dari gerak badan, di dunia maupun di dalam posenya sendiri: ekor, pita, dan asap tertinggal
    const v: V3 = [0, 0, 0]; let belok = 0; if (dt > 0 && dt < 0.2) { v[0] = (o.x - lama.x) / dt; v[1] = (o.y - lama.y) / dt; v[2] = (o.z - lama.z) / dt; belok = ((o.yaw - lama.yaw) * RAD) / dt; }
    if (pos && this.letak && dt > 0 && dt < 0.2 && pos.distanceTo(this.letak) < 2.5) { const x = (pos.x - this.letak.x) / dt, z = (pos.z - this.letak.z) / dt, c = Math.cos(hadap), s = Math.sin(hadap); v[0] += c * x - s * z; v[2] += s * x + c * z; v[1] += (pos.y - this.letak.y) / dt; belok += Math.atan2(Math.sin(hadap - this.hadap), Math.cos(hadap - this.hadap)) / dt; }
    if (pos) (this.letak ??= new THREE.Vector3()).copy(pos); this.hadap = hadap; const A = this.angin, j = (x: number, k = 0.055) => jepit(x * -k, -0.62, 0.62); this.bangun([A.x.ke(j(v[0]) - jepit(belok * 0.06, -0.34, 0.34), dt), A.y.ke(j(v[1], 0.09), dt), A.z.ke(j(v[2]), dt)]);
  }
  private pejamKanan = 0;
  /** sikap sayap `lalu` detik yang lalu. */
  private dulu(i: number, lalu: number): Sayap { const J = this.jejak, T = this.T - lalu; if (!J.length) return i ? this.kini.kiri : this.kini.kanan; let k = 0; while (k < J.length - 2 && J[k + 1].t > T) k++; const a = J[k], b = J[Math.min(J.length - 1, k + 1)], f = a.t > b.t ? jepit((a.t - T) / (a.t - b.t)) : 0; return Object.fromEntries(NS.map((n) => [n, antara(a.s[i][n], b.s[i][n], f)])) as unknown as Sayap; }
  private bangun(w: V3) {
    const p = this.kini, T = this.T, { tulang, angka } = this.R, M = tulang[Tl.badan], q = new THREE.Matrix4(), e = new THREE.Euler();
    const putar = (o: THREE.Matrix4, dari: THREE.Matrix4, c: V3, x: number, y: number, z: number, g: V3 = [0, 0, 0], s = 1) => o.copy(dari).multiply(q.makeTranslation(c[0] + g[0], c[1] + g[1], c[2] + g[2])).multiply(q.makeRotationFromEuler(e.set(x * RAD, y * RAD, z * RAD, "YXZ"))).multiply(q.makeScale(s, 1, s)).multiply(q.makeTranslation(-c[0], -c[1], -c[2]));
    tulang[0].identity(); putar(M, tulang[0], [0, 1.1, 0], p.pitch, p.yaw, p.roll, [p.x, p.y + LAYANG, p.z], p.lebar);
    // kepala: putaran dan goyangan badan dilawan sebesar `tenang`, jadi matanya tetap di tempat
    const qb = new THREE.Quaternion().setFromEuler(e.set(p.pitch * RAD, p.yaw * RAD, p.roll * RAD, "YXZ")).invert(), lawan = new THREE.Quaternion().slerp(qb, p.tenang), arah = lawan.multiply(new THREE.Quaternion().setFromEuler(e.set(p.hp * RAD, p.hy * RAD, p.hr * RAD, "YXZ"))), n0 = p.tenang * 0.8, cap = (x: number) => jepit(x, -0.075, 0.075);
    const kepala = tulang[Tl.kepala], ik = 1 / (1 + (p.lebar - 1) * 0.6); kepala.copy(M).multiply(q.makeTranslation(cap(p.kx - p.x * n0), 1.46 + cap(p.ky - p.y * n0), cap(p.kz - p.z * n0))).multiply(q.makeRotationFromQuaternion(arah)).multiply(q.makeScale(ik, 1, ik)).multiply(q.makeTranslation(0, KEPALA[1] - 1.46, KEPALA[2])); putar(tulang[Tl.rahang], kepala, [0, -0.17, 0.3], p.paruh * 24, 0, 0);
    // kaki: terlipat ke belakang, atau cakarnya terulur ke depan
    const ulur = Math.max(0, -p.kaki); for (const d of sisi) { const m = tulang[d > 0 ? Tl.pahaL : Tl.pahaR]; m.copy(M).multiply(q.makeTranslation(0.135 * d, 0.9 - 0.02 * ulur, 0.08 + 0.1 * ulur)).multiply(q.makeRotationFromEuler(e.set((p.kaki > 0 ? p.kaki * 52 : p.kaki * 74) * RAD, 0, d * ulur * 9 * RAD, "YXZ"))).multiply(q.makeScale(1 + 0.12 * ulur, 1 + 0.6 * ulur, 1 + 0.12 * ulur)).multiply(q.makeTranslation(-0.135 * d, -0.9, -0.08)); }
    angka.set(p.pejam, p.nyala, this.pejamKanan, 0);
    const m = M.elements, B3 = (a: V3): V3 => [m[0] * a[0] + m[4] * a[1] + m[8] * a[2] + m[12], m[1] * a[0] + m[5] * a[1] + m[9] * a[2] + m[13], m[2] * a[0] + m[6] * a[1] + m[10] * a[2] + m[14]], N3 = (a: V3): V3 => satuan([m[0] * a[0] + m[4] * a[1] + m[8] * a[2], m[1] * a[0] + m[5] * a[1] + m[9] * a[2], m[2] * a[0] + m[6] * a[1] + m[10] * a[2]]);
    const { L, S, pita, ekor, asap, api, serpih } = this.lembar, ujungDalam: Record<string, V3> = {};
    // sayap: titik lengan di bidangnya sendiri, lalu bulu mengipas dari sana. Makin ke ujung makin terlambat, jadi kepakannya merambat
    const TUNDA = 4, bidang = sisi.map((d, i) => Array.from({ length: TUNDA + 1 }, (_, h) => {
      const s = this.dulu(i, (h / TUNDA) * 0.06), a1 = s.angkat * RAD, a2 = (s.angkat + s.siku) * RAD, sw = s.sapu * RAD, cd = s.condong * RAD, x0: V3 = [d * Math.cos(sw), 0, -Math.sin(sw)], nz: V3 = [d * Math.sin(sw), 0, Math.cos(sw)], y0: V3 = [nz[0] * -Math.sin(cd), Math.cos(cd), nz[2] * -Math.sin(cd)], n0 = satuan([nz[0] * Math.cos(cd), Math.sin(cd), nz[2] * Math.cos(cd)]);
      const E = [Math.cos(a1) * 0.29, Math.sin(a1) * 0.29], W = [E[0] + Math.cos(a2) * 0.3, E[1] + Math.sin(a2) * 0.3];
      // seluruh bidang berputar pada garis bahu ke pergelangan: helainya rebah ke belakang, muka sayapnya menghadap ke bawah
      const am = Math.atan2(W[1], W[0]), pt = s.puntir * RAD, ca = Math.cos(am), sa = Math.sin(am), A = jumlah(jumlah([0, 0, 0], x0, ca), y0, sa), P0 = jumlah(jumlah([0, 0, 0], x0, sa), y0, -ca), P1 = jumlah(jumlah([0, 0, 0], P0, Math.cos(pt)), n0, -Math.sin(pt)), n = satuan(jumlah(jumlah([0, 0, 0], n0, Math.cos(pt)), P0, Math.sin(pt))), ex = jumlah(jumlah([0, 0, 0], A, ca), P1, sa), ey = jumlah(jumlah([0, 0, 0], A, sa), P1, -ca);
      const lengan = (u: number) => (u < 0.5 ? [E[0] * u * 2, E[1] * u * 2] : [antara(E[0], W[0], u * 2 - 1), antara(E[1], W[1], u * 2 - 1)]), dunia = (x: number, y: number, z: number): V3 => jumlah(jumlah(jumlah([BAHU[0] * d, BAHU[1], BAHU[2]], ex, x), ey, y), n, z), arah = (a: number): V3 => satuan(jumlah(jumlah([0, 0, 0], ex, Math.cos(a)), ey, Math.sin(a)));
      // helai melentik melawan arah gerak sayapnya
      const lalu = this.dulu(i, (h / TUNDA) * 0.06 + 0.03), beban = jepit((s.angkat - lalu.angkat + 0.5 * (s.siku - lalu.siku)) / 15, -1, 1) * Math.sin(pt);
      return { s, lengan, dunia, arah, n, a1, a2, beban };
    }));
    for (const r of S) {
      const D = bidang[r.d > 0 ? 1 : 0], banyak = r.jenis === "utama" ? UTAMA : r.jenis === "besar" ? TUTUP : r.jenis === "kecil" ? BAHU_N : 5, u = r.i / (banyak - 1), b0 = D[0], b = D[Math.round(u * TUNDA * (r.jenis === "utama" ? 1 : 0.7))], { s } = b, tertinggal = jepit((b.a2 - b0.a2) * 0.5, -0.4, 0.4), luar = b.a2 / RAD - 4, dalam = antara(antara(-98, -88 + s.angkat * 0.42, s.kipas), b.a1 / RAD - 101, s.ikut), sudut = antara(dalam, antara(antara(-62, b.a2 / RAD - 68, s.ikut), luar, jepit(s.kipas * 1.35)), u ** (r.jenis === "utama" ? 0.92 : 0.8)) * RAD, getar = (Math.sin(T * 1.9 + u * 3 + r.d) + usik(T * 1.3 + r.i * 7 + r.d * 40)) * 0.009;
      const [x, y] = b0.lengan(antara(0.03, r.jenis === "pundak" ? 0.55 : r.jenis === "kecil" ? 0.86 : 0.97, u)); let panjang: number, lebar: number, lapis: number, runcing = 0.62, lentik = 0.05, cekung = 0;
      if (r.jenis === "utama") { panjang = [0.42, 0.5, 0.56, 0.62, 0.68, 0.76, 0.85, 0.92, 0.94, 0.87, 0.66][r.i]; lebar = [0.21, 0.22, 0.225, 0.23, 0.235, 0.24, 0.24, 0.23, 0.21, 0.18, 0.12][r.i]; lapis = -0.006 + r.i * 0.0065; runcing = 0.72; lentik = -0.07 * u + tertinggal * u; cekung = 0.05 - 1.1 * getar + 0.21 * b.beban * u; }
      else if (r.jenis === "besar") { panjang = antara(0.31, 0.42, Math.sin(u * 2.2)); lebar = 0.2; lapis = r.muka * (0.062 + r.i * 0.004) + 0.03; runcing = 0.55; }
      else if (r.jenis === "kecil") { panjang = antara(0.21, 0.27, u); lebar = 0.18; lapis = r.muka * (0.1 + r.i * 0.004) + 0.03; runcing = 0.5; }
      else { panjang = 0.19 + 0.06 * u; lebar = 0.15; lapis = r.muka * (0.13 + r.i * 0.004) + 0.03; runcing = 0.45; }
      const akar = b0.dunia(x, y + (r.jenis === "utama" ? 0 : 0.025), lapis), arah = b.arah(sudut + getar + (r.jenis === "pundak" ? 0.12 : 0)); L.aturBulu(r.id, { akar, arah, muka: r.muka > 0 ? b.n : [-b.n[0], -b.n[1], -b.n[2]], panjang, lebar, lentik: lentik * r.d * r.muka, cekung, runcing }, B3, N3);
      if (r.jenis === "utama" && r.i < DALAM) ujungDalam[`${r.d}${r.i}`] = B3(jumlah(akar, arah, panjang * 0.86));
    }
    // sebaran angin: makin ke ujung makin tertinggal
    const tarik = (o: V3, u: number, k = 1): V3 => { const q = u * u * k; return [o[0] + w[0] * q, o[1] + w[1] * q * 0.8 + p.seret * q * 0.42, o[2] + w[2] * q - p.seret * q * 0.75]; };
    // pita: turun dari pinggul, melengkung ke luar, ujungnya melentik
    sisi.forEach((d, i) => { const akar = B3([0.14 * d, 0.88, -0.13]), P: V3[] = []; for (let k = 0; k < 16; k++) { const u = k / 15, g = (Math.sin(T * 1.5 - u * 4.2 + i * 1.9) * 0.05 + usik(T * 0.5 + i * 30 - u * 1.4) * 0.05) * u; P.push(tarik([akar[0] + d * (0.3 * Math.sin(u * 2.9) + 0.16 * u ** 4) + g, akar[1] - 0.86 * u + 0.1 * u ** 5, akar[2] - 0.12 * u + Math.cos(T * 1.3 - u * 3.4 + i * 2) * 0.05 * u], u)); } L.aturPita(pita[i], P, (u) => 0.036 + 0.05 * jepit((u - 0.3) / 0.35) * (u < 0.74 ? 1 : 1 - ((u - 0.74) / 0.26) ** 1.4) - (u > 0.74 ? 0.034 * ((u - 0.74) / 0.26) : 0)); });
    EKOR.forEach(([x, z, ux, uy, lebar, l], i) => { const akar = B3([x, 0.88, z]), P: V3[] = []; for (let k = 0; k < 16; k++) { const u = k / 15, g = (Math.sin(T * 1.5 - u * 4.6 + i * 1.9) * 0.05 + usik(T * 0.45 + i * 17 - u * 1.8) * 0.06) * u; P.push(tarik([akar[0] + (ux - x) * u + l * Math.sin(u * TAU * 0.8) * u * 0.6 + g, akar[1] - (0.88 - uy) * u, akar[2] - 0.05 * u + Math.cos(T * 1.4 - u * 4 + i) * 0.05 * u], u)); } L.aturPita(ekor[i], P, (u) => lebar * (u < 0.35 ? antara(0.85, 1.12, u / 0.35) : 1.12 * (1 - ((u - 0.35) / 0.65) ** 1.35) + 0.008)); });
    for (const a of asap) { const akar = ujungDalam[`${a.d}${a.i}`], P: V3[] = []; for (let k = 0; k < 10; k++) { const u = k / 9, g = Math.sin(T * 1.8 - u * 5 + a.i * 2 + a.d) * 0.05 * u; P.push(tarik([akar[0] + a.d * 0.06 * Math.sin(u * 5 + a.i) + g, akar[1] + 0.05 - (0.22 + a.i * 0.05) * u, akar[2] - 0.03 * u], u, 0.5)); } L.aturPita(a.id, P, (u) => 0.095 * antara(1, 0.05, u ** 1.2)); }
    const h = kepala.elements, K3 = (a: V3): V3 => [h[0] * a[0] + h[4] * a[1] + h[8] * a[2] + h[12], h[1] * a[0] + h[5] * a[1] + h[9] * a[2] + h[13], h[2] * a[0] + h[6] * a[1] + h[10] * a[2] + h[14]];
    for (const a of api) { const tutup = a.d > 0 ? p.pejam : this.pejamKanan, P: V3[] = []; for (let k = 0; k < 8; k++) { const u = k / 7, g = Math.sin(T * 4 - u * 5 + a.i * 2.4 + a.d) * 0.03 * u; P.push(tarik(K3([a.d * (0.315 + (0.17 + a.i * 0.05) * u), 0.03 + (0.24 - a.i * 0.15) * u * u + 0.04 * u + g, 0.2 - 0.2 * u]), u, 0.5)); } L.aturPita(a.id, P, (u) => 0.062 * jepit(p.nyala * 1.6 - 0.35) * Math.sin((0.3 + u * 0.7) * Math.PI) * (1 - tutup) * this.api); }
    serpih.forEach((id, i) => { const f = (T * 0.16 + i / 5) % 1, a = i * 2.5 + T * 0.4, r = 0.3 + 0.14 * acak(i), k = Math.sin(f * Math.PI), pusat: V3 = tarik([Math.sin(a) * r, 0.62 - 0.5 * f + p.y, Math.cos(a) * r - 0.08], f, 0.8), t = T * 1.3 + i; L.aturBulu(id, { akar: pusat, arah: satuan([Math.sin(t) * 0.5, 1, Math.cos(t) * 0.3]), muka: satuan([Math.cos(t), 0, Math.sin(t)]), panjang: 0.12 * k, lebar: 0.075 * k, runcing: 0.5 }, (o) => o, (o) => o); });
    L.selesai();
  }
}
