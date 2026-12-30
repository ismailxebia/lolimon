/**
 * DENAH Pasar Telaga: pasar di bawah pohon-pohon tua, di tepi utara telaga yang tenang. Di timur Padang Watu Tegak. Koordinat setempat (tengah = 0,0).
 * Pemain datang dari barat dan berjalan ke timur, searah dengan jalan di padang.
 *   jalan pasar menyusuri telaga | lapak di utara jalan | tikar dan dermaga di selatan | teras Kepuh Ageng di bukit utara, y = 1,5 | jalan ke hutan beringin di timur, tertutup akar
 */
import { AIR, type Alas, type P2, type Tempat } from "./denah";

export const HX = -960, BATAS = -890;
export const X0 = -25, X1 = 25, Z0 = -18, Z1 = 20;
export const WILAYAH: Tempat = { x0: HX + X0, x1: HX + X1, z0: Z0, z1: Z1, kiri: HX - 21.4, kanan: HX + 20.6, belakang: -13.4, depan: 12.6 };
/** pintu ke Padang Watu Tegak di ujung barat; TIBA = tempat berdiri saat baru masuk, menghadap timur. */
export const PINTU = { x: -20.3, z: 1.75 }, TIBA = { x: -18.2, z: 1.7 };

const halus = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
type P3 = [number, number, number];
function diGaris(P: P3[], x: number, z: number) {
  let m = 1e9, y = 0;
  for (let i = 1; i < P.length; i++) { const [a, b, h] = P[i - 1], [c, d, k] = P[i], u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v))), q = Math.hypot(x - a - u * t, z - b - v * t); if (q < m) { m = q; y = h + (k - h) * t; } }
  return { d: m, y };
}

/* ---------- telaga ---------- */
export const TELAGA = { x: 2, z: 13.4, rx: 18.5, rz: 10.2 };
/** gundukan kecil di tengah telaga: satu pohon dan batu tua. */
export const PULAU = { x: -8.2, z: 14.2, r: 1.9 };
const lonjong = (x: number, z: number, cx: number, cz: number, rx: number, rz: number) => { const u = (x - cx) / rx, v = (z - cz) / rz, q = Math.hypot(u, v); return q < 1e-4 ? -Math.min(rx, rz) : (q - 1) * q / Math.hypot(u / rx, v / rz); };
/** jarak ke air: positif di darat, negatif di air. Tepinya berlekuk seperti teluk-teluk kecil. */
export const tepiAir = (x: number, z: number) => {
  const d = lonjong(x, z, TELAGA.x, TELAGA.z, TELAGA.rx, TELAGA.rz) + 0.42 * Math.sin(x * 0.62 + 1.1) + 0.24 * Math.sin(x * 1.37 - z * 0.5) + 0.3 * Math.sin(z * 0.7 + 0.4);
  return Math.max(d, -(Math.hypot(x - PULAU.x, (z - PULAU.z) * 1.25) - PULAU.r));
};

/* ---------- dermaga ---------- */
export interface Papan { x0: number; x1: number; z0: number; z1: number }
/** jembatan kayu ke tengah, lalu lantai lebar tempat perahu bersandar. Bale-bale beratap berdiri di ujung baratnya. */
export const DERMAGA: Papan[] = [{ x0: 0.1, x1: 1.7, z0: 2.3, z1: 8.1 }, { x0: -5.4, x1: 3.3, z0: 7.9, z1: 10.7 }], LANTAI = 0.16;
export const BALE = { x: -3.7, z: 9.3 };
/** `r` = jarak dari tepi. Pangkalnya diteruskan ke dalam papan melintang supaya sambungannya tidak dianggap tepi. */
export const diDermaga = (x: number, z: number, r = 0) => DERMAGA.some((q, i) => x > q.x0 + r && x < q.x1 - r && z > q.z0 + r && z < q.z1 + (i ? 0 : 0.9) - r);

