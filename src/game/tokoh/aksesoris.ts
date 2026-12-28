/**
 * Rambut dan aksesoris siap pakai: tiap fungsi mengembalikan potongan 3D untuk `tempel` di data karakter.
 * Sudut = derajat mengelilingi kepala atau badan: 0 depan, 90 kiri tokoh, -90 kanan tokoh, 180 belakang.
 */
import type { Tempelan } from "./templat";

const rad = Math.PI / 180;
type Ruas = Tempelan["ruas"];
/** titik di sekeliling sumbu: sudut, baris, jarak dari sumbu. */
const keliling = (sudut: number, baris: number, jarak: number, j: number): Ruas[number] => [Math.sin(sudut * rad) * jarak, baris, Math.cos(sudut * rad) * jarak, j];

/** satu helai rambut runcing: [sudut, baris pangkal, jarak pangkal, sudut ujung, baris ujung, jarak ujung, tebal]. */
export type Helai = [number, number, number, number, number, number, number];
export const helaian = (huruf: string, daftar: Helai[], ayun = 0.5): Tempelan[] =>
  daftar.map(([a0, r0, d0, a1, r1, d1, j]) => ({ tulang: "kepala", huruf, rambut: true, ayun, ruas: [keliling(a0, r0, d0, j), keliling(a0 + (a1 - a0) * 0.45, r0 + (r1 - r0) * 0.4, d0 + (d1 - d0) * 0.6, j * 0.85), keliling(a1, r1, d1, 0.75)] }));

/** rambut keriting: gumpalan bulat yang menutup tempurung. `lapis` = [baris, jarak dari sumbu, jumlah, jari-jari, sudut awal]. */
export const keriting = (huruf: string, lapis: [number, number, number, number, number][]): Tempelan[] =>
  lapis.flatMap(([r, d, n, j, a0]) => Array.from({ length: n }, (_, i): Tempelan => ({ tulang: "kepala", huruf, rambut: true, ayun: 0.25, ruas: [keliling(a0 + (i * 360) / n, r + (i % 2) * 0.5, d, j * (i % 3 ? 1 : 0.9))] })));

/** gelang mendatar: sabuk, tali kacamata, bando, manset. `x` dan `z` = pusatnya bila bukan di sumbu badan. `miring` = berapa baris bagian depannya lebih rendah daripada belakang. */
export const gelang = (tulang: Tempelan["tulang"], huruf: string, o: { baris: number; lebar: number; depan: number; belakang: number; tebal: number; tinggi?: number; miring?: number; garis?: boolean; x?: number; z?: number }): Tempelan => {
  const n = 28, ruas: Ruas = Array.from({ length: n + 1 }, (_, i) => { const a = ((i % n) / n) * Math.PI * 2, c = Math.cos(a), kotak = (v: number) => Math.sign(v) * Math.abs(v) ** 0.85; return [(o.x ?? 0) + kotak(Math.sin(a)) * o.lebar, o.baris + ((o.miring ?? 0) / 2) * c, (o.z ?? 0) + kotak(c) * (c > 0 ? o.depan : o.belakang), o.tebal]; });
  return { tulang, huruf, ruas, skala: [1, o.tinggi ?? 1, 1], garis: o.garis };
};

/** kacamata kerja yang dinaikkan ke dahi. */
export const kacamataKerja = ({ baris, lebar, depan, belakang, tali, bingkai, kaca }: { baris: number; lebar: number; depan: number; belakang: number; tali: string; bingkai: string; kaca: string }): Tempelan[] => [
  gelang("kepala", tali, { baris: baris + 0.5, lebar, depan: depan - 0.8, belakang, tebal: 0.7, tinggi: 2, miring: -1, garis: false }),
  { tulang: "kepala", huruf: bingkai, ruas: [[3.9, baris, depan - 0.4, 3.4]], skala: [1, 0.95, 0.45], kembar: true },
  { tulang: "kepala", huruf: kaca, ruas: [[3.9, baris, depan + 0.7, 2.4]], skala: [1, 0.95, 0.45], kembar: true, garis: false },
  { tulang: "kepala", huruf: bingkai, ruas: [[-1.4, baris, depan - 0.2, 0.8], [1.4, baris, depan - 0.2, 0.8]] },
];

