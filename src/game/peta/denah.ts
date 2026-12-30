/**
 * DENAH kampung: tinggi tanah, tepi air, jalan, dan penghalang. Semua bagian lain (lukisan tanah, tebing, tabrakan, jalan otomatis) membaca dari sini,
 * jadi bentuk yang terlihat dan yang bisa diinjak selalu sama. x = kanan, z = ke arah kamera, y = atas.
 *   L0 perkemahan dan tepi kolam | L1 teras kampung | L2 pelataran gerbang candi
 */
import * as C from "./denahCandi";
import * as H from "./denahHutan";
import * as L from "./denahLembah";
import * as B from "./denahBambu";
import * as R from "./denahBalai";
import * as S from "./denahSitus";
import * as T from "./denahWatu";
import * as D from "./denahTelaga";

export const X0 = -19, X1 = 19, Z0 = -17, Z1 = 18;
/** tembok dan air berlanjut sejauh ini di luar map supaya tepinya tidak pernah terlihat; hamparan tanah sejauh JAUH. */
export const LUAR = 13, JAUH = 24;
/** kamera isometrik: diputar 45 derajat, jadi atas layar = barat laut. */
export const PUTAR = 45, ARAH = (PUTAR * Math.PI) / 180;
/** arah kanan layar dan arah mendekat ke kamera, di atas tanah. */
export const KANAN = { x: Math.cos(ARAH), z: -Math.sin(ARAH) }, DEPAN = { x: Math.sin(ARAH), z: Math.cos(ARAH) };
/** geseran di dunia untuk `r` satuan ke kanan layar dan `d` satuan mendekat ke kamera. */
export const layar = (r: number, d: number): P2 => [KANAN.x * r + DEPAN.x * d, KANAN.z * r + DEPAN.z * d];
/** arah kamera SAAT INI: berubah saat pemain memutar kamera. Tata letak dunia dan adegan memakai yang tetap di atas; semua yang menghadap layar memakai yang ini. */
export const kini = { az: ARAH, kanan: { ...KANAN }, depan: { ...DEPAN } };
export function arahkan(az: number) { kini.az = az; kini.kanan.x = kini.depan.z = Math.cos(az); kini.depan.x = Math.sin(az); kini.kanan.z = -kini.depan.x; }
export const layarKini = (r: number, d: number): P2 => [kini.kanan.x * r + kini.depan.x * d, kini.kanan.z * r + kini.depan.z * d];
export const L1 = 2, L2 = 4.2, AIR = -0.5;
export type P2 = [number, number];
export interface Kotak { x0: number; x1: number; z0: number; z1: number }

/** tepi teras L1, dari kanan ke kiri: lurus = tembok, melengkung = tebing. */
export const TEPI1: P2[] = [[X1 + LUAR, 0.6], [-2.2, 0.6], [-3.5, 0.4], [-4.7, -0.35], [-5.55, -1.7], [-5.95, -3.4], [-5.9, -5.4], [-6.2, -7.4], [-6.9, -9.2]];
/** kaki L2, dari kanan ke kiri. */
export const TEPI2: P2[] = [[X1 + LUAR, -6.8], [2.7, -6.8], [2.0, -7.7], [0.6, -8.6], [-2, -9.2], [-5, -9.5], [-6.9, -9.8], [-9, -10.3], [-12, -10.6], [-14.6, -10], [-16.8, -8.2], [X0 - 2, -6.4], [X0 - LUAR, -6.0]];
const KOLAM: P2[] = [[-5.2, 2.9], [-7.4, 2.5], [-9.8, 3.0], [-12.4, 2.6], [-14.3, 1.3], [-15.1, 0.2], [-14.6, -1.1], [-15.4, -2.5], [-14.9, -3.8], [-15.6, -5.3], [-14.8, -6.7], [-15.1, -8.4], [-14.2, -9.6], [-14.2, -12], [-5, -12], [-4, -6], [-3, 0], [-1, 0]];
const wil1: P2[] = [...TEPI1, ...[...TEPI2].filter(([x]) => x > -7).reverse()], wil2: P2[] = [...TEPI2, [X0 - LUAR, -40], [X1 + LUAR, -40]];
export const WILAYAH1 = wil1, WILAYAH2 = wil2;

