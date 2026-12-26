/**
 * MODE POLOS: tokoh 3D yang sama, rambut dan bajunya dilepas. Bukan gambar baru.
 * Rangka, sendi, dan semua gerakan tetap milik tokoh asalnya; di sini hanya tebal badan di balik kain, tempurung kepala, raut, dan cat kulitnya.
 * Proporsi kepala dan tampilannya (kulit, celana krem, mata biru) dari lembar badan dasar. Hanya untuk studio, tidak ikut duel.
 */
import type { Art, Karakter, Kulit, Titik } from "../templat";

/** ukuran badan tanpa kain, piksel dari sumbu: [baris, setengah lebar, depan, belakang]; lengan dan kaki: [baris, setengah lebar, setengah tebal]. */
const ukuran: Kulit["ukuran"] = {
  kepala: [
    [3, 4.4, 4.6, 4.6], [4, 6.5, 6.6, 6.6], [5, 7.6, 7.9, 7.9], [6, 8.4, 8.8, 8.8], [7, 8.6, 9.2, 9.2], [8, 8.9, 9.8, 9.8], [9, 9.5, 10.2, 10.2], [10, 9.5, 10.3, 10.3], [12, 9.5, 10.3, 10.3], [14, 9.5, 10.3, 10.1],
    [16, 9.5, 10.2, 9.6], [17, 9.5, 10.2, 9.3], [18, 9.4, 10.2, 8.8], [19, 8.9, 10.2, 7.9], [20, 7.8, 10, 6.6], [21, 6.7, 9.4, 5], [22, 5.3, 8.4, 3.6], [23, 4.3, 7.2, 3.1],
  ],
  badan: [[23, 3, 2.9, 3.1], [24, 3, 2.9, 3.2], [25, 3.3, 3, 3.5], [26, 4.8, 3.6, 4.3], [27, 6.7, 4.4, 4.9], [28, 8, 5, 5.3], [29, 8.4, 5.4, 5.6], [31, 8.4, 5.9, 5.8], [33, 8, 6.1, 5.8], [35, 7.6, 6.1, 5.6], [38, 6.9, 6, 5.2], [41, 6.6, 6, 4.7], [44, 6.9, 6.1, 4.6], [47, 7.4, 6.1, 5], [48, 7.6, 6, 5.1]],
  pinggul: [[47, 7.4, 6.1, 5], [49, 7.8, 5.9, 5.3], [51, 7.4, 5.6, 5.4], [53, 4, 3.6, 4], [56, 1, 1, 1]],
  lengan: [[28, 1.4, 2], [29, 2.2, 2.7], [30, 2.7, 3.1], [32, 3.1, 3.3], [35, 2.9, 3.1], [39, 2.6, 2.8], [43, 2.5, 2.7], [47, 2.2, 2.4], [48, 2.35, 2.5], [49, 2.6, 2.7], [50, 2.9, 2.9], [52, 3, 3], [53, 2.7, 2.8], [54, 1.9, 2.1]],
  kaki: [[50, 3.9, 4.9], [55, 3.8, 4.6], [60, 3.4, 4.1], [62, 3.2, 3.9], [64, 3, 3.6], [67, 2.9, 3.5], [70, 2.7, 3.2], [73, 2.35, 2.8], [75, 2.35, 2.8]],
};

