/**
 * GERAK SITUS: klip khusus prolog. Mesin gerak (gerak.ts) tidak diubah; klip di sini hanya didaftarkan ke `KLIP` sebelum tokohnya dibuat.
 * Yang ditulis di pose kunci adalah letak kedua TELAPAK di ruang tokoh (piksel; x = kirinya, y dari tanah, z ke depan), bukan geseran lengan.
 * Lengannya dihitung balik, jadi telapak tetap di gagang walau badannya membungkuk, memutar, atau berlutut.
 */
import * as THREE from "three";
import { cetak, T, type V3 } from "./cetak";
import { KLIP, rangka, siapkan, type Klip, type Pose, type Sendi, type Tangan } from "./gerak";
import { damar } from "./karakter/damar";
import type { Karakter, Mata } from "./templat";

/** Damar yang sama persis, hanya bidang gambarnya lebih lebar supaya sekopnya muat. */
export const ARKEOLOG: Karakter = { ...damar, ruangSamping: 34 };

const V = THREE.Vector3, rad = Math.PI / 180, TAU = Math.PI * 2;
const ANGKA = ["y", "lompat", "condong", "putar", "miring", "geser", "pp", "pm", "wr", "wl", "angguk", "toleh", "teleng", "ky", "jr", "jl", "pegang", "lipat", "bentang", "bahuR", "zr", "zl", "sandang", "ambil", "pilin", "lentik", "salam", "tarik"] as const;
const VEK = ["hr", "hl", "fr", "fl"] as const, N = ANGKA.length;
/** pusat kepalan terhadap pergelangan, di ruang ikat. */
const TELAPAK = new V(0, -3.5, 0.4);

/** `R`, `L` = letak telapak kanan dan kiri. `s` = sekop dua tangan: [x, y, z gagang atas, sudut dari tegak ke depan, belok ke kiri, jarak kedua tangan]; mengisi R dan L sendiri. */
interface Kunci extends Partial<Pose> { t: number; R?: V3; L?: V3; s?: [number, number, number, number, number, number]; mata?: Mata; mulut?: 0 | 1 | 2; tr?: Tangan; tl?: Tangan }
const GANTUNG_R: V3 = [-11, 30, -1], GANTUNG_L: V3 = [11, 30, -1];
/** arah gagang ke bilah. */
export const arahSekop = (sudut: number, belok: number): V3 => { const a = sudut * rad, b = belok * rad; return [Math.sin(a) * Math.sin(b), -Math.cos(a), Math.sin(a) * Math.cos(b)]; };

const rata = (k: Kunci) => { let R = k.R ?? GANTUNG_R, L = k.L ?? GANTUNG_L; if (k.s) { const [x, y, z, a, b, j] = k.s, d = arahSekop(a, b); R = [x, y, z]; L = [x + d[0] * j, y + d[1] * j, z + d[2] * j]; } return [...ANGKA.map((n) => k[n] ?? 0), ...VEK.flatMap((n) => k[n] ?? [0, 0, 0]), ...R, ...L]; };

