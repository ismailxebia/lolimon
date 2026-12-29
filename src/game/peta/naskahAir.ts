/**
 * NASKAH TIGA AIR: babak sebelum dan sesudah Batu Tirta.
 *  Sebelum: Nyi Kenanga memberi kendi, lalu pemain mengisinya di hulu (hutan), di sawah (lembah), dan di hilir (desa).
 *  Sesudah: air di sawah Kang Wiji pergi, dan Raden Surya mengikuti jejaknya sampai ke pemain.
 */
export const KENDI = {
  buka: "Pelan-pelan jalannya. Prasasti ini tidak suka dibaca terburu-buru.",
  tanya: "Apa di situ ada kata Batu Sapta, Nyi? Aku mencari tujuh.",
  ada: ["Ada satu. Namanya Batu Tirta, dan letaknya dekat sekali.", "Di dasar sendang ini. Tapi naganya tidak menyerahkannya begitu saja. Dengar syaratnya."],
  baris: "“Tiga air dari satu gunung: yang baru lahir, yang bekerja, dan yang pulang.”",
  bantah: "Sendang ini kan penuh air. Kenapa tidak diambil dari sini saja?",
  jawab: ["Karena yang diuji bukan airnya. Naga ingin tahu seberapa jauh kamu mau berjalan.", "Bawalah kendiku. Air lahir di hulu hutan, bekerja di sawah, lalu pulang lewat desa di hilir."],
  pesan: ["Di Lembah Banyu Undak, temui Kang Wiji. Di Desa Bambu, temui Pak Saka di dekat kincir.", "Mintalah baik-baik. Mereka mengenal airnya lebih lama daripada batu ini berdiri."],
  pamit: "Tiga air dari satu gunung. Aku berangkat, Nyi.",
};
/** Nyi Kenanga selama kendinya belum penuh, menurut air yang masih kurang. */
export const KENANGA_TUNGGU = ["Kendinya belum penuh. Yang baru lahir, yang bekerja, dan yang pulang, ingat?", "Ikuti saja kalinya dari hulu ke hilir. Air tidak pernah salah jalan."];

export const HULU = {
  haus: "Dingin sekali. Airnya baru keluar dari batu.",
  curiga: "Tunggu. Rumputnya bergerak.",
  usai: "Tenang. Aku cuma minta sekendi, sisanya tetap milikmu.",
  gagal: "Penunggu hulu masih berjaga di sini.",
};

export const SAWAH = {
  minta: ["Air sawah untuk naga di candi? Wah, baru kali ini airku diundang.", "Boleh saja. Tapi lihat, petakku kering sejak subuh. Hujan semalam menyeret ranting ke tiga pintu air.", "Lututku sedang tidak mau diajak naik turun. Tolong bukakan ketiganya, nanti kendimu kuisi sampai luber."],
  tunggu: ["Pintu airnya di tepi jalan. Satu di atas, satu di dekat sini, satu lagi di bawah.", "Angkat papannya, sisanya biar air yang bekerja."],
  buka: ["Satu terbuka.", "Dua terbuka.", "Ketiganya terbuka. Kang Wiji melambai dari tepi sawah."],
  panen: ["Dengar itu? Suara paling enak di dunia, setelah nasi mendidih.", "Air dari petak atas turun ke tengah, dari tengah turun ke bawah. Tidak ada yang mengambil lebih dulu."],
  isi: "Ini, kendimu. Air yang sudah bekerja. Agak keruh, tapi jujur.",
  balas: "Terima kasih, Kang. Nanti kukabari hasilnya.",
  janji: "Awas kalau tidak. Aku penasaran naga minumnya bagaimana.",
};

export const DESA = {
  saka: ["Air yang pulang? Ah, itu istilah lama. Mbahku yang suka bilang begitu.", "Sesudah memutar kincir ini, airnya turun lewat belakang rumah-rumah dan bertemu kali besar di dekat titian. Di situ ia pulang.", "Kebetulan kamu turun. Titip beras ini untuk Ranti di bawah, ya. Dari tadi dia menunggu."],
  sakaTunggu: ["Ranti biasanya mondar-mandir di dekat warung. Berasnya jangan sampai basah, ya."],
  ranti: ["Berasnya datang! Tadinya syukuran nanti malam mau kuganti ubi semua.", "Air untuk Nyi Kenanga? Ambil di samping titian, di tempat dua airnya bertemu.", "Kata orang sini, kalau dua air bertemu, sampaikan satu harapan. Diam-diam saja."],
  rantiTunggu: ["Di samping titian, ya. Yang airnya berputar pelan, itu tempatnya."],
  tepi: "Air dari kincir bertemu air dari kali. Di sini rupanya mereka pulang.",
  harap: "Semoga jalan pulangku juga setenang ini.",
};

