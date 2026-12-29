/** CAT kampung: semua tekstur piksel map, 32 piksel per satuan dunia seperti sprite. Tanahnya satu lukisan utuh, bukan ubin berulang. */
import * as THREE from "three";
import { fbm, finish, h2, hx, mod, paint, pick, rng, vnoise, type RGB, type Tex } from "../textures";
import { dekatJalan, gelapDepan, jarakGaris, L1, L2, lorong, pasir, TANGGA1, TANGGA2, TEPI1, TEPI2, tepiAir, tinggi, X0, X1, Z0, Z1, type Halangan } from "./denah";

export const PPU = 32;
const pal = (...s: string[]) => s.map(hx);
// Rona siang musim panas: hijau segar, teduhnya condong ke biru, tanah dan plester krem. Tidak ada warna yang mendekati hitam.
const PASIR = pal("#5e4636", "#836344", "#aa8557", "#caa76d", "#e0c187", "#efd8a4", "#faebc2");
const RUMPUT = pal("#1d4038", "#2c5a3a", "#47783a", "#6b983d", "#93b646", "#bcd05a", "#e2e688");
const BATU = pal("#2e2b38", "#4a4450", "#6c6263", "#8f8274", "#b0a18a", "#cdbea0", "#e8dbbc");
const LUMUT = pal("#1f3d33", "#30593b", "#497844", "#6c994d", "#9abc5e");
const KAYU = pal("#2b1c1c", "#472f28", "#664536", "#875e45", "#a67b5a", "#c39c74", "#dfbf94");

/** petak acak (voronoi) yang bisa disambung: [jarak ke pusat, selisih ke tetangga, nomor petak, dx, dy]. */
const vo: [number, number, number, number, number] = [0, 0, 0, 0, 0];
const laci: { kunci: number[]; p: Float64Array }[] = [];
function petak(x: number, y: number, cw: number, ch: number, nx: number, ny: number, s: number, acak = 0.8) {
  const gx = Math.floor(x / cw), gy = Math.floor(y / ch), k = cw / ch, P = laci[s & 255] ??= { kunci: [], p: new Float64Array(27) }, p = P.p, K = P.kunci;
  // piksel yang bersebelahan hampir selalu di petak yang sama: sembilan pusat di sekitarnya cukup dihitung sekali
  if (K[0] !== gx || K[1] !== gy || K[2] !== s || K[3] !== cw || K[4] !== ch || K[5] !== nx || K[6] !== ny || K[7] !== acak) {
    P.kunci = [gx, gy, s, cw, ch, nx, ny, acak]; let n = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const u = mod(gx + i, nx), v = mod(gy + j, ny); p[n++] = (gx + i + 0.5 + (h2(u, v, s) - 0.5) * acak) * cw; p[n++] = (gy + j + 0.5 + (h2(u, v, s + 1) - 0.5) * acak) * ch; p[n++] = h2(u, v, s + 2); }
  }
  let a = 1e9, b = 1e9;
  for (let n = 0; n < 27; n += 3) { const dx = x - p[n], dy = (y - p[n + 1]) * k, d = Math.sqrt(dx * dx + dy * dy); if (d < a) { b = a; a = d; vo[2] = p[n + 2]; vo[3] = dx; vo[4] = dy; } else if (d < b) b = d; }
  vo[0] = a; vo[1] = b - a;
}

/** batu kali: warna & tinggi satu titik dari petak yang baru dihitung. */
function batuKali(n: number, lumut: number, R = BATU, celah = 1.7): { c: RGB; h: number } {
  const [d, e, id, dx, dy] = vo;
  if (e < celah) return { c: lumut > 0.55 ? pick(LUMUT, n * 0.5) : pick(R, 0.02 + n * 0.12), h: 0 };
  let t = 0.34 + id * 0.26 + (n - 0.5) * 0.4 - (dx + dy * 1.2) * 0.022;
  if (e < celah + 1.6) t -= 0.12;
  const c = pick(R, t); if (lumut > 0.7) { const k = Math.min(0.34, (lumut - 0.7) * 1.6); return { c: [c[0] * (1 - k), c[1] * (1 - k * 0.55), c[2] * (1 - k * 1.05)], h: 0.6 + n * 0.3 }; }
  return { c, h: 0.55 + Math.min(1, e / 6) * 0.5 + n * 0.2 - d * 0.01 };
}

