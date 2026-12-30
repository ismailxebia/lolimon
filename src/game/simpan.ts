/**
 * SIMPANAN PROGRES di peramban (localStorage), satu tempat saja. Isi kantong punya simpanannya sendiri di kantong.ts.
 * Yang dicatat hanya keadaan tenang, saat pemain bebas bergerak; jadi kalau halaman ditutup di tengah adegan, adegannya diulang dari awal dan ceritanya tidak pernah tersimpan setengah jalan.
 */
import type { Lokasi } from "./peta/peta";
import type { UiState } from "./data";

export type Tempat = Exclude<Lokasi, "situs">;
export const NAMA_TEMPAT: Record<Tempat, string> = { kampung: "Kampung Lereng Arga", hutan: "Alas Wingit", candi: "Candi Wening", lembah: "Lembah Banyu Undak", bambu: "Desa Bambu", balai: "Balai Desa", watu: "Padang Watu Tegak", telaga: "Pasar Telaga" };
export interface Simpanan {
  v: 1; trainer: string; cerita: UiState["cerita"]; di: Tempat; x: number; z: number; hadap: number;
  /** hasil duel terakhir melawan Ki Arga. */ hasil: "awal" | "win" | "lose";
  /** map yang adegan perkenalannya sudah dilihat. */ pernah: string[];
  /** letak tiga batu geser di Padang Watu Tegak, dan sudah mengobrol dengan Sasi. */ batu: number[]; kenal: boolean;
}
const KUNCI = "lolimon.progres", angka = (q: unknown) => typeof q === "number" && Number.isFinite(q), teks = (q: unknown): string[] => (Array.isArray(q) ? q.filter((s): s is string => typeof s === "string") : []);

/** isi simpanan yang rusak atau dari versi lain dianggap tidak ada. */
export function rapikan(q: unknown): Simpanan | null {
  const s = q as Partial<Simpanan> | null, c = s?.cerita; if (!s || typeof s !== "object" || s.v !== 1 || !c || typeof c !== "object" || !s.di || !(s.di in NAMA_TEMPAT) || !angka(s.x) || !angka(s.z) || typeof s.trainer !== "string") return null;
  const awal = typeof c.awal === "string" ? c.awal : null, kosong = !awal;
  return { v: 1, trainer: s.trainer, cerita: { kosong, awal, batu: teks(c.batu), langkah: teks(c.langkah) }, di: s.di, x: s.x!, z: s.z!, hadap: angka(s.hadap) ? s.hadap! : 0, hasil: s.hasil === "win" || s.hasil === "lose" ? s.hasil : "awal", pernah: teks(s.pernah), batu: Array.isArray(s.batu) && s.batu.length === 3 && s.batu.every((n) => Number.isInteger(n) && n >= 0 && n < 5) ? s.batu : [], kenal: !!s.kenal };
}
export function bacaSimpanan(): Simpanan | null { try { return rapikan(JSON.parse(localStorage.getItem(KUNCI) ?? "null")); } catch { return null; } }
let tertulis = "";
export function tulisSimpanan(s: Simpanan) { const t = JSON.stringify(s); if (t === tertulis) return; try { localStorage.setItem(KUNCI, t); tertulis = t; } catch { /* penyimpanan dimatikan: progres hanya berlaku sampai halaman ditutup */ } }
export function hapusSimpanan() { tertulis = ""; try { localStorage.removeItem(KUNCI); } catch { /* tidak ada yang perlu dihapus */ } }
/** untuk layar judul. */
export const ringkas = (s: Simpanan | null) => s && { tempat: NAMA_TEMPAT[s.di], batu: s.cerita.batu.length };
