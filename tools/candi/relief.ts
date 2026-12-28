/** npm run candi -> satu lembar ukiran untuk dinding Candi Wening: public/candi/relief.png
 *
 * 32 piksel per satuan dunia seperti semua benda di map. r = tinggi, g = cahaya di celah, b = lengkung permukaan.
 *   baris 1: kalpataru (pohon hayat), jendela kerawang, dan medali teratai, masing-masing 72 x 100 | baris 2: kepala Kala 64 x 58 dari medan tinggi Kartu Suci */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PNG } from "pngjs";
import { KALA, LEMBAR, PANEL, SEL, type Panel } from "../../src/game/peta/reliefCandi";

const akar = fileURLToPath(new URL("../../public/", import.meta.url)), W = LEMBAR.w, H = LEMBAR.h, out = new PNG({ width: W, height: H, colorType: 2 });
for (let i = 0; i < W * H; i++) out.data.set([0, 255, 128, 255], i * 4);
const jepit = (x: number) => Math.min(1, Math.max(0, x)), mod = (a: number, n: number) => ((a % n) + n) % n, kubah = (d: number) => Math.sqrt(Math.max(0, 1 - d * d));
/** kelopak: runcing di ujung, bertulang di tengah. (x, y) dari pangkal, a = arah, L = panjang, B = setengah lebar. 0 = di luar. */
function daun(x: number, y: number, a: number, L: number, B: number) { const u = x * Math.cos(a) + y * Math.sin(a), v = -x * Math.sin(a) + y * Math.cos(a), t = u / L; if (t < 0 || t > 1) return 0; const w = B * Math.sin(Math.PI * Math.pow(t, 0.72)) , q = Math.abs(v) / Math.max(w, 0.01); return q > 1 ? 0 : 0.35 + 0.65 * kubah(q * 0.94) * (0.72 + 0.28 * Math.sin(Math.PI * t)) - (Math.abs(v) < 0.55 && t < 0.86 ? 0.3 : 0); }
/** pilin: batang yang melingkar masuk ke satu kuntum. */
function pilin(x: number, y: number, R: number, arah: number) { const r = Math.hypot(x, y) / R; if (r > 1.12) return 0; if (r < 0.26) return 0.6 + 0.4 * kubah(r / 0.26); const a = (Math.atan2(y, x * arah) / (Math.PI * 2) + 1) % 1, k = Math.abs(mod(r * 1.55 - a, 1) - 0.5) * 2; return k > 0.42 ? 0.45 + 0.55 * kubah((1 - k) / 0.58 * 0.9) : 0; }

