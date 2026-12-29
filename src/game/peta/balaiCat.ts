/** Bahan ruang dalam balai, 32 piksel per satuan seperti semua benda di map. */
import { finish, h2, mod, paint, pick, type RGB } from "../textures";
import { pal } from "./cat";

const lukis = (w: number, h: number, f: (x: number, y: number) => RGB | null) => {
  const d = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = f(x, y); if (c) d.set([...c, 255], ((h - 1 - y) * w + x) * 4); }
  return finish(w, h, d, true, false);
};
/** bintik halus nyaris putih; warnanya datang dari titik geometri (tanah liat, kain, perunggu). */
export const texPolos = () => paint(32, 32, (x, y) => { const k = 0.82 + 0.1 * h2(x >> 1, y >> 1, 4) + 0.08 * h2(x, y, 9), v = Math.round(k * 12) / 12 * 255; return { c: [v, v, v], h: 0.4 + 0.2 * h2(x >> 1, y >> 1, 4) }; }, true, 0.5);

const PANDAN = pal("#8a6a34", "#a98542", "#c4a055", "#d9ba6e", "#ead08c"), BATA = pal("#6c2a22", "#8f3a2a", "#b0503a"), NILA = pal("#22364e", "#2f4d6a", "#446a86");
/** tikar pandan: anyaman miring, dua lis bata dan nila, wajik di tengah. */
export const texTikar = (w: number, h: number) => lukis(w, h, (x, y) => {
  const tepi = Math.min(x, y, w - 1 - x, h - 1 - y), anyam = ((x + y) >> 1) & 1 ? 0.12 : 0, n = h2(x >> 1, y >> 1, 3) * 0.22 + anyam;
  if (tepi < 1) return h2(x + y, 1, 2) > 0.35 ? PANDAN[0] : null;
  if (tepi === 4 || tepi === 5 || tepi === 11) return pick(BATA, 0.35 + n);
  if (tepi > 5 && tepi < 11) return (mod(x + y, 8) < 4) === (mod(x - y, 8) < 4) ? pick(NILA, 0.4 + n) : pick(PANDAN, 0.6 + n);
  const u = Math.abs(mod(x - w / 2 + 12, 24) - 12), v = Math.abs(mod(y - h / 2 + 10, 20) - 10), k = u / 12 + v / 10;
  return tepi > 14 && Math.abs(k - 0.62) < 0.1 ? pick(BATA, 0.5 + n) : tepi > 14 && k < 0.24 ? pick(NILA, 0.6 + n) : pick(PANDAN, 0.42 + n + (mod(x + y, 4) === 0 ? -0.2 : 0));
});

const EMAS = pal("#5a2a18", "#8a4a1e", "#b8782a", "#dca43e", "#f4cc6a"), SAGA = pal("#4a1420", "#74202a", "#9c3430");
/** gunungan: kain prada di dinding, pohon hayat di atas rumah kecil. */
export const texGunungan = () => lukis(44, 60, (x, y) => {
  const t = y / 59, u = Math.abs(x - 21.5), l = t < 0.72 ? 1 + 20 * Math.sin((t / 0.72) * 1.5) ** 1.15 : 21 - 9 * ((t - 0.72) / 0.28) ** 1.4, n = h2(x, y, 5) * 0.16;
  if (u > l) return null; if (u > l - 2.2 || y > 57) return pick(EMAS, 0.62 + n);
  const batang = u < 1.2 && y > 12 && y < 46, dahan = y > 12 && y < 42 && Math.abs(mod(y + u * 0.8, 8) - 3) < 0.9 && u < l - 5, daun = y < 44 && y > 9 && Math.hypot(mod(u, 7) - 5, mod(y + u * 0.8, 8) - 5.6) < 1.5 && u < l - 4;
  if (y > 45 && u < 9) return y < 48 && u < 9 - (48 - y) * 2 ? pick(EMAS, 0.8) : y >= 48 && (u > 6.5 || u < 0.8 || y === 48 || y > 55) ? pick(EMAS, 0.5 + n) : pick(SAGA, 0.1);
  return batang ? pick(EMAS, 0.5 + n) : daun ? pick(EMAS, 0.84 + n) : dahan ? pick(EMAS, 0.42 + n) : pick(SAGA, 0.42 + n + (mod(x + y, 6) === 0 ? 0.2 : 0));
});

const TAMAN = pal("#3f7238", "#5f9440", "#86b34c", "#b4d062", "#dce88c", "#f8f6c0");
/** kebun bambu di luar jendela, silau oleh siang. */
export const texTaman = () => lukis(72, 52, (x, y) => {
  const buluh = [6, 15, 27, 34, 48, 59, 66].some((q, i) => Math.abs(x - q - Math.round((y - 26) * (((i * 37) % 5) - 2) * 0.03)) < (i % 3 ? 1 : 2)), daun = h2((x + y) >> 2, (y - (x >> 1)) >> 1, 7) + 0.3 * h2(x >> 1, y >> 1, 2);
  const k = 0.86 - (y / 52) * 0.42 + (daun - 0.6) * 0.34; return pick(TAMAN, buluh && daun < 0.95 ? k - 0.26 : k);
});
