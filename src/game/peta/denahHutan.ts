/**
 * DENAH hutan Alas Wingit: tinggi tanah, sungai, jalan setapak, dan petak rumput tinggi. Koordinat di sini setempat (tengah hutan = 0,0);
 * di dunia hutannya berada jauh di barat kampung (HX), memakai cahaya, kabut, dan awan yang sama. Tempat yang tidak dikunjungi disembunyikan.
 */
import { dalam, jarakGaris, type Alas, type Kotak, type P2, type Tempat } from "./denah";

export const HX = -140, BATAS = -80;
export const X0 = -26, X1 = 26, Z0 = -17, Z1 = 17;
export const WILAYAH: Tempat = { x0: HX + X0, x1: HX + X1, z0: Z0, z1: Z1, kiri: HX - 20.5, kanan: HX + 21.4, belakang: -11.6, depan: 14.6 };
/** jalan ke selatan, menuju Lembah Banyu Undak. Terpisah dari JALAN supaya susunan pohon dan rumput hutan tidak bergeser: `aktif` dimatikan selama hutannya ditanami. */
export const JALAN_SELATAN: P2[] = [[-3.0, 9.2], [-3.6, 10.9], [-3.9, 12.8], [-4.1, 16], [-4.2, 24]], SELATAN = { aktif: true }, PINTU_SELATAN = { x: -4.0, z: 14.1, tiba: { x: -3.85, z: 12.5 } };
export const diSelatan = (x: number, z: number) => (z < 8 || x < -8 || x > 1 ? 9 : jarakGaris(JALAN_SELATAN, x, z));
/** tepi depan hutan tertutup, kecuali di jalan ke selatan. */
export const tertutup = (x: number, z: number) => z > 12.2 && diSelatan(x, z) > 0.95;
/** kembali ke kampung kalau berjalan sampai sini; TIBA = tempat berdiri saat baru masuk. */
export const PINTU = { x: 20.7, z: 2.2 }, TIBA = { x: 18.2, z: 2.3 };
/** pohon sesepuh dan altar kecil di depannya: tempat berdoa dan mengisi kartu. */
export const SESEPUH = { x: -16.4, z: -7.4 }, ALTAR = { x: -14.3, z: -4.9 };
export const JEMBATAN: Kotak = { x0: -3.3, x1: -0.1, z0: -0.05, z1: 1.55 };

/** ambang reruntuhan yang tembus ke Candi Wening: tengah, setengah lebar lubang, dan garis yang dilewati. */
export const AMBANG = { x: 10.22, w: 0.62, z: -9.2, y: 0.73 };

const halus = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const di = (k: Kotak, x: number, z: number) => x > k.x0 && x < k.x1 && z > k.z0 && z < k.z1;

/** jalan setapak: [titik-titik, setengah lebar]. */
export const JALAN: [P2[], number][] = [
  [[[34, 2.2], [20, 2.2], [16, 2.6], [12.5, 3.5], [9, 3.1], [6, 1.6], [3, 0.8], [-0.4, 0.75], [-3.2, 0.75], [-6.5, 0.6], [-10, -0.6], [-12.4, -2.4], [-14.2, -4.0]], 0.72],
  [[[3.6, 0.9], [4.2, -2.6], [5.6, -5.4], [8.6, -7.4]], 0.6],
  [[[6, 1.6], [6.2, 5], [4.4, 8], [0.6, 9.3], [-4, 9.2], [-8, 7.2], [-9.8, 3.6], [-9.6, -0.4]], 0.6],
];
/** tanah lapang tanpa rumput: pusat dan jari-jari. */
const LAPANG: [number, number, number, number][] = [[-14.4, -4.6, 3.0, 2.3], [9.8, -8.2, 2.5, 1.7], [18.6, 2.3, 1.9, 1.3]];
const KALI: P2[] = [[-7.5, -22], [-6.0, -14], [-4.2, -9.6], [-5.0, -5.8], [-2.6, -2.6], [-1.7, 0.75], [-2.2, 3.4]];
const KOLAM: P2[] = [[-4.9, 3.6], [-3.4, 3.0], [-1.0, 3.0], [0.8, 3.7], [1.5, 5.0], [0.8, 6.4], [-1.2, 7.1], [-3.4, 6.9], [-5.2, 6.0], [-5.7, 4.7]];
/** jarak ke tepi air: negatif di dalam air. */
export function tepiAir(x: number, z: number) {
  if (x > 6 || x < -13) return 9;
  const g = 0.1 * Math.sin(x * 2.3 + z * 1.4) + 0.08 * Math.sin(z * 3.3 - x * 1.1);
  return Math.min(jarakGaris(KALI, x, z) - 0.95, jarakGaris(KOLAM, x, z, true) * (dalam(KOLAM, x, z) ? -1 : 1)) + g;
}
/** gundukan lembut; bukit kecil di bawah pohon sesepuh dan di sisi belakang. */
const gunduk = (x: number, z: number) => 0.13 * Math.sin(x * 0.42 + 0.6) * Math.cos(z * 0.38 - x * 0.11) + 0.09 * Math.sin(x * 0.83 - z * 0.51 + 2)
  + 0.95 * (1 - halus(1.6, 6.4, Math.hypot(x - SESEPUH.x, (z - SESEPUH.z) * 1.1))) + 2.6 * halus(-11.4, -17, z) + 2.2 * halus(-20, -26, x);