let sendi: Sendi | undefined;
const balik = new THREE.Matrix4(), tuju = new V(), kini = new V();
/** geser pergelangan sampai telapaknya tiba di `R` dan `L`. */
function jangkau(p: Pose, R: V3, L: V3) {
  const S = (sendi ??= siapkan(cetak(ARKEOLOG).sendi));
  for (let i = 0; i < 5; i++) {
    const B = rangka(p, S); balik.copy(B[T.dada]).invert();
    for (const n of ["R", "L"] as const) {
      kini.copy(S["gelang" + n]).add(TELAPAK).applyMatrix4(B[n === "R" ? T.tanganR : T.tanganL]).applyMatrix4(balik); tuju.set(...(n === "R" ? R : L)).applyMatrix4(balik).sub(kini).multiplyScalar(0.9);
      const h = n === "R" ? p.hr : p.hl; h[0] += tuju.x; h[1] += tuju.y; h[2] += tuju.z;
      // sasaran di luar jangkauan: jangan menjauh terus, cukup searah
      const b = S["bahu" + n], g = S["gelang" + n], d = new V(g.x + h[0] - b.x, g.y + h[1] - b.y, g.z + h[2] - b.z).clampLength(0, 19); h[0] = d.x + b.x - g.x; h[1] = d.y + b.y - g.y; h[2] = d.z + b.z - g.z;
    }
  }
}
/** lintasan mulus lewat semua pose kunci: diam sejenak di tiap puncak, tidak pernah kelewatan (Hermite monoton, sadar jarak waktu). */
function lintas(ks: Kunci[], loop: boolean) {
  const P = ks.map(rata), n = ks.length, W = ks.map((k) => k.t), M = P[0].length, di = (i: number) => (loop ? ((i % n) + n) % n : Math.min(n - 1, Math.max(0, i))), w = (i: number) => (loop ? W[di(i)] + Math.floor(i / n) : W[di(i)]);
  const G = P.map((_, i) => Array.from({ length: M }, (_, c) => {
    if (!loop && (i === 0 || i === n - 1)) return 0; const a = w(i) - w(i - 1), b = w(i + 1) - w(i), s0 = (P[i][c] - P[di(i - 1)][c]) / a, s1 = (P[di(i + 1)][c] - P[i][c]) / b;
    return s0 * s1 <= 0 ? 0 : (3 * (a + b)) / ((2 * b + a) / s0 + (b + 2 * a) / s1);
  }));
  return (t: number) => {
    let i = 0; while (i < n - 1 && W[i + 1] <= t) i++;
    const o = new Array<number>(M); if (!loop && i === n - 1) { for (let c = 0; c < M; c++) o[c] = P[i][c]; return { o, k: ks[i] }; }
    const j = di(i + 1), h = w(i + 1) - W[i], u = Math.min(1, Math.max(0, (t - W[i]) / h)), u2 = u * u, u3 = u2 * u;
    for (let c = 0; c < M; c++) o[c] = (2 * u3 - 3 * u2 + 1) * P[i][c] + (u3 - 2 * u2 + u) * h * G[i][c] + (3 * u2 - 2 * u3) * P[j][c] + (u3 - u2) * h * G[j][c];
    return { o, k: u > 0.5 ? ks[j] : ks[i] };
  };
}
/** `hidup` menambah goyangan kecil di atas pose kunci: napas, gemetar. `o` = larik angka menurut urutan ANGKA. */
function klip(dur: number, loop: boolean, ks: Kunci[], tambah?: (p: Pose, R: V3, L: V3, t: number, u: number) => void): Klip {
  const f = lintas(ks, loop), count = 24;
  return { count, fps: count / dur, loop, f: (t, u) => {
    const { o, k } = f(t), p = Object.fromEntries(ANGKA.map((n, i) => [n, o[i]])) as unknown as Pose; VEK.forEach((n, i) => { p[n] = [o[N + i * 3], o[N + i * 3 + 1], o[N + i * 3 + 2]]; });
    const R: V3 = [o[N + 12], o[N + 13], o[N + 14]], L: V3 = [o[N + 15], o[N + 16], o[N + 17]]; tambah?.(p, R, L, t, u); jangkau(p, R, L);
    return { p, r: { mata: k.mata ?? "buka", mulut: k.mulut ?? 0, tr: k.tr ?? 0, tl: k.tl ?? 0 } };
  } };
}

/* ---------- duduk di batang kayu ---------- */
/** pinggul setinggi batang kayu, lutut menekuk, telapak kaki rata di tanah. */
const DUDUK: Partial<Pose> = { y: -9.5, fr: [-1.8, 0, 10.5], fl: [2.0, 0, 9.5] };
const napasDuduk = (p: Pose, R: V3, L: V3, t: number, u: number) => { const b = Math.sin((TAU * u) / 3.6); p.condong += 0.7 * b; p.ky -= 0.25 * b; R[1] += 0.35 * b; L[1] += 0.35 * b; void t; };

/** saat-saat penting di dalam klip `gali` (detik): bilah masuk tanah, tanah terungkit, tanah terlempar. */
export const GALI = { dur: 2.0, tancap: 0.5, ungkit: 0.92, lempar: 1.34 };
const g = (s: number) => s / GALI.dur;
const KUDA: Partial<Pose> = { fr: [-3.4, 0, -5.5], fl: [3.2, 0, 6.5] };

/** sekop di pundak: satu tangan di gagang, bilahnya di belakang kepala. Arah gagang ke bilah di ruang dada. */
export const PUNDAK: V3 = [-0.1, 0.66, -0.74];
const PEGANG_PUNDAK: V3 = [-8.5, 43, 9.5];

