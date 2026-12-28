/**
 * Potret dari gambar hasil generate. Contoh untuk dilampirkan ada di tools/potret/acuan/, promptnya di docs/POTRET-GENERATE.md.
 *   simpan hasilnya di tools/potret/jingga.(png|jpg|webp), lalu:
 *   npm run sprites -- --only jingga    -> public/sprites/jingga.potret.png
 *
 * Isi gambar: satu potret (semua ekspresi memakai gambar yang sama), atau lembar 4 x 2 dengan urutan
 * biasa, bicara, kedip, serius / teriak, senang, sedih, kosong. Latar polos satu warna atau transparan, tokoh menghadap kanan seperti di lembar konsep.
 * Penyetelan per tokoh, kalau perlu: tools/potret/atur.json, misalnya { "jingga": { "besar": 1.05, "x": -2, "y": 3 } }.
 */
import { createRequire } from "node:module";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { FACES, LINE, SIZE } from "./portraits";

const { w: W, h: H } = SIZE, DIR = fileURLToPath(new URL("../potret/", import.meta.url)), KOLOM = 4, BARIS = 2, WARNA = 72; // kulit dan rambut semi realistis butuh banyak tahap warna
type Gambar = { w: number; h: number; d: Uint8Array };
/** besar = pengali ukuran, x dan y = geser dalam piksel potret, muka = kotak yang berganti antar ekspresi [x0, y0, x1, y1], hadapKiri = gambarnya sudah menghadap kiri. */
interface Atur { besar?: number; x?: number; y?: number; muka?: [number, number, number, number]; hadapKiri?: boolean; simpanHijau?: boolean }

export const sumber = (n: string) => ["png", "webp", "jpg", "jpeg"].map((e) => `${DIR}${n}.${e}`).find(existsSync);

/** latar jadi transparan: dirambat dari tepi, memakai warna yang paling banyak di tepi atas dan samping. */
function lepasLatar({ w, h, d }: Gambar, simpanHijau = false) {
  const tepi: number[] = []; for (let x = 0; x < w; x++) tepi.push(x); for (let y = 0; y < h * 0.4; y++) tepi.push(y * w, y * w + w - 1);
  if (tepi.filter((i) => d[i * 4 + 3] < 32).length > tepi.length / 2) return; // sudah transparan
  const hitung = new Map<number, number[]>(); for (const i of tepi) { const k = (d[i * 4] >> 4) * 256 + (d[i * 4 + 1] >> 4) * 16 + (d[i * 4 + 2] >> 4); (hitung.get(k) ?? hitung.set(k, []).get(k)!).push(i); }
  const b = [...hitung.values()].sort((p, q) => q.length - p.length)[0], L = [0, 1, 2].map((c) => b.reduce((s, i) => s + d[i * 4 + c], 0) / b.length), hijau = L[1] > 150 && L[1] - Math.max(L[0], L[2]) > 90;
  const beda = (i: number) => Math.hypot(d[i * 4] - L[0], d[i * 4 + 1] - L[1], d[i * 4 + 2] - L[2]), latar = (i: number) => beda(i) < (hijau ? 110 : 34) || (hijau && d[i * 4 + 1] - Math.max(d[i * 4], d[i * 4 + 2]) > 70);
  const lihat = new Uint8Array(w * h), antre: number[] = []; for (const i of tepi) if (!lihat[i] && latar(i)) { lihat[i] = 1; antre.push(i); }
  for (let q; (q = antre.pop()) !== undefined; ) { const x = q % w; for (const n of [x ? q - 1 : -1, x < w - 1 ? q + 1 : -1, q - w, q + w]) if (n >= 0 && n < w * h && !lihat[n] && latar(n)) { lihat[n] = 1; antre.push(n); } }
  // Batu hijau di tengah mahkota juga bisa lolos uji warna latar.
  // Untuk potret itu, bersihkan hijau yang bersambung dengan tepi saja.
  for (let i = 0; i < w * h; i++) {
    if (lihat[i] || (hijau && !simpanHijau && latar(i))) d[i * 4 + 3] = 0;
    else if (hijau && !simpanHijau) d[i * 4 + 1] = Math.min(d[i * 4 + 1], Math.max(d[i * 4], d[i * 4 + 2]) + 40);
  }
}

/** serpihan yang lepas dari tokohnya (asap, debu, sisa latar) dibuang sebelum dipaskan: hanya potongan sebesar 1% gambar tokoh ke atas yang tinggal. */
function buangBintik({ w, h, d }: Gambar) {
  const no = new Int32Array(w * h), besar = [0]; let isi = 0;
  for (let i = 0; i < w * h; i++) { if (no[i] || d[i * 4 + 3] < 128) continue; const k = besar.push(0) - 1, antre = [i]; no[i] = k; for (let q; (q = antre.pop()) !== undefined; ) { besar[k]++; isi++; const x = q % w; for (const m of [x ? q - 1 : -1, x < w - 1 ? q + 1 : -1, q - w, q + w]) if (m >= 0 && m < w * h && !no[m] && d[m * 4 + 3] > 127) { no[m] = k; antre.push(m); } } }
  for (let i = 0; i < w * h; i++) if (besar[no[i]] < isi * 0.01) d[i * 4 + 3] = 0;
}

