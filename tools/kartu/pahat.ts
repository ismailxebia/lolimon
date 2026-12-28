/** npm run kartu                      -> pahat semua muka Kartu Suci ke public/kartu
 *  npm run kartu -- --only singabara  -> hanya muka tertentu (depan, belakang, atau nama monster)
 *  npm run kartu -- --contoh          -> tambah gambar contoh yang sudah disinari di .preview/kartu
 *
 * Kartu Suci adalah lempeng batu candi: bingkai, gapura berkepala Kala, dan pintu perunggu bersegel tiga. Monster yang tertangkap berdiri membatu di ambangnya.
 * Tiap muka dipahat sebagai medan tinggi 60x84 satuan (x ke kanan, y ke atas, z ke arah mata), lalu disimpan sebagai:
 *   <muka>.png        r,g = arah permukaan, b = cahaya yang masuk ke celah
 *   <muka>.bahan.png  r = tinggi, g = daun pintu, b = lengkung permukaan (di atas 0,5 = rusuk yang aus, di bawah = celah)
 *   <muka>.warna.png  warna asli monster sebelum membatu; hitam = bukan monster
 * Reliefnya dipahat langsung dari model 3D monster di tools/sprites, bukan dari gambar pikselnya.
 * Monster yang badannya 3D di dalam game (tokoh/satwa.ts) dibaca dari cetakannya: tools/kartu/cetakan/<nama>.{arah,dalam,warna}.png, dibuat oleh `Satwa.cetakan`. */
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PNG } from "pngjs";
import { MODELS } from "../sprites/models";
import { clamp, dot, euler, noise3, norm, Sculpt, type Mat, type Prim, type V3 } from "../sprites/sdf";
import { ambang, H, JARAK, SEGEL, SUDUT, W, Z0, Z1 } from "../../src/game/bentukKartu";

const SS = 2;
const halus = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** punggung membulat: 0 di tepi, 1 sejauh `r` ke dalam. */
const bulat = (d: number, r: number) => { const t = clamp(d / r); return Math.sqrt(t * (2 - t)); };

/* ---------- mengukur bentuk SDF ---------- */
function jarak(list: Prim[], x: number, y: number, z: number): [number, Prim | null] {
  let best = 1e9, bp: Prim | null = null, i = 0;
  while (i < list.length) {
    const pt = list[i].part, k = list[i].k; let acc = 1e9, cut = -1e9, near = 1e9, np: Prim | null = null;
    for (; i < list.length && list[i].part === pt; i++) {
      const v = list[i].d(x, y, z); if (list[i].cut) { if (-v > cut) cut = -v; continue; } if (v < near) { near = v; np = list[i]; }
      if (acc > 1e8) acc = v; else if (k > 0) { const h = Math.max(k - Math.abs(acc - v), 0) / k; acc = Math.min(acc, v) - h * h * k * 0.25; } else acc = Math.min(acc, v);
    }
    if (cut > acc) acc = cut; if (acc < best) { best = acc; bp = np; }
  }
  return [best, bp];
}
interface Kena { x: number; y: number; t: number; p: V3; list: Prim[]; prim: Prim }
/** menembakkan sinar sejajar ke seluruh bidang; `kena` dipanggil di tiap titik yang mengenai pahatan. */
function tembak(s: Sculpt, w: number, h: number, ppu: number, ox: number, oy: number, right: V3, up: V3, cam: V3, jauh: number, teliti: number, kena: (k: Kena) => void) {
  const TILE = 16, pr = s.prims.map((p) => ({ u: dot(p.c, right) * ppu + ox, v: oy - dot(p.c, up) * ppu, r: (p.r + p.k) * ppu + 2 }));
  for (let ty = 0; ty < h; ty += TILE) for (let tx = 0; tx < w; tx += TILE) {
    const list = s.prims.filter((_, i) => { const p = pr[i]; return Math.hypot(p.u - clamp(p.u, tx, tx + TILE), p.v - clamp(p.v, ty, ty + TILE)) < p.r; }); if (!list.some((p) => !p.cut)) continue;
    for (let y = ty; y < Math.min(h, ty + TILE); y++) for (let x = tx; x < Math.min(w, tx + TILE); x++) {
      const u = (x + 0.5 - ox) / ppu, v = (oy - y - 0.5) / ppu, o: V3 = [0, 1, 2].map((i) => right[i] * u + up[i] * v + cam[i] * jauh) as V3; let t = 0, ok: Prim | null = null;
      for (let i = 0; i < 110; i++) { const [d, p] = jarak(list, o[0] - cam[0] * t, o[1] - cam[1] * t, o[2] - cam[2] * t); if (d < teliti) { ok = p; break; } t += d * 0.85; if (t > jauh * 2) break; }
      if (ok) kena({ x, y, t: jauh - t, p: [o[0] - cam[0] * t, o[1] - cam[1] * t, o[2] - cam[2] * t], list, prim: ok });
    }
  }
}