/** lukisan tanah seluruh map: rumput, pasir, jalan batu, tepi basah, teduh di kaki tembok dan benda. */
export async function catTanah(rintang: Halangan, jeda: () => Promise<void>) {
  const w = (X1 - X0) * PPU, h = (Z1 - Z0) * PPU, col = new Uint8Array(w * h * 4), nrm = new Uint8Array(w * h * 4), hh = new Float32Array(w * h);
  // ukuran besar dihitung di kisi kasar lalu dihaluskan: bentuk zona tidak perlu dihitung per piksel
  const K = 4, gw = w / K + 2, gh = h / K + 2, zona = new Float32Array(gw * gh * 5);
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
    const x = X0 + (i * K) / PPU, z = Z0 + (j * K) / PPU, y = tinggi(x, z), k = (j * gw + i) * 5;
    zona[k] = Math.max(pasir(x, z), lorong(x, z)); zona[k + 1] = Math.max(-3, Math.min(3, dekatJalan(x, z))); zona[k + 2] = y > 1.5 ? 9 : tepiAir(x, z);
    // teduh: kaki tembok L1 di tanah bawah, kaki L2 di teras, dan di sekitar benda
    let ao = 1;
    if (y < 1.5) ao = Math.min(ao, 0.55 + jarakGaris(TEPI1, x, z) * 0.45);
    else if (y < 3) ao = Math.min(ao, 0.5 + jarakGaris(TEPI2, x, z) * 0.42);
    for (const b of rintang.bulat) ao = Math.min(ao, 0.5 + Math.max(0, Math.hypot(b.x - x, b.z - z) - b.r) * 1.3);
    for (const b of rintang.kotak) ao = Math.min(ao, 0.45 + Math.hypot(Math.max(0, b.x0 - x, x - b.x1), Math.max(0, b.z0 - z, z - b.z1)) * 0.9);
    zona[k + 3] = Math.min(1, ao) * gelapDepan(z);
    zona[k + 4] = y > 3 ? 2 : y > 1.5 ? 1 : 0;
    if (i === 0 && j % 40 === 0) await jeda();
  }
  const ambil = (x: number, y: number, c: number) => { const u = x / K, v = y / K, i = u | 0, j = v | 0, f = u - i, g = v - j, k = (j * gw + i) * 5 + c, m = k + gw * 5; return (zona[k] * (1 - f) + zona[k + 5] * f) * (1 - g) + (zona[m] * (1 - f) + zona[m + 5] * f) * g; };
  const N = 256, ub = new Float32Array(N * N), ub2 = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { ub[y * N + x] = fbm(x / 8, y / 8, N / 8, 7); ub2[y * N + x] = fbm(x / 32, y / 32, N / 32, 19); }
  for (let y = 0; y < h; y++) {
    if (y % 48 === 0) await jeda();
    for (let x = 0; x < w; x++) {
      const n = ub[(y & 255) * N + (x & 255)], b = ub2[(y % 251 & 255) * N + ((x * 1) % 253 & 255)], r = h2(x, y, 3), s = ambil(x, y, 0), jl = ambil(x, y, 1) + (n - 0.5) * 0.7, air = ambil(x, y, 2) + (n - 0.5) * 0.25, tk = zona[(((y / K) | 0) * gw + ((x / K) | 0)) * 5 + 4];
      let c: RGB, t: number, tg: number;
      const campur = s + (b - 0.5) * 0.7 + (n - 0.5) * 0.45;
      const slab = tk === 2 && jl < 0.1, batu = jl < 0;
      if (slab || (batu && !slab)) {
        if (slab) { // lempeng candi, siar tidak lurus sempurna
          const T = 30, ry = Math.floor(y / T), xx = x + (ry % 2) * 15 + ((h2(ry, 1) * 6) | 0), lx = xx % T, ly = y % T, id = h2((xx / T) | 0, ry, 5);
          const siar = lx < 1 || ly < 1, retak = Math.abs(vnoise(x / 13, y / 13, 512, 31) - 0.5) < 0.014;
          t = 0.36 + id * 0.2 + (n - 0.5) * 0.45 + (lx < 3 || ly < 3 ? 0.12 : 0) - (lx > T - 3 || ly > T - 3 ? 0.12 : 0);
          if (siar || retak) { c = b > 0.5 ? pick(LUMUT, n * 0.6) : pick(BATU, 0.08); tg = 0; } else if (b + n * 0.3 > 0.82) { c = pick(LUMUT, 0.2 + n * 0.7); tg = 0.8; } else { c = pick(BATU, t + 0.06); tg = 0.8 + n * 0.3; }
        } else { petak(x + (n - 0.5) * 3, y, 17, 12, 1 << 12, 1 << 12, 41); if (vo[1] < 1.8 && jl > -0.35 && r > 0.4) { c = pick(PASIR, 0.18 + n * 0.3); tg = 0.1; } else { const q = batuKali(n, b * 0.8 + n * 0.25, BATU, 1.8); c = q.h ? pick(BATU, 0.44 + vo[2] * 0.24 + (n - 0.5) * 0.34 - (vo[3] + vo[4] * 1.2) * 0.024) : pick(PASIR, 0.06 + n * 0.16); tg = q.h; } }
      } else if (campur > 0.5) {
        // pasir: butir bersisik halus + riak angin; tepinya bergerigi masuk ke rumput
        petak(x, y, 7, 5, 1 << 12, 1 << 12, 11);
        const riak = Math.sin((x * 0.32 + y * 0.95) * 0.21 + b * 7), tepi = campur < 0.6;
        t = 0.6 + (b - 0.5) * 0.5 + (n - 0.5) * 0.34 + riak * 0.055 - (vo[4] > 1.4 ? 0.09 : 0) + (vo[4] < -1.2 ? 0.05 : 0) - (vo[1] < 0.8 ? 0.1 : 0);
        if (tepi) t -= 0.16;
        if (vo[2] > 0.975 && vo[0] < 2.6) { c = pick(BATU, 0.62 - vo[4] * 0.12); tg = 1; } // kerikil
        else { c = pick(PASIR, t); tg = 0.3 + t * 0.4 + riak * 0.1; }
      } else {
        // rumput: helai pendek, ujungnya terang
        const L = 7, q = y + ((h2(x, 0, 9) * 17) | 0), v = (q % L) / L, id = h2(x, (q / L) | 0, 13), gelap = campur > 0.42 ? 0.1 : 0;
        t = 0.38 + (b - 0.5) * 0.72 + (n - 0.5) * 0.3 + (0.5 - v) * 0.26 + (id - 0.5) * 0.2 - gelap;
        c = pick(RUMPUT, t); tg = 0.4 + (1 - v) * 0.5;
        if (id > 0.994 && v < 0.35) c = pick(pal("#fbf4dc", "#f6c64a", "#f09cbc"), h2(x >> 2, y >> 2, 2));
        else if (campur < 0.28 && id > 0.93) c = pick(RUMPUT, t + 0.2);
      }
      if (air < 0.62) { // tepi basah: tanah gelap, lalu kerikil sampai ke dasar
        const k = Math.max(0, Math.min(1, air / 0.62));
        petak(x, y, 10, 8, 1 << 12, 1 << 12, 23);
        if (k < 0.75) { const q = vo[1] < 1.4 ? pick(BATU, 0.05) : pick(BATU, 0.22 + vo[2] * 0.4 + (n - 0.5) * 0.4); const m = Math.max(0.25, k + 0.2); c = [q[0] * m, q[1] * (m + 0.04), q[2] * m]; tg = vo[1] < 1.4 ? 0 : 0.8; } else c = [c[0] * 0.72, c[1] * 0.74, c[2] * 0.74];
      }
      // teduh bertahap dengan tepi acak, bukan gradasi mulus
      const ao = ambil(x, y, 3), ka = ao >= 1 ? 1 : Math.round((ao + (r - 0.5) * 0.16) * 6) / 6;
      const i = ((h - 1 - y) * w + x) * 4, m = Math.min(1, ka);
      col[i] = c[0] * m; col[i + 1] = c[1] * (m + (1 - m) * 0.14); col[i + 2] = Math.min(255, c[2] * (m + (1 - m) * 0.42)); col[i + 3] = 255; hh[y * w + x] = tg;
    }
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = hh[y * w + Math.max(0, x - 1)] - hh[y * w + Math.min(w - 1, x + 1)], b = hh[Math.min(h - 1, y + 1) * w + x] - hh[Math.max(0, y - 1) * w + x], l = Math.hypot(a * 1.3, b * 1.3, 1), i = ((h - 1 - y) * w + x) * 4;
    nrm[i] = ((a * 1.3) / l) * 127 + 128; nrm[i + 1] = ((b * 1.3) / l) * 127 + 128; nrm[i + 2] = 127 / l + 128; nrm[i + 3] = 255;
  }
  return { map: finish(w, h, col, true, false), normal: finish(w, h, nrm, false, false) };
}
/** dasar kolam: pasir halus dengan kerikil lonjong berbagai warna, sebagian berlumut. 128 piksel = 4 satuan. */
export const texDasar = (): Tex => paint(128, 128, (x, y) => {
  const n = fbm(x / 8, y / 8, 16, 61), b = fbm(x / 32, y / 32, 4, 63), P = pal("#6b7a62", "#8c9874", "#aeb088", "#c9c49a", "#ddd4ac"); petak(x + (n - 0.5) * 5, y + (b - 0.5) * 6, 128 / 12, 8, 12, 16, 67);
  const id = vo[2], besar = id > 0.42 - (b - 0.5) * 0.9, B = pal("#3f5148", "#5d7064", "#7e8c78", "#a3a78c", "#c6c2a2"), W = pal("#5a4a3c", "#7c6650", "#a08468", "#c2a684", "#dcc6a2");
  if (besar && vo[1] > 1.1) return { c: pick(id > 0.8 ? W : B, 0.42 + (id * 7 % 1 - 0.5) * 0.5 + (n - 0.5) * 0.3 - (vo[3] + vo[4] * 1.4) * 0.045), h: 0.9 };
  if (besar && vo[1] > 0.3) return { c: pick(P, 0.05 + n * 0.15), h: 0.1 };
  return { c: pick(P, 0.5 + (b - 0.5) * 0.7 + (n - 0.5) * 0.4), h: 0.3 };
}, true, 1.2);

