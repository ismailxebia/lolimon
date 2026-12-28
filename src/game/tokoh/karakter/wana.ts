/** Ki Wana. Wujud manusia mengikuti kepala dan sendi Damar. */
import type { Art, Karakter } from "../templat";
import { damar } from "./damar";
import { adeganWana, sikapWana } from "./gerakWana";
import { bahanWana, hiasWana, punggung, tasWana, SANDARAN_TAS } from "./hiasWana";

const kepala: Art = [
  [2,13,"kkkkkkkk"],
  [3,11,"khhhjjjhHHkk"],
  [4,10,"kHhhjjJJhHhhhk"],
  [5,9,"khjjhHhhjJjhHJhk"],
  [6,8,"khhHHkkHHhhjjHhhk"],
  [7,7,"khHhhjjjhHHkHhjjhk"],
  [8,7,"kHjJhHhhjjjhHkHhhjk"],
  [9,7,"khhHHhjjjJJhhHHkhhk"],
  [10,7,"kHhhjjjhHkkkrSrrkhk"],
  [11,7,"khjjhhHkrsSSssssSkk"],
  [12,7,"kHhhkCrrsssssssssSk"],
  [13,7,"kHkCCsSSsssssssssSk"],
  ...damar.gambar.kepala.filter(([r]) => r >= 14),
  // Cap alis, kantung mata, kumis dan bibir berada di atas muka Damar.
  [13,14,"CCC"], [13,21,"CCC"], [14,13,"rSSS"], [14,20,"rSSS"],
  [19,13,"SSS"], [19,21,"SS"], [20,16,"ECCCCE"],[21,16,"CSrrSC"], [22,16,"ECssCE"],
];
const badan: Art = [
  [23,13,"rrrrrrrR"], [24,12,"kmxSrrrRmk"], [25,10,"knNmxsSrrRmnk"],
  [26,8,"knNNzmxSrsrRumnk"], [27,7,"kNNNzzmxSrrguxnNnk"],
  [28,6,"kNNNNNzmwSrruxxmNnnk"], [29,6,"kNNNNNzmwwxuvwxmNNnk"],
  [30,6,"kNNNNNNmwwxuwwxmNNnk"], [31,7,"knNNNNmwxxvwwxmNNk"],
  [32,7,"knNNNNmwwxvwwxmNNk"], [33,7,"knNNNNmwxvwwwxmNnk"],
  [34,7,"knNNNNmwvwwwwxmNnk"], [35,7,"knNNNNmvwwwwwxmNnk"],
  [36,7,"knNNNNmwwwwwxxmNnk"], [37,7,"knNNNNmwwwwwxvmNnk"],
  [38,7,"knNNNNmwwwwxxvmNnk"], [39,7,"knNNNNmxwwxxvvmNnk"],
  [40,7,"knNNNnmxxxvvvumNnk"], [41,7,"knnNNnmuuuuuuumNnk"],
  [42,7,"knnNNnmmnnnmmmkNnk"], [43,7,"knnNNnknNNnnnmkNnk"],
  [44,7,"knnNNnkmnnmnnmkNnk"], [45,7,"knnNNnmkkkkkkkmNnk"],
  [46,7,"knnNNzmNnNnnnmmNnk"], [47,7,"knnNNzmNnNnNnmmNnk"],
  [48,7,"knnNNzmNnNnNnmmNnk"], [49,6,"knnnNNzmNnNnNnnmNnnk"],
  [50,6,"knnnNNzmNnNnNnnmNnnk"], [51,6,"knnnNNzmNnNnNnnmNnnk"],
  [52,6,"knnnNNzmNnNnNnmmNnnk"], [53,6,"knnnNNzmnnmnmnmmNnnk"],
  [54,6,"knnnNNzmkkkkkkkmNnnk"],
];
const mantel: Art = [
  [55,6,"knnNNNzk_______kNnnk"], [56,6,"knnNNNzk_______kNnnk"],
  [57,6,"knnNNNzk_______kNnnk"], [58,6,"knnNNNzk_______kNnnk"],
  [59,5,"knnnNNNzk_______kNnnnk"], [60,5,"knnnNNNzk_______kNnnnk"],
  [61,5,"knnnNNNzk_______kNnnnk"], [62,5,"knmnNNNzk_______kNnnmk"],
  [63,5,"kmnnNNNzk_______kNnmmk"], [64,5,"kkmnNNNnk_______kmmkkk"],
  [65,6,"kkkkkkkk_______kkkkk"],
];
const lengan: Art = [
  [28,7,"kNNN"], [29,6,"kNNNNN"], [30,5,"kNNNNNN"], [31,5,"kNNNNNNn"],
  [32,4,"kNNNNNNn"], [33,4,"kNNNNNnn"], [34,4,"kNNNNNnm"], [35,4,"kNNNNNnm"],
  [36,3,"kNNNNNNnm"], [37,3,"kNNNNNnnm"], [38,3,"kNNNNNnnm"], [39,3,"kNnnnnnmm"],
  [40,3,"knNNNNnnk"], [41,3,"kNNNNNnnk"], [42,3,"kNNNNNnnk"], [43,3,"kNNNNNnnk"],
  [44,3,"knNNNNnnk"], [45,3,"knNNNNnnk"], [46,3,"knzzNNnnk"], [47,3,"kmnnnnmmk"],
  [48,3,"kmmnnnmmk"], [49,4,"RSsssR"], [50,4,"RSssssR"], [51,4,"RSsssSr"],
  [52,4,"RssSsSr"], [53,4,"RrsrsR"], [54,5,"RgrrR"],
];
const lenganJauh: Art = lengan.map(([r,c,s]) =>
  [r,33-c-s.length,[...s].reverse().join("").replaceAll("N","n").replaceAll("z","N")]);