/* ---------- lempeng ---------- */
class Lempeng {
  w: number; h: number; k: number; t: Float32Array; pintu: Float32Array; /** arah permukaan pengganti (relief monster), bobotnya di indeks ke-4 */ arah?: Float32Array; warna?: Float32Array; gelap?: Float32Array;
  constructor(readonly px: number) { this.k = px * SS; this.w = W * this.k; this.h = H * this.k; this.t = new Float32Array(this.w * this.h).fill(Z0); this.pintu = new Float32Array(this.w * this.h); }
  /** tinggi dasar dari rumus. */
  isi(f: (x: number, y: number) => number, pintu?: (x: number, y: number) => number) { for (let j = 0, i = 0; j < this.h; j++) for (let q = 0; q < this.w; q++, i++) { const x = (q + 0.5) / this.k - W / 2, y = H / 2 - (j + 0.5) / this.k; this.t[i] = f(x, y); if (pintu) this.pintu[i] = pintu(x, y); } }
  /** menempelkan pahatan SDF; di tempat ia lebih tinggi, daun pintu di bawahnya tertutup. */
  tempel(s: Sculpt, daun = false, perunggu = false) { tembak(s, this.w, this.h, this.k, this.w / 2, this.h / 2, [1, 0, 0], [0, 1, 0], [0, 0, 1], 16, 0.01, ({ x, y, t }) => { const i = y * this.w + x; if (t > this.t[i]) { this.t[i] = t; if (perunggu) this.pintu[i] = 1; else if (!daun) this.pintu[i] = 0; } }); }
}
const kabur = (a: Float32Array, w: number, h: number, r: number) => { // tiga kali rata-rata kotak = hampir Gauss
  let s = a; for (let n = 0; n < 3; n++) for (const mendatar of [true, false]) { const o = new Float32Array(s.length), L = mendatar ? w : h, M = mendatar ? h : w, st = mendatar ? 1 : w, sb = mendatar ? w : 1; for (let j = 0; j < M; j++) { let q = 0; const at = (i: number) => s[j * sb + clamp(i, 0, L - 1) * st]; for (let i = -r; i <= r; i++) q += at(i); for (let i = 0; i < L; i++) { o[j * sb + i * st] = q / (2 * r + 1); q += at(i + r + 1) - at(i - r); } } s = o; } return s;
};

/* ---------- unsur candi ---------- */
const sisi = [-1, 1] as const;
/** ukel: pilinan batang yang menipis ke tengah, celahnya tetap terbuka. */
function ukel(s: Sculpt, cx: number, cy: number, z: number, r: number, tebal: number, arah: number, mulai: number, lilit = 1.4, mata = true) {
  s.begin(0.12); const n = 40, P = (i: number): V3 => { const t = i / n, a = mulai + arah * t * lilit * 6.2832, q = r * (1 - t) ** 0.92 + tebal * 0.5 * t; return [cx + Math.cos(a) * q, cy + Math.sin(a) * q, z + t * tebal * 0.5]; }, f = (q: number) => tebal * (1 - 0.5 * (q / n)); for (let i = 0; i < n; i++) s.cap(P(i), P(i + 1), f(i), f(i + 1), "b"); if (mata) s.ell([cx, cy, z + tebal * 0.5], [tebal * 0.95, tebal * 0.95, tebal], "b"); return s;
}
/** kepala Kala, penjaga ambang candi: mata melotot, alis api, taring, tanpa rahang bawah, tanduk melingkar. */
function kala(s: Sculpt, cy: number, k: number, z: number) {
  const P = (x: number, y: number, q: number): V3 => [x * k, cy + y * k, z + q * k], R = (a: number, b: number, c: number): V3 => [a * k, b * k, c * k];
  // mahkota daun lancip di belakang kepala
  for (const [x, y, l, w, m] of [[0, 5, 9.4, 2.5, 0], [4.6, 4.8, 7.2, 2.2, 1.6], [8.8, 3.6, 5.6, 1.9, 2.8]]) for (const sd of x ? sisi : ([1] as const)) { s.begin(0.6 * k); s.tongue(P(sd * x, y, 0.6), P(sd * (x + m * 0.3), y + l * 0.55, 1.6), P(sd * (x + m), y + l, 0.4), w * k, "b", 5, 0.25 * k); s.begin(0); s.cap(P(sd * (x + m * 0.25), y + l * 0.2, w + 1.0), P(sd * (x + m * 0.6), y + l * 0.62, w * 0.7 + 1.0), 0.42 * k, 0.16 * k, "b"); }
  // wajah lebar, tulang pipi tinggi
  s.begin(2.2 * k); s.ell(P(0, 0.6, 0), R(11.2, 7.2, 4.2), "b"); for (const sd of sisi) s.ell(P(sd * 8.2, -2.6, 1.4), R(4.6, 3.1, 3.3), "b"); s.ell(P(0, 5.0, 1.0), R(7.4, 2.6, 3), "b");
  for (const sd of sisi) {
    ukel(s, sd * 15.2 * k, cy + 3.4 * k, z + 0.7 * k, 4.7 * k, 1.12 * k, sd, sd > 0 ? 3.6 : -0.46, 1.45);
    // mata melotot jauh di bawah alis; pupilnya dibor
    s.begin(0); s.ell(P(sd * 4.6, 0.7, 2.7), R(2.5, 2.15, 2.4), "b"); s.ell(P(sd * 4.1, 0.3, 5.1), R(0.8, 0.8, 1), "b", undefined, undefined, true);
    s.begin(0.3 * k); for (let i = 0; i < 9; i++) { const a = 3.3 + (i / 9) * 2.9, b = 3.3 + ((i + 1) / 9) * 2.9; s.cap(P(sd * 4.6 + Math.cos(a) * 3, 0.8 + Math.sin(a) * 2.7, 3.2), P(sd * 4.6 + Math.cos(b) * 3, 0.8 + Math.sin(b) * 2.7, 3.2), 0.5 * k, 0.5 * k, "b"); }
    // alis tebal: menukik ke pangkal hidung, ujungnya menyambar ke atas
    s.begin(0.9 * k); s.tongue(P(sd * 0.9, 1.9, 5.4), P(sd * 6.2, 4.4, 6), P(sd * 13.4, 9.4, 2.6), 1.7 * k, "b", 9, 0.35 * k); s.begin(0.2 * k); s.tongue(P(sd * 3.6, 4.6, 4.6), P(sd * 7, 7, 4.6), P(sd * 10.4, 11.2, 2), 0.85 * k, "b", 7, 0.22 * k);
    // taring melengkung keluar
    s.begin(0.3 * k); s.tongue(P(sd * 7.6, -5.0, 4.4), P(sd * 7.9, -8.4, 5.6), P(sd * 9.6, -11.2, 4.6), 1.35 * k, "b", 7, 0.2 * k);
    // kumis: tebal di bawah hidung, melingkar ke atas di pipi
    s.begin(0.6 * k); s.tongue(P(sd * 0.8, -3.7, 5.8), P(sd * 6.4, -6.4, 6.2), P(sd * 11.4, -2.6, 4), 1.35 * k, "b", 9, 0.75 * k); ukel(s, sd * 11.6 * k, cy - 0.9 * k, z + 3.4 * k, 1.9 * k, 0.75 * k, sd, sd > 0 ? 4.9 : -1.76, 1.15, false);
  }
  // hidung
  s.begin(1.0 * k); s.ell(P(0, 0.2, 4.8), R(1.5, 3.2, 2.1), "b"); s.ell(P(0, -1.7, 5.9), R(2.2, 1.7, 2.1), "b"); for (const sd of sisi) s.ell(P(sd * 2.3, -2.0, 5.1), R(1.6, 1.3, 1.6), "b");
  // deretan gigi di rahang atas yang gelap
  s.begin(0); s.box(P(0, -6.1, 1.6), R(7.4, 1.9, 2), 0.6 * k, "b"); for (const x of [-5, -3, -1, 1, 3, 5]) s.begin(0).box(P(x, -6.7, 3.9 - Math.abs(x) * 0.12), R(0.86, 1.3, 0.8), 0.4 * k, "b");
}
/** lapik teratai: kelopak lebar berujung lancip yang menjuntai, sela-selanya diisi kelopak di belakang. */
function teratai(s: Sculpt, y: number, z: number, lebar: number, n: number, l: number) {
  const L = (lebar * 2) / n; for (const lapis of [1, 0]) for (let i = 0; i < n + lapis; i++) { const x = -lebar + L * (i + 0.5 * (1 - lapis)), q = z - lapis * 0.8, r = Math.min(1, (lebar + 0.4 - Math.abs(x)) / (L * 0.5) + (lapis ? 0 : 1)); if (r <= 0.05 && lapis) continue; s.begin(0.35); s.ell([x, y, q], [L * 0.44, l * 0.62, 1.5], "b"); s.tongue([x, y - l * 0.2, q], [x, y - l * 0.7, q + 0.5], [x, y - l * 1.08, q + 0.6], L * 0.33, "b", 5, 0.16); if (!lapis) { s.begin(0); s.tongue([x, y + l * 0.35, q + 1.35], [x, y - l * 0.2, q + 1.7], [x, y - l * 0.75, q + 1.2], 0.42, "b", 5, 0.12); } }
}