/** tembok batu kali (bagian bawah teras). */
export const texKali = (): Tex => paint(256, 256, (x, y) => { const n = fbm(x / 8, y / 8, 32, 3), b = fbm(x / 40, y / 40, 7, 5); petak(x + (n - 0.5) * 4, y, 256 / 13, 256 / 18, 13, 18, 71); return batuKali(n, b * 0.85 + n * 0.2, BATU, 2.2); }, true, 2);
/** tebing alami: lapis miring dan retak tegak. */
export const texTebing = (): Tex => paint(256, 256, (x, y) => {
  const n = fbm(x / 7, y / 7, 256 / 7 | 0, 13), b = fbm(x / 36, y / 36, 7, 15); petak(x + (n - 0.5) * 10, y + (b - 0.5) * 24, 256 / 9, 256 / 15, 9, 15, 91, 0.95);
  let t = 0.3 + vo[2] * 0.3 + (n - 0.5) * 0.6 - vo[4] * 0.028; if (vo[1] < 1.6) t = 0.08 + n * 0.1;
  const T = pal("#36303a", "#524749", "#716257", "#927e68", "#b29b7e", "#ccb898", "#e6d6b6");
  return { c: pick(T, t), h: vo[1] < 1.6 ? 0 : 0.6 + n * 0.5 };
}, true, 2.2);
/** kulit batu lepas: bercak mineral, bintik, dan retak halus. 64 piksel = 2 satuan. */
export const texBatu = (): Tex => paint(64, 64, (x, y) => {
  const n = fbm(x / 7, y / 7, 9, 41), b = fbm(x / 21, y / 21, 3, 43), i = h2(x, y, 45), T = pal("#4c464c", "#6b625f", "#8a7d70", "#a89a86", "#c4b59c", "#dccfb4"), retak = Math.abs(vnoise(x / 11, y / 16, 5, 47) - 0.5) < 0.009 && b > 0.56;
  return { c: retak ? T[1] : pick(T, 0.54 + (n - 0.5) * 0.56 + (b - 0.5) * 0.5 + (i > 0.95 ? 0.14 : i < 0.05 ? -0.1 : 0)), h: retak ? 0 : 0.6 + n * 0.4 };
}, true, 1.2);
/** panel ukir: bunga kawung di dalam bingkai, dipasang di atas tembok. 64 x 20 piksel per panel. */
export const texUkir = (): Tex => paint(128, 32, (x, y) => {
  const u = x % 64, n = fbm(x / 6, y / 6, 21, 4), bingkai = y < 5 || y > 26 || u < 3 || u > 60;
  if (bingkai) return { c: pick(BATU, 0.56 + (n - 0.5) * 0.4 + (y === 0 || u === 0 ? 0.2 : 0) - (y === 4 || y === 31 || u === 2 || u === 63 ? 0.3 : 0)), h: 1 };
  const a = mod(u - 3, 19.33) - 9.66, b = y - 15.5, k = Math.hypot(Math.abs(a) - 4.6, Math.abs(b) - 4.6), belah = Math.abs(Math.abs(a) - Math.abs(b));
  const on = (k < 5 && k > 3.2) || (belah < 0.9 && k < 3.4) || Math.hypot(a, b) < 1.7 || Math.abs(Math.abs(a) - 9.4) < 0.7;
  return on ? { c: pick(BATU, 0.6 + (n - 0.5) * 0.45 - b * 0.018), h: 1 } : { c: pick(BATU, 0.04 + n * 0.16), h: 0 };
}, true, 2);
/** dinding plester: bercak lembap di bawah, ada yang terkelupas sampai batanya terlihat. */
export const texPlester = (): Tex => paint(192, 96, (x, y) => {
  const n = fbm(x / 6, y / 6, 32, 6), b = fbm(x / 28, y / 28, 192 / 28 | 0, 8), P = pal("#8c7660", "#aa9376", "#c8b18e", "#ddc9a4", "#ecddbd", "#f8eed6");
  const kupas = b + n * 0.22 + (y > 70 ? (y - 70) * 0.006 : 0) > 0.86;
  if (kupas) { const r = (y / 6) | 0, lx = mod(x + (r % 2) * 7, 14), ly = y % 6; return lx < 1 || ly < 1 ? { c: hx("#5a3b26"), h: 0 } : { c: pick(pal("#74301d", "#94432a", "#b25a38"), h2(((x + (r % 2) * 7) / 14) | 0, r, 4) * 0.7 + n * 0.3), h: 0.3 }; }
  const retak = Math.abs(vnoise(x / 15, y / 15, 13, 21) - 0.5) < 0.012 && b > 0.5, sapu = h2(x >> 2, y >> 1, 3) * 0.12;
  return { c: retak ? P[0] : pick(P, 0.62 + (b - 0.5) * 0.5 + (n - 0.5) * 0.3 + sapu - Math.max(0, y - 62) * 0.011), h: retak ? 0 : 0.8 + n * 0.16 };
}, true, 1.1);
/** batu potong untuk undakan, penutup tembok, dan pagar: rata, berbintik, tepi balok dibentuk geometrinya sendiri. */
export const texLempeng = (): Tex => paint(64, 64, (x, y) => {
  const n = fbm(x / 9, y / 9, 7, 5), b = fbm(x / 30, y / 30, 2, 9), bintik = h2(x, y, 12), retak = Math.abs(vnoise(x / 13, y / 13, 5, 31) - 0.5) < 0.014 && b > 0.54;
  return { c: retak ? BATU[1] : pick(BATU, 0.56 + (n - 0.5) * 0.3 + (b - 0.5) * 0.22 + (bintik > 0.93 ? 0.14 : bintik < 0.06 ? -0.16 : 0)), h: retak ? 0 : 0.7 + n * 0.3 };
}, true, 1.1);
/** lumut hijau menyala dari bata arena disamakan dengan hijau rumput kampung. */
export function redamLumut(t: Tex): Tex {
  const d = (t.map as THREE.DataTexture).image.data as Uint8Array;
  for (let i = 0; i < d.length; i += 4) { const [a, b, c] = [d[i], d[i + 1], d[i + 2]]; if (b > a * 1.08 && b > c * 1.15) { const l = a * 0.3 + b * 0.6 + c * 0.1; d[i] = l * 0.72; d[i + 1] = l * 1.08; d[i + 2] = l * 0.62; } }
  t.map.needsUpdate = true; return t;
}
/** papan kayu tegak. */
export const texKayu = (seed = 2, lebar = 8): Tex => paint(64, 64, (x, y) => {
  const p = (x / lebar) | 0, lx = x % lebar, id = h2(p, 0, seed), n = vnoise(x / 2.2, y / 13, 64 / 13 | 0, seed + p), serat = Math.abs(vnoise(x / 3, y / 20 + id * 5, 4, seed + 7) - 0.5) < 0.05;
  if (lx < 1) return { c: KAYU[0], h: 0 };
  return { c: pick(KAYU, 0.3 + id * 0.24 + (n - 0.5) * 0.4 + (lx === 1 ? 0.12 : 0) - (serat ? 0.16 : 0) - (lx === lebar - 1 ? 0.1 : 0)), h: serat ? 0.4 : 0.9 };
}, true, 1.3);
/** satu genteng: terang di punggung, gelap di kedua sisi, bibir bawah menyala. */
export const texGenteng = (): Tex => paint(12, 12, (x, y) => {
  const G = pal("#5a2830", "#8a3a34", "#b8523a", "#d6704a", "#ec9868", "#fbd0a0"), a = Math.abs(x - 5.5) / 5.5, n = h2(x, y, 5);
  return { c: pick(G, 0.7 - a * a * 0.6 + (a < 0.3 && y > 6 ? 0.16 : 0) + (y > 9 ? 0.1 : y < 2 ? -0.26 : 0) + (n - 0.5) * 0.16), h: 1 };
}, false, 0.2);

