/**
 * KI ARGA: juru kunci Gunung Arga. Blangkon hitam, beskap hitam berkancing emas, jarik parang, keris di pinggang, kumis.
 * Badan, rangka, dan muka = Damar (docs/BIKIN-KARAKTER.md): kepala baris 14 ke bawah disalin utuh, begitu juga matanya. Yang diganti blangkon, kumis, dan baju.
 * Baju dan blangkon dari pose serong di docs/konsep-kiarga.png, 1 piksel gambar = 1 piksel tokoh. Blangkon baris 3-13 sama letaknya; dari jarik ke bawah turun 1 baris supaya sol jatuh di 81.
 */
import type { Karakter, Tempelan } from "../templat";
import { damar } from "./damar";

/** lilitan blangkon di samping dan belakang: lipatan kain naik ke depan, titik emas jarang. Hanya huruf rambut (h j k), supaya garis tepinya hitam, bukan garis kulit. */
const lilitan = (r: number, x: number) => {
  const a = Math.abs(x), v = Math.floor(r + a * 0.3);
  if (r === 13 || (r === 12 && Math.floor(a) % 3 === 0)) return "k";
  if ((r === 9 || r === 6) && a > 1 && Math.floor(a + r) % 6 === 0) return "Q";
  return v % 4 === 2 ? "k" : v % 4 === 0 ? "j" : "h";
};
const sisi = (depan: string) => depan.padEnd(32, ".");

/** keris terselip miring di sabuk depan: gagang di kanan atas, warangka melintang, ujung sarung keluar di kiri bawah. Saat diam tangan kanan menggenggamnya (`genggam`), jadi letaknya mengikuti kepalan di baris 41-45. */
const diPinggang = { tulang: "dada", lekat: { baris: 44 } } as const;
const keris: Tempelan[] = [
  { ...diPinggang, huruf: "C", ruas: [[-3.2, 41.5, 8.3, 1.35], [-6.3, 47, 8.8, 1.4], [-9.3, 51.6, 8, 1.15]] }, // pendok
  { ...diPinggang, huruf: "L", ruas: [[-3.8, 37.8, 8, 1.3], [-0.8, 39.6, 8.4, 1.6], [2.6, 40.4, 8.2, 1.4]] }, // warangka
  { ...diPinggang, cabut: "bilah", huruf: "w", garis: false, skala:[1,1,.48], ruas: [[-1.18,39.75,8.3,.95],[-.48,38.85,8.37,1.15]] },
  { ...diPinggang, cabut: "gagang", huruf: "G", ruas: [[-.9, 37.6, 8.5, .84], [1.2, 38.8, 8.5, .84]] }, // cincin di pangkal gagang
  { ...diPinggang, cabut: "gagang", huruf: "L", ruas: [[.2, 37.6, 8.4, 1.5], [1.5, 35.9, 8.7, 1.75], [1.6, 34, 8.8, 1.5], [3, 32.85, 8.9, 1.48]] }, // pucuk menekuk di atas kepalan
  { ...diPinggang, cabut: "gagang", huruf: "C", ruas: [[3, 32.65, 10.05, .93]], garis: false }, // kilau di pucuk gagang
];

