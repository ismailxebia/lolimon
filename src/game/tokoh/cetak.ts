/**
 * BADAN 3D: data karakter (templat.ts) menjadi satu bentuk kaku, tinggal diputar.
 *  - Bentuk: tiap baris piksel = satu irisan mendatar. Lebarnya dari pose serong di lembar konsep, tebal depan-belakangnya
 *    dari tabel `tebal`.
 *  - Warna: gambar konsep ditembakkan ke permukaan dari arah gambarnya, lalu MENEMPEL di sana. Sisi yang tidak terlihat
 *    diisi cerminnya; punggung dan rambut belakang dari cat karakter itu. Tidak ada gambar yang berganti saat berputar.
 * Ruang tokoh dalam piksel: x = kirinya (kanan layar dari depan), y ke atas dari tanah, z ke depan.
 */
import * as THREE from "three";
import { BAR, DAGU, KOL, periksa, PINGGUL, tinta, TULANG as T, type Art, type Belakang, type Karakter, type Kotak, type Kulit, type Tempelan, type Tinta, type Titik } from "./templat";

export const CX = 16.5, ALAS = 81.5;
export const L = { kepala: 0, badan: 1, lenganR: 2, lenganL: 3, pinggul: 4, kakiR: 5, kakiL: 6, benda: 7 } as const;
const NL = 7;
export { T };
export type V3 = [number, number, number];

/* ---------- gambar ---------- */
type Kisi = string[][];
export const kisi = (a: Art): Kisi => {
  const g = Array.from({ length: BAR }, () => new Array<string>(KOL).fill(""));
  for (const [r, c, s] of a) for (let i = 0; i < s.length; i++) if (s[i] !== "." && c + i >= 0 && c + i < KOL) g[r][c + i] = s[i];
  return g;
};
const saring = (g: Kisi, ok: (r: number, c: number) => boolean): Kisi => g.map((b, r) => b.map((x, c) => (x && ok(r, c) ? x : "")));
const mulus = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const isiKosong = (g: Kisi, a: Art = []) => kisi(a).forEach((b, r) => b.forEach((x, c) => { if (x) g[r][c] ||= x; }));
/** gambar konsep dipilah per bagian badan (urutan L). Mata, alis, dan mulut dikosongkan jadi kulit; dicap belakangan supaya tajam. */
function lapisKonsep(K: Karakter): Kisi[] {
  const kep = kisi(K.gambar.kepala), badan = kisi(K.gambar.badan), k = kisi(K.gambar.kaki), { mataDekat, alisDekat, mataJauh, alisJauh, mulut } = K.wajah;
  for (const q of [mataDekat, alisDekat, mataJauh, alisJauh, mulut] as Kotak[]) for (let r = q[0]; r <= q[1]; r++) for (let c = q[2]; c <= q[3]; c++) kep[r][c] = "s";
  const kanan = saring(k, (r, c) => r >= 50 && c < K.belahKaki), kiri = saring(k, (r, c) => r >= 50 && c >= K.belahKaki);
  isiKosong(badan, K.tertutup?.badan); isiKosong(k, K.tertutup?.kaki);
  // kaki jauh digambar lebih tinggi karena perspektif; di badan 3D keduanya sama tinggi
  return [kep, badan, kisi(K.gambar.lenganDekat), kisi(K.gambar.lenganJauh), saring(k, (r) => r <= 56), kanan, kiri.map((_, r) => kiri[r >= 60 ? Math.max(0, r - K.kakiJauhNaik) : r])];
}
/** letak di sekitar satu piksel, terdekat dulu. */
const SEKITAR = Array.from({ length: 13 * 25 }, (_, n) => [Math.floor(n / 25) - 6, (n % 25) - 12]).sort(([a, b], [c, d]) => b * b + a * a * 2.5 - (d * d + c * c * 2.5));
/** buang garis tepi dari gambar (shader yang menggambarnya) dan isi lubang dengan huruf terdekat. */
function kupas(g: Kisi, l: number, utuh: Kisi, GARIS: Set<string>) {
  const buang = (x: string) => GARIS.has(x) || (l >= L.pinggul && x === "e");
  const ada = (r: number, c: number) => r >= 0 && c >= 0 && r < BAR && c < KOL && !!g[r][c];
  const h = g.map((b) => [...b]), garis = g.map((b) => b.map(() => ""));
  for (let r = 0; r < BAR; r++) for (let c = 0; c < KOL; c++) {
    if (!g[r][c] || (ada(r - 1, c) && ada(r + 1, c) && ada(r, c - 1) && ada(r, c + 1))) continue;
    const luar = [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([j, i]) => !utuh[r + j]?.[c + i]); // berbatasan dengan latar: warnanya persis gambar
    garis[r][c] = luar || GARIS.has(g[r][c]) || g[r][c] === "m" ? g[r][c] : "*"; // * = tepi tanpa garis: menyatu dengan bagian lain
    if (buang(g[r][c])) h[r][c] = "";
  }
  const src = h.map((b) => [...b]);
  for (let r = 0; r < BAR; r++) for (let c = 0; c < KOL; c++) {
    if (h[r][c]) continue;
    let best = "";
    for (const [j, i] of SEKITAR) { const q = src[r + j]?.[c + i]; if (q && q !== "_") { best = q; break; } }
    h[r][c] = best || g[r][c];
  }
  return { h, garis };
}
const tepi = (g: Kisi, r: number): [number, number] | null => { const b = g[r], lo = b.findIndex(Boolean); if (lo < 0) return null; let hi = KOL - 1; while (!b[hi]) hi--; return [lo, hi + 1]; };

/* ---------- bentuk ---------- */
const baca = (t: [number, number, number][], r: number): [number, number] => {
  let i = 0; while (i < t.length - 2 && t[i + 1][0] <= r) i++;
  const [a, b] = [t[i], t[i + 1]], k = Math.min(1, Math.max(0, (r - a[0]) / (b[0] - a[0])));
  return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
};
const N = 96, rad = Math.PI / 180, az = (j: number) => (j / N) * Math.PI * 2; // sudut 0 = depan, 90 = kiri tokoh
interface Irisan { cx: number; cz: number; R: number[] }
/** batas terjauh irisan ke arah layar dir (+1 kanan, -1 kiri) bila dilihat dari sudut a. */
const SIN = Array.from({ length: N }, (_, j) => Math.sin(az(j))), COS = Array.from({ length: N }, (_, j) => Math.cos(az(j)));
const batas = ({ cx, cz, R }: Irisan, a: number, dir: number) => { const c = Math.cos(a), s = Math.sin(a); let m = -1e9; for (let j = 0; j < N; j++) { const k = dir * ((cx + R[j] * SIN[j]) * c + (cz + R[j] * COS[j]) * s); if (k > m) m = k; } return dir * m; };
/** dorong permukaan di dekat siluet supaya tepinya jatuh tepat pada tepi gambar. */
function pas(q: Irisan, a: number, lo: number, hi: number, cermin: boolean, pakai = [true, true]) {
  const dorong = (pusat: number, d: number) => { for (let j = 0; j < N; j++) { let s = Math.abs(az(j) - pusat) % (Math.PI * 2); if (s > Math.PI) s = Math.PI * 2 - s; const w = s < 0.62 ? Math.cos((s / 0.62) * (Math.PI / 2)) ** 2 : 0; q.R[j] = Math.max(0.4, q.R[j] + d * w); } };
  const awal = [...q.R];
  for (let i = 0; i < 24; i++) {
    const dh = hi - batas(q, a, 1), dl = batas(q, a, -1) - lo;
    if (pakai[1]) { dorong(Math.PI / 2 - a, dh * 0.8); if (cermin) dorong(-(Math.PI / 2 - a) + Math.PI * 2, dh * 0.8); }
    if (pakai[0]) { dorong(Math.PI * 1.5 - a, dl * 0.8); if (cermin) dorong(Math.PI / 2 + a, dl * 0.8); }
    q.R = q.R.map((v, j) => Math.min(awal[j] + 2.2, Math.max(awal[j] - 1.8, v)));
  }
}
const elips = (rx: number, rz: number, n = 2) => Array.from({ length: N }, (_, j) => (Math.abs(Math.sin(az(j)) / rx) ** n + Math.abs(Math.cos(az(j)) / rz) ** n) ** (-1 / n));
/** kapsul mendatar untuk sepatu: tumit di (hx,hz), ujung di (tx,tz), dilihat dari titik tengahnya. */
function kapsul(hx: number, hz: number, tx: number, tz: number, r: number): Irisan {
  const cx = (hx + tx) / 2, cz = (hz + tz) / 2, dx = tx - hx, dz = tz - hz, l2 = dx * dx + dz * dz || 1;
  const sd = (x: number, z: number) => { const k = Math.min(1, Math.max(0, ((x - hx) * dx + (z - hz) * dz) / l2)); return Math.hypot(x - hx - dx * k, z - hz - dz * k) - r; };
  return { cx, cz, R: Array.from({ length: N }, (_, j) => { let a = 0, b = 20; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (sd(cx + m * Math.sin(az(j)), cz + m * Math.cos(az(j))) < 0) a = m; else b = m; } return a; }) };
}
const rata = (a: number[], n: number) => a.map((_, i) => { let s = 0, m = 0; for (let k = -n; k <= n; k++) if (a[i + k] !== undefined) { const w = n + 1 - Math.abs(k); s += a[i + k] * w; m += w; } return s / m; });

