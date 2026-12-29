/** WALANGKACA, belalang sembah dari kaca patri: badan kaca botol berfaset, sayap jendela berwarna, dan dua sabit bening.
 *  +Z ke depan, +X sisi kiri badannya, Y = 0 di lantai. Empat kaki jalannya memijak sungguhan (IK), badannya bergoyang di atasnya. */
import * as THREE from "three";
import { kunci, Pegas, usik } from "./beluhima";
import { acak, antara, jepit, Jaring, jumlah, Lembaran, Satwa, satuan, silang, titik, type Bahan, type Info, type KlipSatwa, type V3 } from "./satwa";

const TAU = Math.PI * 2, RAD = Math.PI / 180, sisi = [-1, 1] as const, halus = (k: number) => k * k * (3 - 2 * k);
/* ---------- bahan ---------- */
const BAHAN: Record<string, Bahan> = {
  botol: { w: ["#0b3a47", "#0f5560", "#177577", "#279a8d", "#4cc2a8", "#86e2c4", "#c6f7e2", "#ffffff"], tepi: "#0a2834", nyala: 0.1 },
  ungu: { w: ["#2b2458", "#3e327a", "#56489c", "#7462bd", "#9882d9", "#bea8ee", "#e0d2fb", "#ffffff"], tepi: "#1d1840", nyala: 0.1 },
  mawar: { w: ["#5a1c46", "#85275a", "#b4386c", "#dc557f", "#f27f98", "#fbacb6", "#fed7d6", "#fff7f4"], tepi: "#34122e", nyala: 0.14 },
  ambar: { w: ["#5c2f1e", "#8f4c20", "#c26f26", "#e89a35", "#f8bf5a", "#fddc8b", "#fef0c4", "#fffcf0"], tepi: "#3a1c1a", nyala: 0.16 },
  bening: { w: ["#4f8c9e", "#6fb0b9", "#92cfd0", "#b4e6e0", "#d0f5ec", "#e6fcf6", "#f6fffd", "#ffffff"], tepi: "#2a6474", nyala: 0.34 },
  timah: { w: ["#101722", "#172231", "#203042", "#2c4256", "#3b586d", "#527588", "#7a9ba8", "#b4ccd2"], tepi: "#0a0f18" },
  mata: { w: ["#4a1338", "#8a2350", "#d43d64", "#ff7468", "#ffa765", "#ffd68c", "#fff1c9", "#ffffff"], tepi: "#2f0f2c", nyala: 0.85 },
};
const B = Object.fromEntries(Object.keys(BAHAN).map((n, i) => [n, i])) as Record<keyof typeof BAHAN, number>;
const POLA = { polos: 0, kaca: 1, perut: 2, sabit: 3, kipas: 4, tudung: 5, mata: 6, sungut: 7, serpih: 8 };
/** uA: x = nyala (0..1), y = letak kilap yang menyapu badan (-1 = tidak ada), z = redup mata, w = retak. */
const CAT = /* glsl */ `
float muk = 1.0 - n.z, bd = hs(vI.y * 7.3 + floor(n.x * 4.0 + 0.5) * 1.7 + floor(n.y * 4.0 + 0.5) * 3.1); bool lembar = pola == ${POLA.kipas} || pola == ${POLA.tudung} || pola == ${POLA.sungut};
if (pola == ${POLA.kaca} || pola == ${POLA.perut} || pola == ${POLA.serpih}) {
  t = 0.9 + c * 2.1 + bd * 1.5 + vI.z;
  t += smoothstep(0.3, 0.95, dot(n, normalize(vec3(0.6, -0.5, 0.45)))) * 2.4; // cahaya yang menembus berkumpul di sisi seberangnya
  float urat = fract(L.y * 4.3 + n.x * 1.9 - L.x * 3.1 + L.z * 2.7 + n.y); if (urat < 0.15) t += 1.2; else if (urat > 0.84) t -= 0.9; // bias di dalam kaca, bergeser saat badannya berputar
  if (muk > 0.5 && muk < 0.8) { m = ${B.ungu}.0; t = 1.6 + c * 1.8 + bd * 1.6; }
  if (muk >= 0.8) { m = ${B.bening}.0; t = 2.6 + c * 2.2; }
  if (pola == ${POLA.perut}) { float inti = length(vec2(L.x * 5.6, (L.y - 0.93) * 6.4)); if (inti < 0.62 + 0.25 * uA.x && n.y < 0.75 && muk < 0.72) { m = inti < 0.3 + 0.2 * uA.x ? ${B.ambar}.0 : ${B.mawar}.0; t = 3.2 + bd * 1.6 + c + uA.x * 1.6; } }
  if (abs(u) > 0.84) t += 1.3;
  if (c > 0.94) { m = ${B.bening}.0; t = 7.0; }
}
else if (pola == ${POLA.sabit}) { // sabit: botol di pangkal, makin bening ke ujung, mata pisaunya putih
  float k = v + (bd - 0.5) * 0.1; m = k < 0.3 ? ${B.botol}.0 : k < 0.46 ? ${B.ungu}.0 : ${B.bening}.0; t = k < 0.3 ? 1.6 + bd * 2.0 + c * 1.6 : k < 0.46 ? 2.6 + bd * 1.6 + c * 1.6 : 1.4 + (k - 0.46) * 5.2 + bd * 1.4 + c * 1.5;
  if (vI.z > 0.5) t = max(t, 5.0 + v * 2.0); if (fract(v * 3.4 - u * 0.12) < 0.07) t += 1.4; t += uA.x * 0.9;
}
else if (pola == ${POLA.kipas}) { // jendela mawar: petak warna berbingkai timah, melingkar mengikuti kipasnya
  float a = abs(u), g = v + 0.03 * a * a, r1 = 0.27, r2 = 0.5, r3 = 0.83, sb = sign(u), h = hs(vI.y * 3.7 + sb * 1.3 + step(r1, g) * 5.1 + step(r2, g) * 9.7 + step(r3, g) * 17.3); vec2 q = vec2(u * 1.05, (g - 0.665) * 6.4); float e = length(q);
  if (g < r1) { m = ${B.ambar}.0; t = 2.4 + g * 7.0; } else if (g < r2) { m = h > 0.5 ? ${B.mawar}.0 : ${B.ungu}.0; t = 2.2 + (g - r1) * 9.0; } else if (g < r3) { m = h > 0.62 ? ${B.ungu}.0 : ${B.botol}.0; t = 2.7 + (g - r2) * 4.0; } else { m = ${B.bening}.0; t = 2.2 + (g - r3) * 16.0; }
  t += (h - 0.5) * 1.6 + c * 1.1 + (ns(vec2(u * 2.0 + vI.y * 5.0, v * 7.0)) - 0.5) * 1.5;
  float bingkai = min(min(abs(g - r1), abs(g - r2)), abs(g - r3)) * 9.0; if (e < 0.92) { bingkai = abs(e - 0.76) * 1.2; if (e < 0.76) { m = e < 0.46 ? ${B.ambar}.0 : ${B.mawar}.0; t = (e < 0.46 ? 4.1 : 3.6) + (q.y - q.x) * 1.6 + c * 0.6; if (length(q - vec2(-0.14, 0.16)) < 0.13) { m = ${B.bening}.0; t = 7.0; } } } else bingkai = min(bingkai, a * 1.7 + (g < r1 ? 1.0 : 0.0));
  if (bingkai < 0.12 || a > 0.9) { m = ${B.timah}.0; t = 1.0 + c * 1.6 + step(0.0, u) * 0.8; }
  else { float sapu = fract(v * 0.8 + u * 0.12 + vI.y * 0.07 - uT * 0.17); if (sapu < 0.05) t += 2.4; else if (sapu < 0.09) t += 1.1; t += uA.x * 1.5; }
}
else if (pola == ${POLA.tudung}) { // sayap depan: daun kaca dengan tulang timah
  float a = abs(u), tl = abs(fract(v * 6.0 - a * 1.6) - 0.5); m = hs(floor(v * 6.0 - a * 1.6) + sign(u) * 7.0 + vI.y) > 0.66 ? ${B.ungu}.0 : ${B.botol}.0; t = 2.2 + v * 1.6 + c * 1.9 + hs(floor(v * 6.0 - a * 1.6) * 2.3 + sign(u)) * 1.7;
  if (a < 0.09 || tl > 0.45) { m = ${B.timah}.0; t = 1.4 + c * 1.6; } if (a > 0.84) { m = ${B.bening}.0; t = 3.4 + c * 2.2; } float sapu = fract(v * 0.7 - u * 0.1 - uT * 0.13 + vI.y * 0.31); if (sapu < 0.045) t += 2.2; t += uA.x;
}
else if (pola == ${POLA.mata}) { // mata majemuk: segi enam, dan satu bintik gelap yang selalu menghadap siapa pun yang melihatnya
  vec2 q = vec2(n.x, n.y); float sg = hs2(floor(vec2(L.x * 34.0 + floor(L.y * 30.0) * 0.5, L.y * 30.0))); t = 2.6 + c * 2.4 + sg * 1.2 + L.y * 5.0; if (length(q * vec2(1.25, 0.85)) < 0.27) { t = 0.0; } else if (length(q - vec2(-0.42, 0.46)) < 0.2) t = 7.0; if (muk > 0.72) t = 1.0; t = mix(t, 0.6, uA.z) + uA.x * 1.4;
}
else if (pola == ${POLA.sungut}) { m = v > 0.8 ? ${B.ambar}.0 : ${B.botol}.0; t = v > 0.8 ? 5.0 : 2.0 + v * 3.0; if (fract(v * 9.0) < 0.2) t -= 1.4; }
if (pola != ${POLA.mata} && uA.y >= 0.0 && !lembar) { float g = L.y * 0.7 + L.z * 0.35 - L.x * 0.25 + 0.5 - uA.y * 3.2; if (abs(g) < 0.045) { m = ${B.bening}.0; t = 7.0; } else if (abs(g) < 0.09) t += 1.8; }
if (uA.w > 0.01) { // retakan merambat dari dada ke seluruh badan
  vec2 q = lembar ? vec2(u * 1.3 + vI.y * 3.0, v * 5.0) : vec2(L.x * 4.6 + L.z * 3.3, L.y * 4.6 - L.z * 1.7), i0 = floor(q); float d1 = 9.0, d2 = 9.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)); float d = length(g + vec2(hs2(i0 + g), hs2(i0 + g + 19.7)) - fract(q)); if (d < d1) { d2 = d1; d1 = d; } else d2 = min(d2, d); }
  if (d2 - d1 < 0.1 * uA.w && hs2(i0 + 3.3) < uA.w * 1.3) { m = ${B.bening}.0; t = 6.0; } else if (d2 - d1 < 0.17 * uA.w && hs2(i0 + 3.3) < uA.w * 1.3) { m = ${B.timah}.0; t = 1.0; }
}
`;

