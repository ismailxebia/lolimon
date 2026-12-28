/**
 * GERAK: pose kontinu -> matriks tulang. Tidak ada frame; setiap klip adalah fungsi waktu, jadi halus di 60 fps ke atas.
 * Satuan piksel & derajat. Pose nol = persis gambar. Panjang lengan dan kaki tetap (dua tulang + sendi tengah).
 */
import * as THREE from "three";
import { T, type BukuJari, type Cetakan, type V3 } from "./cetak";
import type { Karakter, Mata } from "./templat";

export type Tangan = 0 | 1 | 2; // lemas, mengepal, menunjuk
export interface Pose {
  cengkeram: number; // lenturan jari kayu, dari membuka (-1) sampai menggenggam (1)
  tumbuh: number; // pertambahan skala badan dari titik pijak
  y: number; lompat: number; condong: number; putar: number; miring: number; // badan (putar + = bahu kanan maju)
  geser: number; pp: number; pm: number; // pinggul: pindah berat ke samping, putar, miring
  wr: number; wl: number; // pergelangan tangan (+ = tangan tertinggal ke belakang)
  angguk: number; toleh: number; teleng: number; ky: number; // kepala
  hr: V3; hl: V3; // geseran pergelangan tangan dari posisi menggantung
  fr: V3; fl: V3; // geseran mata kaki dari posisi berdiri
  jr: number; jl: number; // jinjit (+) atau tumit menapak (-)
  pegang: number; // 1 = tangan kanan terkunci memegang benda di badan: siku ke luar, tidak ikut goyangan halus
  bentang: number; // 0..1, luruskan jari kanan dari telapak yang rileks
  bahuR: number; // tambahan angkat bahu untuk menjangkau dahi
  zr: number; zl: number; // tekuk pergelangan ke samping, derajat lokal
  sandang: number; // tarikan kain dan tas ke atas, dalam piksel
  ambil: number; pilin: number; // ikatan alat ke telapak kanan (0..1) dan putaran lengan bawah (derajat)
  salam: number; // 0..1, siku membuka dan telapak kanan merapat ke dada
  lentik: number; // 0..1, putaran telapak dan bukaan jari penari
  tarik: number; // 0..1, bagian langkah cabut keris
  lipat: number; // 1 = tangan kiri dilipat di belakang punggung: siku ke luar
}
export interface Raut { mata: Mata; mulut: 0 | 1 | 2; tr: Tangan; tl: Tangan }
export interface Sikap { p: Pose; r: Raut }
const NOL: Pose = { cengkeram: 0, tumbuh: 0, y: 0, lompat: 0, condong: 0, putar: 0, miring: 0, geser: 0, pp: 0, pm: 0, wr: 0, wl: 0, angguk: 0, toleh: 0, teleng: 0, ky: 0, hr: [0, 0, 0], hl: [0, 0, 0], fr: [0, 0, 0], fl: [0, 0, 0], jr: 0, jl: 0, pegang: 0, lipat: 0, bentang: 0, bahuR: 0, zr: 0, zl: 0, sandang: 0, ambil: 0, pilin: 0, lentik: 0, salam: 0, tarik: 0 };
const BIASA: Raut = { mata: "buka", mulut: 0, tr: 0, tl: 0 };
const ANGKA = ["cengkeram", "tumbuh", "y", "lompat", "condong", "putar", "miring", "geser", "pp", "pm", "wr", "wl", "angguk", "toleh", "teleng", "ky", "jr", "jl", "pegang", "lipat", "bentang", "bahuR", "zr", "zl", "sandang", "ambil", "pilin", "lentik", "salam", "tarik"] as const, VEK = ["hr", "hl", "fr", "fl"] as const;
export function campur(a: Pose, b: Pose, k: number): Pose {
  const o = { ...a };
  for (const n of ANGKA) o[n] = a[n] + (b[n] - a[n]) * k;
  for (const n of VEK) o[n] = [0, 1, 2].map((i) => a[n][i] + (b[n][i] - a[n][i]) * k) as V3;
  return o;
}
const TAU = Math.PI * 2, rad = Math.PI / 180;
const halus = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** geseran pergelangan untuk ayunan lengan: bahu maju `a`, siku menekuk `b` derajat. sd -1 = kanan. */
const ayun = (sd: number, a: number, b: number, keluar = 0): V3 => {
  const u = 8.8, p = a * rad, q = (a + b) * rad;
  return [sd * keluar, 2 * u - u * Math.cos(p) - u * Math.cos(q), u * Math.sin(p) + u * Math.sin(q)];
};

interface Kunci extends Partial<Pose> { t: number; mata?: Mata; mulut?: 0 | 1 | 2; tr?: Tangan; tl?: Tangan }
/** Tambahan terhadap sikap diam, dalam detik. Posisi telapak dihitung
 * dari genggaman tiap tokoh. Kedua kaki tetap berpijak selama menunggu. */
export type KunciIdle = Omit<Kunci, "fr" | "fl" | "jr" | "jl" | "lompat" | "pegang" | "lipat">;
/** kurva halus lewat semua pose kunci (Catmull-Rom); yang tidak ditulis = pose nol. */
export function kurva(ks: Kunci[], loop: boolean) {
  const P = ks.map((k) => ({ ...NOL, ...k }) as Pose & Kunci), n = P.length;
  return (t: number): Sikap => {
    let i = 0; while (i < n - 1 && P[i + 1].t <= t) i++;
    const ujung = !loop && i === n - 1, a = P[i], b = P[ujung ? i : (i + 1) % n], tb = i === n - 1 ? 1 : b.t, u = ujung ? 0 : Math.min(1, (t - a.t) / Math.max(1e-4, tb - a.t));
    const z = P[i ? i - 1 : loop ? n - 1 : 0], c = P[ujung ? i : loop ? (i + 2) % n : Math.min(n - 1, i + 2)];
    const h = (w: number, x: number, y: number, v: number) => { const m0 = (y - w) * 0.42, m1 = (v - x) * 0.42, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * x + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * y + (u3 - u2) * m1; };
    const p = { ...NOL };
    for (const k of ANGKA) p[k] = h(z[k], a[k], b[k], c[k]);
    for (const k of VEK) p[k] = [0, 1, 2].map((j) => h(z[k][j], a[k][j], b[k][j], c[k][j])) as V3;
    const d = u > 0.45 ? b : a;
    return { p, r: { mata: d.mata ?? "buka", mulut: d.mulut ?? 0, tr: d.tr ?? 0, tl: d.tl ?? 0 } };
  };
}

