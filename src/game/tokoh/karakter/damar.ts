/**
 * DAMAR: pendaki muda berjaket navy. Seluruh data tokoh ini ada di berkas ini.
 * Gambarnya salinan piksel demi piksel dari pose serong di lembar konsep. Arti huruf dan aturan baris: lihat templat.ts.
 */
import { rambutPendek } from "../rambut";
import type { Karakter } from "../templat";

export const damar: Karakter = {
  nama: "Damar",
  idleKhas: [
    // Cari jalur di atas lereng. Mata mendahului tangan, lalu siku turun
    // lebih dulu saat ia sudah menemukan arah.
    { t:2.45 },
    { t:2.74, toleh:-7, angguk:-5, teleng:2, geser:-.55, hr:[-.7,1,1.3] },
    { t:3, toleh:-8, angguk:-8, putar:-4, geser:-1, hr:[-4.8,7,8.1], hl:[1,.6,-1.8], wr:-8 },
    { t:3.3, toleh:-5, angguk:-9, putar:-6, miring:2, hr:[-6,21,11.9], bahuR:1.1, bentang:.48, hl:[1.4,.9,-2.7], wr:-2, zr:16 },
    { t:3.59, toleh:-3, angguk:-6, putar:-8, miring:2, hr:[.65,30.3,8.5], bahuR:4.3, bentang:1, hl:[1,.8,-2.2], wr:13, zr:34, mata:"tajam" },
    { t:3.81, toleh:-3, angguk:-6, putar:-8, pp:-3, miring:2, hr:[.75,30.3,8.3], bahuR:4.3, bentang:1, hl:[1,.8,-2], wr:16, zr:32, mata:"tajam" },
    { t:4.33, toleh:5, angguk:-5, putar:4, pp:2, geser:1, hr:[1.5,30.5,8.7], bahuR:4.3, bentang:1, hl:[1.1,.8,-2.1], wr:8, zr:46, mata:"tajam" },
    { t:4.55, toleh:6, angguk:-5, putar:4, pp:2, geser:.95, hr:[1.6,30.3,8.9], bahuR:4.3, bentang:1, hl:[1,.7,-1.6], wr:4, zr:49 },
    { t:4.83, toleh:4, angguk:-4, putar:2, pp:1, geser:.6, hr:[-5.8,20,11.8], bahuR:1.35, bentang:.46, hl:[.4,.5,-1], zr:14 },
    { t:5.14, angguk:4, condong:1.8, y:-.8, hr:[-3.3,5.4,6.4], hl:[0,.5,1], wr:6, mata:"tutup" },
    { t:5.38, angguk:-1, hr:[-.6,.5,-.8], hl:[0,.2,.6] },
    { t:5.64 },
  ],
  warna: {
    k: "#1b1928", h: "#30303c", j: "#4f4f56", // rambut
    N: "#39435f", n: "#2f344b", m: "#202033", z: "#6c6f7f", // jaket
    w: "#f4f4e7", x: "#dcd8cf", v: "#c5c5c1", u: "#978f90", // kaus
    s: "#f6ca9c", S: "#e69b7c", r: "#d58569", g: "#b0655a", R: "#79314b", // kulit
    T: "#c2a47b", t: "#a78562", d: "#9c7859", e: "#7e5848", D: "#67463c", // celana
    b: "#3f3c4a", q: "#d5c6bf", P: "#5e5665", // sepatu
    i: "#76675d", o: "#8c3c4e", // mata & mulut
  },
  // huruf yang sama dipakai bahan lain: warnanya dikunci per bagian, jadi mengganti rambut tidak ikut mengubah jaket atau sepatu
  warnaBagian: {
    kepala: {
      w: "#f4f4e7", // putih mata & gigi
      m: "#202033", b: "#3f3c4a", t: "#a78562", d: "#9c7859", // campuran di ujung poni: ganti bersama rambut
    },
    badan: { k: "#1b1928", h: "#30303c" }, // garis & rajutan jaket
    kaki: {
      k: "#1b1928", h: "#30303c", j: "#4f4f56", n: "#2f344b", m: "#202033", // sepatu gelap
      w: "#f4f4e7", x: "#dcd8cf", v: "#c5c5c1", u: "#978f90", i: "#76675d", // sepatu terang & tali
    },
  },

  /* ---------- gambar konsep ---------- */
  sudut: { badan: 26, kepala: 12 },
  gambar: {
    kepala: [
      [2, 12, "k.kkkkk"],
      [3, 11, "kjkhhhhhkk"],
      [4, 8, "kkkkkhhhhhhhhkkkk"],
      [5, 9, "kkhkhhhhhhhhhhk"],
      [6, 8, "khhhhkhhhhhhhhhhk"],
      [7, 7, "khhhhhhhhhhhmbhjjjm"],
      [8, 7, "kjjhhhhhkkhjhkjhjhk"],
      [9, 6, "khhhjhjhkkkkhjkkhhhhk"],
      [10, 6, "kmhhhjhhkSrmmbkkkhkhk"],
      [11, 6, "khkhhhhkSssrkmkrkmhkkk"],
      [12, 6, "kkkkhkhksssstkkSSkhkk"],
      [13, 6, "kkkkhkkrkkkgsmskkkkk"],
      [14, 7, "kkkkkssssssssssSSkk"],
      [15, 7, "kkrkkskkkksssgkkdk"],
      [16, 7, "kgssksmwkssssskwok"],
      [17, 8, "gsrrsswkssssskwR"],
      [18, 8, "RssssssisssssiwR"],
      [19, 9, "RgSsssssssssssR"],
      [20, 10, "kkrssssssssssR"],
      [21, 11, "kkrssssrrssR"],
      [22, 12, "kkrSsssssR"],
      [23, 14, "rrRRRRR"],
    ],
    // tanpa lengan; bagian di bawah lengan tetap digambar
    badan: [
      [23, 11, "kmk"],
      [24, 10, "kknkrrrRkkm"],
      [25, 8, "mmnknnkrrrkknk"],
      [26, 7, "kmNnnknkrrrrknmmk"],
      [27, 6, "kNNNNNnknkuuuknmNnk"],
      [28, 6, "kmNNNNNnmmwxxkkNNN"],
      [29, 6, "kNnNNNNNNkwwwkNNNN"],
      [30, 7, "kNNNNNNNzmwwkNNNN"],
      [31, 8, "knNNNNNzmwwvkNNN"],
      [32, 8, "kmNNNNNzmwwwkNNNk"],
      [33, 8, "knkNNNNzmwwwmNNNk"],
      [34, 8, "kmkNNNNzmwwwmNNNk"],
      [35, 8, "kknNNNNzmwwwknNNk"],
      [36, 8, "kknNNNNzmwwwkzNNk"],
      [37, 8, "kmnNNNNzmwwwvzNN"],
      [38, 8, "kmnnNNNzmwwwvmNN"],
      [39, 8, "kmNmnNNzmwwwvmNnk"],
      [40, 8, "kmkNmNNzmwwvvknm"],
      [41, 8, "kkNmNNNzmwvwvkNN"],
      [42, 8, "kkmNNNNzmvwwvkNN"],
      [43, 8, "knnNNNNzkvwvvkNN"],
      [44, 8, "knnnNNNzkwwvvknN"],
      [45, 8, "kkknnNNzkvvwvknnk"],
      [46, 8, "kmkkkkmkwwwwvkkk"],
      [47, 8, "kkhmnmnkuuuuukhk"],
      [48, 9, "kkmhknk......mm"],
    ],
    lenganDekat: [
      [28, 5, "kNmNNN"],
      [29, 5, "kNNnNNN"],
      [30, 4, "knNNNNNN"],
      [31, 4, "mnNNNnNN"],
      [32, 4, "mNNNNmNN"],
      [33, 3, "knNNNNNk"],
      [34, 3, "kNNNNNmk"],
      [35, 3, "kNNNNNkn"],
      [36, 3, "kNNnNNkn"],
      [37, 2, "kNNNnnNmn"],
      [38, 2, "kNNNNNmmn"],
      [39, 2, "kNNNnnkmN"],
      [40, 2, "kNNNNnkmk"],
      [41, 2, "knNNNnkkN"],
      [42, 2, "knNNNNkkm"],
      [43, 2, "kNNNNNknn"],
      [44, 2, "knNNNNknn"],
      [45, 2, "mnnNNnkkk"],
      [46, 3, "kkmmkk"],
      [47, 3, "khnnkk"],
      [48, 3, "kmmmm"],
      [49, 3, "RSsssR"],
      [50, 3, "RsssssR"],
      [51, 3, "RsssrsR"],
      [52, 3, "RSssRsR"],
      [53, 4, "RrsrRR"],
      [54, 5, "RgsRR"],
    ],
    lenganJauh: [
      [28, 23, "Nnk"],
      [29, 23, "NNk"],
      [30, 23, "Nnk"],
      [31, 23, "Nnk"],
      [32, 24, "knk"],
      [33, 24, "knk"],
      [34, 24, "knk"],
      [35, 24, "kmk"],
      [36, 24, "kmnk"],
      [37, 24, "nmnk"],
      [38, 24, "Nknk"],
      [39, 24, "kknk"],
      [40, 24, "Nknnk"],
      [41, 24, "mnmnk"],
      [42, 24, "Nmmnk"],
      [43, 24, "NNmnk"],
      [44, 24, "Nmmnk"],
      [45, 24, "kknkk"],
      [46, 24, "hknnk"],
      [47, 24, "hkkkk"],
      [48, 24, "kkSSR"],
      [49, 24, "DrrsR"],
      [50, 24, "DSosR"],
      [51, 24, "DSRsR"],
      [52, 24, "DRSSR"],
      [53, 24, "DrSR"],
      [54, 26, "RR"],
    ],
    kaki: [
      [47, 10, "dttttttttttttd"],
      [48, 16, "ddTdTD"],
      [49, 9, "dteeeeTTdTdTTTdD"],
      [50, 10, "tdTTTTTdTdTTTTD"],
      [51, 10, "dTTTTTTTeddTTTD"],
      [52, 10, "TTTTTtdDDdTTTTD"],
      [53, 10, "TTTTTdtDddTTTTD"],
      [54, 9, "DdTTTTTTdDdTTTTTD"],
      [55, 8, "DdTTTTTTDDdTTTTTD"],
      [56, 8, "DTTTTTTTDDdTTTTTD"],
      [57, 8, "DTTTTTTD.DdTTTTTD"],
      [58, 8, "DTTTTTTD.DdTTTTTD"],
      [59, 8, "DTTTTTTD.DdTTTTTD"],
      [60, 8, "DTTTTTtD.DdTTTTTD"],
      [61, 8, "DTTTTTD..DdeTTTtD"],
      [62, 7, "DttTTTTD..DdeTTTeD"],
      [63, 7, "DtttTTtD..DdeTdTD"],
      [64, 7, "DTtttttD..DdddddD"],
      [65, 7, "DTttttD...DdddddD"],
      [66, 7, "eTttttD...DdddddD"],
      [67, 7, "eTTtttD...DdddddD"],
      [68, 7, "DTTtttD...DddddeD"],
      [69, 7, "DTTtteu...DddddD"],
      [70, 7, "DTTttD....DedddD"],
      [71, 7, "DdTTtD....DedddDD"],
      [72, 6, "DdTdTtD....DdeeDdD"],
      [73, 6, "DddTdeD....DeDdddD"],
      [74, 6, "DTTTTTD....Ddddkku"],
      [75, 6, "DekkkDD....kkkkixb"],
      [76, 7, "kqqqk"],
      [76, 17, "kbnhhuxum"],
      [77, 6, "kbqqqbk"],
      [77, 17, "khhhbbjbmk"],
      [78, 6, "kbbbbbk"],
      [78, 17, "hvvhbbbbbbm"],
      [79, 6, "jhbbbbP"],
      [79, 18, "PPPqqxxxxj"],
      [80, 6, "PvwwwqP"],
      [80, 21, "PPPPPP"],
      [81, 7, "PPPPP"],
    ],
  },
  tertutup: {
    badan: [[23, 10, "k...rrrRkkm"]], // leher di balik dagu
    kaki: [[48, 10, "dddddd"]], // celana di balik ujung jaket
  },
  belahKaki: 16, kakiJauhNaik: 1,

  /* ---------- wajah ---------- */
  wajah: {
    mataDekat: [15, 18, 13, 16], alisDekat: [13, 13, 14, 16], mataJauh: [15, 18, 20, 23], alisJauh: [13, 13, 21, 23], mulut: [21, 21, 18, 19],
    jarakMata: 3.6, depanMata: 9.4,
    rautMata: {
      buka: [],
      tutup: [[15, 13, "ssss"], [15, 20, "sss"], [16, 13, "ssss"], [16, 20, "ssss"], [17, 13, "kkkk"], [17, 20, "kkk"], [18, 13, "sSSs"], [18, 20, "sSs"]],
      tajam: [[13, 13, "kkss"], [14, 13, "sskk"], [13, 21, "skk"], [14, 20, "kks"]],
      senang: [[15, 13, "ssss"], [15, 20, "sss"], [16, 13, "skks"], [16, 20, "skks"], [17, 13, "kssk"], [17, 20, "kss"], [18, 13, "ssss"], [18, 20, "sss"], [19, 12, "SS"], [19, 21, "S"]],
      sedih: [[13, 13, "sskk"], [14, 12, "kkk"], [15, 13, "ssss"], [15, 20, "sss"], [16, 13, "kkkk"], [16, 20, "kkks"], [17, 13, "swks"], [17, 20, "skw"]],
    },
    rautMulut: [[], [[21, 18, "oo"], [22, 18, "rr"]], [[20, 17, "RwwR"], [21, 17, "RooR"], [22, 18, "RR"]]],
    sempit: {
      buka: [[13, 0, "kk"], [15, 0, "kk"], [16, 0, "k"], [17, 0, "k"], [18, 0, "i"]],
      tajam: [[14, 0, "k"], [15, 0, "kk"], [16, 0, "k"], [17, 0, "k"], [18, 0, "i"]],
      tutup: [[17, 0, "kk"]], senang: [[17, 0, "kk"]], sedih: [[16, 0, "kk"], [17, 0, "k"]],
    },
  },
  telinga: {
    serong: [[15, 1, "r"], [16, 0, "gss"], [17, 0, "gsr"], [18, 0, "Rss"]],
    samping: [[14, 0, ".gg."], [15, 0, "gssS"], [16, 0, "gsrS"], [17, 0, "gSrs"], [18, 0, ".gSs"]],
  },

  /* ---------- kepala ---------- */
  dahi: 12, geserTelinga: 50,
  // poni runcing di dahi, cambang di depan telinga, garis rambut turun ke tengkuk: urutan yang sama seperti di gambar konsep
  sisi: {
    9: "khhkhhhkhhhhkh..................",
    10: "khkhhkhhkkhhhhkhh...............",
    11: "kkkkkSkkhhkhhhkhhk..............",
    12: "kkkkSssssSkkhhhkhhhk............",
    13: "sssssssssssSkkhhkkhhh...........",
    14: "ssssssssssssSkkkhkkkkk..........",
    15: "sssssssssssssskkkSSkkkh.........",
    16: "ssssssssssssssskSssSkkkh........",
    17: "ssssssssssssssssSssSkkkh........",
    18: "sssssssssssssssssSSrkkkkh.......",
    19: "sssssssssssssssssSrrrkkkh.......",
    20: "ssssssssssssssssSrrrrrkkk.......",
    21: "sssssssssssssssSrrrrrrrkkk......",
    22: "ssssssssssssssgrrrrrrrrrkkkkkkkk",
    23: "RRRRRRRRRRRRRrrrrrrrrrrrrrrrrrrr",
  },
  rambut: rambutPendek({ corak: [8, 14] }),
  // poni menonjol, dahi sampai pangkal hidung lurus tegak, hidung, lalu mundur bertahap lewat bibir ke dagu; di belakang ada jumbai rambut supaya tidak bulat seperti helm
  profil: {
    4: [0, 0, 0.6], 5: [0, 0, 1], 9: [0.2, 0.2, 0], 10: [0.5, 0.4, 0], 11: [0.8, 0.6, 0.5], 12: [0.7, 0.3, 1], 13: [-0.1, -0.3, 0.4], 14: [0.1, -0.5, 0], 15: [0.2, -0.8, 0], 16: [0.3, -0.6, 0],
    17: [0.2, 0.1, 0.3], 18: [1.5, 0.4, 1], 19: [0.7, 0.4, 0.6], 20: [-0.6, 0, 0], 21: [-0.5, -0.2, 0], 22: [-0.5, -0.2, 0], 23: [1, 0.4, 0],
  },

  /* ---------- badan ---------- */
  // diukur dari lembar badan dasar + tebal rambut/jaket
  tebal: {
    kepala: [[2, 3.6, 4.6], [3, 5.6, 6.4], [4, 7.4, 8], [6, 8.8, 9.5], [8, 9.9, 10.3], [10, 10.3, 10.8], [12, 9.9, 10.9], [14, 9.2, 10.8], [16, 9, 10.2], [18, 9.2, 9.2], [20, 9.2, 7.4], [21, 8.9, 6], [22, 8, 4.8], [23, 5.6, 3.4]],
    badan: [[23, 3, 4], [24, 3.6, 4.7], [26, 4.8, 6.5], [28, 5.7, 7.4], [31, 6.4, 8], [40, 6.9, 8], [48, 6.6, 7.4]],
    pinggul: [[47, 5.6, 6.4], [52, 5.6, 6.6], [56, 5, 6]],
  },
  // punggung jaket: rajutan kerah dan ujung jaket diteruskan, sisanya polos
  punggung: { dasar: "N", pita: { 23: "r", 24: "km", 25: "nm", 26: "km", 27: "k", 28: "n", 45: "n", 46: "kmkk", 47: "hm", 48: "mk" } },
  // belakang celana: ban pinggang, jahitan tengah, dan dua saku
  celana: { dasar: "T", pita: { 47: "d", 48: "d" }, tempel: [[51, 51, 1.6, 5, "e"], [50, 56, 0, 0.5, "d"]] },
  sepatu: { dasar: "b", pita: { 80: "q", 81: "P" }, panjang: [2, 4, 5, 5.6, 5.6, 4.6], lebar: [2.8, 3.3, 3.4, 3.4, 3.4, 2.6], buka: 32 },
  ujungLengan: 48,
};
