/** PENGHUNI LEMBAH BANYU UNDAK: Kang Wiji, petani yang merawat padinya di tikungan jalan. */
import { wiji } from "../tokoh/karakter/wiji";
import type { Karakter } from "../tokoh/templat";
import type { Warga } from "./warga";

/** letak setempat lembah: di tepi jalan, menghadap petak yang sudah menguning. */
export const PETANI: Warga & { badan: Karakter } = { id: "wiji", nama: "Kang Wiji", badan: wiji, x: -7.75, z: 5.75, hadap: 1.0, gerak: "idleKhas", kata: {
  awal: ["Padi itu suka ditengok. Kalau ditinggal dua hari saja, burungnya datang, padinya merajuk.", "Airnya turun dari petak paling atas. Yang di atas berbagi, yang di bawah kebagian. Begitu saja aturannya.", "Kalau malainya sudah merunduk, artinya sudah berisi. Orang juga begitu, kata mbahku."],
  win: ["Kabar dari gerbang sudah sampai sawah ini. Nanti kubawakan beras baru."],
  lose: ["Gagal panen pernah, menanam lagi juga pernah. Duduk dulu, anginnya enak."],
} };