function jalan(t: number): Sikap {
  const A = 11.5; // setengah panjang langkah
  const kaki = (u: number): [V3, number] => {
    u = ((u % 1) + 1) % 1;
    if (u < 0.5) { // menapak: tumit dulu, rata, lalu tumit terangkat
      const z = A * (1 - 4 * u), j = -20 * (1 - halus(0, 0.09, u)) + 34 * halus(0.3, 0.5, u);
      return [[0, j > 0 ? Math.sin(j * rad) * 6.5 : Math.sin(-j * rad) * 1.6, z + (j > 0 ? (1 - Math.cos(j * rad)) * 4 : 0)], j];
    }
    const s = (u - 0.5) * 2, e = halus(0, 1, s) * 0.75 + s * 0.25;
    return [[0, Math.sin(34 * rad) * 6.5 * (1 - halus(0, 0.45, s)) + Math.sin(Math.PI * s) * 4.6 + Math.sin(20 * rad) * 1.6 * halus(0.7, 1, s), -A + 2 * A * e], 34 * (1 - halus(0, 0.55, s)) - 20 * halus(0.55, 0.95, s)];
  };
  const [fr, jr] = kaki(t), [fl, jl] = kaki(t + 0.5), c = Math.cos(TAU * t), sn = Math.sin(TAU * t); // c +1 = kaki kanan di depan, sn +1 = berat di kaki kanan
  const y = -1.2 - 1.15 * Math.cos(2 * TAU * t - 0.6), lr = -Math.cos(TAU * t - 0.3), ll = -lr, laju = Math.sin(TAU * t - 0.3);
  // lengan depan lebih menekuk dan sedikit masuk ke tengah; siku menyusul bahu, tangan menyusul siku
  const tangan = (sd: number, k: number, kt: number): V3 => { const v = ayun(sd, k * 25 + 2, 13 + Math.max(0, kt) * 26, 0.3); v[0] -= sd * Math.max(0, k) * 1.6; return v; };
  fr[0] += 1.3; fl[0] -= 1.3; // kaki melangkah lebih rapat ke tengah
  const cb = Math.cos(TAU * t - 0.22); // bahu sedikit terlambat dari pinggul
  return { p: { ...NOL, y, geser: -0.9 * sn, pp: c * 7, pm: -sn * 2.6, condong: 3.6 + 0.9 * Math.cos(2 * TAU * t - 1.4), putar: -cb * 8, miring: sn * 1.6, toleh: cb * 7.4, teleng: -sn * 1.1, angguk: -0.9 * Math.cos(2 * TAU * t - 1.7), ky: -0.3 * Math.cos(2 * TAU * t - 1.4),
    hr: tangan(-1, lr, -Math.cos(TAU * t - 0.75)), hl: tangan(1, ll, Math.cos(TAU * t - 0.75)), wr: laju * 13, wl: -laju * 13, fr, fl, jr, jl }, r: BIASA };
}
/** jalan menjelajah: langkah lebih panjang dan bertenaga daripada `jalan`. Satu putaran = 56 piksel tanah, jadi telapak tidak meluncur. */
function jelajah(t: number): Sikap {
  const A = 14;
  const kaki = (u: number): [V3, number] => {
    u = ((u % 1) + 1) % 1;
    if (u < 0.5) { const z = A * (1 - 4 * u), j = -24 * (1 - halus(0, 0.08, u)) + 40 * halus(0.3, 0.5, u); return [[0, j > 0 ? Math.sin(j * rad) * 6.5 : Math.sin(-j * rad) * 1.7, z + (j > 0 ? (1 - Math.cos(j * rad)) * 4 : 0)], j]; }
    const s = (u - 0.5) * 2, e = halus(0, 1, s) * 0.72 + s * 0.28;
    return [[0, Math.sin(40 * rad) * 6.5 * (1 - halus(0, 0.4, s)) + Math.sin(Math.PI * Math.min(1, s * 1.06)) * 6.4 + Math.sin(24 * rad) * 1.7 * halus(0.7, 1, s), -A + 2 * A * e], 40 * (1 - halus(0, 0.5, s)) - 24 * halus(0.55, 0.95, s)];
  };
  const [fr, jr] = kaki(t), [fl, jl] = kaki(t + 0.5), c = Math.cos(TAU * t), sn = Math.sin(TAU * t), lr = -Math.cos(TAU * t - 0.3), laju = Math.sin(TAU * t - 0.3), cb = Math.cos(TAU * t - 0.22);
  const tangan = (sd: number, k: number, kt: number): V3 => { const v = ayun(sd, k * 32 + 3, 20 + Math.max(0, kt) * 32, 0.4); v[0] -= sd * Math.max(0, k) * 2; return v; };
  fr[0] += 1.4; fl[0] -= 1.4;
  return { p: { ...NOL, y: -1.9 - 1.5 * Math.cos(2 * TAU * t - 0.6), geser: -1.0 * sn, pp: c * 8.5, pm: -sn * 3, condong: 5.6 + 1.1 * Math.cos(2 * TAU * t - 1.4), putar: -cb * 10.5, miring: sn * 1.9, toleh: cb * 9.6, teleng: -sn * 1.3, angguk: -2 - 1.1 * Math.cos(2 * TAU * t - 1.7), ky: -0.4 * Math.cos(2 * TAU * t - 2),
    hr: tangan(-1, lr, -Math.cos(TAU * t - 0.75)), hl: tangan(1, -lr, Math.cos(TAU * t - 0.75)), wr: laju * 15, wl: -laju * 15, fr, fl, jr, jl }, r: BIASA };
}
/** lari: tiap kaki menapak 34% putaran, sisanya melayang. Satu putaran = 100 piksel tanah. */
function lari(t: number): Sikap {
  const A = 17, D = 0.34;
  const kaki = (u: number): [V3, number] => {
    u = ((u % 1) + 1) % 1;
    if (u < D) { const k = u / D, j = -10 * (1 - halus(0, 0.18, k)) + 44 * halus(0.52, 1, k); return [[0, j > 0 ? Math.sin(j * rad) * 6.5 : Math.sin(-j * rad) * 1.6, A * 0.8 - 2 * A * k + (j > 0 ? (1 - Math.cos(j * rad)) * 4 : 0)], j]; }
    const k = (u - D) / (1 - D), e = halus(0.06, 1, k) * 0.8 + k * 0.2, naik = Math.sin(Math.PI * Math.pow(k, 0.78));
    return [[0, 4.5 * (1 - halus(0, 0.3, k)) + 13.5 * naik + 0.28 * halus(0.8, 1, k), -A * 1.2 + 2 * A * e], 44 + 26 * Math.sin(Math.PI * Math.min(1, k * 1.6)) - 54 * halus(0.35, 0.92, k)];
  };
  const [fr, jr] = kaki(t), [fl, jl] = kaki(t + 0.5), f = t - 0.04, c = Math.cos(TAU * f), sn = Math.sin(TAU * f), cb = Math.cos(TAU * f - 0.2), lr = -Math.cos(TAU * f - 0.12);
  const tangan = (sd: number, k: number): V3 => { const v = ayun(sd, k * 44 - 4, 78 + k * 16, 0.6); v[0] -= sd * (1.2 + Math.max(0, k) * 2.6); return v; };
  fr[0] += 1.7; fl[0] -= 1.7;
  return { p: { ...NOL, y: -2.3 + 2.4 * Math.cos(2 * TAU * (t - D / 2 - 0.25)), geser: -0.8 * sn, pp: c * 11, pm: -sn * 3.4, condong: 14 + 1.6 * Math.cos(2 * TAU * t - 1), putar: -cb * 15, miring: sn * 2.2, toleh: cb * 13.5, teleng: -sn * 1.2, angguk: -8 - 1.6 * Math.cos(2 * TAU * t - 1.4), ky: -0.6 * Math.cos(2 * TAU * (t - D / 2 - 0.2)),
    hr: tangan(-1, lr), hl: tangan(1, -lr), wr: 4, wl: 4, fr, fl, jr, jl }, r: { ...BIASA, tr: 1, tl: 1 } };
}
function napas(t: number, mata: Mata): Sikap {
  const b = 0.5 - 0.5 * Math.cos(TAU * t), k = 0.5 - 0.5 * Math.cos(TAU * t - 0.6);
  return { p: { ...NOL, y: -0.95 * b, ky: -0.5 * (k - b), hr: ayun(-1, 2.5 * k, 2 * k), hl: ayun(1, 2.5 * k, 2 * k), condong: 0.6 * k }, r: { ...BIASA, mata } };
}

