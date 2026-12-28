/**
 * DENAH Situs Gunung Arga: penggalian candi runtuh di tengah hutan, malam hari, seribu tahun sesudah kampung. Koordinat di sini setempat (tengah = 0,0);
 * di dunia letaknya jauh di timur Candi Wening (HX). Bentuk yang terlihat dan yang bisa diinjak dibaca dari sini, sama seperti tempat lain.
 *   lantai galian y = 0 | bangku galian y = 0,5 | tanah hutan dan perkemahan y = 1
 */
import type { Alas, Tempat } from "./denah";

export const HX = 280, BATAS = 210;
export const X0 = -15, X1 = 15, Z0 = -13, Z1 = 13;
export const WILAYAH: Tempat = { x0: HX + X0, x1: HX + X1, z0: Z0, z1: Z1, kiri: HX - 8.6, kanan: HX + 11.4, belakang: -9.0, depan: 9.0 };
/** galian besar: persegi berbangku satu. a, b = setengah ukuran lantainya; `bangku` = lebar bangkunya. */
export const LUBANG = { x: 0, z: -3.0, a: 6.4, b: 6.4, bangku: 0.95, t1: 0.5, t2: 1.0 };
/** jalan papan dari perkemahan turun ke lantai galian. */
export const TITIAN = { x0: 2.3, x1: 3.9, z0: 1.5, z1: 4.6 };
/** kotak galian di depan tangga candi, tempat kartunya tersimpan. */
export const GALI = { x: -0.4, z: 0.75, a: 0.95, b: 0.85, dalam: 0.86 };
/** pusat candi yang runtuh; pintunya menghadap +z. */
export const CANDI = { x: 0, z: -5.4 };
export const PINTU = { x: 0, y: 1.98, z: -3.72 };
export const UNGGUN = { x: 7.9, z: 6.1 }, TENDA = { x: 10.0, z: 2.6 }, MEJA = { x: 5.4, z: 7.5 };
/** batang kayu tempat pemain duduk di awal cerita, di seberang api dari arah kamera: letak, arah batangnya, panjang, dan tinggi dudukannya dari tanah. */
export const DUDUK = { x: 6.49, z: 5.42, a: 1.384, L: 1.3, tinggi: 0.41 };
/** letak pemain di batang itu, titik sekop yang menunggu di sampingnya, dan tempat berdirinya di tepi kotak galian. */
export const TIBA = { x: 6.42, z: 5.8 }, SEKOP = { x: 6.48, z: 6.18 }, TEPI = { x: -1.6, z: 0.86 };

const halus = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** jarak dari tepi lantai galian: negatif di dalamnya. */
export const tepiLubang = (x: number, z: number) => Math.max(Math.abs(x - LUBANG.x) - LUBANG.a, Math.abs(z - LUBANG.z) - LUBANG.b);
const diGali = (x: number, z: number) => Math.abs(x - GALI.x) < GALI.a && Math.abs(z - GALI.z) < GALI.b;
const gunduk = (x: number, z: number) => { const r = Math.max(Math.abs(x) - 12, Math.abs(z) - 10.4); return 2.6 * halus(0.8, 12, r) + 0.16 * halus(1, 3, r) * Math.sin(x * 0.7 + z * 0.3) * Math.cos(z * 0.6); };
/** tanah yang digambar. Undaknya mundur sedikit di belakang dinding galian, supaya lerengnya tidak menembus dinding itu. */
export function dasar(x: number, z: number) {
  if (diGali(x, z)) return -GALI.dalam;
  const d = tepiLubang(x, z), L = LUBANG; return d < 0.36 ? 0 : d < L.bangku + 0.36 ? L.t1 : L.t2 + gunduk(x, z);
}
/** pijakan. */
export function tinggi(x: number, z: number) {
  if (diGali(x, z)) return -GALI.dalam;
  const T = TITIAN, d = tepiLubang(x, z), L = LUBANG; if (x > T.x0 && x < T.x1 && z > T.z0 && z < T.z1) return (L.t2 * (z - T.z0)) / (T.z1 - T.z0);
  return d < 0 ? 0 : d < L.bangku ? L.t1 : L.t2 + gunduk(x, z);
}
/** 0..1 tanah terbuka (1) atau berumput (0). */
export function pasir(x: number, z: number) {
  const d = tepiLubang(x, z), g = 0.5 * Math.sin(x * 1.1 + 0.6) * Math.cos(z * 0.9) + 0.25 * Math.sin(x * 2.3 - z * 1.9);
  return Math.max(1 - halus(1.5, 2.5, d + g), 1 - halus(0.72, 1.15, Math.hypot((x - 7.6) / 4.6, (z - 5.6) / 3.4) + g * 0.16));
}
export const tepiAir = () => 9;
export const dekatJalan = (x: number, z: number) => (pasir(x, z) > 0.5 ? -0.3 : 1.2);
export const rimbun = () => 0;
export const gelapDepan = (x: number, z: number) => 1 - 0.25 * halus(10, 19, (x + z) * 0.7071);
export function alas(x: number, z: number): Alas { const T = TITIAN; return x > T.x0 && x < T.x1 && z > T.z0 && z < T.z1 ? "kayu" : pasir(x, z) > 0.45 ? "tanah" : "rumput"; }
