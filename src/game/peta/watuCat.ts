/** Lukisan piksel Padang Watu Tegak: batu tua yang belum pernah dihaluskan, dan lempeng Watu Peta. 32 piksel = 1 satuan. */
import * as THREE from "three";
import { fbm, finish, h2, hx, paint, pick, vnoise, type RGB, type Tex } from "../textures";

const pal = (...c: string[]): RGB[] => c.map(hx);
/** andesit yang seribu tahun kehujanan: kelabu hangat, alur air tegak, dan liken krem. */
const WATU = pal("#54514f", "#706c67", "#8c877f", "#a69f93", "#beb6a6", "#d3cab7", "#e5dcc8");
export const texWatu = (): Tex => paint(128, 128, (x, y) => {
  const n = fbm(x / 8, y / 8, 16, 21), b = fbm(x / 32, y / 32, 4, 23), alur = fbm(x / 4, y / 32, 32, 25), i = h2(x, y, 27), retak = Math.abs(vnoise(x / 16, y / 21.333, 6, 29) - 0.5) < 0.014 && b > 0.42;
  if (retak) return { c: pick(WATU, 0.1 + n * 0.14), h: 0.1 };
  const liken = vnoise(x / 8, y / 8, 16, 31) * 0.62 + b * 0.5; if (liken > 0.76 && i > 0.28) return { c: hx(liken > 0.85 ? "#e0d6b4" : h2(x >> 3, y >> 3, 33) > 0.7 ? "#d0a860" : "#b9b79a"), h: 0.95 };
  return { c: pick(WATU, 0.46 + (n - 0.5) * 0.44 + (b - 0.5) * 0.4 + (alur - 0.5) * 0.34 + (i < 0.05 ? -0.14 : i > 0.95 ? 0.12 : 0)), h: 0.5 + n * 0.5 };
}, true, 1.7);

/** tujuh cekungan di Watu Peta (−1..1), urut menurut jalannya; yang pertama tempat Batu Tirta, yang kedua di timur. */
export const CEKUNG = [[-0.42, 0.18], [0.06, 0.3], [0.5, 0.42], [0.62, -0.06], [0.3, -0.42], [-0.16, -0.6], [-0.62, -0.32]] as const;
const LP = 88;
/** muka lempeng: gunung di tengah, garis berkelok lewat tujuh cekungan, dan takik di pinggirnya. `nyala` = bagian yang bercahaya sesudah bayangannya sampai. */
export function texPeta() {
  const d = new Uint8Array(LP * LP * 4), e = new Uint8Array(LP * LP * 4), garis = (X: number, Y: number) => { let m = 9, ke = 0; for (let k = 1; k < 7; k++) { const [a, b] = CEKUNG[k - 1], [c, f] = CEKUNG[k], u = c - a, v = f - b, t = Math.max(0, Math.min(1, ((X - a) * u + (Y - b) * v) / (u * u + v * v))), q = Math.hypot(X - a - u * t, Y - b - v * t); if (q < m) { m = q; ke = k; } } return { m, ke }; };
  for (let y = 0; y < LP; y++) for (let x = 0; x < LP; x++) {
    const X = ((x + 0.5) / LP) * 2 - 1, Y = 1 - ((y + 0.5) / LP) * 2, r = Math.hypot(X, Y), n = fbm(x / 8, y / 8, 11, 41), b = fbm(x / 30, y / 30, 3, 43), i = ((LP - 1 - y) * LP + x) * 4; let t = 0.62 + (n - 0.5) * 0.4 + (b - 0.5) * 0.3, g: RGB | null = null;
    const tepi = Math.abs(r - 0.86) < 0.024, takik = r > 0.9 && Math.abs(((Math.atan2(Y, X) / 6.2832) * 24 + 24.5) % 1 - 0.5) < 0.12; if (tepi || takik) t -= 0.34;
    const gn = Math.abs(X + 0.02) < 0.2 && Y > -0.24 && Y < 0.06 ? Math.abs(Y - 0.06 + Math.abs(X + 0.02) * 1.5) : 9; if (gn < 0.035) t -= 0.32;
    const { m, ke } = garis(X, Y); if (m < 0.028) { t -= 0.32; g = ke === 1 ? hx("#ffd98a") : hx("#1f6f66"); }
    CEKUNG.forEach(([a, c], k) => { const q = Math.hypot(X - a, Y - c), R = k < 2 ? 0.105 : 0.085; if (q < R) { t = 0.1 + n * 0.12 + (Y < c ? 0.12 : 0); g = k === 0 ? hx("#58c8ff") : k === 1 ? hx("#ffe6a0") : hx("#1a5a54"); } else if (q < R + 0.035) t = 0.86; });
    d.set([...pick(WATU, t), 255], i); if (g) e.set([...(g as RGB), 255], i); else e[i + 3] = 255;
  }
  return { map: finish(LP, LP, d, true, false), nyala: finish(LP, LP, e, true, false) };
}
export const kain = (c: string) => new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide, flatShading: true });
