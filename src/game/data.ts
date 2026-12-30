import type { Kantong, Liar } from "./kantong";
import type { AngkaLod } from "./peta/lod";
export type Side = "player" | "enemy";
export interface Move {
  id: string;
  name: string;
  el: "Bara" | "Surya" | "Batu" | "Bumi" | "Tinta" | "Aksara" | "Angin" | "Magma" | "Embun" | "Kaca";
  power: number;
  /** Bila ada, jurus menghabiskan semua cap pos untuk tambahan daya per cap. */
  perCap?: number;
  desc: string;
  /** perubahan tenaga: negatif = biaya. */
  energy: number;
  tag?: string;
  shout: string;
}
/** warna, suara, dan ukuran tubuh: dipakai semua adegan bersama (panggil, tangkis, tumbang). */
export interface Gaya {
  inti: string; panas: string; pal: "api" | "batu" | "tinta" | "angin" | "magma" | "embun" | "kaca";
  rim: [number, number, number];
  suara: string;
  /** beterbangan kertas lontar saat muncul. */
  kertas?: boolean;
  tubuh: { near: number; blob: number; height: number; glow?: number };
}
/** monster yang bertarung. Kunci = nama lembar sprite. */
export interface Monster {
  name: string; title: string; lv: number; hp: number; el: Move["el"];
  /** teriakan trainer saat memanggil, dan kalimat di layar kalah. */
  panggil: string; tumbang: string;
  gaya: Gaya;
  moves: Move[];
}
export const MONSTERS: Record<string, Monster> = {
  singabara: {
    name: "Singabara", title: "Singa Bara", lv: 24, hp: 260, el: "Bara",
    panggil: "Singabara, maju!", tumbang: "Singabara tumbang. Atur tenaga dan coba lagi.",
    gaya: { inti: "#ff8a2a", panas: "#fff0a0", pal: "api", rim: [1, 0.55, 0.15], suara: "roarLion", tubuh: { near: 0.9, blob: 2.9, height: 2.0, glow: 1.12 } },
    moves: [
      { id: "cakar", name: "Cakar Bara", el: "Bara", power: 44, energy: 30, desc: "Tiga terkaman beruntun. Tekan tepat di tiap sabetan.", shout: "Singabara, Cakar Bara!" },
      { id: "napas", name: "Napas Naga Api", el: "Bara", power: 68, energy: -30, desc: "Semburan api panjang. Tekan secepatnya supaya apinya membesar.", shout: "Bakar semuanya, Napas Naga Api!" },
      { id: "auman", name: "Auman Surya", el: "Surya", power: 0, energy: 25, desc: "Serangan naik 35% selama 3 giliran. Tekan tepat untuk bonus tenaga.", tag: "Serangan naik", shout: "Bangkitkan nyalimu, Auman Surya!" },
      { id: "surya", name: "Surya Runtuh", el: "Surya", power: 138, energy: -100, desc: "Pamungkas. Besarkan matahari, lalu hantamkan di saat yang tepat.", tag: "Pamungkas", shout: "Sekarang! SURYA RUNTUH!" },
    ],
  },
  merakara: {
    name: "Merakara", title: "Merak Lontar", lv: 24, hp: 245, el: "Tinta",
    panggil: "Merakara, buka halamannya!", tumbang: "Merakara menutup naskahnya. Atur tenaga dan coba lagi.",
    gaya: { inti: "#a05cff", panas: "#f0dcff", pal: "tinta", rim: [0.24, 0.12, 0.5], suara: "merak", kertas: true, tubuh: { near: 0.9, blob: 2.6, height: 2.6, glow: 1.5 } },
    moves: [
      { id: "goresan", name: "Goresan Aksara", el: "Tinta", power: 46, energy: 30, desc: "Tarik garis lewat lima titik jadi sabetan tinta.", shout: "Tulis di badannya, Goresan Aksara!" },
      { id: "hujan", name: "Hujan Lontar", el: "Tinta", power: 70, energy: -30, desc: "Bidik retakan batunya sebelum tandanya hilang.", shout: "Lepas semua halamannya, Hujan Lontar!" },
      { id: "pola", name: "Baca Pola", el: "Aksara", power: 0, energy: 25, desc: "Hafalkan empat aksara. Serang dan tahan ikut naik.", tag: "Gerak lawan terbaca", shout: "Perhatikan kakinya. Baca Pola!" },
      { id: "kitab", name: "Kitab Seribu Mata", el: "Aksara", power: 142, energy: -100, desc: "Tahan sampai emas, lalu tutup kitabnya tepat waktu.", tag: "Pamungkas", shout: "Halaman terakhir! KITAB SERIBU MATA!" },
    ],
  },
  layangga: {
    name: "Layangga", title: "Tupai Angin", lv: 24, hp: 240, el: "Angin",
    panggil: "Layangga, kita potong jalan!", tumbang: "Layangga kehabisan napas. Coba pulihkan HP dengan Bekal Desa.",
    gaya: { inti: "#43e69b", panas: "#f7ffd4", pal: "angin", rim: [0.18, 0.94, 0.52], suara: "layangga", tubuh: { near: 0.44, blob: 1.55, height: 1.36, glow: 1.15 } },
    moves: [
      { id: "kilat", name: "Lari Kilat", el: "Angin", power: 42, energy: 30, desc: "Dua terjangan, dapat 1 cap. Keduanya sempurna dapat 2.", shout: "Layangga, susul anginnya!" },
      { id: "surat", name: "Surat Berantai", el: "Angin", power: 62, perCap: 12, energy: -30, desc: "Bidik tiga amplop. Pakai semua cap, +12 daya per cap.", shout: "Ada kiriman buatmu, Ki!" },
      { id: "bekal", name: "Bekal Desa", el: "Angin", power: 0, energy: 24, tag: "Pulihkan HP", desc: "Tahan dan lepas saat emas. Pulihkan hingga 45 HP dan 2 cap.", shout: "Bekal dari rumah, Layangga. Tangkap!" },
      { id: "topan", name: "Topan Seribu Surat", el: "Angin", power: 128, perCap: 14, energy: -100, tag: "Pamungkas", desc: "Tekan berulang, lalu terjang. Pakai semua cap, +14 daya per cap.", shout: "Kiriman terakhir! TOPAN SERIBU SURAT!" },
    ],
  },
  sarpana: {
    name: "Sarpana", title: "Kobra Kaldera", lv: 24, hp: 248, el: "Magma",
    panggil: "Sarpana, bangunkan kawahnya!", tumbang: "Sarpana terlelap. Coba lindungi dia dengan Sisik Basal.",
    gaya: { inti: "#ff561e", panas: "#ffda73", pal: "magma", rim: [1, 0.33, 0.08], suara: "sarpana", tubuh: { near: 0.54, blob: 1.72, height: 1.68, glow: 1.18 } },
    moves: [
      { id: "patuk", name: "Patuk Kembar", el: "Magma", power: 44, energy: 30, desc: "Dua gigitan dari sisi berbeda. Tekan saat tiap cincin menyatu.", shout: "Sarpana, Patuk Kembar!" },
      { id: "sabit", name: "Sabit Lahar", el: "Magma", power: 69, energy: -30, desc: "Tiga sabit menyilang. Tekan berulang untuk memanaskan bilah.", shout: "Kepung dia, Sabit Lahar!" },
      { id: "sisik", name: "Sisik Basal", el: "Magma", power: 0, energy: 25, tag: "Pertahanan naik", desc: "Tahan lalu lepas saat emas. Redam serangan hingga dua giliran.", shout: "Rapatkan lilitan, Sisik Basal!" },
      { id: "kaldera", name: "Rahang Kaldera", el: "Magma", power: 140, energy: -100, tag: "Pamungkas", desc: "Tekan berulang untuk memanggil inti kawah. Tekan tepat saat taring mengatup.", shout: "Sarpana! RAHANG KALDERA!" },
    ],
  },
  beluhima: {
    name: "Beluhima", title: "Beluk Embun Upas", lv: 24, hp: 246, el: "Embun",
    panggil: "Beluhima, turunkan embunmu!", tumbang: "Beluhima buyar jadi kabut. Coba bekukan tenaga lawan lebih dulu.",
    gaya: { inti: "#5fd2f2", panas: "#dffaff", pal: "embun", rim: [0.4, 0.86, 1], suara: "beluhima", tubuh: { near: 0.62, blob: 1.7, height: 2.5, glow: 1.15 } },
    moves: [
      { id: "sambar", name: "Sambar Senyap", el: "Embun", power: 45, energy: 30, desc: "Lenyap di kegelapan, lalu menyambar dua kali. Tekan di tiap sambaran.", shout: "Tanpa suara. Sambar Senyap!" },
      { id: "senandung", name: "Senandung Beku", el: "Embun", power: 70, energy: -30, desc: "Enam lengkingan berirama. Tekan mengikuti suaranya.", shout: "Nyanyikan dinginnya, Senandung Beku!" },
      { id: "tatap", name: "Tatapan Upas", el: "Embun", power: 0, energy: 25, tag: "Tenaga lawan turun", desc: "Tahan dan lepas saat emas. Tenaga lawan turun hingga 45.", shout: "Tatap matanya. Jangan berkedip." },
      { id: "badai", name: "Mahkota Upas", el: "Embun", power: 140, energy: -100, tag: "Pamungkas", desc: "Tekan berulang untuk menumbuhkan tombak es, lalu tekan tepat saat ia menukik.", shout: "Bekukan langitnya! MAHKOTA UPAS!" },
    ],
  },
  walangkaca: {
    name: "Walangkaca", title: "Sembah Kaca Patri", lv: 24, hp: 232, el: "Kaca",
    panggil: "Walangkaca, pantulkan cahayamu!", tumbang: "Walangkaca pecah berderai. Coba rapatkan cerminnya lebih dulu.",
    gaya: { inti: "#4cc2a8", panas: "#fff0c4", pal: "kaca", rim: [0.6, 1, 0.88], suara: "walangkaca", tubuh: { near: 0.62, blob: 2.1, height: 2.2, glow: 1.1 } },
    moves: [
      { id: "beling", name: "Sabit Beling", el: "Kaca", power: 46, energy: 30, desc: "Melompat, menukik, lalu menebas tembus badan lawan. Tekan tepat saat ia di puncak lompatan.", shout: "Jangan berkedip. Sabit Beling!" },
{ id: "teratai", name: "Teratai Kaca", el: "Kaca", power: 72, energy: -30, desc: "Teratai raksasa mekar di bawah lawan. Tekan secepatnya supaya kelopaknya mengatup.", shout: "Mekarlah, lalu katupkan! Teratai Kaca!" },
      { id: "cermin", name: "Kulit Cermin", el: "Kaca", power: 0, energy: 25, tag: "Pertahanan naik", desc: "Tahan sampai semua pecahan kembali utuh, lepas saat emas.", shout: "Yang pecah, kembalilah. Kulit Cermin." },
      { id: "jendela", name: "Jendela Kiamat", el: "Kaca", power: 142, energy: -100, tag: "Pamungkas", desc: "Lawan diseret ke dunia cermin. Tekan berulang untuk mempercepat serangan, lalu tekan tepat di tebasan terakhir.", shout: "Tidak ada jalan keluar. JENDELA KIAMAT!" },
    ],
  },
  badawatu: {
    name: "Badawatu", title: "Penjaga Candi", lv: 26, hp: 380, el: "Batu",
    panggil: "Bangun, Badawatu!", tumbang: "",
    gaya: { inti: "#2ff0cf", panas: "#eafffa", pal: "batu", rim: [0.15, 1, 0.85], suara: "roarRhino", tubuh: { near: 1.0, blob: 3.9, height: 2.7 } },
    moves: [
      { id: "hantam", name: "Hantaman Candi", el: "Batu", power: 52, energy: 30, desc: "", shout: "Remukkan dia, Badawatu." },
      { id: "duri", name: "Duri Bumi", el: "Bumi", power: 60, energy: 20, desc: "", shout: "Bumi, bangkitlah!" },
      { id: "kulit", name: "Kulit Andesit", el: "Batu", power: 0, energy: 25, desc: "", tag: "Pertahanan naik", shout: "Keraskan tubuhmu." },
      { id: "murka", name: "Murka Gunung", el: "Bumi", power: 118, energy: -100, desc: "", tag: "Pamungkas", shout: "Rasakan... MURKA GUNUNG!" },
    ],
  },
};
export const LAWAN = "badawatu";
/** monster milik satu sisi; pemain mengikuti trainer yang dipilih. */
/** lembar monster yang hanya muncul liar di hutan; dimuat bersama yang lain. */
export const LIAR_SAJA = ["sarpana"];
export const tim: { /** monster tangkapan yang sedang maju. */ aktif: string | null; /** monster liar yang sedang dihadapi. */ liar: string | null; /** monster pertama yang dipilih di altar Ki Wana; kosong = bawaan trainer. */ awal: string | null } = { aktif: null, liar: null, awal: null };
export const monsterId = (side: Side, trainer: string) => (side === "enemy" ? (tim.liar ?? LAWAN) : (tim.aktif ?? tim.awal ?? TRAINERS[trainer]?.monster ?? "singabara"));
export const monsterOf = (side: Side, trainer: string) => MONSTERS[monsterId(side, trainer)];