/* ---------- muka-muka ---------- */
const tepi = (x: number, y: number) => { const r = SUDUT, a = Math.abs(x) - (W / 2 - r), b = Math.abs(y) - (H / 2 - r); return r - (Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0)); };
/** sambungan balok batu di dinding: 0..1 dalamnya. */
const nat = (x: number, y: number, tinggi: number, panjang: number) => { const b = Math.floor(y / tinggi), v = y - b * tinggi, u = (((x + (b & 1) * panjang * 0.5) % panjang) + panjang) % panjang, d = Math.min(v, tinggi - v, u, panjang - u); return 1 - halus(0.05, 0.42, d); };
/** bingkai luar yang polos dan tebal, satu alur di sisi dalamnya. Dipakai di semua muka. */
const bingkai = (x: number, y: number, dalam: number) => { const d = tepi(x, y); if (d < 0) return Z0; return Math.max(d < 5 ? 2.9 * bulat(d, 1.5) - 0.9 * (1 - halus(0.0, 0.5, Math.abs(d - 3.7) - 0.12)) - 1.6 * halus(4.6, 5, d) : 0, dalam) - 0.0; };
/** gapura: tiang, lengkung ambang, dan dinding di belakangnya. `isi` = tinggi di dalam ambang. */
function gapura(isi: (x: number, y: number, d: number) => number) {
  return (x: number, y: number) => {
    const d = ambang(x, y), X = Math.abs(x); if (d < 0) return isi(x, y, -d); let h = 1.1;
    // rusuk lengkung ambang: dua lapis, yang dalam lebih tinggi
    h = Math.max(h, d < 4.9 ? 1.3 + 2.1 * bulat(Math.min(d, 4.9 - d), 1.3) - 0.75 * (1 - halus(0.1, 0.5, Math.abs(d - 2.5) - 0.1)) : 0);
    // tiang dan umpaknya
    for (const [q, t, l, z] of [[-29.4, 2.4, 3.3, 5], [-26.4, 0.9, 2.9, 4.4], [2.6, 0.9, 2.9, 4.4], [5.2, 1.7, 3.4, 5]]) { const e = Math.min(l - Math.abs(X - 22.9), t - Math.abs(y - q)); if (e > 0) h = Math.max(h, 1.4 + (z - 1.4) * bulat(e, 0.8)); }
    return bingkai(x, y, h);
  };
}
function depan(L: Lempeng) {
  L.isi(gapura((x, y, d) => {
    const X = Math.abs(x), r = Math.hypot(x, y - SEGEL), r2 = Math.min(Math.hypot(x, y - SEGEL - JARAK), Math.hypot(x, y - SEGEL + JARAK)); let h = -2.2 + 0.4 * halus(0, 0.5, d);
    h = Math.max(h, d < 2.7 ? -1.9 + 1.15 * bulat(Math.min(d, 2.7 - d), 0.7) : -9); if (X < 2.5) h = Math.max(h, -1.9 + 1.0 * bulat(2.5 - X, 0.6)); // bibir daun pintu
    for (const q of [SEGEL + JARAK * 0.5 + 1.4, SEGEL - JARAK * 0.5 - 1.4]) { const e = 1.7 - Math.abs(y - q); if (e > 0 && d > 2) h = Math.max(h, -1.9 + 0.9 * bulat(e, 0.6)); } // palang
    if (r < 14.2) h = r > 10.9 ? -1.2 + 1.9 * bulat(Math.min(r - 10.9, 14.2 - r), 1.1) : -2.5 + 0.55 * (r / 10.9) ** 2; if (r2 < 5.3) h = r2 > 3.7 ? -1.2 + 1.7 * bulat(Math.min(r2 - 3.7, 5.3 - r2), 0.7) : -2.4;
    return h - 1.6 * (1 - halus(0.12, 0.34, X));
  }), (x, y) => clamp(0.5 - ambang(x, y) * 4));
  const paku = new Sculpt(); paku.begin(0); for (const sd of sisi) { for (const y of [-27, -20.6, -13, 2.6, 9.4]) { const x = 18.9; if (ambang(x, y) < -1) paku.ell([sd * x, y, -0.9], [0.62, 0.62, 0.6], "b"); } for (const a of [22.5, 67.5, 112.5, 157.5]) paku.ell([sd * Math.sin((a * Math.PI) / 180) * 12.55, SEGEL + Math.cos((a * Math.PI) / 180) * 12.55, 0.55], [0.66, 0.66, 0.6], "b"); } L.tempel(paku, true);
  hiasGapura(L);
}
/** Kala di puncak, ukel di bahu ambang, dan ukel di kaki tiang: hanya itu hiasannya. */
function hiasGapura(L: Lempeng) {
  const s = new Sculpt(); kala(s, 29.2, 0.93, 2.4); for (const sd of sisi) { ukel(s, sd * 20.2, 18.6, 1.5, 4.7, 1.1, -sd, sd > 0 ? 2.2 : 0.94, 1.45); }
  for (const [y, w, z] of [[-33.4, 21.5, 1.7], [-36.2, 24, 1.1]]) s.begin(0).box([0, y, z], [w, 1.35, 1.9], 0.6, "b"); L.tempel(s);
}
/** punggung: candi menjulang di depan matahari perunggu. Bentuknya sedikit dan besar: satu menara, satu cakram, sinar lurus. */
const SURYA = 13.5;
function belakang(L: Lempeng) {
  const sinar = (x: number, y: number) => { // enam belas sinar lurus yang melebar ke tepi, berselang panjang dan pendek
    const r = Math.hypot(x, y - SURYA), n = 16, a = (Math.atan2(x, y - SURYA) / 6.2832) * n + n, i = Math.round(a), k = Math.abs(((i + 8) % 16) - 8), e = k > 6 ? -1 : 0.27 - Math.abs(a - i), l = i % 2 ? 31 : 60, b = Math.min(e * ((6.2832 * r) / n), l - r, r - 18.4); return b > 0 ? 1.5 * bulat(b, 1.1) : 0;
  };
  L.isi((x, y) => {
    const r = Math.hypot(x, y - SURYA), d = tepi(x, y); let h = 0.1 + (d > 5 ? sinar(x, y) * halus(5.2, 6.2, d) : 0);
    if (r < 17.4) h = r > 14 ? 0.4 + 2.5 * bulat(Math.min(r - 14, 17.4 - r), 1.2) : r > 12.6 ? -0.6 : 0.3 + 1.1 * bulat(12.6 - r, 5); return bingkai(x, y, h);
  }, (x, y) => (Math.hypot(x, y - SURYA) < 17.4 ? 1 : 0));
  const s = new Sculpt(), balok = (y: number, w: number, h: number, z: number, x = 0, sudut = 0.25) => s.begin(0).box([x, y, 0], [w, h, z], sudut, "b"), ratna = (x: number, y: number, k: number, z: number) => { s.begin(0.25 * k); s.box([x, y + 0.35 * k, z], [0.95 * k, 0.35 * k, 0.95 * k], 0.12 * k, "b"); s.ell([x, y + 1.5 * k, z], [0.95 * k, 1.05 * k, 0.95 * k], "b"); s.cap([x, y + 2.1 * k, z], [x, y + 3.7 * k, z], 0.5 * k, 0.1 * k, "b"); };
  /** mahkota berundak: segitiga dari balok yang makin sempit, berujung ratna. */
  const mahkota = (y0: number, w: number, tg: number, z: number) => { const n = 4, h = tg / n; for (let i = 0; i < n; i++) balok(y0 + h * (i + 0.5), w * (1 - i / n) ** 0.85, h * 0.5 + 0.08, z - i * 0.22, 0, 0.12); };
  // kaki candi: tiga undak lebar, dengan tangga di tengahnya
  for (const [y, w, h, z] of [[-35.2, 22.6, 1.75, 4.6], [-31.9, 20, 1.55, 4.0], [-29, 17.6, 1.35, 3.5]]) balok(y, w, h, z); for (let i = 0; i < 5; i++) balok(-36 + i * 1.8, 5.4, 0.98, 6.6 - i * 0.5); for (const sd of sisi) { s.begin(0.4); s.box([sd * 6.9, -32.2, 0], [1.35, 4.7, 6.2], 0.4, "b"); }
  // tubuh: dinding, dua pilar sudut, pelipit bawah dan atas
  balok(-17.6, 12.2, 10.4, 3.0); for (const sd of sisi) balok(-17.8, 1.75, 9.6, 4.0, sd * 11.6); balok(-26.6, 14.6, 1.15, 4.7); balok(-9.0, 14.4, 1.0, 4.6); balok(-6.7, 16.2, 1.15, 5.1);
  // penampil: gapura kecil di depan pintu, atapnya segitiga lancip
  for (const sd of sisi) balok(-18.6, 1.5, 7.2, 5.4, sd * 5.6); balok(-11.6, 8, 0.95, 5.8); mahkota(-10.7, 6.4, 5.4, 6.3);
  // atap bertingkat yang makin sempit, tiap tingkat bermahkota ratna
  let y = -5.4; for (const [w, h, z] of [[12.6, 3.5, 4.2], [9.9, 3.2, 3.9], [7.4, 2.9, 3.6], [5.1, 2.6, 3.3]]) { balok(y + h * 0.5, w, h * 0.5 + 0.3, z); balok(y + h + 0.55, w + 1.5, 0.75, z + 0.9); for (const sd of sisi) { ratna(sd * (w + 0.4), y + h + 1.2, 0.95, z * 0.45); } if (y > -5) mahkota(y + 0.1, w * 0.3 + 0.5, h + 1.5, z + 1.3); y += h + 1.25; }
  // puncak
  balok(y + 0.7, 3.4, 0.9, 3.4); s.begin(0.8); s.ell([0, y + 4.0, 0.6], [3.0, 3.0, 3.0], "b"); s.cap([0, y + 6.2, 0.6], [0, y + 12.2, 0.6], 1.25, 0.18, "b"); L.tempel(s);
  // ambang pintunya gelap, dengan daun pintu perunggu di dalamnya
  const p = new Sculpt(); p.begin(0).box([0, -19.4, 0], [4.1, 6.6, 3.5], 0.2, "b"); L.tempel(p, false, true);
}