interface Bagian { l: number; r0: number; r1: number; bobot: (r: number) => [number, number, number] }
const lengan = (a: number, b: number, c: number) => (r: number): [number, number, number] =>
  r < 32 ? [T.dada, a, 1 - mulus(27, 32, r) * 0.98] : r < 44 ? [a, b, 1 - mulus(36.5, 41.5, r)] : [b, c, 1 - mulus(47.5, 49.5, r)];
const kaki = (a: number, b: number, c: number) => (r: number): [number, number, number] =>
  r < 56 ? [T.panggul, a, 1 - mulus(49, 54, r)] : r < 69 ? [a, b, 1 - mulus(59.5, 65.5, r)] : [b, c, 1 - mulus(74, 76, r)];
/** potongan badan. Batas atas kepala, ujung baju, dan pinggang mengikuti gambar; sendinya tetap. */
const bagian = ({ gambar: { kepala, badan, kaki: celana } }: Karakter): Bagian[] => [
  { l: L.kepala, r0: Math.min(...kepala.map((b) => b[0])), r1: Math.max(DAGU, ...kepala.map((b) => b[0])), bobot: (r) => (r <= DAGU ? [T.kepala, T.kepala, 1] : [T.kepala, T.dada, 1 - 0.65 * mulus(DAGU, DAGU + 9, r)]) }, // rambut panjang makin ke bawah makin ikut bahu
  { l: L.badan, r0: 23, r1: Math.max(...badan.map((b) => b[0])), bobot: (r) => (r < 28 ? [T.kepala, T.dada, 0.35 * (1 - mulus(23, 27, r))] : [T.dada, T.panggul, 1 - mulus(38, 48, r)]) },
  { l: L.lenganR, r0: 28, r1: 54, bobot: lengan(T.atasR, T.bawahR, T.tanganR) },
  { l: L.lenganL, r0: 28, r1: 54, bobot: lengan(T.atasL, T.bawahL, T.tanganL) },
  { l: L.pinggul, r0: Math.min(...celana.map((b) => b[0])), r1: 56, bobot: () => [T.panggul, T.panggul, 1] },
  { l: L.kakiR, r0: 50, r1: 81, bobot: kaki(T.pahaR, T.betisR, T.telapakR) },
  { l: L.kakiL, r0: 50, r1: 81, bobot: kaki(T.pahaL, T.betisL, T.telapakL) },
];