const DIAM: Klip = { count: 8, fps: 3.2, loop: true, f: (t) => napas(t, "buka") };
const NAPAS_IDLE = 4;
const DETIK_IDLE = NAPAS_IDLE * DIAM.count / DIAM.fps;

/** Di luar rentang aksi, pose dan ekspresi kembali persis seperti Diam.
 * Kurva disiapkan sekali per tokoh, mengikuti jam klip termasuk saat diperlambat. */
function susunIdle(kunci: KunciIdle[]) {
  const fase = kunci.map(k => ({ ...k, t: k.t / DETIK_IDLE }));
  const gerak = kurva(fase, false);
  return (s: Sikap, t: number): Sikap => {
    if (t <= fase[0].t || t >= fase[fase.length-1].t) return s;
    const { p, r } = gerak(t);
    for (const k of ANGKA) p[k] += s.p[k];
    for (const k of VEK) for (let j=0; j<3; j++) p[k][j] += s.p[k][j];
    return { p, r: { ...r, tr: r.tr || s.r.tr, tl: r.tl || s.r.tl } };
  };
}

/** Pose dasar dan genggaman harus sudah terpasang sebelum gerak khas
 * ditambahkan agar jari tetap membawa kain saat tangan terangkat. */
export function siapkanSikap({ genggam, idleKhas, batasAyun, sikap, adegan }: Karakter) {
  const khas = idleKhas?.length ? susunIdle(idleKhas) : undefined;
  return (klip: string, t: number, umur = 0): Sikap => {
    if (adegan?.[klip]) return adegan[klip].f(t, umur);
    const dasar = KLIP[klip].f(t, umur);
    const s = sikap ? sikap(dasar, klip, t) : dasar;
    if (batasAyun && (klip === "walk" || klip === "jelajah" || klip === "lari" || klip === "command")) {
      // Dekati batas secara bertahap sebelum IK menentukan siku.
      // Lepas batas ketika pergelangan sudah terangkat melewati sabuk.
      const jaga = (tangan: V3, ruang: number): V3 => {
        const [x,y,z] = tangan;
        if (z >= 0 || y >= 12) return tangan;
        const dekat = z * ruang / Math.hypot(z, ruang);
        return [x, y, dekat + (z - dekat) * halus(7,12,y)];
      };
      s.p = { ...s.p, hr: jaga(s.p.hr, batasAyun.kanan), hl: jaga(s.p.hl, batasAyun.kiri) };
    }
    if (genggam && (klip === "idle" || klip === "idleKhas" || s.p.pegang)) {
      s.p = { ...s.p, hr: genggam.geser, wr: 0, pegang: 1 };
      s.r = { ...s.r, tr: 1 };
    }
    if (klip !== "idleKhas" || !khas) return s;
    const aksi = khas(s,t), p = aksi.p;
    p.bahuR = Math.max(0, p.bahuR);
    p.sandang = Math.max(0, p.sandang);
    p.bentang = Math.min(1, Math.max(0, p.bentang));
    p.ambil = halus(0, 1, p.ambil);
    p.salam = Math.min(1, Math.max(0,p.salam));
    p.lentik = Math.min(1, Math.max(0,p.lentik));
    p.tarik = Math.min(1, Math.max(0,p.tarik));
    // Langkah cabut yang sama dipakai oleh pergelangan dan gagang.
    if (p.tarik && genggam?.cabut) {
      for (let i=0; i<3; i++) p.hr[i] += genggam.cabut[i] * p.tarik;
    }
    return aksi;
  };
}
/** lapisan hidup di atas klip berulang: berat badan pindah pelan antara dua kaki, kepala ikut melihat-lihat. `u` = umur dalam detik;
 *  periodenya tidak kelipatan satu sama lain, jadi tidak terbaca sebagai putaran yang sama. Nol saat u = 0. */
