/** KANTONG: kartu suci, monster yang tertangkap, dan siapa yang sedang maju. Disimpan di peramban. */
import { MONSTERS, tim, type Store } from "./data";
import type { Zona } from "./peta/denahHutan";

export interface Tangkapan { id: string; lv: number }
export interface Kantong { kartu: number; isi: Tangkapan[]; /** nomor di `isi`; -1 = monster bawaan trainer. */ aktif: number }
export interface Liar { id: string; lv: number; langka: 1 | 2 | 3 }
const KUNCI = "lolimon.kantong";
export const KARTU_AWAL = 8, KARTU_PENUH = 8, MAKS_ISI = 24;

export function muatKantong(): Kantong {
  try {
    const q = JSON.parse(localStorage.getItem(KUNCI) ?? "") as Partial<Kantong>;
    const isi = (Array.isArray(q.isi) ? q.isi : []).filter((m) => m && m.id in MONSTERS).map((m) => ({ id: m.id, lv: Math.max(1, Math.min(99, Number(m.lv) || 1)) })).slice(0, MAKS_ISI), a = Number(q.aktif);
    return { kartu: Math.max(0, Math.min(99, Number(q.kartu ?? KARTU_AWAL) || 0)), isi, aktif: Number.isInteger(a) && a >= 0 && a < isi.length ? a : -1 };
  } catch { return { kartu: KARTU_AWAL, isi: [], aktif: -1 }; }
}
/** ubah isi kantong: layar, simpanan, dan monster yang maju ikut berubah. */
export function aturKantong(store: Store, ubah: Partial<Kantong>) {
  const k = { ...store.state.kantong, ...ubah }; tim.aktif = k.isi[k.aktif]?.id ?? null; store.set({ kantong: k });
  try { localStorage.setItem(KUNCI, JSON.stringify(k)); } catch { /* penyimpanan dimatikan: berlaku sampai halaman ditutup */ }
}

const PENGHUNI: Record<Zona, { isi: [string, number][]; lv: [number, number] }> = {
  timur: { isi: [["layangga", 38], ["merakara", 30], ["beluhima", 16], ["singabara", 16]], lv: [3, 6] },
  kali: { isi: [["merakara", 38], ["sarpana", 32], ["layangga", 30]], lv: [5, 9] },
  dalam: { isi: [["singabara", 32], ["sarpana", 27], ["beluhima", 21], ["badawatu", 20]], lv: [8, 13] },
  lembah: { isi: [["merakara", 32], ["layangga", 28], ["sarpana", 24], ["beluhima", 16]], lv: [7, 11] },
};
const LANGKA: Record<string, 1 | 2 | 3> = { layangga: 1, merakara: 1, singabara: 2, sarpana: 2, beluhima: 2, badawatu: 3 };
/** siapa yang muncul. `istimewa` = dari rumput yang bergoyang sendiri: lebih kuat dan lebih sering yang langka. */
export function undi(zona: Zona, istimewa: boolean, acak = Math.random): Liar {
  const z = PENGHUNI[zona], bobot = z.isi.map(([id, b]): [string, number] => [id, istimewa ? b * LANGKA[id] ** 1.4 : b]); let r = acak() * bobot.reduce((a, [, b]) => a + b, 0), id = bobot[0][0]; for (const [i, b] of bobot) { id = i; if ((r -= b) <= 0) break; }
  return { id, lv: Math.round(z.lv[0] + acak() * (z.lv[1] - z.lv[0])) + (istimewa ? 2 : 0), langka: LANGKA[id] ?? 1 };
}
/** monster liar lebih rapuh dari lawan resmi; tumbuh dengan tingkatnya. */
export const nyawaLiar = (l: Liar) => Math.round(MONSTERS[l.id].hp * (0.3 + l.lv * 0.022));
/** peluang tertangkap 0..1: makin lemah makin mudah, yang langka dan tinggi tingkatnya lebih sulit. `tepat` = ketepatan lemparan. */
export function peluang(l: Liar, sisa: number, tepat = 1) { const luka = 1 - Math.max(0, Math.min(1, sisa)); return Math.max(0.05, Math.min(0.97, ([0, 0.36, 0.27, 0.17][l.langka] + luka ** 1.25 * 0.66 - l.lv * 0.008) * tepat)); }