/** profil wajah: [garis tengah, pipi, belakang kepala] didorong keluar atau masuk. */
function lekuk(q: Irisan, [tengah, pipi, belakang]: [number, number, number] = [0, 0, 0]) {
  for (let j = 0; j < N; j++) {
    const t = Math.min(az(j), Math.PI * 2 - az(j)), puncak = (c: number, w: number) => Math.max(0, Math.cos(Math.min(1, Math.abs(t - c) / w) * (Math.PI / 2)));
    q.R[j] += tengah * puncak(0, 0.42) + pipi * puncak(0.5, 0.36) + belakang * puncak(Math.PI, 0.6);
  }
}
/** semua irisan, per bagian per baris. */
function bentuk(K: Karakter, BAGIAN: Bagian[], G: Kisi[]): Irisan[][] {
  const out: Irisan[][] = [], ab = K.sudut.badan * rad, telinga = K.telinga?.samping.map((b) => b[0]) ?? [], c = Math.cos(ab), s = Math.sin(ab);
  const ambil = (l: number, r: number): [number, number] => {
    if (l >= L.kakiR && r < 55) r = 55; // di atasnya kaki tertutup tangan
    for (let k = 0; k < 40; k++) { const e = tepi(G[l], r - k) ?? tepi(G[l], r + k); if (e) return [e[0] - CX, e[1] - CX]; } return [-3, 3]; };
  // bagian tengah: simetris kiri-kanan
  for (const [l, nama, a, n] of [[L.kepala, "kepala", K.sudut.kepala * rad, 2.1], [L.badan, "badan", ab, 2.4], [L.pinggul, "pinggul", ab, 2.4]] as const) {
    const B = BAGIAN[l], baris = Array.from({ length: B.r1 - B.r0 + 1 }, (_, i) => B.r0 + i), ukur = (r: number) => {
      const [lo, hi] = ambil(l, r), [depan, blk] = baca(K.tebal[nama], r), rz = (depan + blk) / 2, w = (hi - lo) / 2, q: Irisan = { cx: 0, cz: (depan - blk) / 2, R: [] };
      let rx = Math.sqrt(Math.max(1, w * w - (rz * Math.sin(a)) ** 2)) / Math.cos(a);
      for (let k = 0; k < 14; k++) { q.R = elips(rx, rz, n); rx = Math.max(1, rx + (2 * w - (batas(q, a, 1) - batas(q, a, -1))) * 0.45); }
      return { lo, hi, rz, rx, q };
    };
    // lebar pas dulu dan mulus antarbaris, baru tepinya digeser
    const U = baris.map(ukur), halus = rata(U.map((u) => u.rx), 2), RX = U.map((u, i) => (l === L.badan || (l === L.kepala && baris[i] > DAGU) ? halus[i] : u.rx));
    out[l] = baris.map((r, i) => {
      const { lo, hi, rz, q } = U[i]; q.R = elips(RX[i], rz, n);
      if (l === L.kepala && telinga.includes(r)) for (let j = 0; j < N; j++) q.R[j] += 0.9 * Math.max(0, 1 - Math.abs(Math.min(az(j), Math.PI * 2 - az(j)) - 1.62) / 0.28); // telinga menonjol
      pas(q, a, lo, hi, true);
      if (l === L.kepala) lekuk(q, K.profil[r]); // di luar siluet pose konsep, jadi pose itu tidak berubah
      return q;
    });
  }
  // anggota gerak: letak kiri & kanan dicari dari kedua sisi gambar sekaligus
  for (const [lr, ll] of [[L.lenganR, L.lenganL], [L.kakiR, L.kakiL]] as const) {
    const B = BAGIAN[lr], isKaki = lr === L.kakiR, rows = Array.from({ length: B.r1 - B.r0 + 1 }, (_, i) => B.r0 + i);
    const E = rows.map((r) => [ambil(lr, r), ambil(ll, r)] as const);
    const W0 = E.map(([k, j]) => (isKaki ? ((k[1] - k[0]) + (j[1] - j[0])) / 4 : (k[1] - k[0]) / 2)), betis = rows.findIndex((r) => r === 74), W = rata(W0, 3);
    const cN = E.map(([k]) => (k[0] + k[1]) / 2), cF = E.map(([, j], i) => (isKaki ? (j[0] + j[1]) / 2 : j[1] - W[i]));
    let Z = rata(cN.map((n, i) => (cF[i] + n) / 2 / s), 4);
    // kaki tegak dilihat dari samping; sisa selisih kiri-kanan masuk ke lebar pijakan masing-masing
    if (isKaki) Z = rows.map((r) => -0.2 - 0.8 * Math.min(1, (r - 50) / 25));
    // kuda-kuda dari pose samping lembar badan dasar: kaki kiri sedikit di depan kaki kanan
    const maju = rows.map((r) => (isKaki ? 1.3 * Math.min(1, (r - 50) / 25) : 0)), ZR = Z.map((z, i) => z - maju[i]), ZL = Z.map((z, i) => z + maju[i]);
    const XR = rata(cN.map((n, i) => (ZR[i] * s - n) / c), 3), XL = rata(cF.map((n, i) => (n - ZL[i] * s) / c), 3);
    if (isKaki) for (const x of [XR, XL]) x.forEach((_, i) => { if (rows[i] > 74) x[i] = x[betis - 1]; });
    if (isKaki) for (const z of [ZR, ZL]) z.forEach((_, i) => { if (rows[i] > 74) z[i] = z[betis - 1]; });
    out[lr] = []; out[ll] = [];
    rows.forEach((r, i) => {
      const buat = (sd: number): Irisan => {
        const X = sd < 0 ? XR : XL, Z = sd < 0 ? ZR : ZL;
        if (isKaki && r > 75) { // sepatu: ujungnya terbuka ke luar
          const p = K.sepatu.buka * rad, len = K.sepatu.panjang[r - 76], rr = K.sepatu.lebar[r - 76], hx = sd * X[i], hz = Z[i] - 0.4;
          return kapsul(hx, hz, hx + sd * Math.sin(p) * len, hz + Math.cos(p) * len, rr);
        }
        return { cx: sd * X[i], cz: Z[i], R: elips(W[i], W[i] * (isKaki ? 1.28 - 0.2 * mulus(54, 70, r) : 1.06), 2.2) };
      };
      const R = buat(-1), Li = buat(1), [k, j] = E[i];
      pas(R, ab, k[0], k[1], false); pas(Li, ab, j[0], j[1], false, [isKaki, true]);
      out[lr].push(R); out[ll].push(Li);
    });
    for (const S of [out[lr], out[ll]]) { const A = S.map((q) => q.R); S.forEach((q, i) => { if (rows[i] < 74 && i && A[i + 1]) q.R = q.R.map((v, j) => (A[i - 1][j] + 2.5 * v + A[i + 1][j]) / 4.5); }); }
  }
  return out;
}

/* ---------- mode polos: rambut dan baju dilepas dari badan yang sama ---------- */
const NAMA: Titik["bagian"][] = ["kepala", "badan", "lengan", "lengan", "pinggul", "kaki", "kaki"];
/** ganti tebal irisan dari kain menjadi kulit. Sumbu badan dan sendi tidak bergerak. */
function lepas(BAGIAN: Bagian[], I: Irisan[][], { ukuran: U, telapak }: Kulit, profil: Karakter["profil"]) {
  for (const { l, r0 } of BAGIAN) I[l].forEach((q, i) => {
    const r = r0 + i, nama = NAMA[l];
    if (nama === "kaki" && r > 75) { q.R = q.R.map((v) => Math.max(1.6, v - telapak)); return; }
    if (nama === "lengan" || nama === "kaki") { const [w, z] = baca(U[nama], r); q.R = elips(w, z, 2.2); return; }
    const u = U[nama], [w] = baca(u.map((b) => [b[0], b[1], 0]), r), [depan, blk] = baca(u.map((b) => [b[0], b[2], b[3]]), r), rz = (depan + blk) / 2;
    if (nama === "kepala") { q.cz = (depan - blk) / 2; q.R = elips(w, rz, 2.1); lekuk(q, profil[r]); return; }
    const geser = q.cz - (depan - blk) / 2; // sumbu badan tetap, jadi elipsnya diukur dari sumbu itu
    q.R = q.R.map((_, j) => { const s = Math.sin(az(j)), c = Math.cos(az(j)), A = (s / w) ** 2 + (c / rz) ** 2, B = (geser * c) / rz ** 2; return (-B + Math.sqrt(Math.max(0, B * B - A * ((geser / rz) ** 2 - 1)))) / A; });
  });
}
/** cat kulit menimpa cat baju di seluruh permukaan. */
function catKulit(BAGIAN: Bagian[], data: Uint8Array, { cat }: Kulit, { kode, garis }: Tinta) {
  for (const { l, r0, r1 } of BAGIAN) for (let r = r0; r <= r1; r++) for (let j = 0; j < PUTAR; j++) {
    const a = ((j + 0.5) / PUTAR) * 360, kiri = a < 180, bagian = NAMA[l], t = kiri ? a : 360 - a, h = cat({ bagian, r, t, luar: kiri === (l === L.lenganL || l === L.kakiL) });
    // 255 = tanpa garis di sambungan: bahu, leher, dan tengkuk menyatu
    const g = (bagian === "lengan" && r < 33) || (bagian === "badan" && r < 33) || (bagian === "kepala" && r > 20 && t > 95) ? 255 : garis.has(h) ? kode(h) : 0;
    data.set([kode(h), g, kode(h), g], ((l * BAR + r) * PUTAR + j) * 4);
  }
}

