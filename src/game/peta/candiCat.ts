/** CAT Candi Wening: lantai ubin batu dengan kain batik dan lukisan surya, batu andesit berelief, undakan, dan stupa. Piksel dan paletnya sekeluarga dengan kampung. */
import { fbm, finish, h2, hx, mod, paint, pick, rng, vnoise, type RGB, type Tex } from "../textures";
import { PALET, pal, petak, PPU, vo } from "./cat";
import type { Halangan } from "./denah";
import * as C from "./denahCandi";
import { LEMBAR } from "./reliefCandi";

/** andesit tersiram matahari sore: celahnya ungu tua, mukanya abu hangat, bibirnya krem. */
const BATU = pal("#2a2c38", "#444650", "#65656a", "#88847e", "#aca392", "#cfc2a8", "#ecdfc4");
const LANTAI = pal("#2e303c", "#4f525c", "#737274", "#969086", "#b8ae9a", "#d5c9b0", "#ece0c4");
const TANAH = pal("#4a3530", "#664a38", "#86623f", "#a68054", "#c49f6a", "#dcbf87", "#eed9a8");
const HIJAU = pal("#1f3f3a", "#2f5a3a", "#4c763a", "#70953e", "#98b248", "#c2c65a", "#e6da84");
const MERAH = pal("#4e1420", "#6f1d24", "#93292a", "#b43c30", "#cf5a3e"), EMAS = pal("#8a5a26", "#b9842f", "#dcae48", "#f4d47c");
const SERASAH = pal("#a8432f", "#d08a3c", "#e8c060", "#f6e2b0", "#f3b6b0", "#fff2dc");
const lumut = (n: number) => pick(PALET.LUMUT, n);