const datar = (w: number, h: number, fn: (x: number, y: number) => [string | RGB, number] | null) => {
  const d = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = fn(x, y); if (q) d.set([...(typeof q[0] === "string" ? hx(q[0]) : q[0]), q[1] * 255], ((h - 1 - y) * w + x) * 4); }
  const t = finish(w, h, d, true, false); return t;
};
/** pintu papan berengsel besi, gelang kuningan, dan ukiran di panel atas. */
export const texPintu = () => datar(40, 62, (x, y) => {
  const n = h2(x, y >> 2, 3) * 0.2;
  if (x < 3 || x > 36 || y < 3) return [pick(KAYU, 0.44 + n - (x === 2 || x === 37 || y === 2 ? 0.3 : 0)), 1];
  if (x === 19 || x === 20) return [KAYU[0], 1];
  const u = x < 20 ? x - 3 : x - 21, tengah = Math.hypot(u - 8, y - 15);
  if (y > 6 && y < 24) { const k = Math.hypot(Math.abs(u - 8) - 3.4, Math.abs(y - 15) - 3.6); return [tengah < 1.6 || (k < 3.8 && k > 2.2) ? pick(KAYU, 0.82) : pick(KAYU, u < 1 || u > 14 || y === 7 || y === 23 ? 0.16 : 0.34 + n * 0.5), 1]; }
  if (y === 29 || y === 30 || y === 51 || y === 52) return [u % 5 === 2 ? "#8d8a86" : "#3b3a40", 1];
  if (Math.abs(Math.hypot(Math.min(Math.abs(x - 16), Math.abs(x - 23)), y - 40) - 2.4) < 0.8) return ["#f0c257", 1];
  return [pick(KAYU, (u % 5 === 0 ? 0.12 : 0.42) + n + (u % 5 === 1 ? 0.12 : 0)), 1];
});
/** jendela krawangan: [warna, nyala] nyala = cahaya lampu dari dalam. */
export const texJendela = () => {
  const pola = (x: number, y: number) => { const u = mod(x - 4, 11) - 5, v = mod(y - 4, 11) - 5, k = Math.hypot(Math.abs(u) - 2.7, Math.abs(v) - 2.7); return Math.abs(u) + Math.abs(v) < 1.6 || Math.abs(k - 2.4) < 0.62 || u === -5 || v === -5; };
  const rangka = (x: number, y: number) => x < 4 || x > 26 || y < 4 || y > 26;
  return { map: datar(31, 31, (x, y) => (rangka(x, y) ? [pick(KAYU, 0.5 + h2(x, y >> 1, 2) * 0.2 - (x === 3 || x === 27 || y === 3 || y === 27 ? 0.35 : 0) + (y === 0 ? 0.2 : 0)), 1] : pola(x, y) ? [pick(KAYU, 0.28 + (x + y) * 0.004), 1] : ["#f2a244", 1])),
    nyala: datar(31, 31, (x, y) => (rangka(x, y) || pola(x, y) ? ["#000000", 1] : [pick(pal("#b85a18", "#e08a2c", "#ffc764"), 1 - Math.hypot(x - 15, y - 17) / 18 + h2(x, y, 6) * 0.1), 1])) };
};