/** cat kulit: huruf di satu titik permukaan. `t` = derajat dari depan (0) ke belakang (180), sama kiri dan kanan. */
function cat({ bagian, r, t, luar }: Titik): string {
  const di = (a: number, b: number) => t >= a && t < b, x = ((180 - t) / 180) * Math.PI * 7; // x = piksel dari garis punggung
  if (bagian === "kepala") {
    if (r === 23) return t < 66 ? "R" : t < 92 ? "r" : "S";
    if (t < (r < 18 ? 112 : 104)) return t > [180, 100, 92, 84, 74][Math.max(0, r - 18)] ? "S" : "s"; // bawah rahang
    return r === 22 && t < 160 ? "r" : t > (r < 14 ? 0 : [135, 135, 140, 152][r - 14] ?? 180) ? "s" : "S"; // teduh di belakang telinga dan tengkuk
  }
  if (bagian === "badan" || bagian === "pinggul") {
    // celana dalam: karet di 44, kaki celana naik ke samping
    if (r === 44) return di(58, 125) ? "t" : "p";
    if (r === 45) return di(60, 120) ? "t" : "T";
    if (r === 46) return di(62, 118) ? "d" : "T";
    if (r === 47) return t < 44 || t >= 118 ? "T" : t < 50 || t >= 108 ? "d" : "S";
    if (r === 48) return t < 32 || t >= 130 ? "T" : t < 38 || t >= 122 ? "d" : t < 60 ? "S" : "s";
    if (r === 49) return t < 22 || t >= 135 ? "t" : t < 28 || t >= 128 ? "r" : "s";
    if (r === 50) return t < 14 || t >= 142 ? "t" : "S";
    if (r > 50) return r > 51 ? "S" : t < 90 ? "d" : "r";
    if (r <= 25) return t < 95 ? "r" : r === 25 && x < 2 ? "s" : "S"; // leher di bawah dagu
    if (r <= 27) return t < 50 || di(110, 150) ? "S" : "s";
    if (r === 28) return di(18, 34) ? "S" : "s"; // tulang selangka
    if ((r === 34 && di(55, 75)) || (r === 35 && di(36, 72)) || (r === 41 && t < 5)) return "S"; // bawah dada, pusar
    if (r >= 33 && r <= 43 && di(95, 128)) return "S"; // sisi badan di balik lengan
    if ((r === 32 || r === 33) && x >= 1.7 && x < 2.7) return "S"; // tulang belikat
    if (r === 34 && x >= 1.7 && x < 3.7) return "S";
    return r >= 35 && r <= 42 && x < 0.5 ? "S" : "s"; // garis punggung
  }
  if (bagian === "lengan") {
    if ((r === 50 || r === 51) && (luar ? di(52, 72) : di(26, 46))) return "g"; // lekuk jempol, terlihat dari depan dan dari samping
    return r >= 53 || (r >= 33 && r < 48 && !luar && di(55, 125)) || ((r === 39 || r === 40) && t > 155) ? "S" : "s"; // ujung jari, sisi dalam, siku
  }
  // kaki
  if (r === 50 && (t > 100 || (!luar && t > 50))) return "t";
  if (r === 51 && !luar && t > 110) return "r";
  if (r === 81) return "R";
  if (r === 80 || (r === 79 && t < 50 && Math.floor(t / 9) % 2 === 1)) return "S"; // sela jari
  if (r >= 75) return "s";
  if ((r === 63 || r === 64) && t < 25) return "r"; // tempurung lutut
  if (r >= 63 && t < (luar ? 72 : 62)) return "S";
  if (r >= 72 && t > 110) return "S";
  return (r >= 52 && r <= 61 && !luar && di(48, 115)) || (r === 62 && t > 140) ? "S" : "s";
}

