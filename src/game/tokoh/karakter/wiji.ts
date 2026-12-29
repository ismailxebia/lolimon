/**
 * KANG WIJI: petani Lembah Banyu Undak. Caping anyaman, baju lengan digulung, kain pinggang, celana digulung di bawah lutut, telanjang kaki, dan seikat padi di pelukan kiri.
 * Kepala dan sendi mengikuti Damar. Tangan kirinya selalu menopang ikatan padi; tangan kanannya yang bekerja di sawah.
 */
import { gelang } from "../aksesoris";
import type { Art, Karakter, Tempelan } from "../templat";
import { damar } from "./damar";

const kepala: Art = [
  ...damar.gambar.kepala.filter(([r]) => r !== 13),
  [13, 6, "kkkkhkkrskkkksskkkk"],
  // alis tebal, mata teduh di bawah caping, senyum tipis
  [12, 14, "SSSSSSSS"], [13, 13, "SkkkkSSkkkS"], [14, 12, "SSssssSSssSS"], [20, 16, "rssssr"], [21, 17, "RRRR"], [22, 17, "SSSS"],
];

const badan: Art = [
  [23, 12, "RrrrrrR"], [24, 10, "kNkrrrrrkk"], [25, 9, "kNzkrrsrkNk"], [26, 7, "kkNNzkrsSrkzNkk"], [27, 6, "kNNNNNzkrSrkzNNnk"],
  [28, 6, "kNNNNNNNzkSrkzNNNnk"], [29, 6, "kNNNNNNNNzkrkNNNNnk"], [30, 7, "kNNNNNNNNzkmNNNnnk"],
  [31, 8, "kNNNNNNNzkmNNNnnk"], [32, 8, "kNNNNNNNNmnNNNnnk"], [33, 8, "knNNNNNNNNnNNNNnk"], [34, 8, "knNNzNNNNNNNNNnmk"],
  [35, 8, "knnNNzNNNNNNNnnnk"], [36, 8, "kNnnNNNNNNNNnnNnk"], [37, 8, "kNNnNNNNNNNnnNNnk"], [38, 8, "kNNNNNnNNNNNNNNnk"],
  [39, 8, "knNNNNnnNNNNNNnnk"], [40, 8, "knnNNNNnNNzNNnnmk"], [41, 8, "kmnnNNnNNNNnnnmmk"], [42, 8, "kmmnnmnnmnnmnmmmk"],
  [43, 8, "uwwwxwwwwwxwwwxvu"], [44, 8, "uwxwwwwxwwwwxwxvu"], [45, 8, "uxwwxwwwwxwwwxvvu"], [46, 8, "uvxxvxxxvxxxvxvvu"],
  [47, 8, "kmnmnnmnnnmnnmmmk"], [48, 7, "kNnNmNNnNNnNnNnnk"], [49, 7, "kNnNNmNNnNNnNNnnnk"], [50, 7, "kNNnNNnNNnNNnNNnnk"],
  [51, 7, "kNNnNNNnNNnNNnNnnk"], [52, 7, "knNnNNNnNNnNNnNnmk"], [53, 7, "knNNnNNnnNNnNNnnmk"], [54, 7, "kmnnnmnnnnmnnnnmmk"],
];
const lengan: Art = [
  [28, 6, "kNNNN"], [29, 5, "kNNNNN"], [30, 4, "kNNNNNN"], [31, 4, "kNzNNNNn"], [32, 4, "kNNNNNNn"], [33, 3, "kNNNNNNNn"], [34, 3, "kNzNNNNNn"],
  [35, 3, "kNNNNNNnn"], [36, 3, "kNNnNNNnm"], [37, 2, "kNNNNnNNnm"], [38, 2, "knNNNNnnnm"], [39, 2, "knnNNNNnmk"],
  [40, 2, "kzzNzzNNnk"], [41, 2, "kzNzzNNnnk"], [42, 2, "kmnnnnnmmk"],
  [43, 3, "RSssssSR"], [44, 3, "RSsssSrR"], [45, 3, "RSsssSrR"], [46, 3, "RSsssSR"], [47, 3, "RSssSrR"], [48, 3, "RSssSR"],
  [49, 3, "RSsssR"], [50, 3, "RsssssR"], [51, 3, "RsssrsR"], [52, 3, "RSssRsR"], [53, 4, "RrsrRR"], [54, 5, "RgsRR"],
];
const lenganJauh: Art = [
  [28, 23, "Nnk"], [29, 23, "NNk"], [30, 23, "NNnk"], [31, 23, "NNnk"], [32, 24, "Nnk"], [33, 24, "Nnk"], [34, 24, "NNnk"], [35, 24, "Nnnk"], [36, 24, "nNnk"],
  [37, 24, "NNnmk"], [38, 24, "Nnnmk"], [39, 24, "nnnmk"], [40, 23, "zNNnnk"], [41, 23, "NNnnmk"], [42, 23, "mnnmmk"],
  ...Array.from({ length: 5 }, (_, i): Art[number] => [43 + i, 24, "SssrR"]),
  [48, 24, "SsSSR"], [49, 24, "SssrR"], [50, 24, "SsssR"], [51, 24, "SsRsR"], [52, 24, "rsSSR"], [53, 24, "rrSR"], [54, 26, "RR"],
];
const kaki: Art = [
  [47, 9, "dttttttttttttttd"], [48, 9, "DtttttttttttttdD"], [49, 9, "DTttTTTddTTttttD"], [50, 9, "DTTTTTtddTTTTttD"],
  [51, 9, "DTTTTTtdDTTTTttD"], [52, 9, "DTTTTTtdDTTTTttD"], [53, 8, "DTTTTTTtdDTTTTttD"], [54, 8, "DTTTTTTtdDTTTTttD"],
  [55, 8, "DTTTTTTtDDdTTTTtD"], [56, 8, "DTTTTTTtDDdTTTTtD"], [57, 7, "DtTTTTTtD.DdTTTTtD"], [58, 7, "DtTTTTTtD.DdTTTTtD"], [59, 7, "DTTTTTTtD.DdTTTTtD"],
  [60, 7, "DTTtTTttD.DdTTTttD"], [61, 7, "DtTTttTtD.DdtTTttD"], [62, 7, "DttTTTttD.DdttTttD"], [63, 7, "DTttTTttD.DdTtttdD"], [64, 6, "DTTTTTTttD.DTTTTttD"],
  [65, 6, "DTTTtTTttD.DTTtTttD"], [66, 6, "DtTTtTTtdD.DtTtTtdD"], [67, 6, "DddtddtddD.DddtdddD"],
  [68, 6, "DTTTTTTttD.DTTTTTtD"], [69, 6, "DTtTTtTttD.DTtTTttD"], [70, 6, "DddddddddD.DddddddD"],
  ...[71, 72, 73, 74].map((r): Art[number] => [r, 8, r === 71 ? "RrrrrR....RrrrrR" : "RSssSR....RSssrR"]),
  [75, 8, "RSssSR....RSsssR"], [76, 7, "RSsssSR"], [76, 17, "RSssssR"], [77, 6, "RSssssSR"], [77, 17, "RSssssSR"], [78, 6, "RsssssSR"], [78, 17, "RSsssssssR"],
  [79, 6, "RsssssSR"], [79, 17, "RrSssssssssR"], [80, 6, "RsRsRsR"], [80, 18, "RRrSsRsRsR"], [81, 6, "RRRRRR"], [81, 21, "RRRRRR"],
];