/* ---------- gerak ---------- */
/** lengan sabit: sudut tiap ruas dari menggantung (0), ke depan (90), sampai tegak (180). `buka` = ke samping. */
interface Lengan { pangkal: number; atas: number; sabit: number; buka: number }
export interface PoseWalang {
  x: number; y: number; z: number; yaw: number; pitch: number; roll: number;
  /** dada terhadap pinggul: + merunduk. */ dada: number; dadaY: number; hp: number; hy: number; hr: number;
  /** perut: + melengkung ke atas. */ perut: number; perutY: number; kiri: Lengan; kanan: Lengan; /** 0 terlipat, 1 jendela mawar terbuka penuh. */ sayap: number; getar: number;
  nyala: number; kilap: number; redup: number; retak: number; /** langkah kaki: panjang ayunan. */ ayun: number; fase: number; /** 1 = kaki terlipat di udara. */ lipat: number; /** 1 = kaki melebar rendah. */ lebar: number; /** 1 = keempat kakinya terseret lurus ke belakang saat melesat. */ julur: number;
}
const DOA: Lengan = { pangkal: 52, atas: 152, sabit: 34, buka: 15 };
const DASAR: PoseWalang = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, dada: 0, dadaY: 0, hp: 0, hy: 0, hr: 0, perut: 0, perutY: 0, kiri: DOA, kanan: DOA, sayap: 0, getar: 0, nyala: 0, kilap: -1, redup: 0, retak: 0, ayun: 0, fase: 0, lipat: 0, lebar: 0, julur: 0 };
type Gerak = KlipSatwa & { kaku: number; lengan?: number; f: (u: number, t: number, T: number) => Partial<PoseWalang> };
const klip = (count: number, fps: number, loop: boolean, kaku: number, f: Gerak["f"], lengan?: number): Gerak => ({ count, fps, loop, kaku, f, lengan });
const dua = (s: Partial<Lengan>, beda: Partial<Lengan> = {}) => ({ kiri: { ...DOA, ...s }, kanan: { ...DOA, ...s, ...beda } });
/** satu tebasan: ancang di atas, sapu ke depan bawah, tarik lagi. `k` 0..1. */
const tebas = (k: number): Lengan => ({ pangkal: kunci(k, [[0, 118], [0.3, 100], [0.55, 66], [1, 52]]), atas: kunci(k, [[0, 196], [0.28, 118], [0.55, 74], [1, 150]]), sabit: kunci(k, [[0, 236], [0.3, 104], [0.55, 40], [1, 34]]), buka: kunci(k, [[0, 40], [0.3, 14], [0.55, -26], [1, 14]]) });
const KLIP: Record<string, Gerak> = {
  // diam digerakkan Naluri; hitungan ini hanya untuk Actor
  idle: klip(12, 4, true, 1, () => ({})),
  run: klip(8, 15, true, 2.2, (u, t) => ({ ayun: 0.4, fase: u, y: -0.12 + 0.035 * Math.cos(t * 2), z: 0.12, roll: 4 * Math.sin(t), yaw: 5 * Math.sin(t + 0.6), dada: 34 + 3 * Math.cos(t * 2 + 0.7), hp: -30 - 3 * Math.cos(t * 2 + 0.4), perut: 10 + 6 * Math.sin(t * 2 - 0.8), perutY: -5 * Math.sin(t), sayap: 0.05, kiri: { pangkal: 44 + 12 * Math.sin(t), atas: 128, sabit: 6 + 10 * Math.sin(t - 0.8), buka: 20 }, kanan: { pangkal: 44 - 12 * Math.sin(t), atas: 128, sabit: 6 - 10 * Math.sin(t - 0.8), buka: 20 } })),
  // terbang pendek khas belalang: sayap berdengung, kaki terlipat, perut menggantung
  leap: klip(8, 14, true, 2.4, (u, t) => ({ y: 0.1 + 0.03 * Math.sin(t), pitch: 6, dada: 12, hp: -12, perut: -14 + 4 * Math.sin(t), sayap: 0.86, getar: 1, lipat: 1, nyala: 0.25, ...dua({ pangkal: 74, atas: 138, sabit: 48, buka: 24 }) })),
  // ancang: badan mundur menarik per, dua sabit terangkat ke belakang kepala, lalu diam menahan tenaga
  windup: klip(9, 13, false, 2, (u, _, T) => { const r = kunci(u, [[0, 0], [0.3, 1], [1, 1]]), k = kunci(u, [[0, 0], [0.25, 0], [0.75, 1], [1, 1]]), g = 0.012 * k * Math.sin(T * 47); return { x: g, z: 0.08 * r - 0.42 * k, y: -0.2 * r - 0.04 * k, pitch: -7 * k, dada: 24 * r - 58 * k, dadaY: -16 * k, hp: -18 * r + 46 * k, hy: 14 * k, perut: 26 * k, sayap: 0.34 * k, getar: 0.2 * k, lebar: 1.2 * r, nyala: 0.7 * k, kilap: kunci(u, [[0, 0], [1, 1]]), kiri: { pangkal: antara(52, 124, k), atas: antara(152, 214, k), sabit: antara(34, 262, k), buka: antara(15, 30, k) }, kanan: { pangkal: antara(52, 112, k), atas: antara(152, 192, k), sabit: antara(34, 236, k), buka: antara(15, 48, k) } }; }, 2.6),
  // seluruh badan dilempar ke depan di atas kaki yang tetap memijak; sabit kedua menyusul sekejap
  strike: klip(9, 16, false, 3.2, (u) => { const s = kunci(u, [[0, -0.5], [0.24, 1], [0.62, 1], [1, 0.1]]); return { z: 0.5 * s, y: -0.3 * Math.abs(s), pitch: 7 * s, dada: 6 + 44 * s, hp: -4 - 42 * s, dadaY: kunci(u, [[0, -20], [0.3, 16], [0.6, 12], [1, 0]]), perut: 10 + 26 * s, sayap: 0.46 * (1 - u), getar: 0.3 * (1 - u), lebar: 1.3, nyala: 0.9 - 0.7 * u, kiri: tebas(jepit(u * 1.7, 0, u < 0.66 ? 0.56 : 1)), kanan: tebas(jepit(u * 1.7 - 0.16, 0, u < 0.66 ? 0.52 : 1)) }; }, 5),
  // satu sabit menyapu mendatar: pinggul, dada, lalu lengan, berurutan seperti cambuk
  sabet: klip(8, 17, false, 3.2, (u) => { const a = kunci(u, [[0, -1], [0.26, 1], [0.66, 1], [1, 0]]), b = kunci(u, [[0, -1], [0.1, -1], [0.38, 1], [0.7, 1], [1, 0]]), c = kunci(u, [[0, 0], [0.12, 0], [0.42, 1], [0.7, 1], [1, 0.45]]); return { z: 0.3, x: -0.1 * a, y: -0.24, yaw: 40 * a, dada: 26, dadaY: 34 * b, hp: -22, hy: -62 * a, roll: -9 * a, lebar: 1.3, perut: 14, perutY: -26 * a, sayap: 0.24, nyala: 0.7 * (1 - u), kiri: { pangkal: 86, atas: 92, sabit: 88, buka: antara(98, -58, c) }, kanan: { pangkal: 70, atas: 20, sabit: -40, buka: 60 } }; }, 5),
  // kuda-kuda cabut: badan nyaris menyentuh lantai, satu sabit disembunyikan di balik pinggul, kepala tetap mengunci lawan
  iai: klip(10, 10, false, 1.7, (u, _, T) => { const k = kunci(u, [[0, 0], [0.5, 1], [1, 1]]), g = u > 0.6 ? 0.008 * Math.sin(T * 53) : 0; return { x: g, z: -0.2 * k, y: -0.4 * k, yaw: 34 * k, roll: -7 * k, dada: 34 * k, dadaY: 30 * k, hp: -26 * k, hy: -58 * k, hr: 9 * k, perut: 38 * k, perutY: -14 * k, sayap: 0.1 * k, lebar: 1.7 * k, nyala: 0.35 * k + 0.5 * Math.max(0, u - 0.6), kanan: { pangkal: antara(52, 26, k), atas: antara(152, -34, k), sabit: antara(34, -98, k), buka: antara(15, -16, k) }, kiri: { pangkal: antara(52, 74, k), atas: antara(152, 122, k), sabit: antara(34, 70, k), buka: antara(15, 40, k) } }; }, 2),
  // satu sabit diangkat ke depan muka dan dibuka pelan sampai tegak
  pamer: klip(12, 11, false, 1.6, (u) => { const k = kunci(u, [[0, 0], [0.7, 1], [1, 1]]); return { y: -0.16, z: -0.06, dada: 8, hp: 4, hy: -10, lebar: 1, nyala: 0.25 + 0.5 * k, sayap: 0.06, kanan: { pangkal: antara(70, 92, k), atas: antara(158, 146, k), sabit: antara(-14, 188, k), buka: antara(4, 10, k) }, kiri: { pangkal: 48, atas: 120, sabit: 8, buka: 34 } }; }, 1.5),
  // dua sabit ditarik bersilang di depan dada, seperti menutup gunting
  silang: klip(9, 13, false, 2, (u, _, T) => { const k = kunci(u, [[0, 0], [0.35, 0], [0.55, 1], [1, 1]]); return { y: -0.12 - 0.1 * k, x: 0.007 * k * Math.sin(T * 57), dada: 4 + 14 * k, hp: -4 - 8 * k, perut: 20, sayap: 0.2, lebar: 1.1, nyala: 0.4 + 0.6 * k, ...dua({ pangkal: antara(92, 74, k), atas: antara(120, 132, k), sabit: antara(168, 158, k), buka: antara(46, -30, k) }) }; }, 4),
  // melesat: badan lurus seperti anak panah, kaki terseret, satu sabit di depan dan satu terentang ke belakang
  tembus: klip(6, 16, true, 3.4, (_, t) => ({ y: -0.12, pitch: 5, dada: 58, dadaY: -20, hp: -56, hy: 14, perut: 9 + 3 * Math.sin(t), sayap: 0.1, getar: 0.35, julur: 1, lipat: 1, nyala: 1, kanan: { pangkal: 74, atas: 88, sabit: 84, buka: 66 }, kiri: { pangkal: 40, atas: -30, sabit: -74, buka: 34 } }), 5.5),
  // kebalikannya: berguling di udara, sabit kiri yang menyambar
  tembus2: klip(6, 16, true, 3.4, (_, t) => ({ y: 0.05, pitch: -4, roll: 38, dada: 52, dadaY: 24, hp: -50, hy: -18, perut: -6 + 3 * Math.sin(t), sayap: 0.14, getar: 0.35, julur: 1, lipat: 1, nyala: 1, kiri: { pangkal: 82, atas: 94, sabit: 98, buka: 72 }, kanan: { pangkal: 40, atas: -36, sabit: -80, buka: 30 } }), 5.5),
  // menukik: kedua sabit di atas kepala, seluruh badan melengkung ke arah jatuhnya
  tukik: klip(6, 16, true, 3.2, (_, t) => ({ y: 0.1, pitch: 44, dada: 16, hp: -34, perut: 34 + 4 * Math.sin(t), sayap: 0.3, getar: 0.5, julur: 0.8, lipat: 1, nyala: 1, kiri: { pangkal: 118, atas: 158, sabit: 196, buka: 22 }, kanan: { pangkal: 118, atas: 158, sabit: 196, buka: 22 } }), 5),
  // melompat: badan lurus menjulang, sabit terlipat rapat di dada, kaki belakang tertinggal lurus di bawahnya
  loncat: klip(6, 16, true, 3, (_, t) => ({ y: 0.05, pitch: -46, dada: 24, hp: 10, perut: 6 + 3 * Math.sin(t), sayap: 0.16, getar: 0.7, julur: 1, lipat: 1, nyala: 0.6, ...dua({ pangkal: 46, atas: 140, sabit: 20, buka: 10 }) })),
  // puncak lompatan: punggung melenting seperti busur, dua sabit terangkat ke belakang kepala, sayap terbuka penuh
  puncak: klip(10, 14, false, 2.2, (u, _, T) => { const k = kunci(u, [[0, 0], [0.6, 1], [1, 1]]); return { x: 0.006 * Math.sin(T * 50), y: 0.1, pitch: antara(-30, -4, k), dada: antara(10, -44, k), hp: antara(0, 62, k), perut: antara(4, 44, k), sayap: antara(0.3, 0.12, k), getar: 0.3, lipat: 1, julur: antara(0.9, 0.55, k), nyala: 0.4 + 0.6 * k, kilap: k, kiri: { pangkal: antara(60, 128, k), atas: antara(140, 208, k), sabit: antara(30, 268, k), buka: 26 }, kanan: { pangkal: antara(60, 122, k), atas: antara(140, 200, k), sabit: antara(30, 256, k), buka: 34 } }; }, 2.8),
  // dari busur itu badannya terlipat ke depan sekuatnya: pinggul dulu, lalu dada, lalu kedua sabit
  tebasUdara: klip(10, 16, false, 3.4, (u) => { const a = kunci(u, [[0, 0], [0.4, 1], [1, 1]]), b = kunci(u, [[0, 0], [0.12, 0], [0.5, 1], [1, 1]]); return { y: 0.05, pitch: antara(6, 34, a), dada: antara(-40, 40, b), hp: antara(40, -52, b), perut: antara(40, 8, a), sayap: 0.12, getar: 0.3, julur: antara(0.2, 1, a), lipat: 1, nyala: 1, kiri: tebas(jepit(u * 1.25, 0, 0.56)), kanan: tebas(jepit(u * 1.25 - 0.08, 0, 0.54)) }; }, 5.4),
  // sesudah menebas: mendarat rendah membelakangi lawan, sabitnya masih terentang, kepalanya tertunduk. Diam sepenuhnya
  sarung: klip(10, 12, false, 2.4, (u) => { const k = kunci(u, [[0, 1.25], [0.3, 1], [1, 1]]); return { y: -0.4 * k, z: 0.16 * k, yaw: -20, roll: 6, dada: 30 * k, dadaY: -26, hp: 14, hy: 10, perut: 28 * k, perutY: 12, sayap: 0.08, lebar: 1.8, nyala: 0.25, kanan: { pangkal: 78, atas: 74, sabit: 66, buka: 84 }, kiri: { pangkal: 60, atas: 138, sabit: 22, buka: 6 } }; }, 3.4),
  // mengibaskan sabit sekali ke samping, lalu melipatnya pelan ke dada sambil berdiri
  kibas: klip(12, 12, false, 2, (u) => { const a = kunci(u, [[0, 0], [0.16, 1], [0.5, 1], [1, 0]]), n = kunci(u, [[0, 0], [0.45, 0], [1, 1]]); return { y: -0.34 * (1 - n), z: 0.1 * (1 - n), yaw: -20 * (1 - n), dada: 24 * (1 - n), dadaY: antara(-26, 0, n) - 14 * a, hp: 12 * (1 - n), perut: 24 * (1 - n), lebar: 1.6 * (1 - n), kilap: n > 0 ? n : -1, nyala: 0.2, kanan: { pangkal: antara(78, 52, n), atas: antara(antara(74, 104, a), 152, n), sabit: antara(antara(66, 128, a), 34, n), buka: antara(antara(84, 104, a), 15, n) }, kiri: { pangkal: antara(60, 52, n), atas: antara(138, 152, n), sabit: antara(22, 34, n), buka: antara(6, 15, n) } }; }, 3.4),
  // dua sabit ditancapkan ke lantai; seluruh berat badannya bertumpu di sana
  tancap: klip(12, 14, false, 2.6, (u, _, T) => { const n = kunci(u, [[0, 0], [0.34, 1], [0.44, 1], [0.56, 0], [1, 0]]), k = kunci(u, [[0, 0], [0.44, 0], [0.56, 1], [1, 1]]), g = k * 0.01 * Math.sin(T * 58); return { x: g, y: 0.16 * n - 0.38 * k, z: -0.2 * n + 0.26 * k, pitch: -12 * n + 8 * k, dada: -26 * n + 44 * k, hp: 14 * n - 22 * k, perut: 20 * n + 44 * k, sayap: 0.3 * n + 0.55 * k, getar: 0.06 * k, lebar: 0.4 + 1.2 * k, nyala: 0.5 * n + k, kilap: k > 0.5 ? (T * 1.1) % 1.5 : -1, ...dua({ pangkal: 52 + 66 * n + 22 * k, atas: 152 + 40 * n - 92 * k, sabit: 34 + 180 * n - 32 * k, buka: 15 + 12 * n + 8 * k }) }; }, 4.4),
  // gertak belalang sembah: sayap dibentangkan jadi jendela mawar, sabit dibuka lebar, badan bergoyang
  roar: klip(16, 8, true, 1.5, (_, t) => { const g = Math.sin(t); return { x: 0.06 * g, roll: -5 * g, dada: -20, hp: 14, hy: -8 * g, hr: 9 * g, perut: 34 + 5 * Math.sin(t * 2), perutY: 10 * g, sayap: 1, getar: 0.05, lebar: 0.6, nyala: 0.7 + 0.2 * Math.sin(t * 3), kiri: { pangkal: 104 + 4 * g, atas: 168 + 5 * g, sabit: 118 + 8 * g, buka: 62 }, kanan: { pangkal: 104 - 4 * g, atas: 168 - 5 * g, sabit: 118 - 8 * g, buka: 62 } }; }),
  // memusatkan tenaga: sabit bersilang di depan dada, badannya bergetar seperti gelas yang digosok
  breath: klip(8, 12, true, 1.8, (_, t, T) => ({ y: -0.05, dada: 6, hp: -4 + 0.6 * Math.sin(T * 34), x: 0.006 * Math.sin(T * 61), perut: 16, sayap: 0.52 + 0.03 * Math.sin(T * 29), getar: 0.08, lebar: 0.8, nyala: 0.85 + 0.15 * Math.sin(T * 9), kilap: (T * 0.9) % 1.4, ...dua({ pangkal: 78, atas: 150, sabit: 172, buka: -16 }) })),
  // sembah: berdiri setegak-tegaknya, dua sabit dirapatkan ke atas, sayap jadi lingkaran di belakangnya
  sembah: klip(12, 6, true, 1.3, (_, t, T) => ({ y: 0.16 + 0.015 * Math.sin(t), dada: -26, pitch: -8, hp: 24, perut: 26 + 3 * Math.sin(t), sayap: 1, getar: 0.03, nyala: 1, kilap: (T * 0.7) % 1.3, ...dua({ pangkal: 128, atas: 176, sabit: 184, buka: -9 }) })),
  hurt: klip(6, 11, false, 2.6, (u) => { const k = kunci(u, [[0, 1], [0.3, 0.9], [1, 0]]); return { z: -0.16 * k, y: -0.08 * k, dada: -34 * k, dadaY: 16 * k, hp: 30 * k, hr: -24 * k, hy: -18 * k, perut: 30 * k, sayap: 0.4 * k, getar: 0.5 * k, retak: 0.7 * k, redup: k > 0.4 ? 0.7 : 0, lebar: k, kiri: { pangkal: antara(52, 96, k), atas: antara(152, 176, k), sabit: antara(34, 120, k), buka: antara(15, 66, k) }, kanan: { pangkal: antara(52, 60, k), atas: antara(152, 120, k), sabit: antara(34, 20, k), buka: antara(15, 40, k) } }; }, 3.2),
  // roboh: retak merambat, kakinya menyerah satu per satu, kepala terkulai
  faint: klip(10, 8, false, 1.3, (u) => { const k = kunci(u, [[0, 0], [0.3, 0.12], [0.72, 1], [1, 1]]), g = kunci(u, [[0, 0], [0.18, 1], [0.4, 0], [1, 0]]); return { y: -0.5 * k + 0.05 * g, roll: 9 * k, pitch: 2 * k, dada: 26 * k - 22 * g, dadaY: 8 * k, hp: 18 * k, hr: 22 * k, perut: 6 * k + 20 * g, sayap: 0.26 * k + 0.4 * g, getar: 0.4 * g, retak: jepit(u * 1.7), redup: k, lebar: 1 + 0.5 * k, kiri: { pangkal: antara(52, 40, k), atas: antara(152, 96, k), sabit: antara(34, 84, k), buka: antara(15, 40, k) }, kanan: { pangkal: antara(52, 34, k), atas: antara(152, 104, k), sabit: antara(34, 80, k), buka: antara(15, 24, k) } }; }),
};

