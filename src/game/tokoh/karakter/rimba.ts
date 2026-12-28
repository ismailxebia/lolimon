/** Penjaga Rimba adalah makhluk pohon. Tengkorak, raut, bahu, telapak
 * dan kakinya dicetak sendiri. Hanya busana dan benda milik Ki Wana
 * yang dipakai kembali. Koordinat tulang tetap kompatibel dengan klip. */
import type { Art, Karakter } from "../templat";
import { adeganWana, sikapWana } from "./gerakWana";
import { bahanWana, hiasWana, punggung, tasWana } from "./hiasWana";

const kepala: Art = [
  [1,12,"kkkkkkkkkk"],
  [2,10,"kHhhjjjjHhhkk"],
  [3,8,"kHhHhhjjJjhHhHkk"],
  [4,7,"kHhhjjhHHhjJjhHjhk"],
  [5,6,"kHhHHhhjjhHhhjJJhHk"],
  [6,6,"khhjJhHHhjjjhHhhjjhk"],
  [7,5,"kHHhhHHhhjjJjhHkHHhhk"],
  [8,5,"kHhhjjjjjhhHkkHHhhHhhk"],
  [9,5,"khhjjhHkkkrSrSrrrkhjjk"],
  [10,5,"kHhhHkkrSssSSssSsrkhHk"],
  [11,5,"kHkkECgrrrrSrrrSSrgkkk"],
  [12,6,"kFCEErSsssSSssssSrrk"],
  [13,6,"kEEsrgEFFEFSSrFEFEFg"],
  [14,6,"kCrSSgECCCErsECCCegk"],
  [15,6,"kFSrgrgkkkgSsGkkkgRk"],
  [16,7,"kSrgrgkiwigrsgiwikR"],
  [17,7,"kgrSrSgGGgrssrGGgR"],
  [18,8,"RFgSrgrrSSssSgrrR"],
  [16,12,"giwig"],[16,20,"iwigr"], [17,12,"gGvGg"],[17,20,"gGvGg"],
  [19,8,"RFgrsrgsSrggrSSgR"],
  [20,9,"RFrgrrECCCCCrrgR"],
  [21,10,"RFgrECgkkgCEgR"],
  [22,11,"RFgECrSSrCEgR"], [23,12,"RFEEEECEER"],
];
const badan: Art = [
  [23,12,"kgggrrrrgk"], [24,10,"kmmxggrrggmmk"], [25,8,"knznmwggrrgummmnk"],
  [26,6,"knNNzzmwxgrrguvmnNnmk"], [27,5,"knNNNzzmwwgrguvxmNznnmk"],
  [28,4,"knNzzNNzmwwgxvwxmNzNNnnmk"], [29,4,"kNzzzNNNmwwxvwxxmNzNNnnmk"],
  [30,4,"knNNNNNNmwwwvwwxmnNNnnnmk"], [31,4,"knNNnNNNmwwxvwwxmNNNnnnmk"],
  [32,5,"knnnNNNmwwxvwwwxmNnnnmk"], [33,5,"kmnnNNNmwxvwwwwxmNnnnmk"],
  [34,5,"kmnNNNNmwvwwwwxxmNnnnmk"], [35,5,"kmnNNNNmvwwwwwxvmNnnnmk"],
  [36,5,"kmnnNNNmwwwwwxxvmNnnnmk"], [37,6,"kmnNNNmwwwwxxvvmNnnmk"],
  [38,6,"kmnnNNmwwwxxvvumNnnmk"], [39,6,"kmnnNNmwxxvvuuumNnnmk"],
  [40,6,"kmnnNnmxvvuuuuumNnnmk"], [41,6,"kmmnNnmmmnmmmmkmNnnmk"],
  [42,6,"kmnnNnnnNNmnnnmmNnnmk"], [43,6,"kmmnnnmmnnNmnmmmNnnmk"],
  [44,6,"kmnnNnmmnmmmnmkmNnnmk"], [45,6,"kmnnNnmkmmnnmkkmNnnmk"],
  [46,6,"kmnNNzmnznmNmnmmNnnmk"], [47,5,"kmnnNNzmnznmNmnmmNnnmmk"],
  [48,5,"kmnnNNzmnznmNmnmmNnnmmk"], [49,5,"kmnnNNzmnznmNmnmmNnnmmk"],
  [50,5,"kmnnNNzmnznmNmnmmNnnmmk"], [51,4,"kmnnnNNzmnznmNmnmk_Nnnmmk"],
  [52,4,"kmmnnNNzmnznmNmnmk_kNnnmk"], [53,4,"kmnnnNNzmnznmNmmmk__kNnmk"],
  [54,4,"kmnnnNNzmnznmnmmk___kmnmk"], [55,4,"kmmnNNNzmnznmmmk_____kmmk"],
  [56,4,"kmnnNNNzmnnmmmk______kmnk"], [57,4,"kmnnNNNzmknmmk________kmk"],
  [58,4,"kmnnNNNzmk_kmk_________mk"], [59,3,"kmnnnNNNzm__kk___________k"],
  [60,3,"kmnNnnNNzk_______________k"], [61,3,"knNnNNNNzk_______________k"],
  [62,3,"kmnnNNNNzk_______________k"], [63,3,"kmmnmnNNzk_______________k"],
  [64,3,"kmkkmnNNzk_______________k"], [65,3,"kk__kknNzk_______________k"],
  [66,3,"k____kmNzk_______________k"], [67,3,"k_____kmnk_______________k"],
  [68,3,"k______kkk_______________k"],
];
// Lengan kanan lepas dari lengan jubah yang sobek di atas siku.
const lengan: Art = [
  [28,4,"knNzzNNn"], [29,3,"knNNzzNNn"], [30,2,"knNNNNzNNn"],
  [31,1,"knNzNNNNnnk"], [32,1,"kNNzNNnnnmk"], [33,1,"kNNNnnNnnmk"],
  [34,1,"knnNnNNnnmk"], [35,0,"knnNNNnNnmmk"], [36,0,"knNNnnNnmmmk"],
  [37,0,"kmnmnNnmgmk"], [38,0,"kmnrnmrSrmk"], [39,0,"kmgrmSssrgk"],
  [40,1,"RgrSssSrggR"], [41,1,"RrSSssSgrR"], [42,1,"RrSssSsrrR"],
  [43,1,"RSsrssSrrR"], [44,1,"RSsrssSrgR"], [45,1,"RrsssgrSrR"],
  [46,1,"RrsSgrSrgR"], [47,2,"RSsgrsSgR"], [48,2,"RSgrsSrgR"],
  [49,2,"RrsSgssrR"], [50,2,"RSssrSsrR"], [51,2,"RSsSrgSrR"],
  [52,2,"RrSrsrrSR"], [53,3,"RgrrrrgR"], [54,3,"RggrrgR"],
];
const kaki: Art = [];
for(let r=47;r<56;r++) kaki.push([r,6,"DttTTTTttddttTTTttdD"]);
const betis = [
  "DtTTTTTttD.DddTTTttD","DtTTTTTttD.DdtTTtttD","DtTTTTTtdD.DdtTTtttD","DtTTTTTtdD.DdtTTttdD",
  "DttTTTTtdD.DdtTTtddD","DdttTTttdD.DdtTtgddD","DtdTTtttdD.DdtTgSgdD","DtdttTTddD.DdtdrSrgD",
  "DdtdtTTddD.DdtgrSsgD","DdddtTtdD..DdttrSrgD","DddtdTtdD..DddtggrdD","DetddrdtD..DdetgddtD",
  "DegrdSddD..DddertdD","DdrSSrgrD..DgdSgrdD","RgrsSSgrR..RgrsSSgrR","RrSsgsrR...RgrSssrR",
  "RssgrSrR...RrsSsrSR","RSgrsSgR...RsrsgSrR","RgssSrrR...RSrrsSrR",
];
betis.forEach((s,i)=>kaki.push([56+i,6,s]));
for(let r=75;r<=80;r++) kaki.push([r,6,"RrssSgrR...RrSsgrrR"]);
kaki.push([81,6,"RRRRRRRR"]);