/** gugus daun 4 kolom x 2 baris, tiap kotak 32x32: 0-3 daun lebar, 4-5 daun runcing, 6 bunga pink, 7 bunga putih kuning. */
/** daun teratai dilihat dari atas: sobekan, tulang daun, bibir kemerahan. */
export function texTeratai() {
  const S = 28, d = new Uint8Array(S * S * 4), D = pal("#2c5a40", "#3f7a48", "#5a9850", "#7db45a", "#a6cc70");
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x - 13.5, v = y - 13.5, l = Math.hypot(u, v), a = Math.atan2(v, u), R = 13.2 + Math.sin(a * 5 + 1) * 0.45; if (l > R || (Math.abs(a - 0.5) < 0.26 - l * 0.006 && l > 1.5)) continue; const tulang = Math.abs(((((a - 0.5) / 6.283) * 11) % 1 + 1.5) % 1 - 0.5) * l < 0.55, n = fbm(x / 6, y / 6, 5, 71); d.set([...(l > R - 1.2 ? hx(n > 0.52 ? "#8a6a48" : "#6d8a48") : pick(D, 0.44 + (tulang ? 0.24 : 0) + (n - 0.5) * 0.5 - (u + v) * 0.012 + (l < 2 ? 0.25 : 0))), 255], (y * S + x) * 4); }
  return finish(S, S, d, true, false);
}
export function texDaun() {
  const S = 32, w = S * 4, h = S * 2, d = new Uint8Array(w * h * 4), rd = rng(17);
  const D = pal("#173c38", "#25573c", "#40763c", "#66973f", "#92b748", "#c0d35e", "#e9ed98");
  for (let k = 0; k < 8; k++) {
    const ox = (k % 4) * S, oy = k > 3 ? S : 0, put = (x: number, y: number, c: RGB) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= S || y >= S) return; d.set([...c, 255], ((h - 1 - (oy + y)) * w + ox + x) * 4); };
    const runcing = k === 4 || k === 5, n = runcing ? 46 : 38;
    for (let i = 0; i < n; i++) {
      const lap = i / n, r = Math.sqrt(rd()) * (12.6 - lap * 3), a = rd() * 6.28, cx = 16 + Math.cos(a) * r, cy = 16 + Math.sin(a) * r * 0.92, ar = Math.atan2(cy - 13, cx - 16) + (rd() - 0.5) * 1.4, L = runcing ? 5.5 + rd() * 3 : 3.6 + rd() * 1.8, wd = runcing ? 1.05 : 1.9;
      const t = 0.14 + lap * 0.62 - (cy - 16) * 0.018 - (cx - 16) * 0.008 + (rd() - 0.5) * 0.14;
      for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) {
        const u = (x * Math.cos(ar) + y * Math.sin(ar)) / L + 0.5, v = -x * Math.sin(ar) + y * Math.cos(ar);
        if (u < 0 || u > 1 || Math.abs(v) > wd * Math.sin(Math.PI * Math.min(1, u * 0.85 + 0.12))) continue;
        put(cx + x, cy + y, pick(D, t + (v < -0.3 ? 0.13 : v > 0.6 ? -0.13 : 0)));
      }
    }
    if (k > 5) for (let i = 0; i < 9; i++) { const cx = 5 + rd() * 22, cy = 5 + rd() * 20, B = k === 6 ? pal("#c84a78", "#f083a6", "#ffc4d0") : pal("#c9a24a", "#f0e6cf", "#fffaf0"); for (const [x, y, q] of [[0, -1, 1], [-1, 0, 1], [1, 0, 0.5], [0, 1, 0.4], [0, 0, k === 6 ? 0.9 : 0], [-1, -1, 0.9], [1, 1, 0.1], [2, 0, 0.3], [0, -2, 0.8]] as const) put(cx + x, cy + y, pick(B, q)); }
  }
  return finish(w, h, d, true, false);
}
/** rumput & semak rendah, 8 kolom 24x24: 0-3 rumput, 4 ilalang, 5 bunga matahari kecil, 6 bunga pink, 7 pakis. */
export function texRumput() {
  const S = 24, w = S * 12, d = new Uint8Array(w * S * 4), rd = rng(29);
  for (let k = 0; k < 8; k++) {
    const put = (x: number, y: number, c: RGB) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= S || y >= S) return; d.set([...c, 255], ((S - 1 - y) * w + k * S + x) * 4); };
    const n = k === 7 ? 8 : k === 4 ? 15 : k > 4 ? 13 : 12 + k * 2;
    for (let b = 0; b < n; b++) {
      const a = ((b + 0.5) / n - 0.5) * (k === 7 ? 2.5 : k === 4 ? 0.9 : 1.5) + (rd() - 0.5) * 0.3, L = (k === 7 ? 13 : k === 4 ? 15 : k > 4 ? 4 : 7) + rd() * 7, x0 = 12 + (k === 7 ? 0 : (b / n - 0.5) * 13), T = 0.2 + rd() * 0.24;
      for (let i = 0; i < L; i++) {
        const t = i / L, X = x0 + Math.sin(a) * i, Y = 23 - Math.cos(a) * i + t * t * Math.abs(a) * 5; put(X, Y, pick(RUMPUT, T + t * 0.62));
        if (k === 7 && i % 2) for (const s of [-1, 1]) { put(X + s, Y + 1, pick(LUMUT, 0.35 + t * 0.4)); if (t < 0.8) put(X + s * 2, Y + 1, pick(LUMUT, 0.2 + t * 0.35)); }
        if (k === 4 && t > 0.72) for (const s of [-1, 0, 1]) if (rd() > 0.35) put(X + s, Y, pick(pal("#b98f45", "#d9b45e", "#f0d68a"), rd()));
      }
    }
    // bunga bertangkai: [x pangkal, x kepala, y kepala]
    const tangkai: [number, number, number][] = k === 5 ? [[7, 4, 7], [12, 12, 3], [17, 20, 6]] : k === 6 ? [[6, 3, 9], [9, 8, 4], [12, 13, 8], [14, 18, 3], [18, 21, 9]] : [];
    for (const [x0, x1, y1] of tangkai) {
      for (let y = 23; y > y1; y--) { const t = (23 - y) / (23 - y1), X = x0 + (x1 - x0) * t * t; put(X, y, pick(RUMPUT, 0.26 + t * 0.3)); if (k === 5 && y % 5 === 1) for (const q of [-1, 1, -2, 2]) put(X + q, y - (Math.abs(q) > 1 ? 1 : 0), pick(RUMPUT, q < 0 ? 0.62 : 0.4)); }
      if (k === 5) for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const r = Math.hypot(x, y); if (r < 3.4 && !(r > 2.9 && (x + y) % 2)) put(x1 + x, y1 + y, r < 1.5 ? hx(x + y < 0 ? "#8a5630" : "#5e3626") : pick(pal("#e0922a", "#f7bd34", "#ffdf6e"), 0.55 - (x + y) * 0.12)); }
      else for (const [x, y, q] of [[0, -2, 0.9], [-1, -1, 0.95], [1, -1, 0.7], [-2, 0, 0.8], [-1, 0, 0.7], [1, 0, 0.5], [2, 0, 0.3], [0, -1, 0.8], [-1, 1, 0.4], [1, 1, 0.1], [0, 1, 0.3], [0, 0, -1]] as const) put(x1 + x, y1 + y, q < 0 ? hx("#f7d257") : pick(pal("#d95a8a", "#f48bad", "#ffc4d0"), q));
    }
  }
  const di = (k: number) => (x: number, y: number, c: RGB) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < S && y < S) d.set([...c, 255], ((S - 1 - y) * w + k * S + x) * 4); };
  { // mendong: daun panjang tegak dan bulir cokelat berujung runcing
    const put = di(8), C = pal("#4e2c1c", "#74452a", "#9a6338", "#c08a52");
    for (let b = 0; b < 15; b++) { const x0 = 4 + b * 1.1 + rd() * 0.8, a = (b / 14 - 0.5) * 0.75 + (rd() - 0.5) * 0.2, L = 13 + rd() * 10; for (let i = 0; i < L; i++) { const t = i / L; put(x0 + Math.sin(a) * i + t * t * a * 7, 23 - i, pick(RUMPUT, 0.16 + t * 0.56 + (b % 3) * 0.05)); } }
    for (const [x0, x1, y1] of [[8, 6, 5], [12, 12, 2], [15, 18, 6]]) { for (let y = 23; y > y1; y--) put(x0 + ((x1 - x0) * (23 - y)) / (23 - y1), y, pick(RUMPUT, 0.42)); for (let y = 0; y < 7; y++) { put(x1, y1 + y, C[y === 6 ? 1 : 3]); put(x1 + 1, y1 + y, C[y === 0 ? 2 : 1]); } put(x1, y1 - 1, pick(RUMPUT, 0.8)); put(x1, y1 - 2, pick(RUMPUT, 0.8)); }
  }
  { // talas: daun hati lebar dengan tulang terang
    const put = di(9), D = pal("#1c4236", "#2a5f3e", "#417f42", "#63a04a", "#8fbf5c", "#bcd878");
    for (const [x0, x1, y1, r, m] of [[11, 4, 9, 4.6, -0.7], [13, 20, 8, 4.8, 0.7], [12, 12, 5, 5.2, 0.05], [11, 7, 16, 4.0, -0.9], [13, 17, 16, 4.2, 0.9]]) {
      for (let y = 23; y > y1; y--) { const t = (23 - y) / (23 - y1); put(x0 + (x1 - x0) * t * t, y, pick(D, 0.5)); }
      for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) { const u = x * Math.cos(m) + y * Math.sin(m), v = -x * Math.sin(m) + y * Math.cos(m), h = Math.hypot(u, v * 0.86) / r + (v < -r * 0.5 && Math.abs(u) < 0.8 ? 0.5 : 0) + Math.max(0, v) * Math.abs(u) * 0.016; if (h > 1) continue; put(x1 + x, y1 + y, pick(D, h > 0.84 ? 0.16 : Math.abs(u) < 0.6 ? 0.92 : 0.5 - u * 0.055 - v * 0.03 + (Math.abs((v - Math.abs(u) * 0.8) % 3) < 0.7 ? 0.16 : 0))); }
    }
  }
  { // teratai mekar
    const put = di(10), B = pal("#b8487c", "#e277a2", "#f7a9c2", "#ffd3dc", "#fff2f0"); for (const [a, L, q] of [[-1.35, 8, 0.1], [1.35, 8, 0], [-0.75, 9, 0.25], [0.75, 9, 0.15], [0, 9.5, 0.3], [-1.0, 6.5, 0.45], [1.0, 6.5, 0.35], [-0.38, 6.5, 0.6], [0.38, 6.5, 0.5]]) for (let y = -11; y <= 2; y++) for (let x = -11; x <= 11; x++) { const u = (x * Math.sin(a) - y * Math.cos(a)) / L, v = x * Math.cos(a) + y * Math.sin(a); if (u < 0 || u > 1 || Math.abs(v) > 2.5 * Math.sin(Math.PI * Math.min(1, u * 0.8 + 0.18))) continue; put(12 + x, 18 + y, pick(B, q + u * 0.42 - (Math.abs(v) > 1.4 ? 0.16 : 0))); }
    for (const [x, y] of [[0, 0], [-1, 0], [1, 0], [0, -1], [-1, -1], [1, -1]]) put(12 + x, 17 + y, hx(x + y < 0 ? "#ffe27a" : "#e8a53c")); for (let x = 6; x < 19; x++) if (rd() > 0.3) put(x, 20, pick(LUMUT, 0.7));
  }
  { // tangkai bunga ungu bersusun
    const put = di(11), U = pal("#4c3a86", "#6f58b4", "#9a80d8", "#c6b0f2"); for (let b = 0; b < 9; b++) { const a = (b / 8 - 0.5) * 1.5, L = 6 + rd() * 5; for (let i = 0; i < L; i++) put(12 + (b / 8 - 0.5) * 9 + Math.sin(a) * i, 23 - i, pick(RUMPUT, 0.2 + (i / L) * 0.5)); }
    for (const [x0, x1, y1] of [[7, 4, 7], [10, 9, 2], [13, 14, 4], [16, 19, 8]]) for (let y = 23; y > y1; y--) { const t = (23 - y) / (23 - y1), X = x0 + (x1 - x0) * t; put(X, y, pick(RUMPUT, 0.4)); if (t > 0.42) { const l = t > 0.88 ? 0 : 1; for (let q = -l; q <= l; q++) if (rd() > 0.16) put(X + q, y, pick(U, 0.72 - (q + 1) * 0.2 + rd() * 0.3)); } }
  }
  return finish(w, S, d, true, false);
}
/** pelepah kelapa / pisang: 64x24, tangkai di tengah. */
export const texPelepah = (pisang = false) => datar(64, 24, (x, y) => {
  const t = x / 63, v = Math.abs(y - 11.5), L = pisang ? 10.5 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.08)) : 11 * Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.14)), G = pal("#173f38", "#265a3b", "#427a3e", "#6b9d42", "#9cc04e", "#d2e076");
  if (v < 0.9) return [pick(G, pisang ? 0.95 : 0.7), 1];
  if (v > L) return null;
  const alur = mod(x + v * (pisang ? 0.6 : 1.1), pisang ? 5 : 3.2);
  if (!pisang && alur < 1.05 + v * 0.05) return null;
  if (pisang && alur < 0.9 && v > 4 && h2((x / 5) | 0, y < 12 ? 0 : 1, 8) > 0.5) return null;
  return [pick(G, 0.42 + (y < 12 ? 0.22 : 0) + (h2(x, y, 4) - 0.5) * 0.16 - v * 0.012 - (alur < 1.6 ? 0.12 : 0)), 1];
});
/** kulit batang pohon. */
export const texBatang = (): Tex => paint(64, 64, (x, y) => { const n = vnoise(x / 4, y / 14, 16, 3) * 0.6 + vnoise(x / 2, y / 6, 32, 4) * 0.4, a = Math.abs(vnoise(x / 6, y / 22, 11, 9) - 0.5) < 0.06, b = fbm(x / 14, y / 14, 5, 2); return { c: a ? KAYU[0] : pick(KAYU, 0.16 + n * 0.58 + (b - 0.5) * 0.16), h: a ? 0 : 0.5 + n * 0.6 }; }, true, 1.8);
/** ujung batang terpotong: lingkar tahun. */
export const texTunggul = () => datar(24, 24, (x, y) => { const r = Math.hypot(x - 11.5, y - 11.5) + (h2(x >> 1, y >> 1, 3) - 0.5) * 0.7; return r > 11.6 ? null : [r > 9.8 ? KAYU[1] : pick(KAYU, 0.72 + (Math.floor(r * 1.1) % 2 ? 0.16 : -0.06)), 1]; });
/** kain batik biru sogan untuk jemuran. */
export const texBatik = (seed: number) => datar(40, 30, (x, y) => {
  const W = [pal("#1a2a4a", "#2b4470", "#e8d9b0"), pal("#4a2414", "#7c4522", "#ecd29a"), pal("#5a1626", "#8d2a34", "#f0cf9a")][seed % 3], u = mod(x + (seed ? y : 0), 10) - 5, v = mod(y, 10) - 5, k = Math.hypot(Math.abs(u) - 2.5, Math.abs(v) - 2.5);
  if (y > 27 && h2(x, 1, seed) > 0.5) return null;
  if (y < 2 || y > 25 || x < 2 || x > 37) return [W[2], 1];
  return [k < 2.5 && k > 1.4 ? W[2] : h2(x, y, seed) > 0.8 ? W[0] : W[1], 1];
});
/** lampion merah: rangka bambu dan nyala di dalam. */
export const texLampion = () => datar(16, 16, (x, y) => { const R = pal("#8a1a1a", "#c42a20", "#ee4a2c", "#ff8a4a"), a = Math.abs(((x * 2) % 32) - 15.5) / 16; return y < 2 || y > 13 ? ["#e0a83a", 1] : [y % 4 === 1 ? R[0] : pick(R, 0.85 - Math.abs(y - 8) * 0.06 - a * 0.2), 1]; });
export const DAERAH = { L1, L2, TANGGA1, TANGGA2 };

/** dipakai lukisan tanah hutan. */
export const PALET = { PASIR, RUMPUT, BATU, LUMUT, KAYU }; export { pal, petak, vo };
