/** TAHAP TIGA AIR: hitungan murni dari keadaan cerita. Tugas yang tampil, isi kendi, dan petak sawah yang kering semuanya dibaca dari sini. */
import type { UiState } from "../data";

export type Air3 = "hulu" | "sawah" | "desa";
export type Langkah = "kendi" | "hadang" | Air3 | "wiji" | "pintu0" | "pintu1" | "pintu2" | "saka" | "ranti" | "surut" | "goa" | Titian | Pasar;
/** jembatan ke timur: diminta Kang Wiji, diajari Pak Saka, bambunya, rotannya, jembatannya jadi, lalu Watu Peta terbaca. */
export type Titian = "jembatan" | "bilah" | "bambu" | "rotan" | "titian" | "watu";
/** ke Pasar Telaga: roda pedati Pak Karta terpasang, Nyi Sari meminta tolong, tiga bekas Kedipa, lalu dibekali ikan asap. */
export type Pasar = "pedati" | "pasar" | "jejak0" | "jejak1" | "jejak2" | "umpan";
export const JEJAK: Langkah[] = ["jejak0", "jejak1", "jejak2"];
export type Cerita = UiState["cerita"];
export const TIGA: Air3[] = ["hulu", "sawah", "desa"], PINTU: Langkah[] = ["pintu0", "pintu1", "pintu2"];

export const sudah = (c: Cerita, l: Langkah) => c.langkah.includes(l);
export const isiKendi = (c: Cerita) => TIGA.filter((a) => sudah(c, a));
/** kendinya dibawa: sudah diberikan dan belum dituang ke mulut naga. */
export const bawaKendi = (c: Cerita) => sudah(c, "kendi") && !c.batu.length;
export const kendiPenuh = (c: Cerita) => bawaKendi(c) && isiKendi(c).length === TIGA.length;
export const pintuTerbuka = (c: Cerita) => PINTU.filter((l) => sudah(c, l)).length;

/** tujuan yang tampil di papan tugas; kosong = tidak ada urusan cerita, jadi pakai yang biasa. */
export function tugasCerita(c: Cerita, di: string): string | null {
  if (!c.awal) return null;
  const ada = (l: Langkah) => sudah(c, l);
  if (c.batu.length) {
    if (!ada("surut")) return di === "lembah" ? "Tunjukkan Batu Tirta ke Kang Wiji" : "Kabari Kang Wiji di Lembah Banyu Undak";
    if (!ada("goa")) return di === "bambu" ? "Cari suara air di balik rumpun bambu sebelah barat" : "Ikuti perginya air ke bawah Desa Bambu";
    if (!ada("jembatan")) return di === "lembah" ? "Tanya Kang Wiji soal jalan ke timur" : "Tanya Kang Wiji di Lembah Banyu Undak, siapa tahu ia kenal batu yang lain";
    if (!ada("titian")) {
      if (!ada("bambu") && (di === "bambu" || ada("rotan"))) return !ada("bilah") ? (di === "bambu" ? "Minta bambu tua ke Pak Saka di dekat kincir" : "Minta bambu tua ke Pak Saka di Desa Bambu") : di === "bambu" ? "Ketuk rumpun bambu, cari yang bunyinya nyaring" : "Cari bambu tua di Desa Bambu";
      if (!ada("rotan") && (di === "hutan" || ada("bambu"))) return di === "hutan" ? "Ambil rotan di pohon sebelah barat jalan selatan" : "Ambil rotan pengikat di Alas Wingit";
      return !ada("bambu") ? "Kumpulkan bambu dari Desa Bambu dan rotan dari Alas Wingit" : di === "lembah" ? "Serahkan bambu dan rotan ke Kang Wiji" : "Bawa bambu dan rotan ke Kang Wiji";
    }
    if (!ada("watu")) return di === "watu" ? "Geser tiga batu sampai bayangannya bersambung" : di === "lembah" ? "Seberangi jembatan baru ke timur" : "Seberangi jembatan baru di Lembah Banyu Undak";
    if (!ada("pedati")) return di === "watu" ? "Bantu Pak Karta memasang roda pedatinya" : "Bantu Pak Karta di jalan timur Padang Watu Tegak";
    if (!ada("pasar")) return di === "telaga" ? "Sapa Nyi Sari di lapak ikan asap" : "Ikuti jalan timur padang ke Pasar Telaga";
    if (!ada("umpan")) { const n = JEJAK.filter((l) => !ada(l)).length; return di !== "telaga" ? "Kembali ke Pasar Telaga, cari pencuri ikan asap" : n ? `Cari bekas si pencuri ikan di dermaga, ayunan, dan pohon kepuh, sisa ${n}` : "Ceritakan ke Nyi Sari di lapak ikan asap"; }
    return null;
  }
  if (!ada("kendi")) return di === "candi" ? "Temui Nyi Kenanga di depan prasasti" : "Cari Batu Sapta pertama di Candi Wening, lewat ambang batu di hutan";
  if (kendiPenuh(c)) return di === "candi" ? "Serahkan kendi ke Nyi Kenanga" : "Bawa kendi ke Nyi Kenanga di Candi Wening";
  if (di === "hutan" && !ada("hulu")) return "Isi kendi di hulu kali, di utara jembatan";
  if (di === "lembah" && !ada("sawah")) { const n = pintuTerbuka(c); return !ada("wiji") ? "Minta air sawah ke Kang Wiji" : n < 3 ? `Buka pintu air yang tersumbat, sisa ${3 - n}` : "Kembali ke Kang Wiji"; }
  if (di === "bambu" && !ada("desa")) return !ada("saka") ? "Tanya Pak Saka di dekat kincir" : !ada("ranti") ? "Antar beras Pak Saka ke Ranti, di bawah" : "Isi kendi di samping titian";
  return !ada("hulu") ? "Cari air hulu di Alas Wingit" : !ada("sawah") ? "Cari air sawah di Lembah Banyu Undak, di selatan hutan" : "Cari air hilir di Desa Bambu, di bawah lembah";
}

/** undakan sawah yang diairi tiap pintu, dari atas ke bawah. */
const PETAK_PINTU = [[5, 6, 7], [4], [1, 2, 3]];
/** 0..1 kering tiap undakan (nomor undakan = indeks). Tersumbat sejak kendi diterima sampai pintunya dibuka; kering semua sesudah airnya pergi. */
export function keringPetak(c: Cerita): number[] {
  const o = new Array<number>(8).fill(0); if (sudah(c, "surut")) return o.fill(1);
  if (bawaKendi(c) && !sudah(c, "sawah")) PETAK_PINTU.forEach((k, i) => { if (!sudah(c, PINTU[i])) for (const n of k) o[n] = 0.82; });
  return o;
}