/* ---------- monster yang membatu ---------- */
/** pose dan arah pandang tiap monster; `lebar`/`tinggi` = ruang yang boleh dipakainya. */
const POSE: Record<string, { klip: string; f: number; yaw: number; pitch?: number; lebar?: number; tinggi?: number; x?: number }> = {
  singabara: { klip: "roar", f: 3, yaw: 38 }, badawatu: { klip: "roar", f: 3, yaw: 40 }, merakara: { klip: "roar", f: 4, yaw: 32 }, layangga: { klip: "roar", f: 3, yaw: 36 }, sarpana: { klip: "roar", f: 3, yaw: 40 },
};
/** monster yang dipahat dari cetakan. */
const CETAKAN: Record<string, { lebar: number; tinggi: number }> = { beluhima: { lebar: 45, tinggi: 47 } };
export const MONSTER = [...Object.keys(POSE), ...Object.keys(CETAKAN)];
const LAPIK = -26.4;
function relung(L: Lempeng, id: string) {
  L.isi(gapura((x, y, d) => -3.4 + 1.1 * (1 - bulat(d, 2.2)) - 0.22 * nat(x, y + 3, 9, 17)));
  hiasGapura(L); const alas = new Sculpt(); alas.begin(0).box([0, LAPIK - 0.9, 0.2], [18.8, 0.95, 3.4], 0.6, "b"); teratai(alas, LAPIK - 3.0, 0.9, 18.6, 7, 2.9); L.tempel(alas);
  const N = L.w * L.h, D = new Float32Array(N).fill(-99), bagian = new Int32Array(N).fill(-1), terang = new Float32Array(N); let t0 = 0, t1 = 1; L.arah = new Float32Array(N * 4); L.warna = new Float32Array(N * 3); L.gelap = new Float32Array(N).fill(1);
  if (id in CETAKAN) {
    const buka = (e: string) => PNG.sync.read(readFileSync(new URL(`./cetakan/${id}.${e}.png`, import.meta.url))), A = buka("arah"), Z = buka("dalam"), C = buka("warna"), ada = (q: number) => Z.data[q] + Z.data[q + 1] > 0; let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1; t0 = 1e9; t1 = -1e9;
    const tz = (q: number) => (Z.data[q] * 256 + Z.data[q + 1] - 32768) / 2560; for (let y = 0; y < A.height; y++) for (let x = 0; x < A.width; x++) { const q = (y * A.width + x) * 4; if (!ada(q)) continue; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); t0 = Math.min(t0, tz(q)); t1 = Math.max(t1, tz(q)); }
    const k = Math.min(CETAKAN[id].lebar / (x1 - x0), CETAKAN[id].tinggi / (y1 - y0)) * L.k, ox = L.w / 2 - ((x0 + x1) / 2) * k, oy = L.h / 2 - LAPIK * L.k - y1 * k;
    for (let y = 0, i = 0; y < L.h; y++) for (let x = 0; x < L.w; x++, i++) { const X = Math.floor((x - ox) / k), Y = Math.floor((y - oy) / k); if (X < x0 || X > x1 || Y < y0 || Y > y1) continue; const q = (Y * A.width + X) * 4; if (!ada(q)) continue; const a = A.data[q] / 127 - 128 / 127, b = A.data[q + 1] / 127 - 128 / 127, c = [0, 1, 2].map((e) => C.data[q + e]);
      L.arah.set([a, b, Math.sqrt(Math.max(0.03, 1 - a * a - b * b)), 1], i * 4); L.warna.set(c.map((e) => Math.max(e, 14)), i * 3); D[i] = tz(q); bagian[i] = A.data[q + 2]; terang[i] = (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) / 255; }
    // teduh di bawah bagian yang menonjol
    const isi = D.map((e) => (e < -90 ? t0 : e)), rata = kabur(isi, L.w, L.h, Math.round(L.k * 0.5)); for (let i = 0; i < N; i++) if (D[i] > -90) L.gelap[i] = clamp(1 - (rata[i] - D[i]) * 3.2, 0.3, 1);
  } else {
  const M = MODELS[id], P = POSE[id], a = M.anims.find((q) => q.name === P.klip) ?? M.anims[0], s = M.build(a.frames[Math.min(P.f, a.frames.length - 1)]), bahanMata = Object.keys(M.mats).find((q) => /gigi|taring|susu/.test(q)) ?? Object.keys(M.mats)[0]; const mata = new Sculpt(); for (const m of s.stamps) { const q = norm(m.dir), r = 0.085; mata.begin(0).ell(m.at, [r, r * 0.8, r], bahanMata); mata.ell([m.at[0] + q[0] * r, m.at[1] + q[1] * r, m.at[2] + q[2] * r], [r * 0.34, r * 0.62, r * 0.4], bahanMata, undefined, undefined, true); } for (const q of mata.prims) s.prims.push({ ...q, part: q.part + 5000 });
  const yr = (P.yaw * Math.PI) / 180, pr = ((P.pitch ?? 7) * Math.PI) / 180, cam: V3 = [Math.sin(yr) * Math.cos(pr), Math.sin(pr), Math.cos(yr) * Math.cos(pr)], right: V3 = [Math.cos(yr), 0, -Math.sin(yr)], up: V3 = [cam[1] * right[2] - cam[2] * right[1], cam[2] * right[0] - cam[0] * right[2], cam[0] * right[1] - cam[1] * right[0]];
  // ukur dulu siluetnya dengan kasar, lalu pas-kan ke relung
  const B = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, z0: 1e9, z1: -1e9 }, U = 240, kasar = 40; tembak(s, U, U, kasar, U / 2, U * 0.8, right, up, cam, 7, 0.01, ({ x, y, t }) => { const u = (x + 0.5 - U / 2) / kasar, v = (U * 0.8 - y - 0.5) / kasar; B.x0 = Math.min(B.x0, u); B.x1 = Math.max(B.x1, u); B.y0 = Math.min(B.y0, v); B.y1 = Math.max(B.y1, v); B.z0 = Math.min(B.z0, t); B.z1 = Math.max(B.z1, t); });
  const skala = Math.min((P.lebar ?? 43) / (B.x1 - B.x0), (P.tinggi ?? 47) / (B.y1 - B.y0)), k = skala * L.k, ox = L.w / 2 - ((B.x0 + B.x1) / 2) * k + (P.x ?? 0) * L.k, oy = L.h / 2 - LAPIK * L.k + B.y0 * k; t0 = B.z0; t1 = B.z1;
  tembak(s, L.w, L.h, k, ox, oy, right, up, cam, 7, 0.0025, ({ x, y, t, p, list, prim }) => {
    const i = y * L.w + x, e = 0.007, J = (q: V3) => jarak(list, q[0], q[1], q[2])[0]; let n = norm([J([p[0] + e, p[1], p[2]]) - J([p[0] - e, p[1], p[2]]), J([p[0], p[1] + e, p[2]]) - J([p[0], p[1] - e, p[2]]), J([p[0], p[1], p[2] + e]) - J([p[0], p[1], p[2] - e])]), mat = prim.mat;
    let ao = 0; for (let q = 1; q <= 4; q++) { const dd = 0.055 * q; ao += (dd - J([p[0] + n[0] * dd, p[1] + n[1] * dd, p[2] + n[2] * dd])) / q; } const w = prim.paint?.(prim.local(p), p, n); if (w) { if (w.mat) mat = w.mat; if (w.n) n = w.n; }
    const m: Mat = M.mats[mat], api = m.flame ? clamp(0.95 - (prim.t ? prim.t(...p) : 0.4) * 0.75) : 0.66 + (w?.bias ?? 0) + (m.bias ?? 0) * 0.5, r = clamp(api) * (m.ramp.length - 1), a0 = Math.floor(r), a1 = Math.min(m.ramp.length - 1, a0 + 1), c = [0, 1, 2].map((q) => m.ramp[a0][q] + (m.ramp[a1][q] - m.ramp[a0][q]) * (r - a0));
    L.warna!.set(c.map((q) => Math.max(q, 14)), i * 3); L.arah!.set([dot(n, right), dot(n, up), dot(n, cam), 1], i * 4); L.gelap![i] = clamp(1 - ao * 2.1, 0.22, 1); D[i] = t; bagian[i] = prim.part * 64 + Object.keys(M.mats).indexOf(mat); terang[i] = (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) / 255;
  });
  }
  // relief dangkal: kedalaman aslinya dipampatkan, lalu bahan yang gelap (pupil, mulut) dicungkil sedikit
  const lum = kabur(terang, L.w, L.h, Math.max(1, Math.round(L.k * 0.05)));
  for (let i = 0; i < N; i++) if (D[i] > -90) { const q = clamp((D[i] - t0) / (t1 - t0)); L.t[i] = Math.max(L.t[i] * 0, -1.6 + 6.2 * Math.pow(q, 0.8)); L.pintu[i] = 0; }
  // garis pahat: celah di batas antar bagian dan antar bahan, dan rusuk tipis oleh terang-gelap bahannya
  const w = L.w, celah = new Float32Array(N), R = Math.max(1, Math.round(L.k * 0.09)); for (let y = R; y < L.h - R; y++) for (let x = R; x < w - R; x++) { const i = y * w + x; if (bagian[i] < 0) continue; for (const j of [i - R, i + R, i - R * w, i + R * w]) if (bagian[j] >= 0 && bagian[j] !== bagian[i]) celah[i] = Math.max(celah[i], D[j] > D[i] + 0.012 ? 1 : 0.45); } const C = kabur(celah, w, L.h, R);
  for (let y = 1; y < L.h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (bagian[i] < 0) continue; const g = L.k * 0.09, dx = (lum[i + 1] - lum[i - 1]) * g * 3.2, dy = (lum[i - w] - lum[i + w]) * g * 3.2; L.arah[i * 4] -= dx; L.arah[i * 4 + 1] -= dy; L.gelap[i] *= (1 - 0.62 * clamp(C[i] * 1.6)) * (0.72 + 0.34 * clamp(lum[i] * 1.5)); }
}

