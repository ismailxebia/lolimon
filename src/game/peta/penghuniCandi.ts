/** PENGHUNI CANDI WENING: Nyi Kenanga yang membaca prasasti, dan para Wira yang menjaganya. Busananya data yang sama dengan tokoh aslinya; yang beda hanya geraknya dan tombak di tangan. */
import { kenanga } from "../tokoh/karakter/kenanga";
import { wira } from "../tokoh/karakter/wira";
import type { Karakter, Tempelan } from "../tokoh/templat";
import type { Warga } from "./warga";

/** membaca: tangan kanan menyusuri baris aksara, kepala mengikutinya, lalu mengangguk pelan. */
export const PEMBACA: Karakter = {
  ...kenanga,
  idleKhas: [
    { t: 0.5 },
    { t: 1.1, angguk: -5, toleh: -5, condong: 1, hr: [-3.2, 6, 3], wr: -8, lentik: 0.4 },
    { t: 1.7, angguk: -9, toleh: -10, condong: 2, hr: [-6.6, 14.5, 5.6], wr: -14, lentik: 1 },
    { t: 3.0, angguk: -8, toleh: 7, condong: 2, geser: 0.4, hr: [-1.6, 14, 6], wr: -10, lentik: 1 },
    { t: 3.5, angguk: -5, toleh: -9, condong: 2, hr: [-6.2, 11.6, 5.8], wr: -12, lentik: 1 },
    { t: 4.9, angguk: -4, toleh: 7, condong: 2, geser: 0.4, hr: [-1.4, 11, 6], wr: -8, lentik: 1 },
    { t: 5.4, angguk: -1, toleh: -8, condong: 2.4, hr: [-5.6, 8.6, 5.6], wr: -10, lentik: 1 },
    { t: 6.7, angguk: 1, toleh: 6, condong: 2.4, hr: [-1.2, 8, 5.4], wr: -6, lentik: 1 },
    { t: 7.5, angguk: 5, toleh: 0, condong: 1, hr: [-0.6, 2.6, 2], lentik: 0.4 },
    { t: 8.1, angguk: 8, toleh: -2, teleng: 3, y: -0.4, mata: "tutup" },
    { t: 8.8, angguk: 3, teleng: 1 },
    { t: 9.4 },
  ],
};

/** tombak pusaka, tegak di samping kaki kanan: landean kayu, tunjung perunggu di pangkal, ronce merah, dan bilah daun. */
const X = -17.2, Z = 6.2, kaki = { tulang: "telapakR" } as const;
const tombak: Tempelan[] = [
  { ...kaki, huruf: "q", ruas: [[X, 79, Z, 1.45], [X, 4, Z, 1.35]] },
  { ...kaki, huruf: "C", ruas: [[X, 81, Z, 1], [X, 76.5, Z, 1.75]] },
  { ...kaki, huruf: "C", ruas: [[X, 5.6, Z, 1.9], [X, 2, Z, 1.5]] },
  { ...kaki, huruf: "L", ruas: [[X, 6.4, Z, 2.2], [X - 0.5, 10.4, Z - 0.4, 2.7], [X - 0.8, 13.6, Z - 0.6, 1]], ayun: 0.4 },
  { ...kaki, huruf: "w", ruas: [[X, 1.6, Z, 1.3], [X, -4, Z, 2.9], [X, -9, Z, 2.1], [X, -14.5, Z, 0.6]], skala: [1, 1, 0.6], siku: 0.8 },
  { ...kaki, huruf: "v", ruas: [[X, 0.6, Z, 0.75], [X, -11, Z, 0.6]], skala: [0.7, 1, 2.4], garis: false },
];
/** penjaga: Wira dengan tombak. Tangan kanannya menggenggam landean, jadi gerak jaganya hanya di kepala, bahu, dan berat badan. */
export const PENJAGA: Karakter = {
  ...wira,
  genggam: {
    geser: [-6.2, 14.2, 2.2],
    pola: ["RgkgsrkkSg", "rSrssssrsS", "rSrsssggrg", "grrssrrksS", "RRkRgrkkgR"],
  },
  idleKhas: [
    { t: 1.2 },
    { t: 1.8, toleh: -16, angguk: -1 },
    { t: 2.3, toleh: -31, putar: -3, angguk: 1, mata: "tajam" },
    { t: 3.7, toleh: -33, putar: -3, angguk: 1, mata: "tajam" },
    { t: 4.4, toleh: -6, angguk: 2 },
    { t: 5.0, toleh: 18, putar: 2, angguk: 0, mata: "tajam" },
    { t: 6.4, toleh: 21, putar: 2, angguk: 0, mata: "tajam" },
    { t: 7.1, toleh: 3, angguk: 5, y: -0.5, mata: "tutup" },
    { t: 7.8, angguk: -1 },
    { t: 8.4 },
  ],
  gerak: { talk: "idle" },
  tempel: [...wira.tempel!, ...tombak],
};