/* ---------- warna yang menempel ---------- */
export const PUTAR = 384; // petak warna mengelilingi badan
/** batas (derajat dari tengah wajah) geseran telinga: baris rambut meregang rata, baris wajah hanya di pipi. Shader memakai rumus yang sama. */
const batasGeser = (r: number, dahi: number) => 130 - 88 * Math.min(1, Math.max(0, (r - dahi + 2) / 4));
/** huruf cat belakang di baris r, x piksel dari garis tengah. */
const cat = (b: Belakang, r: number, x: number) => { const t = b.tempel?.find((q) => r >= q[0] && r <= q[1] && x >= q[2] && x < q[3]), p = b.pita?.[r]; return t ? t[4] : p ? p[Math.round(x) % p.length] : b.dasar; };
const PASANGAN = [L.kepala, L.badan, L.lenganL, L.lenganR, L.pinggul, L.kakiL, L.kakiR];
function warnai(K: Karakter, BAGIAN: Bagian[], { kode, garis: GARIS }: Tinta, G: Kisi[], I: Irisan[][]): Uint8Array {
  const { dahi } = K, panjang = BAGIAN[L.kepala].r1 > DAGU, puncak = BAGIAN[L.kepala].r0, ujung = BAGIAN[L.badan].r1, ketiak = BAGIAN[L.lenganR].r0;
  const data = new Uint8Array(PUTAR * BAR * NL * 4), utuh = Object.values(K.gambar).map(kisi).reduce((a, b) => a.map((x, r) => x.map((v, c) => b[r][c] || v))), P = G.map((g, l) => kupas(g, l, utuh, GARIS));
  P[L.badan].h[ujung - 1] = P[L.badan].h[ujung - 1].map((h, c) => (G[L.badan][ujung - 1][c] === "u" ? "u" : h)); // ujung kaus
  P[L.kepala].h[puncak] = P[L.kepala].h[puncak].map(() => "h"); // ubun-ubun polos: terlihat saat menunduk
  /** huruf gambar konsep di bagian l, baris r, sudut permukaan t; null = tidak terlihat dari arah konsep. */
  const konsepDi = (l: number, r: number, t: number): { h: string; g: string; hadap: number } | null => {
    const B = BAGIAN[l], q = I[l][r - B.r0], a = (l === L.kepala ? K.sudut.kepala : K.sudut.badan) * rad, e = tepi(G[l], r);
    if (!e) return null;
    const ri = (x: number) => { const f = (((x / (Math.PI * 2)) % 1) + 1) % 1 * N, i = Math.floor(f), u = f - i; return q.R[i % N] * (1 - u) + q.R[(i + 1) % N] * u; };
    const titik = (x: number) => [q.cx + ri(x) * Math.sin(x), q.cz + ri(x) * Math.cos(x)], p = titik(t), m = titik(t - 0.05), n = titik(t + 0.05);
    const nx = -(n[1] - m[1]), nz = n[0] - m[0], ln = Math.hypot(nx, nz) || 1, hadap = (nx * -Math.sin(a) + nz * Math.cos(a)) / ln;
    if (hadap < 0.02) return null;
    const kol = p[0] * Math.cos(a) + p[1] * Math.sin(a) + CX;
    if (l === L.lenganL && kol < e[0]) return null; // tertutup badan di gambar
    const k = Math.min(e[1] - 1, Math.max(e[0], Math.floor(kol)));
    // badan yang tertutup lengan dekat di gambar: polos seperti punggung
    if (l === L.badan && r >= ketiak && r <= Math.min(54, ujung - 3) && k > e[0] && kol < tepi(G[L.lenganR], r)![1] - 2.2) return { h: K.punggung.pita?.[r]?.[0] ?? K.punggung.dasar, g: "", hadap };
    if (l === L.badan && r === ujung && !G[l][r][k]) return { h: "", g: "", hadap }; // jaket terbuka: celana terlihat
    const g = P[l].garis[r][k];
    return { h: P[l].h[r][k], g: g === "*" && k > e[0] && k < e[1] - 1 ? "" : g, hadap };
  };
  const rambut = (r: number, m: number, sisi: number) => K.rambut(r, (sisi * Math.max(0, 180 - m)) / 5.73, (b, c) => P[L.kepala].h[b][c]);
  /** sudut di kepala saat dilihat tepat dari samping (telinga sudah bergeser penuh) untuk petak warna T0; kebalikan geseran di shader. Rambut di bawah dagu tidak bergeser. */
  const bentang = (r: number, T0: number) => { const t1 = batasGeser(r, dahi), GESER = r > DAGU ? 0 : K.geserTelinga; return T0 < 12 ? T0 : T0 < t1 ? 12 + (T0 - 12) * (1 + GESER / (t1 - 12)) : T0 + GESER; };
  const sisiKepala = (r: number, T0: number, sisi: number) => {
    const m = Math.min(179.9, bentang(r, T0)), h = K.sisi[r]?.[Math.floor(m / 5.73)] ?? ".";
    return h === "." ? rambut(r, m, sisi) : h;
  };
  const tepiGaris = (l: number, r: number, kanan: boolean) => { const e = tepi(G[l], r), g = e ? P[l].garis[r][kanan ? e[1] - 1 : e[0]] : ""; return GARIS.has(g) || g === "m" || g === "*" ? g : ""; };
  // kain lilit: jarak keliling badan dari garis tengah belakang, dalam piksel. Satu ukuran untuk semua baris, jadi kolom motifnya tegak
  const { lilit } = K.punggung, keliling: number[] = [];
  if (lilit !== undefined) {
    const S = I[L.badan].slice(lilit - BAGIAN[L.badan].r0), R = Array.from({ length: N }, (_, j) => S.reduce((s, q) => s + q.R[j], 0) / S.length), cz = S.reduce((s, q) => s + q.cz, 0) / S.length, titik = (j: number) => [R[j % N] * Math.sin(az(j)), cz + R[j % N] * Math.cos(az(j))];
    keliling[N / 2] = 0; for (let j = N / 2 - 1; j >= 0; j--) { const [x, z] = titik(j), [u, v] = titik(j + 1); keliling[j] = keliling[j + 1] + Math.hypot(x - u, z - v); }
  }
  const jarakLilit = (t: number) => { const f = (Math.min(t, Math.PI * 2 - t) / (Math.PI * 2)) * N, i = Math.min(N / 2 - 1, Math.floor(f)); return keliling[i] + (keliling[i + 1] - keliling[i]) * (f - i); };
  for (const B of BAGIAN) for (let r = B.r0; r <= B.r1; r++) for (let j = 0; j < PUTAR; j++) {
    const l = B.l, t = ((j + 0.5) / PUTAR) * Math.PI * 2, a = (l === L.kepala ? K.sudut.kepala : K.sudut.badan) * rad, ps = PASANGAN[l], anggota = l !== ps;
    const sisi = t > Math.PI ? -1 : 1, T0 = (sisi < 0 ? Math.PI * 2 - t : t) / rad; // sisi -1 = kanan tokoh (dekat di gambar)
    let h = "", g = "", w: ReturnType<typeof konsepDi> = null;
    if (l === L.kepala) {
      if (panjang) { // rambut panjang menutup telinga: kedua sisi memakai gambarnya sendiri selama terlihat, sisanya cermin
        if (T0 < 100) { const a = konsepDi(l, r, t), b = konsepDi(l, r, Math.PI * 2 - t); const batas = r > DAGU ? 0.42 : 0.15; w = a && a.hadap > batas ? a : b && b.hadap > batas ? b : null; }
      } else if (T0 < (r < dahi ? 60 : 100)) w = sisi < 0 || T0 < (r >= dahi ? 39 : 54) ? konsepDi(l, r, t) : konsepDi(l, r, Math.PI * 2 - t);
    } else if (anggota) {
      // kolom tepi gambar menutupi busur yang lebar; di luarnya corak dipantulkan, bukan direntang
      const e = tepi(G[ps < l ? ps : l], r)!, d0 = Math.asin(Math.max(0.4, 1 - 2.1 / (e[1] - e[0]))), d = Math.atan2(Math.sin(t + a), Math.cos(t + a));
      const kiri = l === L.lenganL || l === L.kakiL; // sisi kiri memakai cermin kaki/lengan kanan kecuali yang memang terlihat
      if (r > 75) { w = konsepDi(l, r, t); if (w && w.hadap < 0.3) w = null; } else if (Math.abs(d) <= d0) w = konsepDi(l, r, t);
      if (!w) {
        const u = kiri ? Math.atan2(Math.sin(a - t), Math.cos(a - t)) : d, n = ((((u + d0) / d0) % 2) + 2) % 2, v = (n < 1 ? n - 1 : 1 - n) * d0; // hanya setengah luar gambar (-d0..0): bidang kain yang bersih
        if (r > 75) h = cat(K.sepatu, r, 0); // sepatu polos
        else h = konsepDi(kiri ? ps : l, r, v - a)?.h || P[kiri ? ps : l].h[r].find(Boolean) || "k";
      }
    } else {
      w = konsepDi(l, r, t);
      if (l === L.badan && lilit !== undefined && r >= lilit && (w?.hadap ?? 0) < 0.66) w = null; // di sini kolom gambar mulai melar: lanjutkan dengan lilitan
      else if (!w) { const m = konsepDi(ps, r, Math.PI * 2 - t); if (m && m.hadap > 0.12) w = m; }
    }
    if (w) h = w.h;
    else if (l === L.kepala) h = rambut(r, bentang(r, T0), sisi);
    else if (!anggota) h = cat(l === L.badan ? K.punggung : K.celana, r, l === L.badan && lilit !== undefined && r >= lilit ? Math.floor(jarakLilit(t)) : Math.abs(Math.PI - t) * (l === L.badan ? 9.4 : 6.5));
    // garis tepi: sisi luar dan sisi dalam masing-masing memakai garis gambar di tepi itu
    const kanan = Math.sin(t + a) > 0;
    g = w?.g || (w && l === L.kepala ? "" : tepiGaris(l, r, kanan));
    if (anggota && (l === L.lenganL || (l === L.kakiL && !kanan))) g = tepiGaris(ps, r, !kanan);
    if (l === L.kepala && r < puncak + 2 && !w?.g) g = "k";
    if (l === L.kepala && r < puncak + 3 && (w?.hadap ?? 0) < 0.3) h = "h";
    if (l >= L.kakiR && r < 74 && !w?.g) g = ujung > PINGGUL && tepiGaris(l, r, kanan) === "P" ? "P" : "D"; // di bawah rok kaki terbuka: kaus kakinya memakai garis sepatu
    if (l === L.lenganR || l === L.lenganL) { if (g === "*" && !w && r >= 32) g = r > K.ujungLengan ? "R" : "k"; if (g === "s") g = "R"; } // garis lengan mulai dari ketiak
    if ((l === L.lenganR || l === L.lenganL) && r >= 53 && !"sSr".includes(h)) h = "S"; // telapak: terlihat dari bawah saat lengan mengayun
    if (l >= L.kakiR) g = g === "u" && r < 76 ? "D" : g === "j" ? "P" : g;
    if (l === L.kepala && (r < 22 || r > DAGU) && g === "*") g = "";
    const lain = l === L.kepala && r <= DAGU ? sisiKepala(r, T0, sisi) : "";
    data.set([kode(h), g === "*" ? 255 : kode(g), lain ? kode(lain) : kode(h), lain ? ("hkj".includes(lain) || (panjang && !"sSrgR".includes(lain)) ? kode("k") : r === 23 && lain === "r" ? 255 : kode("R")) : g === "*" ? 255 : kode(g)], ((l * BAR + r) * PUTAR + j) * 4);
  }
  return data;
}