/* ---------- jalan: [titik x, z, tinggi], setengah lebar ---------- */
export const UTAMA: P3[] = [[-50, -2, 2.2], [-36, 0.8, 1.2], [-27, 1.8, 0.7], [-21, 1.8, 0.5], [-16.4, 1.5, 0.42], [-12.4, 0.2, 0.36], [-8.4, -0.9, 0.32], [-4, -1.2, 0.3], [0, -0.9, 0.3], [4.4, -0.5, 0.3], [8.4, -1.0, 0.32], [12.4, -2.0, 0.4], [16.4, -2.5, 0.52], [20.6, -2.3, 0.7], [27, -1.6, 1.1], [36, -0.4, 1.8], [50, 1, 2.6]];
/** teras di kaki pohon terbesar. */
export const TERAS = { x: 6.6, z: -8.6, y: 1.5 };
export const JALAN: [P3[], number][] = [
  [UTAMA, 1.0],
  // ke dermaga
  [[[0.6, -0.9, 0.3], [0.9, 1.0, 0.28], [0.9, 2.6, 0.16]], 0.8],
  // tepi telaga di barat, ke ayunan di bawah ketapang
  [[[-13.4, 0.5, 0.38], [-13.0, 2.4, 0.3], [-11.4, 4.0, 0.2], [-8.8, 3.7, 0.18], [-6.0, 2.5, 0.2], [-3.2, 1.4, 0.24], [0.6, 0.6, 0.28]], 0.66],
  // tepi telaga di timur, ke batu pemancing
  [[[8.2, -0.9, 0.32], [9.8, 1.0, 0.28], [12.4, 2.3, 0.24], [14.8, 3.8, 0.2], [16.0, 5.6, 0.18]], 0.66],
  // naik ke Kepuh Ageng
  [[[4.6, -0.6, 0.3], [4.9, -2.8, 0.4], [5.2, -4.8, 0.9], [5.9, -6.6, 1.5], [6.6, -7.6, 1.5]], 0.72],
];
export function diJalan(x: number, z: number) { let d = 1e9, y = 0; for (const [P, w] of JALAN) { const q = diGaris(P, x, z); if (q.d - w < d) { d = q.d - w; y = q.y; } } return { d, y }; }
/** tanah lapang: tengah pasar, teras Kepuh Ageng, bawah ketapang, dan batu pemancing. */
const HALAMAN: [number, number, number, number, number][] = [[1.4, -0.7, 5.6, 2.1, 0.3], [TERAS.x, TERAS.z + 0.6, 3.9, 2.3, TERAS.y], [-12.2, 3.6, 2.0, 1.5, 0.22], [15.9, 5.2, 1.6, 1.4, 0.2]];
const diHalaman = (x: number, z: number) => { let d = 1e9, y = 0; for (const [a, b, r, s, h] of HALAMAN) { const q = (Math.hypot((x - a) / r, (z - b) / s) - 1) * Math.min(r, s); if (q < d) { d = q; y = h; } } return { d, y }; };
export const dekatJalan = (x: number, z: number) => Math.min(diJalan(x, z).d, diHalaman(x, z).d);
/** jalannya tanah; tanah lapangnya bolong-bolong berumput karena teduh. */
export const pasir = (x: number, z: number) => {
  const g = 0.13 * Math.sin(1.7 * x + 2.1 * z) + 0.08 * Math.cos(x * 3.1 - z * 3.4); if (tepiAir(x, z) < 0.1) return 0;
  return Math.max(1 - halus(-0.3, 0.32, diJalan(x, z).d + g), (0.7 + 0.24 * Math.sin(x * 0.8 + 0.6) * Math.cos(z * 1.2)) * (1 - halus(-0.9, 0.4, diHalaman(x, z).d + g * 2)));
};
export const rimbun = () => 0;
export const gelapDepan = (x: number, z: number) => 1 - 0.16 * halus(16, 27, (x + z) * 0.7071);