const lengkung = (x: number) => 0.12 + 0.24 * Math.sin(Math.PI * Math.min(1, Math.max(0, (x - JEMBATAN.x0) / (JEMBATAN.x1 - JEMBATAN.x0))));
export function dasar(x: number, z: number) { const a = tepiAir(x, z), k = 1 - halus(-0.9, 0.6, a); return gunduk(x, z) * halus(0.1, 1.8, a) - 1.3 * k; }
/** undakan ke ambang reruntuhan. */
const undak = (x: number, z: number) => (Math.abs(x - AMBANG.x) < AMBANG.w + 0.32 && z < -8.15 && z > -10 ? AMBANG.y * Math.min(1, (-8.15 - z) / 0.9) : 0);
export const tinggi = (x: number, z: number) => (di(JEMBATAN, x, z) ? lengkung(x) : Math.max(undak(x, z) || -9, dasar(x, z)));
export function dekatJalan(x: number, z: number) { let m = 9; for (const [p, w] of JALAN) m = Math.min(m, jarakGaris(p, x, z) - w); return m; }
export function pasir(x: number, z: number) {
  let m = 9; for (const [a, b, r, s] of LAPANG) m = Math.min(m, Math.hypot((x - a) / r, (z - b) / s));
  return Math.max(SELATAN.aktif ? 1 - halus(0.45, 0.95, diSelatan(x, z) + 0.12 * Math.sin(x * 2.1 + z)) : 0, 1 - halus(0.7, 1.1, m), 1 - halus(-0.25, 0.3, dekatJalan(x, z) + 0.12 * Math.sin(x * 1.9 + z * 1.2)));
}

/** petak rumput tinggi tempat monster bersembunyi: pusat, jari-jari, dan penghuninya. */
export type Zona = "timur" | "kali" | "dalam" | "lembah";
export const SEMAK: { x: number; z: number; r: number; s: number; zona: Zona }[] = [
  { x: 15.2, z: -1.5, r: 3.3, s: 2.0, zona: "timur" }, { x: 15.0, z: 7.0, r: 3.1, s: 1.8, zona: "timur" }, { x: 9.4, z: 3.0, r: 1.5, s: 1.7, zona: "timur" }, { x: 9.0, z: -2.4, r: 2.6, s: 2.2, zona: "timur" }, { x: 10.2, z: 8.4, r: 1.9, s: 1.9, zona: "timur" },
  { x: 0.9, z: -5.0, r: 2.2, s: 2.5, zona: "kali" }, { x: -7.7, z: -4.4, r: 1.9, s: 2.2, zona: "kali" }, { x: -7.2, z: 3.8, r: 1.3, s: 1.9, zona: "kali" }, { x: 0.2, z: 11.2, r: 3.4, s: 1.0, zona: "kali" },
  { x: -14.6, z: 5.2, r: 3.4, s: 2.7, zona: "dalam" }, { x: -9.4, z: -9.2, r: 2.6, s: 1.5, zona: "dalam" }, { x: 3.2, z: -9.8, r: 2.0, s: 1.4, zona: "dalam" }, { x: -17.4, z: -0.6, r: 2.0, s: 1.6, zona: "dalam" },
];
/** 0 di luar; naik ke 1 di tengah petak rumput tinggi. */
export function rimbun(x: number, z: number) {
  if (di(JEMBATAN, x, z) || tepiAir(x, z) < 0.35) return 0;
  let m = 0; const g = 0.09 * Math.sin(x * 2.7 + z) + 0.07 * Math.sin(z * 3.1 - x * 1.6);
  for (const q of SEMAK) m = Math.max(m, 1 - Math.hypot((x - q.x) / q.r, (z - q.z) / q.s) + g);
  return Math.max(0, m);
}
export const zonaDi = (x: number, z: number): Zona => { let m = 9, o: Zona = "timur"; for (const q of SEMAK) { const d = Math.hypot((x - q.x) / q.r, (z - q.z) / q.s); if (d < m) { m = d; o = q.zona; } } return o; };
export function alas(x: number, z: number): Alas { return di(JEMBATAN, x, z) ? "kayu" : pasir(x, z) > 0.5 && rimbun(x, z) <= 0 ? "tanah" : "rumput"; }
/** bentuk satu bidang tanah berlukisan hutan: map hutannya sendiri, atau gelanggang duel liar. */
export interface Lahan { HX: number; X0: number; X1: number; Z0: number; Z1: number; dasar: (x: number, z: number) => number; pasir: (x: number, z: number) => number; tepiAir: (x: number, z: number) => number; rimbun: (x: number, z: number) => number; gelapDepan: (x: number, z: number) => number }
const riak = (x: number, z: number) => 0.08 * Math.sin(x * 1.9 + z * 1.2) + 0.06 * Math.sin(z * 2.7 - x * 1.4);
/** GELANGGANG duel liar: tanah lapang datar di tengah hutan, jauh di barat lagi. Dipinjam panggung duel, tidak pernah didatangi pemain. */
export const GELANGGANG: Lahan = {
  HX: -260, X0: -15, X1: 15, Z0: -15, Z1: 15,
  dasar: (x, z) => { const r = Math.hypot(x, z); return halus(9, 15, r) * (0.18 * Math.sin(x * 0.5 + 1) * Math.cos(z * 0.44) + 0.1) + 1.9 * halus(13, 26, r); },
  pasir: (x, z) => 1 - halus(0.74, 1.12, Math.hypot(x / 4.3, z / 5.6) + riak(x, z)),
  tepiAir: () => 9, rimbun: (x, z) => { const r = Math.hypot(x, z * 0.9), a = Math.atan2(z, x); return Math.max(0, Math.min(r - 6.7, 11.4 - r) * 0.3 + 0.16 * Math.sin(a * 5 + 1) - 0.1 + riak(x, z)); }, gelapDepan: () => 1,
};
export const BATAS_G = -200;
/** sisi yang dekat kamera sedikit lebih teduh. */
export const gelapDepan = (x: number, z: number) => 1 - 0.3 * halus(15, 25, (x + z) * 0.7071 + 2);
