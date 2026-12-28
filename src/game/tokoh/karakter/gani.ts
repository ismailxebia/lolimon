/**
 * GANI: montir berbaju terusan, rambut keriting dengan samping tipis, kacamata kerja, sabuk alat. Tokoh nomor 8 di lembar konsep (docs/lembar-konsep.png).
 * Gambarnya salinan piksel demi piksel dari pose serong di lembar itu; keriting, kacamata, dan sabuknya potongan 3D (aksesoris.ts).
 * Rambut aslinya di lembar cepak: hapus `keriting(...)` dari `tempel` untuk kembali ke sana.
 */
import { emblem, kacamataKerja, keriting, mansetCelana, sabukAlat } from "../aksesoris";
import { rambutCepak } from "../rambut";
import type { Karakter, Tempelan } from "../templat";
import { damar } from "./damar";

// Di sabuk, rahang kunci pas terselip ke dalam kantong. Semua ruas
// bergerak bersama saat Gani mengangkat gagang dan memutar pergelangan.
const kunciPas: Tempelan[] = [
  { tulang:"alat", huruf:"F", garis:false, ruas:[[-6.1,41.1,6.55,1.2],[-6.1,49.5,6.55,1.05]] },
  { tulang:"alat", huruf:"w", garis:false, ruas:[[-6.45,41.6,7.5,.44],[-6.45,49.3,7.5,.42]] },
  { tulang:"alat", huruf:"F", garis:false, ruas:[[-6.1,49.8,6.55,2.15]], skala:[1.38,.78,.58] },
  { tulang:"alat", huruf:"F", garis:false, ruas:[[-8.25,50.4,6.55,1.54],[-8.6,52.65,6.55,1.24]], skala:[1,1,.77] },
  { tulang:"alat", huruf:"F", garis:false, ruas:[[-3.95,50.4,6.55,1.54],[-3.6,52.65,6.55,1.24]], skala:[1,1,.77] },
  { tulang:"alat", huruf:"w", garis:false, ruas:[[-8.5,52.4,7.36,.61],[-8.35,50.45,7.53,.7]] },
];