/* caping: kerucut anyaman yang duduk miring sedikit ke belakang, jadi matanya tetap terlihat dari atas */
const pusat = (r: number): [number, number] => [r, -0.4 - (11 - r) * 0.16];
const cincin = (huruf: string, r: number, jari: number, tebal: number): Tempelan => ({ ...gelang("kepala", huruf, { baris: pusat(r)[0], lebar: jari, depan: jari, belakang: jari, tebal, miring: -1.6, z: pusat(r)[1], garis: false }) });
const LEREN = (r: number) => 1.2 + (r + 5.5) * 1.02;
const caping: Tempelan[] = [
  { tulang: "kepala", huruf: "A", skala: [1, 0.16, 1], ruas: Array.from({ length: 9 }, (_, i) => { const r = -5.5 + i * 2.05; return [0, r, pusat(r)[1], LEREN(r)] as [number, number, number, number]; }) },
  ...[-1.6, 1.4, 4.4, 7.4].map((r, i) => cincin(i % 2 ? "C" : "B", r, LEREN(r) + 0.15, 0.5)),
  // bilah bambu memanjang dari pucuk ke tepi
  ...Array.from({ length: 12 }, (_, i): Tempelan => { const a = (i / 12) * Math.PI * 2 + 0.2, p = (r: number): [number, number, number, number] => [Math.sin(a) * (LEREN(r) + 0.2), r, pusat(r)[1] + Math.cos(a) * (LEREN(r) + 0.2), 0.42]; return { tulang: "kepala", huruf: i % 3 ? "B" : "C", garis: false, ruas: [p(-4), p(10)] }; }),
  cincin("C", 10.9, LEREN(10.9) + 0.2, 0.85),
  { tulang: "kepala", huruf: "B", ruas: [[0, -6.4, pusat(-6)[1], 1.2]], garis: false },
];