type Letak = { z: number; x: number; y: number }; // piksel sumber per piksel potret, dan titik kiri atasnya
/** ujung rambut di baris 8, gambar paling bawah di tepi bawah potret, kepala di tengah. */
function paskan({ w, h, d }: Gambar, atur: Atur): Letak {
  const baris = Array.from({ length: h }, (_, y) => { let a = -1, b = -1, n = 0; for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 127) { if (a < 0) a = x; b = x; n++; } return { a, b, n }; });
  const isi = baris.map((r, y) => (r.n > w * 0.02 ? y : -1)).filter((y) => y >= 0); if (!isi.length) throw new Error("gambarnya kosong setelah latarnya dilepas");
  const atas = isi[0], bawah = isi[isi.length - 1] + 1, z = (bawah - atas) / (H - SIZE.top) / (atur.besar ?? 1), kepala = baris.slice(atas, atas + Math.round((bawah - atas) * 0.35)).filter((r) => r.n), tengah = (Math.min(...kepala.map((r) => r.a)) + Math.max(...kepala.map((r) => r.b)) + 1) / 2;
  return { z, x: tengah - (W / 2 + (atur.x ?? 0)) * z, y: bawah - (H + (atur.y ?? 0)) * z };
}

/** palet bersama dari semua ekspresi (k-means, dimulai dari titik yang paling berjauhan). */
function palet(px: number[][]): number[][] {
  const jarak = (a: number[], b: number[]) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 * 1.4 + (a[2] - b[2]) ** 2, P = [px.reduce((a, b) => (a[0] + a[1] + a[2] < b[0] + b[1] + b[2] ? a : b))], d = px.map((p) => jarak(p, P[0]));
  while (P.length < WARNA) { let m = 0; for (let i = 1; i < d.length; i++) if (d[i] > d[m]) m = i; if (d[m] < 60) break; P.push(px[m]); px.forEach((p, i) => (d[i] = Math.min(d[i], jarak(p, px[m])))); }
  for (let k = 0; k < 10; k++) { const s = P.map(() => [0, 0, 0, 0]); for (const p of px) { let m = 0, v = Infinity; P.forEach((q, i) => { const e = jarak(p, q); if (e < v) { v = e; m = i; } }); s[m][0] += p[0]; s[m][1] += p[1]; s[m][2] += p[2]; s[m][3]++; } s.forEach((q, i) => { if (q[3]) P[i] = [q[0] / q[3], q[1] / q[3], q[2] / q[3]]; }); }
  return P;
}

