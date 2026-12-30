/** Bahan jembatan timur, 32 piksel per satuan: bambu tua yang sudah kering dan pelupuh (bambu yang dipecah lalu digelar jadi papan). Warnanya jerami kusam, bukan cokelat madu, karena sudah lama kena panas dan air. */
import { h2, mod, paint, pick, vnoise } from "../textures";
import { pal } from "./cat";

const TUA = pal("#332b1f", "#4d422d", "#6a5c40", "#857552", "#9f8e66", "#b7a67c", "#cdbf98");
const PELUPUH = pal("#2c261d", "#453b2b", "#5e523c", "#776950", "#8e7f62", "#a49577", "#b9ab8c");
/** letak buku di satu batang sepanjang 40 piksel; jarak antar-bukunya tidak persis sama. */
export const BUKU = [0, 13, 27], PANJANG_CAT = 40;

/** batang: serat memanjang, buku pucat dengan garis gelap di bawahnya, noda jamur, dan sedikit sisa hijau di dekat bukunya. */
export const texBambuTua = () => paint(32, PANJANG_CAT, (x, y) => {
  let d = 99; for (const b of BUKU) { const q = mod(y - b + 20, 40) - 20; if (Math.abs(q) < Math.abs(d)) d = q; }
  const serat = 0.65 * h2(x, 3, 19) + 0.35 * h2(x, y >> 2, 23), noda = vnoise(x / 8, y / 10, 4, 7), bintik = h2(x, y, 41) > 0.965 ? 0.16 : 0;
  const k = d === 0 ? 0.08 : d === -1 ? 0.8 : d === -2 ? 0.66 : 0.36 + 0.26 * serat + 0.26 * noda - (d > 0 && d < 4 ? 0.1 : 0) - bintik, c = pick(TUA, k);
  const hijau = d > 0 && d < 7 && noda > 0.5 ? 0.12 : 0; return { c: [c[0] * (1 - hijau), c[1], c[2] * (1 - hijau * 0.6)], h: d === -1 ? 0.95 : d === 0 ? 0.2 : 0.5 + serat * 0.12 };
}, true, 1.1);

/** pelupuh: bilah tipis berjajar, retaknya memanjang dan putus-putus, bekas bukunya berselang-seling antar-bilah. Empat papan berbeda dalam satu gambar. */
export const texPelupuh = () => paint(32, 52, (x, y) => {
  const bilah = x >> 1, tepi = x % 8 === 0 || x % 8 === 7, buku = mod(y + Math.floor(h2(bilah, 4, 9) * 5) + (x >> 3) * 9, 17), retak = (x & 1) === 0 && h2(bilah, y >> 3, 31) > 0.45, aus = vnoise(x / 8, y / 13, 4, 3);
  const k = 0.42 + 0.3 * (h2(bilah, 1, 77) - 0.3) + 0.24 * (aus - 0.4) + 0.1 * h2(x, y >> 1, 5) - (retak ? 0.24 : 0) - (buku === 0 ? 0.2 : 0) + (buku === 1 ? 0.14 : 0) - (tepi ? 0.1 : 0);
  return { c: pick(PELUPUH, k), h: retak ? 0.2 : buku === 1 ? 0.8 : 0.5 + 0.1 * h2(bilah, 2) };
}, true, 1.2);