/** Naluri belalang sembah saat diam. Tidak ada klip yang berulang:
 *  - bergoyang ke kiri dan kanan seperti ranting ditiup angin, lalu membeku tiba-tiba;
 *  - kepala menoleh dengan sentakan dan memiring, badannya tetap;
 *  - kadang membersihkan sabit dengan mulutnya, membuka lipatan lengan, atau mengibaskan sayap;
 *  - kaki sesekali berpindah pijak satu per satu. */
class Naluri {
  private t = 0; private r = Math.random() * 1000; private g = { k: 0, ke: 1, sampai: 2.4, f: 0 }; private p = { y: 0, p: 0, r: 0, sampai: 1 }; private lalu = 0;
  private laku = { jenis: "", mulai: 0, lama: 1, sisi: 1, lagi: 2.6 };
  private a(x: number, y: number) { return antara(x, y, Math.random()); }
  /** langsung melakukan satu perilaku; dipakai untuk uji. */
  coba(jenis: string, s = 1) { this.laku = { jenis, mulai: this.t, lama: { bersih: 2.6, regang: 1.6, kibas: 0.8, intai: 1.8 }[jenis] ?? 1, sisi: s, lagi: 0 }; }
  isi(q: PoseWalang, dt: number) {
    const a = this.a, T = (this.t += dt), d = this.r, G = this.g;
    if (T > G.sampai) { G.ke = G.ke > 0.5 ? this.a(0, 0.12) : a(0.75, 1.1); G.sampai = T + (G.ke > 0.5 ? a(2.4, 4.6) : a(0.9, 2.2)); } G.k += (G.ke - G.k) * (1 - Math.exp(-dt * (G.ke > 0.5 ? 1.4 : 3.2))); G.f += dt * (2.5 + 0.6 * usik(T * 0.6 + d));
    const o = Math.sin(G.f) * G.k, o2 = Math.sin(G.f - 0.7) * G.k, napas = Math.sin(T * 2.3);
    q.x = 0.055 * o + 0.012 * usik(T * 0.4 + d); q.roll = -2.6 * o2; q.z = 0.022 * Math.sin(G.f * 0.5) * G.k; q.y = -0.018 * Math.abs(o) + 0.008 * napas; q.dada = 3 * usik(T * 0.35 + d + 20) + 1.6 * Math.sin(G.f * 0.5 + 1) * G.k; q.dadaY = 5 * o2; q.perut = 7 + 2.6 * napas + 3 * usik(T * 0.5 + d + 60); q.perutY = -6 * o2 + 3 * usik(T * 0.3 + d + 90); q.nyala = 0.1 + 0.08 * napas;
    // kepala tetap lurus ke yang ditatapnya walau badannya bergoyang
    const p = this.p; if (T > p.sampai) { const x = Math.random(), s = Math.random() < 0.5 ? -1 : 1; if (x < 0.45) Object.assign(p, { y: a(-10, 10), p: a(-4, 5), r: a(-5, 5), sampai: T + a(1, 2.6) }); else if (x < 0.75) Object.assign(p, { y: s * a(24, 52), p: a(-8, 8), r: s * a(-8, 8), sampai: T + a(1, 2.4) }); else Object.assign(p, { y: a(-14, 14), p: a(-4, 8), r: s * a(10, 19), sampai: T + a(1, 2.2) }); }
    q.hy = p.y - q.dadaY + usik(T * 0.9 + d) * 1.5; q.hp = p.p - q.dada * 0.7 + usik(T * 0.8 + d + 30) * 1.5; q.hr = p.r - q.roll * 0.8;
    const jari = (s: number, w: number) => usik(T * w + d + s * 33); const l = (s: number): Lengan => ({ pangkal: 52 + 3 * jari(s, 0.5) + 2 * o * s, atas: 152 + 4 * jari(s + 4, 0.6), sabit: 34 + 6 * jari(s + 8, 0.7) + 3 * napas, buka: 15 + 2 * jari(s + 12, 0.4) }); q.kiri = l(1); q.kanan = l(-1);
    const K = this.laku; if (!K.jenis && T > K.lagi) { let i = Math.floor(Math.random() * 4); if (i === this.lalu) i = (i + 1) % 4; this.lalu = i; this.coba(["bersih", "regang", "kibas", "intai"][i], Math.random() < 0.5 ? -1 : 1); }
    if (K.jenis) {
      const u = (T - K.mulai) / K.lama; if (u >= 1) { K.jenis = ""; K.lagi = T + a(1.8, 4.2); return q; }
      const e = kunci(u, [[0, 0], [0.18, 1], [0.82, 1], [1, 0]]), L = K.sisi > 0 ? q.kiri : q.kanan, ke = (n: keyof Lengan, x: number) => (L[n] = antara(L[n], x, e));
      if (K.jenis === "bersih") { const m = Math.sin(T * 8.5); ke("pangkal", 74); ke("atas", 176 + 3 * m); ke("sabit", 172 + 12 * m); ke("buka", -22); q.hp = antara(q.hp, 20 + 6 * m, e); q.hy = antara(q.hy, K.sisi * 16, e); q.hr = antara(q.hr, K.sisi * -14, e); q.dada += 6 * e; }
      else if (K.jenis === "regang") { ke("pangkal", 86); ke("atas", 118); ke("sabit", 128); ke("buka", 34); q.hy = antara(q.hy, K.sisi * 26, e); q.dada -= 7 * e; q.kilap = u; }
      else if (K.jenis === "kibas") { q.sayap = 0.5 * Math.sin(u * Math.PI) ** 0.7; q.getar = 0.7 * e; q.dada += 5 * e; q.perut += 10 * e; }
      else { q.z += 0.09 * e; q.dada += 13 * e; q.hp -= 14 * e; q.hr = antara(q.hr, K.sisi * 18 * Math.sin(u * 9), e); q.y -= 0.05 * e; }
    }
    return q;
  }
}

