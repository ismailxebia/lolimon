/**
 * Pelukis papan percakapan dari batu pahat. Batunya potongan gambar konsep (public/ui/batu.webp): empat sudut, strip tepi yang
 * menyambung, ubin muka batu, papan nama, dan ekor. Semua disusun pada ukuran aslinya lalu dikecilkan sekali, jadi batunya
 * tidak pernah melar dan sambungannya tidak bergaris. Satuan = piksel gambar asli (huruf isi balon = 93 satuan).
 */
export const HURUF = 93;
/** ruang di luar papan untuk bayangannya. */
export const TEPI = 34;
/** batunya dibesarkan segini dari gambar asli supaya pahatannya terbaca di ukuran layar. */
const TEBAL = 1.4;
export type Jenis = "papan" | "nama" | "pilihan";

/** letak tiap potongan di batu.webp: x, y, lebar, tinggi. ka/na/kb/nb = sudut kiri/kanan atas/bawah; nk/nt/nn = papan nama kiri/tengah/kanan; e.. = tombol batu emas, g.. = tombol batu gelap. */
const POTONG = { ekor: [0, 0, 77, 388], kiri: [79, 0, 42, 244], kanan: [123, 0, 42, 244], muka: [167, 0, 360, 158], nk: [529, 0, 83, 121], nn: [614, 0, 48, 121], nt: [664, 0, 388, 121], ek: [1054, 0, 74, 117], en: [1130, 0, 60, 117], et: [0, 390, 224, 117], gk: [226, 390, 74, 117], gn: [302, 390, 60, 117], gt: [364, 390, 286, 117], kb: [652, 390, 140, 116], nb: [794, 390, 130, 116], ka: [926, 390, 92, 95], na: [1020, 390, 122, 95], bawah: [0, 509, 716, 43], simpul: [718, 509, 136, 43], atas: [0, 554, 1280, 42] } as const;
type Nama = keyof typeof POTONG;

let gambar: HTMLImageElement | undefined, janji: Promise<HTMLImageElement> | undefined;
export const muatBatu = () => (janji ??= new Promise((ok, gagal) => { const g = new Image(); g.onload = () => { gambar = g; ok(g); }; g.onerror = () => { janji = undefined; gagal(new Error("batu.webp gagal dimuat")); }; g.src = "/ui/batu.webp"; }));
export const batuSiap = () => !!gambar;

const kanvas = (w: number, h: number) => { const k = document.createElement("canvas"); k.width = Math.max(1, w); k.height = Math.max(1, h); return k; };
function taruh(c: CanvasRenderingContext2D, n: Nama, x: number, y: number) { const [sx, sy, w, h] = POTONG[n]; c.drawImage(gambar!, sx, sy, w, h, x, y, w, h); }
/** ulangi potongan mendatar atau tegak dari a sampai b, dipotong rapi di ujungnya. */
function jajar(c: CanvasRenderingContext2D, n: Nama, tegak: boolean, a: number, b: number, lintang: number) {
  const [sx, sy, w, h] = POTONG[n], p = tegak ? h : w;
  for (let q = a; q < b; q += p) { const s = Math.min(p, b - q); if (tegak) c.drawImage(gambar!, sx, sy, w, s, lintang, q, w, s); else c.drawImage(gambar!, sx, sy, s, h, q, lintang, s, h); }
}
let ubin: HTMLCanvasElement | undefined;
function muka(c: CanvasRenderingContext2D, kotak: [number, number, number, number][]) {
  if (!ubin) { const [, , w, h] = POTONG.muka; ubin = kanvas(w, h); taruh(ubin.getContext("2d")!, "muka", 0, 0); }
  c.fillStyle = c.createPattern(ubin, "repeat")!; for (const [x0, y0, x1, y1] of kotak) if (x1 > x0 && y1 > y0) c.fillRect(x0, y0, x1 - x0, y1 - y0);
}