const JAGA = "wira", N = "Wira Penjaga";
/** letak setempat candi. `badan` memilih data tokohnya. */
export const PENGHUNI: (Warga & { badan: Karakter; fase: number })[] = [
  { id: "kenanga", badan: PEMBACA, fase: 0, x: -0.78, z: -7.24, hadap: 2.63, gerak: "idleKhas", kata: {
    awal: ["Sst... baris ketiga ini hitungan tari. Satu, dua, tiga, lalu batunya diam.", "Para Wira menemaniku kemari. Kata mereka, reruntuhan senang menelan orang yang sendirian.", "Kalau kamu pelan-pelan, hurufnya menyala. Coba baca juga."],
    win: ["Gerbang Ki Arga terbuka, dan hurufnya langsung lebih terang. Itu ulahmu, ya?", "Baris terakhirnya baru bisa kubaca sekarang. Isinya ucapan selamat datang."],
    lose: ["Prasasti ini juga menulis soal kalah. Katanya, itu cuma jeda di antara dua hitungan.", "Duduklah di tepi sendang. Airnya bagus untuk kaki yang gemetar."],
  } },
  { id: JAGA, nama: N, badan: PENJAGA, fase: 0.1, x: -1.95, z: -4.6, hadap: -0.25, gerak: "idleKhas", kata: { awal: ["Pelankan suaramu. Nyi Kenanga sedang membaca."], win: ["Kamu yang membuka gerbang itu? Silakan lewat."], lose: ["Napasmu masih berat. Di sini aman, kami yang jaga."] } },
  { id: JAGA, nama: N, badan: PENJAGA, fase: 0.62, x: 1.95, z: -4.6, hadap: 0.25, gerak: "idleKhas", kata: { awal: ["Sudah dua hari ia di depan batu itu. Kami bergantian membawakan makan."], win: ["Nyi Kenanga menunggumu. Ia ingin mengucapkan selamat."], lose: ["Kalah bukan alasan untuk pulang. Kami juga pernah."] } },
  { id: JAGA, nama: N, badan: PENJAGA, fase: 0.36, x: -1.95, z: 0.48, hadap: -0.2, gerak: "idleKhas", kata: { awal: ["Tangga ini kami jaga dari pagi. Yang lewat baru kamu dan seekor kadal."], win: ["Langkahmu berubah sejak dari gerbang. Lebih tenang."], lose: ["Minum dulu dari pancuran naga. Airnya dingin."] } },
  { id: JAGA, nama: N, badan: PENJAGA, fase: 0.84, x: 1.95, z: 0.48, hadap: 0.2, gerak: "idleKhas", kata: { awal: ["Naga itu tidak menggigit. Aku sudah memeriksanya. Dua kali."], win: ["Selamat. Nyi Kenanga ada di depan prasasti."], lose: ["Monstermu lelah. Biarkan ia main air sebentar."] } },
];