/** ubin berselang dalam baris: [nomor ubin, jarak ke tepi terdekat, dx, dy]. Panjangnya acak menurut barisnya. */
const ub: [number, number, number, number] = [0, 0, 0, 0];
function ubin(x: number, y: number, tb: number, lb: number, s: number) {
  const r = Math.floor(y / tb), ly = y - r * tb, g = h2(r, 1, s) * lb, k = Math.floor((x + g) / lb), a = k * lb - g + (h2(r, k, s + 1) - 0.5) * lb * 0.42, b = (k + 1) * lb - g + (h2(r, k + 1, s + 1) - 0.5) * lb * 0.42;
  const [kr, kn, id] = x < a ? [(k) * lb - lb - g + (h2(r, k - 1, s + 1) - 0.5) * lb * 0.42, a, k - 1] : x >= b ? [b, (k + 2) * lb - g + (h2(r, k + 2, s + 1) - 0.5) * lb * 0.42, k + 1] : [a, b, k];
  const lx = x - kr, w = kn - kr, ex = Math.min(lx, w - lx), ey = Math.min(ly, tb - ly); ub[0] = h2(r, id, s + 2); ub[1] = Math.min(ex, ey, (ex + ey) * 0.62); ub[2] = lx / w; ub[3] = ly / tb;
}
/** satu titik batu lantai menurut ubin yang baru dihitung. */
function batuLantai(n: number, b: number, r: number, celah: number, hijau: number): { c: RGB; h: number } {
  const [id, e, u, v] = ub; if (e < celah) return { c: hijau > 0.52 ? lumut(0.1 + n * 0.5) : pick(LANTAI, 0.03 + n * 0.16), h: 0 };
  let t = 0.47 + (id - 0.5) * 0.24 + (n - 0.5) * 0.34 + (b - 0.5) * 0.4; if (e < celah + 1.3) t += v < 0.3 || u < 0.14 ? 0.12 : v > 0.72 ? -0.14 : 0; if (r > 0.965) t += 0.12; else if (r < 0.03) t -= 0.13;
  return { c: pick(LANTAI, t), h: 0.62 + id * 0.22 + n * 0.2 };
}
/** kain batik: pinggir emas, tumpal di kedua ujung, kawung di tengah. u, v dalam piksel dari tengah dan dari ujung depan. */
function kain(u: number, v: number, panjang: number, n: number): RGB {
  const W = C.KAIN.w * PPU, a = Math.abs(u), ujung = Math.min(v, panjang - v), tepi = Math.min(W - a, ujung), g = (t: number) => pick(EMAS, t + (n - 0.5) * 0.5);
  if (tepi < 2) return g(0.3); if (tepi < 5) return pick(MERAH, 0.12 + n * 0.2); if (tepi < 6.5) return g(0.75);
  if (tepi < 14) { const q = W - a < ujung ? v : u + 400, m = mod(q, 10) - 5, k = (tepi - 10.2) / 3.6; return Math.abs(m) / 4.2 + Math.abs(k) < 1 && Math.abs(m) / 4.2 + Math.abs(k) > 0.42 ? g(0.6) : pick(MERAH, 0.2 + n * 0.25); }
  if (tepi < 15.5) return g(0.55);
  if (ujung < 40) { const p = mod(u + 9, 18) - 9, t = (ujung - 16) / 23; if (Math.abs(p) < 8.4 * (1 - t)) { const d = 8.4 * (1 - t) - Math.abs(p); return d < 1.4 ? g(0.8) : d < 3 ? pick(MERAH, 0.1) : Math.abs(p) < 1.2 && t < 0.62 ? g(0.6) : pick(MERAH, 0.5 + n * 0.2); } }
  // kawung: empat kelopak lonjong mengelilingi satu titik
  const x = mod(u + 8, 16) - 8, y = mod(v, 16) - 8, e1 = Math.hypot((Math.abs(x) - 4) * 0.7071 - (Math.abs(y) - 4) * 0.7071, ((Math.abs(x) - 4) * 0.7071 + (Math.abs(y) - 4) * 0.7071) / 1.7);
  if (Math.abs(x) + Math.abs(y) < 1.6) return g(0.7); return e1 < 1.2 ? pick(MERAH, 0.12) : e1 < 2.4 ? g(0.5 + n * 0.2) : pick(MERAH, 0.42 + (n - 0.5) * 0.5);
}
/** lukisan surya: teratai di pusat, delapan berkas, dan dua lingkar pahatan batu. 0 = dasar, 1 = menonjol; negatif = di luar. */
function surya(x: number, z: number) {
  const r = Math.hypot(x, z) / C.SURYA.r, a = Math.atan2(z, x); if (r > 1) return -1; if (r > 0.955) return 0; if (r > 0.86) return mod(a * 14 / Math.PI, 1) < 0.12 ? 0 : 1; if (r > 0.82) return 0;
  const s = Math.abs(mod(a / (Math.PI / 4) + 0.5, 1) - 0.5) * 2, t = Math.abs(mod(a / (Math.PI / 4), 1) - 0.5) * 2;
  if (r > 0.4) { const p = 1 - (r - 0.4) / 0.42; return s < 0.62 * p ? (s < 0.07 ? 0.35 : 1) : t < 0.42 * p - 0.1 && r > 0.44 ? 0.8 : 0; }
  if (r > 0.35) return 0; if (r > 0.29) return 1; const k = Math.abs(Math.cos(a * 4)); return r < 0.075 ? 1 : r < 0.1 ? 0 : r < 0.13 + 0.13 * Math.sqrt(k) ? (k < 0.16 ? 0 : 0.85) : 0;
}

