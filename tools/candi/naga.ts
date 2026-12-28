/** npm run candi:naga -> arca naga pancuran untuk sendang Candi Wening: public/candi/naga.bin
 *
 * Kepala naga Jawa bermahkota yang menyembul dari dinding, mulutnya terbuka untuk jalan air, tubuhnya melingkar di kiri dan kanan. Dipahat dari bentuk-bentuk halus
 * (medan jarak), lalu kulitnya diambil sebagai jala. Satuan = satuan dunia; x = 0 di tengah, y = 0 di lantai teras, z = 0 di muka dinding, + ke arah pemandang.
 * `--lihat berkas.png` menggambar empat sudut pandang untuk diperiksa. */
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PNG } from "pngjs";
import { CAT } from "../../src/game/peta/reliefCandi";

type V = [number, number, number];
const { PI, abs, cos, exp, floor, hypot, max, min, sin, sqrt } = Math, jepit = (x: number, a = 0, b = 1) => min(b, max(a, x)), lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** gabung halus dan potong halus. */
const gab = (a: number, b: number, k: number) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; }, pot = (a: number, b: number, k: number) => -gab(-a, b, k);
const elips = (x: number, y: number, z: number, a: number, b: number, c: number) => { const k0 = hypot(x / a, y / b, z / c), k1 = hypot(x / (a * a), y / (b * b), z / (c * c)); return k1 < 1e-6 ? -min(a, b, c) : (k0 * (k0 - 1)) / k1; };
/** batang meruncing: [jarak, letak sepanjang batang 0..1]. */
function batang(x: number, y: number, z: number, a: V, b: V, r0: number, r1: number): [number, number] { const d: V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], p: V = [x - a[0], y - a[1], z - a[2]], t = jepit((p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2)); return [hypot(p[0] - d[0] * t, p[1] - d[1] * t, p[2] - d[2] * t) - lerp(r0, r1, t), t]; }
/** lengkung Catmull-Rom menjadi titik rapat [x, y, z, r, panjang]. */
function alur(P: [number, number, number, number][], n = 9) { const o: number[][] = []; let L = 0; for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < n; k++) { const t = k / n, [a, b, c, d] = [P[max(0, i - 1)], P[i], P[i + 1], P[min(P.length - 1, i + 2)]], q = [0, 1, 2, 3].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)); if (o.length) { const w = o[o.length - 1]; L += hypot(q[0] - w[0], q[1] - w[1], q[2] - w[2]); } o.push([...q, L]); } const e = P[P.length - 1], w = o[o.length - 1]; o.push([...e, L + hypot(e[0] - w[0], e[1] - w[1], e[2] - w[2])]); return o; }
/** jarak ke alur: [jarak, panjang yang sudah ditempuh, arah keliling]. */
function keAlur(A: number[][], x: number, y: number, z: number): [number, number, number, number] { let m = 9, s = 0, i0 = 0, t0 = 0; for (let i = 0; i < A.length - 1; i++) { const [d, t] = batang(x, y, z, A[i] as V, A[i + 1] as V, A[i][3], A[i + 1][3]); if (d < m) { m = d; i0 = i; t0 = t; s = lerp(A[i][4], A[i + 1][4], t); } } const a = A[i0], b = A[i0 + 1], c: V = [lerp(a[0], b[0], t0), lerp(a[1], b[1], t0), lerp(a[2], b[2], t0)]; return [m, s, Math.atan2(x - c[0], z - c[2]), Math.atan2(hypot(x - c[0], z - c[2]), y - c[1])]; }
/** sisik: petak bersusun seperti genteng, 0..1. */
const sisik = (u: number, v: number) => { const b = floor(v), p = u + (b % 2 ? 0.5 : 0), q = p - floor(p) - 0.5, w = v - b, d = hypot(q * 1.9, w * 1.05); return d < 1 ? sqrt(1 - d * d) : 0; };
/** daun runcing pipih: pangkal, arah di bidang (x, y), condong ke depan, panjang, setengah lebar, tebal. */
function daun(x: number, y: number, z: number, p: V, a: number, maju: number, L: number, B: number, T: number, tekuk = 0) { let X = x - p[0], Y = y - p[1], Z = z - p[2]; const c = cos(a), s = sin(a); let u = X * c + Y * s, v = -X * s + Y * c; Z -= u * maju; u = u / L; v -= tekuk * u * u * L; if (u < -0.12) return hypot(u * L, v, Z) - 0.02; const w = B * sin(PI * jepit(0.12 + u * 0.88) ** 0.75), q = abs(v) / max(w, 0.012), lebih = max(0, u - 1) * L; const tb = T * (1 - 0.5 * q * q) * (1 - 0.35 * u) + (abs(v) < 0.02 ? 0.012 : 0); return max(abs(Z) - tb, (q - 1) * max(w, 0.012) * 0.8, lebih) - 0.012; }