function celana(): Art {
  const kaki: Art = [];
  for (let r = 47; r <= 74; r++) {
    if (r < 56) kaki.push([r,8, r < 51 ? "DttTTTTtttddtttD" : "DtTTTTtddettttdD"]);
    else if (r <= 71) {
      kaki.push([r, 7, r < 62 ? "DtTTTTtdD.DddTTttD" : r === 71 ? "DddttdddD.DdddddDD" : "DtTTTttdD.DdttttdD"]);
    } else kaki.push([r, r===72 ? 7 : 8, r === 72 ? "DDDDDDDDD.DDDDDDDD" : "RSssSR....RSssrR"]);
  }
  return [...kaki, [75,8,"RSssSR....RSssrR"], [76,8,"RsssSR....RSsssSbbR"],
    [77,7,"PbbbsSP..PbbrrsssssR"], [78,7,"PbbbbSP...PbbbbbrrSP"], [79,6,"RsssrSSP...PPPPPPPPP"],
    [80,6,"RrsSrsSP....PPPPPPP"], [81,6,"PPPPPPPP"]];
}

const sisi = (s: string) => s.padEnd(32, ".");
export const wana: Karakter = {
  ...damar, nama: "Ki Wana", bayangLipatan:true, tongkat: 39.5, ruangSamping: 14,
  warna: {
    k:"#2e2025", h:"#915b3b", j:"#c48951", N:"#906448", n:"#674235", m:"#462a29", z:"#b78056",
    w:"#ffefd4", x:"#dac7b0", v:"#ae9384", u:"#2a2027",
    s:"#f0ae7d", S:"#d58b61", r:"#ad6549", g:"#824737", R:"#532c2d",
    T:"#554850", t:"#423944", d:"#342b36", e:"#2c222c", D:"#211923",
    b:"#78432d", q:"#54322d", P:"#2b1b21", i:"#694133", o:"#8c473d",
  },
  warnaBagian: {
    kepala: {m:"#644237",b:"#c6b39e",t:"#ad6549",d:"#824737"},
    kaki: {i:"#055743",v:"#99ffca"},
    badan: {w:"#48434b", x:"#35313c", v:"#292532", u:"#211d26"},
  },
  tambahan: bahanWana,
  gambar: { kepala, badan:[...badan,...mantel], lenganDekat:lengan, lenganJauh, kaki:celana() },
  tertutup: { badan:[[23,13,"rrrrrrrr"]] }, belahKaki: 16,
  wajah: { ...damar.wajah, alisDekat:[13,14,13,16], alisJauh:[13,14,20,23], mulut:[20,22,16,21], rautMulut:[[],
    [[20,17,"CCCC"],[21,16,"EssosE"]], [[20,17,"CCCC"],[21,16,"ERwwRE"],[22,17,"RooR"]]] },
  hidung: [18,19], garisMuka: {15:0,16:0,17:0,18:1,19:0,20:-1,21:-1,22:-2},
  sisi: { ...damar.sisi, 9:sisi(""), 10:sisi("rrkrHHhjjhh"), 11:sisi("sssssrrkHHhhjj"),
    12:sisi("sssssssssSkkHhhH"),13:sisi("sssssssssssSECCkkH"),14:sisi("ssssssssssssSECCEE"),
    15:sisi("ssssssssssssssECCSSCE"), 16:sisi("ssssssssssssssSESssSEE"), 17:sisi("ssssssssssssssCSSssSEE") },
  rambut: (r,x) => {
    if (r >= 15) return r > 20 ? "E" : "C";
    const v = Math.floor(r + Math.abs(x)*.39);
    return ["h","H","h","j","h"][v%5];
  },
  tebal: { ...damar.tebal,
    badan: [[23,3,4],[25,4,5],[28,5.9,7.3],[33,6.5,7.7],[41,6.9,7.8],[47,7,7.7],[56,7.5,8],[65,7.9,8.6]] },
  punggung: { dasar:"N", lilit:28, pita: punggung(false) },
  celana:{dasar:"t",pita:{70:"d",71:"d",72:"D",73:"r",74:"S",75:"s"}},
  sepatu:{ dasar:"s", pita:{76:"S",77:"b",78:"b",79:"s",80:"q",81:"P"},
    panjang:[1,2.3,4.2,5.1,5,4.6], lebar:[2.1,2.6,2.7,2.9,3,2.6], buka:32 },
  ujungLengan:48,
  sandaran: SANDARAN_TAS,
  gerak:{ win:"wibawa" }, adegan:adeganWana, sikap:sikapWana(false),
  idleKhas: [
    { t:3.1 }, { t:3.65, toleh:7, angguk:-6, teleng:2 },
    { t:4.33, toleh:14, angguk:-11, teleng:4 },
    { t:4.87, toleh:16, angguk:-7, y:-.7 },
    { t:5.36, toleh:9, angguk:3, y:-1.1, mata:"tutup" },
    { t:5.87, toleh:4, angguk:6, condong:1.5, y:-.8, mata:"tutup" }, { t:6.65 },
  ],
  ayun:{baju:[2.9,.48,1.7],rambut:[4.5,.48,1.2]},
  tempel:[...tasWana(false),...hiasWana(false)],
};
