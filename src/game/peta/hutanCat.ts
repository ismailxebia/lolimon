/** CAT hutan Alas Wingit: lukisan tanah berlumut dengan serasah daun, rumput tinggi, kain poleng, dan papan nama. Piksel dan paletnya sekeluarga dengan kampung. */
import { fbm, finish, h2, hx, pick, rng, type RGB } from "../textures";
import { PALET, pal, petak, PPU, vo } from "./cat";
import type { Halangan } from "./denah";
import * as HUTAN from "./denahHutan";
import type { Lahan } from "./denahHutan";

const TANAH = pal("#4a3530", "#664a38", "#86623f", "#a68054", "#c49f6a", "#dcbf87", "#eed9a8");
const HIJAU = pal("#1b3c39", "#28553a", "#3f743c", "#5f9340", "#86ac48", "#aec65a", "#d9de84");
const SERASAH = pal("#7c4a2c", "#a8632f", "#cf9040", "#e2b45c", "#8f5a34", "#b9c25a");

/** lukisan tanah seluruh hutan; susunannya sama dengan `catTanah` kampung. */
export async function catHutan(rintang: Halangan, pohon: { x: number; z: number; r: number }[], jeda: () => Promise<void>, H: Lahan = HUTAN) {
  const w = (H.X1 - H.X0) * PPU, h = (H.Z1 - H.Z0) * PPU, col = new Uint8Array(w * h * 4), nrm = new Uint8Array(w * h * 4), hh = new Float32Array(w * h), C = 5;
  const K = 4, gw = w / K + 2, gh = h / K + 2, zona = new Float32Array(gw * gh * C);
  for (let j = 0; j < gh; j++) { if (j % 30 === 0) await jeda(); for (let i = 0; i < gw; i++) {
    const x = H.X0 + (i * K) / PPU, z = H.Z0 + (j * K) / PPU, k = (j * gw + i) * C; let ao = 1, serasah = 0;
    zona[k] = H.pasir(x, z); zona[k + 1] = Math.min(3, H.tepiAir(x, z)); zona[k + 2] = Math.min(1, H.rimbun(x, z) * 4);
    for (const b of rintang.bulat) ao = Math.min(ao, 0.5 + Math.max(0, Math.hypot(b.x - H.HX - x, b.z - z) - b.r) * 1.2);
    for (const b of rintang.kotak) ao = Math.min(ao, 0.45 + Math.hypot(Math.max(0, b.x0 - H.HX - x, x - b.x1 + H.HX), Math.max(0, b.z0 - z, z - b.z1)) * 0.9);
    for (const p of pohon) serasah = Math.max(serasah, 1 - Math.hypot(p.x - x, p.z - z) / (p.r * 1.15));
    zona[k + 3] = Math.min(1, ao) * H.gelapDepan(x, z); zona[k + 4] = Math.max(0, serasah);
  } }
  const ambil = (x: number, y: number, c: number) => { const u = x / K, v = y / K, i = u | 0, j = v | 0, f = u - i, g = v - j, k = (j * gw + i) * C + c, m = k + gw * C; return (zona[k] * (1 - f) + zona[k + C] * f) * (1 - g) + (zona[m] * (1 - f) + zona[m + C] * f) * g; };
  const N = 256, ub = new Float32Array(N * N), ub2 = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { ub[y * N + x] = fbm(x / 8, y / 8, N / 8, 27); ub2[y * N + x] = fbm(x / 32, y / 32, N / 32, 39); }
  for (let y = 0; y < h; y++) {
    if (y % 48 === 0) await jeda();
    for (let x = 0; x < w; x++) {
      const n = ub[(y & 255) * N + (x & 255)], b = ub2[(y % 251 & 255) * N + (x % 253 & 255)], r = h2(x, y, 3), s = ambil(x, y, 0), air = ambil(x, y, 1) + (n - 0.5) * 0.25, rb = ambil(x, y, 2), sr = ambil(x, y, 4);
      let c: RGB, t: number, tg: number; const campur = s * (1 - rb * 0.75) + (b - 0.5) * 0.7 + (n - 0.5) * 0.45;
      if (campur > 0.5) { // tanah setapak: tengahnya terang karena sering diinjak, tepinya gembur
        petak(x, y, 7, 5, 1 << 12, 1 << 12, 11);
        t = 0.42 + Math.min(0.28, (campur - 0.5) * 0.6) + (b - 0.5) * 0.45 + (n - 0.5) * 0.36 - (vo[4] > 1.4 ? 0.09 : 0) + (vo[4] < -1.2 ? 0.05 : 0) - (campur < 0.6 ? 0.16 : 0);
        if (vo[2] > 0.95 && vo[0] < 2.7) { c = pick(PALET.BATU, 0.56 - vo[4] * 0.12); tg = 1; } else { c = pick(TANAH, t); tg = 0.3 + t * 0.4; }
      } else { // lumut dan rumput pendek; di petak rumput tinggi dasarnya lebih teduh
        const L = 6, q = y + ((h2(x, 0, 9) * 17) | 0), v = (q % L) / L, id = h2(x, (q / L) | 0, 13);
        t = 0.4 + (b - 0.5) * 0.78 + (n - 0.5) * 0.34 + (0.5 - v) * 0.22 + (id - 0.5) * 0.18 - rb * 0.2 - (campur > 0.42 ? 0.1 : 0);
        c = pick(HIJAU, t); tg = 0.4 + (1 - v) * 0.5;
        if (b * 0.7 + n * 0.5 > 0.78 && rb < 0.3) { c = pick(PALET.LUMUT, 0.42 + (n - 0.5) * 0.9 + (r - 0.5) * 0.2); tg = 0.9 + n * 0.3; }
        if (id > 0.995 && v < 0.35 && rb < 0.2) c = pick(pal("#fbf4dc", "#f6c64a", "#d9b8f0"), h2(x >> 2, y >> 2, 2));
      }
      // serasah: daun gugur kecil bergerombol di bawah tajuk, menyebar jarang ke jalan
      petak(x + (n - 0.5) * 4, y, 6, 5, 1 << 12, 1 << 12, 57);
      if (vo[2] < 0.03 + sr * 0.5 - rb * 0.3 && vo[0] < 2.4 - Math.abs(vo[3]) * 0.3 && vo[1] > 0.5) { const m = h2(((x / 6) | 0) + 31, (y / 5) | 0, 77); c = pick(SERASAH, m); if (vo[3] + vo[4] > 1) c = [c[0] * 0.74, c[1] * 0.74, c[2] * 0.8]; tg = 0.9; }
      if (air < 0.62) { const k = Math.max(0, air / 0.62); petak(x, y, 10, 8, 1 << 12, 1 << 12, 23);
        if (k < 0.75) { const q = vo[1] < 1.4 ? pick(PALET.BATU, 0.05) : pick(PALET.BATU, 0.22 + vo[2] * 0.4 + (n - 0.5) * 0.4), m = Math.max(0.25, k + 0.2); c = [q[0] * m, q[1] * (m + 0.05), q[2] * m]; tg = vo[1] < 1.4 ? 0 : 0.8; } else c = [c[0] * 0.72, c[1] * 0.75, c[2] * 0.74]; }
      const ao = ambil(x, y, 3), ka = ao >= 1 ? 1 : Math.round((ao + (r - 0.5) * 0.16) * 6) / 6, i = ((h - 1 - y) * w + x) * 4, m = Math.min(1, ka);
      col[i] = c[0] * m; col[i + 1] = c[1] * (m + (1 - m) * 0.14); col[i + 2] = Math.min(255, c[2] * (m + (1 - m) * 0.42)); col[i + 3] = 255; hh[y * w + x] = tg;
    }
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = hh[y * w + Math.max(0, x - 1)] - hh[y * w + Math.min(w - 1, x + 1)], b = hh[Math.min(h - 1, y + 1) * w + x] - hh[Math.max(0, y - 1) * w + x], l = Math.hypot(a * 1.3, b * 1.3, 1), i = ((h - 1 - y) * w + x) * 4;
    nrm[i] = ((a * 1.3) / l) * 127 + 128; nrm[i + 1] = ((b * 1.3) / l) * 127 + 128; nrm[i + 2] = 127 / l + 128; nrm[i + 3] = 255;
  }
  return { map: finish(w, h, col, true, false), normal: finish(w, h, nrm, false, false) };
}