/* ---------- badan bertulang ---------- */
const enum Tl { model, pinggul, dada, kepala, rahang, perut, perut2, perut3, perut4, perut5, pkL, pkR, atL, atR, sbL, sbR, kaki, N = 28 }
const PINGGUL: V3 = [0, 0.98, 0], LEHER: V3 = [0, 1.7, 0.4], BAHU: V3 = [0.12, 1.52, 0.36], PANGKAL = 0.3, ATAS = 0.52;
/** kaki jalan: pangkal di pinggul, pijakan di lantai. Tengah kiri, tengah kanan, belakang kiri, belakang kanan. */
const KAKI: { d: 1 | -1; akar: V3; pijak: V3; f: number }[] = [{ d: 1, akar: [0.1, 0.96, 0.14], pijak: [0.74, 0, 0.56], f: 0 }, { d: -1, akar: [-0.1, 0.96, 0.14], pijak: [-0.74, 0, 0.56], f: 0.5 }, { d: 1, akar: [0.11, 0.95, -0.1], pijak: [0.84, 0, -0.52], f: 0.56 }, { d: -1, akar: [-0.11, 0.95, -0.1], pijak: [-0.84, 0, -0.52], f: 0.06 }];
const PAHA = 0.68, BETIS = 0.8, TAPAK = 0.17, RUAS = [0.24, 0.25, 0.24, 0.21, 0.24];