const LEHER = alur([[0, 0.36, -0.24, 0.38], [0, 0.82, 0.08, 0.365], [0, 1.22, 0.3, 0.33], [0, 1.42, 0.6, 0.3]]);
const BADAN = alur([[0.05, 0.6, -0.1, 0.27], [0.3, 0.32, -0.06, 0.245], [0.66, 0.26, -0.06, 0.225], [0.96, 0.5, -0.06, 0.2], [1.0, 0.88, -0.06, 0.175], [0.77, 1.08, -0.05, 0.15], [0.54, 0.94, -0.03, 0.12], [0.55, 0.69, -0.02, 0.09], [0.72, 0.65, -0.01, 0.07]]);
const PILIN = (X: number, Y: number, R: number) => { const r = hypot(X, Y), a = Math.atan2(Y, X) / (2 * PI); let m = 9; for (let k = 0; k < 3; k++) { const t = a + k; if (t < -0.5 || t > 1.6) continue; const q = R * (1 - (t + 0.5) / 2.25); m = min(m, abs(r - q) - 0.045 * (q / R) - 0.012); } return m; };

/** bahan yang dicat di arca: badan bersisik, kulit kepala, mata, biji mata, gigi, emas, rongga mulut, ruas perut. */
const BAHAN = { badan: 0, kepala: 1, mata: 2, biji: 3, gigi: 4, emas: 5, mulut: 6, perut: 7 };
/** `G` diisi jarak ke tiap bahan, untuk menentukan catnya. */
export function naga(X: number, y: number, z: number, G?: number[]): number {
  const x = abs(X);
  // leher: sisik di sisi dan punggung, ruas perut di depan
  const [dl, sl, al] = keAlur(LEHER, x, y, z), perut = abs(al) < 0.72 && z > 0.02; let d = dl - (perut ? 0.034 * sqrt(max(0, sin((sl * 2 * PI) / 0.155) * 0.5 + 0.5)) - 0.01 : 0.042 * sisik((al * 9) / (2 * PI), sl / 0.17));
  // tubuh yang melingkar di dinding, ujungnya kuncup daun
  if (y < 1.6) { const [db, sb, ab] = keAlur(BADAN, x, y, z), w = BADAN[BADAN.length - 1][4]; d = gab(d, db - 0.028 * jepit((w - sb) / 0.6) * sisik((ab * 8) / (2 * PI), sb / 0.17), 0.05); for (const [a, L] of [[0.55, 0.2], [1.5, 0.22], [2.4, 0.18]] as const) d = min(d, daun(x, y, z, [0.74, 0.67, 0.03], a, 0.1, L, 0.06, 0.05)); }
  if (G) { G.fill(9); G[BAHAN.badan] = d; G[BAHAN.perut] = perut ? d - 0.004 : 9; }
  // ---- kepala, diputar menunduk 12 derajat di pangkal leher ----
  const t = 0.2, Y0 = 1.42, Z0 = 0.6, py = y - Y0, pz = z - Z0, h = py * cos(t) + pz * sin(t), m = -py * sin(t) + pz * cos(t); // h = atas, m = maju
  let k = elips(x, h - 0.03, m - 0.05, 0.4, 0.33, 0.4); // tengkorak
  k = gab(k, elips(x - 0.24, h + 0.07, m - 0.2, 0.2, 0.17, 0.27), 0.1); // pipi
  // moncong atas: melebar di bibir, ujungnya mencuat ke atas seperti belalai pendek
  k = gab(k, elips(x, h + 0.0, m - 0.5, 0.27, 0.15, 0.42), 0.12); k = gab(k, elips(x, h - 0.1, m - 0.82, 0.19, 0.13, 0.16), 0.1); k = gab(k, batang(x, h, m, [0, 0.12, 0.84], [0, 0.25, 0.83], 0.11, 0.07)[0], 0.09); k = gab(k, hypot(x, h - 0.265, m - 0.755) - 0.07, 0.05); k = gab(k, batang(x, h, m, [0, 0.17, 0.68], [0, 0.27, 0.3], 0.07, 0.09)[0], 0.08);
  k = gab(k, hypot(x - 0.125, h - 0.12, m - 0.85) - 0.085, 0.04); k = pot(k, hypot(x - 0.135, h - 0.115, m - 0.935) - 0.04, 0.03); // cuping hidung
  // rahang bawah terbuka
  { const a = 0.36, H = h + 0.17, M = m - 0.12, hh = H * cos(a) + M * sin(a), mm = -H * sin(a) + M * cos(a); let j = elips(x, hh + 0.02, mm - 0.3, 0.235, 0.1, 0.42); j = gab(j, elips(x, hh - 0.0, mm - 0.62, 0.15, 0.085, 0.13), 0.06); j = pot(j, elips(x, hh - 0.1, mm - 0.36, 0.165, 0.095, 0.36), 0.03);
    k = gab(k, j, 0.06); // bibir bawah dan janggut
    for (const [px, pm, L, s] of [[0.16, 0.42, 0.15, 1], [0.1, 0.63, 0.12, 1]] as const) { const g = batang(x, hh, mm, [px, 0.03, pm], [px * 0.94, 0.03 + L * s, pm + 0.015], 0.038, 0.008)[0]; k = min(k, g); if (G) G[BAHAN.gigi] = min(G[BAHAN.gigi], g - 0.006); }
    k = min(k, daun(x, hh, mm - 0.5, [0.0, -0.06, 0], -PI / 2, -0.25, 0.22, 0.07, 0.05), daun(x, hh, mm - 0.36, [0.12, -0.05, 0], -PI / 2 + 0.45, -0.25, 0.2, 0.06, 0.045)); }
  // rongga mulut
  { const r = elips(x, h + 0.2, m - 0.56, 0.19, 0.11, 0.5); k = pot(k, r, 0.04); if (G) G[BAHAN.mulut] = r < 0.012 && m < 0.98 ? -1 : 9; }
  const tandai = (b: number, q: number) => { if (G) G[b] = min(G[b], q - 0.006); return q; };
  // bibir atas bergelombang, deretan gigi, dan taring
  { const mt = jepit((m - 0.1) / 0.78), tepi = 0.255 * sqrt(max(0, 1 - ((m - 0.44) / 0.5) ** 2)) + 0.02, hb = -0.095 + 0.035 * sin(mt * 3.4 * PI); if (m > 0.04 && m < 0.95) k = gab(k, hypot(x - tepi, h - hb) - 0.036, 0.03); for (let i = 0; i < 5; i++) { const q = 0.3 + i * 0.115, u = 0.235 * sqrt(max(0, 1 - ((q - 0.44) / 0.5) ** 2)); k = min(k, tandai(BAHAN.gigi, elips(x - u, h + 0.15, m - q, 0.036, 0.062, 0.042))); }
    k = min(k, tandai(BAHAN.gigi, min(batang(x, h, m, [0.13, -0.1, 0.84], [0.145, -0.36, 0.86], 0.056, 0.008)[0], batang(x, h, m, [0.235, -0.1, 0.5], [0.255, -0.28, 0.52], 0.046, 0.008)[0]))); }
  // mata bulat besar berkelopak, alis lidah api
  { const e = hypot(x - 0.265, h - 0.13, m - 0.345); k = pot(k, e - 0.165, 0.03); k = min(k, e - 0.138); const ex = x - 0.265, eh = h - 0.13, em = m - 0.345, L = hypot(ex, eh, em), dp = (ex * 0.62 + eh * 0.12 + em * 0.77) / max(L, 1e-4); if (G) G[dp > 0.86 ? BAHAN.biji : BAHAN.mata] = e - 0.146; k = gab(k, max(abs(L - 0.158) - 0.026, 0.082 - (eh * 0.94 - ex * 0.12 - em * 0.2)), 0.02); k = gab(k, max(abs(L - 0.15) - 0.02, 0.095 + eh * 0.95), 0.02);
    for (const [a, l, b, dm] of [[0.95, 0.34, 0.075, 0.24], [0.5, 0.3, 0.07, 0.18], [1.5, 0.26, 0.06, 0.34]] as const) k = gab(k, tandai(BAHAN.emas, daun(x, h, m - dm, [0.25, 0.265, 0], a, -0.35, l, b, 0.055, 0.25)), 0.03); }
  // sumping: sirip telinga berlapis daun di belakang pipi, dan satu ikal
  for (const [a, l, b, n] of [[-0.55, 0.42, 0.1, 0.0], [-0.1, 0.56, 0.115, 0.02], [0.36, 0.62, 0.12, 0.0], [0.82, 0.55, 0.11, -0.03]] as const) k = min(k, tandai(BAHAN.emas, daun(x, h, m + 0.1 - n, [0.33, -0.02, 0], a, -0.22, l, b, 0.06, 0.18)));
  k = min(k, max(PILIN(x - 0.45, h + 0.2, 0.15), abs(m - 0.04) - 0.07));
  // jamang dan mahkota bersusun
  const k0 = k; k = 9;
  { const ry = h - 0.27, q = hypot(x / 0.36, (m - 0.0) / 0.36); if (h > 0.1) { k = min(k, max(abs(q - 1) * 0.36 - 0.05, abs(ry) - 0.055) - 0.012); const a = Math.atan2(x, m); if (abs(ry) < 0.09) { const s = ((a / (PI / 9)) % 1 + 1) % 1 - 0.5; k = min(k, hypot(s * 0.12, ry, (q - 1) * 0.36 - 0.05) - 0.03); }
      // kelopak jamang: tengah paling tinggi
      for (const [an, l, b] of [[0, 0.42, 0.13], [0.72, 0.32, 0.11], [1.42, 0.28, 0.1], [2.15, 0.24, 0.1]] as const) { const cx = sin(an) * 0.37, cm = cos(an) * 0.37, u = (x - cx) * cos(an) - (m - cm) * sin(an), w = (x - cx) * sin(an) + (m - cm) * cos(an); k = min(k, daun(u, h, w, [0, 0.3, 0], PI / 2, 0.16, l, b, 0.05)); if (an === 0) k = min(k, elips(u, h - 0.43, w - 0.07, 0.05, 0.065, 0.04)); }
      const susun: [number, number, number][] = [[0.36, 0.29, 0.07], [0.46, 0.24, 0.06], [0.55, 0.255, 0.028], [0.64, 0.185, 0.065], [0.73, 0.2, 0.026], [0.81, 0.13, 0.06], [0.89, 0.145, 0.022], [0.96, 0.08, 0.06]]; const rr = hypot(x, m + 0.06); for (const [hh, r, tb] of susun) k = min(k, max(rr - r, abs(h - hh) - tb) - 0.012); k = min(k, batang(rr, h, 0, [0, 1.0, 0], [0, 1.2, 0], 0.055, 0.012)[0]); } }
  tandai(BAHAN.emas, k); k = min(k, k0); if (G) G[BAHAN.kepala] = k0;
  return gab(d, k, 0.07);
}

