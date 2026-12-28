/** Nyi Kenanga. Pose serong dari konsep, satu huruf per piksel.
 * Sanggul, jamang, dan anting mengikuti kepala. Sampur melintasi lengan bawah dan masuk ke kedua telapak.
 */
import type { Art, Karakter, Tempelan } from "../templat";
import { kepalaCewe } from "./cewe";
import { damar } from "./damar";

// Tiap kolom berjarak satu piksel dari tengah belakang ke sisi jarik.
// Pisahkan motif dari gelap-terang agar ceplok tetap utuh melintasi lipatan.
const ceplok = ["0202", "2320", "0202", "2023"];
const nada = ["eedn", "ednN", "dNNt", "dntT", "nNtT"];
const lipatan = [
  // Di bawah sabuk, kemudian lekuk di bawah sampur.
  [47, "1111111111111111111111"],
  [51, "1111000111111000111111"],
  [52, "1111001122221101111111"],
  [54, "0111111223332101122211"],
  // Punggung, sisi pinggul, dan bagian yang menonjol di lutut.
  [56, "1122211233332111222211"],
  [58, "1233211234432112232211"],
  [60, "1233211234432112333211"],
  [62, "1233211233321112333211"],
  [64, "1223211233321122332111"],
  [66, "1223211223321122322111"],
  // Kerutan mengecil dan masuk ke bayangan di kelim.
  [68, "1222111223211122222111"],
  [71, "1122111222211122221111"],
  [73, "1111111112211111111111"],
  [74, "0000000000000000000000"],
] as const;
const lilitan: Record<number, string> = {};
const kaki: Art = [];
for (let r = 47; r <= 74; r++) {
  const [, bidang] = lipatan.findLast(([awal]) => r >= awal)!;
  const motif = ceplok[(r + 2) % 4];
  const pita = Array.from(bidang, (nilai, x) => nada[Number(nilai)][Number(motif[x % 4])]).join("");
  if (r >= 51) lilitan[r] = pita;
  // Warna di bawah kain harus sama ketika salah satu lutut mendorong jarik.
  const lebar = r < 57 ? 7 : r < 66 ? 6 : 5;
  kaki.push([r, 16 - lebar, "D" + pita.slice(1, lebar)], [r, r < 57 ? 16 : 17, pita.slice(8, 7 + lebar) + "D"]);
}
kaki.push(
  [75,10,"DndttD.DttddD"],
  [76,10,"Dddnde.DeeddD"],
  [77,11,"RrSSgR.POrSqP"],
  [78,10,"PqssYP.PbNOOOYP"],
  [79,10,"PONTYP.kbbOYAAYP"],
  [80,10,"PbYAAOP..PPPPPPP"],
  [81,10,"PPPPPPP"],
);