/** trainer yang bisa dipilih + lawan. Kunci = nama lembar sprite dan potret. */
export interface TrainerInfo {
  /** kunci di MONSTERS; kosong = singabara. */
  monster?: string;
  name: string; role: string; bio: string; open: string; win: string; lose: string; poke: string[];
}
export const TRAINERS: Record<string, TrainerInfo> = {
  damar: { name: "Damar", role: "Pendaki muda", bio: "Datang cuma membawa jaket, bekal, dan seekor singa api.", open: "Jauh-jauh mendaki, masa disuruh pulang?", win: "Tuh, kan. Bisa.", lose: "Oke. Yang itu sakit.", poke: ["Tenang. Lihat kakinya, bukan mukanya.", "Napas dulu. Baru serang."] },
  jingga: { monster: "layangga", name: "Jingga", role: "Kurir desa", bio: "Tasnya penuh surat titipan orang. Yang terakhir beralamat di balik gunung.", open: "Suratnya harus sampai hari ini, Ki. Lewat sini paling dekat.", win: "Tepat waktu. Tanda tangan di sini, Ki.", lose: "Yah... kirimannya telat lagi.", poke: ["Dengar lonceng itu? Layangga sudah siap.", "Buru-buru boleh, salah alamat jangan."] },
  gani: { name: "Gani", role: "Montir keliling", bio: "Percaya semua yang macet bisa dibetulkan. Termasuk jalan yang dijaga badak batu.", open: "Badak batu, ya? Sini, kucari dulu bautnya di mana.", win: "Beres. Tinggal dilap sedikit.", lose: "Sebentar... kayaknya ada yang kupasang terbalik.", poke: ["Dengar bunyinya dulu. Kalau seret, tunggu.", "Kencangkan, baru hantam."] },
  laras: { monster: "merakara", name: "Laras", role: "Peneliti candi", bio: "Sudah membaca semua buku tentang gunung ini. Tidak satu pun menyebut badak batu.", open: "Menurut naskahnya, candinya persis di belakang badak itu, Ki.", win: "Kucatat: badak batu, ternyata bisa dibaca.", lose: "Halaman yang ini... tidak usah ditulis.", poke: ["Sebentar, kucatat dulu.", "Merakara sudah hafal semua naskah di candi ini. Aku belum."] },
  wira: { name: "Wira", role: "Pengawal kafilah", bio: "Selalu berjalan paling belakang. Ia menghitung langkah sampai semua orang tiba di rumah.", open: "Rombonganku masih di seberang, Ki. Aku harus menjemput mereka.", win: "Jalannya aman. Ayo, kita jemput yang lain.", lose: "Aku masih bisa berdiri. Beri aku sebentar.", poke: ["Dengar gesekan batunya? Dia mau menerjang.", "Singabara, tunggu aba-abaku."] },
  wana: { name: "Ki Wana", role: "Penjaga rimba", bio: "Ia membawa benih dari setiap hutan yang pernah dilaluinya. Di tanah yang tandus, tongkatnya berakar.", open: "Ki Arga, ada akar yang merintih di bawah batu ini. Kau dengar juga?", win: "Beri ia sedikit ruang, Ki. Besok tunasnya akan muncul.", lose: "Rupanya aku harus belajar mendengar lebih lama.", poke: ["Dengarkan tanahnya.", "Tunggu sampai debunya turun."] },
  surya: { name: "Raden Surya", role: "Putra mahkota", bio: "Ia meninggalkan keraton untuk mencari tahu kenapa mata air desanya mengering.", open: "Izinkan aku memeriksa hulu sungai, Ki. Sawah di bawah sudah retak.", win: "Terima kasih, Ki. Sekarang, tunjukkan jalan ke mata air itu.", lose: "Aku terlalu terburu-buru. Boleh aku berguru padamu, Ki?", poke: ["Singabara, ikuti gerak tanganku.", "Tunggu sampai ia mengangkat kaki depannya."] },
  raka: { name: "Raka", role: "Penjinak muda", bio: "Nekat, cepat panas, dan belum pernah mundur dari duel.", open: "Gunung setinggi apa pun tetap bisa dibakar dari puncaknya.", win: "Hah! Kubilang juga apa!", lose: "Sial... kita latihan lagi besok.", poke: ["Fokus. Lihat gerak bahunya.", "Kapan pun kau siap!"] },
  sekar: { name: "Sekar", role: "Peramu tanaman", bio: "Tenang di luar, tapi tak pernah lupa siapa yang menginjak kebunnya.", open: "Permisi, Ki. Aku cuma butuh lumut dari puncak. Dan jalan lewat.", win: "Nah, sekarang boleh aku ambil lumutnya?", lose: "Aku... salah menakar.", poke: ["Napasmu diatur dulu.", "Hati-hati, lantainya licin."] },
  banyu: { name: "Banyu", role: "Anak nelayan", bio: "Membaca lawan seperti membaca ombak.", open: "Ombak besar saja kulewati, masa batu tidak?", win: "Laut mengajariku sabar. Dan memukul balik.", lose: "Ombaknya kegedean kali ini.", poke: ["Tunggu arusnya balik...", "Sekarang airnya tenang."] },
  kenanga: { name: "Nyi Kenanga", role: "Penari topeng", bio: "Setiap jurusnya punya hitungan. Hitungan keempat paling sakit.", open: "Tarian ini hanya punya satu akhir, Ki.", win: "Dan... tirai ditutup.", lose: "Langkahku meleset satu ketukan.", poke: ["Satu, dua, tiga...", "Ikuti iramanya."] },
  bima: { name: "Bima", role: "Jawara kampung", bio: "Bicara sedikit, pukul banyak.", open: "Minggir, atau kupindahkan.", win: "Selesai.", lose: "Hmph. Kau kuat, Ki.", poke: ["Hmph.", "Pukul yang keras."] },
  kiarga: { name: "Ki Arga", role: "Penjaga gunung", bio: "", open: "Banyak yang datang menantang gunung ini. Tak satu pun pulang sebagai pemenang.", win: "Gunung tidak pernah terburu-buru.", lose: "Heh... akhirnya ada yang pantas lewat.", poke: ["Ragu, Nak?", "Batu tidak punya rasa takut."] },
};
/** tokoh utama sudah ditentukan ceritanya (Damar, si arkeolog). `true` = layar judul menampilkan menu pilih trainer lagi. */
export const PILIH_TRAINER = false;
export const PICK = ["damar", "jingga", "gani", "laras", "raka", "sekar", "banyu", "kenanga", "bima", "wira", "surya", "wana"];
/** urutan kolom di lembar potret; sama dengan FACES di tools/sprites/portraits.ts. */
export const MOODS = ["biasa", "bicara", "kedip", "serius", "teriak", "senang", "sedih"] as const;
export type Mood = (typeof MOODS)[number];

