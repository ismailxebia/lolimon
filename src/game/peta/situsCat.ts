/** CAT Situs Gunung Arga: lapisan tanah di dinding galian, kain tenda, dan peta kerja. */
import { fbm, h2, hx, paint, pick, vnoise, type Tex } from "../textures";
import { KAYU_, TANAH_ } from "./situsWarna";

/** dinding galian, 64 x 64 piksel = 2 x 2 satuan; barisnya mengikuti ketinggian y = -1..1, jadi lapisannya bersambung di semua dinding. Dari bawah: tanah liat, pasir berkerikil, abu gunung, tanah merah, dan humus berakar. */
export const texLapis = (): Tex => paint(64, 64, (x, y) => {
  const n = fbm(x / 8, y / 8, 8, 201), b = fbm(x / 20, y / 6, 3, 203), i = h2(x, y, 205), t = (63 - y) / 63 * 2 - 1 + (b - 0.5) * 0.13, k = h2(x >> 2, y >> 1, 207);
  if (t > 0.86) return { c: pick(TANAH_.humus, 0.3 + n * 0.6), h: 0.7 + n * 0.3 };
  if (t > 0.8 && Math.abs(vnoise(x / 3, y / 9, 21, 209) - 0.5) < 0.08) return { c: hx("#b58a5c"), h: 1 };
  if (t > 0.62) return { c: pick(TANAH_.coklat, 0.25 + n * 0.55 + (k > 0.9 ? 0.25 : 0)), h: 0.5 + n * 0.4 };
  if (t > 0.5) return { c: pick(TANAH_.abu, 0.35 + n * 0.6), h: 0.85 };
  if (t > 0.05) return { c: pick(TANAH_.merah, 0.2 + n * 0.6 + (i > 0.95 ? 0.2 : 0)), h: 0.45 + n * 0.4 };
  if (t > -0.12) return { c: pick(TANAH_.abu, 0.05 + n * 0.55), h: 0.8 };
  if (t > -0.5) return k > 0.72 ? { c: pick(TANAH_.kerikil, 0.4 + (i - 0.5) * 0.4), h: 1 } : { c: pick(TANAH_.coklat, 0.08 + n * 0.5), h: 0.3 };
  return { c: pick(TANAH_.liat, 0.2 + n * 0.6), h: 0.5 + n * 0.3 };
}, true, 1.8);
/** kain terpal: anyaman kasar, jahitan, dan tambalan. 64 piksel = 2 satuan. */
export const texTerpal = (): Tex => paint(64, 64, (x, y) => {
  const n = fbm(x / 9, y / 9, 7, 221), b = fbm(x / 26, y / 26, 2, 223), jahit = x % 32 === 0, benang = x % 32 === 2 && y % 5 < 3, tambal = x > 38 && x < 52 && y > 14 && y < 26;
  const t = 0.5 + (n - 0.5) * 0.36 + (b - 0.5) * 0.5 + ((x + y) % 2 ? 0.05 : -0.03) - (jahit ? 0.3 : 0) + (benang ? 0.2 : 0) + (tambal ? (x === 39 || x === 51 || y === 15 || y === 25 ? -0.26 : 0.16) : 0); return { c: pick(KAYU_.terpal, t), h: 0.5 + (jahit ? -0.4 : 0) + n * 0.4 };
}, true, 1.2);
/** peta kerja di meja: denah candi, kisi galian, dan satu tanda merah. 32 x 24 piksel. */
export const texDenah = (): Tex => paint(32, 24, (x, y) => {
  const u = x - 16, v = y - 10, r = Math.max(Math.abs(u), Math.abs(v)); if ((x === 11 || x === 12) && (y === 18 || y === 19)) return { c: hx("#d8301f"), h: 1 }; if (r === 7 || r === 4 || (r < 3 && r > 1)) return { c: hx("#5a3b2a"), h: 1 }; if (x % 8 === 3 || y % 8 === 3) return { c: hx("#d6c08e"), h: 1 };
  return { c: hx(h2(x, y, 231) > 0.86 ? "#e6d3a2" : "#f3e4ba"), h: 1 };
}, false, 0.2);