/* ---------- kulitnya: jala dari petak-petak yang dilewati permukaan ---------- */
const S = 0.038, A: V = [0, 0.0, -0.13], N: V = [36, 73, 54], nx = N[0] + 1, ny = N[1] + 1, nz = N[2] + 1, F = new Float32Array(nx * ny * nz), id = (i: number, j: number, k: number) => (k * ny + j) * nx + i;
const lurus = (x: number) => (x < 1e-6 ? 0 : x);
for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[id(i, j, k)] = naga(lurus(A[0] + i * S), A[1] + j * S, A[2] + k * S);
const titik: V[] = [], no = new Int32Array(N[0] * N[1] * N[2]).fill(-1), nid = (i: number, j: number, k: number) => (k * N[1] + j) * N[0] + i, muka: number[] = [];
for (let k = 0; k < N[2]; k++) for (let j = 0; j < N[1]; j++) for (let i = 0; i < N[0]; i++) {
  const c = [0, 1, 2, 3, 4, 5, 6, 7].map((q) => F[id(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]); const neg = c.filter((v) => v < 0).length; if (!neg || neg === 8) continue; let sx = 0, sy = 0, sz = 0, n = 0;
  for (const [a, b] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]) if (c[a] < 0 !== c[b] < 0) { const t = c[a] / (c[a] - c[b]); sx += lerp(a & 1, b & 1, t); sy += lerp((a >> 1) & 1, (b >> 1) & 1, t); sz += lerp(a >> 2, b >> 2, t); n++; }
  no[nid(i, j, k)] = titik.length; titik.push([i === 0 && sx / n < 0.5 && F[id(0, j, k)] < 0 ? A[0] + (i + sx / n) * S : A[0] + (i + sx / n) * S, A[1] + (j + sy / n) * S, A[2] + (k + sz / n) * S]);
}
const petak = (a: number, b: number, c: number, d: number, balik: boolean) => { if (min(a, b, c, d) < 0) return; if (balik) muka.push(a, c, b, a, d, c); else muka.push(a, b, c, a, c, d); };
for (let k = 0; k < N[2]; k++) for (let j = 0; j < N[1]; j++) for (let i = 0; i < N[0]; i++) { const o = F[id(i, j, k)] < 0;
  if (j && k && i < N[0] && F[id(i + 1, j, k)] < 0 !== o) petak(no[nid(i, j - 1, k - 1)], no[nid(i, j, k - 1)], no[nid(i, j, k)], no[nid(i, j - 1, k)], !o);
  if (i && k && F[id(i, j + 1, k)] < 0 !== o) petak(no[nid(i - 1, j, k - 1)], no[nid(i - 1, j, k)], no[nid(i, j, k)], no[nid(i, j, k - 1)], !o);
  if (i && j && F[id(i, j, k + 1)] < 0 !== o) petak(no[nid(i - 1, j - 1, k)], no[nid(i, j - 1, k)], no[nid(i, j, k)], no[nid(i - 1, j, k)], !o); }