/** kulit bersegi dari cincin-cincin titik; tiap bidangnya datar dan punya terangnya sendiri, seperti potongan kaca. */
function faset(j: Jaring, C: V3[][], i: Info, tulang: number, ragam = 0.9) {
  const pusat = C.map((r) => r.reduce((a, b) => jumlah(a, b, 1 / r.length), [0, 0, 0] as V3)), n = C[0].length;
  for (let k = 0; k < C.length - 1; k++) for (let x = 0; x < n; x++) {
    const a = C[k][x], b = C[k][(x + 1) % n], c = C[k + 1][x], e = C[k + 1][(x + 1) % n], tengah = jumlah(jumlah(jumlah(jumlah([0, 0, 0], a, 0.25), b, 0.25), c, 0.25), e, 0.25), d1 = jumlah(e, a, -1), d2 = jumlah(c, b, -1); let nn = satuan(silang(d1, d2)); if (titik(nn, jumlah(tengah, jumlah(pusat[k], pusat[k + 1]), -0.5)) < 0) nn = [-nn[0], -nn[1], -nn[2]];
    const o = j.banyak, f = { ...i, geser: i.pola === POLA.sabit ? i.geser : (i.geser ?? 0) + (acak(o * 0.37 + k * 5.1) - 0.5) * ragam }, w = 1 / (C.length - 1); j.titik(a, nn, -1, k * w, f, tulang); j.titik(b, nn, 1, k * w, f, tulang); j.titik(c, nn, -1, (k + 1) * w, f, tulang); j.titik(e, nn, 1, (k + 1) * w, f, tulang); j.idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
  }
}
/** permata bulat bersegi. `bentuk(y)` mengubah lebar, tebal, dan maju di tiap ketinggian (-1..1). */
function permata(j: Jaring, c: V3, r: V3, a: number, b: number, i: Info, tulang: number, bentuk: (y: number) => V3 = () => [1, 1, 0], ragam?: number) {
  faset(j, Array.from({ length: b + 1 }, (_, y) => { const t = (y / b) * Math.PI, s = Math.max(0.004, Math.sin(t)), h = Math.cos(t), [x, z, m] = bentuk(h); return Array.from({ length: a }, (_, k): V3 => { const f = ((k + (y % 2) * 0.5) / a) * TAU; return [c[0] + Math.sin(f) * s * r[0] * x, c[1] + h * r[1], c[2] + Math.cos(f) * s * r[2] * z + m]; }); }), i, tulang, ragam);
}
/** bilah pisau: penampang belah ketupat di sepanjang garis P. `l` = arah lebarnya; sisi +l adalah mata pisaunya. */
function bilah(j: Jaring, P: V3[], lebar: number[], tebal: number, l: V3, i: Info, tulang: number) {
  const C = P.map((p, k): V3[] => { const d = satuan(jumlah(P[Math.min(P.length - 1, k + 1)], P[Math.max(0, k - 1)], -1)), n = satuan(silang(d, l)), s = satuan(silang(n, d)), w = lebar[k], h = Math.min(tebal, w * 0.7); return [jumlah(p, s, w), jumlah(jumlah(p, s, w * 0.35), n, h), jumlah(p, s, -w), jumlah(jumlah(p, s, w * 0.35), n, -h)]; });
  const o = j.info.length; faset(j, C, i, tulang); // bidang di sisi mata pisau diberi tanda supaya putih
  if (i.pola === POLA.sabit) for (let k = 0, q = o; q < j.info.length; k++, q += 16) for (let v = 0; v < 4; v++) j.info[q + v * 4 + 2] = k % 4 === 0 || k % 4 === 3 ? 1 : 0;
}
function badanDiam() {
  const j = new Jaring(), I = (bahan: number, bagian: number, pola = POLA.kaca, geser = 0): Info => ({ bahan, bagian, pola, geser });
  const batang = (P: V3[], R: number[], i: Info, tulang: number, segi = 6, gepeng = 1) => faset(j, P.map((p, k) => { const d = satuan(jumlah(P[Math.min(P.length - 1, k + 1)], P[Math.max(0, k - 1)], -1)), a = satuan(silang(d, Math.abs(d[0]) > 0.9 ? [0, 1, 0] : [1, 0, 0])), b = silang(d, a); return Array.from({ length: segi }, (_, x) => { const f = ((x + 0.5) / segi) * TAU; return jumlah(jumlah(p, a, Math.cos(f) * R[k] * gepeng), b, Math.sin(f) * R[k]); }); }), i, tulang);
  // pinggul dan dada panjang yang tegak
  permata(j, [0, 0.98, 0.02], [0.2, 0.18, 0.26], 7, 4, I(B.botol, 1), Tl.pinggul);
  batang([[0, 0.96, 0.06], [0, 1.08, 0.13], [0, 1.26, 0.215], [0, 1.44, 0.3], [0, 1.58, 0.36], [0, 1.67, 0.395]], [0.12, 0.155, 0.13, 0.175, 0.185, 0.085], I(B.botol, 2), Tl.dada, 6, 1.05);
  // tulang punggung kaca bening di sepanjang dada
  for (let i = 0; i < 4; i++) { const u = i / 3, y = antara(1.14, 1.56, u), z = antara(0.05, 0.21, u); bilah(j, [[0, y - 0.03, z + 0.03], [0, y + 0.05, z - 0.05], [0, y + 0.13 + 0.03 * i, z - 0.13 - 0.03 * i]], [0.05, 0.04, 0.002], 0.028, [0, 1, 0.4], I(i % 2 ? B.ungu : B.bening, 3 + (i % 2), POLA.serpih, 0.6), Tl.dada); }
  // pelindung bahu: dua daun kaca di tiap sisi
  for (const d of sisi) for (const [k, l] of [[0, 0.3], [1, 0.22]] as const) bilah(j, [[0.1 * d, 1.55 - k * 0.1, 0.31 - k * 0.04], [(0.1 + l * 0.5) * d, 1.62 - k * 0.12, 0.25 - k * 0.05], [(0.1 + l) * d, 1.74 - k * 0.2, 0.14 - k * 0.06]], [0.07, 0.075, 0.002], 0.03, [0, 0.4, 1], I(k ? B.ungu : B.botol, 5 + k, POLA.serpih, 0.5), Tl.dada);
  // kepala segitiga, dua mata besar di sudutnya, tajuk tiga bilah
  permata(j, [0, 0, 0], [0.22, 0.21, 0.145], 7, 5, I(B.botol, 7, POLA.kaca, 0.5), Tl.kepala, (y) => [y > 0 ? 1.15 : 1.1 + y * 0.85, 1 + (y < 0 ? 0.1 : 0), y < 0 ? -y * 0.07 : 0]);
  for (const d of sisi) { permata(j, [0.225 * d, 0.055, 0.025], [0.1, 0.155, 0.125], 12, 8, I(B.mata, 8, POLA.mata), Tl.kepala, () => [1, 1, 0], 0.2); bilah(j, [[0.08 * d, 0.13, -0.02], [0.15 * d, 0.26, -0.08], [0.16 * d, 0.4, -0.19]], [0.045, 0.04, 0.002], 0.024, [1, 0, 0], I(B.ungu, 9, POLA.serpih, 0.8), Tl.kepala); bilah(j, [[0.04 * d, -0.16, 0.07], [0.055 * d, -0.23, 0.1], [0.012 * d, -0.29, 0.1]], [0.022, 0.022, 0.002], 0.02, [1, 0, 0], I(B.bening, 11, POLA.serpih), Tl.rahang); }
  bilah(j, [[0, 0.14, 0.03], [0, 0.31, -0.01], [0, 0.44, -0.07], [0, 0.56, -0.17]], [0.05, 0.062, 0.045, 0.002], 0.03, [1, 0, 0], I(B.ambar, 10, POLA.serpih, 1.2), Tl.kepala);
  // perut beruas: jantung ambarnya terlihat menembus kaca
  let z = -0.1; RUAS.forEach((l, i) => { const r = [0.19, 0.24, 0.225, 0.175, 0.105][i]; permata(j, [0, 0.95, z - l * 0.5], [r, r * 0.92, l * 0.68], 7, 4, I(B.botol, 12 + i, POLA.perut, i % 2 ? 0.3 : -0.1), Tl.perut + i); if (i < 4) bilah(j, [[0, 1.0 + r * 0.7, z - l * 0.3], [0, 1.08 + r * 0.85, z - l * 0.95], [0, 1.1 + r * 0.8, z - l * 1.5]], [0.045, 0.035, 0.002], 0.024, [1, 0, 0], I(B.ungu, 17, POLA.serpih, 0.4), Tl.perut + i); z -= l; });
  for (const d of sisi) bilah(j, [[0.03 * d, 0.96, z + 0.08], [0.1 * d, 0.97, z - 0.08], [0.17 * d, 1.02, z - 0.24]], [0.03, 0.026, 0.002], 0.02, [0, 1, 0], I(B.bening, 18, POLA.serpih, 0.4), Tl.perut5);
  // lengan sabit: ruas dibuat dari pangkalnya ke arah +Y, +Z sisi durinya
  for (const d of sisi) { const o = d > 0 ? 0 : 1, b = d > 0 ? 20 : 24;
    batang([[0, 0, 0], [0, 0.1, 0.01], [0, 0.24, 0], [0, PANGKAL + 0.02, 0]], [0.065, 0.09, 0.07, 0.055], I(B.botol, b, POLA.kaca, 0.3), Tl.pkL + o);
    batang([[0, -0.02, 0], [0, 0.1, 0.025], [0, 0.24, 0.03], [0, 0.42, 0.005], [0, ATAS + 0.03, 0]], [0.06, 0.12, 0.115, 0.075, 0.05], I(B.botol, b + 1, POLA.kaca, 0.5), Tl.atL + o, 6, 0.72);
    for (let i = 0; i < 4; i++) { const y = 0.1 + i * 0.1; bilah(j, [[0, y, 0.08], [0, y + 0.02, 0.14], [0, y + 0.055, 0.19 - i * 0.012]], [0.022, 0.016, 0.002], 0.014, [0, 1, 0], I(B.ambar, b + 2, POLA.serpih, 1), Tl.atL + o); }
    bilah(j, [[0, -0.05, -0.01], [0, 0.1, -0.045], [0, 0.28, -0.04], [0, 0.45, 0.01], [0, 0.6, 0.1], [0, 0.7, 0.22]], [0.055, 0.1, 0.11, 0.095, 0.062, 0.002], 0.038, [0, 0, 1], I(B.bening, b + 3, POLA.sabit), Tl.sbL + o); }
  KAKI.forEach((_, i) => { const t = Tl.kaki + i * 3, b = 30 + i * 3; batang([[0, 0, 0], [0, 0.16, 0], [0, PAHA * 0.6, 0], [0, PAHA, 0]], [0.046, 0.068, 0.05, 0.04], I(B.botol, b, POLA.kaca, 0.2), t, 5); bilah(j, [[0, PAHA - 0.09, 0], [0, PAHA + 0.02, 0.045], [0, PAHA + 0.12, 0.05]], [0.045, 0.04, 0.002], 0.024, [0, 0, 1], I(B.ungu, b, POLA.serpih, 0.7), t); batang([[0, -0.01, 0], [0, BETIS * 0.4, 0], [0, BETIS, 0]], [0.05, 0.04, 0.02], I(B.bening, b + 1, POLA.kaca, -0.2), t + 1, 5); batang([[0, -0.01, 0], [0, TAPAK * 0.6, 0.004], [0, TAPAK, -0.005]], [0.03, 0.032, 0.006], I(B.botol, b + 2), t + 2, 4); });
  return j.geometri();
}

