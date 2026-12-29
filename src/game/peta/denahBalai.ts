/**
 * DENAH ruang dalam balai Desa Bambu. Koordinat setempat (tengah = 0,0); di dunia letaknya di HX.
 * Satu ruang 8,2 x 5,6: sedikit lebih lapang dari luarnya (6 x 4,4) supaya perabotnya muat dan pemain bisa mengelilingi meja.
 * Dinding selatan dan timur dibuka karena kamera berdiri di sana. Pintunya di selatan, searah dengan pintu serambi di luar.
 */
import type { Alas, Tempat } from "./denah";

export const HX = -680, BATAS = -610;
/** setengah lebar, setengah dalam, dan tinggi dinding. */
export const LX = 4.1, LZ = 2.8, TINGGI = 2.7;
export const WILAYAH: Tempat = { x0: HX - 6, x1: HX + 6, z0: -5, z1: 5, kiri: HX - LX + 0.27, kanan: HX + LX - 0.27, belakang: -LZ + 0.27, depan: 3.3 };
/** ambang pintu; lewat garis ini pemain keluar ke serambi. TIBA = tempat berdiri saat baru masuk, menghadap utara. */
export const PINTU = { x: 0, z: 2.72, w: 0.8 }, TIBA = { x: 0, z: 1.62 };
/** jendela: letak di sepanjang dinding, lebar, ambang bawah dan atas. Yang barat dilewati matahari. */
export const JENDELA_BARAT = [[-1.35, 1.15], [1.05, 1.25]] as const, JENDELA_UTARA = [[-0.5, 1.25]] as const, AMBANG = [0.98, 2.0] as const;

/** perabot yang menghalangi jalan: [x, z, lebar, dalam]. */
export const PERABOT: [number, number, number, number][] = [
  [0, -0.35, 2.3, 1.75], // meja pendek dan bantal duduk
  [-3.62, 1.05, 0.96, 2.1], // amben di bawah jendela
  [-3.2, -2.5, 1.5, 0.6], // lemari
  [-0.5, -2.55, 1.2, 0.5], // peti
  [1.2, -2.58, 1.6, 0.42], // rak
  [3.2, -2.4, 1.6, 0.8], // tungku
  [3.72, -1.2, 0.6, 1.0], // kayu bakar
  [3.55, 1.15, 0.55, 1.5], // saron
];
export const BULAT: [number, number, number][] = [[-3.6, 2.45, 0.28], [2.2, -2.5, 0.27], [3.55, 2.4, 0.24], [2.95, 1.15, 0.2]];

export const tinggi = () => 0, dasar = tinggi, tepiAir = () => 99, dekatJalan = () => 9, pasir = () => 0;
export const alas = (): Alas => "kayu";
/** dinding selatan yang dipotong tetap tidak bisa dilangkahi, kecuali di pintunya. */
export const tertutup = (x: number, z: number) => z > LZ - 0.27 && Math.abs(x - PINTU.x) > PINTU.w - 0.26;