// sisi seberang = cermin; titik di garis tengah ditarik tepat ke x = 0 supaya rapat
for (const p of titik) if (p[0] < S) p[0] = 0;
const cermin = titik.map((p, i) => (p[0] === 0 ? i : -1)), P: V[] = [...titik]; titik.forEach((p, i) => { if (cermin[i] < 0) { cermin[i] = P.length; P.push([-p[0], p[1], p[2]]); } });
const luas = (a: number, b: number, c: number) => new Set([a, b, c]).size === 3 && !(P[a][0] === 0 && P[b][0] === 0 && P[c][0] === 0); const I: number[] = [];
for (let i = 0; i < muka.length; i += 3) { const [a, b, c] = muka.slice(i, i + 3); if (!luas(a, b, c)) continue; I.push(a, b, c, cermin[a], cermin[c], cermin[b]); }
// normal dari kemiringan medan; teduh dari seberapa tertutup tiap titik
const datar = P.map((): V => [0, 0, 0]); for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [P[I[i]], P[I[i + 1]], P[I[i + 2]]], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; for (let k = 0; k < 3; k++) for (let q = 0; q < 3; q++) datar[I[i + k]][q] += n[q]; }
const e = 0.012, normal = P.map(([x, y, z], i): V => { const g: V = [naga(x + e, y, z) - naga(x - e, y, z), naga(x, y + e, z) - naga(x, y - e, z), naga(x, y, z + e) - naga(x, y, z - e)], L = hypot(...g) || 1, d = datar[i], D = hypot(...d) || 1, k = L < 0.006 || (g[0] * d[0] + g[1] * d[1] + g[2] * d[2]) / (L * D) < 0.35 ? 0 : 0.6, o: V = [0, 1, 2].map((q) => (g[q] / L) * k + (d[q] / D) * (1 - k)) as V, O = hypot(...o) || 1; return [o[0] / O, o[1] / O, o[2] / O]; });
const teduh = P.map(([x, y, z], i) => { const n = normal[i]; let o = 0, w = 1; for (const s of [0.03, 0.07, 0.13, 0.22, 0.34]) { o += (min(1.2, max(0, s - naga(x + n[0] * s, y + n[1] * s, z + n[2] * s)) / s)) * w; w *= 0.72; } return jepit(1.14 - o * 0.36, 0.2, 1); });

