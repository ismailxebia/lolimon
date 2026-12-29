/**
 * BENTUK TUJUH BATU SAPTA: permata biasa dengan potongan yang berbeda-beda.
 *  geni = segitiga · surya = bundar segi delapan · rimba = segi enam bermuka kubus · lumut = persegi bertingkat
 *  tirta = tetes · wengi = belah ketupat panjang berinti cahaya · kembang = kristal tiang bermata dua.
 * Tiap bidang asahan datar, dan muka belakangnya sama dengan muka depan. Satuan: jari-jari batu ±1, y ke atas. Satu batu = satu tulang.
 */
import { Jaring, jumlah, satuan, silang, type V3 } from "./satwa";
import { B, P } from "./saptaCat";

type Titik = [number, number];
/** tulang ke-n = batu ke-n menurut urutan SAPTA; tulang terakhir = pecahan yang melayang di samping Batu Wengi. */
export const TULANG = 8, PECAHAN = 7;

class Asah {
  private k = 0;
  constructor(private j: Jaring, private t: number, private bahan: number) {}
  /** satu bidang datar bersudut banyak. v = jarak ke rusuk terdekat (0 tepat di rusuk), u = nomor acak bidang; keduanya dipakai pewarna. */
  bidang(q: V3[], bahan = this.bahan, pola: number = P.asah) {
    const c = q.reduce((a, p) => jumlah(a, p, 1 / q.length), [0, 0, 0] as V3), n = satuan(q.reduce((a, p, i) => jumlah(a, silang(jumlah(p, c, -1), jumlah(q[(i + 1) % q.length], c, -1))), [0, 0, 0] as V3)), u = ((this.k++ * 0.618) % 1) * 2 - 1, i = { bahan, bagian: 1 + this.t, pola };
    q.forEach((a, m) => {
      const b = q[(m + 1) % q.length], d = jumlah(b, a, -1), l = Math.hypot(...d); if (l < 1e-6) return;
      const o = this.j.banyak, jarak = Math.hypot(...silang(jumlah(c, a, -1), d)) / l; this.j.titik(a, n, u, 0, i, this.t); this.j.titik(b, n, u, 0, i, this.t); this.j.titik(c, n, u, jarak, i, this.t); this.j.idx.push(o, o + 1, o + 2);
    });
  }
  /** cincin demi cincin dari tepi ke muka, lalu ditutup meja datar; depan dan belakang kembar. `selang` = cincin berikutnya bergeser setengah, jadi bidangnya segitiga. */
  permata(cincin: { q: Titik[]; z: number; selang?: boolean }[], meja: [number, number] = [this.bahan, P.asah]) {
    for (const s of [1, -1]) {
      const R = cincin.map(({ q, z }) => q.map(([x, y]): V3 => [x, y, z * s])), n = R[0].length;
      for (let k = 0; k < R.length - 1; k++) for (let i = 0; i < n; i++) {
        const a = R[k], b = R[k + 1], h = (i + 1) % n; if (cincin[k + 1].selang) { this.bidang([a[i], a[h], b[i]]); this.bidang([a[h], b[h], b[i]]); } else this.bidang([a[i], a[h], b[h], b[i]]);
      }
      this.bidang(R[R.length - 1], ...meja);
    }
  }
}
const kecil = (q: Titik[], s: number, y0 = 0, sy = s): Titik[] => q.map(([x, y]) => [x * s, y0 + (y - y0) * sy]);
const bundar = (n: number, r: number, putar = 0): Titik[] => Array.from({ length: n }, (_, i) => { const a = ((i + putar) / n) * Math.PI * 2; return [Math.sin(a) * r, Math.cos(a) * r]; });

