/**
 * Raden Surya. Pose serong dari acuan 31 × 85 piksel.
 * Baris 14–23, letak mata dan semua raut diwarisi dari Damar.
 * Pucuk mahkota melewati baris nol tanpa menggeser dagu atau telapak kaki.
 */
import type { Karakter, Tempelan } from "../templat";
import { damar } from "./damar";

const kepala = { tulang: "kepala" } as const;
const sepasang = { ...kepala, kembar: true } as const;
const mahkota: Tempelan[] = [
  // Kubah bertingkat, cincin tipis, dan kuncup paling atas.
  { ...kepala, huruf:"B", ruas:[[0,.55,-.65,5.88],[0,-1.1,-.65,4.33],[0,-2.2,-.65,2.4]], skala:[1,.36,1.19], garis:false },
  { ...kepala, huruf:"G", ruas:[[0,-1.65,-.65,3.08]], skala:[1,.26,1.06], garis:false },
  { ...kepala, huruf:"C", ruas:[[0,-2.6,-.65,2.1],[0,-4.4,-.65,.78]], skala:[1,.95,1] },
  { ...kepala, huruf:"A", ruas:[[-.36,-3.56,.73,.92]], garis:false },
  // Dua sayap jamang melengkung dari pelipis mengarah keluar.
  { ...sepasang, huruf:"C", ruas:[[-8.35,11.9,1.4,2.04],[-9.28,8.7,.9,1.47],[-10.16,6.65,.52,.74]], skala:[.93,.85,1.65] },
  { ...sepasang, huruf:"G", ruas:[[-10,7.1,1.37,.56],[-9.15,8.54,3.04,.71],[-8.12,9.4,4.8,.76]], garis:false },
  { ...sepasang, huruf:"B", ruas:[[-9.4,11.85,3.55,.77],[-8.05,10.45,5,.65]], garis:false },
  // Mata batu tegak dalam bingkai emas di tengah dahi.
  { ...kepala, huruf:"G", ruas:[[0,8.4,10.1,1.9]], skala:[1,1.15,.52], garis:false },
  { ...kepala, huruf:"J", ruas:[[0,8.35,10.84,1.32]], skala:[1.02,1.13,.6], garis:false },
  // Anting terhubung ke kedua cuping. Hanya bagian tetes yang berayun.
  { ...sepasang, huruf:"C", ruas:[[-6.7,17.7,1.65,1.08],[-8,18.4,1.62,.95],[-8.05,20.95,1.62,.68]], garis:false },
  { ...sepasang, huruf:"G", ruas:[[-8.3,20.72,1.82,1.71]], skala:[1.02,1.03,.99], ayun:.35 },
];

// Jarak dari permukaan dada menjaga rantai tetap mengikuti lekuk rusuk
// ketika dilihat dari samping. Dua untai bertemu di satu pengait.
const rantai = { tulang:"dada", kembar:true, garis:false, lekat:{jarak:.18} } as const;
const kalung: Tempelan[] = [
  { ...rantai, huruf:"C", ruas:[[-5.5,25.85,1,.92],[-4,28.5,1,1.11],[-2.3,29.25,1,1.1],[0,29.65,1,1.1]] },
  { ...rantai, huruf:"G", lekat:{jarak:.77}, ruas:[[-5.22,25.94,1,.58],[-3.76,27.89,1,.77],[-2,28.58,1,.85],[0,29.02,1,.87]] },
  { ...rantai, huruf:"C", ruas:[[-5.85,26.45,1,.84],[-4.87,29.55,1,.91],[-2.5,32.15,1,.93],[0,34.36,1,.98],[3.38,37.82,1,.95],[6.32,41.47,1,.96]] },
  { ...rantai, huruf:"G", lekat:{jarak:.82}, ruas:[[-5.45,26.69,1,.51],[-4.37,29.25,1,.55],[-2,31.77,1,.57],[0,33.62,1,.62],[3.62,37.21,1,.60],[6.48,40.74,1,.56]] },
  // Di belakang, rantai berjalan dari tangkai kalung ke dua sisi
  // sabuk. Beri bayang di bawah setiap ruas dan pengait di tengah.
  { ...rantai, huruf:"Q", ruas:[[-5.3,26.75,-1,.94],[-4.93,29.3,-1,.95],[-2.54,32.33,-1,.87],[0,35,-1,.89],[3.4,38.35,-1,.93],[6.12,41.72,-1,.92]] },
  { ...rantai, huruf:"B", lekat:{jarak:.78}, ruas:[[-5.1,26.53,-1,.56],[-4.51,29.07,-1,.54],[-2.1,31.98,-1,.59],[0,34.21,-1,.63],[3.85,38.08,-1,.62],[6.43,41.52,-1,.59]] },
  { tulang:"dada", huruf:"C", ruas:[[0,34.66,-1,1.53]], lekat:{jarak:.9}, garis:false },
  { tulang:"dada", huruf:"G", ruas:[[0,34.42,-1,.9]], lekat:{jarak:2.11}, garis:false },
  { tulang:"dada", huruf:"B", ruas:[[0,34,1,1.54]], lekat:{jarak:.94}, garis:false },
  { tulang:"dada", huruf:"A", ruas:[[0,33.75,1,.86]], lekat:{jarak:2.1}, garis:false },
];