/** cat pudar: bahan terdekat; di tempat yang aus tinggal batu polos (8). */
const acak = (x: number, y: number, z: number) => { const s = sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - floor(s); }, halus = (x: number, y: number, z: number) => { const i = floor(x), j = floor(y), k = floor(z), f = [x - i, y - j, z - k].map((t) => t * t * (3 - 2 * t)); let o = 0; for (let q = 0; q < 8; q++) o += acak(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2)) * (q & 1 ? f[0] : 1 - f[0]) * ((q >> 1) & 1 ? f[1] : 1 - f[1]) * (q >> 2 ? f[2] : 1 - f[2]); return o; };
const cat = P.map(([x, y, z]) => { const G = new Array<number>(8).fill(9); naga(x, y, z, G); let b = 0; for (let i = 1; i < 8; i++) if (G[i] < G[b]) b = i; const aus = halus(x * 5 + 9, y * 5, z * 5) * 0.65 + halus(x * 13, y * 13 + 5, z * 13) * 0.35; return (b === 0 || b === 5 || b === 7) && aus > 0.6 ? 8 : b; });
const akar = fileURLToPath(new URL("../../public/candi/", import.meta.url)), lihat = process.argv.indexOf("--lihat");
if (P.length > 65535) throw new Error(`terlalu banyak titik: ${P.length}`);
{ // kepala: [jumlah titik, jumlah indeks]; titik 1/8192 satuan, normal, teduh, dan nomor cat 8 bit, indeks 16 bit
  const b = Buffer.alloc(8 + P.length * 12 + I.length * 2); b.writeUInt32LE(P.length, 0); b.writeUInt32LE(I.length, 4); P.forEach((p, i) => { const o = 8 + i * 12; for (let a = 0; a < 3; a++) { b.writeInt16LE(Math.round(p[a] * 8192), o + a * 2); b.writeInt8(Math.round(normal[i][a] * 127), o + 6 + a); } b.writeUInt8(Math.round(teduh[i] * 255), o + 9); b.writeUInt8(cat[i], o + 10); }); I.forEach((v, i) => b.writeUInt16LE(v, 8 + P.length * 12 + i * 2)); mkdirSync(akar, { recursive: true }); writeFileSync(`${akar}naga.bin`, b); console.log(`naga.bin ${P.length} titik, ${I.length / 3} segitiga, ${(b.length / 1024).toFixed(0)} KB`); }
