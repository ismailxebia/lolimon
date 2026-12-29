/** CAT Lembah Banyu Undak: rumpun padi, atap jerami, bebek, dan burung kuntul. Paletnya sekeluarga dengan kampung dan hutan. */
import { fbm, finish, h2, paint, pick, rng, vnoise, type RGB, type Tex } from "../textures";
import { pal, petak, vo } from "./cat";
import { huruf } from "./satwa";

/** PADI: empat rumpun, 24 x 28 piksel: semai muda, padi hijau, dan dua rumpun menguning yang merunduk. */
export function texPadi() {
  const W = 24, T = 28, n = 4, d = new Uint8Array(W * n * T * 4), H = pal("#1f5a3c", "#358a45", "#5bb04a", "#8fd055", "#c6ec76"), M = pal("#4c7a36", "#79a83e", "#b0c650", "#e0d468", "#f6ec9c"), B = pal("#b8792c", "#dca03a", "#f3c556", "#ffe792");
  const titik = (k: number, x: number, y: number, c: RGB) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < W && y >= 0 && y < T) d.set([...c, 255], (y * W * n + k * W + x) * 4); };
  for (let k = 0; k < n; k++) {
    const rd = rng(910 + k * 17), P = k < 2 ? H : M, jml = [7, 15, 13, 13][k];
    for (let i = 0; i < jml; i++) {
      const a = (i + 0.5) / jml - 0.5, L = [11, 21, 19, 21][k] * (0.72 + rd() * 0.36), rebah = a * [14, 17, 20, 20][k] + (rd() - 0.5) * 4, x0 = 12 + a * [5, 9, 8, 8][k], g = rd() * 0.25;
      for (let y = 0; y < L; y++) { const t = y / L, x = x0 + rebah * t * t, yy = y - (t > 0.8 ? (t - 0.8) * 12 : 0); titik(k, x, yy, pick(P, 0.08 + g + t * 0.7)); if (t < 0.45 && k) titik(k, x + 1, yy, pick(P, g + t * 0.6)); }
      // malai: bulir beruntai dari pucuk, merunduk karena berat
      if (k > 1 && i % 2 === 0) { const s = Math.sign(rebah) || 1; let x = x0 + rebah * 0.8, y = L * 0.92; for (let b = 0; b < 9; b++) { x += s * (b < 3 ? 0.9 : 0.45); y -= b < 2 ? -0.5 : 1; titik(k, x, y, pick(B, 0.35 + rd() * 0.65)); if (b % 2) titik(k, x + s, y, pick(B, rd() * 0.7)); } }
    }
  }
  return finish(W * n, T, d, true, false);
}
/** atap jerami: helai menjuntai berlapis-lapis. */
export const texJerami = (): Tex => paint(64, 64, (x, y) => {
  const P = pal("#4a3322", "#6e4e2e", "#94703e", "#b99450", "#d9b96c", "#f0d890"), L = 13, q = y + ((h2(x, 0, 5) * 7) | 0), v = (q % L) / L, id = h2(x, (q / L) | 0, 7), n = vnoise(x / 3, y / 15, 21, 9);
  return { c: pick(P, 0.62 - v * 0.42 + (id - 0.5) * 0.4 + (n - 0.5) * 0.3), h: 1 - v * 0.7 + id * 0.3 };
}, true, 1.8);

const BEBEK = [[
  ".........kkk..", "........kwwwk.", "........kwekyy", "........kwwkk.", "kk.....kwwwk..", "kwkkkkkkwwwk..", "kwwwwsswwwwk..", ".kwwsssswwk...", "..kkwwwwkk....", "....kkkk......",
]];
// kuntul: berdiri, menunduk mencari makan, sayap naik, sayap turun
const KUNTUL = [
  [".........kkk......", "........kwwek.....", "........kwwwyyy...", ".........kwk......", ".........kwk......", "........kwk.......", "........kwk.......", ".......kwwk.......", "....kkkwwwk.......", "...kwwwwwwk.......", "..kwwsswwwk.......", ".kwssswwwk........", "..kkkwwkk.........", ".....y.y..........", ".....y.y..........", ".....y.y..........", ".....y.y..........", "....yy.yy........."],
  ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "..........kkkk....", "....kkkkkkwwwwk...", "...kwwwwwwwkkwwk..", "..kwwsswwwk..kwek.", ".kwssswwwk...kwwk.", "..kkkwwkk.....yy..", ".....y.y......yy..", ".....y.y.......y..", ".....y.y..........", ".....y.y..........", "....yy.yy........."],
  ["...kk.............", "...kwk............", "...kwwk...........", "....kwwk..........", "....kwwwk.........", ".....kwwwk........", ".....kwwwk..kkk...", "......kwwwkkwwek..", "yyyykkwwwwwwwwwyyy", "....kkwwwwwkkkk...", "......kkkkk.......", "..................", "..................", "..................", "..................", "..................", "..................", ".................."],
  ["..................", "..................", "..................", "..................", "..................", "............kkk...", "....kkkkkkkkwwek..", "yyyykwwwwwwwwwwyyy", "....kkwwwwwkkkk...", "......kwwwk.......", ".....kwwwk........", ".....kwwk.........", "....kwwk..........", "....kwk...........", "....kk............", "..................", "..................", ".................."],
];
export const texBebek = () => huruf(BEBEK, { k: "#4a3a34", w: "#fff8e8", s: "#d8c4a4", e: "#1a0c0a", y: "#f0a23a" });
export const texKuntul = () => huruf(KUNTUL, { k: "#7f8f9c", w: "#ffffff", s: "#d2dfe8", e: "#1a1420", y: "#e8a83a" });
/** muka tebing: bidang batu lebar yang menyatu, lapisan tipis miring, dan sedikit retak. Bongkahnya sendiri datang dari bentuk, bukan dari gambar ini. 256 piksel = 8 satuan. */
export const texCadas = (): Tex => paint(256, 256, (x, y) => {
  const P = pal("#3f3536", "#5c4b45", "#7a6553", "#968064", "#b09a78", "#cab690", "#e4d3aa"), n = fbm(x / 8, y / 8, 32, 41), b = fbm(x / 64, y / 64, 4, 43), s = vnoise(x / 32, y / 4, 8, 47), g = h2(x, y, 5);
  petak(x + (n - 0.5) * 14, y + (b - 0.5) * 26, 256 / 6, 256 / 8, 6, 8, 93, 0.95); const retak = vo[1] < 0.9 + n && fbm(x / 32, y / 32, 8, 49) > 0.47;
  const t = 0.5 + (vo[2] - 0.5) * 0.2 + (b - 0.5) * 0.55 + (n - 0.5) * 0.34 + (s - 0.5) * 0.26 + (g > 0.94 ? 0.12 : g < 0.05 ? -0.14 : 0);
  return { c: pick(P, retak ? 0.06 + n * 0.12 : t), h: retak ? 0 : 0.55 + n * 0.4 + s * 0.25 };
}, true, 1.5);
/** tali serat: pilinan serong, 8 piksel. */
export function texTali() { const d = new Uint8Array(8 * 8 * 4), P = pal("#7d6240", "#a88a5c", "#c9ac78", "#dcc494"); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) d.set([...P[(x + y) % 4], 255], (y * 8 + x) * 4); return finish(8, 8, d, true, true); }