const pinggang = { tulang: "panggul" } as const;
// Pedang pendek tersarung di belakang sabuk. Pendok di kanan pemakai,
// gagang menanjak di kiri. Semua bagian berputar bersama panggul.
const pedang: Tempelan[] = [
  { ...pinggang, huruf:"e", ruas:[[-12.85,56.6,-10.28,1.57],[-5.5,53.62,-10.03,1.78],[5,49.4,-9.88,1.82],[11.4,46.8,-9.78,1.71],[17.38,44.5,-9.68,1.55]] },
  { ...pinggang, huruf:"C", ruas:[[-11.15,55.45,-11.8,.52],[-5.5,53,-11.76,.52],[5,48.85,-11.62,.5],[15.78,44.59,-11.18,.51]], garis:false },
  { ...pinggang, huruf:"G", ruas:[[-10.65,55.7,-10.18,1.6],[-13.32,56.83,-10.3,1.39]] },
  { ...pinggang, huruf:"A", ruas:[[-11.22,55.53,-8.91,.52],[-12.96,56.02,-9.2,.5]], garis:false },
  { ...pinggang, huruf:"B", ruas:[[15.88,45.06,-9.7,1.74],[18.12,44.16,-9.64,1.65]] },
  { ...pinggang, huruf:"e", ruas:[[17.95,44.33,-9.64,1.46],[21.34,40.78,-9.55,1.43]] },
  { ...pinggang, huruf:"G", ruas:[[21.75,40.3,-9.54,1.6]] },
  { ...pinggang, huruf:"G", ruas:[[16.43,42.08,-9.68,1.18],[18.26,44.27,-9.6,1.29],[20.46,45.95,-9.55,1.26]] },
  // Dua tali turun dari sabuk, melingkar sampai ke bawah sarung.
  { ...pinggang, huruf:"Q", ruas:[[-5.4,44.8,-5.1,1.12],[-5.65,48,-8.28,1.11],[-5.75,52.24,-11.64,1.14],[-5.04,55.1,-11.59,1.12],[-4.5,55.5,-8.61,.96]] },
  { ...pinggang, huruf:"B", ruas:[[-5.82,52.49,-12.52,.75],[-5.12,54.9,-12.56,.76]], garis:false },
  { ...pinggang, huruf:"Q", ruas:[[5.37,44.72,-5.2,1.15],[5,47,-10.86,1.09],[5.38,49.86,-11.74,1.18],[5.83,51.22,-8.5,1.05]] },
  { ...pinggang, huruf:"G", ruas:[[4.94,47.83,-12.29,.72],[5.66,50.41,-12.12,.78]], garis:false },
];

const sisi = (s: string) => s.padEnd(32,".");
function belakangMahkota(r: number, x: number) {
  const c = Math.floor(Math.abs(x));
  if (r < 3) return "QCCBCQ"[c % 6];
  if (r === 3 || r === 10) return "BGBB"[c % 4];
  if (r === 4 || r === 11) return "Q";
  if (r < 11) return ["CBGBCB","BGQGBC","GQCCGB","BGQGBC","CBGBCB"][r-5][c % 6];
  if (r < 14 && c<14) return r===12 ? "CBCQ"[c%4] : "F";
  return r<20 ? "hhkhjhhk"[(c+Math.floor(r/2))%8] : "k";
}