/* seikat padi di pelukan kiri: batangnya bersilang ke pinggang kanan, malainya merunduk di depan bahu kiri */
const IKAT: [number, number, number] = [1.2, 41.5, 10.6];
const batang: Tempelan[] = Array.from({ length: 9 }, (_, i): Tempelan => {
  const s = i - 4, u = s / 4; return { tulang: "dada", huruf: i % 3 === 1 ? "G" : "J", garis: false, ruas: [[-6.4 + u * 1.2 - Math.abs(u) * 0.4, 49.5 - u * 3.1, 10.2 + (i % 2) * 0.9, 0.62], [IKAT[0] + u * 0.6, IKAT[1] - u * 1.2, IKAT[2] + (i % 2) * 0.7, 0.72], [8.2 + u * 2.6, 30.2 + u * 4.6, 10.2 + (i % 3) * 0.7, 0.55]] };
});
const malai: Tempelan[] = ([[6.2, 28.6, 6.8, 22.4, 4.6, 21.4], [7.6, 27.4, 10.2, 19.8, 9.4, 18.4], [9.2, 27.8, 13.8, 20.8, 15.4, 21.6], [10.4, 29.6, 16.2, 24.6, 18.8, 28], [10.8, 32, 16, 29.6, 18.4, 34.6], [10, 34.4, 14.4, 34, 16.2, 39.6]] as const).flatMap(([x0, r0, x1, r1, x2, r2], i): Tempelan[] => {
  const z = 10.4 + (i % 3) * 1.1, titik = (k: number): [number, number] => { const a = (1 - k) ** 2, b = 2 * k * (1 - k), c = k * k; return [x0 * a + x1 * b + x2 * c, r0 * a + r1 * b + r2 * c]; };
  // gabahnya rapat: badan malai yang gemuk, lalu butir terang dan teduh berselang-seling di kedua sisinya
  return [{ tulang: "dada", huruf: "Y", ayun: 0.3, garis: i % 2 === 0, ruas: [0, 0.3, 0.6, 0.85, 1].map((k, j) => [...titik(k), z, [1.1, 1.9, 2.1, 1.7, 1][j]] as [number, number, number, number]) },
    ...[0.2, 0.36, 0.52, 0.68, 0.84, 0.97].map((k, j): Tempelan => { const [x, r] = titik(k), sx = titik(k + 0.05)[0] - x, sr = titik(k + 0.05)[1] - r, n = Math.hypot(sx, sr), sisi = j % 2 ? 1 : -1; return { tulang: "dada", huruf: j % 3 === 2 ? "F" : "E", garis: false, ayun: 0.3, ruas: [[x - (sr / n) * sisi * 1.1, r + (sx / n) * sisi * 1.1, z + 1.5, 0.95]] }; })];
});
const ikat: Tempelan[] = [
  { tulang: "dada", huruf: "J", ruas: [[-4.6, 47.4, 10.6, 1.9], [IKAT[0], IKAT[1], IKAT[2], 1.8], [6.6, 33, 10.7, 2.7]], skala: [1, 1, 0.62] },
  { tulang: "dada", huruf: "w", ruas: [[0, 39.8, 11.9, 0.8], [2.9, 42.7, 11.9, 0.8]], garis: false },
];
/** simpul kain pinggang dan dua ujungnya yang menjuntai di pinggul kiri. */
const simpul: Tempelan[] = [
  { tulang: "panggul", huruf: "w", ruas: [[6.2, 44.6, 7.2, 1.9]], skala: [1.15, 0.95, 0.8] },
  { tulang: "panggul", huruf: "x", ruas: [[6.8, 46, 7.4, 1.2], [7.6, 52, 7.7, 1.7], [7.9, 58.6, 7.2, 1.9]], skala: [1, 1, 0.5], ayun: 0.7 },
  { tulang: "panggul", huruf: "w", ruas: [[5.4, 46, 7.7, 1.1], [4.8, 51, 8.1, 1.5], [4.5, 55.4, 7.9, 1.6]], skala: [1, 1, 0.5], ayun: 0.9 },
];