/* ---------- sayap, sungut, serpihan melayang ---------- */
const KIPAS = 7, MELAYANG = 5;
function lembaran() {
  const L = new Lembaran(), kipas = sisi.flatMap((d) => Array.from({ length: KIPAS }, (_, i) => ({ d, i, id: L.bulu({ bahan: B.botol, bagian: (d > 0 ? 50 : 60) + i, pola: POLA.kipas }) })));
  const tudung = sisi.map((d) => ({ d, id: L.bulu({ bahan: B.botol, bagian: d > 0 ? 58 : 68, pola: POLA.tudung }) })), sungut = sisi.map((d) => ({ d, id: L.pita({ bahan: B.botol, bagian: d > 0 ? 70 : 71, pola: POLA.sungut }, 12) }));
  const serpih = Array.from({ length: MELAYANG }, (_, i) => L.bulu({ bahan: [B.bening, B.mawar, B.ambar, B.ungu, B.bening][i], bagian: 74 + i, geser: 0.8, pola: POLA.serpih }));
  return { L, kipas, tudung, sungut, serpih, geo: L.jadi() };
}
/** [kecepatan, redaman] tiap bagian saat mengejar kunci geraknya. */
const LENTUR: Record<string, [number, number]> = { x: [2.6, 0.8], y: [3, 0.7], z: [2.8, 0.7], yaw: [3, 0.6], pitch: [2.6, 0.6], roll: [2.8, 0.6], dada: [2.9, 0.55], dadaY: [3, 0.6], hp: [5, 0.72], hy: [5.6, 0.8], hr: [5, 0.74], perut: [1.8, 0.42], perutY: [1.7, 0.42], sayap: [3.2, 0.55], getar: [4, 1], nyala: [3, 1], lebar: [3, 0.8], lipat: [3, 0.9], julur: [4, 0.9] }, LENTUR_LENGAN: Record<keyof Lengan, [number, number]> = { pangkal: [3.6, 0.62], atas: [3.4, 0.56], sabit: [3.2, 0.5], buka: [3.2, 0.62] }, NL = Object.keys(LENTUR_LENGAN) as (keyof Lengan)[];

