/** PEDAGANG PASAR: badan, jarik, dan sampur Nyi Kenanga tanpa mahkota, anting, dan kalungnya. Emas di kepala dan pinggang jadi kain ikat, jadi terlihat seperti orang pasar. */
import type { Karakter } from "../templat";
import { kenanga } from "./kenanga";

/** `kain` = ikat kepala dan ikat pinggang (gelap, sedang, terang), `sampur` = selendang (gelap ke terang), `jarik` = warna kainnya. */
export function pedagang(nama: string, kain: [string, string, string], sampur: [string, string, string, string], jarik: Partial<Karakter["warna"]>): Karakter {
  const t = kenanga.tambahan!, [B, O, Y] = kain, [F, C, M, L] = sampur, ganti = (h: keyof typeof t, warna: string) => ({ ...t[h]!, warna });
  return {
    ...kenanga, nama, warna: { ...kenanga.warna, ...jarik },
    tambahan: { ...t, B: ganti("B", B), O: ganti("O", O), Y: ganti("Y", Y), A: ganti("A", Y), J: ganti("J", O), F: ganti("F", F), C: ganti("C", C), M: ganti("M", M), L: ganti("L", L) },
    // yang tinggal hanya sanggul dan ikatannya; mahkota, anting, dan kalung tidak dipakai
    tempel: kenanga.tempel!.filter((q) => q.rambut), idleKhas: [{ t: 2.8 }, { t: 3.5, toleh: 14, angguk: 2 }, { t: 4.9, toleh: 12, angguk: 5 }, { t: 5.8, toleh: -8, angguk: 3 }, { t: 7.0 }],
  };
}