/** judul kecil tiap kali kendi terisi. */
export const NAMA_AIR = { hulu: "Air yang Baru Lahir", sawah: "Air yang Bekerja", desa: "Air yang Pulang" } as const;

/** AIR YANG PERGI: Kang Wiji, Batu Tirta, dan Raden Surya di tikungan sawah. */
export const PERGI = {
  sapa: "Nah, ini orangnya! Bagaimana? Naganya suka airku?",
  lapor: "Suka sekali, Kang. Lihat apa yang dia kembalikan.",
  kagum: ["Wah. Warnanya persis air pagi di petak paling atas.", "Berarti sawahku pernah diminum naga. Cucuku tidak akan percaya."],
  sepi: "Tunggu dulu. Kok sepi?",
  dengar: "Kodoknya diam semua.",
  surut: ["Petak atas...", "Yang tengah juga...", "Semuanya. Airnya habis semuanya."],
  denyut: "Batunya berdenyut. Setiap kali airnya turun, batunya berdenyut.",
  larang: "Jangan ada yang menginjak pematang.",
  jejak: ["Aku mengikuti jejak basah ini sejak dari candi. Di bawah matahari begini, dan tidak kering-kering.", "Jejaknya berhenti tepat di kakimu."],
  kenal: "Raden Surya. Aku menjaga mata air di lereng ini.",
  aku: "Aku yang mengambil batunya, Raden. Dari dasar sendang.",
  bela: "Raden, anak ini yang membukakan pintu airku tadi. Orang yang mau mencuri air tidak repot-repot begitu.",
  bukan: ["Aku tidak bilang mencuri. Aku bilang ada akibatnya.", "Batu Sapta bukan perhiasan. Tujuh batu itu pasak yang menahan air di gunung ini. Satu dicabut, airnya mencari jalan lain."],
  kembali: "Kalau begitu kukembalikan sekarang juga.",
  tidak: ["Sudah kucoba dengan mata air lain. Yang sudah lepas tidak bisa ditancapkan sendirian.", "Diam sebentar. Dengarkan tanahnya."],
  turun: "Airnya tidak hilang. Ia turun, jauh ke bawah Desa Bambu.",
  wiji: ["Berarti airnya tidak marah. Dia cuma pergi.", "Yang pergi biasanya bisa dijemput."],
  janji: "Akan kujemput, Kang. Sampai petak paling atas.",
  pamit: ["Carilah tempat airnya berkumpul. Aku ke gerbang dulu, ada yang harus kutanyakan pada Ki Arga.", "Dan simpan batu itu baik-baik. Mulai sekarang bukan cuma kamu yang mencarinya."],
};
/** warga sesudah air pergi. */
export const KATA_SURUT: Record<string, string[]> = {
  wiji: ["Tanahnya mulai retak, tapi akarnya masih hidup. Padi itu sabar, asal dijanjikan air.", "Kalau ketemu airnya, bilang petak atas kangen."],
  saka: ["Air kincirku tinggal separuh. Bunyinya jadi aneh, seperti orang mengantuk.", "Anehnya, malam tadi dari arah goa di barat terdengar suara air. Deras sekali."],
  ranti: ["Syukurannya ditunda dulu. Rasanya tidak enak makan enak kalau sawah Kang Wiji kering.", "Coba ke balik rumpun bambu di barat. Pak Saka bilang di sana ada suara air."],
  kenanga: ["Raden Surya sudah kemari. Mukanya seperti prasasti yang salah tulis.", "Baris ini baru kubaca: “Yang mengambil, dialah yang mengantar pulang.” Kurasa itu untukmu."],
};
export const GOA_SURUT = ["Di balik batu ini ada suara air. Deras, dan banyak sekali. Batu Tirta berdenyut makin cepat.", "Tujuh teratai, tujuh batu. Baru satu yang kamu bawa, dan batunya belum mau bergeser."];
