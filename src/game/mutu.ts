/** MUTU GAMBAR. HP memakai jalan yang lebih murah untuk hasil yang nyaris sama; komputer selalu memakai mutu penuh.
 *  `?mutu=hp` atau `?mutu=penuh` di alamat memaksa salah satunya, untuk membandingkan. */
const cek = () => { if (typeof window === "undefined") return false; const q = new URLSearchParams(location.search).get("mutu"); return q === "hp" || (q !== "penuh" && matchMedia("(pointer: coarse)").matches); };
/** true = perangkat genggam (penunjuk utamanya jari). Tetap selama halaman terbuka. */
export const HP = cek();
/** pilih nilai menurut perangkat; nilai kedua adalah nilai komputer dan tidak pernah berubah. */
export const hemat = <T,>(hp: T, penuh: T) => (HP ? hp : penuh);

/** banyaknya titik yang digambar (juta), bukan rasio piksel: beban HP kecil dan tablet jadi setara. */
const AWAL = 0.62, BAWAH = 0.34, ATAS = 1.05, JENDELA = 0.75;
/** Pengatur kualitas HP: menurunkan titik gambar saat berat dan menaikkannya lagi saat longgar. Yang dibaca rata-rata per jendela, jadi satu sendatan tidak mengubah apa-apa. */
export class Pengatur {
  titik = AWAL; /** laju gambar rata-rata terakhir (per detik). */ laju = 60;
  private atap = ATAS; private t = 0; private n = 0; private berat = 0; private longgar = 0; private jeda = 2.5; private coba?: { laju: number; titik: number }; private macet = false;
  rasio(w: number, h: number) { return Math.max(0.8, Math.min(window.devicePixelRatio || 1, 2, Math.sqrt((this.titik * 1e6) / (w * h)))); }
  /** dipanggil tiap frame dengan waktu nyata; true = ukuran gambar perlu diganti. */
  catat(dt: number) {
    if (dt > 0.25) { this.t = this.n = 0; return false; } // tab baru kembali atau adegan baru disusun
    this.t += dt; this.n++; if (this.t < JENDELA) return false;
    this.laju = this.n / this.t; this.t = this.n = 0; if (this.jeda > 0) { this.jeda -= JENDELA; return false; }
    // penurunan terakhir tidak mempercepat apa pun: pembatasnya bukan titik gambar (misalnya mode hemat baterai yang mengunci 30), jadi gambarnya dikembalikan tajam
    if (this.coba) { const c = this.coba; this.coba = undefined; if (this.laju < c.laju * 1.07 && this.laju > 25) { this.macet = true; this.titik = c.titik; this.jeda = 1.5; return true; } }
    if (this.macet) { if (this.laju > 24 && this.laju < 52) return false; this.macet = false; }
    this.berat = this.laju < 33 ? this.berat + (this.laju < 24 ? 2 : 1) : 0; this.longgar = this.laju > 52 ? this.longgar + 1 : 0;
    const dari = this.titik;
    if (this.berat >= 2) { this.coba = { laju: this.laju, titik: dari }; this.titik = Math.max(BAWAH, dari * (this.laju < 24 ? 0.7 : 0.84)); this.atap = Math.max(BAWAH, dari * 0.95); } // tingkat yang terbukti berat tidak dicoba lagi
    else if (this.longgar >= 5) this.titik = Math.min(this.atap, dari * 1.14);
    if (Math.abs(this.titik - dari) < 0.012) { this.coba = undefined; return false; }
    this.berat = this.longgar = 0; this.jeda = 1.5; return true;
  }
}