/* ---------- selubung rambut ---------- */
/** baris pertama muka yang disalin; di atasnya jidat, yang bukaannya mengikuti rambut selubung. */
export const MUKA = 14;
/** cat kepala tanpa kulitnya. Di atas baris MUKA kulit depan jadi lubang jidat; di bawahnya semua diisi rambut, karena shader yang membuka selubung tepat di batas muka. */
function kupasKulit(data: Uint8Array, { kode }: Tinta, cat: Karakter["rambut"]): Uint8Array {
  const d = data.slice(L.kepala * BAR * PUTAR * 4, (L.kepala + 1) * BAR * PUTAR * 4), kulit = (h: number) => h >= kode("s") && h <= kode("R");
  for (let i = 0; i < d.length; i += 4) {
    const r = Math.floor(i / 4 / PUTAR), a = (((i / 4) % PUTAR) + 0.5) * (360 / PUTAR), m = Math.min(a, 360 - a), h = cat(r, ((a > 180 ? -1 : 1) * (180 - m)) / 5.73, () => "h"), isi = kode(h === "_" ? "k" : h);
    const muka = r >= MUKA && r <= DAGU; // celah `_` di baris muka juga ditutup: yang membuka hanya batas muka
    if (kulit(d[i]) || (muka && !d[i])) d[i] = muka || m > 46 ? isi : 0;
    if (kulit(d[i + 2]) || (muka && !d[i + 2])) d[i + 2] = muka ? isi : 0;
    for (const g of [1, 3]) if (kulit(d[i + g])) d[i + g] = kode("k");
  }
  return d;
}
/** kulit muka yang bersambung dari tengah wajah sampai rambut pertama di kiri dan kanan (cambang), untuk cat serong (r) dan cat samping (b). Di sinilah selubung terbuka. */
function bukaan(cat: Uint8Array, { kode }: Tinta): Uint8Array {
  const d = new Uint8Array(PUTAR * BAR * 4);
  for (let r = MUKA; r <= DAGU; r++) for (const kiri of [true, false]) for (const k of [0, 2]) for (let j = 0; j < PUTAR / 2; j++) {
    const i = ((L.kepala * BAR + r) * PUTAR + (kiri ? j : PUTAR - 1 - j)) * 4 + k, h = cat[i];
    if (h < kode("s") || h > kode("R")) break;
    d[i] = 255;
  }
  return d;
}
/** dorong irisan `q` sampai seluruhnya berada `celah` piksel di luar irisan `m`. */
function bungkus(q: Irisan, m: Irisan, celah: number) {
  const T2 = Math.PI * 2, isi = m.R.map((v, j) => { const x = m.cx + v * Math.sin(az(j)) - q.cx, z = m.cz + v * Math.cos(az(j)) - q.cz; return { a: (Math.atan2(x, z) + T2) % T2, d: Math.hypot(x, z) }; });
  q.R = q.R.map((v, j) => { let best = isi[0], beda = 9; for (const p of isi) { let s = Math.abs(p.a - az(j)); s = Math.min(s, T2 - s); if (s < beda) { beda = s; best = p; } } return Math.max(v, best.d + celah); });
}