Object.assign(KLIP, {
  /** duduk memeluk cangkir hangat, menyeruput sekali, lalu memandangi api. */
  dudukKayu: klip(6.4, true, [
    { t: 0, ...DUDUK, condong: 13, angguk: 5, R: [-2.7, 33, 13], L: [2.7, 33, 13], tr: 1, tl: 1 },
    { t: 0.14, ...DUDUK, condong: 12, angguk: 4, toleh: 3, R: [-2.7, 33.4, 13], L: [2.7, 33.4, 13], tr: 1, tl: 1 },
    { t: 0.27, ...DUDUK, condong: 6, angguk: -4, R: [-2.7, 42.6, 11.4], L: [2.7, 42.6, 11.4], mata: "tutup", tr: 1, tl: 1 },
    { t: 0.4, ...DUDUK, condong: 4, angguk: -8, R: [-2.7, 43.6, 10.8], L: [2.7, 43.6, 10.8], mata: "tutup", tr: 1, tl: 1 },
    { t: 0.52, ...DUDUK, condong: 11, angguk: 3, R: [-2.7, 34, 13], L: [2.7, 34, 13], mata: "tutup", tr: 1, tl: 1 },
    { t: 0.62, ...DUDUK, condong: 13, angguk: 6, teleng: -3, R: [-2.7, 32.6, 13], L: [2.7, 32.6, 13], mata: "senang", mulut: 0, tr: 1, tl: 1 },
    { t: 0.8, ...DUDUK, condong: 13.5, angguk: 6, teleng: -2, toleh: -4, R: [-2.7, 32.4, 13], L: [2.7, 32.4, 13], mata: "senang", tr: 1, tl: 1 },
  ], napasDuduk),
  /** sesuatu memanggil dari arah galian: kepala menoleh dulu, baru bahunya menyusul. */
  dudukLirik: klip(2.6, false, [
    { t: 0, ...DUDUK, condong: 13, angguk: 5, R: [-2.7, 33, 13], L: [2.7, 33, 13], tr: 1, tl: 1 },
    { t: 0.16, ...DUDUK, condong: 11, angguk: 1, toleh: -14, R: [-2.7, 33, 13], L: [2.7, 33, 13], tr: 1, tl: 1 },
    { t: 0.4, ...DUDUK, condong: 7, angguk: -3, toleh: -46, putar: -14, R: [-4.4, 33, 12.4], L: [1.2, 33, 13.4], tr: 1, tl: 1 },
    { t: 1, ...DUDUK, condong: 6, angguk: -4, toleh: -50, putar: -18, R: [-5, 33, 12.2], L: [0.6, 33, 13.4], tr: 1, tl: 1 },
  ], napasDuduk),
  /** cangkir ditaruh di batang kayu, badan condong, bertumpu, lalu berdiri dan tangan kanannya meraih gagang sekop. */
  bangkitKayu: klip(2.3, false, [
    { t: 0, ...DUDUK, condong: 7, angguk: 2, toleh: -20, R: [-3, 33, 13], L: [2.4, 33, 13], tr: 1, tl: 1 },
    { t: 0.17, ...DUDUK, condong: 12, angguk: 8, toleh: 24, miring: 7, putar: 10, R: [-5, 28, 12], L: [13, 24, 3], tr: 1, tl: 1 },
    { t: 0.27, ...DUDUK, condong: 13, angguk: 9, toleh: 20, miring: 7, putar: 9, R: [-6, 25, 12], L: [13.4, 23, 2.6], tr: 0, tl: 0 },
    { t: 0.45, y: -8, condong: 34, angguk: -6, R: [-6.5, 24, 14], L: [6.5, 24, 14], fr: [-1.8, 0, 6.5], fl: [2, 0, 5.5], tr: 0, tl: 0 },
    { t: 0.63, y: -1.5, condong: 9, angguk: 0, toleh: -18, R: [-12, 32, 5], L: [10, 30, 2], fr: [-1.8, 0, 4], fl: [2, 0, 3], tr: 0, tl: 0 },
    { t: 0.8, y: -0.8, condong: 3, angguk: 4, toleh: -30, putar: -6, R: [-16.5, 40.5, 6], L: [10.5, 30, 0], fr: [-1.8, 0, 3], fl: [2, 0, 2.4], tr: 0, tl: 0 },
    { t: 1, y: -0.6, condong: 2, angguk: 3, toleh: -26, putar: -5, R: [-16.5, 41, 5.6], L: [10.5, 30, 0], fr: [-1.8, 0, 3], fl: [2, 0, 2.4], tr: 1, tl: 0 },
  ]),
  /** berjalan ke galian dengan sekop di pundak. */
  panggul: { ...KLIP.jelajah, f: (t) => { const s = KLIP.jelajah.f(t, 0), c = Math.cos(TAU * t * 2 - 0.8), L = s.p.hl, q = { ...s.p, hr: [0, 0, 0] as V3 }, S = (sendi ??= siapkan(cetak(ARKEOLOG).sendi)), B = rangka(q, S), dada = new V(PEGANG_PUNDAK[0], PEGANG_PUNDAK[1] + 0.5 * c, PEGANG_PUNDAK[2]).applyMatrix4(B[T.dada]), kiri = S.gelangL.clone().add(TELAPAK).applyMatrix4(B[T.tanganL]); q.hl = [...L]; jangkau(q, dada.toArray() as V3, kiri.toArray() as V3); return { p: q, r: { ...s.r, tr: 1 } }; } },

  /* ---------- menggali ---------- */
  /** satu ayunan utuh: angkat, tancap dengan berat badan, ungkit dengan lutut, angkat, lempar ke samping, kembali. */
  gali: klip(GALI.dur, true, [
    { t: 0, ...KUDA, y: -4, condong: 24, putar: -8, pp: -4, angguk: 6, toleh: 6, s: [-6, 38, 11, 25, 42, 12], tr: 1, tl: 1 },
    { t: g(0.24), ...KUDA, y: -1.6, condong: 13, putar: -13, pp: -6, geser: -1.4, angguk: 9, toleh: 10, s: [-6.6, 45, 11, 21, 40, 12], jr: 6, mata: "tajam", tr: 1, tl: 1 },
    { t: g(GALI.tancap), ...KUDA, y: -6.5, condong: 37, putar: -4, pp: -2, geser: 1.2, angguk: 2, toleh: 5, s: [-5, 32, 14, 21, 38, 11], jr: 14, mata: "tajam", mulut: 1, tr: 1, tl: 1 },
    { t: g(0.66), ...KUDA, y: -7.4, condong: 40, putar: -3, geser: 1.8, angguk: 0, toleh: 4, s: [-5, 29.6, 14, 23, 38, 11], jr: 20, mata: "tutup", mulut: 1, tr: 1, tl: 1 },
    { t: g(GALI.ungkit), ...KUDA, y: -8.6, condong: 33, putar: -13, pp: -5, geser: -1.6, angguk: 6, toleh: 9, s: [-9, 27, 8, 46, 30, 12], mata: "tajam", tr: 1, tl: 1 },
    { t: g(1.12), ...KUDA, y: -4.4, condong: 22, putar: -4, pp: 0, geser: -0.6, angguk: 9, toleh: 6, s: [-8, 32, 10, 66, 34, 13], mata: "buka", tr: 1, tl: 1 },
    { t: g(GALI.lempar), ...KUDA, y: -2.6, condong: 12, putar: 30, pp: 15, geser: 1.6, pm: 2, angguk: 4, toleh: 12, s: [-1.5, 37, 13, 82, 48, 13], mata: "buka", mulut: 1, tr: 1, tl: 1 },
    { t: g(1.5), ...KUDA, y: -2.4, condong: 11, putar: 37, pp: 18, geser: 2, pm: 2.4, angguk: 3, toleh: 10, s: [0.5, 40, 12.5, 94, 54, 13], mata: "buka", tr: 1, tl: 1 },
    { t: g(1.76), ...KUDA, y: -3, condong: 18, putar: 12, pp: 6, geser: 0.6, angguk: 6, toleh: 6, s: [-4, 38.5, 12, 48, 46, 12.5], tr: 1, tl: 1 },
  ], (p, _R, _L, _t, u) => { p.ky -= 0.3 * Math.sin((TAU * u) / 1.4); }),
  /** bilah membentur batu: gagangnya memantul, kedua tangan bergetar, lalu ia mengintip ke dalam lubang. */
  bentur: klip(2.4, false, [
    { t: 0, ...KUDA, y: -1.6, condong: 13, putar: -13, pp: -6, geser: -1.4, angguk: 9, toleh: 10, s: [-6.6, 45, 11, 21, 40, 12], mata: "tajam", tr: 1, tl: 1 },
    { t: 0.09, ...KUDA, y: -6.5, condong: 36, putar: -4, pp: -2, geser: 1.2, angguk: 2, toleh: 5, s: [-5, 33, 14, 21, 38, 11], mata: "tajam", mulut: 1, tr: 1, tl: 1 },
    { t: 0.15, ...KUDA, y: -3.4, condong: 20, putar: -10, pp: -4, geser: -1.2, angguk: 0, toleh: 7, s: [-6.4, 40, 11, 20, 40, 11.5], mata: "buka", mulut: 2, tr: 1, tl: 1 },
    { t: 0.34, ...KUDA, y: -3, condong: 20, putar: -8, angguk: 8, toleh: 6, s: [-6.6, 39, 11, 21, 40, 11.5], mata: "buka", mulut: 1, tr: 1, tl: 1 },
    { t: 0.62, ...KUDA, y: -7, condong: 38, putar: -3, geser: 1, angguk: 6, toleh: 8, teleng: 5, s: [-7.4, 33, 12, 14, 40, 11], mata: "tajam", tr: 1, tl: 1 },
    { t: 1, ...KUDA, y: -7.4, condong: 40, putar: -3, geser: 1, angguk: 5, toleh: 10, teleng: 7, s: [-7.4, 32.4, 12, 14, 40, 11], mata: "tajam", tr: 1, tl: 1 },
  ], (p, R, L, t) => { const k = t > 0.09 && t < 0.4 ? Math.exp(-(t - 0.09) * 15) * Math.sin(t * 230) : 0; R[1] += 1.5 * k; L[1] += 1.3 * k; R[0] += 0.7 * k; p.condong += k; }),

  /* ---------- berlutut dan menyapu tanah ---------- */
  /** lutut kanan di tanah, tangan kiri bertumpu, kuas di tangan kanan menyapu ke dua arah. Tiap dua sapuan ia menepi sedikit. */
  sapu: klip(1.5, true, [
    { t: 0, y: -15, condong: 43, putar: -6, angguk: -2, toleh: 5, fr: [-2.6, 1, -10], fl: [3.6, 0, 9], jr: 50, R: [-8, 11.5, 22], L: [9.5, 14, 17], mata: "tajam", tr: 1, tl: 0 },
    { t: 0.22, y: -15.4, condong: 45, putar: 7, angguk: -1, toleh: -2, fr: [-2.6, 1, -10], fl: [3.6, 0, 9], jr: 50, R: [2.4, 10.4, 25], L: [9.6, 14, 17], mata: "tajam", tr: 1, tl: 0 },
    { t: 0.3, y: -15.2, condong: 44, putar: 8, angguk: -1, toleh: -3, fr: [-2.6, 1, -10], fl: [3.6, 0, 9], jr: 50, R: [3.4, 12, 24.6], L: [9.6, 14, 17], mata: "tajam", tr: 1, tl: 0 },
    { t: 0.52, y: -15, condong: 43, putar: -5, angguk: -2, toleh: 5, fr: [-2.6, 1, -10], fl: [3.6, 0, 9], jr: 50, R: [-7.4, 11, 23], L: [9.5, 14, 17], mata: "tajam", tr: 1, tl: 0 },
    { t: 0.74, y: -15.6, condong: 46, putar: 6, angguk: -2, toleh: -2, fr: [-2.6, 1, -10], fl: [3.6, 0, 9], jr: 50, R: [1.4, 10.2, 26], L: [9.6, 14, 17], mata: "tajam", tr: 1, tl: 0 },
    { t: 0.84, y: -15.2, condong: 44, putar: 5, angguk: -1, toleh: -1, fr: [-2.6, 1, -10], fl: [3.6, 0, 9], jr: 50, R: [1.2, 13, 24.4], L: [9.6, 14, 17], mata: "tajam", tr: 1, tl: 0 },
  ]),
  /** cahayanya menembus celah: ia berhenti menyapu, menarik tangan, dan menatap lebih dekat. */
  tengok: klip(2.2, false, [
    { t: 0, y: -15, condong: 43, putar: 2, angguk: -2, fr: [-2.6, 1, -10], fl: [3.6, 0, 9], jr: 50, R: [0, 11, 24], L: [9.5, 14, 17], mata: "tajam", tr: 1, tl: 0 },
    { t: 0.16, y: -14, condong: 30, putar: -6, angguk: 2, fr: [-2.6, 1, -10], fl: [3.6, 0, 9], jr: 50, R: [-8, 19, 15], L: [9, 17, 14], mata: "buka", mulut: 1, tr: 1, tl: 0 },
    { t: 0.55, y: -14.6, condong: 38, angguk: 0, toleh: 4, teleng: 5, fr: [-2.6, 1, -10], fl: [3.6, 0, 9], jr: 50, R: [-8, 17, 16], L: [9, 15, 16], mata: "buka", tr: 1, tl: 0 },
    { t: 1, y: -14.8, condong: 40, angguk: 0, toleh: 5, teleng: 6, fr: [-2.6, 1, -10], fl: [3.6, 0, 9], jr: 50, R: [-8, 16.6, 16], L: [9, 14.6, 16.4], mata: "buka", tr: 1, tl: 0 },
  ], (p, _R, _L, _t, u) => { p.condong += 0.6 * Math.sin((TAU * u) / 2.8); }),

  /* ---------- cahaya meledak keluar ---------- */
  /** terlempar ke belakang: tangan terbuka, kaki lepas dari tanah. */
  terhempas: klip(0.62, false, [
    { t: 0, y: -13, condong: 24, angguk: -2, fr: [-2.6, 1, -10], fl: [3.6, 0, 9], jr: 50, R: [-9, 24, 14], L: [9, 24, 14], mata: "buka", mulut: 2 },
    { t: 0.3, y: -3, condong: -17, angguk: 13, putar: 7, fr: [-3, 5, 8], fl: [3, 9, 15], jr: 24, jl: -10, R: [-18, 49, 13], L: [17, 52, 15], mata: "tutup", mulut: 2 },
    { t: 0.7, y: -4, condong: -8, angguk: 12, putar: 4, fr: [-3, 1, 3], fl: [3, 3, 12], jl: -16, R: [-17, 44, 13], L: [16, 40, 12], mata: "tutup", mulut: 2 },
    { t: 1, y: -10, condong: 24, angguk: 8, fr: [-4, 0, -8], fl: [3.6, 0, 7], jr: 14, R: [-9, 34, 16], L: [14, 27, 4], mata: "tutup", mulut: 1 },
  ]),
  /** menahan silau: lengan kanan melintang di depan mata, tangan kiri ke belakang menjaga imbang, badan melawan hembusan. */
  silau: klip(1.6, true, [
    { t: 0, y: -5.5, condong: 15, angguk: 11, putar: 14, pp: 6, fr: [-3.6, 0, -7], fl: [3.4, 0, 6.5], R: [2.4, 56.5, 15], L: [14, 27, -5], mata: "tutup", tr: 1, tl: 1 },
    { t: 0.5, y: -6.2, condong: 17, angguk: 12, putar: 15, pp: 6, geser: 0.4, fr: [-3.6, 0, -7], fl: [3.4, 0, 6.5], R: [2.8, 57.2, 14.6], L: [14.4, 28, -5.4], mata: "tutup", tr: 1, tl: 1 },
  ], (p, R, _L, _t, u) => { const k = Math.sin(u * 41) * 0.3 + Math.sin(u * 27 + 1) * 0.3; R[1] += k; p.condong += k * 0.7; p.geser += k * 0.4; }),
  /** cahayanya melunak: lengannya turun sedikit demi sedikit, matanya membuka, badannya lupa kuda-kudanya. */
  takjub: klip(3.0, false, [
    { t: 0, y: -5.5, condong: 15, angguk: 11, putar: 14, pp: 6, fr: [-3.6, 0, -7], fl: [3.4, 0, 6.5], R: [2.4, 56.5, 15], L: [14, 27, -5], mata: "tutup", tr: 1, tl: 1 },
    { t: 0.22, y: -4.6, condong: 10, angguk: 5, putar: 11, pp: 4, fr: [-3.6, 0, -7], fl: [3.4, 0, 6.5], R: [-1, 51, 16], L: [13, 27, -3], mata: "tutup", tr: 0, tl: 0 },
    { t: 0.5, y: -2.2, condong: 3, angguk: -7, putar: 4, fr: [-3, 0, -5], fl: [3, 0, 4.6], R: [-7, 41, 13], L: [12, 29, 0], mata: "buka", tr: 0, tl: 0 },
    { t: 0.8, y: -0.8, condong: -3, angguk: -13, fr: [-2.4, 0, -3.6], fl: [2.4, 0, 3.2], R: [-10.6, 32, 5], L: [11, 30, 1], mata: "buka", mulut: 1, tr: 0, tl: 0 },
    { t: 1, y: -0.8, condong: -3.4, angguk: -14, fr: [-2.4, 0, -3.6], fl: [2.4, 0, 3.2], R: [-10.8, 31, 4], L: [11, 30, 1], mata: "buka", mulut: 1, tr: 0, tl: 0 },
  ], (p, R, L, _t, u) => { const b = Math.sin((TAU * u) / 3.2); p.y -= 0.5 * (0.5 + 0.5 * b); p.condong += 0.5 * b; R[1] += 0.4 * b; L[1] += 0.4 * b; }),
  /** tangan kanannya terulur pelan ke arah kartu: ragu sejenak, lalu jarinya membuka. */
  raih: klip(2.8, false, [
    { t: 0, y: -0.8, condong: -3.4, angguk: -14, fr: [-2.4, 0, -3.6], fl: [2.4, 0, 3.2], R: [-10.8, 31, 4], L: [11, 30, 1], mata: "buka", mulut: 1 },
    { t: 0.3, y: -1, condong: 1, angguk: -13, putar: 6, pp: 2, fr: [-2.4, 0, -3.6], fl: [2.4, 0, 3.2], R: [-8, 43, 15], L: [11, 30, -1], mata: "buka" },
    { t: 0.45, y: -1.2, condong: 2, angguk: -13, putar: 8, pp: 3, fr: [-2.4, 0, -3.6], fl: [2.4, 0, 3.2], R: [-7, 45, 16], L: [11, 30, -2], mata: "buka", bentang: 0.3 },
    { t: 0.8, y: -1.6, condong: 8, angguk: -16, putar: 19, pp: 8, geser: 0.8, fr: [-2.4, 0, -3.6], fl: [2.4, 0, 3.2], R: [-4, 61, 23], L: [11.5, 29, -5], jr: 14, mata: "buka", mulut: 1, bentang: 1 },
    { t: 1, y: -1.6, condong: 9, angguk: -16, putar: 21, pp: 9, geser: 0.9, fr: [-2.4, 0, -3.6], fl: [2.4, 0, 3.2], R: [-3.6, 62.5, 23.6], L: [11.5, 29, -5.4], jr: 16, mata: "buka", mulut: 1, bentang: 1 },
  ], (p, R, _L, t, u) => { const k = t > 0.6 ? Math.sin(u * 23) * 0.22 + Math.sin(u * 3.1) * 0.35 : 0; R[1] += k; p.condong += 0.2 * k; }),
  /** ditarik ke pintu: badan rebah ke belakang melawan, tumit menyeret tanah, tangannya mencari pegangan. */
  terseret: klip(0.9, true, [
    { t: 0, y: -8.5, condong: -21, angguk: 17, putar: 8, pp: 5, fr: [-3.4, 0, 9], fl: [3.4, 0, 14], jr: -12, jl: -18, R: [-14, 47, 14], L: [15, 37, 10], mata: "tutup", mulut: 2 },
    { t: 0.34, y: -9.6, condong: -24, angguk: 19, putar: -5, pp: -3, geser: 1, fr: [-3.4, 1.5, 12], fl: [3.4, 0, 12.5], jr: -16, jl: -16, R: [-16, 38, 9], L: [13, 48, 14], mata: "tajam", mulut: 1 },
    { t: 0.67, y: -8.8, condong: -20, angguk: 16, putar: 3, pp: 2, geser: -0.8, fr: [-3.4, 0, 13.5], fl: [3.4, 1.5, 9.5], jr: -18, jl: -10, R: [-13, 45, 13], L: [16, 41, 8], mata: "tutup", mulut: 2 },
  ]),
} satisfies Record<string, Klip>);