/* ---------- letak benda besar, dibaca bersama oleh bangunan, tanaman, dan warga ---------- */
/** lapak di utara jalan: [x, z, lebar, dalam, putar]. Mukanya menghadap jalan. */
export type Jenis = "sayur" | "kain" | "gerabah" | "jamu" | "ikan" | "anyam";
export const LAPAK: { jenis: Jenis; x: number; z: number; w: number; d: number; putar: number }[] = [
  { jenis: "anyam", x: -13.8, z: -2.5, w: 3.0, d: 1.7, putar: 0.1 }, { jenis: "sayur", x: -8.9, z: -3.6, w: 3.4, d: 1.9, putar: 0.05 }, { jenis: "kain", x: -4.2, z: -4.0, w: 3.2, d: 1.8, putar: -0.03 },
  { jenis: "jamu", x: 0.7, z: -4.2, w: 2.9, d: 1.8, putar: 0.04 }, { jenis: "gerabah", x: 9.3, z: -3.9, w: 3.2, d: 1.8, putar: -0.08 }, { jenis: "ikan", x: 14.3, z: -5.0, w: 3.3, d: 1.9, putar: -0.05 },
];
/** pohon raksasa: [x, z, tinggi, jari-jari tajuk, jari-jari batang]. Semuanya di utara jalan; yang pertama Kepuh Ageng. */
export const RAKSASA: [number, number, number, number, number][] = [
  [TERAS.x + 0.5, TERAS.z - 1.6, 17.5, 6.4, 1.25], [-11.4, -6.6, 15.0, 5.4, 0.86], [-1.9, -7.8, 16.2, 5.6, 0.94], [12.4, -9.0, 15.4, 5.2, 0.84], [-17.6, -3.6, 13.6, 4.9, 0.74], [18.6, -6.2, 14.2, 5.0, 0.8], [-7.0, -11.6, 15.6, 5.0, 0.78], [2.0, -13.0, 16.4, 5.2, 0.8],
];
/** ketapang di tepi air: tajuknya bertingkat mendatar, condong ke telaga. */
export const KETAPANG: [number, number, number, number, number, number][] = [[-13.9, 4.7, 8.2, 3.3, 0.9, 0.7], [18.0, 3.6, 8.6, 3.4, -0.8, 0.8], [PULAU.x - 0.2, PULAU.z - 0.3, 6.2, 2.6, 0.5, 0.2]];
/** ayunan kayu di dahan ketapang barat. */
export const AYUNAN = { x: -12.0, z: 4.0 };
/** akar beringin yang menutup jalan timur. */
export const AKAR = { x: 18.8, z: -2.4 };

/* ---------- tinggi ---------- */
/** tanah tanpa jalan: rata di pasar, landai ke air, lalu bukit pohon di utara. */
function lahan(x: number, z: number) {
  const n = Math.max(0, -4.6 - z + 0.7 * Math.sin(x * 0.27 + 0.6)), sisi = Math.max(0, Math.abs(x) - 21), jauh = Math.max(0, z - 21);
  return 0.32 + 0.1 * Math.sin(x * 0.4 + 0.8) * Math.cos(z * 0.36) + 0.36 * n * n / (n + 5) * (1 + 0.22 * Math.sin(x * 0.17 - 0.7)) + 0.26 * sisi * sisi / (sisi + 8) + 0.12 * jauh * jauh / (jauh + 8);
}
/** tanah yang digambar, tanpa dermaga. */
export function dasar(x: number, z: number) {
  let h = lahan(x, z); const p = diHalaman(x, z); if (p.d < 1.7) h += (p.y - h) * (1 - halus(0, 1.7, p.d));
  const j = diJalan(x, z); if (j.d < 1.5) h += (j.y - h) * (1 - halus(0.05, 1.5, j.d));
  // tepi telaga: pantai landai, lalu dasarnya turun pelan sampai dalam
  const a = tepiAir(x, z); if (a < 1.2) { const t = AIR + (a > 0 ? 0.52 * halus(0, 1.2, a) + 0.1 * a : -1.35 * halus(0, 3.4, -a) - 0.12 * Math.min(1, -a)); h += (Math.min(h, t) - h) * (1 - halus(0.1, 1.2, a)); }
  return h;
}
/** lantai yang diinjak: papan dermaga menang atas dasar telaga. */
export const tinggi = (x: number, z: number) => (diDermaga(x, z) ? LANTAI : dasar(x, z));
export const curam = (x: number, z: number, e = 0.22) => Math.hypot(dasar(x + e, z) - dasar(x - e, z), dasar(x, z + e) - dasar(x, z - e)) / (2 * e);
export function tertutup(x: number, z: number) {
  if (x > AKAR.x - 0.1) return true; // di balik akar beringin belum bisa dilalui, termasuk memutar lewat rumput
  if (diDermaga(x, z)) return !diDermaga(x, z, 0.2) && !(z < 3.2 && diDermaga(x, z + 0.3, 0.2));
  return tepiAir(x, z) < 0.34 || (dekatJalan(x, z) > 0 && (z < -12.6 || curam(x, z) > 0.62));
}
export function alas(x: number, z: number): Alas { return diDermaga(x, z) ? "kayu" : pasir(x, z) > 0.55 ? "tanah" : "rumput"; }
export const titikJalan = (P: P3[]): P2[] => P.map(([x, z]) => [x, z]);
