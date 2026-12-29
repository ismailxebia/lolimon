/** WARGA kampung: letak, kebiasaan, dan obrolan. Yang sedang dimainkan pemain otomatis tidak muncul sebagai warga. */
export type Hasil = "awal" | "win" | "lose";
export interface Warga {
  id: string; x: number; z: number;
  /** nama di balon bila berbeda dari tokoh aslinya. */
  nama?: string;
  /** arah hadap saat tidak diajak bicara (radian, 0 = ke kamera). */
  hadap: number;
  gerak?: string;
  /** titik yang didatangi bergantian: [x, z, detik berhenti]. */
  rute?: [number, number, number][];
  kata: Record<Hasil, string[]>;
}
export const WARGA: Warga[] = [
  { id: "damar", x: -8.7, z: 7.3, hadap: 1.2, kata: { awal: ["Duduk dulu. Supnya sebentar lagi matang.", "Kalau mau ke gerbang, lewat jembatan terus naik dua tangga."], win: ["Dari sini kelihatan cahayanya. Kamu menang, ya?"], lose: ["Makan dulu. Naik lagi kalau perutmu sudah isi."] } },
  { id: "gani", x: -2.7, z: 6.9, hadap: 0.9, kata: { awal: ["Roda gerobakku seret. Dengar, bunyinya beda di putaran ketiga.", "Badak batu juga begitu. Ada bunyinya sebelum menghentak."], win: ["Badaknya mogok, ya? Biar nanti kucek bautnya."], lose: ["Yang rusak masih bisa dibetulkan. Ayo, coba lagi."] } },
  { id: "jingga", x: -0.5, z: -2.6, hadap: 0.4, rute: [[-0.5, -2.6, 5], [4.9, -1.75, 3], [8.2, -1.95, 4], [4.9, -1.75, 2]], kata: { awal: ["Surat buat rumah ini tidak ada yang terima. Sudah tiga kali kuketuk.", "Penghuninya pasti nonton duel di atas."], win: ["Kabarnya sudah kuantar ke semua rumah. Kamu menang!"], lose: ["Tenang, yang ini tidak kutulis di surat."] } },
  { id: "laras", x: 5.2, z: -5.75, hadap: 2.7, kata: { awal: ["Ukiran di tembok ini cerita badak yang tidur seribu tahun.", "Halaman terakhirnya patah. Mungkin kamu yang melanjutkan."], win: ["Berarti ujung ceritanya begini. Biar kucatat."], lose: ["Di ukirannya, penantang pertama juga kalah. Lalu dia kembali."] } },
  { id: "banyu", x: 9.6, z: 3.55, hadap: Math.PI, kata: { awal: ["Ssst. Ikannya baru mendekat.", "Tunggu riaknya melebar, baru tarik. Menangkis juga begitu."], win: ["Riaknya sampai ke sini. Duel yang bagus."], lose: ["Ikan besar jarang dapat di tarikan pertama."] } },
  { id: "sekar", x: 13.4, z: 5.9, hadap: -0.6, rute: [[13.4, 5.9, 6], [10.4, 7.0, 4], [8.6, 8.4, 5], [10.4, 7.0, 2]], kata: { awal: ["Jalannya di pinggir, ya. Bunganya baru tumbuh.", "Lumut di gerbang itu obat luka. Ambil kalau sempat."], win: ["Kamu bawa lumutnya? Tidak apa-apa. Selamat, ya."], lose: ["Sini, lukanya kubalut dulu."] } },
  { id: "kenanga", x: 6.9, z: -0.95, hadap: 0.1, gerak: "win", kata: { awal: ["Satu, dua, tiga, tahan. Hitungan keempat selalu paling berat.", "Ki Arga juga berhitung. Dengarkan hentakan kakinya."], win: ["Penutup yang indah. Aku tepuk tangan dari sini."], lose: ["Langkahmu bagus. Hitungannya yang terburu-buru."] } },
  { id: "bima", x: 10.7, z: -3.9, hadap: -0.7, gerak: "brace", kata: { awal: ["Hmph. Tangganya licin.", "Pukul yang keras. Itu saja."], win: ["Hmph. Lumayan."], lose: ["Bangun. Lagi."] } },
  { id: "raka", x: 4.7, z: -8.7, hadap: 0.6, gerak: "lose", kata: { awal: ["Jangan ke sana kalau belum siap. Aku baru saja kalah.", "Badaknya tidak capek-capek. Simpan tenagamu buat pamungkas."], win: ["Serius? Kamu menang? Ajari aku!"], lose: ["Kan sudah kubilang. Sini, kalah bareng."] } },
];
export const KI_ARGA = {
  buka: ["Langkahmu terdengar sejak di jembatan, Nak.", "Gerbang ini hanya terbuka untuk yang bisa membuat batu bergerak."],
  tanya: "Kamu siap?",
  siap: "Bagus. Bangunkan gunung ini.",
  nanti: "Gunung tidak pernah terburu-buru. Aku menunggu di sini.",
  /** pemain datang sebelum punya monster. */
  kosong: ["Kamu datang dengan tangan kosong, Nak. Badak batuku tidak bertarung melawan orang.", "Pergilah ke hutan di barat. Ki Wana tahu monster mana yang mau berjalan bersamamu."],
  win: ["Batu itu sudah lama tidak tidur senyenyak ini.", "Gerbangnya terbuka untukmu. Mau mengujinya sekali lagi?"],
  lose: ["Kakimu masih gemetar, tapi kamu kembali. Itu yang jarang.", "Mau coba lagi?"],
};
/** PROLOG: malam di situs galian, sebelum pemain tertarik ke masa lalu. */
export const PROLOG = {
  narasi: { bulan: "Gunung Arga, malam ke-41 penggalian.", turun: "Candi ini tertimbun seribu tahun, dan tak ada yang ingat namanya.", gali: "Satu lapis tanah lagi.", hangat: "Tanahnya hangat.", bentur: "Sekopnya membentur sesuatu.", peripih: "Sebuah peripih. Segelnya belum pernah dibuka.", jawab: "Kartu itu mengenali sentuhannya.", mundur: "Sepuluh tahun. Seratus. Seribu.", utuh: "Candi itu ingat bentuknya.", pintu: "Dan pintunya terbuka." },
  /** kalimat pertama di dekat api unggun, menurut trainer yang dipilih. */
  gumam: {
    damar: "Yang lain sudah tidur. Satu lapis lagi, baru aku menyusul.", gani: "Alat ukurnya berbunyi terus dari tadi. Pasti ada sesuatu di depan tangga itu.", jingga: "Satu kotak galian lagi, terus tidur. Janji. Kali ini beneran.", laras: "Catatan lama menyebut sesuatu dikubur di depan tangga. Malam ini aku periksa.",
    wira: "Jadwal gali selesai jam sembilan. Sekarang jam satu. Sedikit lagi saja.", raka: "Kalau tidak ketemu malam ini, aku yang jadi fosilnya.", sekar: "Tanah di depan tangga itu hangat sejak sore. Aku penasaran.", banyu: "Menggali itu mirip memancing. Yang sabar yang dapat.",
    kenanga: "Reliefnya menunjuk ke depan tangga. Batu tidak pernah berbohong.", bima: "Hmph. Satu lapis lagi.", surya: "Tenda bisa menunggu. Tanah di depan tangga itu tidak.",
  } as Record<string, string>,
};