export const kiarga: Karakter = {
  ...damar,
  nama: "Ki Arga",
  warna: {
    k: "#17121b", h: "#3b3439", j: "#514a50", // blangkon (juga rambut pendek di bawahnya dan garis baju)
    N: "#413a45", n: "#2f2936", m: "#221c29", z: "#544b58", // beskap; z = kain yang kena cahaya
    w: "#f4ead9", x: "#d9cbbb", v: "#b9a99c", u: "#6d5a58", // putih mata dan gigi
    s: "#cb996f", S: "#b57d5c", r: "#97614d", g: "#784941", R: "#58303a", // kulit
    T: "#aa7b52", t: "#875b40", d: "#6e432d", e: "#532f23", D: "#38211d", // jarik parang
    b: "#3b2b2c", q: "#6a4a3a", P: "#1d1620", // sandal
    i: "#4b3330", o: "#6d2c35", // mata & mulut
  },
  warnaBagian: {
    kepala: { m: "#221c29", b: "#3b3439", t: "#97614d", d: "#784941" }, // sisa ujung poni Damar di pelipis: ikut rambut dan kulit Ki Arga
    badan: { k: "#17121b", w: "#e5ebdf", x: "#b8c6c5", v: "#8a9ba7" },
  },
  tambahan: {
    H: { warna: "#29222d", tepi: "k", teduh: "k", terang: "h" }, // lipatan blangkon
    J: { warna: "#3b3439", tepi: "k", teduh: "H", terang: "j" }, // simpul blangkon
    G: { warna: "#d3a05a", tepi: "K", teduh: "Q" }, // emas: kancing, cincin keris
    Q: { warna: "#8d6240", tepi: "K", teduh: "K", terang: "G" }, // emas teduh, benang blangkon
    M: { warna: "#7a5c49", tepi: "R" }, // ujung kumis, melebur ke kulit
    U: { warna: "#564539", tepi: "R" }, // kumis
    L: { warna: "#a3663f", tepi: "K", teduh: "V" }, // kayu keris
    V: { warna: "#6d402b", tepi: "K", teduh: "K", terang: "L" }, // kayu teduh, sabuk
    K: { warna: "#2b1719", tepi: "K" }, // garis kayu dan emas
    C: { warna: "#d9bd8b", tepi: "K", teduh: "Q" }, // pendok (sarung logam)
    B: { warna: "#c8975f", tepi: "D", teduh: "T" }, // titik jarik yang paling terang
    O: { warna: "#9a9060", tepi: "K", teduh: "Y" }, // kantong
    Y: { warna: "#6a6042", tepi: "K", teduh: "K", terang: "O" }, // kantong teduh
  },
  gambar: {
    kepala: [
      [3, 13, "kkkkkkkkk"],
      [4, 11, "kHGQQhhjhHhk"],
      [5, 10, "khQhhhGGhhjHGk"],
      [6, 9, "khhHHHhjjGQhGhhk"],
      [7, 8, "kHHHhjjjhhhGGHHhk"],
      [8, 8, "kHjjhhjjjjhHhhGHk"],
      [9, 8, "khhHhhjjjjHHHhhGhk"],
      [10, 7, "kHhhjjjjhkkkGGkkhQk"],
      [11, 7, "kHHjhhhkkrSkQkSSkhk"],
      [12, 7, "kHQHHkkrsssskrssSkk"],
      [13, 7, "kHHHkkSkkksssskkkSk"],
      ...damar.gambar.kepala.filter(([r]) => r >= 14),
      // kumis: melengkung di bawah hidung, kedua ujungnya turun. Dicap bersama mulut, jadi muka di bawahnya tetap muka Damar
      [20, 17, "UUUU"],
      [21, 16, "MsSSsM"],
    ],
    badan: [
      [23, 13, "kk"],
      [24, 12, "kQkgrRRQk"],
      [25, 10, "kmnnQkrrQmmk"],
      [26, 8, "kmnNzznnQGQnnmkk"],
      [27, 7, "kNNzzzzNNnkmNzzNnk"],
      [28, 6, "kNNzzzzNNNnkmNzzzNnk"],
      [29, 6, "kNNzzzNNNNnkGNNzzNnk"],
      [30, 5, "kNNNNzNNNNNnkmNNNNNnk"],
      [31, 8, "kNNNNNNNNnkmNNNnk"],
      [32, 8, "kNNNNNNNNnkGNNNnk"],
      [33, 8, "kNNNNNNNNnkmNNNnk"],
      [34, 8, "knNNNNNNNnkmNNnnk"],
      [35, 8, "knNNNzzNNnkmNNnnk"],
      [36, 8, "knnNNzzNNnkmNNnmk"],
      [37, 8, "kNnnNNzNNnkmNnnNk"],
      [38, 8, "kNNnnNNNNnkmNnNNk"],
      [39, 8, "kNNNnnNNNnkmnnNNk"],
      [40, 8, "knNNNnnNNnkmnNNnk"],
      [41, 8, "knnNNNnnNnkmNNnnk"],
      [42, 8, "kmnnnnnnnmkmnnnmk"],
      [43, 8, "kLVLLVLLVLVVQLVQk"],
      [44, 8, "kVQVVQVVQVKQLVQVk"],
      [45, 8, "kKVKKVKKVKQVVLVKk"],
      [46, 8, "kmnnmnnnnnkmnnmnk"],
      [47, 7, "kNNnmNNNNNnkmNNmNnk"],
      [48, 7, "kNNnNNzNNNnkmNNnNnk"],
      [49, 7, "kNNnNNzNNnkTkmNnNnk"],
      [50, 7, "kNNnNNNNnkTtTkmnNnk"],
      [51, 7, "kQQQQQQQkeTtTekQQQk"],
      [52, 7, "kkkkkkkkdeTtTedkkkk"],
      // jarik: salinan piksel demi piksel dari docs/konsep-kiarga.png, enam nada B T t d e D dari terang ke gelap.
      [53, 8, "DedddedddddtedeetD"],
      [54, 8, "DdeteeeTeeTdedBedD"],
      [55, 8, "DetdBeteTdtTeteTeD"],
      [56, 8, "DteTdBeTeedTeeTetD"],
      [57, 7, "DeeteBdBeTeBtetTTeD"],
      [58, 7, "DdeeBdBdddeBteeTdTD"],
      [59, 7, "DttedBtdTeedBeedTdD"],
      [60, 7, "DtdTdddTttetteedttD"],
      [61, 7, "DdtBBetdBdedBeBeetD"],
      [62, 7, "DtTBdTeBtdeBeedBedD"],
      [63, 7, "DtBddTTeTtetTeBeTeD"],
      [64, 7, "DeTTeTttdtedBeTTetD"],
      [65, 6, "DddeTTTdBteeTdetTTeD"],
      [66, 6, "DeedeBtdBTeeTteeTdTD"],
      [67, 6, "DttetdBtTeetdTetdTTD"],
      [68, 6, "DeeTeddBddeeBeeeBetD"],
      [69, 6, "DdddTtdeBdetdTeTeTdD"],
      [70, 6, "DtteBdTedBeTeTedTetD"],
      [71, 6, "DeettBdTdeetTdetdTeD"],
      [72, 6, "DtteTtBtedeTdBedTdeD"],
      [73, 7, "DdeddddeeeeedeedeD"],
      [74, 7, "DDDDDDDDDDDDDDDDDD"],
    ],
    lenganDekat: [
      [28, 5, "kNNNNN"],
      [29, 5, "kNzzNNN"],
      [30, 4, "kNzzzNNN"],
      [31, 4, "kNzzzNNn"],
      [32, 4, "kNzzNNNn"],
      [33, 3, "kNNNNNNk"],
      [34, 3, "kNNNNNNk"],
      [35, 3, "kNNNNNnk"],
      [36, 3, "kNNNNNnk"],
      [37, 2, "kNNNNNnnk"],
      [38, 2, "kNNnNNNnk"],
      [39, 2, "kNNNnnNnk"],
      [40, 2, "kNNNNnnnk"],
      [41, 2, "kNzzNNNnk"],
      [42, 2, "kNzzNNNnk"],
      [43, 2, "kNNNNNNnk"],
      [44, 2, "kNNNNNnk"],
      [45, 3, "kmmmmmk"],
      [46, 3, "kQQQQQk"],
      [47, 3, "kNNNGnk"],
      [48, 3, "kkkkkk"],
      ...damar.gambar.lenganDekat.filter(([r]) => r >= 49),
    ],
    lenganJauh: [
      [28, 23, "NNk"],
      [29, 23, "NNk"],
      [30, 23, "Nnk"],
      [31, 23, "Nnk"],
      [32, 24, "knk"],
      [33, 24, "knk"],
      [34, 24, "knk"],
      [35, 24, "knk"],
      [36, 24, "knnk"],
      [37, 24, "knnk"],
      [38, 24, "knnk"],
      [39, 24, "knnk"],
      [40, 24, "knnnk"],
      [41, 24, "knnnk"],
      [42, 24, "knnnk"],
      [43, 24, "knnnk"],
      [44, 24, "knnnk"],
      [45, 24, "kmmmk"],
      [46, 24, "kQQQk"],
      [47, 24, "knnnk"],
      [48, 24, "kkkkk"],
      [49, 24, "RrrSR"],
      [50, 24, "RrRSR"],
      [51, 24, "RrRSR"],
      [52, 24, "RRrSR"],
      [53, 24, "RSSR"],
      [54, 24, "RRR"],
    ],
    // sampai baris 74 tertutup jarik. Motifnya sama, jadi betis yang menekan kain dari dalam saat kuda-kuda tetap terbaca sebagai jarik. Di bawahnya mata kaki dan sandal
    kaki: [
      [47, 9, "BddTTeTtetTeBe"],
      [48, 9, "TTeTttdtedBeTT"],
      [49, 9, "eTTTdBteeTdetT"],
      [50, 9, "deBtdBTeeTteeT"],
      [51, 9, "etdBtTeetdTetd"],
      [52, 9, "TeddBddeeBeeeB"],
      [53, 9, "dTtdeBdetdTeTe"],
      [54, 9, "deteeeTeeTdedB"],
      [55, 9, "etdBeteTdtTete"],
      [56, 9, "teTdBeTeedTeeT"],
      [57, 8, "eeteBd...tetTTe"],
      [58, 8, "deeBdB...teeTdT"],
      [59, 8, "ttedBt...BeedTd"],
      [60, 8, "tdTddd...teedtt"],
      [61, 8, "dtBBet...BeBeet"],
      [62, 8, "tTBdTe...eedBed"],
      [63, 8, "tBddTT...TeBeTe"],
      [64, 8, "eTTeTt...BeTTet"],
      [65, 8, "deTTTd...detTTe"],
      [66, 8, "edeBtd...teeTdT"],
      [67, 8, "tetdBt...TetdTT"],
      [68, 8, "eTeddB...eeeBet"],
      [69, 8, "ddTtde...TeTeTd"],
      [70, 8, "teBdTe...TedTet"],
      [71, 8, "ettBdT...detdTe"],
      [72, 8, "teTtBt...BedTde"],
      [73, 8, "teTtBt...BedTde"],
      [74, 8, "teTtBt...BedTde"],
      [75, 8, "RSrrR"],
      [75, 18, "RsssSR"],
      [76, 8, "RssrR"],
      [76, 18, "PsssSbbbP"],
      [77, 7, "PbbbSP"],
      [77, 17, "PbrrsbbbssR"],
      [78, 7, "PbbbbP"],
      [78, 18, "PbbbbbrrSP"],
      [79, 6, "RsssrSP"],
      [79, 19, "PPPPPPPPP"],
      [80, 6, "RrsSrsP"],
      [80, 21, "PPPPPPP"],
      [81, 7, "PPPPPP"],
    ],
  },
  tertutup: { badan: [[23, 13, "rrrrrrrr"]], kaki: [] },
  belahKaki: 16,
  wajah: {
    ...damar.wajah,
    mulut: [20, 22, 16, 21],
    rautMulut: [[], [[20, 17, "UUUU"], [21, 16, "MsoosM"]], [[20, 17, "UUUU"], [21, 16, "MRwwRM"], [22, 17, "RooR"]]],
  },
  hidung: [18, 19],
  garisMuka: { 15: 0, 16: 0, 17: 0, 18: 1, 19: 0, 20: -1, 21: -1, 22: -2 }, // profil samping Damar
  // pinggir blangkon: tinggi di dahi, turun ke atas telinga
  sisi: { ...damar.sisi, 9: sisi(""), 10: sisi("kkhhhhHHHH"), 11: sisi("QkSSSSSkkHHhh"), 12: sisi("ksssssssssSkkHHh"), 13: sisi("ssssssssssssSkkHH") },
  rambut: lilitan,
  tebal: {
    kepala: [[3, 5, 5.6], [4, 7, 7.6], [6, 9, 9.6], [8, 10, 10.6], [10, 10.4, 11], [12, 9.8, 11], ...damar.tebal.kepala.filter(([r]) => r >= 14)],
    badan: [[23, 3, 4], [24, 3.6, 4.7], [26, 4.8, 6.4], [28, 5.7, 7.2], [31, 6.3, 7.7], [40, 6.6, 7.5], [46, 7, 7.8], [52, 7.4, 8.2], [60, 7.4, 8.4], [74, 7.9, 9.4]],
    pinggul: damar.tebal.pinggul,
  },
  profil: { ...damar.profil, 4: [0, 0, 0], 5: [0, 0, 0], 9: [0.3, 0.3, 0], 10: [0.5, 0.4, 0], 11: [0.3, 0.2, 0.3], 12: [0, 0, 0.3] },
  // punggung beskap: garis bahu, jahitan tengah, belahan bawah; parangnya bertemu di garis tengah belakang
  punggung: {
    dasar: "N",
    lilit: 53, // jarik melilit sampai ke samping, motifnya tidak melar
    pita: {
      23: "r", 24: "Q", 25: "m", 26: "n", 42: "n", 43: "LVL", 44: "VQV", 45: "KVK", 46: "nnm", 51: "Q", 52: "k",
      53: "ddedddeeeddded",
      54: "Teeetededeteee",
      55: "eteBdteeetdBet",
      56: "TeBdTetdteTdBe",
      57: "eBdBeteeeteBdB",
      58: "ddBdBeedeeBdBd",
      59: "TdtBdetttedBtd",
      60: "tTdddTdtdTdddT",
      61: "BdteBBtdtBBetd",
      62: "tBeTdBTtTBdTeB",
      63: "TeTTddBtBddTTe",
      64: "dttTeTTeTTeTtt",
      65: "tBdTTTedeTTTdB",
      66: "TBdtBededeBtdB",
      67: "eTtBdtetetdBtT",
      68: "ddBddeTeTeddBd",
      69: "dBedtTdddTtdeB",
      70: "BdeTdBeteBdTed",
      71: "edTdBttettBdTd",
      72: "detBtTeteTtBte",
      73: "d",
      74: "D",
    },
    tempel: [[27, 41, 0, 0.6, "n"], [46, 50, 0, 0.7, "k"], [28, 30, 3, 6, "z"], [33, 41, 5, 5.6, "n"], [47, 50, 4, 4.6, "n"]],
  },
  celana: { dasar: "d" },
  sepatu: { ...damar.sepatu, dasar: "s", pita: { 76: "S", 77: "b", 78: "b", 79: "S", 80: "b", 81: "P" } },
  ujungLengan: 48,
  // diam: tangan kanan memegang keris. Kepalan digambar dari docs/konsep-kiarga.png kolom 13-18 baris 41-45: sisi manset teduh, punggung tangan terang, sela jari gelap
  genggam: {
    geser: [4.08, 6.44, 6.65], cabut:[3.7,6.1,0],
    pola: [
      "RgKgsrKKSg",
      "rSrssssrsS",
      "rSrsssggrg",
      "grrssrrKsS",
      "RRKRgrKKgR",
    ],
  },
  idleKhas: [
    // Jari kiri menahan bibir warangka. Tangan kanan berpindah dari
    // pendok ke gagang sebelum bilah mulai terangkat.
    { t:3.2 },
    { t:3.55, angguk:3, toleh:-2, hl:[.2,1.2,2] },
    { t:3.96, angguk:8, toleh:-4, condong:1, y:-.45, hr:[1,1.2,1.7], hl:[-2,6.8,8], wl:5 },
    { t:4.4, angguk:10, toleh:-5, condong:2, y:-.7, hr:[4.3,4.3,2.2], hl:[-5.6,8.1,8.1], wl:7 },
    { t:4.65, angguk:9, toleh:-5, condong:2, y:-.7, hr:[4.5,4.75,1.55], hl:[-5.9,8.3,8.05], wl:7 },
    { t:4.92, angguk:7, toleh:-3, condong:1, y:-.4, hr:[4.5,4.75,2], hl:[-5.9,8.3,8.05], wl:7, tarik:.28, mata:"tajam" },
    { t:5.31, angguk:4, toleh:1, hr:[4.5,4.75,3.1], hl:[-5.9,8.3,8.05], wl:7, tarik:.99, mata:"tajam" },
    { t:5.74, angguk:3, toleh:3, hr:[4.5,4.75,3.1], hl:[-5.9,8.3,8.05], wl:7, tarik:1, mata:"tajam" },
    { t:6.17, angguk:7, toleh:-2, condong:1.2, y:-.5, hr:[4.5,4.75,1.8], hl:[-5.9,8.3,8.05], wl:7, tarik:.15 },
    { t:6.38, angguk:8, toleh:-3, condong:1.6, y:-.7, hr:[4.5,4.75,1.55], hl:[-5.9,8.3,8.05], wl:7 },
    { t:6.78, angguk:4, toleh:-2, condong:.5, hr:[2,1.7,1.9], hl:[-2.5,6,7.6], wl:5 },
    { t:7.18, angguk:1, hl:[.3,1.2,2.3] },
    { t:7.5 },
  ],
  gerak: { win: "wibawa" }, // orang tua penjaga gunung tidak melompat-lompat saat menang
  ayun: { baju: [2.8, 0.42, 1.3] },
  tempel: [
    // mondolan: simpul blangkon di tengkuk dengan dua ujung kain
    { tulang: "kepala", huruf: "J", rambut: true, ruas: [[0, 14.6, -10.8, 3.1]], skala: [1.2, 0.95, 0.9] },
    { tulang: "kepala", huruf: "J", rambut: true, kembar: true, ayun: 0.5, ruas: [[-1.8, 16, -11.4, 1.5], [-5, 18.4, -11.6, 1.9], [-8, 21.6, -10.6, 0.9]] },
    ...keris,
    // kantong jimat di pinggang kiri
    { tulang: "dada", huruf: "V", ruas: [[7, 45, 6.6, 0.6], [7.2, 48.4, 7, 0.7]], lekat: { baris: 45 }, garis: false },
    { tulang: "dada", huruf: "O", ruas: [[7.2, 48.6, 7.1, 1.5], [7.2, 49.8, 7.2, 0.9], [7.2, 52.4, 7.4, 2.8]], lekat: { baris: 45 }, ayun: 0.5 },
    { tulang: "dada", huruf: "Q", ruas: [[6.2, 49.8, 8, 0.6], [8.2, 49.8, 8, 0.6]], lekat: { baris: 45 }, ayun: 0.5, garis: false }, // tali pengikat
  ],
};