/** jembatan dan dua tangga: tempat ketinggian berubah tetapi tetap bisa dilewati. */
export const JEMBATAN: Kotak = { x0: 2.4, x1: 4.4, z0: 0.5, z1: 4.0 };
export const TANGGA1: Kotak = { x0: 2.4, x1: 4.4, z0: -2.7, z1: 0.5 };
export const TANGGA2: Kotak = { x0: 6.4, x1: 8.8, z0: -6.9, z1: -3.5 };
const di = (k: Kotak, x: number, z: number, m = 0) => x > k.x0 - m && x < k.x1 + m && z > k.z0 - m && z < k.z1 + m;

/** garis patah dalam bentuk siap hitung: tiap ruas [x, z, arah x, arah z, 1/panjang²]. Garisnya tetap selama game, jadi disusun sekali. Fungsi di bawah dipanggil jutaan kali saat map dibangun. */
const ruas = new WeakMap<P2[], Float64Array>();
function susunRuas(p: P2[]) {
  const n = p.length, o = new Float64Array(n * 5); // ruas ke-0 = penutup, dari titik terakhir ke titik pertama
  for (let i = 0; i < n; i++) { const [a, b] = p[i ? i - 1 : n - 1], [c, d] = p[i], u = c - a, v = d - b; o.set([a, b, u, v, u * u + v * v], i * 5); }
  ruas.set(p, o); return o;
}
export function dalam(p: P2[], x: number, z: number) {
  const o = ruas.get(p) ?? susunRuas(p); let di = false;
  for (let i = 0; i < o.length; i += 5) { const b = o[i + 1], d = p[i / 5][1]; if (d > z !== b > z) { const [a, e] = p[i / 5], c = o[i]; if (x < ((c - a) * (z - e)) / (b - e) + a) di = !di; } }
  return di;
}
export function jarakGaris(p: P2[], x: number, z: number, tutup = false) {
  const o = ruas.get(p) ?? susunRuas(p); let m = 1e18;
  for (let i = tutup ? 0 : 5; i < o.length; i += 5) {
    const a = x - o[i], b = z - o[i + 1], u = o[i + 2], v = o[i + 3]; let t = (a * u + b * v) / o[i + 4]; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const e = a - u * t, f = b - v * t, q = e * e + f * f; if (q < m) m = q;
  }
  return Math.sqrt(m);
}
/** jarak ke tepi air: negatif di dalam air. Tepi selatan kanal berkelok sedikit. */
export function tepiAir(x: number, z: number) {
  if (x < D.BATAS) return D.tepiAir(x - D.HX, z);
  if (x < T.BATAS) return T.tepiAir();
  if (x < R.BATAS) return R.tepiAir();
  if (x < B.BATAS) return B.tepiAir(x - B.HX, z);
  if (x < L.BATAS) return L.tepiAir(x - L.HX, z);
  if (x < H.BATAS) return H.tepiAir(x - H.HX, z);
  if (x > S.BATAS) return S.tepiAir();
  if (x > C.BATAS) return C.tepiAir(x - C.HX, z);
  const kolam = jarakGaris(KOLAM, x, z, true) * (dalam(KOLAM, x, z) ? -1 : 1) + (x < -5 ? 0.09 * Math.sin(x * 2.3 + z * 1.1) + 0.07 * Math.sin(z * 3.1 - x * 1.7) : 0);
  const s = 3.0 + 0.22 * Math.sin(x * 0.9) + 0.12 * Math.sin(x * 2.3 + 1), kanal = x > -6 ? Math.max(z - s, -0.5 - z) : 9;
  return Math.min(kolam, kanal);
}
const halus = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** tanah bawah termasuk dasar kolam. */
export const tinggi0 = (x: number, z: number) => -1.5 * (1 - halus(-1.5, 0.55, tepiAir(x, z)));
export const lengkung = (z: number) => { const k = (JEMBATAN.z1 - z) / (JEMBATAN.z1 - JEMBATAN.z0); return 0.14 * k + 0.3 * Math.sin(Math.PI * k); };
export type Alas = "tanah" | "rumput" | "batu" | "kayu";
/** tinggi pijakan di satu titik. */
export function tinggi(x: number, z: number) {
  if (x < D.BATAS) return D.tinggi(x - D.HX, z);
  if (x < T.BATAS) return T.tinggi(x - T.HX, z);
  if (x < R.BATAS) return R.tinggi();
  if (x < B.BATAS) return B.tinggi(x - B.HX, z);
  if (x < L.BATAS) return L.tinggi(x - L.HX, z);
  if (x < H.BATAS) return x < H.BATAS_G ? H.GELANGGANG.dasar(x - H.GELANGGANG.HX, z) : H.tinggi(x - H.HX, z);
  if (x > S.BATAS) return S.tinggi(x - S.HX, z);
  if (x > C.BATAS) return C.tinggi(x - C.HX, z);
  if (di(TANGGA2, x, z)) return L1 + ((TANGGA2.z1 - z) / (TANGGA2.z1 - TANGGA2.z0)) * (L2 - L1);
  if (di(TANGGA1, x, z)) return 0.14 + ((TANGGA1.z1 - z) / (TANGGA1.z1 - TANGGA1.z0)) * (L1 - 0.14);
  if (di(JEMBATAN, x, z)) return lengkung(z);
  if (dalam(wil2, x, z)) return L2;
  if (dalam(wil1, x, z)) return L1;
  return tinggi0(x, z);
}