/* ---------- potongan 3D yang menempel ---------- */
/** satu tempelan jadi titik, arah, dan segitiga: penampang bulat (atau kotak) disapu sepanjang lintasan, ujungnya ditutup kubah. */
function sapu({ ruas, skala = [1, 1, 1], siku = 1, putar = 0, alir }: Tempelan, balik: boolean, sumbu?: THREE.Vector3) {
  const P = ruas.map(([x, r, z, j]) => ({ p: new THREE.Vector3(balik ? -x : x, ALAS - r, z), j })), n = P.length, gelang = n > 2 && P[0].p.distanceTo(P[n - 1].p) < 0.01, M = 14;
  const arah = P.map((_, i) => { const a = gelang ? P[(i - 1 + n - 1) % (n - 1)].p : P[Math.max(0, i - 1)].p, b = gelang ? P[(i + 1) % (n - 1)].p : P[Math.min(n - 1, i + 1)].p, d = new THREE.Vector3().subVectors(b, a); return d.lengthSq() < 1e-6 ? new THREE.Vector3(0, 1, 0) : d.normalize(); });
  const cincin: { c: THREE.Vector3; d: THREE.Vector3; j: number; naik: number }[] = [], K = 4; // naik = kemiringan kubah di ujung, -1..1
  if (!gelang) for (let k = 0; k < K; k++) { const a = (1 - k / K) * (Math.PI / 2); cincin.push({ c: P[0].p.clone().addScaledVector(arah[0], -Math.sin(a) * P[0].j), d: arah[0], j: Math.max(0.01, Math.cos(a)) * P[0].j, naik: -Math.sin(a) }); }
  P.forEach(({ p, j }, i) => cincin.push({ c: p, d: arah[i], j, naik: 0 }));
  if (!gelang) for (let k = 1; k <= K; k++) { const a = (k / K) * (Math.PI / 2); cincin.push({ c: P[n - 1].p.clone().addScaledVector(arah[n - 1], Math.sin(a) * P[n - 1].j), d: arah[n - 1], j: Math.max(0.01, Math.cos(a)) * P[n - 1].j, naik: Math.sin(a) }); }
  const pos: number[] = [], nor: number[] = [], idx: number[] = [], S = new THREE.Vector3(...skala), kotak = (v: number) => Math.sign(v) * Math.abs(v) ** siku;
  let sebelum: THREE.Vector3 | undefined;
  for (const { c, d, j, naik } of cincin) {
    const acuan = sumbu ?? (Math.abs(d.y) > 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0));
    // Perubahan sumbu acuan di tengah lekukan dapat memuntir jala 180°.
    // Teruskan arah cincin sebelumnya pada bidang penampang yang baru.
    const u = sebelum?.clone().projectOnPlane(d) ?? new THREE.Vector3();
    if (u.lengthSq() < 1e-6) u.crossVectors(acuan,d);
    u.normalize();
    if (alir) sebelum = u;
    const v = new THREE.Vector3().crossVectors(d, u);
    const pusat = P.reduce((a, b) => (b.p.distanceToSquared(c) < a.p.distanceToSquared(c) ? b : a)).p;
    for (let k = 0; k <= M; k++) {
      const a = (k / M) * Math.PI * 2, o = u.clone().multiplyScalar(kotak(Math.cos(a))).addScaledVector(v, kotak(Math.sin(a))), q = c.clone().addScaledVector(o, j).sub(pusat).multiply(S).add(pusat);
      const m = o.multiplyScalar(Math.sqrt(1 - naik * naik)).addScaledVector(d, naik).divide(S).normalize();
      pos.push(q.x, q.y, q.z); nor.push(m.x, m.y, m.z);
    }
  }
  for (let i = 0; i < cincin.length - 1; i++) for (let k = 0; k < M; k++) { const a = i * (M + 1) + k, b = a + M + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  if (putar) { const a = putar * rad * (balik ? -1 : 1), c = Math.cos(a), s = Math.sin(a), o = P[0].p; for (const [v, ox, oz] of [[pos, o.x, o.z], [nor, 0, 0]] as const) for (let i = 0; i < v.length; i += 3) { const x = v[i] - ox, z = v[i + 2] - oz; v[i] = ox + x * c + z * s; v[i + 2] = oz - x * s + z * c; } }
  return { pos, nor, idx, lebarCincin: M+1, kubah: K };
}

// Telapak salam memakai pangkal tangan asli. Ibu jari di atas dan
// empat ujung jari membentuk lengkung pendek di atas jantung.
const jariSalam: Tempelan["ruas"][] = [
  [[1.13,1.96,-.1,1.05],[2.64,3.23,-.14,.88],[3.03,4.84,-.33,.73]],
  [[1.38,3.33,0,.93],[1.6,6.8,.04,.8],[1.42,7.94,-.23,.72]],
  [[.35,3.29,0,.95],[.35,7.25,.12,.82],[.26,8.54,-.29,.68]],
  [[-.71,3.31,0,.93],[-.88,6.89,.06,.8],[-1.02,8.02,-.28,.7]],
  [[-1.55,3.15,0,.83],[-1.97,5.77,-.1,.73],[-2.04,6.78,-.29,.62]],
];

// Bentuk tarian pada koordinat lokal gelang. Jempol dan telunjuk bertemu,
// tiga jari lain melengkung bertingkat. Jari yang berdekatan berbagi bidang
// terang supaya tetap terbaca saat satu ruas hanya selebar satu piksel.
const telapakTari: Tempelan["ruas"][] = [
  [[0,.2,0,1.85],[.15,2.7,0,2.15],[.05,4.3,0,1.7]],
  [[-1,2.4,.2,1.1],[-2.75,3.65,.4,.88],[-3.25,5.75,.2,.78]],
  [[-.65,3.5,0,1],[-.35,6.7,0,.82],[-1.88,7.3,.1,.82],[-3.15,5.86,.2,.76]],
  [[.5,4,-.2,1.05],[.95,7.5,-.15,.85],[.15,9.5,-.05,.67]],
  [[1.1,3.8,.1,.93],[1.85,6.8,.05,.79],[1.3,8.15,0,.62]],
  [[1.6,3.45,0,.76],[2.52,5.8,.08,.66],[2.4,7,0,.56]],
];

/** titik (x, baris) di permukaan badan, sisi depan bila `depan`, dinaikkan sejauh `jarak` tegak lurus kain. */
function permukaan(S: Irisan[], r0: number, x: number, r: number, depan: boolean, jarak: number): V3 {
  const f = Math.min(S.length - 1.001, Math.max(0, r - r0)), i = Math.floor(f), u = f - i, a = S[i], b = S[i + 1], cx = a.cx + (b.cx - a.cx) * u, cz = a.cz + (b.cz - a.cz) * u;
  let pilih = 0, beda = Infinity;
  for (let j = 0; j < N; j++) { // arah yang tepat jatuh di x ini; di luar lebar badan = titik paling pinggir
    const t = az(j); if (Math.cos(t) >= 0 !== depan) continue;
    const d = Math.abs(cx + (a.R[j] + (b.R[j] - a.R[j]) * u) * Math.sin(t) - x); if (d < beda) { beda = d; pilih = j; }
  }
  const R = (j: number) => { const k = (j + N) % N; return a.R[k] + (b.R[k] - a.R[k]) * u; }, t = az(pilih), tx = R(pilih + 1) * Math.sin(az(pilih + 1)) - R(pilih - 1) * Math.sin(az(pilih - 1)), tz = R(pilih + 1) * Math.cos(az(pilih + 1)) - R(pilih - 1) * Math.cos(az(pilih - 1)), n = Math.hypot(tx, tz) || 1;
  const ny = b.R[pilih] - a.R[pilih], m = Math.hypot(1, ny);
  return [cx + R(pilih) * Math.sin(t) + (-tz / n / m) * jarak, ALAS - r + (ny / m) * jarak, cz + R(pilih) * Math.cos(t) + (tx / n / m) * jarak];
}