/* ---------- menulis ---------- */
export const MUKA: Record<string, (L: Lempeng) => void> = { depan, belakang, ...Object.fromEntries(MONSTER.map((id) => [id, (L: Lempeng) => relung(L, id)])) };
function pahat(nama: string, px: number, keluar: string, contoh?: string) {
  const L = new Lempeng(px), t0 = Date.now(); MUKA[nama](L); const { w, h, k, t } = L, N = w * h, g = Math.max(1, Math.round(k * 0.03));
  // bekas pahat dan butir batu yang sangat halus, supaya bidang datarnya tidak seperti plastik
  const B = Float32Array.from(t); for (let j = 0, i = 0; j < h; j++) for (let q = 0; q < w; q++, i++) { const x = q / k, y = j / k, p = 1 - 0.75 * L.pintu[i]; B[i] += ((noise3(x * 0.32, y * 0.32, 3) - 0.5) * 0.3 + (noise3(x * 1.3, y * 1.3, 7) - 0.5) * 0.05 + (noise3(x * 5.5, y * 5.5, 11) - 0.5) * 0.02) * p; if (L.warna && L.warna[i * 3] > 0) B[i] = t[i]; }
  const S = kabur(B, w, h, g), a1 = kabur(t, w, h, Math.round(k * 0.35)), a2 = kabur(t, w, h, Math.round(k * 1.1)), a3 = kabur(t, w, h, Math.round(k * 3)), c1 = kabur(t, w, h, Math.round(k * 0.22));
  const O = w / SS, Q = h / SS, A = new PNG({ width: O, height: Q }), C = new PNG({ width: O, height: Q }), M = L.warna ? new PNG({ width: O / 2, height: Q / 2 }) : undefined;
  for (let y = 0; y < Q; y++) for (let x = 0; x < O; x++) {
    let nx = 0, ny = 0, nz = 0, ao = 0, tg = 0, pt = 0, cv = 0; for (let b = 0; b < SS; b++) for (let a = 0; a < SS; a++) {
      const X = x * SS + a, Y = y * SS + b, i = Y * w + X, i0 = Y * w + Math.max(0, X - 1), i1 = Y * w + Math.min(w - 1, X + 1), j0 = Math.max(0, Y - 1) * w + X, j1 = Math.min(h - 1, Y + 1) * w + X; let dx = ((S[i1] - S[i0]) * k) / 2, dy = ((S[j0] - S[j1]) * k) / 2; const l = Math.hypot(dx, dy), m = l > 2.2 ? 2.2 / l : 1; dx *= m; dy *= m; let n = norm([-dx, -dy, 1]);
      const T = L.arah && L.arah[i * 4 + 3] ? L.arah : undefined; if (T) n = norm([T[i * 4], T[i * 4 + 1], Math.max(0.16, T[i * 4 + 2])]); nx += n[0]; ny += n[1]; nz += n[2];
      const e = t[i], o = clamp(1 - 0.34 * Math.max(0, a1[i] - e)) * clamp(1 - 0.2 * Math.max(0, a2[i] - e)) * clamp(1 - 0.1 * Math.max(0, a3[i] - e)); ao += T ? L.gelap![i] * (0.5 + 0.5 * o) : o; tg += clamp((e - Z0) / (Z1 - Z0)); pt += L.pintu[i]; cv += T ? clamp(0.5 + (L.gelap![i] - 0.8) * 0.5) : clamp(0.5 + (e - c1[i]) * 0.75);
    }
    const n = norm([nx, ny, nz]), q = SS * SS, i = (y * O + x) * 4, b = (v: number) => Math.round(clamp(v) * 255); A.data.set([b(n[0] * 0.5 + 0.5), b(n[1] * 0.5 + 0.5), b(ao / q), 255], i); C.data.set([b(tg / q), b(pt / q), b(cv / q), 255], i);
  }
  if (M) for (let y = 0; y < M.height; y++) for (let x = 0; x < M.width; x++) { const q = SS * 2, c = [0, 0, 0]; for (let b = 0; b < q; b++) for (let a = 0; a < q; a++) for (let e = 0; e < 3; e++) c[e] += L.warna![((y * q + b) * w + x * q + a) * 3 + e]; M.data.set([...c.map((v) => Math.round(v / q / q)), 255], (y * M.width + x) * 4); }
  mkdirSync(keluar, { recursive: true }); writeFileSync(`${keluar}${nama}.png`, PNG.sync.write(A)); writeFileSync(`${keluar}${nama}.bahan.png`, PNG.sync.write(C)); if (M) writeFileSync(`${keluar}${nama}.warna.png`, PNG.sync.write(M));
  if (contoh || nama === "depan") { // disinari sederhana: untuk melihat pahatannya tanpa menjalankan game, dan untuk ikon kartu di layar
    const G = new PNG({ width: O, height: Q }), l = norm([-0.5, 0.72, 0.62]), hv = norm([l[0], l[1], l[2] + 1]); for (let i = 0; i < O * Q; i++) { const n: V3 = [A.data[i * 4] / 127.5 - 1, A.data[i * 4 + 1] / 127.5 - 1, 0]; n[2] = Math.sqrt(Math.max(0, 1 - n[0] * n[0] - n[1] * n[1])); const ao = A.data[i * 4 + 2] / 255, p = C.data[i * 4 + 1] / 255, cv = C.data[i * 4 + 2] / 255, d = Math.max(0, dot(n, l)), sp = Math.pow(Math.max(0, dot(n, hv)), 28), c = [[118, 124, 112], [150, 78, 34]].map((b) => b.map((v) => v * (0.26 + 1.05 * d) * (0.25 + 0.75 * ao) * (1 + (cv - 0.5) * 1.6))), x = c[0].map((v, e) => v * (1 - p) + c[1][e] * p + sp * (30 + 120 * p) * ao); const luar = C.data[i * 4] < 3; G.data.set(luar ? [14, 16, 20, 255] : [...x.map((v) => Math.round(clamp(v / 255) * 255)), 255], i * 4); }
    if (contoh) { mkdirSync(contoh, { recursive: true }); writeFileSync(`${contoh}${nama}.png`, PNG.sync.write(G)); }
    if (nama === "depan") { // ikon: kartu yang sama dikecilkan, batunya diterangkan dan ketiga segelnya menyala supaya tetap terbaca sekecil itu
      const w = 80, h = 112, I = new PNG({ width: w, height: h }); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let n = 0; const c = [0, 0, 0], x0 = Math.floor((x * O) / w), x1 = Math.ceil(((x + 1) * O) / w), y0 = Math.floor((y * Q) / h), y1 = Math.ceil(((y + 1) * Q) / h); for (let b = y0; b < y1; b++) for (let a = x0; a < x1; a++) { for (let e = 0; e < 3; e++) c[e] += G.data[(b * O + a) * 4 + e]; n++; }
        const X = ((x + 0.5) / w - 0.5) * W, Y = (0.5 - (y + 0.5) / h) * H, sx = Math.abs(X) - W / 2 + SUDUT, sy = Math.abs(Y) - H / 2 + SUDUT, tepi = Math.hypot(Math.max(sx, 0), Math.max(sy, 0)) - SUDUT, r = Math.hypot(X, Y - SEGEL), k = Math.min(Math.hypot(X, Y - SEGEL - JARAK), Math.hypot(X, Y - SEGEL + JARAK)), nyala = clamp((11.4 - r) / 5) + clamp((4.4 - k) / 2);
        I.data.set([...c.map((v, e) => Math.round(clamp(((v / n) * 1.45 + 10) / 255 + nyala * [0.75, 0.5, 0.16][e]) * 255)), Math.round(clamp(-tepi * 1.1) * 255)], (y * w + x) * 4);
      }
      writeFileSync(`${keluar}ikon.png`, PNG.sync.write(I));
    }
  }
  return `${nama}: ${O}x${Q}, ${((Date.now() - t0) / 1000).toFixed(1)} dtk`;
}

if (!isMainThread) parentPort!.postMessage(pahat(workerData.nama, workerData.px, workerData.keluar, workerData.contoh));
else {
  const args = process.argv.slice(2), ambil = (n: string) => { const i = args.indexOf(n); return i < 0 ? undefined : args[i + 1]; }, akar = (p: string) => fileURLToPath(new URL(`../../${p}`, import.meta.url)), px = Number(ambil("--px") ?? 12), contoh = args.includes("--contoh"), nama = ambil("--only")?.split(",") ?? Object.keys(MUKA);
  await Promise.all(nama.map((n) => new Promise<void>((ok, gagal) => { const w = new Worker(fileURLToPath(import.meta.url), { execArgv: process.execArgv, workerData: { nama: n, px, keluar: akar(px === 12 ? "public/kartu/" : ".preview/kartu/kasar/"), contoh: contoh ? akar(".preview/kartu/") : undefined } }); w.on("message", (m) => { console.log(m); }).on("error", gagal).on("exit", () => ok()); })));
}