if (lihat > 0) {
  const w = 420, H = 460, out = new PNG({ width: w * 4, height: H }), sk = 150; [[0, 0.12], [PI / 4, 0.42], [-PI / 4, 0.42], [PI / 2, 0.1]].forEach(([yaw, el], q) => {
    const D = new Float32Array(w * H).fill(-1e9), pr = P.map(([x, y, z]): V => { const a = x * cos(yaw) - z * sin(yaw), c = x * sin(yaw) + z * cos(yaw), b = y - 1.4; return [w / 2 + a * sk, H / 2 - (b * cos(el) - c * sin(el)) * sk, b * sin(el) + c * cos(el)]; }), L: V = [-0.74, 0.57, 0.36];
    for (let i = 0; i < I.length; i += 3) { const T = [I[i], I[i + 1], I[i + 2]], [a, b, c] = T.map((v) => pr[v]), ar = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (ar >= 0) continue; for (let y = floor(min(a[1], b[1], c[1])); y <= max(a[1], b[1], c[1]); y++) for (let x = floor(min(a[0], b[0], c[0])); x <= max(a[0], b[0], c[0]); x++) { if (x < 0 || y < 0 || x >= w || y >= H) continue; const u = ((b[0] - x) * (c[1] - y) - (b[1] - y) * (c[0] - x)) / ar, v = ((c[0] - x) * (a[1] - y) - (c[1] - y) * (a[0] - x)) / ar, s = 1 - u - v; if (min(u, v, s) < -0.02) continue; const z = u * a[2] + v * b[2] + s * c[2]; if (z < D[y * w + x]) continue; D[y * w + x] = z; const n = [0, 1, 2].map((r) => u * normal[T[0]][r] + v * normal[T[1]][r] + s * normal[T[2]][r]), ao = u * teduh[T[0]] + v * teduh[T[1]] + s * teduh[T[2]], l = max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2]), t = (0.26 + 0.2 * n[1] + l * 0.95) * ao, o = (y * w * 4 + q * w + x) * 4, r = CAT[cat[T[0]]]; out.data.set([jepit(t * r[0] * 0.55) * 255, jepit(t * r[1] * 0.5 + 0.02) * 255, jepit(t * r[2] * 0.44 + 0.04) * 255, 255], o); } }
    for (let i = 0; i < w * H; i++) if (D[i] < -1e8) out.data.set([88, 92, 100, 255], (floor(i / w) * w * 4 + q * w + (i % w)) * 4); });
  writeFileSync(process.argv[lihat + 1], PNG.sync.write(out));
}
void exp;