function geni(j: Jaring, t: number) {
  const q: Titik[] = [[-0.17, 1.02], [0.17, 1.02], [1.02, -0.56], [0.84, -0.84], [-0.84, -0.84], [-1.02, -0.56]];
  new Asah(j, t, B.delima).permata([{ q, z: 0 }, { q: kecil(q, 0.79, -0.2), z: 0.24 }, { q: kecil(q, 0.47, -0.2), z: 0.4 }]);
}
function surya(j: Jaring, t: number) { new Asah(j, t, B.topas).permata([{ q: bundar(8, 1.03, 0.5), z: 0 }, { q: bundar(8, 0.8, 1), z: 0.27, selang: true }, { q: bundar(8, 0.52, 1.5), z: 0.42, selang: true }]); }
function rimba(j: Jaring, t: number) {
  const a = new Asah(j, t, B.zamrud);
  for (const s of [1, -1]) {
    const p = (x: number, y: number, z: number): V3 => [x, y, z * s], C = p(0, 0.08, 0.6), bawah = p(0, -0.74, 0.34), A = (k: number) => p(k * 0.62, 0.42, 0.34), D = (k: number) => p(k * 0.62, -0.4, 0.3);
    // tiga muka kubus yang bertemu di tengah
    a.bidang([C, A(1), p(0.3, 0.76, 0.28), p(-0.3, 0.76, 0.28), A(-1)]); for (const k of [1, -1]) a.bidang([C, A(k), D(k), bawah]);
    // pinggir miring yang mengelilinginya
    const l = (k: number) => [p(k * 0.36, 1.02, 0), p(k * 0.98, 0.42, 0), p(k * 0.98, -0.44, 0)]; a.bidang([p(-0.3, 0.76, 0.28), p(0.3, 0.76, 0.28), l(1)[0], l(-1)[0]]);
    for (const k of [1, -1]) { const [x, y, z] = l(k); a.bidang([p(k * 0.3, 0.76, 0.28), x, y, A(k)]); a.bidang([A(k), y, z, D(k)]); a.bidang([D(k), z, p(0, -1.08, 0), bawah]); }
  }
}
function lumut(j: Jaring, t: number) {
  const q = (d: number): Titik[] => { const w = 0.78 - d, h = 1.03 - d, c = 0.3 - d * 0.35; return [[-w + c, h], [w - c, h], [w, h - c], [w, -h + c], [w - c, -h], [-w + c, -h], [-w, -h + c], [-w, h - c]]; };
  new Asah(j, t, B.giok).permata([{ q: q(0), z: 0 }, { q: q(0.17), z: 0.2 }, { q: q(0.35), z: 0.34 }]);
}
function tirta(j: Jaring, t: number) {
  const q: Titik[] = [[0, 1.12], [0.4, 0.42], [0.72, -0.12], [0.7, -0.6], [0.36, -0.96], [-0.36, -0.96], [-0.7, -0.6], [-0.72, -0.12], [-0.4, 0.42]];
  new Asah(j, t, B.air).permata([{ q, z: 0 }, { q: kecil(q, 0.74, -0.3), z: 0.28 }, { q: kecil(q, 0.42, -0.3), z: 0.42 }]);
}
function wengi(j: Jaring, t: number) {
  const q: Titik[] = [[0, 1.16], [0.6, 0], [0, -1.16], [-0.6, 0]]; new Asah(j, t, B.kecubung).permata([{ q, z: 0 }, { q: kecil(q, 0.5), z: 0.34 }], [B.inti, P.inti]);
  // tiga pecahan kecil mengambang di sisinya
  const s = new Asah(j, PECAHAN, B.kecubung); for (const [x, y, w, h, m] of [[-0.62, 0.62, 0.13, 0.27, 0.1], [0.62, 0.56, 0.08, 0.16, -0.06], [-0.5, -0.72, 0.08, 0.17, -0.05]]) for (const z of [1, -1]) { const p: V3[] = [[x + m, y + h, 0], [x + w, y, 0], [x - m, y - h, 0], [x - w, y, 0]], c: V3 = [x, y, 0.09 * z]; for (let i = 0; i < 4; i++) s.bidang([p[i], p[(i + 1) % 4], c]); }
}
function kembang(j: Jaring, t: number) {
  const a = new Asah(j, t, B.mawar), n = 6, r = (y: number, R: number): V3[] => Array.from({ length: n }, (_, i) => { const w = ((i + 0.5) / n) * Math.PI * 2; return [Math.sin(w) * R, y, Math.cos(w) * R]; }), A = r(0.5, 0.6), D = r(-0.5, 0.6), a2 = r(0.86, 0.3), d2 = r(-0.86, 0.3);
  for (let i = 0; i < n; i++) { const h = (i + 1) % n; a.bidang([A[i], A[h], D[h], D[i]]); a.bidang([a2[i], a2[h], A[h], A[i]]); a.bidang([D[i], D[h], d2[h], d2[i]]); a.bidang([[0, 1.1, 0], a2[h], a2[i]]); a.bidang([[0, -1.1, 0], d2[i], d2[h]]); }
}

export const BENTUK = { geni, surya, rimba, lumut, tirta, wengi, kembang };
/** semua batu dalam satu jaring; nomor tulang mengikuti urutan SAPTA. */
export function jaringSapta(urut: (keyof typeof BENTUK)[]) { const j = new Jaring(); urut.forEach((id, t) => BENTUK[id](j, t)); return j; }
