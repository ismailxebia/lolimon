/**
 * Permainan kecil di tengah jurus Merakara dan Layangga: menulis, membidik, menghafal, dan menahan.
 * Berjalan dengan waktu nyata, jadi gerak lambat dan tombol 2x tidak mengubah kesulitannya.
 * Layar (components/Tangkas.tsx) membaca `kini` tiap frame; adegan menunggu hasilnya.
 */
import type * as THREE from "three";
import type { Grade } from "./data";
import type { Game } from "./game";

export interface Titik { x: number; y: number }
/** 0 atas, 1 kanan, 2 bawah, 3 kiri: sama untuk tombol panah dan letak ubin. */
export type Arah = 0 | 1 | 2 | 3;
interface Umum { /** sisa waktu 1..0 */ sisa: number }
export interface MainTulis extends Umum { kind: "tulis"; titik: Titik[]; n: number }
export interface Sasaran { arah: Arah; pos: () => THREE.Vector3; /** 0..1 umur; negatif = belum muncul */ k: number; hasil?: boolean }
export interface MainBidik extends Umum { kind: "bidik"; sasaran: Sasaran[] }
export interface MainIngat extends Umum { kind: "ingat"; urutan: Arah[]; fase: "lihat" | "jawab"; nyala: Arah | -1; n: number; salah: Arah | -1 }
export interface MainTahan extends Umum { kind: "tahan"; k: number; pegang: boolean }
export type Main = MainTulis | MainBidik | MainIngat | MainTahan;

/** kotak tempat menulis, dalam piksel layar. Dipakai layar dan adegan supaya goresannya sejajar. */
export const kotak = (w: number, h: number) => { const s = Math.min(h * 0.56, w * 0.84); return { x: w / 2 - s / 2, y: h * 0.45 - s / 2, s }; };
/** isi tinta yang pas untuk dilepas. */
export const EMAS: [number, number] = [0.8, 0.97];
const PANAH: Record<string, Arah> = { ArrowUp: 0, w: 0, ArrowRight: 1, d: 1, ArrowDown: 2, s: 2, ArrowLeft: 3, a: 3 };
/** apakah tombol panah cocok dengan arah dari a ke b; garis serong menerima dua tombol. */
const searah = (a: Titik, b: Titik, p: Arah) => { const dx = b.x - a.x, dy = b.y - a.y, m = Math.max(Math.abs(dx), Math.abs(dy)) * 0.35; return [dy < -m, dx > m, dy > m, dx < -m][p]; };
const acak = <T,>(q: T[]) => q.map((v) => [Math.random(), v] as const).sort((a, b) => a[0] - b[0]).map((v) => v[1]);

export class Tangkas {
  kini?: Main;
  private lanjut?: () => void;
  private catat?: (i: number) => void;
  private jawab?: (p: Arah) => void;
  constructor(private g: Game) {}
  reset() { this.kini = this.lanjut = this.catat = this.jawab = undefined; }

  /** jalankan sampai waktunya habis atau `lanjut` dipanggil. */
  private async jalan(m: Main, dur: number, tiap: (dt: number, t: number) => void) {
    const id = this.g.open(m.kind);
    this.kini = m;
    let last = 0, hidup = true;
    const habis = this.g.tween(dur, (k) => { if (!hidup) return; const dt = (k - last) * dur; last = k; m.sisa = 1 - k; tiap(dt, k * dur); }, undefined, true);
    await Promise.race([habis, new Promise<void>((ok) => (this.lanjut = ok))]);
    hidup = false;
    this.catat = this.jawab = this.lanjut = undefined;
    return (q: Grade, teks: string) => { this.g.grade(q, false, teks); this.g.close(id); if (this.kini === m) this.kini = undefined; return q; };
  }