/** relung berlengkung di dalam bingkai berpelipit; isi dipanggil dengan koordinat dari tengah relung (y ke atas dari ambangnya). */
function relung(x: number, y: number, isi: (x: number, y: number) => number): number {
  const cx = x - 35.5, tepi = Math.min(x, 71 - x, y, 99 - y); if (tepi < 5) return tepi < 1 ? 0.34 : tepi < 3 ? 0.52 : 0.42;
  const by = 86 - y; if (by < 0) { const q = y - 86; return q < 2 ? 0.58 : q < 6 ? 0.42 + 0.2 * kubah((mod(cx, 7) - 3.5) / 3.6) : 0.5; }
  const R = 24, pusat = 50, d = by > pusat ? Math.hypot(cx, by - pusat) : Math.abs(cx);
  if (d < R) return 0.06 + 0.5 * isi(cx, by);
  if (d < R + 1.5) return 0.32; if (d < R + 4.5) return 0.54; if (by <= pusat) return d < R + 9 ? (by < 5 || (by > pusat - 5) ? 0.62 : 0.5 - 0.1 * Math.abs(Math.sin(cx * 0.9))) : 0.4;
  // sudut di atas lengkung: satu sulur berpilin
  const s = pilin(Math.abs(cx) - 23, by - 76, 7.5, 1); return 0.3 + 0.22 * s;
}
const UKIRAN: Record<Panel, (x: number, y: number) => number> = {
  // pohon hayat: jambangan, batang, lalu tajuk berlapis daun yang meruncing ke atas, dinaungi payung
  kalpataru: (x, y) => relung(x, y, (u, v) => {
    let h = 0; const a = Math.abs(u); if (v < 4) h = a < 9 ? 0.7 : a < 16 ? 0.4 : 0; else if (v < 15) { const w = 4 + 5.5 * Math.sin(Math.PI * jepit((v - 3) / 12.5)); if (a < w) h = 0.45 + 0.5 * kubah(a / w) - (Math.abs(v - 10) < 0.6 ? 0.25 : 0); } else if (v < 17) h = a < 6 ? 0.8 : 0;
    if (v > 14 && v < 30 && a < 2.2) h = Math.max(h, 0.7);
    for (const [px, py, R] of [[10, 20, 6.2], [17, 12, 4.4]]) h = Math.max(h, 0.8 * pilin(a - px, v - py, R, 1));
    for (let b = 5; b >= 0; b--) { const yy = 25.5 + b * 6.6, w = 17 * Math.sin(Math.PI * (0.36 + 0.56 * (b / 5.4))), n = [2, 2.5, 2, 1.5, 1, 0.5][b]; for (let i = -n; i <= n; i++) { const px = (i / Math.max(n, 0.5)) * w * 0.74, k = daun(u - px, v - yy, Math.PI / 2 - (px / 17) * 1.0, 13, 4.7); if (k > 0) h = 0.34 + 0.055 * (5 - b) + k * 0.42; } }
    if (v > 64 && v < 71) { const w = (71 - v) * 1.5; if (a < w) h = Math.max(h, 0.6 + 0.3 * kubah(a / w)); } if (v >= 70 && v < 73 && a < 1.2) h = 0.8; return jepit(h);
  }),
  // jendela kerawang: kisi belah ketupat dengan bunga kecil di tiap simpulnya
  kerawang: (x, y) => relung(x, y, (u, v) => { const p = mod(u + 6, 12) - 6, q = mod(v, 14) - 7, d = Math.abs(p) / 6 + Math.abs(q) / 7, s = Math.hypot(Math.abs(p) - 6, q) < 2.6 || Math.hypot(p, Math.abs(q) - 7) < 2.6; return s ? 1 : Math.abs(d - 1) < 0.24 ? 0.78 : 0; }),
  // medali teratai: dua lapis kelopak di dalam lingkar manik, sulur di empat sudutnya
  teratai: (x, y) => { const cx = x - 35.5, cy = 49.5 - y, tepi = Math.min(x, 71 - x, y, 99 - y); if (tepi < 5) return tepi < 1 ? 0.34 : tepi < 3 ? 0.52 : 0.42; if (tepi < 6.5) return 0.2; const r = Math.hypot(cx, cy), a = Math.atan2(cy, cx);
    if (r > 28.5) { const s = pilin(Math.abs(cx) - 20, Math.abs(cy) - 34, 9.5, 1), t = daun(Math.abs(cx) - 3, Math.abs(cy) - 31, 0.9, 13, 3.4); return 0.14 + 0.4 * Math.max(s, t * 0.9); } if (r > 24.5) return 0.44 + 0.16 * kubah((mod((a * 18) / Math.PI, 1) - 0.5) * 2); if (r > 23) return 0.2;
    let h = 0; const kel = (n: number, g: number, L: number, B: number, dasar: number) => { for (let i = 0; i < n; i++) { const w = ((i + g) / n) * Math.PI * 2, k = daun(cx, cy, w, L, B); if (k > 0) h = Math.max(h, dasar + k * 0.42); } }; kel(8, 0.5, 23, 5.6, 0.1); kel(8, 0, 17, 5.2, 0.34); if (r < 6) h = 0.62 + 0.34 * kubah(r / 6) - (r > 4.4 && r < 5.2 ? 0.25 : 0); return 0.1 + 0.52 * h; },
};
/** rata-rata kotak di sekitar satu piksel, untuk celah dan lengkung. */
function kabur(T: Float32Array, w: number, h: number, r: number) { const o = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, n = 0; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; s += T[Y * w + X]; n++; } o[y * w + x] = s / n; } return o; }
PANEL.forEach((id, k) => {
  const { w, h } = SEL, T = new Float32Array(w * h), f = UKIRAN[id]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (const [i, j] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) s += f(x + i - 0.5, y + j - 0.5); T[y * w + x] = jepit(s / 4); }
  const dekat = kabur(T, w, h, 1), jauh = kabur(T, w, h, 4); for (let i = 0; i < w * h; i++) out.data.set([Math.round(T[i] * 255), Math.round(255 * jepit(1 - Math.max(0, jauh[i] - T[i]) * 2.6)), Math.round(255 * jepit(0.5 + (T[i] - dekat[i]) * 1.6))], ((Math.floor(i / w)) * W + k * w + (i % w)) * 4);
});
{ // kepala Kala: rata-ratakan kotak 5 x 5 piksel kartu menjadi satu piksel
  const a = PNG.sync.read(readFileSync(`${akar}kartu/depan.png`)), b = PNG.sync.read(readFileSync(`${akar}kartu/depan.bahan.png`)), k = 5;
  for (let y = 0; y < KALA.h; y++) for (let x = 0; x < KALA.w; x++) { let t = 0, c = 0, l = 0; for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) { const q = ((y * k + j) * a.width + 200 + x * k + i) * 4; t += b.data[q]; c += a.data[q + 2]; l += b.data[q + 2]; } out.data.set([t, c, l].map((q) => Math.round(q / (k * k))), ((KALA.y + y) * W + KALA.x + x) * 4); }
}
mkdirSync(`${akar}candi`, { recursive: true }); writeFileSync(`${akar}candi/relief.png`, PNG.sync.write(out, { colorType: 2 }));
console.log(`public/candi/relief.png ${W}x${H}`);