export const gani: Karakter = {
  ...damar,
  pangkalAlat: [-6.1,42.2,6.55],
  nama: "Gani",
  idleKhas: [
    // Telapak menutup gagang sebelum diangkat. Tunggu rahang keluar
    // dari kantong, putar di bawah cahaya, lalu masukkan kembali.
    { t:2.95 },
    { t:3.35, toleh:-7, angguk:7, teleng:3, geser:-.6, hr:[-1.2,1.3,2.9] },
    { t:3.83, toleh:-9, angguk:13, condong:4, putar:-5, y:-1, hr:[4,5.72,4.1], wr:-34, zr:-6, pilin:-41, hl:[1.3,1.2,-2] },
    { t:4.1, toleh:-9, angguk:12, condong:4, putar:-5, y:-1, hr:[3.86,5.78,3.85], wr:-38, zr:-20, pilin:-42, hl:[1.5,1.35,-2.3], ambil:1 },
    { t:4.4, toleh:-10, angguk:11, condong:3, putar:-4, y:-.5, geser:-.4, hr:[3.7,11,3.75], wr:-6, zr:-25, pilin:-39, hl:[1.7,1.7,-2.9], ambil:1 },
    { t:4.61, toleh:-10, angguk:11, condong:2, putar:-3, geser:-.6, hr:[1.15,13.65,7.3], hl:[1.8,2,-3.2], wr:5, zr:-9, ambil:1, pilin:-10 },
    { t:4.9, toleh:-11, angguk:9, putar:-12, geser:-.8, hr:[-2.25,14.4,10.7], hl:[2,2,-3], wr:-17, zr:4, ambil:1, pilin:76, mata:"tajam" },
    { t:5.26, toleh:-9, angguk:7, teleng:-4, putar:-16, hr:[-2,15.6,9.5], hl:[1.5,1.9,-2.7], wr:-21, zr:2, ambil:1, pilin:160, mata:"tajam" },
    { t:5.63, toleh:-9, angguk:8, teleng:-6, putar:-17, hr:[-1.6,14.8,9.75], hl:[1.3,1.9,-2.5], wr:-23, zr:3, ambil:1, pilin:144, mata:"tajam" },
    { t:5.98, toleh:-8, angguk:8, teleng:-3, putar:-16, hr:[-1.95,15.5,9.35], hl:[1.1,1.6,-2.6], wr:-20, zr:2, ambil:1, pilin:162, mata:"senang", mulut:1 },
    { t:6.34, toleh:-10, angguk:10, putar:-12, hr:[-2.2,14.2,10.4], hl:[1.4,2,-2], wr:-17, zr:4, ambil:1, pilin:78 },
    { t:6.62, toleh:-10, angguk:13, condong:2, putar:-4, hr:[1.1,13.5,7.1], hl:[1.6,1.5,-2], wr:6, zr:-11, ambil:1, pilin:-9 },
    { t:6.84, toleh:-9, angguk:12, condong:3, putar:-4, y:-.5, hr:[4.2,11.45,3.1], wr:1, zr:-33, pilin:-45, hl:[1.55,1.4,-2.2], ambil:1 },
    { t:7.14, toleh:-8, angguk:12, condong:4, putar:-5, y:-1, hr:[4,6.44,3.67], wr:-31, zr:-30, pilin:-49, hl:[1.5,1.35,-2.3], ambil:1 },
    { t:7.38, toleh:-5, angguk:7, condong:3, putar:-4, y:-.8, hr:[4,6.4,3.8], wr:-27, zr:-11, pilin:-47, hl:[1.2,1,-1.5] },
    { t:7.78, angguk:-1, hr:[-1.1,1.5,3.2], hl:[.4,.5,.5] },
    { t:8.16 },
  ],
  warna: {
    k: "#251324", h: "#40292f", j: "#5f3f40", // rambut
    N: "#497380", n: "#39566a", m: "#2e3c4e", z: "#5f8b96", // baju montir
    w: "#eadfd6", x: "#cbb8ac", v: "#b49c92", u: "#5a3c40", // putih mata dan gigi
    s: "#995f49", S: "#804842", r: "#663638", g: "#4d2830", R: "#371929", // kulit
    T: "#4b717f", t: "#3a586c", d: "#2f4156", e: "#28344a", D: "#202636", // celana, satu kain dengan baju
    b: "#4b4144", q: "#665b55", P: "#201a26", // sepatu bot
    i: "#6e3a34", o: "#6d2838", // mata & mulut
  },
  warnaBagian: { badan: { k: "#202a3d", h: "#39566a" } },
  tambahan: {
    H: { warna: "#301c28", tepi: "k", teduh: "H" }, // celah keriting
    J: { warna: "#4a2f34", tepi: "k", teduh: "H", terang: "j" }, // gumpal keriting
    E: { warna: "#1b1020", tepi: "k" }, // bulu mata
    M: { warna: "#b06a5e", tepi: "R" }, // bibir
    F: { warna: "#c9dde4", tepi: "m", teduh: "c", terang: "w" }, // baja kunci pas
    a: { warna: "#564850", tepi: "k", teduh: "m" }, // kaus dalam dan emblem
    c: { warna: "#8aa0ae", tepi: "D", teduh: "C" }, // manset celana, logam, kaca
    C: { warna: "#647d90", tepi: "D", teduh: "t" }, // manset teduh
    B: { warna: "#352e37", tepi: "P" }, // sepatu bagian teduh
    L: { warna: "#8a5a38", tepi: "Y", teduh: "K", terang: "Q" }, // kulit sabuk
    Q: { warna: "#b27c4c", tepi: "Y", teduh: "L" }, // kulit kena cahaya
    K: { warna: "#613c2c", tepi: "Y", teduh: "Y" }, // kulit teduh
    Y: { warna: "#321d20", tepi: "Y" }, // garis kulit dan logam
  },
  gambar: {
    kepala: [
      [4, 12, "kkkkkkkk"],
      [5, 10, "kkhhhhhhhhkk"],
      [6, 9, "kHhhhhhhhhhhhk"],
      [7, 9, "khHhhhhhhhhhhhk"],
      [8, 8, "kHhjHhhhhhhhhhhhk"],
      [9, 8, "khHhjHhhhhhhhhhhk"],
      [10, 8, "khjhhrsssssssssjk"],
      [11, 8, "khhrjsssssssssssR"],
      [12, 8, "khhhssssssssssssR"],
      [13, 8, "khhhSskkkssssskkR"],
      [14, 8, "RkhhsssSSrssrSSSR"],
      [15, 7, "RrSkrsEEEEsssEEER"],
      [16, 7, "RsrsrsEwESssssEwR"],
      [17, 7, "RsrrSsswEsssssEwR"],
      [18, 8, "RrsssssisssssisR"],
      [19, 9, "RrSssssssssssrR"],
      [20, 11, "RrssssssssssR"],
      [21, 12, "RSssssMMssR"],
      [22, 13, "RrSsssssR"],
      [23, 14, "rrRRRRR"],
    ],
    badan: [
      [23, 12, "mr"],
      [24, 10, "knmmrrrrRmm"],
      [25, 9, "kknNmsrrrRkNk"],
      [26, 7, "kkNkNNNmsSrrrNNkk"],
      [27, 6, "kNNNmNNNNkSsSRNNknk"],
      [28, 5, "kNnNNnkkkNmmmmmNkkNmk"],
      [29, 5, "kNNnNNNnnkNmaamNmNNnk"],
      [30, 4, "kNNNNnNNNNNmNmakNmNNnk"],
      [31, 8, "kNNNNNNNmkakkNNk"],
      [32, 8, "kNNNnnnnNnkkNNnnk"],
      [33, 8, "kNNnNNNNnNkkNnNNk"],
      [34, 8, "kNNnnnnnnNkNNnnnk"],
      [35, 8, "kNNNnNNNnNNNNnNNk"],
      [36, 8, "kNNNnNNNnNmNNnNNk"],
      [37, 8, "kNnNnnnnNNmNNNnnk"],
      [38, 8, "kNnNNNNNNNmNNNNNk"],
      [39, 8, "kNnnNNNNNNmNnNNNk"],
      [40, 8, "kNnnNNNNNNmNnNNnk"],
      [41, 8, "kNnnnNNNNNmNnNNnk"],
      [42, 8, "kknmnNNNNnmNnNnk"],
      [43, 8, "kkmmmNnnnnmNnnnmk"],
      [44, 8, "kkmNNNnNNNmNnNNmk"],
      [45, 8, "kknnmNNnnnmNnnnnk"],
      [46, 8, "knnnmNNNNNmNnNNnk"],
      [47, 8, "knnnmNNNNNnNnNNnk"],
      [48, 8, "knnNNNNNNNnNnNNNk"],
    ],
    lenganDekat: [
      [28, 5, "kNnNNn"],
      [29, 5, "kNNnNN"],
      [30, 4, "kNNNNnN"],
      [31, 4, "kNNNNNn"],
      [32, 4, "kNNNNNn"],
      [33, 4, "kNNNNNn"],
      [34, 3, "knNNNNNk"],
      [35, 3, "kNNNNNnm"],
      [36, 3, "kNNnNNkn"],
      [37, 2, "kNNNnnNk"],
      [38, 2, "kmnNNnmk"],
      [39, 2, "kNkkknnk"],
      [40, 1, "kNNNNNnkk"],
      [41, 1, "kmNNNNnnk"],
      [42, 2, "kNkkkNk"],
      [43, 2, "RRrSrR"],
      [44, 3, "RSSSR"],
      [45, 3, "RssSR"],
      [46, 3, "RsssR"],
      [47, 3, "RsssR"],
      [48, 3, "Rsssr"],
      [49, 3, "Rssssr"],
      [50, 3, "RsssssR"],
      [51, 3, "RsssrsR"],
      [52, 3, "RrSsRSR"],
      [53, 4, "RrsSR"],
      [54, 5, "RRSR"],
    ],
    lenganJauh: [
      [28, 23, "Nmk"],
      [29, 23, "Nnk"],
      [30, 23, "Nnk"],
      [31, 24, "mk"],
      [32, 24, "knk"],
      [33, 24, "knk"],
      [34, 24, "knk"],
      [35, 24, "knk"],
      [36, 24, "knk"],
      [37, 24, "knnk"],
      [38, 24, "knkk"],
      [39, 24, "kkknk"],
      [40, 24, "knnnk"],
      [41, 24, "knnnk"],
      [42, 23, "kkkkk"],
      [43, 24, "RrSR"],
      [44, 24, "RSSR"],
      [45, 24, "RSSR"],
      [46, 24, "RSSR"],
      [47, 24, "RrSR"],
      [48, 24, "RrssR"],
      [49, 24, "RrrSR"],
      [50, 24, "RrRSR"],
      [51, 24, "RrRSR"],
      [52, 24, "RRrSR"],
      [53, 24, "RSSR"],
      [54, 24, "RRR"],
    ],
    kaki: [
      [49, 9, "ddTTTTTTTttTTTT"],
      [50, 10, "TTTTTTTTtttTTT"],
      [51, 10, "TTTTTTTTTtTTTT"],
      [52, 11, "TTTTTTtDtttTT"],
      [53, 9, "tttTTTTtDDtttTT"],
      [54, 9, "TTtTTTttDDtTTTT"],
      [55, 7, "DDtttTTTTddttTTTTD"],
      [56, 7, "DttTtTTTTDdttTTTTd"],
      [57, 7, "DtTTtTTTtDdttTTTTd"],
      [58, 7, "DtTTtTTTtDdttTTTTd"],
      [59, 7, "DtTTTTTTD.DttTTTTd"],
      [60, 7, "DttTTTTTD.DttTTTTD"],
      [61, 7, "DtTTTTTtD.DtttTTTD"],
      [62, 6, "dtttTTTtD..DtttTttD"],
      [63, 6, "dttttTttD..DttttttD"],
      [64, 6, "dtttttttD..DttttttD"],
      [65, 6, "dtttttttD..DtttttD"],
      [66, 6, "DttTTttD...DtttttD"],
      [67, 6, "DttTTttD...DtttttD"],
      [68, 6, "DtttttdD...DtttttD"],
      [69, 6, "DttttttD...DtttttD"],
      [70, 6, "DddddddD...DdddddD"],
      [71, 6, "DddddddD...DdddddD"],
      [72, 6, "PPPPPP.....PPPPPPP"],
      [73, 6, "PPbbPP.....PBBbPPq"],
      [74, 6, "PbPPbP.....PBBPbbP"],
      [75, 6, "PPbbPP.....PPBBPPbP"],
      [76, 6, "PbPPqP.....PBBBBqPBPP"],
      [77, 5, "PBBqqPP.....PBPBBBbbqqP"],
      [78, 5, "PbqqqqbP....PPBPPBbbbbP"],
      [79, 5, "PbbbbbbP....PPPPbBBBqqP"],
      [80, 5, "PBqqqqPP........PPPPPPP"],
      [81, 6, "PPPPPP"],
    ],
  },
  tertutup: { badan: [[23, 13, "rrrrrrrr"]], kaki: [[47, 9, "TTTTTTTTTTTTTTT"], [48, 9, "TTTTTTTTTTTTTTT"]] },
  belahKaki: 17,
  wajah: {
    ...damar.wajah,
    mataDekat: [15, 18, 13, 16], alisDekat: [13, 13, 14, 16], mataJauh: [15, 18, 20, 22], alisJauh: [13, 13, 21, 22], mulut: [21, 21, 18, 19],
    rautMata: {
      buka: [],
      tutup: [[15, 13, "ssss"], [15, 20, "sss"], [16, 13, "ssss"], [16, 20, "sss"], [17, 13, "EEEE"], [17, 20, "EEE"], [18, 13, "sSSs"], [18, 20, "sSs"]],
      tajam: [[13, 14, "kss"], [14, 14, "skk"], [13, 21, "sk"], [14, 20, "kks"]],
      senang: [[15, 13, "ssss"], [15, 20, "sss"], [16, 13, "sEEs"], [16, 20, "sEE"], [17, 13, "EssE"], [17, 20, "Ess"], [18, 13, "ssss"], [18, 20, "sss"], [19, 12, "SS"], [19, 21, "S"]],
      sedih: [[13, 14, "skk"], [14, 13, "kks"], [15, 13, "ssss"], [15, 20, "sss"], [16, 13, "EEEE"], [16, 20, "EEE"], [17, 13, "swEs"], [17, 20, "sEw"]],
    },
    rautMulut: [[], [[21, 18, "oo"], [22, 18, "rr"]], [[20, 17, "RwwR"], [21, 17, "RooR"], [22, 18, "RR"]]],
    sempit: {
      buka: [[13, 0, "k"], [15, 0, "E"], [16, 0, "E"], [17, 0, "E"], [18, 0, "i"]], tajam: [[14, 0, "k"], [15, 0, "E"], [16, 0, "E"], [17, 0, "E"], [18, 0, "i"]],
      tutup: [[17, 0, "E"]], senang: [[17, 0, "E"]], sedih: [[16, 0, "E"], [17, 0, "E"]],
    },
  },
  hidung: [18, 19],
  garisMuka: { 15: 0, 16: 0, 17: 0, 18: 1, 19: 0, 20: -1, 21: -1, 22: -2 }, // sama dengan profil samping Damar
  dahi: 10,
  sisi: {
    9: "hhhhhhhhhhhhhhhhhhhh............",
    10: "sssssssssshhhhhhhhhhhh..........",
    11: "sssssssssssjhhhhhhhhhhh.........",
    12: "ssssssssssssjhhhhhhhhhhh........",
    13: "ssssssssssssSjhjhhhhhhhhh.......",
    14: "ssssssssssssssjSjhjhhhhhhhhhhhhh",
    15: "ssssssssssssssjSSSjhjhjhjhjhjhjh",
    16: "ssssssssssssssssSssSjhjhjhjhjhjh",
    17: "ssssssssssssssssSssSSjSjSjSjSjSj",
    18: "sssssssssssssssssSSrSSSSSSSSSSSS",
    19: "sssssssssssssssssSrrSSSSSSSSSSSS",
    20: "ssssssssssssssssSrrrrrSSSSSSSSSS",
    21: "sssssssssssssssSrrrrrrrrrrrrrrrr",
    22: "ssssssssssssssgrrrrrrrrrrrrrrrrr",
    23: "RRRRRRRRRRRRRrrrrrrrrrrrrrrrrrrr",
  },
  rambut: rambutCepak({ tipis: "j" }),
  tempel: [
    ...keriting("J", [[3.7, 0, 1, 3.4, 0], [4.4, 4.5, 6, 2.9, 15], [6.2, 7.3, 10, 2.8, 0], [8.8, 8.5, 8, 2.3, 22]]),
    ...kacamataKerja({ baris: 7.8, lebar: 9.1, depan: 10.6, belakang: 10, tali: "K", bingkai: "L", kaca: "c" }),
    ...sabukAlat({ baris: 46.4, lebar: 8.6, depan: 7.4, belakang: 7.8, kulit: "L", logam: "c" }),
    ...kunciPas,
    emblem("L"),
    ...mansetCelana("c", 69.6, [[-6.4, -1.8, 3.9, 4.0], [4.3, 0.2, 3.8, 4.0]]),
  ],
  // sisi kepala tidak bervolume rambut, jadi lebih tipis daripada Damar
  tebal: {
    kepala: [[4, 6.4, 6.6], [6, 8.8, 9], [8, 9.8, 10], [10, 10.2, 10.4], [14, 9.6, 10.2], [16, 9.4, 9.7], [18, 9.4, 8.8], [20, 9.2, 6.8], [21, 8.9, 5.4], [22, 8, 4.2], [23, 5.6, 3.4]],
    badan: [[23, 3, 4], [24, 3.6, 4.6], [26, 4.8, 6.2], [28, 5.7, 7], [31, 6.3, 7.5], [40, 6.5, 7.3], [48, 6.3, 7]],
    pinggul: [[47, 6.3, 7], [52, 5.8, 6.8], [56, 5, 6]],
  },
  profil: { 14: [0.1, -0.4, 0], 15: [0.2, -0.6, 0], 16: [0.3, -0.5, 0], 17: [0.2, 0.1, 0], 18: [1.4, 0.4, 0], 19: [0.7, 0.4, 0], 20: [-0.6, 0, 0], 21: [-0.5, -0.2, 0], 22: [-0.5, -0.2, 0], 23: [1, 0.4, 0] },
  // punggung: kerah, jahitan bahu, dan pinggang
  punggung: { dasar: "N", pita: { 23: "r", 24: "m", 25: "N", 26: "N", 27: "m", 33: "n", 44: "m", 45: "N", 46: "N", 47: "m" }, tempel: [[34, 43, 0, 0.6, "n"]] },
  celana: { dasar: "T", pita: { 47: "d" }, tempel: [[51, 51, 1.6, 5, "d"], [52, 55, 4.6, 5.2, "t"], [50, 56, 0, 0.5, "d"]] },
  sepatu: { ...damar.sepatu, dasar: "b", pita: { 80: "B", 81: "P" }, lebar: [3.1, 3.5, 3.6, 3.6, 3.6, 2.8] },
  ujungLengan: 42,
  terusan: true,
  ayun: { baju: [3.1, 0.6, 0.6], celana: [5.2, 0.6, 0.5] },
};
