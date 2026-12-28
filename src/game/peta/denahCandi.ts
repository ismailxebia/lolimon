/**
 * DENAH Candi Wening: pelataran candi runtuh di atas lembah berkabut, di balik gerbang yang dijaga Ki Arga. Koordinat di sini setempat (tengah pelataran = 0,0);
 * di dunia letaknya jauh di timur kampung (HX). Bentuk yang terlihat dan yang bisa diinjak dibaca dari sini, sama seperti kampung dan hutan.
 *   pelataran bawah y = 0 | teras dua pilar y = 1,2 | lembah di sekelilingnya jauh di bawah kabut
 */
import type { Alas, P2, Tempat } from "./denah";

export const HX = 140, BATAS = 80;
export const X0 = -18, X1 = 18, Z0 = -17, Z1 = 17;
export const WILAYAH: Tempat = { x0: HX + X0, x1: HX + X1, z0: Z0, z1: Z1, kiri: HX - 12.6, kanan: HX + 12.4, belakang: -11.2, depan: 13.0 };
/** jalan pulang: celah gerbang di selatan (ke kampung) dan tangga di barat (ke hutan). `tiba` = tempat berdiri saat baru masuk. */
export const GERBANG = { x: 0, z: 12.5, tiba: { x: 0, z: 10.9 } }, TANGGA_BARAT = { x: -12.1, z: 4.0, tiba: { x: -10.2, z: 4.0 } };
/** prasasti di tengah teras, di antara dua pilar. */
export const PRASASTI = { x: 0, z: -8.25 };
/** dua pilar agung, cukup renggang supaya prasasti di antaranya terlihat dari kedua arah kamera. */
export const PILAR = { x: 4.5, z: -8.1 };
/** sendang kembar: jarak tengahnya dari sumbu candi (kiri dan kanan bercermin), letak z, dan setengah ukuran. */
export const KOLAM = { x: 5.3, z: 3.35, a: 1.9, b: 2.6 };
/** lukisan surya di lantai teras. */
export const SURYA = { x: 0, z: -4.9, r: 2.15 };
/** kain batik merah yang digelar menuju undakan. */
export const KAIN = { x: 0, w: 1.62, z0: 2.25, z1: 11.2 };

const halus = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** TERAS: persegi dengan sudut serong, dikelilingi undakan. a, b = setengah ukuran; c = serongnya; n anak tangga sedalam d. */
export const TERAS = { zc: -7.1, a: 9.4, b: 5.6, c: 2.7, t: 1.2, n: 4, d: 0.42 };
/** jarak dari bibir teras: negatif di atasnya. */
export function jarakTeras(x: number, z: number) { const T = TERAS, u = Math.abs(x) - T.a, w = Math.abs(z - T.zc) - T.b; return Math.max(u, w, (u + w + T.c) * Math.SQRT1_2); }
/** sudut-sudut teras yang digembungkan sejauh `o`, searah jarum jam dari kiri depan. */
export function sudutTeras(o: number): P2[] { const T = TERAS, a = T.a + o, b = T.b + o, c = T.c + o * (2 - Math.SQRT2), z = T.zc; return [[-a + c, z + b], [a - c, z + b], [a, z + b - c], [a, z - b + c], [a - c, z - b], [-a + c, z - b], [-a, z - b + c], [-a, z + b - c]]; }

/** jarak dari tepi dataran: positif = sudah di lereng lembah. */
export const tepiLembah = (x: number, z: number) => { const u = Math.abs(x) - 11.4, w = Math.abs(z - 0.4) - 11.0, r = 4.2; return Math.hypot(Math.max(u, 0), Math.max(w, 0)) + Math.min(Math.max(u, w), 0) - r + 0.35 * Math.sin(x * 0.7 + 1) * Math.cos(z * 0.6) + 0.18 * Math.sin(x * 1.7 - z * 1.3); };
/** positif di luar kolam. */
export const tepiAir = (x: number, z: number) => Math.max(Math.abs(Math.abs(x) - KOLAM.x) - KOLAM.a, Math.abs(z - KOLAM.z) - KOLAM.b);
const lereng = (x: number, z: number) => { const t = tepiLembah(x, z); return -7.4 * halus(0, 4.6, t) + 0.5 * halus(3, 9, t) * Math.sin(x * 0.31 + z * 0.23); };
/** tanah yang digambar. Di bawah undakan ia turun lebih dulu supaya tidak menembus anak tangganya. */
export function dasar(x: number, z: number) {
  if (tepiAir(x, z) < 0) return -1.25;
  return lereng(x, z) + TERAS.t * (1 - Math.min(1, Math.max(0, (jarakTeras(x, z) + 0.95) / 0.9)));
}
/** pijakan: undakan dilalui sebagai landaian. */
export function tinggi(x: number, z: number) {
  if (tepiAir(x, z) < 0) return -1.25;
  const T = TERAS, k = 1 - Math.min(1, Math.max(0, (jarakTeras(x, z) + T.d / 2) / (T.n * T.d))); return k > 0 ? T.t * k : lereng(x, z);
}
/** 0..1 seberapa utuh ubin batunya; sisanya rumput dan tanah. */
export function pasir(x: number, z: number) {
  if (jarakTeras(x, z) < 1.7) return 1; if (tepiLembah(x, z) > 0.5) return 0;
  const g = 0.55 * Math.sin(x * 0.9 + 0.4) * Math.cos(z * 0.8) + 0.3 * Math.sin(x * 2.1 - z * 1.7), k = 1 - halus(-0.7, 0.8, Math.max(Math.abs(x) - 11.2, z - 12.4) + g);
  // jalan ke barat dan selatan selalu berubin; sisi timur mengikutinya supaya seimbang
  const jalan = Math.max(1 - halus(0.9, 1.5, Math.abs(z - 4) + (Math.abs(x) < 9 ? 9 : 0)), 1 - halus(1.3, 1.9, Math.abs(x) + (z < 11 ? 9 : 0)));
  return Math.max(k, tepiLembah(x, z) < -0.1 ? jalan : 0);
}
export const dekatJalan = (x: number, z: number) => (pasir(x, z) > 0.5 ? -0.3 : 1.2);
export const rimbun = () => 0;
/** sisi yang dekat kamera sedikit lebih teduh. */
export const gelapDepan = (x: number, z: number) => 1 - 0.22 * halus(11, 20, (x + z) * 0.7071);
export function alas(x: number, z: number): Alas { return pasir(x, z) > 0.45 ? "batu" : "rumput"; }
