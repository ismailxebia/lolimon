/**
 * LARAS v2: kepala Damar, mata Laras versi 1, rambut lapisan sendiri. Kepalanya dirakit di cewe.ts (aturan ketat tokoh cewe); di sini hanya rambut dan baju Laras.
 */
import type { Karakter } from "../templat";
import { kepalaCewe } from "./cewe";
import { laras } from "./laras";

/** rambut Laras. Tepi jidat dari samping (baris 12 dan 13) mundur sampai batas muka Damar; dari baris 14 ke bawah batas itu diikuti sendiri. */
const rambut: Karakter = { ...laras, sisi: { ...laras.sisi, 12: "ssssssssKKhK....................", 13: "sssssssssssK...................." } };

export const laras2: Karakter = {
  ...laras,
  ...kepalaCewe(rambut),
  nama: "Laras",
  // helai di sisi leher mulai lebih ke belakang daripada Laras lama, supaya tidak menyilang pipi
  tempel: [{ tulang: "kepala", huruf: "H", rambut: true, kembar: true, ruas: [[-7.8, 21.5, 0.2, 1.1], [-7.4, 25, 1.2, 1.6], [-6.6, 28.5, 3, 1.6], [-6, 31, 4.4, 1]] }],
};