/** gambar hasil generate -> tujuh potret 128 x 170, warna terbatas, tepi tegas. */
export async function impor(n: string): Promise<Uint8Array[]> {
  const atur: Atur = existsSync(DIR + "atur.json") ? JSON.parse(readFileSync(DIR + "atur.json", "utf8"))[n] ?? {} : {};
  let sharp: any; try { sharp = createRequire(import.meta.url)("sharp"); } catch { throw new Error("Butuh paket sharp untuk membaca gambar: npm i -D sharp"); }
  const { data, info } = await sharp(sumber(n)!).ensureAlpha().raw().toBuffer({ resolveWithObject: true }), lembar = info.width / info.height > 1.15, K = lembar ? KOLOM : 1, B = lembar ? BARIS : 1, w = Math.floor(info.width / K), h = Math.floor(info.height / B);
  const sel = FACES.slice(0, lembar ? FACES.length : 1).map((_, i): Gambar => { const d = new Uint8Array(w * h * 4), X = (i % K) * w, Y = Math.floor(i / K) * h; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = ((Y + y) * info.width + X + (atur.hadapKiri ? x : w - 1 - x)) * 4; d.set(data.subarray(s, s + 4), (y * w + x) * 4); } const g = { w, h, d }; lepasLatar(g, atur.simpanHijau); buangBintik(g); return g; });
  const awal = paskan(sel[0], atur), z = awal.z;

  // ekspresi lain digeser supaya gambarnya menindih "biasa" (dicocokkan dari luar muka)
  const nyala = (g: Gambar, L: Letak, x: number, y: number) => { const X = Math.round(L.x + (x + 0.5) * z), Y = Math.round(L.y + (y + 0.5) * z), i = (Y * g.w + X) * 4; return X < 0 || Y < 0 || X >= g.w || Y >= g.h || g.d[i + 3] < 128 ? [-120, -120, -120] : [g.d[i], g.d[i + 1], g.d[i + 2]]; };
  const luar: [number, number][] = []; for (let y = 2; y < H; y += 3) for (let x = 2; x < W; x += 3) if (y > 100 || y < 40) luar.push([x, y]); // rambut dan badan, bukan muka
  const letak = sel.map((g, i) => {
    if (!i) return { L: awal, beda: 0 };
    let L = awal, v = Infinity; for (const [r, s] of [[8, 1], [3, 0.25]]) { const a = L; for (let p = -r; p <= r; p++) for (let q = -r; q <= r; q++) { const M = { z, x: a.x + p * s * z, y: a.y + q * s * z }; let e = 0; for (const [x, y] of luar) { const c = nyala(sel[0], awal, x, y), d = nyala(g, M, x, y); e += Math.min(150, Math.abs(c[0] - d[0]) + Math.abs(c[1] - d[1]) + Math.abs(c[2] - d[2])); } if (e < v) { v = e; L = M; } } }
    return { L, beda: v / luar.length };
  });

  // warna: contoh rata, lalu tiap piksel memilih warna palet terbanyak di kotaknya (garis gelap sedikit diutamakan)
  const kotak = (g: Gambar, L: Letak, x: number, y: number) => { const o: number[][] = [], m = Math.max(1, Math.round(z / 6)); let n = 0; for (let Y = Math.round(L.y + y * z); Y < Math.round(L.y + (y + 1) * z); Y += m) for (let X = Math.round(L.x + x * z); X < Math.round(L.x + (x + 1) * z); X += m) { n++; if (X >= 0 && Y >= 0 && X < g.w && Y < g.h) { const i = (Y * g.w + X) * 4; if (g.d[i + 3] > 127) o.push([g.d[i], g.d[i + 1], g.d[i + 2]]); } } return o.length * 2 > n ? o : undefined; };
  const petak = sel.map((g, i) => Array.from({ length: W * H }, (_, j) => kotak(g, letak[i].L, j % W, Math.floor(j / W))));
  const P = palet(petak.flatMap((s, i) => s.filter((_, j) => i === 0 || (j > W * 36 && j < W * 104)).flatMap((o) => (o ? [o[o.length >> 1]] : [])))), gelap = P.map((p) => (p[0] + p[1] + p[2] < 150 ? 1.35 : 1));
  const pilih = (o: number[][]) => { const s = new Float32Array(P.length); for (const c of o) { let m = 0, v = Infinity; for (let i = 0; i < P.length; i++) { const e = (c[0] - P[i][0]) ** 2 + (c[1] - P[i][1]) ** 2 * 1.4 + (c[2] - P[i][2]) ** 2; if (e < v) { v = e; m = i; } } s[m] += gelap[m]; } return s.indexOf(Math.max(...s)); };
  const hasil = petak.map((s) => { const o = new Uint8Array(W * H * 4); s.forEach((c, j) => { if (c) { const p = P[pilih(c)]; o.set([Math.round(p[0]), Math.round(p[1]), Math.round(p[2]), 255], j * 4); } });
    // garis luar: yang sudah gelap dibiarkan sesuai gambarnya, sisanya digelapkan supaya tepinya tegas dan sisa warna latar hilang
    const kosong = s.map((c) => !c); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const j = y * W + x; if (!kosong[j] && ((x > 0 && kosong[j - 1]) || (x < W - 1 && kosong[j + 1]) || (y > 0 && kosong[j - W]) || (y < H - 1 && kosong[j + W]))) { const i = j * 4; if (o[i] + o[i + 1] + o[i + 2] > 210 || o[i + 1] > Math.max(o[i], o[i + 2]) + 8) o.set([...LINE, 255], i); } }
    return o; });
  // muka = kotak tempat ekspresi benar-benar berbeda. Di luar itu semua memakai gambar "biasa", jadi badan dan rambut tidak goyang saat bicara
  const X: number[] = [], Y: number[] = []; hasil.forEach((o, i) => { if (i && letak[i].beda <= 60) for (let y = 36; y < 104; y++) for (let x = 16; x < W - 16; x++) { const j = (y * W + x) * 4, a = hasil[0]; if (a[j + 3] && o[j + 3] && Math.abs(a[j] - o[j]) + Math.abs(a[j + 1] - o[j + 1]) + Math.abs(a[j + 2] - o[j + 2]) > 110) { X.push(x); Y.push(y); } } });
  const batas = (v: number[]) => { v.sort((a, b) => a - b); return [v[Math.floor(v.length * 0.02)] - 2, v[Math.floor(v.length * 0.98)] + 3]; }, [x0, x1] = X.length ? batas(X) : [0, 0], [y0, y1] = Y.length ? batas(Y) : [0, 0], M = atur.muka ?? [x0, y0, x1, y1];
  console.log(`${n}: potret dari ${lembar ? `lembar 4 x 2, muka di ${M.join(",")}` : "satu gambar (semua ekspresi sama)"}, ${P.length} warna`);
  return FACES.map((f, i) => {
    if (!lembar || !i) return hasil[0];
    if (letak[i].beda > 60) { console.warn(`${n}: "${f}" posenya berbeda dari "biasa", dipakai utuh (bisa terlihat bergeser saat bicara).`); return hasil[i]; }
    const o = hasil[0].slice(); for (let y = M[1]; y < M[3]; y++) for (let x = M[0]; x < M[2]; x++) { const j = (y * W + x) * 4; if (hasil[i][j + 3] && o[j + 3]) o.set(hasil[i].subarray(j, j + 4), j); }
    return o;
  });
}