/** raut kepala polos, dari lembar badan dasar: mata lima baris dengan iris dua tingkat, alis satu garis, mulut dua baris di atas dagu. */
const mata: Art = [
  [12, 14, "Sggg"], [12, 22, "Sggs"],
  [14, 14, "kkkk"], [14, 22, "kkkk"],
  [15, 14, "kwkx"], [15, 22, "xkwk"],
  [16, 14, "swkx"], [16, 22, "xkws"],
  [17, 14, "swix"], [17, 22, "wiws"],
  [18, 14, "swIx"], [18, 22, "wIws"],
  [20, 19, "MM"],
];
const wajah: Karakter["wajah"] = {
  mataDekat: [14, 18, 14, 17], alisDekat: [12, 12, 14, 17], mataJauh: [14, 18, 22, 25], alisJauh: [12, 12, 22, 25], mulut: [20, 20, 19, 20],
  jarakMata: 4.4, depanMata: 9.6,
  rautMata: {
    buka: [],
    tutup: [[14, 14, "ssss"], [14, 22, "ssss"], [15, 14, "ssss"], [15, 22, "ssss"], [16, 14, "ssss"], [16, 22, "ssss"], [17, 14, "kkkk"], [17, 22, "kkks"], [18, 14, "sSSs"], [18, 22, "SSss"]],
    tajam: [[12, 14, "ggss"], [13, 14, "ssgg"], [12, 22, "ssgg"], [13, 22, "ggss"]],
    senang: [[14, 14, "ssss"], [14, 22, "ssss"], [15, 14, "skks"], [15, 22, "skks"], [16, 14, "kssk"], [16, 22, "kssk"], [17, 14, "ssss"], [17, 22, "ssss"], [18, 14, "ssss"], [18, 22, "ssss"], [19, 13, "SS"], [19, 24, "S"]],
    sedih: [[12, 14, "ssgg"], [13, 14, "ggss"], [12, 22, "ggss"], [13, 22, "ssgg"], [14, 14, "ssss"], [14, 22, "ssss"], [15, 14, "kkkk"], [15, 22, "kkks"], [16, 14, "swkx"], [16, 22, "xkws"]],
  },
  rautMulut: [[], [[20, 19, "oo"], [21, 19, "rr"]], [[19, 18, "RwwR"], [20, 18, "RooR"], [21, 19, "RR"]]],
  sempit: {
    buka: [[12, 0, "g"], [14, 0, "k"], [15, 0, "k"], [16, 0, "k"], [17, 0, "i"], [18, 0, "I"]],
    tajam: [[13, 0, "g"], [14, 0, "k"], [15, 0, "k"], [16, 0, "k"], [17, 0, "i"], [18, 0, "I"]],
    tutup: [[12, 0, "g"], [17, 0, "k"]], senang: [[12, 0, "g"], [16, 0, "k"]], sedih: [[13, 0, "g"], [15, 0, "k"], [16, 0, "k"], [17, 0, "i"], [18, 0, "I"]],
  },
};

/** versi polos dari tokoh mana pun yang sudah punya badan 3D. */
export function polosDari(k: Karakter, nama = "Polos"): Karakter {
  return {
    ...k, nama,
    warna: { ...k.warna, k: "#14122a", w: "#fff8f0", x: "#d8d2bf", s: "#fddab3", S: "#f0a894", r: "#d48482", g: "#a7576a", R: "#80345f", T: "#e9daba", t: "#c9a68e", d: "#a07c73", e: "#8a5a5c", D: "#7b375b", i: "#1e5780" },
    warnaBagian: undefined,
    tambahan: {
      p: { warna: "#c68d7e", tepi: "R", teduh: "r", terang: "S" }, // bayangan di atas karet celana
      I: { warna: "#5a87b0", tepi: "R" }, // iris bawah yang kena cahaya
      M: { warna: "#dd9488", tepi: "R" }, // bibir
    },
    sudut: { badan: k.sudut.badan, kepala: k.sudut.badan }, // di lembar badan dasar kepala menghadap searah badan
    gambar: { ...k.gambar, kepala: [...k.gambar.kepala.filter(([r]) => r >= ukuran.kepala[0][0]), ...mata] },
    wajah,
    telinga: {
      serong: [[13, 1, "gg"], [14, 0, "gssS"], [15, 0, "ssrS"], [16, 0, "sssr"], [17, 0, "sssr"], [18, 0, ".sS"]],
      samping: [[13, 0, ".rgg"], [14, 0, "gsss"], [15, 0, "gsrr"], [16, 0, "gssr"], [17, 0, "gSsr"], [18, 0, ".gs."], [19, 0, "..g."]],
    },
    sudutTelinga: 76, geserTelinga: 32,
    // hidung satu piksel, pipi tetap penuh sampai mulut lalu membulat ke dagu
    profil: { 17: [0.2, 0, 0], 18: [1, 0.2, 0], 19: [0.8, 0.4, 0], 20: [0, 0.8, 0], 21: [0, 0.7, 0], 22: [0, 0.5, 0] },
    hidung: [18, 19],
    ayun: { baju: [3, 1, 0], rambut: [3, 1, 0], celana: [3, 1, 0] }, // tidak ada kain atau rambut yang berayun
    kulit: { ukuran, telapak: 0.6, cat },
  };
}
