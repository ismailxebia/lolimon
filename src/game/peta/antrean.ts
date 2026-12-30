/** ANTREAN MAP: yang dimuat di depan hanya kampung dan situs prolog. Hutan, alat duel, candi, lembah, dan Desa Bambu menyusul di sini, berurutan karena yang belakang menumpang yang depan.
 *  Dibangun diam-diam selagi pemain di layar judul. Selama bermain antreannya berhenti supaya gambarnya tidak tersendat; kalau pemain sampai di sebuah pintu lebih dulu,
 *  layar tunggu muncul dan sisanya diselesaikan saat itu juga (`perlu`). */
import type { Game } from "../game";

export type Bagian = "hutan" | "duel" | "candi" | "lembah" | "bambu" | "watu" | "telaga";
interface Isi { id: Bagian; teks: string; langkah: number; buat: (jeda: () => Promise<void>) => Promise<void>; siap: boolean }
const tidur = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));

export class Antrean {
  private isi: Isi[] = []; private jalan?: Promise<void>; private minta = new Set<Bagian>(); private tunggu = 0; private k = 0; private kini = "";
  constructor(private g: Game) {}
  /** `langkah` = kira-kira berapa kali `jeda` dipanggil, untuk bilah kemajuan. */
  tambah(id: Bagian, teks: string, langkah: number, buat: Isi["buat"]) { this.isi.push({ id, teks, langkah, buat, siap: false }); }
  siap(id: Bagian) { return this.isi.find((q) => q.id === id)!.siap; }
  /** ada bagian yang sedang disusun sekarang juga. */
  get sibuk() { return !!this.jalan && this.isi.some((q) => !q.siap) && (this.tunggu > 0 || this.boleh); }
  mulai() { return (this.jalan ??= this.kerjakan()); }
  private lapor() { if (this.tunggu) this.g.store.set({ susun: { teks: this.kini, k: this.k } }); }
  private async kerjakan() {
    for (let q = this.pilih(); q; q = this.pilih()) {
      let n = 0; this.kini = q.teks; this.k = 0; this.lapor();
      await q.buat(async () => { this.k = Math.min(0.97, ++n / q.langkah); this.lapor(); await tidur(this.tunggu ? 0 : 14); while (!this.tunggu && !this.boleh) await tidur(150); });
      q.siap = true;
    }
  }
  /** yang sedang ditunggu pemain didahulukan. Hutan selalu pertama karena candi dan lembah menumpang gerbangnya. */
  private pilih() { const sisa = this.isi.filter((q) => !q.siap), mau = sisa.find((q) => this.minta.has(q.id)); return mau ? (sisa.find((q) => q.id === "hutan") ?? mau) : sisa[0]; }
  private get boleh() { return !this.g.dead && this.g.store.state.phase === "title"; }
  /** "duel" = masuk hutan dengan aman: hutannya dan alat duelnya, karena monster liar bisa muncul kapan saja.
   *  selesai begitu bagian ini siap dimasuki. */
  async perlu(id: Bagian) {
    const butuh: Bagian[] = id === "duel" ? ["hutan", "duel"] : [id], beres = () => butuh.every((q) => this.siap(q)); if (beres()) return; this.tunggu++; butuh.forEach((q) => this.minta.add(q)); this.lapor(); void this.mulai();
    try { while (!beres()) await Promise.race([this.jalan, tidur(30)]); } finally { if (!--this.tunggu) this.g.store.set({ susun: null }); }
  }
}
