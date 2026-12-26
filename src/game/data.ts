export type Side = "player" | "enemy";
export interface Move {
  id: string;
  name: string;
  el: "Bara" | "Surya" | "Batu" | "Bumi" | "Tinta" | "Aksara" | "Angin";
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
  inti: string; panas: string; pal: "api" | "batu" | "tinta" | "angin";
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
export const monsterId = (side: Side, trainer: string) => (side === "enemy" ? LAWAN : (TRAINERS[trainer]?.monster ?? "singabara"));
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
  raka: { name: "Raka", role: "Penjinak muda", bio: "Nekat, cepat panas, dan belum pernah mundur dari duel.", open: "Gunung setinggi apa pun tetap bisa dibakar dari puncaknya.", win: "Hah! Kubilang juga apa!", lose: "Sial... kita latihan lagi besok.", poke: ["Fokus. Lihat gerak bahunya.", "Kapan pun kau siap!"] },
  sekar: { name: "Sekar", role: "Peramu tanaman", bio: "Tenang di luar, tapi tak pernah lupa siapa yang menginjak kebunnya.", open: "Permisi, Ki. Aku cuma butuh lumut dari puncak. Dan jalan lewat.", win: "Nah, sekarang boleh aku ambil lumutnya?", lose: "Aku... salah menakar.", poke: ["Napasmu diatur dulu.", "Hati-hati, lantainya licin."] },
  banyu: { name: "Banyu", role: "Anak nelayan", bio: "Membaca lawan seperti membaca ombak.", open: "Ombak besar saja kulewati, masa batu tidak?", win: "Laut mengajariku sabar. Dan memukul balik.", lose: "Ombaknya kegedean kali ini.", poke: ["Tunggu arusnya balik...", "Sekarang airnya tenang."] },
  kenanga: { name: "Nyi Kenanga", role: "Penari topeng", bio: "Setiap jurusnya punya hitungan. Hitungan keempat paling sakit.", open: "Tarian ini hanya punya satu akhir, Ki.", win: "Dan... tirai ditutup.", lose: "Langkahku meleset satu ketukan.", poke: ["Satu, dua, tiga...", "Ikuti iramanya."] },
  bima: { name: "Bima", role: "Jawara kampung", bio: "Bicara sedikit, pukul banyak.", open: "Minggir, atau kupindahkan.", win: "Selesai.", lose: "Hmph. Kau kuat, Ki.", poke: ["Hmph.", "Pukul yang keras."] },
  kiarga: { name: "Ki Arga", role: "Penjaga gunung", bio: "", open: "Banyak yang datang menantang gunung ini. Tak satu pun pulang sebagai pemenang.", win: "Gunung tidak pernah terburu-buru.", lose: "Heh... akhirnya ada yang pantas lewat.", poke: ["Ragu, Nak?", "Batu tidak punya rasa takut."] },
};
export const PICK = ["damar", "jingga", "gani", "laras", "raka", "sekar", "banyu", "kenanga", "bima"];
/** urutan kolom di lembar potret; sama dengan FACES di tools/sprites/portraits.ts. */
export const MOODS = ["biasa", "bicara", "kedip", "serius", "teriak", "senang", "sedih"] as const;
export type Mood = (typeof MOODS)[number];

export type Grade = "perfect" | "good" | "miss";
/** ajakan menekan tombol di tengah adegan. */
export interface Prompt { id: number; kind: "serang" | "tangkis" | "gempur" | "tulis" | "bidik" | "ingat" | "tahan"; grade: Grade | null; early?: boolean; teks?: string }

export interface Fighter { hp: number; max: number; energy: number; atk: number; def: number; cap?: number }
export const MAKS_CAP = 3;
export const daya = (m: Move, f: Fighter) => m.power + (m.perCap ?? 0) * (f.cap ?? 0);
export interface Popup { id: number; x: number; y: number; text: string; kind: "dmg" | "crit" | "buff" | "miss" }
export interface UiState {
  phase: "loading" | "title" | "peta" | "scene" | "menu" | "win" | "lose" | "error";
  progress: number;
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
  balon: { id: number; nama: string; teks: string; pilihan?: string[] } | null;
  /** nama orang di dekat pemain yang bisa diajak bicara. */
  ajak: string | null;
  /** papan nama tempat saat baru masuk map. */
  tempat: { nama: string; sub: string } | null;
  /** tujuan pemain di map. */
  tugas: string | null;
  sound: boolean;
  fast: boolean;
  turn: number;
}
const segar = (hp: number, energy: number): Fighter => ({ hp, max: hp, energy, atk: 0, def: 0 });
export const freshFighters = (trainer = "damar") => {
  const player = segar(monsterOf("player", trainer).hp, 40);
  if (monsterId("player", trainer) === "layangga") player.cap = 0;
  return { player, enemy: segar(monsterOf("enemy", trainer).hp, 20) };
};
export class Store {
  state: UiState = { phase: "loading", progress: 0, hud: false, bars: false, ...freshFighters(), trainer: "damar", line: null, cutin: null, prompt: null, streak: 0, card: null, popups: [], balon: null, ajak: null, tempat: null, tugas: null, sound: true, fast: false, turn: 1 };
  private subs = new Set<() => void>();
  subscribe = (f: () => void) => { this.subs.add(f); return () => void this.subs.delete(f); };
  get = () => this.state;
  set(p: Partial<UiState>) { this.state = { ...this.state, ...p }; this.subs.forEach((f) => f()); }
}
