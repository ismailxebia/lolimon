/** Bahan Desa Bambu, 32 piksel per satuan. Relief dibuat dari serat yang sama
 * dengan warnanya supaya arah kilapnya tetap terbaca saat matahari bergeser. */
import { finish, h2, mod, paint, pick, rng } from "../textures";
import { pal } from "./cat";

const BETUNG = pal("#18382c", "#2d5033", "#486932", "#69863b", "#93a94b", "#bac86c", "#d2ce88");
const WULUNG = pal("#533325", "#784729", "#935e31", "#bd833c", "#d6a756", "#efc977", "#ffe0a0");
const IRAT = pal("#613825", "#875331", "#aa6d38", "#bf884b", "#d79f5b", "#e3b970", "#f1cf94");
const IJUK = pal("#3d2828", "#56332b", "#754230", "#995535", "#b9723e", "#d7914e", "#efb86a");

/** Satu putaran batang. Ruas agak miring, ada cincin pucat dan bayang tipis di bawahnya. */
export const texBambu = (hidup: boolean) => paint(24, 24, (x, y) => {
  const v = mod(y + Math.round(Math.sin(x * Math.PI / 12)), 24);
  const serat = h2(x, 1, 17) + 0.6 * h2(x, y >> 3, 81);
  const k = v === 0 ? 0.12 : v === 1 ? 0.84 : v === 2 ? 0.34 : v === 23 ? 0.6 :
    0.33 + 0.22 * serat + 0.12 * Math.cos(Math.PI * x / 6) - (v < 6 ? 0.09 : 0);
  return { c: pick(hidup ? BETUNG : WULUNG, k), h: v === 1 ? 0.95 : v === 0 ? 0.24 : 0.5 + serat * 0.075 };
}, true, 1.1);

/** Gedek kepang dua-dua. Sisi iratan yang menyusup di bawah tetangganya lebih gelap. */
export const texGedek = () => paint(64, 64, (x, y) => {
  const a = x + y, b = x - y + 64, p = a >> 2, q = b >> 2;
  const miring = ((p + q) & 3) < 2, u = miring ? a : b, v = miring ? b : a;
  const tepi = (u & 3) === 0, lipat = (v & 3) === 0 && ((p + q) & 1) === 0;
  const t = 0.53 + (miring ? 0.09 : -0.07) + (h2((u >> 2) & 15, 0) - 0.5) * 0.18
    + 0.065 * h2(x, y) - (tepi ? 0.21 : lipat ? 0.14 : (u & 3) === 1 ? -0.09 : 0);
  return { c: pick(IRAT, t), h: tepi ? 0.23 : lipat ? 0.41 : 0.62 };
}, true, 0.84);

/** Untaian rumbia bertumpuk. Berkas tebal, serabut tunggal, ujung berjumbai. */
export const texRumbia = () => paint(96, 64, (x, y) => {
  const v = y + Math.floor(h2(x >> 2, 1, 52) * 4 + h2(x, 2) * 3);
  const n = (v >> 4) & 3, r = (v & 15) / 15, serat = h2(x, n, 84);
  const k = 0.63 - 0.25 * r + (serat - 0.5) * 0.32 + (h2(x >> 2, n, 5) - 0.5) * 0.27
    + h2(x, y >> 1) * 0.07 - (r < 0.13 ? 0.27 : 0);
  return { c: pick(IJUK, k), h: 0.18 + r * 0.48 + serat * 0.24 };
}, true, 1.24);

/** Lampu kertas madu. Bingkai gelap dan bilah yang menahan cahaya dari dalam. */
export function texKertas() {
  const d = new Uint8Array(32 * 16 * 4);
  const warna = pal("#703420", "#9a3d17", "#bf4c17", "#ed751b", "#ff992e", "#ffbc4c", "#ffdc84");
  for (let y = 0; y < 16; y++) for (let x = 0; x < 32; x++) {
    const rangka = x % 8 === 0 || y === 0 || y === 15;
    const k = 0.92 - Math.abs(y - 7.5) / 15 - (y % 3 === 0 ? 0.18 : 0) + (h2(x, y) - 0.5) * 0.1;
    d.set([...pick(warna, rangka ? 0.09 : k), 255], (y * 32 + x) * 4);
  }
  return finish(32, 16, d, true, true);
}

/** Seikat daun lanset di atas satu ranting yang melengkung. Titik pangkal di tengah bawah. */
export function texRanting() {
  const w = 64, h = 40, data = new Uint8Array(w * h * 4), rd = rng(806);
  const daun = pal("#16402e", "#285634", "#417732", "#6a973a", "#9bb941", "#c2d45c", "#dfe784");
  const titik = (x: number, y: number, k: number) => {
    const i = Math.round(x), j = Math.round(y);
    if (i >= 0 && i < w && j >= 0 && j < h) data.set([...pick(daun, k), 255], (j * w + i) * 4);
  };
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 32; i++) titik(32 + s * i * 0.54, 0.66 * i - 0.006 * i * i, 0.32);
    for (let i = 0; i < 10; i++) {
      const u = 2 + i * 3, x = 32 + s * u * 0.54, y = 0.66 * u - 0.006 * u * u;
      const a = 0.06 + rd() * 1.5, d = 11 + rd() * 12, k = 0.24 + i * 0.037 + rd() * 0.15;
      for (let j = 0; j < d * 2; j++) {
        const t = j / (2 * d), r = 1.7 * Math.sin(Math.PI * t ** 0.8);
        for (let b = -r; b <= r; b += 0.55) titik(x + s * (d * t * Math.cos(a) - b * Math.sin(a)),
          y + d * t * Math.sin(a) - 8 * t * t + b * Math.cos(a), k + (b > 0 ? 0.12 : -0.07) + t * 0.1);
      }
    }
  }
  return finish(w, h, data, true, false);
}