export const HIDUP: Record<string, number> = { idle: 1, idleKhas: 1, talk: 0.7, brace: 0.35, lose: 0.5, wibawa: 0.4 };
export function hidup(p: Pose, u: number, k: number): Pose {
  if (k < 0.01 || !u) return p;
  const pel = (x: number) => Math.tanh(1.9 * Math.sin(x)) * k, w = pel((TAU * u) / 9.3), lihat = pel((TAU * u) / 13.7) * Math.sin((TAU * u) / 5.9), n = Math.sin((TAU * u) / 3.1) * k, lepas = (1 - p.pegang) * (1 - p.ambil);
  return { ...p, geser: p.geser + 1.15 * w, pm: p.pm + 2.2 * w, miring: p.miring - 1.3 * w, pp: p.pp + 2 * w, putar: p.putar - 1.6 * w + 0.5 * n, toleh: p.toleh + 6.5 * lihat, teleng: p.teleng + 1.4 * w, angguk: p.angguk + 1.2 * lihat,
    hr: [p.hr[0] - 0.35 * w * lepas, p.hr[1], p.hr[2] + 0.4 * n * lepas], hl: [p.hl[0] - 0.35 * w, p.hl[1], p.hl[2] - 0.4 * n], wr: p.wr + 2 * n * lepas, wl: p.wl - 2 * n };
}
/** ganti pose: badan melebur, tetapi kaki melangkah bergantian (kanan dulu) supaya tidak meluncur di lantai. */
export function pindah(a: Pose, b: Pose, x: number): Pose {
  const o = campur(a, b, halus(0, 0.62, x)), langkah = (n: "fr" | "fl", x0: number, x1: number) => {
    const k = halus(x0, x1, x), d = Math.hypot(b[n][0] - a[n][0], b[n][2] - a[n][2]), v = [0, 1, 2].map((i) => a[n][i] + (b[n][i] - a[n][i]) * k) as V3;
    v[1] += Math.sin(Math.PI * k) * Math.min(3.2, d * 0.55); o[n] = v;
  };
  langkah("fr", 0, 0.6); langkah("fl", 0.4, 1);
  return o;
}
const KUDA: Partial<Pose> = { fr: [-1.6, 0, -4.5], fl: [1.6, 0, 4.5] };

const TEGAK: Partial<Pose> = { pegang: 1, lipat: 1, hl: [-8.5, 7.5, -8.5], wl: 0, fr: [-0.6, 0, -0.8], fl: [0.6, 0, 0.8] };
const WIBAWA = kurva([
  { t: 0, pegang: 1, angguk: 3, mata: "tutup", fr: [-0.6, 0, -0.8], fl: [0.6, 0, 0.8] },
  { t: 0.2, pegang: 1, angguk: 3.5, mata: "tutup", fr: [-0.6, 0, -0.8], fl: [0.6, 0, 0.8] },
  { t: 0.33, pegang: 1, condong: -1.5, angguk: -1, putar: -4, toleh: 3, hl: [10, 19.5, 6.5], wl: -22, mata: "tajam", fr: [-0.6, 0, -0.8], fl: [0.6, 0, 0.8] },
  { t: 0.45, pegang: 1, condong: -1.5, angguk: -1, putar: -4, toleh: 3, hl: [10, 20.2, 6.5], wl: -26, mata: "tajam", fr: [-0.6, 0, -0.8], fl: [0.6, 0, 0.8] },
  { t: 0.55, pegang: 1, condong: -1, lipat: 0.4, hl: [3.5, 5, -3], mata: "tajam", fr: [-0.6, 0, -0.8], fl: [0.6, 0, 0.8] },
  { t: 0.65, ...TEGAK, condong: -2.5, angguk: -2, mata: "tajam" },
  { t: 0.8, ...TEGAK, condong: 3.5, angguk: 13, mata: "tutup" },
  { t: 0.86, ...TEGAK, condong: 3, angguk: 12, mata: "tutup" },
  { t: 1, ...TEGAK, condong: -3, angguk: -3, mata: "tajam" },
], false);

