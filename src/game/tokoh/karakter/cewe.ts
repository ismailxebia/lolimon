/**
 * ATURAN KETAT TOKOH CEWE. Kepala tokoh cewe tidak digambar lagi, dirakit dari sini:
 *  1. Kepala = kepala Damar, disalin utuh: bentuk, cat kulit, mulut, dagu, hidung, warna kulit.
 *  2. Mata dan alis = mata Laras versi 1: polanya, letaknya, dan kelima ekspresinya. Yang boleh beda antartokoh hanya warnanya (`mata`).
 *  3. Rambut = selubung di luar kepala, dari gambar rambut tokoh itu sendiri. Rambut tidak pernah ikut membentuk muka.
 * Pemakaian: `{ ...tokoh, ...kepalaCewe(tokoh) }`, `tokoh` = data dengan gambar kepala berikut rambutnya. Contoh: laras2.ts.
 */
import type { Art, Karakter, Tambahan } from "../templat";
import { damar } from "./damar";
import { laras } from "./laras";

const { wajah: muka, warna: kulit, warnaBagian } = damar, { wajah: mata } = laras;
const { k: _k, h: _h, j: _j, ...bukanRambut } = { ...kulit, ...warnaBagian?.kepala };
/** mata dan alis Laras versi 1, dipetik dari gambarnya sendiri. */
const raut: Art = laras.gambar.kepala.flatMap(([b, c, t]) => [mata.mataDekat, mata.alisDekat, mata.mataJauh, mata.alisJauh].flatMap(([b0, b1, c0, c1]): Art => (b < b0 || b > b1 ? [] : [[b, c0, t.slice(c0 - c, c1 - c + 1)]])));
/** jidat dan tempurung di bawah rambut, pengganti poni Damar. */
const jidat: Art = [[4, 13, "KKKKKKK"], [5, 11, "KKKKKKKKKKK"], [6, 10, "KKKKKKKKKKKKK"], [7, 9, "KKKKKKKKKKKKKKK"], [8, 8, "KKKKKKKKKKKKKKKKK"], [9, 8, "KKKKKKKKKKKKKKKKK"], [10, 8, "RsssssssssssssssR"], [11, 8, "RsssssssssssssssR"], [12, 7, "RssssssssssssssssR"], [13, 7, "RsssssssssssssssssR"]];

/** warna mata. Kosong = cokelat Laras. `alis` biasanya sama dengan celah rambutnya (K). */
export interface WarnaMata { bulu?: string; iris?: string; irisTerang?: string }

/** kepala tokoh cewe. `rambut` harus punya huruf tambahan H (rambut teduh) dan K (celah rambut, juga warna alis). */
export function kepalaCewe(rambut: Karakter, warnaMata: WarnaMata = {}): Pick<Karakter, "warna" | "warnaBagian" | "tambahan" | "muka" | "sudut" | "gambar" | "wajah" | "telinga" | "sudutTelinga" | "hidung" | "garisMuka" | "dahi" | "geserTelinga" | "sisi" | "rambut" | "profil" | "tebal" | "selubung"> {
  const huruf = (h: "E" | "I", w?: string): Tambahan => ({ ...laras.tambahan![h], ...(w && { warna: w }) }), { s, S, r, g, R } = kulit, { w, x, i } = laras.warna;
  for (const h of ["H", "K"]) if (!rambut.tambahan?.[h]) throw new Error(`Kepala cewe ${rambut.nama}: huruf tambahan ${h} (warna rambut) belum ada`);
  return {
    warna: { ...rambut.warna, s, S, r, g, R, D: R },
    warnaBagian: { ...rambut.warnaBagian, kepala: { ...bukanRambut, w, x, i: warnaMata.iris ?? i } },
    tambahan: { ...rambut.tambahan, E: huruf("E", warnaMata.bulu), I: huruf("I", warnaMata.irisTerang) },
    muka: damar, sudut: damar.sudut,
    gambar: { ...rambut.gambar, kepala: [...jidat, ...damar.gambar.kepala.filter(([b]) => b >= 14), ...raut] },
    wajah: {
      mataDekat: mata.mataDekat, alisDekat: mata.alisDekat, mataJauh: mata.mataJauh, alisJauh: mata.alisJauh, jarakMata: mata.jarakMata, depanMata: mata.depanMata,
      rautMata: mata.rautMata, mataSepasang: mata.mataSepasang, sempit: mata.sempit,
      // mulut Damar. Yang terbuka tanpa bingkai bawah, supaya dagunya tidak hilang saat loncat
      mulut: muka.mulut, rautMulut: [muka.rautMulut[0], [[21, 18, "oo"]], [[20, 17, "RwwR"], [21, 18, "oo"]]], mulutSamping: [[20, 18, "ww"], [21, 18, "oo"]],
    },
    telinga: damar.telinga, sudutTelinga: damar.sudutTelinga, hidung: damar.hidung, garisMuka: damar.garisMuka, dahi: damar.dahi, geserTelinga: damar.geserTelinga,
    sisi: Object.fromEntries([10, 11, 12, 13].map((b) => [b, "s".repeat(18) + "K".repeat(14)])),
    rambut: () => "K",
    profil: Object.fromEntries(Object.entries(damar.profil).filter(([b]) => +b >= 14)),
    tebal: { ...rambut.tebal, kepala: [[4, 4.6, 5], [5, 6.2, 6.8], [6, 7.4, 8], [8, 8.7, 9.2], [10, 9.3, 9.8], [12, 9.4, 10.2], ...damar.tebal.kepala.filter(([b]) => b >= 14)] },
    selubung: rambut,
  };
}