/** PEMBUKA: portal, jatuh, dan kenapa pemain harus menemui Ki Arga. */
export const PEMBUKA = {
  narasi: ["Lereng yang sama, seribu tahun sebelumnya.", "Pagi ini gerbangnya terbangun, dan memanggil sebuah nama.", "Namamu."],
  /** kata pertama setelah mendarat, menurut trainer yang dipilih. */
  aduh: {
    damar: "Aduh... tadi masih malam. Tendaku mana?", gani: "Aduh. Sekopku mana? Eh, ini di mana?", jingga: "Aduh... kartunya masih utuh. Akunya yang tidak.", laras: "Aduh... kartu itu menyala, candinya utuh, lalu gelap.",
    wira: "Satu, dua... Tunggu. Di mana tim galianku?",
    raka: "Aduh... yang jatuh aku, kan? Bukan langitnya?", sekar: "Aduh... untung jatuh di rumput. Maaf ya, rumput.", banyu: "Aduh... aku yang menggali, kok aku yang ketarik?", kenanga: "Aduh... pendaratan yang buruk. Semoga tidak ada yang lihat.", bima: "Hmph. Tanahnya keras.", surya: "Aduh... matahari? Tadi masih jam satu malam.",
  } as Record<string, string>,
  panggil: "Aku sedang menggali candi. Ada kartu, lalu semuanya berputar mundur.",
  punya: "Cuma kartu ini. Tapi gambarnya sudah hilang.",
  sapta: "Tujuh Batu Sapta, di tujuh tempat.",
  tuan: {
    damar: ["Hei! Kamu tidak apa-apa? Kamu barusan jatuh dari langit!", "Menggali candi? Candinya baru selesai dibangun, lho. Kamu datang dari mana, sih?", "Itu pasti pintu gaib. Asalnya dari gerbang di atas sana. Jalan pulangmu juga lewat situ.", "Penjaganya Ki Arga. Kamu harus mengalahkannya dulu, dan dia bertarung pakai monster. Kamu punya?", "Kosong? Berarti penghuninya tidak ikut ke sini.", "Satu lagi. Pintunya baru mengarah ke masamu kalau tujuh Batu Sapta terkumpul.", "Batunya berpencar ke tujuh tempat. Tapi urus monstermu dulu.", "Cari Ki Wana di hutan, lewat gapura itu. Dia yang merawat monster sejak sebelum aku lahir."],
    gani: ["Woi! Masih utuh? Bunyi jatuhmu lebih keras dari gerobakku!", "Menggali candi? Batunya saja baru dipasang. Kamu ini dari kapan, sih?", "Itu pintu gaib. Sumbernya gerbang di atas sana. Kalau mau pulang, ya lewat situ.", "Yang jaga Ki Arga. Harus kamu kalahkan dulu, dan dia bertarung pakai monster. Kamu punya?", "Kosong, ya. Berarti penghuninya tidak ikut ke sini.", "Satu lagi. Pintunya baru mengarah ke masamu kalau tujuh Batu Sapta terpasang.", "Batunya berpencar ke tujuh tempat. Tapi urus monstermu dulu, baru cari batunya.", "Temui Ki Wana di hutan, lewat gapura itu. Dia yang merawat monster dari dulu."],
  } as Record<string, string[]>,
};