/** Sabuk, gesper, dua kantong dan gagang opsional untuk alat yang tetap di sabuk. */
export const sabukAlat = ({ baris, lebar, depan, belakang, kulit, logam, gagang }: { baris: number; lebar: number; depan: number; belakang: number; kulit: string; logam: string; gagang?: string }): Tempelan[] => [
  gelang("panggul", kulit, { baris, lebar, depan, belakang, tebal: 1, tinggi: 1.5, garis: false }),
  { tulang: "panggul", huruf: logam, ruas: [[0, baris, depan + 0.6, 1.5]], skala: [1, 0.9, 0.5], siku: 0.5, garis: false },
  ...(gagang ? [
    { tulang: "panggul", huruf: gagang, ruas: [[-6.4, baris - 2.6, depan - 1.2, 0.85], [-6, baris + 1, depan - 1.2, 0.85]] },
    { tulang: "panggul", huruf: kulit, ruas: [[-5.8, baris + 3.2, depan - 1, 2.7]], skala: [0.95, 1.05, 0.7], siku: 0.45 },
  ] satisfies Tempelan[] : [
    // Dinding lurus sampai ujung rahang agar baja tidak menembus sudut kantong.
    { tulang: "panggul", huruf: kulit, ruas: [[-6.1, baris + 2.35, depan - 0.75, 3.55], [-6.1, baris + 6.65, depan - 0.75, 3.55]], skala: [1.12, 0.48, 0.68], siku: 0.38 },
  ] satisfies Tempelan[]),
  { tulang: "panggul", huruf: kulit, ruas: [[4.6, baris + 2.8, -belakang + 0.6, 2.6]], skala: [1.1, 0.95, 0.7], siku: 0.45 },
];

/**
 * tas selempang: satu tali utuh dari sudut dalam tas, menyilang dada, lewat bahu kiri, turun di punggung, memutar di bawah lengan, ke sudut luar tas.
 * Talinya menempel di permukaan baju dan tasnya menggantung di kain yang sama (`lekat`), jadi keduanya selalu tersambung.
 * `bahu` = [x, baris] tempat tali melewati bahu. `tas` = [x, baris atas, z] tengah tas, `hadap` = arah mukanya (0 = depan, -90 = kanan tokoh).
 * Taruh tasnya di luar jalur tangan: lengan kanan ada di x -13..-7, z -6..1.
 */
export const tasSelempang = ({ bahu, tas: [x, atas, z], hadap, tali, badan, tutup, gesper }: { bahu: [number, number]; tas: [number, number, number]; hadap: number; tali: string; badan: string; tutup: string; gesper: string }): Tempelan[] => {
  const n = 22, lebar = 4.4, tebal = 1.9, tinggi = 8, a = (hadap * Math.PI) / 180, titik = (samping: number, maju: number): [number, number] => [x + samping * Math.cos(a) + maju * Math.sin(a), z - samping * Math.sin(a) + maju * Math.cos(a)];
  const sisi = (s: number, ujung: number): Ruas => Array.from({ length: n + 1 }, (_, i) => { const q = ujung + ((bahu[0] - ujung) * i) / n; return [q, atas - 0.6 - ((q - ujung) / (bahu[0] - ujung)) * (atas - 0.6 - bahu[1]), s * 0.1, 1]; });
  const [dx, dz] = titik(lebar - 1, -0.6), [lx, lz] = titik(1 - lebar, -0.6), kotak = (r0: number, r1: number, j: number, maju: number): Ruas => { const [kx, kz] = titik(0, maju); return [[kx, r0, kz, j], [kx, r1, kz, j]]; };
  const menggantung = { putar: hadap, siku: 0.35, ayun: 0.5, lekat: { baris: atas } };
  return [
    { tulang: "dada", huruf: tali, ruas: [[dx, atas + 1, dz, 1], ...sisi(1, dx + 0.8), ...sisi(-1, -7).reverse().slice(1), [-8.9, atas - 0.3, -1.5, 1], [lx, atas + 1, lz, 1]], garis: false, lekat: { jarak: 0.45 } },
    { tulang: "dada", huruf: badan, ruas: kotak(atas + 1, atas + tinggi, lebar, 0), skala: [1, 0.16, tebal / lebar], ...menggantung },
    { tulang: "dada", huruf: tutup, ruas: kotak(atas + 0.7, atas + 4, lebar + 0.3, 0.35), skala: [1, 0.16, tebal / lebar], ...menggantung },
    { tulang: "dada", huruf: gesper, ruas: kotak(atas + 4.6, atas + 4.6, 1.1, tebal + 0.5).slice(1), skala: [1, 1, 0.6], ...menggantung, siku: 1, garis: false },
  ];
};

/** emblem kecil di lengan baju kanan. */
export const emblem = (huruf: string, baris = 32): Tempelan => ({ tulang: "atasR", huruf, ruas: [[-11.5, baris, -1.6, 1.8]], skala: [0.45, 1, 1], siku: 0.5, garis: false });

/** ujung celana yang digulung, kiri dan kanan. `kaki` = [x, z, setengah lebar, setengah tebal] kaki di baris itu, kanan lalu kiri. */
export const mansetCelana = (huruf: string, baris: number, kaki: [[number, number, number, number], [number, number, number, number]]): Tempelan[] =>
  kaki.map(([x, z, lebar, tebal], i) => gelang(i ? "betisL" : "betisR", huruf, { baris, x, z, lebar, depan: tebal, belakang: tebal, tebal: 0.8, tinggi: 2.2 }));