export type Grade = "perfect" | "good" | "miss";
export interface AkhirLiar { jenis: "tangkap" | "menang" | "kalah" | "kabur"; liar: Liar; kartu: number }
/** ajakan menekan tombol di tengah adegan. */
export interface Prompt { id: number; kind: "serang" | "tangkis" | "gempur" | "tulis" | "bidik" | "ingat" | "tahan"; grade: Grade | null; early?: boolean; teks?: string }

export interface Fighter { hp: number; max: number; energy: number; atk: number; def: number; cap?: number }
export const MAKS_CAP = 3;
export const daya = (m: Move, f: Fighter) => m.power + (m.perCap ?? 0) * (f.cap ?? 0);
export interface Popup { id: number; x: number; y: number; text: string; kind: "dmg" | "crit" | "buff" | "miss" }
/** batas sudut turun kamera map yang bisa diatur pemain (derajat): 15 = nyaris sejajar tanah, 45 = dari atas. */
export const SUDUT = { min: 15, max: 45, awal: 22 };
export interface UiState {
  phase: "loading" | "title" | "peta" | "scene" | "menu" | "win" | "lose" | "error";
  progress: number;
  /** yang sedang dimuat, untuk layar muat. */
  tahap: string;
  /** layar tunggu di pintu map yang belum selesai dibangun. */
  susun: { teks: string; k: number } | null;
  hud: boolean;
  bars: boolean;
  player: Fighter;
  enemy: Fighter;
  trainer: string;
  line: { face: string; text: string; mood: Mood; side: Side } | null;
  cutin: { face: string; side: Side } | null;
  prompt: Prompt | null;
  /** hitungan tekan tepat berturut-turut. */
  streak: number;
  card: { name: string; el: string; big: boolean } | null;
  popups: Popup[];
  /** balon bicara di map; ekornya mengikuti kepala pembicara. */
  balon: { id: number; nama: string; teks: string; pilihan?: string[]; /** ditutup adegannya sendiri; pemain hanya membaca. */ otomatis?: boolean } | null;
  /** kartu suci dan monster yang tertangkap. */
  kantong: Kantong;
  /** monster liar yang sedang dihadapi, dan akhir pertemuannya. */
  liar: Liar | null;
  akhir: AkhirLiar | null;
  /** papan tim terbuka di map. */
  papan: boolean;
  /** kalimat ajakan yang bukan orang (altar). */
  ajakan: string | null;
  /** nama orang di dekat pemain yang bisa diajak bicara. */
  ajak: string | null;
  /** papan nama tempat saat baru masuk map. */
  tempat: { nama: string; sub: string } | null;
  /** tujuan pemain di map. */
  tugas: string | null;
  /** cerita awal di situs galian: pemain belum punya monster, jadi tombol timnya belum ada. */
  prolog: boolean;
  /** jalan cerita: `kosong` = pemain belum punya monster, `awal` = monster pertama yang dipilihnya. */
  cerita: { kosong: boolean; awal: string | null; /** id Batu Sapta yang sudah didapat (lihat peta/sapta.ts). */ batu: string[]; /** langkah cerita yang sudah dilewati (lihat peta/tahapAir.ts). */ langkah: string[] };
  /** progres yang tersimpan di peramban, untuk tombol Lanjutkan di layar judul. */
  simpanan: { tempat: string; batu: number } | null;
  /** tiga kartu di altar Ki Wana sedang ditawarkan; `i` = yang sedang dilirik. */
  trio: { isi: string[]; i: number } | null;
  /** keterangan cerita di adegan pembuka. */
  narasi: string | null;
  /** adegan pembuka sedang berjalan dan boleh dilewati. */
  lewati: boolean;
  /** sudut turun kamera map (derajat). */
  kamera: number;
  /** arah kamera map: lurus, atau isometrik menyerong 45 derajat. */
  lurus: boolean;
  /** papan angka LOD (tombol L); null = tersembunyi. */
  lod: (AngkaLod & { segitiga: number; gambar: number }) | null;
  sound: boolean;
  fast: boolean;
  turn: number;
}
const segar = (hp: number, energy: number): Fighter => ({ hp, max: hp, energy, atk: 0, def: 0 });
export const freshFighters = (trainer = "damar", id = monsterId("player", trainer)) => {
  const player = segar(MONSTERS[id].hp, 40);
  if (id === "layangga") player.cap = 0;
  return { player, enemy: segar(monsterOf("enemy", trainer).hp, 20) };
};
export class Store {
  state: UiState = { phase: "loading", progress: 0, tahap: "Membuka peta", susun: null, hud: false, bars: false, ...freshFighters(), trainer: "damar", line: null, cutin: null, prompt: null, streak: 0, card: null, popups: [], balon: null, ajak: null, ajakan: null, kantong: { kartu: 0, isi: [], aktif: -1 }, liar: null, akhir: null, papan: false, tempat: null, tugas: null, narasi: null, lewati: false, prolog: false, simpanan: null, cerita: { kosong: false, awal: null, batu: [], langkah: [] }, trio: null, kamera: SUDUT.awal, lurus: false, lod: null, sound: true, fast: false, turn: 1 };
  private subs = new Set<() => void>();
  subscribe = (f: () => void) => { this.subs.add(f); return () => void this.subs.delete(f); };
  get = () => this.state;
  set(p: Partial<UiState>) { this.state = { ...this.state, ...p }; this.subs.forEach((f) => f()); }
}