/** `u` = umur klip dalam detik, untuk napas yang jalan terus sesudah klip sekali jalan selesai. */
export interface Klip { count: number; fps: number; loop: boolean; f: (t: number, u: number) => Sikap }
/** nama dan tempo sama dengan lembar sprite trainer lain, jadi adegan tidak perlu tahu bedanya. */
export const KLIP: Record<string, Klip> = {
  idle: DIAM,
  idleKhas: { ...DIAM, count: NAPAS_IDLE * DIAM.count, f: (t) => napas((NAPAS_IDLE * t) % 1, "buka") },
  walk: { count: 8, fps: 9, loop: true, f: jalan },
  jelajah: { count: 8, fps: 8, loop: true, f: jelajah },
  lari: { count: 8, fps: 8, loop: true, f: lari },
  talk: {
    count: 4, fps: 3.4, loop: true, f: (t) => {
      const g = Math.sin(TAU * t), h = Math.cos(TAU * t - 0.5), s = napas(t, "buka");
      s.p.hr = [-1.2 + g * 1.1, 10.8 + h * 1.7, 11.2 + g * 1.4]; s.p.wr = -10 + 16 * Math.cos(TAU * t - 1.2); s.p.hl = [0.4, 0.5 + 0.4 * h, 1.2 + 0.5 * g];
      s.p.angguk = 2.6 * Math.sin(TAU * t + 0.8) + 0.8 * Math.sin(2 * TAU * t); s.p.toleh = 2.4 * g; s.p.teleng = 1.2 * h; s.p.putar = 2.2 * h; s.p.pp = -1 * h; s.p.condong += 1.5;
      s.r.mulut = ([1, 0, 2, 1, 0, 2, 0, 1] as const)[Math.floor(t * 8) % 8];
      return s;
    },
  },
  command: {
    count: 6, fps: 9, loop: false, f: kurva([
      // ancang-ancang: bahu kanan ditarik, berat di kaki belakang; lalu pinggul, bahu, siku, dan pergelangan menyusul berurutan
      { t: 0, ...KUDA, y: -1, putar: -8, pp: -5, toleh: 6, wr: 4, hr: [-1.5, 5, -3], hl: [0, 4, 6], mata: "tajam", tr: 1, tl: 1 },
      { t: 0.24, ...KUDA, y: -3, putar: -27, pp: -15, geser: -1.5, pm: -2, condong: -4, toleh: 22, wr: 14, wl: -8, hr: [-3.5, 14.5, -6], hl: [-1, 11, 13], mata: "tajam", tr: 1, tl: 1 },
      { t: 0.4, ...KUDA, y: -3.2, putar: 14, pp: 12, geser: 0.8, pm: 1, condong: 7, toleh: -10, wr: 12, wl: 4, hr: [-5, 17, 11], hl: [2.5, 6, 0], mata: "tajam", mulut: 2, tr: 2, tl: 1 },
      { t: 0.52, ...KUDA, y: -2.6, putar: 30, pp: 13, geser: 1.6, pm: 2, condong: 10, toleh: -24, wr: -7, wl: 14, hr: [-8, 19, 17.5], hl: [3.5, 4.5, -8], mata: "tajam", mulut: 2, tr: 2, tl: 1 },
      { t: 0.7, ...KUDA, y: -3, putar: 25, pp: 10, geser: 1.4, pm: 2, condong: 8, toleh: -20, wr: 2, wl: 6, hr: [-7.5, 18, 16.5], hl: [3, 4.5, -7], mata: "tajam", mulut: 2, tr: 2, tl: 1 },
      { t: 1, ...KUDA, y: -2.2, putar: 23, pp: 9, geser: 1.1, pm: 1.5, condong: 6.5, toleh: -19, wr: 0, wl: 4, hr: [-7.2, 17.6, 16.2], hl: [3, 4, -6], mata: "tajam", mulut: 1, tr: 2, tl: 1 },
    ], false),
  },
  brace: {
    count: 4, fps: 6, loop: true, f: (t) => {
      const g = Math.sin(TAU * t), h = Math.sin(TAU * t * 2 + 1);
      return { p: { ...NOL, ...KUDA, y: -3.4 + g * 0.55, geser: 0.5 * h, pp: 5 + g, pm: 0.8 * h, condong: 9 + 0.8 * g, angguk: 5 - 0.6 * g, putar: -8 - 1.2 * g, toleh: 5 + g, hr: [6, 20 + h * 0.5, 10.5], hl: [-5, 16.5 - h * 0.5, 11.5] }, r: { mata: "tajam", mulut: 0, tr: 1, tl: 1 } };
    },
  },
  win: {
    count: 8, fps: 8, loop: true, f: kurva([
      { t: 0, y: -1, hr: [-1, 8, 8], hl: [1, 5, 5], mata: "senang", mulut: 1, tr: 1, tl: 1 },
      { t: 0.16, y: -4.4, condong: 7, putar: 7, pp: 3, wr: 10, wl: 8, hr: [-1, 5, 6], hl: [2, 4, 1], mata: "senang", mulut: 1, tr: 1, tl: 1 },
      { t: 0.32, y: 0, lompat: 4, condong: -3, putar: 10, pp: -4, wr: 14, wl: 12, hr: [-6, 28, -2], hl: [6, 8, 2], jr: 32, jl: 26, mata: "senang", mulut: 2, tr: 1, tl: 1 },
      { t: 0.48, y: 0, lompat: 8.5, condong: -4, teleng: -3, putar: 6, pp: -5, pm: 2, wr: -6, wl: -8, hr: [-5.5, 33.5, -4], hl: [7, 9, 1], fr: [0, 2.5, -3], fl: [0, 1, 1], jr: 34, jl: 20, mata: "senang", mulut: 2, tr: 1, tl: 1 },
      { t: 0.64, y: 0, lompat: 4, condong: -2, putar: 4, pp: -2, wr: -10, wl: -12, hr: [-5.5, 33, -4], hl: [6, 8, 2], jr: 20, jl: 14, mata: "senang", mulut: 2, tr: 1, tl: 1 },
      { t: 0.78, y: -3.6, condong: 4, geser: 0.6, pm: 1.5, wr: 8, wl: 10, hr: [-6, 29, -2], hl: [3, 5, 3], mata: "senang", mulut: 2, tr: 1, tl: 1 },
      { t: 0.9, y: -0.6, hr: [-5, 17, 5], hl: [2, 5, 4], mata: "senang", mulut: 2, tr: 1, tl: 1 },
    ], true),
  },
  /** menang tanpa bersorak: diam terpejam, satu tangan terangkat menyuruh tenang, tangan ke belakang punggung, mengangguk hormat, lalu menatap tegak. Tangan kanan tetap di benda `genggam`. */
  wibawa: {
    count: 36, fps: 8, loop: false, f: (t, u) => {
      const s = WIBAWA(t), b = 0.5 - 0.5 * Math.cos((TAU * u) / 3.4), k = 0.5 - 0.5 * Math.cos((TAU * u) / 3.4 - 0.6);
      s.p.y -= 0.8 * b; s.p.ky -= 0.45 * (k - b); s.p.condong += 0.5 * k;
      if (t >= 1 && u % 3.9 > 3.77) s.r.mata = "tutup"; // tetap berkedip selama menahan pose
      return s;
    },
  },
  lose: {
    count: 4, fps: 1.6, loop: true, f: (t) => {
      const b = 0.5 - 0.5 * Math.cos(TAU * t);
      return { p: { ...NOL, y: -2.2 - b * 0.9, condong: 13 + b * 2, angguk: 15 + b * 2, toleh: 3.5 * Math.sin(TAU * t - 0.6), geser: -0.7, pm: -1.5, wr: 5 * b, wl: 6 * b, hr: [1, 1, 3.2 + b * 0.4], hl: [-1, 1, 3.2 + b * 0.4], fr: [0, 0, -1], fl: [0, 0, 1.5] }, r: { mata: "sedih", mulut: 0, tr: 0, tl: 0 } };
    },
  },
  /** terlempar di udara: tangan dan kaki meronta. */
  lempar: {
    count: 8, fps: 15, loop: true, f: (t) => {
      const g = Math.sin(TAU * t), h = Math.cos(TAU * t);
      return { p: { ...NOL, condong: -9 + 3 * h, angguk: -9 + 4 * g, putar: 7 * g, miring: 3 * h, teleng: 4 * g, hr: [-10.5, 21 + 6 * h, 3 + 6 * g], hl: [10.5, 20 - 6 * g, 2 + 6 * h], fr: [-3, 6 + 4 * g, 8 * h], fl: [3, 6 - 4 * g, -8 * h], jr: 24, jl: 18 }, r: { mata: "sedih", mulut: 2, tr: 0, tl: 0 } };
    },
  },
  /** telentang tak bergerak; badannya diputar rebah oleh `Actor.guling`. */
  terkapar: { count: 4, fps: 1.4, loop: true, f: (t) => { const b = 0.5 - 0.5 * Math.cos(TAU * t); return { p: { ...NOL, condong: -4 + b, angguk: -6, hr: [-9, 15, -1 + b * 0.5], hl: [8, 7, 0], fr: [-2.5, 1.5, 1], fl: [3, 5.5, 4], jr: 22, jl: 16 }, r: { mata: "tutup", mulut: 1, tr: 0, tl: 0 } }; } },
  /** duduk di tanah, kaki selonjor, kepala masih berputar. */
  duduk: { count: 8, fps: 5, loop: true, f: (t) => { const g = Math.sin(TAU * t), h = Math.cos(TAU * t); return { p: { ...NOL, y: -21, condong: -5 + 1.5 * h, miring: 2.4 * g, teleng: 7 * g, toleh: 6 * h, angguk: 7 + 3 * h, hr: [-5, 4, -7], hl: [5, 4, -7], fr: [-2.6, 0.5, 18], fl: [2.6, 0.5, 15.5], jr: -14, jl: -8 }, r: { mata: "tutup", mulut: 0, tr: 0, tl: 0 } }; } },
  /** dari duduk: menumpu, jongkok, berdiri, lalu menggaruk kepala. */
  bangun: {
    count: 10, fps: 6, loop: false, f: kurva([
      { t: 0, y: -21, condong: 4, angguk: 8, hr: [-4, 3, -6], hl: [4, 3, -6], fr: [-2.6, 0.5, 16], fl: [2.6, 0.5, 13], mata: "tutup" },
      { t: 0.2, y: -16, condong: 26, angguk: 14, geser: 0.6, hr: [-3, 3, 9], hl: [3, 2, 8], fr: [-2, 0, 4], fl: [2, 0, -4], jr: 10, jl: 26, mata: "tutup" },
      { t: 0.42, y: -7, condong: 17, angguk: 10, hr: [-1, 6, 9], hl: [1, 5, 8], fr: [-1.4, 0, 2.5], fl: [1.4, 0, -2.5], jl: 12, mata: "tutup" },
      { t: 0.6, y: -1, condong: 2, angguk: 3, teleng: 4, hr: [-6, 24, 3], hl: [1, 2, 1], mata: "buka" },
      { t: 0.74, y: -1, condong: 1, angguk: 4, teleng: 7, toleh: -8, wr: 10, hr: [-4.5, 34, 1.5], hl: [1, 2, 1], mata: "buka", mulut: 1 },
      { t: 0.84, y: -1, condong: 1, angguk: 4, teleng: 6, toleh: 6, wr: -10, hr: [-3.5, 35, -0.5], hl: [1, 2, 1], mata: "buka" },
      { t: 1, y: -0.5, hr: [-1, 4, 2], hl: [0.5, 1, 1], mata: "buka" },
    ], false),
  },
};