export const surya: Karakter = {
  ...damar,
  nama: "Raden Surya",
  // Salam sebelum duel. Tangan naik ke dada lebih dulu, kepala baru
  // menunduk. Pandangan kembali ke lawan sebelum lengan dilepas.
  idleKhas: [
    { t:2.7 },
    { t:3.02, toleh:-6, angguk:-3, putar:-3, hr:[-.8,.8,2.8] },
    { t:3.38, toleh:-4, putar:-6, hr:[.4,7.4,9.45], hl:[.35,.24,.08], wr:2, zr:10, salam:.12 },
    { t:3.75, toleh:-1, putar:-8, hr:[4.91,11.42,9.28], hl:[.45,.42,-.46], wr:5, zr:12, salam:.73 },
    { t:4.04, angguk:2, putar:-7, hr:[7.78,12.9,6.91], hl:[.48,.55,-1.25], salam:1 },
    { t:4.44, angguk:11, condong:5, y:-1.2, putar:-6, hr:[7.84,12.85,7.33], hl:[.56,.62,-1.34], salam:1, mata:"tutup" },
    { t:4.84, angguk:11, condong:5, y:-1.35, putar:-6, hr:[7.84,12.81,8.14], hl:[.56,.62,-1.34], salam:1, mata:"tutup" },
    { t:5.27, angguk:-2, putar:-5, hr:[7.71,12.82,8.88], hl:[.48,.55,-1.18], salam:1 },
    { t:5.58, angguk:-3, putar:-4, hr:[4.8,10.24,10.12], hl:[.39,.41,-.56], wr:5, zr:12, salam:.7 },
    { t:5.93, angguk:1, hr:[-.7,3.1,7.4], hl:[.25,.22,.45], wr:5, zr:6, salam:.06 },
    { t:6.28, hr:[-.46,.3,-.55] },
    { t:6.59 },
  ],
  warna: {
    k:"#351d24", h:"#492932", j:"#663c34",
    N:"#915139", n:"#723e32", m:"#4e2929", z:"#c3824a",
    w:"#fff3d9", x:"#f9dbab", v:"#c99370", u:"#532a28",
    s:"#f1bd93", S:"#d89976", r:"#ba7259", g:"#905044", R:"#643335",
    T:"#995435", t:"#7e4733", d:"#66362b", e:"#492428", D:"#331922",
    b:"#8c4930", q:"#c48348", P:"#412027", i:"#604032", o:"#753337",
  },
  warnaBagian: {
    kepala: { m:"#452431", b:"#613938", t:"#b97253", d:"#825043" },
    badan: { k:"#442025", h:"#572829" },
    kaki: { k:"#341922", h:"#603026", j:"#985335" },
  },
  tambahan: {
    A:{ warna:"#fff09b", tepi:"F", teduh:"G" },
    G:{ warna:"#f7d26c", tepi:"F", teduh:"B", terang:"A" },
    B:{ warna:"#daa04c", tepi:"F", teduh:"C", terang:"G" },
    C:{ warna:"#ba793a", tepi:"F", teduh:"Q", terang:"B" },
    Q:{ warna:"#90532d", tepi:"F", teduh:"F", terang:"C" },
    F:{ warna:"#683928", tepi:"F", teduh:"F", garis:true },
    J:{ warna:"#33926e", tepi:"Q", teduh:"I", terang:"V" },
    I:{ warna:"#22584a", tepi:"F", teduh:"I", terang:"J" },
    V:{ warna:"#7dc591", tepi:"Q", teduh:"J" },
    L:{ warna:"#cd8e57", tepi:"D", teduh:"T", terang:"W" },
    W:{ warna:"#e9b564", tepi:"D", teduh:"L", terang:"G" },
  },
  gambar: {
    kepala: [
      [0,11,"FCCCBBABGCF"],
      [1,11,"FBCGCCBAGCF"],
      [2,11,"FCQCCCBBBCF"],
      [3,11,"FQBGAAGGBGF"],
      [4,10,"FCQQCCCCQBCBF"],
      [5,10,"FQCBBGGQAGCBF"],
      [6,9,"FBCBCBGGCBAGCQF"],
      [7,8,"FQCBQQBCGBAAGBCQF"],
      [8,7,"FBCBQBCGABBAGQGBBCF"],
      [9,7,"FQCBCGBCBGACBGGBCBF"],
      [10,7,"FBGGBBCAGGAAGGGABBF"],
      [11,7,"FBCBCCQQQQQCQQQCCQF"],
      [12,7,"hCCQhSrsssssssssSkh"],
      [13,7,"khQkhkrkkksssskkkSh"],
      ...damar.gambar.kepala.filter(([r])=>r>=14),
    ],
    badan: [
      [23,13,"RgrrrggR"],
      [24,12,"RgSrrrggR"],
      [25,10,"RgSrrSrrgggrR"],
      [26,8,"RrSssSrSSssSssSrR"],
      [27,7,"RssssssSSsssssSssR"],
      [28,6,"RsssssssssssssssssS"],
      [29,6,"RsssssssssssssssssS"],
      // Bayangan di bawah dada dan rusuk, tertutup sebagian oleh rantai.
      [30,7,"RssssssssssssssssSR"],
      [31,8,"RSSsssssssssssssSR"],
      [32,8,"RrSssssssssssssSsR"],
      [33,8,"RgSSrrrsSSssSssSrR"],
      [34,8,"RgrrrrSSSSSSSrrrSR"],
      [35,9,"RrSSSsSsssssSSSR"],
      [36,9,"RrSSssssssssssSR"],
      [37,9,"RrSsssssssssssSR"],
      [38,9,"RrSsssssssssssSR"],
      [39,9,"RrSsssssssssssSR"],
      [40,9,"RgrSssssssssssSR"],
      [41,9,"RrSSssssSsssssSR"],
      // Sabuk, gesper timbul, tali beruntai dan bidang gantung tengah.
      [42,9,"DeFQFFQFQQFFQFFD"],
      [43,9,"DQQeeddeGAGGdedD"],
      [44,8,"DCBBGGGQABCQGBGBQD"],
      [45,8,"DFQCCBBBCBGBCQQFFD"],
      [46,8,"DdeeeeeFQGGBFeeddD"],
      [47,8,"DddQdCdDeeeDeBQedD"],
      [48,8,"DtddtGBDDdddeBQddD"],
      [49,7,"DddtGCQBDeQCdDCGBdD"],
      [50,7,"DdtBCeQBDeQTeDCCBGD"],
      [51,7,"DdCBedQGQFQFQCBddQD"],
      [52,7,"DCQeedFQGGGGGCQeedD"],
      [53,7,"DFedddeFQBBCBQFdedD"],
      [54,7,"DddetdeDFGAGBFDetdD"],
      [55,7,"DdetdeedDeeeeDdeddD"],
      // Kain bertumpuk di panggul, menyempit ke betis. Tepi sulam
      // melengkung turun mengapit sisipan tenun yang lebih panjang.
      [56,7,"DddttdedDeTqLTDdedD"],
      [57,7,"DdtdeeedDeLtWTDtdeD"],
      [58,7,"DdeeedtdDeTqTLDttdD"],
      [59,7,"DeeddttdDeLtLTDdtdD"],
      [60,7,"DddttddTDeTqTLDdttD"],
      [61,7,"DttdddtTDeLtLTDedtD"],
      [62,8,"DdddtTQDeTqTWDQdD"],
      [63,8,"DddtTQWDeLtLTDBCD"],
      [64,8,"DdtTQWLDeTqTLDQBD"],
      [65,8,"DtTCWLdDeLtWTDCGD"],
      [66,8,"DTCWQdeDeTqTLDtCD"],
      [67,8,"DCWQdedDeLtLTDdQD"],
      [68,8,"DWQdtedDeTqTLDdeD"],
      [69,8,"DQdtdeeDeLtWTDedD"],
      [70,8,"DdtdeeDDeTqTLDddD"],
      [71,8,"DeddeDDDeLtLTDdeD"],
      [72,8,"DDDDDDDDeTqTLDDDD"],
      [73,8,"_______DdeeeD____"],
    ],
    lenganDekat: [
      [28,5,"rSssssS"],[29,5,"RsssssS"],[30,5,"Rssssss"],
      [31,4,"RACsssS"],[32,4,"RBAGsSr"],[33,4,"RCGAGCr"],
      [34,4,"RQBCGBR"],[35,4,"RrSsQCR"],[36,4,"RsssSrR"],
      [37,4,"RsssSR"],[38,4,"RSssrR"],[39,3,"RrssSR"],
      [40,3,"RSsssR"],[41,3,"RsssSR"],[42,3,"RsssSR"],
      [43,3,"RSssrR"],[44,3,"RSSSrR"],[45,3,"FCGABF"],
      [46,3,"FGBBCF"],[47,4,"RgrrR"],[48,4,"RSssR"],
      // Telapak santai, ibu jari di sisi depan, tiga buku jari
      // dalam bayangan gelang. Ujung sedikit melengkung ke badan.
      [49,4,"RsssSR"],[50,4,"RssSrsR"],[51,4,"RSssrSR"],
      [52,4,"RrSsSrR"],[53,5,"RrSsR"],[54,5,"RrgR"],
    ],
    lenganJauh: [
      [28,23,"SssS"],[29,23,"sssS"],[30,24,"sssS"],
      [31,24,"rSBCQ"],[32,24,"rCBGQ"],[33,24,"rQCGB"],[34,24,"rQCQF"],
      [35,24,"RrSsR"],[36,24,"RSssR"],[37,24,"RSssR"],
      [38,24,"RrSsR"],[39,25,"RrSsR"],[40,25,"RSssR"],
      [41,25,"RssSR"],[42,25,"RSssR"],[43,25,"RSssR"],
      [44,25,"RrSSR"],[45,25,"FBCGF"],[46,25,"FQBCF"],
      [47,25,"RrrSR"],[48,25,"RSssR"],[49,24,"RssSR"],
      [50,24,"RSrSsR"],[51,24,"RSrssR"],[52,24,"RSssR"],
      [53,24,"RrSrR"],[54,24,"RrgR"],
    ],
    kaki: [
      [47,9,"DddtddeddetdddD"],[48,9,"DettdeddetdtddD"],[49,9,"DedtdeddetdddtdD"],
      [50,9,"DdttddedetdttddD"],[51,9,"DttddededddttddD"],[52,9,"DddtddededttdddD"],
      [53,9,"DdttddededddttdD"],[54,9,"DdtdddededdttddD"],[55,9,"DttddtededddttdD"],
      [56,8,"DdtddtededddttddD"],[57,8,"Dddttde...etdddD"],[58,8,"Dttdded...edttdD"],
      [59,8,"Dttdded...etdddD"],[60,8,"Dddettd...eddttD"],[61,8,"Dddttde...edttdD"],
      [62,8,"Dttdded...etdddD"],[63,8,"Dttdded...eddttD"],[64,8,"Dddettd...edttdD"],
      [65,8,"Dddttde...etdddD"],[66,8,"Dttdded...eddttD"],[67,8,"Dttdded...edttdD"],
      [68,8,"Dddettd...etdddD"],[69,8,"Dddttde...eddttD"],[70,8,"Dttdded...edttdD"],
      [71,8,"Dttdded...edttdD"],[72,8,"DddtddD....RrSrR"],
      [73,8,"RsssSR.....RrSrR"],[74,8,"RrSSR......FCGCF"],[75,7,"FCGGBF......FQQSF"],
      [76,7,"FQCCQF.....PrSsGBQR"],[77,7,"PSGsSP.....PrQCBQrsR"],
      [78,7,"PQCGQP.....PbtQBGBQSR"],[79,6,"PSBGtSP.....PPtQGBCQP"],
      [80,6,"PqSsSrP........PPPPPPPP"],[81,6,"PPPPPPP"],
    ],
  },
  tertutup:{ badan:[[23,13,"RgrrrggR"]], kaki:[] },
  belahKaki:16,
  ujungLengan:27,
  hidung:[18,19],
  garisMuka:{15:0,16:0,17:0,18:1,19:0,20:-1,21:-1,22:-2},
  sisi:{
    ...damar.sisi,
    9:sisi("AGBGBBCBGQBGC"), 10:sisi("GGAGGBGGBBCCB"), 11:sisi("QCQQQQCQCQQBC"),
    12:sisi("ssssssssssSSrQBBC"), 13:sisi("ssssssssssssSkQCC"),
  },
  rambut:belakangMahkota,
  profil:{...damar.profil,4:[0,0,0],5:[0,0,0],9:[0,0,0],10:[0,0,0],11:[0,0,0],12:[0,0,.15]},
  tebal:{
    kepala:[[0,5.35,6.5],[3,6.35,7.25],[6,7.55,8.25],[8,10.1,10.5],[11,10.55,10.8],[12,9.62,10.1],...damar.tebal.kepala.filter(([r])=>r>=14)],
    badan:[[23,3,4],[25,3.5,4.4],[27,4.8,5.2],[29,5.55,6.4],[33,6,6.65],[39,5,5.8],[42,5.3,5.9],[44,6.3,6.5],[48,6.85,7.35],[53,6.98,7.48],[58,6.48,7.04],[63,5.96,6.69],[69,5.49,6.44],[73,5.36,6.37]],
    pinggul:damar.tebal.pinggul,
  },
  punggung:{
    dasar:"S", lilit:42,
    pita:{
      23:"g",24:"r",25:"QQBC",26:"BGCG",27:"CQCQ",
      28:"SrSSSSSSssSSSSSS",29:"SSssssssssssssss",30:"SSsssssssssSSSss",
      31:"SsssssssSSSSssss",32:"SsssssSSSsssssss",33:"SssssSSsssssssss",34:"SssSSSssssssssss",
      35:"rSSSssssssssssss",36:"SSssssssssssssss",37:"Ssssssssssssssss",38:"SsssssSSssssssss",
      39:"SsssssSSssssssss",40:"SSsssssSSsssssss",41:"rSSSSSSSrSSSSSSS",
      42:"D",43:"eQedeQedeQe",44:"GBGBCQGBGBQC",45:"CCQ",46:"DeDe",47:"edQdd",48:"dtCdde",
      // Lipatan belakang turun dari sabuk. Garis terang makin pendek
      // ke bawah, bertemu sulaman kecil pada kelim.
      49:"etdQdtddetttde",50:"ddtBQtdddettde",51:"CddtBQdtddetde",52:"QdtdtCQdeddetd",
      53:"edttdtQCdeddette",54:"deettdtQCdeddett",55:"tdeettdtQCdddedt",
      56:"dtdeettdtQCBddeddt",57:"ddtdeettdtQCBddedd",58:"eddtdeettdtQCBdded",
      59:"dedTdddettdtQCBdde",60:"tdeetdddettdtQCBdd",61:"dtdeedtdettdtQCBdd",
      62:"ddtTeeTddettdtQC",63:"tdddeetddettdtQC",64:"TddTeedtddettdtQ",
      65:"tdddeedTddettdtQ",66:"ddtTeedtddeTtdtQ",67:"dddeeedtddettdtQ",
      68:"eedeedteddeetTdt",69:"ddddddtdddeeedtQ",70:"CQBCQCBCQCBCQCBC",71:"FQddQdQ",72:"D",73:"_",
    },
  },
  celana:{ dasar:"d", pita:{47:"e",48:"et",49:"d",50:"ettd"} },
  sepatu:{ dasar:"b", pita:{76:"Q",77:"S",78:"B",79:"s",80:"t",81:"P"}, panjang:[1.6,3.2,4.5,5.4,5.5,5.45], lebar:[2.38,2.58,2.92,3,3.1,3.12], buka:32 },
  jarik:true,
  ruangSamping:4, // Jari telunjuk saat memberi perintah dari samping.
  // Sisi kiri lebih dekat ke pangkal gagang saat badan memutar.
  batasAyun:{ kanan:2.38, kiri:1.42 },
  ayun:{ baju:[3.6,.56,.88], rambut:[4.2,.5,.55] },
  tempel:[...mahkota,...kalung,...pedang],
};