/* ---------- jala ---------- */
export interface BukuJari {
  induk: number; pusat: THREE.Vector3; sumbu: THREE.Vector3; sudut: number; tunda: number;
}
export interface Cetakan {
  jari: BukuJari[];
  geo: THREE.BufferGeometry; atlas: THREE.DataTexture; tinta: Tinta;
  /** baris yang berbeda tiap karakter dan dipakai shader: [ubun-ubun, dahi, ujung baju, ujung lengan]. */
  baris: [number, number, number, number];
  /** baris terakhir rambut; lebih dari DAGU = rambut panjang. */
  ujungRambut: number;
  /** ada bila rambutnya lapisan sendiri: baris dahi, geseran samping, dan arah kepala di gambar rambut itu. */
  selubung?: { dahi: number; geser: number; sudut: number };
  /** mantel, rok, atau rambut panjang: bagian dalamnya bisa terlihat. */
  berongga: boolean;
  /** tepi wajah di layar (piksel dari sumbu kepala) pada baris r saat kepala terputar h radian: batas untuk menaruh mata jauh dan mulut. */
  tepiKepala: (r: number, h: number) => number;
  /** titik-titik permukaan kepala di baris r (ruang tokoh, sebelum rangka bergerak). */
  irisKepala: (r: number) => V3[];
  sendi: Record<"bahuR" | "sikuR" | "gelangR" | "bahuL" | "sikuL" | "gelangL" | "pangkalR" | "lututR" | "mataR" | "pangkalL" | "lututL" | "mataL", V3> & { alat?: V3; tongkat?: V3; tas?: V3 };
}
/** setengah ukuran kepalan tangan, piksel. */
export const KEPALAN: V3 = [2.9, 3.3, 3.2];
const simpan = new WeakMap<Karakter, Cetakan>();
/** cetak sekali per karakter; pemanggilan berikutnya memakai hasil yang sama. */
export function cetak(K: Karakter): Cetakan {
  const ada = simpan.get(K); if (ada) return ada;
  const salah = periksa(K); if (salah.length) throw new Error(`Karakter ${K.nama} belum benar:\n- ${salah.join("\n- ")}`);
  const huruf = tinta(K), BAGIAN = bagian(K), G = lapisKonsep(K), I = bentuk(K, BAGIAN, G), kepala = BAGIAN[L.kepala];
  const cat = warnai(K, BAGIAN, huruf, G, I);
  if (K.kulit) { lepas(BAGIAN, I, K.kulit, K.profil); catKulit(BAGIAN, cat, K.kulit, huruf); }
  if (K.muka) { const a = L.kepala * BAR + MUKA, b = L.kepala * BAR + DAGU + 1; cat.set((cetak(K.muka).atlas.image.data as Uint8Array).subarray(a * PUTAR * 4, b * PUTAR * 4), a * PUTAR * 4); }
  // selubung rambut: kepala tokoh lain dicetak dengan cara yang sama, kulitnya dibuang, lalu didorong ke luar muka
  const S2 = K.selubung, B2 = S2 && bagian(S2), G2 = S2 && lapisKonsep(S2), I2 = S2 && B2 && G2 && bentuk(S2, B2, G2), luar = B2?.[L.kepala], irisLuar = I2?.[L.kepala];
  const lapisan = luar && irisLuar ? new Uint8Array(cat.length + PUTAR * BAR * 8) : cat;
  if (S2 && B2 && G2 && I2 && luar && irisLuar) {
    lapisan.set(cat); lapisan.set(kupasKulit(warnai(S2, B2, huruf, G2, I2), huruf, S2.rambut), cat.length); lapisan.set(bukaan(cat, huruf), cat.length + PUTAR * BAR * 4);
    irisLuar.forEach((q, i) => { const m = I[L.kepala][luar.r0 + i - kepala.r0]; if (m) bungkus(q, m, 0.7); });
  }
  const atlas = new THREE.DataTexture(lapisan, PUTAR, lapisan.length / 4 / PUTAR);
  atlas.magFilter = atlas.minFilter = THREE.NearestFilter; atlas.needsUpdate = true;
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], info: number[] = [], kulit: number[] = [], idx: number[] = [];
  const terbuka = BAGIAN[L.badan].r1 > PINGGUL, selubung: number[] = [], ujungRambut = (luar ?? kepala).r1;
  for (const B of luar ? [...BAGIAN, luar] : BAGIAN) {
    const S = B === luar ? irisLuar! : I[B.l], akhir = S.length - 1, awal = pos.length / 3, cincin = [{ i: 0, dy: 0.49 }, ...S.map((_, i) => ({ i, dy: 0 })), { i: akhir, dy: -0.49 }];
    // pinggul mengerucut di antara kedua paha supaya tidak menggantung saat kaki melangkah
    const susut = (r: number) => (B.l === L.pinggul ? 1 - 0.75 * mulus(49.5, 55, r) : 1);
    for (const { i, dy } of cincin) {
      const r = B.r0 + i, q = S[i], y = ALAS - r + dy, a = S[Math.max(0, i - 2)], b = S[Math.min(akhir, i + 2)], [b0, b1, w] = B.bobot(r), k = susut(r);
      for (let n = 0; n <= N; n++) {
        const j = n % N, t = az(j), p = (j + 1) % N, m = (j + N - 1) % N;
        pos.push(q.cx + q.R[j] * Math.sin(t) * k, y, q.cz + q.R[j] * Math.cos(t) * k);
        const tx = q.R[p] * Math.sin(az(p)) - q.R[m] * Math.sin(az(m)), tz = q.R[p] * Math.cos(az(p)) - q.R[m] * Math.cos(az(m)), ln = Math.hypot(tx, tz) || 1, ny = ((b.R[j] - a.R[j]) / 4) * 0.7, nn = Math.hypot(1, ny);
        nor.push(-tz / ln / nn, ny / nn, tx / ln / nn);
        uv.push((n / N) * PUTAR, r + 0.5 - dy); info.push(B.l, B === luar ? 4 : 0); if (B === luar) selubung.push(pos.length / 3 - 1);
        if (terbuka && B.l === L.badan && r > 48) { const s = Math.sin(t), ikut = 0.6 * mulus(48, 60, r) * mulus(0.1, 0.6, Math.abs(s)); kulit.push(T.panggul, s < 0 ? T.pahaR : T.pahaL, 1 - ikut, r); } // ujung mantel dan rok terdorong paha
        else kulit.push(b0, b1, w, r);
      }
    }
    const W = N + 1;
    for (let i = 0; i < cincin.length - 1; i++) for (let k = 0; k < N; k++) { const a = awal + i * W + k, b = a + 1, c = a + W, d = c + 1; idx.push(a, c, b, b, c, d); }
    const bolong = (B.l === L.badan && terbuka) || (B.l === L.kepala && B.r1 > DAGU); // ujung bawahnya tidak ditutup
    for (const i of bolong ? [0] : [0, cincin.length - 1]) for (let k = 1; k < N - 1; k++) idx.push(awal + i * W, awal + i * W + k, awal + i * W + k + 1);
  }
  const di = (l: number, r: number): V3 => { const S = I[l], f = r - BAGIAN[l].r0, i = Math.floor(f), u = f - i, a = S[i], b = S[Math.min(S.length - 1, i + 1)]; return [a.cx + (b.cx - a.cx) * u, ALAS - r, a.cz + (b.cz - a.cz) * u]; };
  const sendi = {} as Cetakan["sendi"];
  for (const [n, a, k] of [["R", L.lenganR, L.kakiR], ["L", L.lenganL, L.kakiL]] as const) {
    sendi[`bahu${n}`] = di(a, 30.5); sendi[`siku${n}`] = di(a, 39.5); sendi[`gelang${n}`] = di(a, 48);
    sendi[`pangkal${n}`] = di(k, 50.5); sendi[`lutut${n}`] = di(k, 62.5); sendi[`mata${n}`] = di(k, 74.5);
  }
  if (K.sandaran) {
    const [x, r, z] = K.sandaran;
    sendi.tas = [x, ALAS - r, z];
  }
  if (K.tongkat) sendi.tongkat = [0, K.tongkat, 0];
  if (K.pangkalAlat) {
    const [x, baris, z] = K.pangkalAlat;
    sendi.alat = [x, ALAS - baris, z];
  }
  /* tangan mengepal & menunjuk */
  const tambah = (c: V3, r: V3, tulang: number, l: number, jenis: number) => {
    const awal = pos.length / 3, a = 10, b = 12, kotak = (x: number) => Math.sign(x) * Math.abs(x) ** 0.75;
    for (let i = 0; i <= a; i++) for (let k = 0; k <= b; k++) {
      const t = (i / a) * Math.PI, p = (k / b) * Math.PI * 2, n: V3 = [Math.sin(t) * Math.cos(p), Math.cos(t), Math.sin(t) * Math.sin(p)];
      pos.push(c[0] + kotak(n[0]) * r[0], c[1] + kotak(n[1]) * r[1], c[2] + kotak(n[2]) * r[2]); nor.push(...n);
      uv.push(0, 0); info.push(l, jenis); kulit.push(tulang, tulang, 1, 60);
    }
    for (let i = 0; i < a; i++) for (let k = 0; k < b; k++) { const o = awal + i * (b + 1) + k; idx.push(o, o + b + 1, o + 1, o + 1, o + b + 1, o + b + 2); }
  };
  for (const n of ["R", "L"] as const) {
    const g = sendi[`gelang${n}`], l = n === "R" ? L.lenganR : L.lenganL, t = n === "R" ? T.tanganR : T.tanganL;
    tambah([g[0], g[1] - 3.9, g[2]], KEPALAN, t, l, 1); // kepalan (jenis 1 = tampil saat mengepal atau menunjuk)
    tambah([g[0], g[1] - 8.4, g[2] + 0.4], [1.25, 4.2, 1.25], t, l, 2); // telunjuk
    const salam = n === "R" && K.idleKhas?.some(k => k.salam);
    const jari = salam ? jariSalam : K.idleKhas?.some(k => k.lentik) ? telapakTari : [];
    for (const [iJari, ruas] of jari.entries()) {
      // Sumbu yang sama sepanjang jari supaya penampang tidak terpuntir di buku jari.
      const tangan = sapu({ tulang: n === "R" ? "tanganR" : "tanganL", huruf: "s", ruas, skala: [1,1,.78] }, false, new THREE.Vector3(0,0,1));
      const awal = pos.length / 3;
      for (let i=0; i<tangan.pos.length; i+=3) {
        const jauh = ALAS-tangan.pos[i+1];
        pos.push(g[0]+tangan.pos[i], g[1]-jauh, g[2]+tangan.pos[i+2]);
        nor.push(tangan.nor[i],tangan.nor[i+1],tangan.nor[i+2]);
        uv.push(huruf.kode(salam && iJari >= 3 ? "S" : "s"), salam ? 1 : 0);
        info.push(l,3); kulit.push(t,t,1,60);
      }
      idx.push(...tangan.idx.map(i=>i+awal));
    }
  }
  const benda = new Array<number>((pos.length / 3) * 3).fill(0); // [nomor potongan, ayunan, tanpa garis]; 0 = badan
  for (const i of selubung) benda[i * 3] = 1;
  const jari: BukuJari[] = [], awalJari = Object.keys(T).length;
  let nomor = luar ? 1 : 0;
  for (const t of K.tempel ?? []) for (const balik of t.kembar ? [false, true] : [false]) {
    const badan = BAGIAN[L.badan], S = I[L.badan], jarak = t.lekat?.jarak, rata = t.lekat?.baris;
    const ruas = jarak === undefined ? t.ruas : t.ruas.map(([x, r, z, j]): (typeof t.ruas)[number] => {
      const [px, py, pz] = permukaan(S, badan.r0, x, r, z >= 0, jarak); // tanda z memilih sisi: + dada, - punggung
      return Math.abs(z) > 1 && Math.abs(z) > Math.abs(pz) ? [x, r, z, j] : [px, ALAS - py, pz, j];
    });
    const { pos: p, nor: q, idx: s, lebarCincin, kubah } = sapu({ ...t, ruas }, balik), awal = pos.length / 3, lain = (b: number) => (b === 0 || b > T.telapakL ? b : b >= T.pahaL ? b - 3 : b >= T.pahaR ? b + 3 : b >= T.atasL ? b - 3 : b >= T.atasR ? b + 3 : b), tulang = balik ? lain(T[t.tulang]) : T[t.tulang];
    const pangkal = awalJari + jari.length;
    if (t.tekuk) {
      const { sumbu, sudut, tunda } = t.tekuk;
      const arah = new THREE.Vector3(...sumbu).normalize();
      for (let j = 0; j < sudut.length; j++) {
        const [x,r,z] = ruas[j];
        jari.push({ induk: j === 0 ? tulang : pangkal+j-1, pusat: new THREE.Vector3(x, ALAS-r, z),
          sumbu: arah, sudut: sudut[j]*rad, tunda: tunda+j*.035 });
      }
    }
    nomor++;
    for (let i = 0; i < p.length; i += 3) {
      // Mulut warangka tetap di sabuk, ujung bilah selalu bertemu gagang.
      const tarik = t.cabut === "gagang" ? 1 : t.cabut === "bilah"
        ? Math.min(1,Math.max(0,(Math.floor(i/(3*lebarCincin))-kubah)/Math.max(1,ruas.length-1))) : 0;
      pos.push(p[i], p[i + 1], p[i + 2]); nor.push(q[i], q[i + 1], q[i + 2]); uv.push(huruf.kode(t.huruf), tarik); info.push(t.rambut ? L.kepala : L.benda, 3);
      let ayun = t.ayun ?? 0;
      if (t.lekat) { // tulang dan ayunan sama dengan kain di baris itu (rumus ayunan = shader badan); `ayun` menambah goyangan bagian bawahnya
        const r = ALAS - p[i + 1], di = Math.min(badan.r1, Math.max(badan.r0, rata ?? r)), [b0, b1, w] = badan.bobot(di), k = mulus(31, badan.r1, di), hadap = Math.abs(Math.atan2(p[i], p[i + 2])) * (180 / Math.PI);
        kulit.push(b1, b0, 1 - w, 60); ayun = k * k * (1 + 0.5 * (1 - mulus(20, 75, hadap))) + ayun * Math.max(0, r - badan.r1 + 3) / 10;
      } else if (t.tekuk) {
        // Cincin di buku jari mengikuti kedua ruas. Ujung ikut ruas terakhir.
        const j = Math.floor(i/(3*lebarCincin))-kubah;
        const ke = Math.min(jari.length+awalJari-1, pangkal+Math.max(0,j));
        const dari = ke === pangkal ? tulang : ke-1;
        kulit.push(ke,dari,j<0 ? 0 : j>=t.tekuk.sudut.length ? 1 : .5,60);
      } else if (t.rambut && ujungRambut > DAGU) { const [b0, b1, w] = (luar ?? kepala).bobot(ALAS - p[i + 1]); kulit.push(b0, b1, w, 60); } // helai rambut panjang ikut bahu seperti rambut di sebelahnya
      else kulit.push(tulang, tulang, 1, 60);
      benda.push(nomor, ayun, t.garis === false ? 1 : 0); }
    idx.push(...s.map((i) => i + awal));
  }
  const geo = new THREE.BufferGeometry(), set = (n: string, a: number[], s: number) => geo.setAttribute(n, new THREE.Float32BufferAttribute(a, s));
  set("position", pos, 3); set("normal", nor, 3); set("aUv", uv, 2); set("aInfo", info, 2); set("aKulit", kulit, 4); set("aBenda", benda, 3);
  geo.setIndex(idx);
  const hasil: Cetakan = { geo, atlas, jari, sendi, tinta: huruf, baris: [kepala.r0, K.dahi, BAGIAN[L.badan].r1, K.ujungLengan], ujungRambut, selubung: S2 && { dahi: S2.dahi, geser: S2.geserTelinga, sudut: S2.sudut.kepala }, berongga: terbuka || ujungRambut > DAGU, tepiKepala: (r, h) => batas(I[L.kepala][r - kepala.r0], h, 1),
    irisKepala: (r) => { const q = I[L.kepala][r - kepala.r0]; return q.R.map((v, j) => [q.cx + v * Math.sin(az(j)), ALAS - r, q.cz + v * Math.cos(az(j))]); } };
  simpan.set(K, hasil);
  return hasil;
}