/** papan besar pada ukuran asli; potongannya punya sisa 3 satuan di kiri atas dan 4 di kanan bawah. */
function susunPapan(w: number, h: number) {
  const X = Math.round(w) + 7, Y = Math.round(h) + 7, k = kanvas(X, Y), c = k.getContext("2d")!;
  muka(c, [[104, 12, X - 88, Y - 14], [78, 12, X - 76, Y >> 1], [14, 81, X - 14, Y - 102]]);
  // muka batu sedikit lebih terang di kiri tengah, seperti kena cahaya
  const g = c.createRadialGradient(X * 0.34, Y * 0.46, 0, X * 0.34, Y * 0.46, X * 0.6); g.addColorStop(0, "rgba(150,128,106,.07)"); g.addColorStop(1, "rgba(0,0,0,.16)"); c.globalCompositeOperation = "source-atop"; c.fillStyle = g; c.fillRect(0, 0, X, Y); c.globalCompositeOperation = "source-over";
  jajar(c, "atas", false, 78, X - 108, 0); jajar(c, "bawah", false, 126, X - 116, Y - 43); jajar(c, "kiri", true, 79, Y - 102, 0); jajar(c, "kanan", true, 79, Y - 102, X - 42);
  taruh(c, "ka", 0, 0); taruh(c, "na", X - 122, 0); taruh(c, "kb", 0, Y - 116); taruh(c, "nb", X - 130, Y - 116); return k;
}
/** papan nama dan tombol pilihan: tingginya tetap, lebarnya bebas. */
const TINGGI_NAMA = 114, TINGGI_PILIHAN = 112;
function susunNama(w: number) {
  const X = Math.round(w) + 7, k = kanvas(X, 121), c = k.getContext("2d")!;
  muka(c, [[68, 14, X - 38, 107]]); jajar(c, "nt", false, 70, X - 39, 0); taruh(c, "nk", 0, 0); taruh(c, "nn", X - 48, 0); return k;
}

function susunPilihan(w: number, nyala: boolean) {
  const X = Math.round(w) + 6, k = kanvas(X, 117), c = k.getContext("2d")!, [a, b, d] = nyala ? (["ek", "et", "en"] as const) : (["gk", "gt", "gn"] as const);
  jajar(c, b, false, 61, X - 48, 0); taruh(c, a, 0, 0); taruh(c, d, X - 60, 0); return k;
}

function siap(k: HTMLCanvasElement, w: number, h: number, u: number, geserX = 0, geserY = 0) {
  k.width = Math.max(1, Math.ceil(w * u)); k.height = Math.max(1, Math.ceil(h * u));
  const c = k.getContext("2d")!; c.setTransform(u, 0, 0, u, geserX * u, geserY * u); c.imageSmoothingQuality = "high"; return c;
}

/** lukis papan w x h satuan (di luar ruang bayangan) ke kanvas. `u` = piksel perangkat per satuan. */
export function lukisBingkai(k: HTMLCanvasElement, w: number, h: number, u: number, jenis: Jenis, nyala = true) {
  const c = siap(k, w + TEPI * 2, h + TEPI * 2, u, TEPI, TEPI); if (!gambar) return;
  const besar = jenis === "papan", q = besar ? TEBAL : h / (jenis === "nama" ? TINGGI_NAMA : TINGGI_PILIHAN), o = besar ? susunPapan(w / q, h / q) : jenis === "nama" ? susunNama(w / q) : susunPilihan(w / q, nyala);
  c.shadowColor = `rgba(8,6,6,${besar ? 0.7 : 0.62})`; c.shadowBlur = (besar ? 22 : 12) * u; c.shadowOffsetY = (besar ? 8 : 5) * u;
  c.drawImage(o, -3 * q, -3 * q, o.width * q, o.height * q);
}

/** ekor batu: `simpul` menyatukannya dengan tepi bawah papan, sisanya ditarik atau dipendekkan sampai ke kepala pembicara. */
export const EKOR = { sisi: 16, lebar: 77 + 32, panjang: 384 };
export function lukisSambungan(k: HTMLCanvasElement, u: number) { const c = siap(k, 136, 43, u); if (gambar) taruh(c, "simpul", 0, 0); }
export function lukisEkor(k: HTMLCanvasElement, u: number) {
  const c = siap(k, EKOR.lebar, EKOR.panjang, u, EKOR.sisi, 0); if (!gambar) return;
  c.shadowColor = "rgba(8,6,6,.55)"; c.shadowBlur = 11 * u; c.shadowOffsetY = 3 * u; taruh(c, "ekor", 0, 0);
}