/* ---------- rangka ---------- */
const M = () => new THREE.Matrix4(), v3 = (a: V3) => new THREE.Vector3(...a);
export const tulang = Array.from({ length: Object.keys(T).length }, M);
/** Sudut lipatan dalam derajat [kanan, kiri]. Pilin lengan kanan dalam radian. */
export const tekukan = { siku: [0, 0], lengan: [0, 0], lutut: [0, 0], paha: [0, 0], pilin: 0 };
const q = new THREE.Quaternion(), e = new THREE.Euler(), a1 = new THREE.Vector3(), a2 = new THREE.Vector3(), tmp = M();
/** putaran di sekitar titik p (ruang ikat), lalu pindah ke p2. */
const sekitar = (out: THREE.Matrix4, p: THREE.Vector3, rot: THREE.Quaternion, p2 = p) => out.compose(p2, rot, a1.set(1, 1, 1)).multiply(tmp.makeTranslation(-p.x, -p.y, -p.z));
/** letak sendi satu karakter, siap dipakai `rangka`. */
export type Sendi = Record<string, THREE.Vector3>;
export function siapkan(s: Cetakan["sendi"]): Sendi {
  const o: Sendi = {};
  for (const [k, titik] of Object.entries(s)) o[k] = v3(titik);
  // kiri dan kanan disamakan supaya gambar cermin cocok
  for (const n of ["bahu", "siku", "gelang", "pangkal", "lutut", "mata"]) { const r = o[n + "R"], l = o[n + "L"], x = (l.x - r.x) / 2; r.x = -x; l.x = x; }
  return o;
}
/** sendi tengah dua tulang berpanjang tetap. */
function tekuk(a: THREE.Vector3, t: THREE.Vector3, l1: number, l2: number, kutub: THREE.Vector3) {
  const d = t.clone().sub(a), D = Math.min(Math.max(d.length(), Math.abs(l1 - l2) + 3.5), (l1 + l2) * 0.9995), u = d.normalize();
  const x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), k = kutub.clone().addScaledVector(u, -kutub.dot(u)).normalize();
  return { tengah: a.clone().addScaledVector(u, x).addScaledVector(k, h), ujung: a.clone().addScaledVector(u, D) };
}
const euler = (x: number, y: number, z: number) => new THREE.Quaternion().setFromEuler(e.set(x * rad, y * rad, z * rad, "YXZ"));
/** arah siku kanan saat memegang benda di pinggang: ke luar, ke bawah, dan ke belakang. */
const SIKU_LUAR = new THREE.Vector3(-0.5, -0.56, -0.66).normalize();
// Saat mengangkat gagang, siku bergerak di depan beskap.
const SIKU_CABUT = new THREE.Vector3(-.65,-.85,.55).normalize();
// Saat memeriksa alat, siku tetap rendah dan di luar rusuk.
const SIKU_ALAT = new THREE.Vector3(-1.05,-1.1,-.25).normalize();
// Siku membuka ke luar, sehingga lengan bawah terlihat melintasi badan.
const SIKU_SALAM = new THREE.Vector3(-.85,-1,-.16).normalize();
const ARAH_SALAM = euler(0,0,104);
const ARAH_GAGANG = euler(90,0,0);
const ARAH_TAS = euler(-31,0,6);
const PUSAT_KEPALAN = new THREE.Vector3(0,-3.9,0);
/** arah siku kiri saat tangannya di belakang punggung. */
const SIKU_LIPAT = new THREE.Vector3(0.86, -0.4, -0.3).normalize();
/** Matriks anak selalu relatif terhadap induknya. Buku, ujung jari dan
 * normal permukaan berputar bersama, tanpa mengubah panjang ruas. */