/** selama pemain belum punya monster, sebagian warga menunjukkan jalan ke Ki Wana. */
export const PETUNJUK: Record<string, string[]> = {
  damar: ["Ki Wana ada di hutan barat. Ikuti jalan setapaknya sampai pohon yang paling besar."],
  gani: ["Gapuranya di sebelah barat, dekat perkemahan. Ki Wana biasanya di bawah pohon besar."],
  jingga: ["Alamat Ki Wana gampang. Seberangi jembatan di hutan, lalu ikuti kupu-kupunya."],
  sekar: ["Kebun Ki Wana itu yang paling rimbun di sini. Tolong jangan injak bunganya."],
  raka: ["Kamu mau naik tanpa monster? Aku saja kalah, padahal bawa singa."],
  bima: ["Hmph. Cari monster dulu."],
};

/** KI WANA di kebunnya: pertemuan pertama, lalu memilih satu dari tiga kartu. */
export const KI_WANA = {
  punggung: "Langkahmu belum pernah menginjak hutan ini, Nak.",
  tanya: "Ki Wana? Katanya aku butuh monster untuk bisa pulang.",
  jawab: ["Monster bukan barang yang dibutuhkan. Mereka teman yang memilih ikut.", "Tiga kartu di altar ini sudah lama tidur. Malam tadi ketiganya berdenyut bersamaan.", "Rupanya mereka menunggumu. Berdirilah di sana."],
  bangun: "Bangunlah. Tamu kalian sudah datang.",
  pilih: "Pilih satu. Dua yang lain tetap kujaga.",
  /** kalimat pendek di papan pilihan. */
  sifat: {
    singabara: "Singa kecil yang menyimpan bara di surainya. Berani, dan paling keras pukulannya.",
    merakara: "Merak yang ekornya penuh aksara. Tenang, dan pandai membaca gerak lawan.",
    layangga: "Tupai pengantar surat. Cepat, usil, dan bisa memulihkan diri.",
  } as Record<string, string>,
  sambut: {
    singabara: "Singabara. Kalau kamu ragu, lihat dia. Dia tidak pernah ragu.",
    merakara: "Merakara. Dia membaca lebih banyak daripada kita berdua.",
    layangga: "Layangga. Jangan titip makanan padanya.",
  } as Record<string, string>,
  pesan: ["Sekarang soal tujuh Batu Sapta. Yang pertama tidak jauh. Masuklah lewat ambang batu di timur hutan ini.", "Di baliknya ada Candi Wening. Nyi Kenanga sedang membaca prasastinya, tanyalah padanya.", "Kalau ragu, berlatihlah dulu di rumput tinggi. Kalau kartu sucimu habis, altar ini selalu terbuka."],
  /** obrolan sesudahnya. */
  kata: { awal: ["Dengarkan rumputnya. Yang bergoyang sendiri biasanya sedang menunggumu.", "Dua kartu yang lain titip salam."], win: ["Ki Arga akhirnya duduk juga, ya. Tanahnya terasa lebih ringan."], lose: ["Pohon ini juga pernah patah. Lihat dia sekarang."] },
};

