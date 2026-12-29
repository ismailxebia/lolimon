/** MUKA GOA KERAMAT di Desa Bambu: seluruh tebingnya satu wajah penjaga raksasa, dan mulutnya adalah goanya. Tinggi pahatannya dipakai membentuk geometri,
 *  warnanya menyusul dari bentuk itu, jadi batu liar, wajah, dan relief kecil di pinggirnya benar-benar satu bongkah. Sengaja tidak kembar: sisi kanannya
 *  sudah gompal. 32 piksel per satuan. */
import { fbm, h2, paint, pick, vnoise, type Tex } from "../textures";
import { PALET, pal } from "./cat";

/** `x0` = kolom di tengah ambang, `y0` = baris lantainya. */
export const MUKA = { w: 304, h: 216, x0: 152, y0: 202 };
/** mulut goa: setengah lebar dan tinggi tiangnya (satuan); di atasnya setengah lingkaran. */
export const MULUT = { r: 1.18, y: 1.32 };
/** medali teratai ketujuh tidak di dinding: ia dipahat di batu penutupnya. Gambarnya menumpang di bidang mulut goa. */
export const MEDALI = { x: 152, y: 168, r: 25 };
/** enam teratai di ikat kepalanya. */
const ENAM = [0.42, 1.04, 1.64].flatMap((x) => [[-x, 5.0 - 0.09 * x * x], [x, 5.0 - 0.09 * x * x]]);
/** sisa warna cat yang sudah pudar: tanah merah di bibir dan alis, giok di mata, gading di gigi. */
const MERAH = pal("#3d2a29", "#5e3a33", "#7f4f41", "#9c6a55", "#b98a70", "#d0ab8f"), GIOK = pal("#27332f", "#3d4f47", "#586f60", "#7c917a", "#aab698");
const HANGAT = pal("#33302f", "#514b45", "#706758", "#8f836c", "#ada084", "#c9bc9c", "#e2d8bb");
const BATU = pal("#2f3036", "#494a4e", "#66655f", "#838075", "#a29d8d", "#c0b9a5", "#dcd5c0");

