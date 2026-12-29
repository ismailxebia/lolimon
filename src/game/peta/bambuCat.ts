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

/** Empat ranting bambu dalam satu lembar. Tiap ranting masuk dari kiri, melengkung turun oleh beratnya sendiri, dan di ujung anak rantingnya
 *  tergantung kipas daun lanset yang ramping. Celah di antaranya dibiarkan bolong supaya langit dan batang tetap mengintip. */
export const SEL_RANTING = 4;
export function texRanting() {
  const S = 56, w = S * SEL_RANTING, h = S, data = new Uint8Array(w * h * 4), rd = rng(806);
  const daun = pal("#143727", "#1f4a2d", "#316433", "#4c8138", "#74a340", "#a3c250", "#cfdc77"), kayu = pal("#3a4a26", "#6b7a36", "#94a04a");
  for (let sel = 0; sel < SEL_RANTING; sel++) {
    const titik = (x: number, y: number, c: number[]) => { const i = Math.round(x), j = Math.round(y); if (i >= 0 && i < S && j >= 0 && j < S) data.set([...c, 255] as number[], (j * w + sel * S + i) * 4); };
    const P = 33 + rd() * 7, naik = 0.16 + rd() * 0.3, turun = 0.010 + rd() * 0.007, poros = (x: number) => 42 + naik * x - turun * x * x;
    const helai: { x: number; y: number; a: number; d: number; k: number }[] = [], garis: [number, number][] = [];
    for (let x = 0; x <= P; x += 0.5) garis.push([x, poros(x)]);
    const kipas = (x: number, y: number, a: number, n: number) => { for (let i = 0; i < n; i++) helai.push({ x, y, a: a + ((i + 0.5) / n - 0.5) * 1.75 + (rd() - 0.5) * 0.3, d: 11 + rd() * 9, k: 0.2 + rd() * 0.6 }); };
    for (let x = 7, i = sel; x < P - 3; x += 5.5 + rd() * 2.5, i++) {
      const a = (i % 2 ? 0.62 : -0.95) - x * 0.012 + (rd() - 0.5) * 0.4, L = (i % 2 ? 6 : 8) + rd() * 6; let u = x, v = poros(x);
      for (let t = 0; t < L; t += 0.5) { u += Math.cos(a - t * 0.05) * 0.5; v += Math.sin(a - t * 0.05) * 0.5; garis.push([u, v]); }
      kipas(u, v, a - L * 0.05 - 0.25, 3 + Math.floor(rd() * 3));
    }
    kipas(P, poros(P), Math.atan(naik - 2 * turun * P) - 0.2, 5);
    // yang gelap di belakang dilukis dulu; helai terang menumpang di atasnya
    helai.sort((a, b) => a.k - b.k); const lukis = (q: (typeof helai)[number]) => {
      // tiap piksel dimiliki titik poros yang terdekat, jadi tepi daunnya licin dan belahan terang gelapnya lurus
      const milik = new Map<number, { e: number; b: number; t: number }>();
      for (let i = 0; i <= q.d * 4; i++) {
        const t = i / (q.d * 4), r = 0.35 + 1.35 * Math.sin(Math.PI * (t * 0.95 + 0.05) ** 0.7), m = q.a - 0.2 * t, a = q.a - 0.4 * t, x = q.x + Math.cos(m) * q.d * t, y = q.y + Math.sin(m) * q.d * t - 1.6 * t * t;
        for (let v = Math.floor(y - 2); v <= y + 2; v++) for (let u = Math.floor(x - 2); u <= x + 2; u++) {
          const ex = u - x, ey = v - y, b = -ex * Math.sin(a) + ey * Math.cos(a), e = ex * ex + ey * ey, k = v * S + u; if (e > r * r || u < 0 || u >= S || v < 0 || v >= S) continue;
          const lama = milik.get(k); if (!lama || e < lama.e) milik.set(k, { e, b, t });
        }
      }
      for (const [k, { b, t }] of milik) titik(k % S, Math.floor(k / S), pick(daun, q.k + (b > 0.1 ? 0.13 : -0.07) + t * 0.1));
    };
    const n = Math.floor(helai.length * 0.45); helai.slice(0, n).forEach(lukis); garis.forEach(([x, y], i) => titik(x, y, pick(kayu, 0.25 + 0.5 * h2(i, sel)))); helai.slice(n).forEach(lukis);
  }
  return finish(w, h, data, true, false);
}