const sisi = damar.sisi;
export const wiji: Karakter = {
  ...damar, nama: "Kang Wiji", bayangLipatan: true, ruangSamping: 12,
  warna: {
    ...damar.warna, k: "#1f1a24", h: "#33272c", j: "#54403d",
    N: "#5b7590", n: "#465c76", m: "#303f56", z: "#7d98ae",
    w: "#e6cfa0", x: "#c9ab78", v: "#a38358", u: "#5c4231",
    s: "#dc9f6c", S: "#c07d52", r: "#a06043", g: "#7e4738", R: "#512a2e",
    T: "#565a69", t: "#454857", d: "#363846", e: "#2a2b38", D: "#20202c",
    b: "#c07d52", q: "#a06043", P: "#512a2e", i: "#4b2f28", o: "#7d3836",
  },
  warnaBagian: { kepala: { w: "#f6ecd6", m: "#33272c", b: "#54403d", t: "#a06043", d: "#7e4738" }, badan: { k: "#222c3e" }, kaki: {} },
  tambahan: {
    A: { warna: "#dcb878", tepi: "D", teduh: "B", terang: "H" }, // anyaman bambu
    H: { warna: "#f0d59a", tepi: "D", teduh: "A" },
    B: { warna: "#bd9357", tepi: "D", teduh: "C", terang: "A" },
    C: { warna: "#93693c", tepi: "D", teduh: "K" },
    K: { warna: "#69472e", tepi: "D", teduh: "K" },
    J: { warna: "#b9a04e", tepi: "K", teduh: "L", terang: "G" }, // batang padi
    G: { warna: "#cdb961", tepi: "K", teduh: "J" },
    L: { warna: "#84733a", tepi: "K", teduh: "K" },
    Y: { warna: "#dba63f", tepi: "K", teduh: "X", terang: "E" }, // gabah
    E: { warna: "#f7d670", tepi: "K", teduh: "Y" },
    F: { warna: "#c08a30", tepi: "K", teduh: "X" },
    X: { warna: "#93642a", tepi: "K", teduh: "K" },
  },
  gambar: { kepala, badan, lenganDekat: lengan, lenganJauh, kaki }, tertutup: { badan: [[23, 12, "rrrrrrr"]] }, belahKaki: 16, kakiJauhNaik: 0,
  wajah: { ...damar.wajah, mulut: [20, 22, 16, 21], rautMulut: [[], [[20, 17, "SSSS"], [21, 16, "SRooRS"]], [[20, 17, "RwwR"], [21, 16, "SRooRS"], [22, 17, "RRR"]]] },
  sisi,
  tebal: { ...damar.tebal, badan: [[23, 3, 4], [25, 4, 5.4], [28, 5.8, 7.2], [33, 6.6, 7.9], [42, 6.8, 7.7], [44, 7.1, 8], [48, 7.3, 7.9], [54, 7.8, 8.6]] },
  punggung: { dasar: "N", lilit: 42, pita: { 23: "r", 24: "km", 25: "zN", 26: "n", 34: "NNNn", 38: "NNnNN", 41: "nNn", 42: "mnmm", 43: "wwxww", 44: "wxwww", 45: "xwwxw", 46: "vxxvx", 47: "mnnmn", 48: "NnNNn", 49: "NNnNN", 50: "NnNNn", 51: "NNnNN", 52: "NnNNn", 53: "nNnnN", 54: "mnnmn" } },
  celana: { dasar: "T", pita: { 47: "d", 48: "d", 67: "d", 68: "T", 69: "tTT", 70: "d", 71: "r", 72: "S", 73: "s", 74: "s", 75: "s" } },
  sepatu: { dasar: "s", pita: { 76: "S", 77: "s", 78: "s", 79: "s", 80: "S", 81: "R" }, panjang: [1.4, 2.8, 4.3, 5.2, 5.2, 4.5], lebar: [2.3, 2.7, 2.9, 3, 3, 2.6], buka: 30 },
  ujungLengan: 42,
  gerak: { talk: "idle", win: "idleKhas" },
  // sikap dasar: kedua tangan memeluk ikatan padi, kaki agak terbuka
  sikap: (s, klip) => klip === "idle" || klip === "idleKhas" || klip === "talk" ? { p: { ...s.p, hl: [-3.4, 15.6 + s.p.hl[1], 10.4], wl: -30, zl: 12, hr: [6.6, 7.6 + s.p.hr[1], 10.6], wr: -28, zr: -14, fr: [-1.1, 0, -1], fl: [1.1, 0, 1.2] }, r: { ...s.r, tl: 1, tr: 1 } } : s,
  // merunduk, membelai malai di depannya, memetik, menilainya di depan muka, lalu menyelipkannya ke ikatan
  idleKhas: [
    { t: 0.4 },
    { t: 0.95, toleh: -8, angguk: 9, condong: 4, y: -1, hr: [-5, -1.5, 1], tr: 0 },
    { t: 1.6, toleh: -9, angguk: 15, condong: 21, putar: 7, y: -5.5, hr: [-8.5, -3.5, 6.5], wr: 12, tr: 0 },
    { t: 2.3, toleh: -13, angguk: 16, condong: 25, putar: 5, y: -6.8, geser: -0.6, hr: [-11.5, -5.5, 6], wr: 4, tr: 0 },
    { t: 3.0, toleh: -5, angguk: 16, condong: 25, putar: 11, y: -6.6, geser: 0.5, hr: [-4.5, -5, 7.5], wr: 18, tr: 0, mata: "senang" },
    { t: 3.7, toleh: -12, angguk: 17, condong: 27, putar: 6, y: -7.4, hr: [-10, -7, 5.5], wr: 6, tr: 1 },
    { t: 4.1, toleh: -10, angguk: 15, condong: 24, putar: 4, y: -6.2, hr: [-9.5, -4, 4], wr: -8, tr: 1 },
    { t: 4.9, toleh: -9, angguk: 4, condong: 3, putar: -3, y: -0.6, hr: [-7.5, 10, 3], wr: -14, tr: 1 },
    { t: 5.5, toleh: -11, angguk: 3, teleng: -4, putar: -4, hr: [-7, 13.5, 2.5], wr: -6, zr: 10, tr: 1 },
    { t: 6.3, toleh: -11, angguk: 4, teleng: -6, putar: -4, hr: [-6.6, 13.8, 2.7], wr: -14, zr: -8, tr: 1, mata: "senang", mulut: 1 },
    { t: 7.0, toleh: 9, angguk: 9, putar: 5, hr: [-0.5, 6.5, 1.5], wr: 4, tr: 1 },
    { t: 7.5, toleh: 9, angguk: 11, putar: 4, y: -0.4, hr: [0, 2.2, 0.4], tr: 1 },
    { t: 8.2, toleh: 13, angguk: -5, teleng: 2, condong: -2, y: 0.2, mata: "tutup", tr: 1 },
    { t: 8.9, toleh: 6, angguk: -2, tr: 1 },
    { t: 9.6 },
  ],
  tempel: [...caping, ...simpul, ...batang, ...ikat, ...malai],
};