const jepit = (x: number) => Math.min(1, Math.max(0, x)), mod = (a: number, n: number) => ((a % n) + n) % n, kubah = (d: number) => Math.sqrt(Math.max(0, 1 - d * d));
const halus = (a: number, b: number, x: number) => { const t = jepit((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** kelopak runcing bertulang: pangkal di (0, 0), arah a, panjang L, setengah lebar B. */
function kelopak(x: number, y: number, a: number, L: number, B: number) { const u = x * Math.cos(a) + y * Math.sin(a), v = -x * Math.sin(a) + y * Math.cos(a), t = u / L; if (t < 0 || t > 1) return 0; const w = B * Math.sin(Math.PI * Math.pow(t, 0.72)), q = Math.abs(v) / Math.max(w, 0.01); return q > 1 ? 0 : 0.35 + 0.65 * kubah(q * 0.94) - (Math.abs(v) < 0.6 && t < 0.86 ? 0.28 : 0); }
/** awan dan ombak: batang yang melingkar masuk. */
function pilin(x: number, y: number, R: number, arah: number) { const r = Math.hypot(x, y) / R; if (r > 1.1) return 0; if (r < 0.28) return 0.6 + 0.4 * kubah(r / 0.28); const a = (Math.atan2(y, x * arah) / (Math.PI * 2) + 1) % 1, k = Math.abs(mod(r * 1.55 - a, 1) - 0.5) * 2; return k > 0.42 ? 0.45 + 0.55 * kubah(((1 - k) / 0.58) * 0.9) : 0; }
/** ruas tebal dari a ke b, membulat. */
function lengan(x: number, y: number, ax: number, ay: number, bx: number, by: number, r: number) { const u = bx - ax, v = by - ay, t = jepit(((x - ax) * u + (y - ay) * v) / (u * u + v * v)), d = Math.hypot(x - ax - u * t, y - ay - v * t) / r; return d > 1 ? 0 : 0.5 + 0.5 * kubah(d); }
const bulat = (x: number, y: number, rx: number, ry = rx) => { const d = Math.hypot(x / rx, y / ry); return d > 1 ? 0 : 0.4 + 0.6 * kubah(d); };
/** teratai delapan kelopak rangkap, jari-jari R. */
export function teratai(x: number, y: number, R: number) { const r = Math.hypot(x, y) / R; if (r > 1) return 0; if (r > 0.88) return 0.62; let h = 0.12; for (let i = 0; i < 8; i++) { const a = kelopak(x, y, ((i + 0.5) / 8) * Math.PI * 2, R * 0.86, R * 0.22), b = kelopak(x, y, (i / 8) * Math.PI * 2, R * 0.64, R * 0.2); if (a) h = Math.max(h, 0.2 + a * 0.4); if (b) h = Math.max(h, 0.42 + b * 0.4); } return r < 0.22 ? 0.72 + 0.28 * kubah(r / 0.22) : h; }
/** riak kali: sisik berlapis di dasar kedua relief. */
const ombak = (x: number, y: number) => { const b = Math.floor(y / 5), u = mod(x + (b % 2) * 5, 10) - 5, v = y - b * 5, d = Math.hypot(u, v) / 5.6; return 0.2 + (d < 1 ? 0.34 * (1 - Math.abs(mod(d * 2.4, 1) - 0.5)) : 0.06); };
const gunung = (x: number, y: number, cx: number, dasar: number, t: number, l: number) => { const q = 1 - Math.abs(x - cx) / l, p = dasar + t * Math.pow(Math.max(0, q), 1.25) + Math.sin(x * 1.3) * 0.9; return q > 0 && y > dasar && y < p ? 0.24 + 0.2 * jepit((p - y) / 9) - (p - y > 2 && mod(Math.abs(x - cx) * 0.8 + y, 7) < 1.3 ? 0.09 : 0) : 0; };

/** x dari tengah panel, y dari bawah; panel 58 x 76. */
const RELIEF: ((x: number, y: number) => number)[] = [
  // pertapa bersila di atas teratai, dikelilingi pancaran, gunung, dan awan
  (x, y) => {
    let h = y < 12 ? ombak(x, y) : Math.max(gunung(x, y, -17, 11, 34, 15), gunung(x, y, 17, 11, 30, 15));
    const r = Math.hypot(x, y - 45), a = Math.atan2(y - 45, x); if (r < 21) h = r > 18.5 ? 0.5 : r > 11 ? (Math.abs(mod((a * 10) / Math.PI, 1) - 0.5) < 0.3 ? 0.42 : 0.16) : 0.2;
    for (const [px, py, R, s] of [[-20, 64, 6.5, 1], [20, 64, 6.5, -1], [-11, 69, 4.6, 1], [11, 69, 4.6, -1]]) h = Math.max(h, 0.62 * pilin(x - px, y - py, R, s));
    for (let i = -3; i <= 3; i++) h = Math.max(h, 0.3 + 0.4 * kelopak(x - i * 4.6, y - 9, Math.PI / 2 - i * 0.16, 11, 4) - (kelopak(x - i * 4.6, y - 9, Math.PI / 2 - i * 0.16, 11, 4) ? 0 : 0.3));
    const tubuh = Math.max(bulat(x, y - 22, 17, 5.4) * 0.82, lengan(x, y, 0, 24, 0, 35, 8) * 0.84, bulat(x, y - 37, 10, 4) * 0.84, lengan(x, y, -9.5, 36, -12, 27, 3) * 0.9, lengan(x, y, 9.5, 36, 12, 27, 3) * 0.9, lengan(x, y, -12, 27, -1, 25, 2.8) * 0.96, lengan(x, y, 12, 27, 1, 25, 2.8) * 0.96, bulat(x, y - 47, 6.2, 7) * 0.96, bulat(x, y - 55.5, 3.8, 3) * 0.9, bulat(x, y - 59, 2) * 0.86);
    if (tubuh) { h = Math.max(h, tubuh); if (Math.abs(y - 47) < 0.8 && Math.abs(Math.abs(x) - 2.4) < 1.5) h -= 0.3; if (Math.abs(y - 51.5) < 0.9 && Math.abs(x) < 6) h -= 0.22; if (Math.abs(y - 32 - x * 0.7) < 0.9 && Math.abs(x) < 8 && y < 39 && y > 27) h -= 0.2; } return h;
  },
  // asal desa: gunung, bulan penuh, rumpun bambu, sebuah rumah, dan kali yang turun
  (x, y) => {
    let h = y < 15 ? ombak(x, y) : Math.max(gunung(x, y, 12, 14, 42, 26), gunung(x, y, -6, 14, 24, 22)); const r = Math.hypot(x - 13, y - 61); if (r < 11) h = r < 7.5 ? 0.4 + 0.5 * kubah(r / 7.5) : r > 9 ? 0.46 : 0.1;
    h = Math.max(h, 0.55 * pilin(x - 1, y - 67, 5, 1), 0.5 * pilin(x - 24, y - 45, 4.6, -1));
    for (const [cx, m, t] of [[-23, 0.03, 70], [-17, -0.02, 73], [-11, 0.05, 62]]) { const u = x - cx - m * (y - 14); if (y > 13 && y < t && Math.abs(u) < 2.1) h = Math.max(h, mod(y + cx, 10) < 1.4 ? 0.4 : 0.5 + 0.4 * kubah(u / 2.1)); for (let i = 0; i < 4; i++) { const by = t - 1 - i * 13 + cx * 0.2, s = i % 2 ? 1 : -1; for (const w of [0.25, -0.5]) h = Math.max(h, 0.9 * kelopak(x - cx - m * (by - 14), y - by, s > 0 ? w : Math.PI - w, 11, 1.9)); } }
    const ax = Math.abs(x - 13); if (y >= 14 && y < 24 && ax < 8) h = ax < 2.2 && y < 21 ? 0.26 : 0.56 - (mod(x, 4) < 1 ? 0.1 : 0); if (y >= 23 && y < 34 && ax < 13 - (y - 23) * 0.95) h = 0.76 - (mod(y, 3) < 1 ? 0.14 : 0); return h;
  },
];

/** alis dan jari: rantai ruas yang mengecil ke ujung. */
function rantai(x: number, y: number, P: number[][]) { let h = 0; for (let i = 1; i < P.length; i++) { const [a, b, r] = P[i - 1], [c, d, q] = P[i]; h = Math.max(h, lengan(x, y, a, b, c, d, (r + q) / 2)); } return h; }
const ALIS = [[0.3, 3.62, 0.17], [0.85, 4.12, 0.25], [1.6, 4.4, 0.26], [2.3, 4.3, 0.22], [2.76, 4.6, 0.15]];
/** ujung empat jari (dari bawah) yang mencengkeram tepi mulutnya. */
const JARI = [[1.96, 0.42], [1.86, 0.86], [1.9, 1.3], [2.04, 1.72]];
type Cat = 0 | 1 | 2;
/** wajahnya, dalam satuan ke depan; `cat` = 1 bekas merah, 2 bekas giok. */
function wajah(u: number, v: number): [number, number, Cat] {
  const a = Math.abs(u), kanan = u > 0, dasar = 0.62 * Math.max(0, 1 - (u / 3.9) ** 2 - ((v - 2.7) / 3.9) ** 2) ** 1.2; let h = dasar, cat: Cat = 0;
  const naik = (t: number, c: Cat = 0) => { if (t > 0 && dasar + t > h) { h = dasar + t; cat = c; } };
  const jauh = (v > MULUT.y ? Math.hypot(u, v - MULUT.y) : a) - MULUT.r;
  // bibir tebal bergaris, lalu kumis yang berujung pilin
  if (jauh < 0.4) naik(0.36 * kubah((jauh - 0.19) / 0.22) - (Math.abs(jauh - 0.26) < 0.025 ? 0.12 : 0), 1);
  naik(0.34 * rantai(a, v, [[0.35, 2.92, 0.14], [1.0, 2.86, 0.17], [1.72, 2.5, 0.16]])); naik(0.36 * pilin(a - 2.12, v - 2.42, 0.44, -1)); naik(0.24 * pilin(a - 2.72, v - 2.72, 0.3, 1));
  // hidung lebar dengan lubangnya
  naik(0.66 * bulat(u, v - 3.12, 0.36, 0.34)); naik(0.52 * bulat(a - 0.36, v - 3.02, 0.24, 0.21)); naik(0.46 * lengan(u, v, 0, 3.3, 0, 3.95, 0.17)); if (Math.hypot((a - 0.27) / 0.1, (v - 2.93) / 0.07) < 1) { h -= 0.26; cat = 0; }
  // mata melotot; yang kanan retak dan separuhnya sudah hilang
  const e = Math.hypot((a - 1.2) / 1.12, (v - 3.54) * (v > 3.54 ? 1.25 : 1.12) + (a - 1.2) * -0.16), pecah = kanan && v < 3.6 - (a - 1.2) * 0.8 + 0.06 * Math.sin(v * 31);
  if (e < 0.62) naik(e < 0.44 ? (pecah ? 0.16 + 0.1 * vnoise(u * 9, v * 9, 40, 231) : 0.24 + 0.5 * kubah(e / 0.46) - (Math.abs(e - 0.17) < 0.035 ? 0.09 : 0)) : 0.4 - (Math.abs(e - 0.53) < 0.02 ? 0.12 : 0), e < 0.44 && !pecah && e > 0.17 ? 2 : 0); if (e < 0.12 && !pecah) h -= 0.34;
  // alis lidah api
  { const k = rantai(a, v, ALIS); if (k) naik(0.62 * k - (Math.abs(mod(a * 5.5 - v * 7 + 0.3 * Math.sin(a * 9), 1) - 0.5) < 0.13 ? 0.11 : 0), 1); } naik(0.6 * pilin(a - 2.5, v - 4.86, 0.36, -1), 1); for (const [x, y, w, L] of [[0.7, 3.98, 2.1, 0.62], [1.2, 4.3, 1.8, 0.62], [1.85, 4.36, 1.5, 0.66]]) naik(0.42 * kelopak((a - x) * 32, (v - y) * 32, w, L * 32, 4.6), 1);
  naik(0.4 * kelopak(u * 32, (v - 4.0) * 32, Math.PI / 2, 22, 8)); // urna di dahi
  // ikat kepala dan mahkotanya
  const p = v - (5.0 - 0.09 * u * u); if (a < 2.1 && Math.abs(p) < 0.31) naik(Math.abs(p) > 0.24 ? 0.34 : 0.2); for (const [x, y] of ENAM) { const t = teratai((u - x) * 32, (v - y) * 32, 7.6); if (t) naik(0.2 + 0.24 * t); }
  for (let i = -3; i <= 3; i++) if (i !== 2) naik(0.36 * kelopak((u - i * 0.42) * 32, (v - 5.26 + 0.05 * i * i) * 32, Math.PI / 2 - i * 0.2, (0.98 - 0.1 * Math.abs(i)) * 32, 8.5));
  // telapak dan jari yang membuka tebing; satu jari kanan sudah patah
  naik(0.42 * bulat(a - 3.3, v - 1.08, 0.72, 0.86)); JARI.forEach(([x, y], i) => { const X = kanan && i === 2 ? 2.62 : x, L = lengan(a, v, 3.2, 0.62 + i * 0.32, X, y, 0.205); if (L) naik(0.62 * L - (Math.abs(a - X - 0.42) < 0.025 || Math.abs(a - X - 0.5) < 0.02 ? 0.09 : 0)); if (X === x) naik(0.74 * bulat(a - x - 0.03, v - y, 0.13, 0.11)); });
  // keriput pipi dan dahi, mengikuti lengkung wajahnya
  if (h - dasar < 0.02) { const q = Math.hypot(u / 1.05, v - 3.1) * 3.4 + 0.5 * vnoise(u * 1.5 + 9, v * 1.5, 40, 235); if (Math.abs(mod(q, 1) - 0.5) < 0.1) h -= 0.07; }
  naik(0.26 * pilin(a - 2.42, v - 3.4, 0.34, 1)); naik(0.2 * pilin(a - 2.9, v - 3.75, 0.26, -1));
  return [h, jauh, cat];
}
/** relief kecil di pinggir, di ketinggian yang berbeda: [tengah, kaki, skala]. */
const PINGGIR = [[-3.74, 2.5, 0.76], [3.78, 2.86, 0.7]];
/** tinggi pahatan (satuan ke depan) di satu piksel; `liar` = 1 di batu yang tidak dipahat. */
function bentuk(px: number, py: number): [number, number, Cat] {
  const u = (px + 0.5 - MUKA.x0) / 32, v = (MUKA.y0 - py - 0.5) / 32, n = fbm(px / 11, py / 11, 40, 211), b = fbm(px / 46, py / 46, 12, 213), s = vnoise(px / 30, py / 6.5, 40, 217);
  const [w, jauh, c] = wajah(u, v); if (jauh < 0) return [teratai(px - MEDALI.x, py - MEDALI.y, MEDALI.r) * 0.2, 0, 0];
  // batu liar: lapis-lapis miring dan bongkah yang menonjol; menggerus wajahnya dari pinggir, paling banyak di kanan atas
  const kasar = 0.5 + (b - 0.5) * 1.9 + (s - 0.5) * 0.34 + (n - 0.5) * 0.34 + 0.3 * halus(3.0, 4.4, Math.abs(u));
  const tepi = Math.max(Math.hypot(u / 3.55, (v - 2.6) / 3.45) - 1, u > 0 ? (u * 0.75 + v - 5.9) * 0.4 : -1), liar = halus(-0.03, 0.16, tepi + (b - 0.5) * 0.42 + (n - 0.5) * 0.12);
  let h = (w + (n - 0.5) * 0.05 + 0.08) * (1 - liar) + kasar * liar, L = liar, cat: Cat = liar > 0.35 ? 0 : c;
  for (const [i, [x0, y0, k]] of PINGGIR.entries()) { const x = ((u - x0) * 32) / k, y = ((v - y0) * 32) / k, ax = Math.abs(x), puncak = 76 - Math.max(0, ax - 8) ** 2 * 0.035, dlm = Math.min(29 - ax, y, puncak - y) + (n - 0.5) * (i ? 26 : 5); if (dlm > 0) { const m = halus(0, 5, dlm); h = h * (1 - m) + (0.42 + 0.3 * RELIEF[i](x, y)) * m; L *= 1 - m; } else if (dlm > -4) { h += 0.1; } }
  const aus = halus(0.6, 0.74, b * 0.6 + n * 0.45); if (cat !== 2) h -= 0.16 * aus * (1 - L);
  return [h, L, cat];
}
function kabur(T: Float32Array, w: number, h: number, r: number) { const o = new Float32Array(w * h), q = new Float32Array(w * h); for (const [A, B, dx, dy] of [[T, q, 1, 0], [q, o, 0, 1]] as const) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, n = 0; for (let i = -r; i <= r; i++) { const X = x + i * dx, Y = y + i * dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; s += A[Y * w + X]; n++; } B[y * w + x] = s / n; } return o; }

export interface MukaGoa { map: Tex; tinggi: Float32Array }
export function lukisGoa(): MukaGoa {
  const { w, h } = MUKA, T = new Float32Array(w * h), L = new Float32Array(w * h), C = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const [t, l, c] = bentuk(x, y), i = y * w + x; T[i] = t; L[i] = l; C[i] = c; }
  const k2 = kabur(T, w, h, 2), k7 = kabur(T, w, h, 8);
  const map = paint(w, h, (x, y) => {
    const i = y * w + x, l = L[i], batas = (q: number) => Math.max(-1, Math.min(1, q)), rusuk = batas((T[i] - k2[i]) * 5.5), celah = batas((k7[i] - T[i]) * 2.4), n = fbm(x / 7, y / 7, 44, 221), b = fbm(x / 27, y / 27, 14, 223), g = h2(x, y, 225), v = (MUKA.y0 - y) / 32, retak = Math.abs(vnoise(x / 17, y / 21, 40, 227) - 0.5) < 0.014 && b > 0.47;
    // lelehan air: lajur gelap yang turun dari tepi atas; lumut berkumpul di celah, di atas tonjolan, dan di kaki
    const lajur = vnoise(x / 4.5, y / 70, 80, 229), atas = y > 1 && T[i] - T[i - w * 2] > 0.09 ? 0.26 : 0, basah = Math.max(0, celah) * 0.5 + atas + (lajur > 0.62 ? 0.2 : 0) + b * 0.62 + n * 0.3 + 0.26 * halus(1.0, 0, v) + l * 0.06;
    if (basah > 0.94 && n > 0.36 && g > 0.08) return { c: pick(PALET.LUMUT, 0.2 + n * 0.5 + rusuk * 0.35), h: T[i] * 9 };
    const t = 0.54 + rusuk * 0.8 - Math.max(0, celah) * 0.55 + Math.max(0, -celah) * 0.12 + (n - 0.5) * 0.34 + (b - 0.5) * 0.26 - (lajur > 0.66 ? 0.09 : 0) + (g > 0.95 ? 0.1 : g < 0.05 ? -0.12 : 0);
    // catnya tinggal di tempat yang terlindung; batu liar lebih dingin daripada batu yang pernah dipahat, dengan bercak lumut kerak
    const sisa = C[i] && n * 0.6 + b * 0.5 < (C[i] === 2 ? 0.62 : 0.52), kerak = l > 0.4 && fbm(x / 5, y / 5, 60, 233) > 0.73, w0 = sisa ? (C[i] === 2 ? GIOK : MERAH) : kerak ? MERAH : l > 0.45 + (n - 0.5) * 0.5 ? BATU : HANGAT;
    return { c: pick(w0, retak ? 0.08 : t + (kerak ? 0.15 : 0)), h: T[i] * 9 - (retak ? 0.8 : 0) };
  }, false, 1.4);
  return { map, tinggi: T };
}