/** sudah punya monster, belum punya batu: ke mana mencarinya. */
export const PETUNJUK_BATU: Record<string, string[]> = {
  wana: ["Ambang batunya di timur, di seberang jembatan. Nyi Kenanga ada di baliknya."],
  gani: ["Wah, sudah ada temannya! Nah, batunya. Coba tanya Nyi Kenanga di Candi Wening, lewat ambang batu di hutan."],
  damar: ["Kalian cocok. Batu pertamanya coba cari di Candi Wening, lewat ambang batu di hutan."],
};
export const SESUDAH_BATU: Record<string, string[]> = {
  kenanga: ["Baris di bawahnya masih kubersihkan. Kalau menyebut batu lain, kamu yang pertama kuberi tahu.", "Naganya terlihat lebih lega, ya?"],
};

/** BATU TIRTA, Batu Sapta pertama, di sendang Candi Wening. */
export const BATU_TIRTA = {
  buka: "Dari bunyinya saja aku tahu. Kendinya penuh.",
  tanya: "Tiga air, Nyi. Dari hulu, dari sawah Kang Wiji, dan dari desa di bawah.",
  jawab: "Berarti baris terakhirnya boleh dibaca. Berdirilah di sampingku. Hurufnya cuma menyala kalau dibaca keras-keras.",
  baris: "\u201cNaga menelan cahaya. Pada hitungan ketiga, airnya mengembalikan yang dititipkan.\u201d",
  tuang: ["Yang baru lahir.", "Yang bekerja.", "Yang pulang."],
  hitung: ["Satu.", "Dua.", "Tiga."],
  dalam: "Itu dia, di dasar sendang. Tapi dalam sekali.",
  lirik: "Sepertinya ada yang lebih berani daripada kita berdua.",
  tunggu: "Sabar. Naga selalu mengembalikan titipannya.",
  tutup: ["Batu Tirta. Ia menyimpan mata air pertama lereng ini.", "Satu sudah pulang, enam masih menunggu. Kabari Kang Wiji, airnya ikut berjasa."],
  pamit: "Terima kasih, Nyi. Satu dari tujuh.",
};