export function tekukJari(b: THREE.Matrix4[], jari: BukuJari[], lentur: number) {
  const awal = b.length - jari.length;
  for (let i=0; i<jari.length; i++) {
    const { induk, pusat, sumbu, sudut, tunda } = jari[i];
    const k = Math.sign(lentur) * halus(tunda,1,Math.abs(lentur));
    sekitar(b[awal+i], pusat, q.setFromAxisAngle(sumbu, sudut*k), pusat).premultiply(b[induk]);
  }
}
/** isi `tulang` untuk satu pose. Hasilnya dipakai bersama: salin sebelum memanggil untuk tokoh lain. */
export function rangka(p: Pose, S: Sendi) {
  const naik = p.lompat, B = tulang;
  tekukan.pilin = p.pilin * rad * p.ambil;
  const pinggang = new THREE.Vector3(0, 33.5, -1), leher = new THREE.Vector3(0, 57.5, -1);
  const letak = pinggang.clone().add(new THREE.Vector3(p.geser, p.y + naik, 0));
  B[T.panggul].copy(sekitar(M(), pinggang, euler(p.condong * 0.25, p.pp, p.pm), letak));
  const dada = B[T.dada].copy(sekitar(M(), pinggang, euler(p.condong, p.putar, p.miring), letak));
  B[T.kepala].copy(dada).multiply(sekitar(M(), leher, euler(p.angguk - p.condong * 0.55, p.toleh, p.teleng), leher.clone().add(new THREE.Vector3(0, p.ky, 0))));
  for (const n of ["R", "L"] as const) {
    const sd = n === "R" ? -1 : 1, b = S["bahu" + n], s = S["siku" + n], g = S["gelang" + n], h = n === "R" ? p.hr : p.hl;
    const sasaran = g.clone().add(v3(h));
    // Saat bertumpu, hl menentukan letak tongkat di tanah dan tinggi angkat.
    // Hitung mundur dari pusat kepalan supaya napas tidak mengangkat pangkal.
    const tongkat = n === "L" && S.tongkat;
    if (tongkat) sasaran.set(h[0], tongkat.y + Math.max(0,h[1]), h[2] - 3.9).applyMatrix4(dada.clone().invert());
    // Ujung selempang mengikuti pinggul. Hitung posisi pergelangan di
    // ruang dada agar bahu dan siku boleh berputar saat berjalan.
    const tas = n === "R" && S.tas && p.pegang > 0 ? Math.min(1,p.pegang) : 0;
    if (tas) {
      const ujung = S.tas.clone().sub(PUSAT_KEPALAN.clone().applyQuaternion(ARAH_TAS));
      sasaran.lerp(ujung.applyMatrix4(B[T.panggul]).applyMatrix4(dada.clone().invert()),tas);
    }
    const beda = Math.hypot(...h), r = sasaran.clone().sub(b).normalize(), up = Math.max(0, r.y), fw = Math.max(0, r.z);
    // siku: ke belakang saat menggantung, ke bawah saat tangan maju, ke samping saat tangan terangkat
    const kutub = new THREE.Vector3(sd * (0.45 + 0.55 * up), -1.0 * fw - 0.1, -1 + 0.8 * up + 0.5 * fw).normalize(), ikat = s.clone().sub(b.clone().add(g).multiplyScalar(0.5)).normalize();
    kutub.lerp(ikat, 1 - halus(0.5, 5, beda)).normalize();
    if (n === "R" && p.pegang) kutub.lerp(SIKU_LUAR, p.pegang).normalize();
    if (n === "R" && p.tarik > 0) kutub.lerp(SIKU_CABUT, p.tarik).normalize();
    if (n === "R" && p.salam > 0) kutub.lerp(SIKU_SALAM, p.salam).normalize();
    if (n === "R" && p.ambil > 0) kutub.lerp(SIKU_ALAT, p.ambil).normalize();
    if (n === "L" && p.lipat) kutub.lerp(SIKU_LIPAT, p.lipat).normalize();
    const A = tekuk(b, sasaran, b.distanceTo(s), s.distanceTo(g), kutub), angkat = new THREE.Vector3(-sd * up * 1.2, up * 2.2, 0); // bahu ikut naik
    if (n === "R") {
      angkat.x -= p.bahuR * .65;
      angkat.y += p.bahuR;
      angkat.z += p.bahuR * 1.12;
    }
    const [ia, ib, ic] = n === "R" ? [T.atasR, T.bawahR, T.tanganR] : [T.atasL, T.bawahL, T.tanganL];
    B[ia].copy(dada).multiply(sekitar(M(), b, q.setFromUnitVectors(a2.copy(s).sub(b).normalize().clone(), A.tengah.clone().sub(b).normalize()).clone(), b.clone().add(angkat)));
    const sumbu = g.clone().sub(s).normalize();
    const rot = q.setFromUnitVectors(sumbu, A.ujung.clone().sub(A.tengah).normalize()).clone();
    const pergelangan = euler(n === "R" ? p.wr : p.wl, 0, n === "R" ? p.zr : p.zl);
    // Telapak menerima putaran penuh. Kulit lengan mengikuti bertahap
    // dari siku sampai pergelangan di piksel.ts.
    if (n === "R" && tekukan.pilin) pergelangan.premultiply(q.setFromAxisAngle(sumbu, tekukan.pilin));
    B[ib].copy(dada).multiply(sekitar(M(), s, rot, A.tengah.clone().add(angkat)));
    const salam = n === "R" && p.salam > 0;
    if (tongkat) {
      const ujung = A.ujung.clone().add(angkat).applyMatrix4(dada);
      sekitar(B[ic], g, euler(-90,0,0), ujung);
    } else if (tas) {
      const arah = new THREE.Quaternion().setFromRotationMatrix(dada).invert()
        .multiply(new THREE.Quaternion().setFromRotationMatrix(B[T.panggul])).multiply(ARAH_TAS);
      rot.multiply(pergelangan).slerp(arah,tas);
      B[ic].copy(dada).multiply(sekitar(M(),g,rot,A.ujung.clone().add(angkat)));
    } else if (salam || p.lentik > 0) {
      // Putar dari gelang agar tangan tetap menyatu dengan lengan.
      const arah = salam ? ARAH_SALAM : n === "R" ? euler(8,-12,163) : euler(-9,12,-32);
      rot.multiply(pergelangan).slerp(arah, salam ? p.salam : p.lentik);
      B[ic].copy(dada).multiply(sekitar(M(), g, rot, A.ujung.clone().add(angkat)));
    } else B[ic].copy(B[ib]).multiply(sekitar(M(), g, pergelangan));
    const i = n === "R" ? 0 : 1, sudut = (u: THREE.Vector3, v: THREE.Vector3, u0: THREE.Vector3, v0: THREE.Vector3) => (u.angleTo(v) - u0.angleTo(v0)) / rad;
    tekukan.siku[i] = sudut(A.tengah.clone().sub(b), A.ujung.clone().sub(A.tengah), s.clone().sub(b), g.clone().sub(s)); tekukan.lengan[i] = 180 - A.tengah.clone().sub(b).angleTo(a2.set(0, 1, 0)) / rad; // 0 = menggantung
    const pk = S["pangkal" + n], lt = S["lutut" + n], mk = S["mata" + n], f = n === "R" ? p.fr : p.fl, j = n === "R" ? p.jr : p.jl;
    const P0 = pk.clone().applyMatrix4(B[T.panggul]), tj = mk.clone().add(v3(f)).add(new THREE.Vector3(0, naik, 0));
    const kl = tekuk(P0, tj, pk.distanceTo(lt), lt.distanceTo(mk), new THREE.Vector3(sd * 0.12, 0, 1));
    const [ja, jb, jc] = n === "R" ? [T.pahaR, T.betisR, T.telapakR] : [T.pahaL, T.betisL, T.telapakL];
    // koreksi: berdiri diam harus persis gambar walau lutut ikat tidak lurus sempurna
    const nol = tekuk(pk, mk, pk.distanceTo(lt), lt.distanceTo(mk), new THREE.Vector3(sd * 0.12, 0, 1));
    B[ja].copy(sekitar(M(), pk, q.setFromUnitVectors(nol.tengah.clone().sub(pk).normalize(), kl.tengah.clone().sub(P0).normalize()).clone(), P0));
    B[jb].copy(sekitar(M(), mk, q.setFromUnitVectors(mk.clone().sub(nol.tengah).normalize(), kl.ujung.clone().sub(kl.tengah).normalize()).clone(), kl.ujung));
    B[jc].copy(sekitar(M(), mk, euler(j, 0, 0), kl.ujung));
    tekukan.lutut[i] = sudut(kl.tengah.clone().sub(P0), kl.ujung.clone().sub(kl.tengah), nol.tengah.clone().sub(pk), mk.clone().sub(nol.tengah)); tekukan.paha[i] = Math.atan2(kl.tengah.z - P0.z, P0.y - kl.tengah.y) / rad;
  }
  // Gagang melintang di telapak. Saat terangkat, baik posisi maupun
  // arah alat terkunci ke tangan, termasuk ketika badan menoleh.
  const alat = B[T.alat].copy(B[T.panggul]);
  if (S.tongkat) {
    const pusat = S.gelangL.clone().add(PUSAT_KEPALAN).applyMatrix4(B[T.tanganL]);
    sekitar(alat, S.tongkat, euler(p.wl, 0, p.zl), pusat);
  } else if (S.alat && p.ambil > 0) {
    const asal = S.alat.clone().applyMatrix4(alat);
    const tangan = S.gelangR.clone().add(new THREE.Vector3(0, -3.6, 0)).applyMatrix4(B[T.tanganR]);
    const arah = new THREE.Quaternion().setFromRotationMatrix(B[T.tanganR]).multiply(ARAH_GAGANG);
    sekitar(alat, S.alat, q.setFromRotationMatrix(alat).slerp(arah, p.ambil), asal.lerp(tangan, p.ambil));
  }
  if (p.tumbuh) {
    // Besarkan geometri sebelum rasterisasi. Kepala tetap memakai kisi asli
    // untuk cap mata dan mulut, posisinya mengikuti pangkal leher.
    const skala = 1 + p.tumbuh, besar = M().makeScale(skala, skala, skala);
    for (const m of B) {
      if (m === B[T.kepala]) m.setPosition(leher.clone().applyMatrix4(m).multiplyScalar(p.tumbuh).add(a2.setFromMatrixPosition(m)));
      else m.premultiply(besar);
    }
  }
  return B;
}