/* ---------- jalan & bahan tanah ---------- */
/** jalan batu: [titik-titik, setengah lebar]. */
export const JALAN: [P2[], number][] = [
  [[[-7.4, 7.0], [-4, 6.4], [0, 6.2], [2.6, 5.4], [3.4, 3.9]], 0.75],
  [[[3.4, -2.6], [2.6, -3.0], [0.4, -2.9], [-1.7, -3.1], [-1.7, -3.9]], 0.85],
  [[[3.4, -2.6], [5.2, -2.6], [7.0, -2.9], [7.6, -3.6]], 0.95],
  [[[5.2, -2.4], [9, -1.6], [12.8, -1.9], [13.7, -3]], 0.7],
  [[[7.6, -6.8], [7.6, -11.5]], 1.45],
];
/** pasir terang: pusat, jari-jari x, jari-jari z. Sisanya rumput. */
export const PASIR: [number, number, number, number][] = [[-7.6, 7.4, 5.0, 3.0], [0, 6, 4.6, 1.3], [-1.4, -1.8, 5.2, 2.7], [4.6, -2.0, 4.6, 2.2], [9.5, -2, 5.6, 1.9], [14, -1.6, 4.4, 1.5], [7.6, -9, 3.4, 3.6], [9.6, 4.4, 1.6, 1.0]];
/** 0..1 seberapa berpasir (1) atau berumput (0). */
export function pasir(x: number, z: number) {
  if (x < D.BATAS) return D.pasir(x - D.HX, z);
  if (x < T.BATAS) return T.pasir(x - T.HX, z);
  if (x < R.BATAS) return R.pasir();
  if (x < B.BATAS) return B.pasir(x - B.HX, z);
  if (x < L.BATAS) return L.pasir(x - L.HX, z);
  if (x < H.BATAS) return H.pasir(x - H.HX, z);
  if (x > S.BATAS) return S.pasir(x - S.HX, z);
  if (x > C.BATAS) return C.pasir(x - C.HX, z);
  let m = 9;
  for (const [a, b, r, s] of PASIR) m = Math.min(m, Math.hypot((x - a) / r, (z - b) / s));
  return 1 - halus(0.82, 1.12, m);
}
/** jalan setapak dari perkemahan ke gapura hutan di barat: 0..1. Terpisah dari PASIR supaya susunan rumput dan batu kampung tidak bergeser. */
export const LORONG: P2[] = [[-9.4, 7.3], [-11.6, 7.45], [-13.6, 7.25], [-16, 7.1], [-19.5, 6.9], [-26, 7.4]];
export function lorong(x: number, z: number) { return x > -9 || x < -30 || z < 4 || z > 11 ? 0 : 1 - halus(0.42, 0.95, jarakGaris(LORONG, x, z) + 0.12 * Math.sin(x * 2.1 + z)); }
/** pintu ke hutan di kampung. */
export const GAPURA = { x: -14.05, z: 7.2 };
export function dekatJalan(x: number, z: number) { if (x < D.BATAS) return D.dekatJalan(x - D.HX, z); if (x < T.BATAS) return T.dekatJalan(x - T.HX, z); if (x < R.BATAS) return R.dekatJalan(); if (x < B.BATAS) return B.dekatJalan(x - B.HX, z); if (x < L.BATAS) return L.dekatJalan(x - L.HX, z); if (x < H.BATAS) return H.dekatJalan(x - H.HX, z); if (x > S.BATAS) return S.dekatJalan(x - S.HX, z); if (x > C.BATAS) return C.dekatJalan(x - C.HX, z); let m = 9; for (const [p, w] of JALAN) m = Math.min(m, jarakGaris(p, x, z) - w); return m; }
export function alas(x: number, z: number): Alas {
  if (x < D.BATAS) return D.alas(x - D.HX, z);
  if (x < T.BATAS) return T.alas(x - T.HX, z);
  if (x < R.BATAS) return R.alas();
  if (x < B.BATAS) return B.alas(x - B.HX, z);
  if (x < L.BATAS) return L.alas(x - L.HX, z);
  if (x < H.BATAS) return H.alas(x - H.HX, z);
  if (x > S.BATAS) return S.alas(x - S.HX, z);
  if (x > C.BATAS) return C.alas(x - C.HX, z);
  if (di(JEMBATAN, x, z)) return "kayu";
  if (di(TANGGA1, x, z) || di(TANGGA2, x, z) || dekatJalan(x, z) < 0) return "batu";
  return pasir(x, z) > 0.5 || lorong(x, z) > 0.5 ? "tanah" : "rumput";
}