/** RUMPUT TINGGI: 4 rumpun, 32 x 36 piksel. Warnanya lebih kuning dari rumput biasa supaya petaknya langsung dikenali; dua rumpun terakhir berbulir. */
export function texIlalang() {
  const W = 32, T = 36, n = 4, d = new Uint8Array(W * n * T * 4), P = pal("#17433a", "#256040", "#3d8044", "#66a448", "#9cc852", "#cfe070", "#f3f2a8"), B = pal("#b8803a", "#e0b050", "#f8dc92");
  const titik = (k: number, x: number, y: number, c: RGB) => { if (x < 0 || x >= W || y < 0 || y >= T) return; d.set([...c, 255], (y * W * n + k * W + x) * 4); };
  for (let k = 0; k < n; k++) { const rd = rng(700 + k * 13), jml = 15;
    for (let i = 0; i < jml; i++) {
      const depan = i / jml, x0 = 5 + rd() * 22, L = (depan < 0.5 ? 26 + rd() * 10 : 14 + rd() * 14), rebah = (rd() - 0.5) * 16 + (x0 - 16) * 0.45, tebal = depan < 0.5 ? 1.6 : 2.3;
      for (let y = 0; y < L; y++) { const t = y / L, x = x0 + rebah * t * t * (1 - t * 0.12), l = Math.max(1, Math.round(tebal * (1 - t * 0.8))), jatuh = t > 0.86 ? 1 : 0, g = 0.06 + t * 0.62 + depan * 0.24;
        for (let q = 0; q < l; q++) titik(k, Math.round(x) + q, Math.round(y - jatuh * (t - 0.86) * 14), pick(P, g + (q === 0 ? 0.12 : -0.1))); }
      if (k > 1 && depan < 0.42 && L > 28) for (let y = 0; y < 8; y++) { const X = Math.round(x0 + rebah * 0.88) + (y > 5 ? Math.sign(rebah) : 0), Y = Math.round(L) - 6 + y; titik(k, X, Y, pick(B, 0.5 + (rd() - 0.3) * 0.6)); if (y % 2 === 0 && y < 7) titik(k, X + (y % 4 ? 1 : -1), Y, pick(B, rd() * 0.8)); }
    } }
  return finish(W * n, T, d, true, false);
}
/** kain poleng: kotak gelap, krem, dan abu bergantian; dililitkan pada pohon keramat. */
export function texPoleng() {
  const w = 48, h = 16, d = new Uint8Array(w * h * 4), G = hx("#24302f"), K = hx("#f6ead0"), A = hx("#8d9488");
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = (x >> 2) & 1, b = (y >> 2) & 1, lis = y < 1 || y > 14, c = lis ? hx("#c8402c") : a && b ? G : a || b ? A : K, m = 0.86 + h2(x, y, 5) * 0.2 - ((x + (y >> 1)) % 12 === 0 ? 0.16 : 0); d.set([Math.min(255, c[0] * m), Math.min(255, c[1] * m), Math.min(255, c[2] * m), 255], (y * w + x) * 4); }
  return finish(w, h, d, true, true);
}
/** papan nama kayu bergambar daun dan panah. `kiri` = arah panahnya. */
export function texPapan(kiri: boolean) {
  const G = ["................................", ".kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.", "khhhhhhhhhhhhhhhhhhhhhhhhhhhhhhk", "kmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmk", "kmmmmmcmmmmmmmmmmmmmmmgggmmmmmmk", "kmmmmccmmmmmmmmmmmmmgggGgggmmmmk", "kmmmccccccccccmmmmmmggGgGggmmmmk", "kmmcccccccccccmmmmmmgGgggGgmmmmk", "kmmmccccccccccmmmmmmggGgGggmmmmk", "kmmmmccmmmmmmmmmmmmmmggGggmmmmmk", "kmmmmmcmmmmmmmmmmmmmmmmtmmmmmmmk", "kmmmmmmmmmmmmmmmmmmmmmmtmmmmmmmk", "kddddddddddddddddddddddddddddddk", ".kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk."];
  const P: Record<string, string> = { k: "#2b1c1c", h: "#c39c74", m: "#a67b5a", d: "#664536", c: "#ffedc4", g: "#6c994d", G: "#9abc5e", t: "#472f28" }, w = 32, h = G.length, d = new Uint8Array(w * h * 4);
  G.forEach((s, y) => [...s].forEach((c, x) => { if (P[c]) { const q = hx(P[c]), m = c === "m" ? 0.92 + h2(x >> 2, y, 4) * 0.16 : 1; d.set([q[0] * m, q[1] * m, q[2] * m, 255], ((h - 1 - y) * w + (kiri ? x : w - 1 - x)) * 4); } }));
  return finish(w, h, d, true, false);
}