export async function catCandi(rintang: Halangan, pohon: { x: number; z: number; r: number }[], jeda: () => Promise<void>) {
  const w = (C.X1 - C.X0) * PPU, h = (C.Z1 - C.Z0) * PPU, col = new Uint8Array(w * h * 4), nrm = new Uint8Array(w * h * 4), hh = new Float32Array(w * h), N = 256, ub1 = new Float32Array(N * N), ub2 = new Float32Array(N * N);
  const K = 4, gw = w / K + 2, gh = h / K + 2, Q = 4, zona = new Float32Array(gw * gh * Q);
  for (let j = 0; j < gh; j++) { if (j % 40 === 0) await jeda(); for (let i = 0; i < gw; i++) {
    const x = C.X0 + (i * K) / PPU, z = C.Z0 + (j * K) / PPU, k = (j * gw + i) * Q; let ao = 1, guguran = 0;
    for (const b of rintang.bulat) ao = Math.min(ao, 0.5 + Math.max(0, Math.hypot(b.x - C.HX - x, b.z - z) - b.r) * 1.2);
    for (const b of rintang.kotak) ao = Math.min(ao, 0.45 + Math.hypot(Math.max(0, b.x0 - C.HX - x, x - b.x1 + C.HX), Math.max(0, b.z0 - z, z - b.z1)) * 0.9);
    { const d = C.jarakTeras(x, z) - 1.3; if (d > 0) ao = Math.min(ao, 0.5 + d * 0.9); }
    for (const p of pohon) guguran = Math.max(guguran, 1 - Math.hypot(p.x - x, p.z - z) / (p.r * 1.3));
    zona[k] = C.pasir(x, z); zona[k + 1] = Math.min(1, ao) * C.gelapDepan(x, z); zona[k + 2] = Math.max(0, guguran); zona[k + 3] = Math.min(3, C.tepiAir(x, z));
  } }
  const ambil = (x: number, y: number, c: number) => { const u = x / K, v = y / K, i = u | 0, j = v | 0, f = u - i, g = v - j, k = (j * gw + i) * Q + c, m = k + gw * Q; return (zona[k] * (1 - f) + zona[k + Q] * f) * (1 - g) + (zona[m] * (1 - f) + zona[m + Q] * f) * g; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { ub1[y * N + x] = fbm(x / 8, y / 8, N / 8, 127); ub2[y * N + x] = fbm(x / 32, y / 32, N / 32, 139); }
  const kx = (C.KAIN.x - C.X0) * PPU, kz = (C.KAIN.z1 - C.Z0) * PPU, kp = (C.KAIN.z1 - C.KAIN.z0) * PPU;
  for (let y = 0; y < h; y++) {
    if (y % 48 === 0) await jeda();
    for (let x = 0; x < w; x++) {
      const n = ub1[(y & 255) * N + (x & 255)], b = ub2[(y % 251 & 255) * N + (x % 253 & 255)], r = h2(x, y, 3), px = C.X0 + (x + 0.5) / PPU, pz = C.Z0 + (y + 0.5) / PPU, p = ambil(x, y, 0), gg = ambil(x, y, 2), teras = C.jarakTeras(px, pz) < -0.9; let c: RGB, t: number;
      const utuh = p < 0.02 ? 0 : p + (b - 0.5) * 0.5 + (n - 0.5) * 0.5, lekuk = (n - 0.5) * 1.4;
      if (teras) ubin(x + lekuk, y + lekuk, 23, 44, 17); else ubin(x + lekuk, y + lekuk, 17, 34, 5);
      const hilang = h2(Math.floor(ub[0] * 9999), 3, 9) > (teras ? 0.985 : 0.955) && !teras;
      if (utuh > 0.5 && !hilang) {
        const q = batuLantai(n, b, r, utuh < 0.72 ? 2.4 : 1.15, b * 0.6 + n * 0.32 + (1 - p) * 0.4 + (ub[0] > 0.8 ? 0.08 : 0)); c = q.c; t = q.h;
        const s = teras ? surya(px - C.SURYA.x, pz - C.SURYA.z) : -1; if (s >= 0) { const aus = b * 0.5 + n * 0.5 > 0.66 ? 0.12 : 0; c = pick(BATU, (s > 0 ? 0.42 + s * 0.34 : 0.12) + (n - 0.5) * 0.36 + aus * (s > 0 ? -1 : 1)); t = s * 0.9; }
        // debu tertiup ke atas batu, lumut di petak yang lembap
        if (s < 0 && b * 0.65 + n * 0.5 > 0.78) { const k = 0.42; const d = pick(TANAH, 0.62 + (n - 0.5) * 0.5); c = [c[0] * (1 - k) + d[0] * k, c[1] * (1 - k) + d[1] * k, c[2] * (1 - k) + d[2] * k]; }
        else if (s < 0 && b < 0.33 && n > 0.52 && t > 0) { const d = lumut(0.35 + (n - 0.5) * 1.1), k = 0.5; c = [c[0] * (1 - k) + d[0] * k, c[1] * (1 - k) + d[1] * k, c[2] * (1 - k) + d[2] * k]; }
      } else if (utuh > 0.34 || hilang) { // ubin yang lepas: tanah dengan pecahan
        petak(x, y, 6, 5, 1 << 12, 1 << 12, 11); c = vo[2] > 0.8 && vo[0] < 2.6 ? pick(LANTAI, 0.6 - vo[4] * 0.1) : pick(TANAH, 0.36 + (n - 0.5) * 0.5 + (b - 0.5) * 0.3); t = vo[2] > 0.8 ? 0.7 : 0.16; if (vo[2] < 0.24 && vo[0] < 2.4) c = pick(HIJAU, 0.5 + n * 0.2);
      } else { // rumput pendek
        const L = 6, q = y + ((h2(x, 0, 9) * 17) | 0), v = (q % L) / L, id = h2(x, (q / L) | 0, 13); c = pick(HIJAU, 0.44 + (b - 0.5) * 0.7 + (n - 0.5) * 0.34 + (0.5 - v) * 0.22 + (id - 0.5) * 0.18); t = 0.4 + (1 - v) * 0.5; if (id > 0.994 && v < 0.35) c = pick(pal("#fbf4dc", "#f6c64a", "#f4b8c4"), h2(x >> 2, y >> 2, 2));
      }
      // kain batik usang: pinggirnya berjumbai, bolong di beberapa tempat, warnanya pudar tidak rata
      { const u = x - kx, v = kz - y, W = C.KAIN.w * PPU, tepi = Math.min(W - Math.abs(u), v, kp - v) + (n - 0.5) * 5 + (h2(x, y >> 1, 8) - 0.5) * 2.4; if (tepi > 0 && b * 0.6 + n * 0.5 < 0.79) { const k = kain(u, v, kp, n), pudar = 0.8 + (b - 0.5) * 0.9 + (n - 0.5) * 0.3 + ((x + y) % 2 ? 0.05 : 0), lipat = Math.sin(v * 0.09 + n * 2.4 + u * 0.02); c = [k[0] * pudar, k[1] * pudar, k[2] * pudar]; t = 0.75 + lipat * 0.16; } else if (tepi > -2.5 && tepi <= 0) c = [c[0] * 0.66, c[1] * 0.64, c[2] * 0.7]; }
      // bunga kamboja dan daun gugur
      petak(x + (n - 0.5) * 3, y, 7, 6, 1 << 12, 1 << 12, 57); if (vo[2] < 0.012 + gg * 0.34 && vo[0] < 2.1 - Math.abs(vo[3]) * 0.24 && vo[1] > 0.5) { const m = h2(((x / 7) | 0) + 31, (y / 6) | 0, 77); c = pick(SERASAH, m); if (vo[3] + vo[4] > 1) c = [c[0] * 0.78, c[1] * 0.76, c[2] * 0.8]; t = 0.9; }
      const air = ambil(x, y, 3); if (air < 0.05) { petak(x, y, 9, 8, 1 << 12, 1 << 12, 23); c = vo[1] < 1.3 ? pick(BATU, 0.06) : pick(BATU, 0.3 + vo[2] * 0.4 + (n - 0.5) * 0.3); t = vo[1] < 1.3 ? 0 : 0.8; }
      const ao = ambil(x, y, 1), m = ao >= 1 ? 1 : Math.round((ao + (r - 0.5) * 0.16) * 6) / 6, i = ((h - 1 - y) * w + x) * 4; col[i] = Math.min(255, c[0] * m); col[i + 1] = Math.min(255, c[1] * (m + (1 - m) * 0.1)); col[i + 2] = Math.min(255, c[2] * (m + (1 - m) * 0.36)); col[i + 3] = 255; hh[y * w + x] = t;
    }
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = hh[y * w + Math.max(0, x - 1)] - hh[y * w + Math.min(w - 1, x + 1)], b = hh[Math.min(h - 1, y + 1) * w + x] - hh[Math.max(0, y - 1) * w + x], l = Math.hypot(a * 1.5, b * 1.5, 1), i = ((h - 1 - y) * w + x) * 4;
    nrm[i] = ((a * 1.5) / l) * 127 + 128; nrm[i + 1] = ((b * 1.5) / l) * 127 + 128; nrm[i + 2] = 127 / l + 128; nrm[i + 3] = 255;
  }
  return { map: finish(w, h, col, true, false), normal: finish(w, h, nrm, false, false) };
}

/** dinding andesit: balok berselang tanpa spesi, sebagian gompal, bercak liken krem dan jingga. 128 piksel = 4 satuan. */
export const texAndesit = (): Tex => {
  const tb = 13, S = 130, rd = rng(61), baris = Array.from({ length: S / tb }, () => { const c = [Math.floor(rd() * 14)]; while (c[c.length - 1] < S + c[0] - 24) c.push(c[c.length - 1] + 16 + Math.floor(rd() * 16)); c[c.length - 1] = S + c[0]; return c; });
  return paint(S, S, (x, y) => {
    const r = Math.floor(y / tb), ly = y % tb, c = baris[r], xx = x < c[0] ? x + S : x; let k = 0; while (k < c.length - 2 && xx >= c[k + 1]) k++; const lx = xx - c[k], bw = c[k + 1] - c[k], id = h2(r, k, 63), n = fbm(x / 6.5, y / 6.5, 20, 65), b = fbm(x / 26, y / 26, 5, 67), i = h2(x, y, 69), gompal = h2(r, k, 71) > 0.72 && Math.hypot(lx - (id > 0.5 ? 0 : bw), ly - (id * 7 % 1 > 0.5 ? 0 : tb)) < 4 + n * 2;
    if (lx < 1 || ly < 1 || gompal) return { c: pick(BATU, 0.06 + n * 0.16), h: gompal ? 0.24 : 0 };
    let t = 0.4 + (id - 0.5) * 0.3 + (n - 0.5) * 0.5 + (b - 0.5) * 0.3; if (ly < 2 || lx < 2) t += 0.12; if (ly > tb - 2 || bw - lx < 1) t -= 0.14; if (i < 0.05) t -= 0.13;
    const liken = vnoise(x / 5, y / 5, 26, 73) * 0.6 + b * 0.55; if (liken > 0.78 && i > 0.3) return { c: liken > 0.84 ? hx(id > 0.6 ? "#d9b26a" : "#dcd3b4") : hx("#a9a488"), h: 0.9 };
    return { c: pick(BATU, t), h: 0.7 + id * 0.26 + n * 0.3 };
  }, true, 1.7);
};
/** batu halus untuk pelipit, tiang, dan bibir tangga. 64 piksel = 2 satuan. */
export const texHalus = (): Tex => paint(64, 64, (x, y) => {
  const n = fbm(x / 8, y / 8, 8, 85), b = fbm(x / 21, y / 21, 3, 87), i = h2(x, y, 89), retak = Math.abs(vnoise(x / 12, y / 15, 5, 91) - 0.5) < 0.012 && b > 0.5;
  return { c: retak ? BATU[1] : pick(BATU, 0.58 + (n - 0.5) * 0.4 + (b - 0.5) * 0.36 + (i > 0.94 ? 0.13 : i < 0.06 ? -0.15 : 0)), h: retak ? 0 : 0.7 + n * 0.3 };
}, true, 1.2);
/** panel ukir tegak: sulur berpilin naik di antara dua lis, tiap lengkungnya memeluk satu kuntum. 32 x 128 piksel = 1 x 4 satuan. */
export const texSulur = (): Tex => paint(32, 128, (x, y) => {
  const n = fbm(x / 6, y / 6, 21, 95), lis = x < 3 || x > 28; if (lis) return { c: pick(BATU, 0.62 + (n - 0.5) * 0.36 + (x === 0 || x === 29 ? 0.12 : x === 2 || x === 31 ? -0.3 : 0)), h: x === 2 || x === 29 ? 0.2 : 1 };
  const s = Math.floor(y / 32) % 2 ? -1 : 1, v = (mod(y, 32) - 16) / 13, u = ((x - 15.5) * s + 2.4) / 11, r = Math.hypot(u, v), a = Math.atan2(v, u), pilin = Math.abs(mod(r * 1.75 - a / (Math.PI * 2) + 0.1, 1) - 0.5), batang = Math.abs(x - 15.5 - 8.5 * Math.sin(((y + 8) / 32) * Math.PI));
  const daun = r > 0.62 && r < 1.16 && Math.abs(mod(a * 5 / Math.PI + r * 1.6, 1) - 0.5) > 0.2, kuntum = r < 0.24 || (r < 0.42 && Math.abs(Math.cos(a * 2.5)) > 0.55), on = kuntum || (r < 0.95 && r > 0.3 && pilin > 0.3) || batang < 1.7 || (daun && r > 0.9);
  return on ? { c: pick(BATU, 0.6 + (n - 0.5) * 0.46 - v * 0.12 + (kuntum ? 0.12 : 0)), h: 1 } : { c: pick(BATU, 0.08 + n * 0.2), h: 0.08 };
}, true, 2.1);
/** pita ukir: kelopak teratai berjajar di antara dua lis. 32 x 16 piksel. */
export const texPadma = (): Tex => paint(64, 16, (x, y) => {
  const n = fbm(x / 5, y / 5, 13, 99), u = mod(x, 16) - 7.5, v = y / 15; if (y < 2 || y > 13) return { c: pick(BATU, 0.66 + (n - 0.5) * 0.3 - (y === 1 || y === 15 ? 0.3 : 0)), h: 1 };
  const b = 7.6 * Math.sqrt(Math.max(0, 1 - ((v - 0.86) / 0.78) ** 2)), d = b - Math.abs(u); return d < 0.4 ? { c: pick(BATU, 0.08 + n * 0.14), h: 0 } : d < 1.9 ? { c: pick(BATU, 0.78 + (n - 0.5) * 0.3), h: 1 } : { c: pick(BATU, 0.46 + (n - 0.5) * 0.3 + (Math.abs(u) < 1 ? 0.18 : 0)), h: 0.6 };
}, true, 1.9);
/** undakan, 128 x 64: 34 baris batu bibir teras, 16 baris injakan, 4 baris bibir, 10 baris badan. */
export const UNDAK = { bibir: [0, 34], injak: [34, 50], lis: [50, 54], badan: [54, 64] } as const;
export const texUndak = (): Tex => paint(128, 64, (x, y) => {
  const n = fbm(x / 7, y / 7, 18, 105), b = fbm(x / 25, y / 25, 5, 107), i = h2(x, y, 109), z = y < 34 ? 0 : y < 50 ? 1 : y < 54 ? 2 : 3, y0 = [0, 34, 50, 54][z], t0 = [34, 16, 4, 10][z], ly = y - y0, L = z ? 42.667 : 32, g = z ? 0 : 11, lx = mod(x + g, L), id = h2(Math.floor(mod(x + g, 128) / L), z ? 5 : 1, 111);
  if (lx < 1.1) return { c: pick(BATU, 0.08 + n * 0.2), h: 0 };
  let t = [0.62, 0.68, 0.8, 0.3][z] + (id - 0.5) * 0.16 + (n - 0.5) * 0.34 + (b - 0.5) * 0.3; if (z === 1 && ly < 3) t -= 0.26 - ly * 0.06; if (z < 2 && ly > t0 - 2.2) t += 0.1; if (lx < 2.2) t += 0.08; if (lx > L - 1.2) t -= 0.12; if (z === 3) t -= (1 - ly / 10) * 0.16; if (i < 0.04) t -= 0.12;
  if (z === 1 && ly < 4 && b * 0.6 + n * 0.5 > 0.62) return { c: lumut(0.3 + n * 0.5), h: 0.8 };
  return { c: pick(BATU, t), h: 0.72 + n * 0.3 + id * 0.1 };
}, true, 1.4);
/** genta stupa: kisi belah ketupat berlubang di antara dua lis. 64 x 32 piksel, diputar mengelilingi genta. */
export const texStupa = (): Tex => paint(64, 32, (x, y) => {
  const n = fbm(x / 6, y / 6, 11, 115); if (y < 5 || y > 27) return { c: pick(BATU, 0.6 + (n - 0.5) * 0.4 - (y === 4 || y === 31 ? 0.24 : 0) + (y === 28 ? 0.12 : 0)), h: 1 };
  const r = Math.floor((y - 5) / 7.7), u = mod(x + (r % 2) * 4, 8) - 3.5, v = (y - 5 - r * 7.7) - 3.4, d = Math.abs(u) / 2.7 + Math.abs(v) / 3.3; return d < 1 ? { c: pick(BATU, 0.0 + n * 0.1), h: 0 } : { c: pick(BATU, 0.56 + (n - 0.5) * 0.44 + (d < 1.35 && v < 0 ? -0.14 : 0.04)), h: 1 };
}, true, 2);

export interface Pahatan { map: Tex; tinggi: Float32Array }
/** lembar relief dari public/candi/relief.png: tingginya dipakai memahat geometri, warnanya batu yang celahnya gelap dan rusuknya aus. */
export async function bacaRelief(): Promise<Pahatan> {
  const { w, h } = LEMBAR, d = await new Promise<Uint8ClampedArray>((ok, gagal) => { const i = new Image(); i.onerror = () => gagal(new Error("relief candi tidak ditemukan")); i.onload = () => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d", { willReadFrequently: true })!; g.drawImage(i, 0, 0); ok(g.getImageData(0, 0, w, h).data); }; i.src = "/candi/relief.png"; });
  const t = new Float32Array(w * h); for (let i = 0; i < w * h; i++) t[i] = d[i * 4] / 255;
  const map = paint(w, h, (x, y) => { const i = (y * w + x) * 4, z = d[i] / 255, ao = d[i + 1] / 255, l = d[i + 2] / 255 - 0.5, n = fbm(x / 7, y / 7, 41, 121), b = fbm(x / 24, y / 24, 12, 123), basah = (1 - ao) * 0.9 + b * 0.5 + n * 0.3;
    if (basah > 0.94 && z < 0.55 && n > 0.45) return { c: lumut(0.2 + n * 0.45), h: z * 6 };
    const q = pick(BATU, 0.3 + z * 0.62 + l * 1.5 + (n - 0.5) * 0.3 + (b - 0.5) * 0.2), m = 0.42 + 0.58 * ao; return { c: [q[0] * m, q[1] * m, q[2] * (m + (1 - m) * 0.2)], h: z * 6 }; }, false, 1.5);
  return { map, tinggi: t };
}