const gelung: Tempelan[] = [
  // Sanggul atas dan ikatan emas yang melingkar, lalu ukel kecil di tengkuk.
  { tulang:"kepala", rambut:true, huruf:"H", ruas:[[-4.15,5.32,-8.25,5.6]], skala:[1.04,1,1.04] },
  { tulang:"kepala", rambut:true, huruf:"h", ruas:[[-6.11,4.81,-8.35,4.25]], skala:[1.06,1,1.18] },
  { tulang:"kepala", rambut:true, huruf:"Y", garis:false, ruas:[
    [-8.2,9.7,-5.4,.7],[-9.7,7.5,-8.4,.84],[-9.4,5,-11.5,.8],[-7.1,3.85,-13.1,.8],
    [-3,2.72,-13.1,.85],[-1,2.75,-9.2,.86],[-2.9,2.25,-4.9,.79],[-5,3.2,-3.23,.8],[-7.95,5.61,-4.17,.82],[-9.3,7.39,-5.15,.78],[-8.2,9.7,-5.4,.7]
  ] },
  { tulang:"kepala", rambut:true, huruf:"H", ruas:[[-4.8,19.3,-7.55,4.4],[-1.1,20.5,-8.5,4.15]], skala:[1,.94,1] },
  { tulang:"kepala", rambut:true, huruf:"h", ruas:[[-7,17.3,-7.9,1.7],[-7.1,20.3,-8.2,2.05],[-4.7,22.6,-8.6,1.57]], garis:false },
  // Mahkota bertingkat. Rangka emas mengapit satu mata batu hijau.
  { tulang:"kepala", huruf:"O", ruas:[[0,6.7,9.2,2],[0,3.05,7.95,.65]], skala:[1,.92,.68], garis:false },
  { tulang:"kepala", huruf:"Y", ruas:[[0,5.1,9.86,1.65]], skala:[1,1.35,.51], garis:false },
  { tulang:"kepala", huruf:"J", ruas:[[0,5.03,10.58,.93]], skala:[.94,1.45,.68], garis:false },
  { tulang:"kepala", kembar:true, huruf:"Y", ruas:[[-4,6.68,8.9,1.37],[-3.82,4.6,7.25,.53]], garis:false },
  // Anting berujung tetes, sisi jauh hanya mengintip di balik pipi.
  { tulang:"kepala", kembar:true, huruf:"Y", ruas:[[-6.25,17.8,1,1.28],[-8.2,18.3,1.15,1.05],[-8.17,21.25,1.15,.8]], garis:false },
  { tulang:"kepala", kembar:true, huruf:"A", ruas:[[-8.17,21.4,1.15,1.16]], skala:[1,1.3,.85], garis:false },
];
const sisi = (s: string) => s.padEnd(32, ".");