/* ---------- penghalang ---------- */
export interface Bulat { x: number; z: number; r: number; hidup?: boolean }
/** batas satu tempat: kisi jalan otomatis (x0..z1) dan daerah yang boleh dilewati (kiri..depan). */
export interface Tempat extends Kotak { kiri: number; kanan: number; belakang: number; depan: number }
export const KAMPUNG: Tempat = { x0: X0, x1: X1, z0: Z0, z1: Z1, kiri: X0 + 4.5, kanan: X1 - 1.6, belakang: -11.4, depan: 11.2 };
export class Halangan {
  /** `tutup` = daerah terlarang tambahan (koordinat dunia), di luar tinggi tanah dan benda. */
  constructor(readonly t: Tempat = KAMPUNG, private tutup?: (x: number, z: number) => boolean) {}
  kotak: Kotak[] = [];
  bulat: Bulat[] = [];
  tambahKotak(x: number, z: number, w: number, d: number) { this.kotak.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 }); }
  tambahBulat(x: number, z: number, r: number, hidup = false) { const b: Bulat = { x, z, r, hidup }; this.bulat.push(b); return b; }
  /** boleh berdiri di sini dari ketinggian y? */
  bisa(x: number, z: number, y: number, r = 0.26) {
    const t = this.t; if (x < t.kiri || x > t.kanan || z > t.depan || z < t.belakang) return false;
    for (const k of this.kotak) if (di(k, x, z, r)) return false;
    for (const b of this.bulat) if (Math.hypot(b.x - x, b.z - z) < b.r + r) return false;
    if (this.tutup?.(x, z)) return false;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.2832, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, h = tinggi(px, pz);
      if (Math.abs(h - y) > 0.36 || h < -0.3) return false;
    }
    return true;
  }
  /** petak yang tidak pernah berubah (medan dan benda diam) dihitung sekali; warga yang berjalan diuji tiap kali. */
  private kisi?: { bebas: Uint8Array; y: Float32Array };
  siapkan(S = 0.3, R = 0.275) {
    if (this.kisi) return this.kisi; const { x0: X0, x1: X1, z0: Z0, z1: Z1 } = this.t;
    const W = Math.ceil((X1 - X0) / S), H = Math.ceil((Z1 - Z0) / S), k = { bebas: new Uint8Array(W * H), y: new Float32Array(W * H) }, semua = this.bulat; this.bulat = semua.filter((b) => !b.hidup);
    for (let i = 0; i < W * H; i++) { const x = X0 + (i % W) * S, z = Z0 + Math.floor(i / W) * S; k.y[i] = tinggi(x, z); k.bebas[i] = this.bisa(x, z, k.y[i], R) ? 1 : 0; }
    this.bulat = semua; return (this.kisi = k);
  }
  /** hitung ulang petak di sekitar sini saja: pijakannya berubah (jembatan selesai dibangun). */
  perbarui(k: Kotak, S = 0.3, R = 0.275) {
    const K = this.kisi; if (!K) return; const { x0: X0, x1: X1, z0: Z0 } = this.t, W = Math.ceil((X1 - X0) / S), semua = this.bulat; this.bulat = semua.filter((b) => !b.hidup);
    for (let i = 0; i < K.bebas.length; i++) { const x = X0 + (i % W) * S, z = Z0 + Math.floor(i / W) * S; if (!di(k, x, z)) continue; K.y[i] = tinggi(x, z); K.bebas[i] = this.bisa(x, z, K.y[i], R) ? 1 : 0; }
    this.bulat = semua;
  }
  /** jalan terpendek di petak 0,3 satuan (A*), untuk ketuk-untuk-jalan. Tujuan yang tertutup diganti titik terdekat yang bisa dicapai. */
  jalur(ax: number, az: number, bx: number, bz: number): P2[] {
    const { x0: X0, x1: X1, z0: Z0, z1: Z1 } = this.t, S = 0.3, R = 0.275, W = Math.ceil((X1 - X0) / S), H = Math.ceil((Z1 - Z0) / S), kx = (x: number) => Math.round((x - X0) / S), kz = (z: number) => Math.round((z - Z0) / S);
    const px = (i: number) => X0 + (i % W) * S, pz = (i: number) => Z0 + Math.floor(i / W) * S, akhir = kz(bz) * W + kx(bx), h = (i: number) => Math.hypot(px(i) - bx, pz(i) - bz);
    const { bebas: diam, y: Y } = this.siapkan(), hidup = this.bulat.filter((b) => b.hidup), boleh = new Int8Array(W * H).fill(-1), ok = (i: number) => (boleh[i] < 0 ? (boleh[i] = diam[i] && !hidup.some((b) => Math.hypot(b.x - px(i), b.z - pz(i)) < b.r + R) ? 1 : 0) : boleh[i]) === 1;
    const g = new Float32Array(W * H).fill(1e9), dari = new Int32Array(W * H).fill(-1), buka: [number, number][] = [];
    const masuk = (q: number, i: number) => { let n = buka.push([q, i]) - 1; while (n) { const a = (n - 1) >> 1; if (buka[a][0] <= q) break; buka[n] = buka[a]; buka[a] = [q, i]; n = a; } };
    const ambil = () => { const o = buka[0], e = buka.pop()!; if (buka.length) { let n = 0; for (;;) { let c = n * 2 + 1; if (c >= buka.length) break; if (c + 1 < buka.length && buka[c + 1][0] < buka[c][0]) c++; if (buka[c][0] >= e[0]) break; buka[n] = buka[c]; n = c; } buka[n] = e; } return o[1]; };
    // mulai dari semua petak bebas di sekitar pemain, jadi berdiri mepet penghalang pun tetap dapat jalan
    let dekat = -1, dd = 1e9; const cx0 = kx(ax), cz0 = kz(az), y0 = tinggi(ax, az);
    for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const i = (cz0 + b) * W + cx0 + a; if (cx0 + a < 0 || cx0 + a >= W || i < 0 || i >= W * H || !ok(i) || Math.abs(Y[i] - y0) > 0.42 || !this.lurus([ax, az], [px(i), pz(i)], 0.2)) continue; g[i] = Math.hypot(px(i) - ax, pz(i) - az); masuk(g[i] + h(i), i); }
    for (let n = 0; buka.length && n < 24000; n++) {
      const i = ambil(); if (boleh[i] === 2) continue; boleh[i] = 2;
      if (h(i) < dd) { dd = h(i); dekat = i; }
      if (i === akhir) break;
      const cx = i % W, y = Y[i], bebas = (j: number) => boleh[j] === 2 || ok(j);
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const j = i + a + b * W; if (cx + a < 0 || cx + a >= W || j < 0 || j >= W * H || boleh[j] === 2 || !ok(j) || Math.abs(Y[j] - y) > 0.42) continue;
        if (a && b && (!bebas(i + a) || !bebas(i + b * W))) continue;
        const q = g[i] + Math.hypot(a, b) * S; if (q < g[j] - 1e-4) { g[j] = q; dari[j] = i; masuk(q + h(j), j); }
      }
    }
    if (dekat < 0) return [];
    const o: P2[] = []; for (let i = dekat; i >= 0; i = dari[i]) o.push([px(i), pz(i)]);
    o.reverse(); if (dekat === akhir && this.lurus(o[o.length - 1], [bx, bz], R)) o.push([bx, bz]);
    // buang titik yang bisa dilewati lurus
    const r: P2[] = []; let c: P2 = [ax, az], i = 0;
    while (i < o.length) { let j = Math.min(o.length - 1, i + 16); for (; j > i; j--) if (this.lurus(c, o[j], R)) break; r.push(o[j]); c = o[j]; i = j + 1; }
    return r;
  }
  private lurus(a: P2, b: P2, r: number) {
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.12));
    let y = tinggi(a[0], a[1]);
    for (let i = 1; i <= n; i++) { const x = a[0] + ((b[0] - a[0]) * i) / n, z = a[1] + ((b[1] - a[1]) * i) / n; if (!this.bisa(x, z, y, r)) return false; y = tinggi(x, z); }
    return true;
  }
}

/** pinggir map di sisi kamera sedikit meredup: bingkai teduh di bawah gambar, tetap terbaca hijaunya. */
export const gelapDepan = (z: number) => { const t = Math.max(0, Math.min(1, (z - 11.6) / 5)); return 1 - 0.24 * t * t * (3 - 2 * t); };