/** nomor tulang yang dibidik kamera dekat. */
export const TULANG = { kepala: Tl.kepala as number, dada: Tl.dada as number, sabitKiri: Tl.sbL as number, sabitKanan: Tl.sbR as number };
export class Walangkaca extends Satwa {
  private lembar: ReturnType<typeof lembaran>; private kini: PoseWalang = { ...DASAR }; naluri = new Naluri(); private klipKini = "";
  private pegas = Object.fromEntries(Object.entries(LENTUR).map(([n, [f, c]]) => { const p = new Pegas(f, c); p.x = DASAR[n as "x"]; return [n, p]; })) as Record<string, Pegas>;
  private lengan = sisi.map((d) => Object.fromEntries(NL.map((n) => { const [f, c] = LENTUR_LENGAN[n], p = new Pegas(f * (d > 0 ? 1.05 : 0.95), c); p.x = DOA[n]; return [n, p]; })) as Record<keyof Lengan, Pegas>);
  /** pijakan tiap kaki di lantai; `u` = kemajuan langkahnya. */
  private pijak = KAKI.map((k) => ({ kini: [...k.pijak] as V3, dari: [...k.pijak] as V3, ke: [...k.pijak] as V3, u: 1 })); private langkahLagi = 1.4; private kakiLalu = 0;
  private sungut = sisi.map(() => ({ x: new Pegas(2.2, 0.28), y: new Pegas(2.4, 0.3), kx: 0, ky: 0, lagi: 0.5 })); private kepalaLalu?: V3;
  constructor(r: THREE.WebGLRenderer) {
    const l = lembaran(); super(r, { w: 368, h: 272, ox: 184, oy: 218, ppu: 64, besar: 1.05 }, Object.values(BAHAN), Tl.N, CAT, [badanDiam(), l.geo], Object.fromEntries(Object.entries(KLIP).map(([n, { count, fps, loop }]) => [n, { count, fps, loop }]))); this.lembar = l;
  }
  /** sejauh mana badannya berpindah di dunia sejak frame lalu, dalam arah hadapnya sendiri. */
  private dulu?: { x: number; z: number; h: number }; private jarak = 0;
  private geser(pos?: THREE.Vector3, hadap = 0) {
    const o = this.dulu; if (!pos) return; this.dulu = { x: pos.x, z: pos.z, h: hadap }; if (!o) return;
    const dx = (pos.x - o.x) / 1.05, dz = (pos.z - o.z) / 1.05, L = Math.hypot(dx, dz), dh = Math.atan2(Math.sin(hadap - o.h), Math.cos(hadap - o.h)); if (L > 1.2 || (L < 1e-5 && Math.abs(dh) < 1e-5)) return; this.jarak += L;
    // kaki tertinggal di tempatnya memijak: badannya yang bergerak, bukan lantainya
    const c = Math.cos(hadap), s = Math.sin(hadap), lx = dx * c - dz * s, lz = dx * s + dz * c, a = Math.cos(-dh), b = Math.sin(-dh); for (const f of this.pijak) for (const q of f.dari === f.kini ? [f.kini] : [f.kini, f.dari]) { const x = q[0] * a + q[2] * b, z = -q[0] * b + q[2] * a; q[0] = x - lx; q[2] = z - lz; }
  }
  pose(nama: string, t: number, dt: number, _kedip?: boolean, pos?: THREE.Vector3, hadap?: number) {
    const j0 = this.jarak; this.geser(pos, hadap);
    const K = KLIP[nama] ?? KLIP.idle; this.klipKini = nama; this.T += dt; if (nama === "run" && this.jarak > j0) t = (this.jarak / 1.32) % 1; const q: PoseWalang = { ...DASAR, ...K.f(t, t * TAU, this.T) }; if (K === KLIP.idle) this.naluri.isi(q, dt);
    const o = { ...q }; for (const n in LENTUR) o[n as "x"] = this.pegas[n].ke(q[n as "x"], dt, K.kaku); [o.kanan, o.kiri] = this.lengan.map((l, i) => Object.fromEntries(NL.map((n) => [n, l[n].ke((i ? q.kiri : q.kanan)[n], dt, K.lengan ?? K.kaku)])) as unknown as Lengan);
    o.sayap = jepit(o.sayap, 0, 1.06); this.kini = o; this.aturPijak(o, dt); this.bangun(dt);
  }
  private aturPijak(p: PoseWalang, dt: number) {
    const diam = this.klipKini === "idle", T = this.T, udara = p.lipat > 0.5; let sibuk = this.pijak.filter((f) => f.u < 1).length;
    this.pijak.forEach((f, i) => {
      const k = KAKI[i], b = 1 + 0.16 * p.lebar, dasar: V3 = [k.pijak[0] * b, 0, k.pijak[2] * b];
      if (p.ayun > 0) { const u = (p.fase + k.f) % 1, maju = u < 0.6 ? antara(1, -1, u / 0.6) : antara(-1, 1, halus((u - 0.6) / 0.4)), y = u < 0.6 ? 0 : Math.sin(((u - 0.6) / 0.4) * Math.PI) * 0.26; f.kini = [dasar[0], y, dasar[2] + maju * p.ayun]; f.dari = [...f.kini]; f.ke = dasar; f.u = 0; return; }
      if (udara || dt >= 0.5) { f.kini = [...dasar]; f.dari = [...dasar]; f.ke = dasar; f.u = 1; return; }
      // melangkah kalau pijakannya sudah terlalu jauh dari tempat yang nyaman; paling banyak dua kaki sekaligus
      const jauh = Math.hypot(f.kini[0] - dasar[0], f.kini[2] - dasar[2]); if (f.u >= 1 && (jauh > 0.9 || (sibuk < 2 && jauh > (diam ? 0.24 : 0.17)))) { f.dari = [...f.kini]; f.ke = dasar; f.u = 0; sibuk++; }
      if (f.u < 1) { if (!diam) f.ke = dasar; f.u = Math.min(1, f.u + dt / (diam ? 0.26 : 0.13)); const h = halus(f.u); f.kini = [antara(f.dari[0], f.ke[0], h), Math.sin(f.u * Math.PI) * 0.12, antara(f.dari[2], f.ke[2], h)]; }
    });
    if (diam && !sibuk && T > this.langkahLagi) { let i = Math.floor(Math.random() * 4); if (i === this.kakiLalu) i = (i + 1) % 4; this.kakiLalu = i; const f = this.pijak[i], k = KAKI[i].pijak; f.dari = [...f.kini]; f.ke = [k[0] + (Math.random() - 0.4) * 0.12 * KAKI[i].d, 0, k[2] + (Math.random() - 0.5) * 0.2]; f.u = 0; this.langkahLagi = T + (Math.random() < 0.4 ? 0.3 : 1.6 + Math.random() * 3); }
  }
  private bangun(dt: number) {
    const p = this.kini, T = this.T, { tulang, angka } = this.R, q = new THREE.Matrix4(), e = new THREE.Euler();
    const putar = (o: THREE.Matrix4, dari: THREE.Matrix4, c: V3, x: number, y: number, z: number, g: V3 = [0, 0, 0]) => o.copy(dari).multiply(q.makeTranslation(c[0] + g[0], c[1] + g[1], c[2] + g[2])).multiply(q.makeRotationFromEuler(e.set(x * RAD, y * RAD, z * RAD, "YXZ"))).multiply(q.makeTranslation(-c[0], -c[1], -c[2]));
    const di = (M: THREE.Matrix4, a: V3): V3 => { const m = M.elements; return [m[0] * a[0] + m[4] * a[1] + m[8] * a[2] + m[12], m[1] * a[0] + m[5] * a[1] + m[9] * a[2] + m[13], m[2] * a[0] + m[6] * a[1] + m[10] * a[2] + m[14]]; }, arahDi = (M: THREE.Matrix4, a: V3): V3 => { const m = M.elements; return satuan([m[0] * a[0] + m[4] * a[1] + m[8] * a[2], m[1] * a[0] + m[5] * a[1] + m[9] * a[2], m[2] * a[0] + m[6] * a[1] + m[10] * a[2]]); };
    tulang[0].identity(); const P = putar(tulang[Tl.pinggul], tulang[0], PINGGUL, p.pitch, p.yaw, p.roll, [p.x, p.y - 0.09, p.z]), D = putar(tulang[Tl.dada], P, [0, 1.0, 0.06], p.dada, p.dadaY, 0);
    // kepala: bertumpu di leher, menghadap lurus walau dadanya merunduk
    const H = tulang[Tl.kepala]; H.copy(D).multiply(q.makeTranslation(...LEHER)).multiply(q.makeRotationFromEuler(e.set((p.hp + 6) * RAD, p.hy * RAD, p.hr * RAD, "YXZ"))).multiply(q.makeTranslation(0, 0.13, 0.06)); putar(tulang[Tl.rahang], H, [0, -0.14, 0.04], 5 + 5 * Math.sin(T * 7) * jepit(usik(T * 0.9) * 2), 0, 0);
    // perut: rantai lentur, ujungnya paling melentik
    let M: THREE.Matrix4 = P, z = -0.1; for (let i = 0; i < 5; i++) { M = putar(tulang[Tl.perut + i], M, [0, 0.95, z], [8, -1, -4, -6, -8][i] * -1 + p.perut * [0.1, 0.18, 0.24, 0.26, 0.24][i] - (i === 0 ? 14 : 0), p.perutY * 0.24, 0); z -= RUAS[i]; }
    // lengan sabit
    sisi.forEach((d, s) => { const l = s ? p.kiri : p.kanan, o = d > 0 ? 0 : 1, ruas = (t: number, dari: V3, sudut: number, tambah: number): V3 => { tulang[t].copy(D).multiply(q.makeTranslation(...dari)).multiply(q.makeRotationFromEuler(e.set(0, (l.buka + tambah) * d * RAD, 0, "YXZ"))).multiply(q.makeRotationX((180 - sudut) * RAD)); return dari; };
      const maju = (dari: V3, sudut: number, tambah: number, pj: number): V3 => { const a = sudut * RAD, b = (l.buka + tambah) * d * RAD, h = Math.sin(a) * pj; return [dari[0] + Math.sin(b) * h, dari[1] - Math.cos(a) * pj, dari[2] + Math.cos(b) * h]; }, imbang = p.dada * 0.55; const A = ruas(Tl.pkL + o, [BAHU[0] * d, BAHU[1], BAHU[2]], l.pangkal + imbang, 0), S = ruas(Tl.atL + o, maju(A, l.pangkal + imbang, 0, PANGKAL), l.atas + imbang, 7); ruas(Tl.sbL + o, maju(S, l.atas + imbang, 7, ATAS), l.sabit + imbang, 2); });
    // kaki: lutut dihitung dari pinggul dan pijakannya
    KAKI.forEach((k, i) => { const h = di(P, k.akar), f0 = this.pijak[i].kini, f: V3 = f0[1] !== undefined ? [...f0] : k.pijak; const li = jepit(p.lipat), ju = jepit(p.julur); if (li > 0.001) { const g = di(P, [k.akar[0] + antara(0.34, 0.2 + (i < 2 ? 0.16 : 0), ju) * k.d, antara(0.42 + (i < 2 ? 0.1 : 0), 0.74 + (i < 2 ? -0.12 : 0.02), ju), k.akar[2] + antara(i < 2 ? 0.1 : -0.46, i < 2 ? -1.0 : -1.28, ju)]); for (let x = 0; x < 3; x++) f[x] = antara(f[x], g[x] + 0.012 * Math.sin(T * 9 + i * 2), li); }
      f[1] += 0.02; const dx = jumlah(f, h, -1), jauh = Math.min(PAHA + BETIS - 0.02, Math.max(0.3, Math.hypot(...dx))), u = satuan(dx), a = (PAHA * PAHA - BETIS * BETIS + jauh * jauh) / (2 * jauh), t = Math.sqrt(Math.max(0, PAHA * PAHA - a * a)), kutub: V3 = [k.d * 0.6, 1, i < 2 ? 0.12 : -0.3], w = satuan(jumlah(kutub, u, -titik(kutub, u))), lutut = jumlah(jumlah(h, u, a), w, t), ujung = jumlah(h, u, jauh);
      const pasang = (m: THREE.Matrix4, dari: V3, ke: V3, ref: V3) => { const y = satuan(jumlah(ke, dari, -1)), zz = satuan(jumlah(ref, y, -titik(ref, y))), x = silang(y, zz); m.set(x[0], y[0], zz[0], dari[0], x[1], y[1], zz[1], dari[1], x[2], y[2], zz[2], dari[2], 0, 0, 0, 1); };
      pasang(tulang[Tl.kaki + i * 3], h, lutut, [0, 1, 0.01]); pasang(tulang[Tl.kaki + i * 3 + 1], lutut, ujung, [k.d, 0.2, 0]); const luar = satuan([k.d, -0.06 - 0.7 * li - f0[1] * 2, i < 2 ? 0.5 : -0.4]); pasang(tulang[Tl.kaki + i * 3 + 2], ujung, jumlah(ujung, luar, 1), [0, 1, 0]); });
    angka.set(jepit(p.nyala, 0, 1.3), p.kilap, p.redup, p.retak);
    const { L, kipas, tudung, sungut, serpih } = this.lembar, B3 = (a: V3) => di(P, a), N3 = (a: V3) => arahDi(P, a), ka = p.sayap;
    const campur = (a: V3, b: V3, k: number): V3 => [antara(a[0], b[0], k), antara(a[1], b[1], k), antara(a[2], b[2], k)];
    // dengung: sayap kiri kanan bergetar berlawanan arah dengan gerak badan
    const dengung = (d: number, i: number) => p.getar * (Math.sin(T * 74 + i * 0.35) * 15 + Math.sin(T * 41 + d) * 3);
    for (const w of kipas) { const u = w.i / (KIPAS - 1), k = halus(jepit(ka * 1.35 - (KIPAS - 1 - w.i) * 0.055)), a = (antara(97, -34, u) + dengung(w.d, w.i) * (0.6 + 0.4 * ka) + 1.2 * usik(T * 0.8 + w.i * 3 + w.d * 9)) * RAD, buka: V3 = [Math.cos(a) * w.d, Math.sin(a), -0.24], arah = satuan(campur([0.1 * w.d, -0.1 + 0.012 * w.i, -1], buka, k)), muka = satuan(campur([0.3 * w.d, 1, 0], [-0.28 * w.d * Math.cos(a), 0.05 - 0.2 * Math.sin(a), 1], k));
      L.aturBulu(w.id, { akar: [(0.05 + 0.03 * k) * w.d, 1.13 - 0.004 * w.i + 0.05 * k, -0.06 - 0.02 * k + 0.004 * w.i], arah, muka, panjang: [1.18, 1.34, 1.4, 1.36, 1.24, 1.06, 0.86][w.i] * antara(0.86, 1, k), lebar: antara(0.17, 0.42, k), runcing: 0.8, cekung: -0.05 * k - 0.004 * dengung(w.d, w.i) * k }, B3, N3); }
    for (const w of tudung) { const k = halus(jepit(ka * 1.25)), a = (-52 + dengung(w.d, 3) * 0.5) * RAD, arah = satuan(campur([0.09 * w.d, -0.13, -1], [Math.cos(a) * w.d, Math.sin(a), -0.55], k)); L.aturBulu(w.id, { akar: [0.075 * w.d, 1.16, -0.02], arah, muka: satuan(campur([0.55 * w.d, 1, 0], [0.1 * w.d, 0.5, 1], k)), panjang: 1.24, lebar: 0.36, runcing: 0.6, lentik: 0.03 * w.d, cekung: 0.03 }, B3, N3); }
    // sungut: dua cambuk tipis yang tertinggal dari gerak kepala dan menyentil sendiri
    const kp = di(H, [0, 0.1, 0]), v: V3 = this.kepalaLalu && dt > 0 && dt < 0.2 ? [(kp[0] - this.kepalaLalu[0]) / dt, (kp[1] - this.kepalaLalu[1]) / dt, (kp[2] - this.kepalaLalu[2]) / dt] : [0, 0, 0]; this.kepalaLalu = kp;
    sungut.forEach((s, i) => { const c = this.sungut[i]; if (T > c.lagi) { c.kx = (Math.random() - 0.5) * 0.7; c.ky = (Math.random() - 0.5) * 0.6; c.lagi = T + 0.25 + Math.random() * 1.5; } const x = c.x.ke(jepit(c.kx - v[0] * 0.12, -1, 1), dt), y = c.y.ke(jepit(c.ky - (v[1] + v[2]) * 0.12, -1, 1), dt), Q: V3[] = []; for (let k = 0; k < 12; k++) { const u = k / 11; Q.push(di(H, [s.d * (0.07 + 0.36 * u + 0.12 * Math.sin(u * 3)) + x * u * u * 0.3, 0.13 + 0.62 * Math.sin(u * 1.75) - 0.12 * u * u + y * u * u * 0.3, 0.09 + 0.34 * u * u + 0.06 * Math.sin(T * 3 - u * 4 + i) * u])); } L.aturPita(s.id, Q, (u) => antara(0.016, 0.009, u) + (u > 0.82 ? 0.014 : 0)); });
    // serpihan kaca yang mengitari punggungnya; makin menyala makin cepat dan makin tinggi
    serpih.forEach((id, i) => { const a = (i / MELAYANG) * TAU + T * (0.35 + 0) , r = 0.5 + 0.1 * Math.sin(i * 2.4) + 0.25 * ka, y = 1.2 + 0.22 * Math.sin(T * 0.9 + i * 2.1) + 0.3 * ka, t = T * 0.9 + i * 1.7; L.aturBulu(id, { akar: di(P, [Math.sin(a) * r, y, Math.cos(a) * r * 0.8 - 0.3]), arah: satuan([Math.sin(t) * 0.35, 1, Math.cos(t) * 0.3]), muka: satuan([Math.cos(t * 1.3), 0.2, Math.sin(t * 1.3)]), panjang: 0.15 + 0.05 * acak(i), lebar: 0.085, runcing: 0.45 }, (o) => o, (o) => o); });
    L.selesai();
  }
}