const sisi = (s:string) => s.padEnd(32,".");
const tutup: Art = [[15,12,"ggggg"],[16,12,"rkkkr"],[17,12,"rSSSr"],[15,20,"ggggg"],[16,20,"rkkkr"],[17,20,"rSSSr"]];
export const rimba: Karakter = {
  nama:"Penjaga Rimba", tongkat:39.5, ruangSamping:14, bayangLipatan:true,
  sudut:{badan:26,kepala:14}, gambar:{ kepala,badan,kaki,lenganDekat:lengan,
    lenganJauh:lengan.map(([r,c,s])=>[r,33-c-s.length,[...s].reverse().join("").replaceAll("N","n").replaceAll("z","N")]) },
  belahKaki:16, kakiJauhNaik:1, ujungLengan:38,
  warna:{
    k:"#281b22", h:"#885434", j:"#bf8352", N:"#976b4b", n:"#714934", m:"#4b302d", z:"#c48e5e",
    w:"#edfff0", x:"#302b39", v:"#5fa789", u:"#201a22",
    s:"#bd905f", S:"#8e603f", r:"#653d2d", g:"#432827", R:"#281b20",
    T:"#58505a", t:"#443a45", d:"#332b35", e:"#2b212c", D:"#221822",
    i:"#66ffd1", b:"#976742", q:"#754933", P:"#382025", o:"#2e2320",
  },
  warnaBagian:{kaki:{i:"#055743",v:"#99ffca"},badan:{w:"#534951",x:"#423745",v:"#2f2631"}},
  tambahan:{...bahanWana, M:{warna:"#a6a344",tepi:"O",teduh:"O"}, O:{warna:"#687233",tepi:"H",teduh:"H",terang:"M"}, G:{warna:"#3e3126",tepi:"k",teduh:"k"}, F:{warna:"#a69479",tepi:"k",teduh:"F"}},
  wajah:{
    mataDekat:[15,17,12,16], alisDekat:[13,14,12,16], mataJauh:[15,17,20,24], alisJauh:[13,14,20,24],
    mulut:[20,22,16,21], jarakMata:3.96, depanMata:9.4,
    rautMata:{
      buka:[], tutup, tajam:[[14,12,"ECCEF"],[14,20,"FECCE"]], senang:tutup,
      sedih:[[13,12,"gFECC"],[13,20,"CCEFg"]],
    },
    rautMulut:[[],[[21,16,"ECooCE"],[22,16,"CEggEC"]],[[21,16,"ECkkCE"],[22,16,"Ckoook"]]],
    sempit:{buka:[[15,0,"k"],[16,0,"i"],[17,0,"g"]], tajam:[[15,0,"k"],[16,0,"i"]],tutup:[[16,0,"k"]],senang:[[16,0,"k"]],sedih:[[16,0,"i"]]},
  },
  dahi:10,geserTelinga:43,hidung:[18,19],
  garisMuka:{14:0,15:0,16:0,17:0,18:1,19:0,20:-1,21:-1,22:-2},
  profil:{9:[.55,.45,0],10:[.3,.2,0],13:[.8,.3,0],14:[1,.4,0],15:[.4,-.7,0],16:[.8,-1,0],
    17:[1.1,-.6,0],18:[1.7,.4,0],19:[1.1,.1,0],20:[.1,-.7,0],21:[-.35,-.6,0]},
  sisi:{
    10:sisi("sSrSSrgHhjhhh"),11:sisi("SSrsSSSSrgHhhh"),12:sisi("sSssSSsSrgrCCHhh"),
    13:sisi("sSssSSSrrgECFE"),14:sisi("rssssrSgrrECCEE"),15:sisi("rssrSgrgSrEECE"),16:sisi("srsSgrSrgSCFCEE"),
    17:sisi("srsrSSgrsSFCEEE"),18:sisi("ssSrrgrsSgEECFEE"),19:sisi("sSgrrrgsrFCEE"),20:sisi("sSSrrrgrrFECE"),
    21:sisi("sSSrgrrrFEEE"),22:sisi("gSrrrgFEEE"),23:sisi("ggrgEECEE"),
  },
  rambut:(r,x)=>r<14?["H","h","j","h","H"][Math.floor(r+Math.abs(x)*.38)%5]:r>20?"E":"C",
  tebal:{
    kepala:[[1,4.4,5.3],[3,7.5,8.2],[7,10.7,11.7],[10,10.3,11.3],[14,9.2,10],[17,8.9,9.1],[20,9.3,7.2],[23,6.2,4.9]],
    badan:[[23,4.4,5],[26,6.4,7.8],[30,7.6,9.2],[36,7.3,9.1],[44,7.4,8],[50,8.1,8.7],[60,8.9,9.3],[68,9.5,10]],
    pinggul:[[47,6.4,7.2],[53,6.3,7.3],[56,5.8,7]],
  },
  punggung:{dasar:"N",lilit:28,pita:punggung(true)},
  celana:{dasar:"t",pita:{65:"d",66:"dtd",67:"dtd",68:"dSd",69:"rSd",70:"r",71:"S",72:"s",73:"r",74:"s",75:"S"}},
  sepatu:{dasar:"S",pita:{76:"S",77:"r",78:"S",79:"r",80:"g",81:"R"},panjang:[.5,1,1.75,2.45,2.73,2.51],lebar:[2.72,2.47,2.24,1.87,1.32,.86],buka:22},
  gerak:{win:"wibawa"}, adegan:adeganWana, sikap:sikapWana(true),
  idleKhas:[
    { t:3.2 }, { t:3.9, angguk:6, hr:[-1,3,3], wr:-12, zr:-6, cengkeram:.47 },
    { t:4.7, angguk:9, toleh:-16, hr:[1,9,8], wr:-26, zr:-19, cengkeram:.88 },
    { t:5.55, angguk:-3, toleh:-21, hr:[1,13,9], wr:-29, zr:-22, cengkeram:-.84, mata:"tajam" },
    { t:6.1, angguk:-8, toleh:-10, hr:[-1,8,6], wr:-20, zr:-15, cengkeram:-.28 },
    { t:6.8, hr:[-1,1,1], angguk:2, cengkeram:.31 }, { t:7.35 },
  ],
  ayun:{baju:[2.6,.46,1.84],rambut:[3.4,.44,1.3]},
  tempel:[
    ...tasWana(true),
    ...hiasWana(true),
  ],
};