const busana: Karakter = {
  ...damar,
  nama: "Nyi Kenanga",
  warna: {
    ...damar.warna,
    k:"#251924", h:"#4e3738", j:"#795248",
    N:"#955b37", n:"#7c462d", m:"#4d2a27", z:"#eac279",
    w:"#ffe6a1", x:"#e7b96b", v:"#be8845", u:"#5d3027",
    T:"#d99b57", t:"#b57443", d:"#633629", e:"#4d2625", D:"#42222a",
    b:"#77412e", q:"#d59650", P:"#552c29",
  },
  warnaBagian: {
    badan:{ k:"#492329", D:"#48242a" },
    kaki:{ P:"#753b41", D:"#48242a", k:"#43212a" },
  },
  tambahan: {
    H:{ warna:"#392729", tepi:"k", teduh:"K", terang:"h" },
    K:{ warna:"#29191f", tepi:"k", terang:"H" },
    A:{ warna:"#ffefac", tepi:"B", teduh:"Y" },
    Y:{ warna:"#f1ca72", tepi:"B", teduh:"O", terang:"A" },
    O:{ warna:"#cc924b", tepi:"B", teduh:"B", terang:"Y" },
    B:{ warna:"#8c5031", tepi:"k", teduh:"m", terang:"O" },
    J:{ warna:"#258f85", tepi:"B", teduh:"J", terang:"A" },
    // Sampur sutra, dari kilau lipatan sampai tepi baliknya.
    L:{ warna:"#ffd3ad", tepi:"P", teduh:"M" },
    M:{ warna:"#f5a589", tepi:"P", teduh:"C", terang:"L" },
    C:{ warna:"#dc7669", tepi:"P", teduh:"F", terang:"M" },
    F:{ warna:"#ad5052", tepi:"P", teduh:"P", terang:"C" },
  },
  sudut:{ badan:26, kepala:12 },
  gambar: {
    // Kulit pada selubung ini dibuang kepalaCewe. Hanya poni, rambut, dan jamang yang tersisa.
    kepala: [
      [3,13,"kkkkkkk"],
      [4,11,"kkhHHBOYBkk"],
      [5,10,"khHHBOYAJYOkk"],
      [6,9,"kHhBOAYOYOYYOBk"],
      [7,8,"kHhBOYYOYOOOYOOBk"],
      [8,7,"kHBOBBKHHhhHHHKBBk"],
      [9,7,"kBOBKhhjjhHhhHhhHKk"],
      [10,6,"kHHKhhjjhHKHHHHHKhHk"],
      [11,6,"kHKhjhHKssSSsssSHhHk"],
      [12,6,"khhjhHKsssssssssHKHk"],
      [13,6,"kHhhHKsssssssssssKHk"],
      [14,6,"kHHHKssssssssssssKHk"],
      [15,6,"kHHKsssssssssssssKKk"],
      [16,6,"kHHKsssssssssssssKKk"],
      [17,6,"kHHKssssssssssssKKk"],
      [18,6,"khHKssssssssssssKKk"],
      [19,6,"kHhKssssssssssssKk"],
      [20,7,"kHHKsssssssssssKk"],
      [21,8,"khHKssssssssssKk"],
      [22,9,"kHHKssssssssKKk"],
      [23,10,"kKKssssssKKk"],
      [24,12,"_________"],
    ],
    badan: [
      [23,13,"RrgggrR"],
      [24,13,"RrrgggR"],
      [25,13,"RSrrrgR"],
      [26,12,"rssSSrgR"],
      [27,10,"rsSYSssSSrOYr"],
      [28,9,"rssssSssssSsssS"],
      [29,8,"ssssssSSsSSsssssS"],
      [30,8,"ssssssssSSSsssssS"],
      [31,8,"sssssssssOsssssSS"],
      [32,8,"sssrnnmmOYOnmnSSr"],
      [33,9,"rSmTOYYYBYAYOOmS"],
      [34,10,"knTNtNNYOTTONnk"],
      [35,10,"knNtNtnTOYtNNnk"],
      [36,10,"kmNNtNnBdNNtNmk"],
      [37,10,"kmmddddddnndmmk"],
      [38,11,"kmddNtneNnnmk"],
      [39,11,"kmdnNtNNTNdmk"],
      [40,11,"knNtnNtnNNdmk"],
      [41,10,"kmBOYYOAAOONmk"],
      [42,10,"kBOYOBnNnTYOTBk"],
      [43,10,"kAYOBtttnBOTNmk"],
      [44,10,"kYOndtTtdmmnnmk"],
      [45,10,"kddnmddmnNnnndk"],
      [46,10,"kmNndnmTnTtNNmk"],
      [47,10,"knTNNtmNnTOtNmk"],
      [48,10,"kmTOtNNtBnYONTk"],
      [49,10,"kmmnOYOBmnmTmdk"],
      [50,10,"DmnnmmemdnnmdmD"],
      [51,10,"DntndtndetnNnmD"],
      [52,9,"DdNtdtdtneTetdnD"],
      [53,9,"DdddTdtdTeOddTtD"],
      [54,9,"DnttddtNNeTdNNnD"],
      [55,9,"DddttTdTdeYdtddD"],
      [56,9,"DnNdtdtndeOddTtD"],
      [57,9,"DndtdTtdteOdtdtD"],
      [58,9,"DendNTdtdeOddtdD"],
      [59,9,"DeedTdtdteYdTdeD"],
      [60,9,"DndtdtdTtdOdntD"],
      [61,9,"DnedtdTdtdOdtdD"],
      [62,9,"DnddNTdTddYdntD"],
      [63,9,"DndnTdtnndOdnND"],
      [64,9,"DndTdtdtdtOdteD"],
      [65,9,"DnddtdtneTdtdnD"],
      [66,9,"DnNtddtdeOdtneD"],
      [67,9,"DnddnTnneOddnmD"],
      [68,9,"DnedtdtNeTdtdmD"],
      [69,9,"DndtnTtdeOddNmD"],
      [70,9,"DnNndtdteOndtD"],
      [71,9,"DndnTdtdeYdTdD"],
      [72,9,"DdNtdttdeOndND"],
      [73,9,"DnedttntdYdTdD"],
      [74,9,"DdtdtdtddOddND"],
    ],
    lenganDekat: [
      [28,8,"Sssss"], [29,7,"Ssssss"], [30,7,"SssssS"],
      [31,7,"rssssS"], [32,7,"rssss"], [33,7,"SssSs"],
      [34,6,"OYAYO"], [35,6,"OYYOB"], [36,6,"RsssS"],
      [37,6,"RsssR"], [38,5,"RsssSR"], [39,5,"RsssSR"],
      [40,5,"RSSssR"], [41,5,"RrSsSR"], [42,5,"RrsSsR"],
      [43,5,"RSSsSR"], [44,5,"RsssSR"], [45,5,"RsssSR"],
      [46,5,"BYAYOB"], [47,5,"BAYYOB"], [48,5,"BOYOB"],
      [49,5,"RSssR"], [50,5,"RsssSR"], [51,5,"RSssSR"],
      [52,5,"RssSrR"], [53,6,"RsSR"], [54,6,"RrgR"],
    ],
    lenganJauh: [
      [28,22,"ssS"], [29,22,"ssSr"], [30,22,"sssS"],
      [31,22,"sssS"], [32,22,"ssSr"], [33,22,"ssSr"],
      [34,22,"OYAO"], [35,22,"BYOB"], [36,23,"rSsR"],
      [37,23,"rsSR"], [38,23,"rSsR"], [39,23,"rsSR"],
      [40,23,"rSsSR"], [41,23,"RrsSR"], [42,24,"RSSsR"],
      [43,24,"RrSsR"], [44,24,"RrSsR"], [45,24,"RrSsR"],
      [46,24,"BOYAOB"], [47,24,"BnOYOB"], [48,25,"BBOOB"],
      [49,25,"RSssR"], [50,25,"RsssSR"], [51,25,"RSssrR"],
      [52,25,"RrSCMR"], [53,25,"RrSrR"], [54,26,"RrgR"],
    ],
    kaki,
  },
  tertutup:{ badan:[[23,13,"RrgggrR"]], kaki:[] },
  belahKaki:16,
  ujungLengan:48,
  telinga:undefined,
  dahi:10,
  geserTelinga:42,
  sisi:{
    10:sisi("hhKHhjhHK"), 11:sisi("SSSSKhjhhK"),
    12:sisi("ssssssssKHhK"), 13:sisi("sssssssssssK"),
    14:sisi("ssssssssssK"), 15:sisi("sssssssssssK"),
    16:sisi("sssssssssssK"), 17:sisi("sssssssssssK"),
    18:sisi("sssssssssssK"), 19:sisi("sssssssssssK"),
    20:sisi("sssssssssssK"), 21:sisi("sssssssssssK"),
    22:sisi("sssssssssrr_K"), 23:sisi("RRRRRRRRR___K"),
  },
  rambut(r, x) {
    if (r >= 24) return "_";
    const u = Math.floor(Math.abs(x) + (r <= 9 ? r : -r) * .85);
    const helai = ((u % 7) + 7) % 7;
    if (r === 8 && Math.abs(x) > 16) return "O";
    return r > 19 ? "K" : (r < 15 ? "KHhhjhH" : "KKHhhHH")[helai];
  },
  profil:{},
  tebal:{
    kepala:[[3,4,5],[4,6.3,7.6],[6,9,10],[8,10.4,11.2],[10,10.5,11.35],[12,10,11.2],[15,9.3,10.9],[19,7,10],[22,5,8.6],[24,3,6.4]],
    badan:[[23,3.2,4.1],[26,3.7,4.3],[28,4.85,5.4],[31,5.6,6.2],[34,6.45,6.3],[37,5.95,5.8],[40,4.85,5.3],[43,5.35,5.95],[48,6,6.75],[53,6.35,7.15],[58,6.2,6.85],[64,5.95,6.6],[70,5.45,6.2],[74,5.8,6.6]],
    pinggul:[[47,4.8,5.7],[50,5.2,6.1],[56,5.5,6.4]],
  },
  punggung:{
    dasar:"n", lilit:27,
    pita:{
      23:"g",24:"r",25:"rSS",26:"rSSS",
      27:"YOOYYOsss",28:"ssSSsssss",29:"Ssssssssss",30:"sssssssss",31:"ssssssss",
      32:"mndnmnnn",33:"YOTOTOTO",34:"NntnNtNt",35:"ntNntNtN",36:"dNnnnNnt",
      37:"dndddndd",38:"dtnn",39:"ntNd",40:"dnnn",41:"YOTTOO",42:"BYYOOT",
      43:"YOBOOB",44:"Bntntn",45:"dmm",46:"ntTntNt",47:"NtTNTnt",48:"nntNtTN",
      49:"dndntTt",50:"ndmdnt",...lilitan,
    },
  },
  celana:{ dasar:"d", pita:lilitan },
  sepatu:{ dasar:"b", pita:{76:"d",77:"r",78:"q",79:"O",80:"b",81:"P"}, panjang:[1.25,2.4,3.4,4.5,4.9,4.9], lebar:[2.05,2.33,2.65,2.8,2.88,2.79], buka:24 },
  genggam:{
    geser:[5.42,6.72,5.66],
    // Lipatan merah muda muncul di sela ibu jari dan jari yang menggenggam.
    pola:["RBYYAAYOBg","RYAsssssrB","RYsSsssrCB","ROSCMssSgB","RgrCMrgggR"],
  },
  idleKhas: [
    // Tangan kiri masuk dulu ke bawah dada. Tangan kanan menyusul
    // dari pinggang sambil membuka jari dekat tulang selangka.
    { t:3.2 },
    { t:3.58, toleh:-1, angguk:1, geser:-.15, hl:[.25,.6,.8], wl:4 },
    { t:4.04, toleh:-3, teleng:1, angguk:2, putar:1.5, miring:1, geser:-.6, hl:[-.7,4.6,5.1], wl:9, hr:[-.9,.8,.9], wr:-3 },
    { t:4.48, toleh:-5, teleng:2, angguk:3, putar:2, miring:1, geser:-.65, hl:[-4.1,9.7,8.7], wl:13, hr:[-1,3.4,1.5], wr:-9, lentik:.3 },
    { t:4.94, toleh:-5, teleng:3, angguk:6, putar:1, geser:-.45, hl:[-5.9,11.7,8.5], hr:[.4,6,1.6], wr:-10, lentik:.9 },
    // Kepalanya menyusul, berhenti sebentar sesudah kedua tangan diam.
    { t:5.23, toleh:-4, teleng:3.5, angguk:9, condong:1.2, y:-.35, hl:[-6.15,11.5,8.3], hr:[.9,6.3,1.5], lentik:1, mata:"tutup" },
    { t:5.62, toleh:-3, teleng:3, angguk:10.5, condong:1.6, y:-.6, hl:[-6.3,11.2,8.1], hr:[1,6.1,1.4], lentik:1, mata:"tutup" },
    { t:5.95, toleh:-2, teleng:2, angguk:7, condong:1, y:-.4, hl:[-6,10.8,8.2], hr:[.6,5.4,1.5], lentik:.92 },
    { t:6.38, toleh:1, teleng:1, angguk:3, geser:.25, hl:[-3.6,7.8,7.1], wl:9, hr:[-.5,2.1,1.4], wr:-7, lentik:.38 },
    { t:6.83, angguk:1, hl:[-.4,1.6,2.7], wl:5, hr:[-.2,.2,.2] },
    { t:7.2 },
  ],
  tempel:[
    ...gelung,
    { tulang:"dada", huruf:"Y", kembar:true, ruas:[[-4.6,26.9,1,.59],[-2.1,29,1,.64],[-.1,30,1,.72]], lekat:{jarak:.38}, garis:false },
    { tulang:"dada", huruf:"A", ruas:[[0,30.6,1,1.04]], skala:[.97,1.23,.52], lekat:{jarak:.83}, garis:false },
  ],
  sampur:{ panjang:114, lebar:7, warna:"CMCLMCFMCMLCF", kelim:"OYAYYOMOYOYYO" },
  jarik:true,
  ayun:{ baju:[2.95,.46,1.35], rambut:[4,.56,.5], celana:[2.85,.42,1.9] },
};

export const kenanga: Karakter = {
  ...busana,
  ...kepalaCewe(busana, { bulu:"#3c2028", iris:"#71453a", irisTerang:"#af7760" }),
};