  /* ---------- menulis ---------- */
  /** tarik garis lewat semua titik. `kena(i)` dipanggil tiap titik tersambung. */
  async tulis(titik: Titik[], dur: number, kena: (i: number) => void): Promise<{ n: number; q: Grade }> {
    const m: MainTulis = { kind: "tulis", titik, n: 0, sisa: 1 };
    const jalan = this.jalan(m, dur, (_dt, t) => {
      const a = this.g.auto; // uji otomatis: "miss" berhenti di tengah
      if (a && m.n < (a === "miss" ? 2 : titik.length) && t > (m.n + 1) * dur * (a === "perfect" ? 0.11 : 0.17)) this.sambung();
    });
    this.catat = (i) => { this.g.sound.play("kuas", i / titik.length); kena(i); };
    const tutup = await jalan, q: Grade = m.n < titik.length ? "miss" : m.sisa > 0.3 ? "perfect" : "good";
    return { n: m.n, q: tutup(q, q === "perfect" ? "AKSARA UTUH!" : q === "good" ? "TERBACA" : "TULISAN PUTUS") };
  }
  private sambung() {
    const m = this.kini;
    if (m?.kind !== "tulis" || m.n >= m.titik.length) return;
    this.catat?.(m.n++);
    if (m.n >= m.titik.length) this.lanjut?.();
  }
  /** penunjuk bergerak dari a ke b (0..1 di kotak); `r` jangkauan titik. Garis cepat tetap terbaca. */
  gores(a: Titik, b: Titik, r: number) {
    const m = this.kini;
    if (m?.kind !== "tulis") return;
    for (let i = 0; i < 2; i++) {
      const t = m.titik[m.n];
      if (!t) return;
      const dx = b.x - a.x, dy = b.y - a.y, k = Math.max(0, Math.min(1, ((t.x - a.x) * dx + (t.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
      if (Math.hypot(a.x + dx * k - t.x, a.y + dy * k - t.y) > r) return;
      this.sambung();
    }
  }

  /* ---------- membidik ---------- */
  /** titik lemah muncul bergantian; klik titiknya atau tekan panahnya sebelum hilang. */
  async bidik(pos: (() => THREE.Vector3)[], jeda: number, hidup: number, kena: (i: number, ok: boolean) => void): Promise<{ n: number; q: Grade }> {
    let lama: Arah = 0;
    const sasaran = pos.map((p): Sasaran => { const arah = (acak([0, 1, 2, 3]) as Arah[]).find((q) => q !== lama)!; lama = arah; return { arah, pos: p, k: -1 }; });
    const m: MainBidik = { kind: "bidik", sasaran, sisa: 1 };
    const jalan = this.jalan(m, jeda * (pos.length - 1) + hidup + 0.05, (_dt, t) => {
      sasaran.forEach((s, i) => {
        s.k = (t - i * jeda) / hidup;
        if (s.hasil !== undefined || s.k < 0) return;
        const a = this.g.auto;
        if (a && s.k > 0.45 && (a !== "miss" || i < 2) && (a !== "good" || i !== 2)) this.tembak(i);
        else if (s.k >= 1) { s.hasil = false; this.g.sound.play("miss"); kena(i, false); this.tuntas(m); }
      });
    });
    this.catat = (i) => { this.g.sound.play("perfect"); kena(i, true); this.tuntas(m); };
    const tutup = await jalan, n = sasaran.filter((s) => s.hasil).length, q: Grade = n === pos.length ? "perfect" : n >= pos.length / 2 ? "good" : "miss";
    return { n, q: tutup(q, q === "perfect" ? "SEMUA KENA!" : n ? `${n} DARI ${pos.length} KENA` : "MELESET") };
  }
  private tuntas(m: MainBidik) { if (m.sasaran.every((s) => s.hasil !== undefined)) this.lanjut?.(); }
  tembak(i: number) {
    const m = this.kini, s = m?.kind === "bidik" ? m.sasaran[i] : undefined;
    if (!s || s.hasil !== undefined || s.k < 0) return;
    s.hasil = true;
    this.catat?.(i);
  }

  /* ---------- menghafal ---------- */
  /** aksara menyala berurutan, lalu pemain mengulang urutannya. */
  async ingat(n: number, lihat: (i: number, p: Arah) => void, jawab: (i: number, p: Arah, ok: boolean) => void): Promise<{ n: number; q: Grade }> {
    const urutan: Arah[] = [];
    while (urutan.length < n) { const p = Math.floor(Math.random() * 4) as Arah; if (p !== urutan[urutan.length - 1]) urutan.push(p); }
    const m: MainIngat = { kind: "ingat", urutan, fase: "lihat", nyala: -1, n: 0, salah: -1, sisa: 1 };
    const TIAP = 0.52, buka = 0.35, mulai = buka + n * TIAP, waktu = 3.6;
    let ke = -1;
    const jalan = this.jalan(m, mulai + waktu, (_dt, t) => {
      if (t < mulai) {
        const i = Math.floor((t - buka) / TIAP);
        m.sisa = 1;
        m.nyala = i >= 0 && (t - buka) % TIAP < TIAP * 0.72 ? urutan[i] : -1;
        if (i > ke) { ke = i; this.g.sound.play("aksara", urutan[i]); lihat(i, urutan[i]); }
        return;
      }
      if (m.fase === "lihat") { m.fase = "jawab"; m.nyala = -1; }
      m.sisa = 1 - (t - mulai) / waktu;
      const a = this.g.auto;
      if (a && t > mulai + 0.3 + m.n * 0.3) this.jawab?.(a !== "perfect" && m.n === (a === "good" ? 2 : 0) ? (((urutan[m.n] + 1) % 4) as Arah) : urutan[m.n]);
    });
    this.jawab = (p) => {
      if (m.fase !== "jawab" || m.salah >= 0) return;
      const ok = p === urutan[m.n];
      this.g.sound.play(ok ? "aksara" : "miss", p);
      jawab(m.n, p, ok);
      if (ok) { m.nyala = p; void this.g.wait(0.16, true).then(() => { if (m.nyala === p) m.nyala = -1; }); m.n++; } else m.salah = p;
      if (!ok || m.n >= n) this.lanjut?.();
    };
    const tutup = await jalan, q: Grade = m.n >= n ? "perfect" : m.n >= n / 2 ? "good" : "miss";
    return { n: m.n, q: tutup(q, q === "perfect" ? "HAFAL SEMUA!" : q === "good" ? "HAFAL SEBAGIAN" : "LUPA") };
  }
  ubin(p: Arah) { this.jawab?.(p); }

  /* ---------- menahan ---------- */
  /** tahan untuk mengisi, lepas di bagian emas. Kelewat penuh = tumpah. */
  tahan(dur: number) {
    const m: MainTahan = { kind: "tahan", k: 0, pegang: false, sisa: 1 };
    const hasil = this.jalan(m, dur, (dt, t) => {
      const a = this.g.auto;
      if (a && a !== "miss" && t > 0.25) m.pegang = true;
      if (!m.pegang) return;
      m.k += dt / 1.75;
      if (a && m.k > (a === "perfect" ? 0.88 : 0.6)) this.lepas();
      else if (m.k >= 1.06) this.lanjut?.();
    }).then((tutup) => {
      m.pegang = false;
      const penuh = m.k >= EMAS[0] && m.k <= EMAS[1], q: Grade = penuh ? "perfect" : m.k > 0.45 && m.k < EMAS[0] ? "good" : "miss";
      return tutup(q, penuh ? "PAS!" : m.k > EMAS[1] ? "TUMPAH" : q === "good" ? "KURANG PENUH" : "KOSONG");
    });
    return { isi: m, hasil };
  }
  tekan() { const m = this.kini; if (m?.kind === "tahan" && !m.pegang) { m.pegang = true; this.g.sound.play("charge", 1.7); } }
  lepas() { const m = this.kini; if (m?.kind === "tahan" && m.pegang) this.lanjut?.(); }

  /* ---------- papan tombol ---------- */
  /** true kalau tombolnya dipakai permainan ini. */
  tombol(e: KeyboardEvent, turun: boolean) {
    const m = this.kini;
    if (!m) return false;
    if (m.kind === "tahan") {
      if (e.key !== " " && e.key !== "Enter") return false;
      if (!turun) this.lepas(); else if (!e.repeat) this.tekan();
      return true;
    }
    const p = PANAH[e.key];
    if (p === undefined) return false;
    if (!turun || e.repeat) return true;
    if (m.kind === "ingat") this.ubin(p);
    else if (m.kind === "bidik") { const i = m.sasaran.findIndex((s) => s.hasil === undefined && s.k >= 0); if (i >= 0 && m.sasaran[i].arah === p) this.tembak(i); }
    else if (m.n === 0 || searah(m.titik[m.n - 1], m.titik[m.n], p)) this.sambung();
    return true;
  }
}
