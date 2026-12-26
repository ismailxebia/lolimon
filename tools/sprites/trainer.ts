/**
 * TEMPLATE STANDAR TRAINER
 * ------------------------
 * Semua trainer memakai rangka, proporsi, wajah, garis tepi, tahap warna, ukuran frame,
 * dan daftar animasi yang SAMA. Karakter baru hanya mengisi `Look` (warna + kostum),
 * lihat trainers.ts. Aturannya:
 *   1. Kepala 36%, badan 37%, kaki 27% dari tinggi. Panjang tulang lengan & kaki tetap di semua pose (LIMB).
 *   2. Badan & kepala hanya bergerak dalam langkah 1 piksel utuh, jadi gambar tidak "berenang".
 *   3. Semua warna lewat dye(): 1 warna dasar -> 5 tahap, bayangan ke ungu, terang ke kuning.
 *   4. Frame 96x96, titik pijak (48,78), 8 arah, 48 frame per arah.
 */
import { Sculpt, euler, mix3, norm, sub, type Mat, type Paint, type RGB, type V3 } from "./sdf";
import type { Model } from "./models";

export const FRAME = { w: 96, h: 96, ox: 48, oy: 78 };
/** titik rangka (unit; 1 unit = 32 piksel). */
export const BONE = { hipX: 0.092, hipY: 0.49, waist: 0.54, chest: 0.82, shX: 0.19, shY: 1.0, neck: 1.08, head: 1.385 };
/** panjang tulang: TETAP di semua pose. Siku & lutut dihitung dari sini (lihat bend). */
export const LIMB = { upper: 0.215, fore: 0.215, thigh: 0.192, shin: 0.192, ankle: 0.115 };
/** 1 piksel layar secara vertikal pada pitch kamera 22 derajat. */
const PX = 1 / (32 * Math.cos((22 * Math.PI) / 180));
const TAU = Math.PI * 2;
const sides = [-1, 1] as const;

/* ---------- warna ---------- */
const toLin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toS = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
function oklch(h: string): V3 {
  const [r, g, b] = [1, 3, 5].map((i) => toLin(parseInt(h.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(A, B), Math.atan2(B, A)];
}
function rgbOf([L, C, H]: V3): RGB {
  const A = C * Math.cos(H), B = C * Math.sin(H);
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3, m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3, s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map((v) => Math.round(255 * Math.min(1, Math.max(0, toS(Math.max(0, v)))))) as RGB;
}
const turn = (h: number, to: number, d: number) => { const e = Math.atan2(Math.sin(to - h), Math.cos(to - h)); return h + Math.sign(e) * Math.min(Math.abs(e), d); };
/** satu warna dasar -> tahap bayangan standar + garis tepi senada. */
export function dye(base: string, o: Partial<Mat> & { step?: number } = {}): Mat {
  const [L, C, H] = oklch(base);
  const k = o.step ?? 1, cold = (300 * Math.PI) / 180, warm = (92 * Math.PI) / 180;
  const at = (dl: number, c: number, to: number, d: number): RGB => rgbOf([Math.max(0.13, L + dl * k), Math.max(C * c, dl < 0 ? 0.022 : 0), turn(H, to, d)]);
  const { step: _s, ...rest } = o;
  void _s;
  return {
    ramp: [at(-0.25, 0.95, cold, 0.42), at(-0.13, 1.03, cold, 0.24), rgbOf([L, C, H]), rgbOf([L, C, H]), at(0.09, 0.9, warm, 0.2)],
    outline: rgbOf([Math.max(0.17, L * 0.34), Math.min(0.06, C * 0.6 + 0.02), turn(H, cold, 0.5)]),
    ...rest,
  };
}
export const SKIN = {
  terang: dye("#f3bd93", { bias: 0.1, step: 0.8 }),
  sawo: dye("#dd9a68", { bias: 0.1, step: 0.85 }),
  gelap: dye("#a9683f", { bias: 0.1, step: 0.8 }),
};
export const GOLD = dye("#f0b63a", { spec: 0.4 });

/* ---------- pose ---------- */
export type Eye = "buka" | "tutup" | "tajam" | "senang" | "sedih";
export interface Pose {
  ph: number; // fase kain & rambut 0..1
  y: number; // badan, piksel utuh
  hy: number; // kepala terhadap badan, piksel utuh
  jump: number; // seluruh tubuh, piksel utuh
  lean: number; twist: number; tilt: number; nod: number; look: number;
  hl: V3; hr: V3; // tangan relatif bahu
  fl: V3; fr: V3; // telapak
  tl: number; tr: number; // jinjit (derajat)
  wind: number;
  eye: Eye;
  mouth: 0 | 1 | 2;
  grip: V3; // arah tongkat / alat di tangan kanan
}
/** ayunan lengan dari sudut sendi (derajat): bahu maju +, siku menekuk ke depan. Menghasilkan posisi tangan relatif bahu. */
export function swing(sd: 1 | -1, shoulder: number, elbow: number, out = 0.115): V3 {
  const a = (shoulder * Math.PI) / 180, b = ((shoulder + elbow) * Math.PI) / 180, c = Math.sqrt(Math.max(0, 1 - (out / (LIMB.upper + LIMB.fore)) ** 2));
  return [sd * out, -(LIMB.upper * Math.cos(a) + LIMB.fore * Math.cos(b)) * c, LIMB.upper * Math.sin(a) + LIMB.fore * Math.sin(b)];
}
const HANG = { hl: swing(1, -5, 16), hr: swing(-1, -5, 16) };
const REST: Pose = { ph: 0, y: 0, hy: 0, jump: 0, lean: 0, twist: 0, tilt: 0, nod: 0, look: 0, ...HANG, fl: [0.105, 0, 0.015], fr: [-0.105, 0, -0.005], tl: 0, tr: 0, wind: 0.25, eye: "buka", mouth: 0, grip: [0, 1, 0] };
const P = (p: Partial<Pose>): Pose => ({ ...REST, ...p });
const seq = (n: number, f: (i: number, t: number) => Partial<Pose>) => Array.from({ length: n }, (_, i) => P(f(i, i / n)));

/** napas 8 frame: badan turun 1 piksel, kepala menyusul 1 frame kemudian, tangan 2 frame kemudian. */
const breathe = (eye: Eye) => seq(8, (i, t) => {
  const b = [0, 0, -1, -1, -1, -1, 0, 0], h = [0, 0, 0, -1, -1, -1, -1, 0], a = [0, 0, 0, 0, -1, -1, -1, -1];
  const k = 3 * (a[i] - b[i]); // lengan mengayun halus, tidak pernah melar
  return { ph: t, y: b[i], hy: h[i] - b[i], hl: swing(1, -5 + k, 16 - k), hr: swing(-1, -5 + k, 16 - k), eye };
});
const STAND = { fl: [0.14, 0, 0.1] as V3, fr: [-0.14, 0, -0.1] as V3 };

export interface Clip { name: string; fps: number; loop: boolean; frames: Pose[] }
/** daftar animasi baku: nama, jumlah frame, dan tempo sama untuk semua trainer.
 *  Tangan ditulis sebagai posisi relatif bahu (unit); kalau lebih jauh dari panjang lengan, lengannya lurus ke arah itu. */
export const CLIPS: Clip[] = [
  { name: "idle", fps: 8, loop: true, frames: breathe("buka") },
  { name: "blink", fps: 8, loop: true, frames: breathe("tutup") },
  {
    // langkah baku: 0 tumit menapak, 1 turun, 2 lewat, 3 naik, lalu kaki sebelah. Lengan selalu berlawanan dengan kaki.
    name: "walk", fps: 11, loop: true,
    frames: seq(8, (i, t) => {
      const foot = (k: number): [V3, number] => {
        const q = (i + k) % 8;
        return [[0, [0, 0, 0, 0, 0, 0.05, 0.09, 0.05][q], [0.165, 0.1, 0, -0.09, -0.16, -0.1, 0.03, 0.14][q]], [-16, 0, 0, 6, 30, 38, 10, -10][q]];
      };
      const [l, tl] = foot(0), [r, tr] = foot(4);
      const sw = Math.cos((i / 8) * TAU); // +1 = kaki kiri di depan
      const arm = (sd: 1 | -1, k: number) => swing(sd, k * 30, 16 + Math.max(0, k) * 22, 0.1);
      return { ph: t, y: [-1, -1, 0, 0, -1, -1, 0, 0][i], twist: -sw * 8, look: sw * 6, lean: 3, wind: 0.55, tl, tr, fl: [0.09, l[1], l[2]], fr: [-0.09, r[1], r[2]], hl: arm(1, -sw), hr: arm(-1, sw) };
    }),
  },
  {
    name: "talk", fps: 7, loop: true,
    frames: seq(4, (i, t) => ({ ph: t, y: [0, 0, -1, -1][i], hy: [0, 0, 1, 0][i], nod: [0, -3, 0, 2][i], hr: [-0.06, -0.15 + [0, 0.03, 0.05, 0.02][i], 0.27], mouth: ([1, 0, 2, 0] as const)[i] })),
  },
  {
    name: "command", fps: 13, loop: false,
    frames: [
      P({ ph: 0.05, ...STAND, y: -1, twist: 14, lean: -2, hr: [-0.2, -0.24, -0.1], hl: [0.03, -0.24, 0.24], wind: 0.4, eye: "tajam" }),
      P({ ph: 0.2, ...STAND, y: -2, twist: 30, lean: -6, hr: [-0.2, 0.02, -0.16], hl: [0.02, -0.14, 0.34], wind: 0.7, eye: "tutup", grip: [0, 1, -0.4] }),
      P({ ph: 0.4, ...STAND, y: -1, twist: -8, lean: 5, hr: [-0.14, 0.1, 0.3], hl: [0.18, -0.28, 0.02], wind: 1.2, eye: "tajam", mouth: 2, grip: [0, 0.8, 0.8] }),
      P({ ph: 0.6, ...STAND, y: -2, twist: -26, lean: 10, hr: [0.04, 0.06, 0.5], hl: [0.17, -0.28, -0.2], wind: 1.4, eye: "tajam", mouth: 2, grip: [0, 0.3, 1] }),
      P({ ph: 0.8, ...STAND, y: -1, twist: -20, lean: 7, hr: [0.03, 0.06, 0.425], hl: [0.16, -0.31, -0.14], wind: 1.1, eye: "tajam", mouth: 2, grip: [0, 0.38, 1] }),
      P({ ph: 1, ...STAND, y: -1, twist: -20, lean: 6, hr: [0.03, 0.04, 0.42], hl: [0.16, -0.32, -0.12], wind: 0.8, eye: "tajam", mouth: 1, grip: [0, 0.38, 1] }),
    ],
  },
  { name: "brace", fps: 11, loop: true, frames: seq(4, (i, t) => ({ ph: t, ...STAND, y: -2, hy: [0, 0, -1, 0][i], lean: 8, nod: 5, hl: [-0.05, 0.1 + [0, 0.02, 0, -0.02][i], 0.3], hr: [0.02, -0.02, 0.33], wind: 1.35, eye: i % 4 === 1 ? "tutup" : "tajam", grip: [0.3, 1, 0.1] })) },
  {
    name: "win", fps: 9, loop: true,
    frames: seq(8, (i, t) => {
      const j = [0, 0, 2, 5, 6, 4, 0, 0][i], c = [-1, -3, 0, 0, 0, 0, -2, -1][i], up = [-0.06, -0.12, 0.28, 0.4, 0.42, 0.42, 0.36, 0.2][i];
      const fwd = [0.26, 0.2, 0.14, 0.05, 0.03, 0.03, 0.08, 0.2][i];
      return { ph: t, y: c, jump: j, hy: [0, 0, 0, 1, 0, 0, -1, 0][i], hr: [[-0.12, -0.12, -0.2, -0.22, -0.22, -0.22, -0.2, -0.16][i], up, fwd], hl: [[0.13, 0.13, 0.2, 0.26, 0.27, 0.25, 0.18, 0.14][i], [-0.27, -0.24, -0.26, -0.2, -0.18, -0.2, -0.27, -0.28][i], 0.12], fl: [0.12, j ? 0.05 : 0, j ? -0.05 : 0.02], tl: j ? 22 : 0, tr: j ? 14 : 0, wind: 0.7, eye: "senang", mouth: 2 };
    }),
  },
  { name: "lose", fps: 4, loop: true, frames: seq(4, (i, t) => ({ ph: t, y: [-2, -2, -3, -3][i], hy: [0, 0, 0, -1][i] + 0, lean: 13, nod: 15, hl: [0.05, -0.41, 0.06], hr: [-0.05, -0.41, 0.06], wind: 0.08, eye: "sedih" })) },
];

/* ---------- rangka ---------- */
export interface Joints { hip: V3; knee: V3; ankle: V3; sh: V3; elbow: V3; hand: V3; /** seberapa lurus: 1 = lurus penuh; >1 = target di luar jangkauan sebelum dijepit. */ arm: number; leg: number }
/** dua tulang dengan panjang tetap: cari sendi tengah yang menekuk ke arah `pole`; target terlalu jauh dijepit. */
export function bend(a: V3, target: V3, l1: number, l2: number, pole: V3): { mid: V3; end: V3; ext: number } {
  const d: V3 = [target[0] - a[0], target[1] - a[1], target[2] - a[2]], raw = Math.hypot(...d) || 1e-6;
  const u: V3 = [d[0] / raw, d[1] / raw, d[2] / raw], D = Math.min(Math.max(raw, Math.abs(l1 - l2) + 0.09), (l1 + l2) * 0.997);
  const x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), hgt = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const k = pole[0] * u[0] + pole[1] * u[1] + pole[2] * u[2];
  let q: V3 = [pole[0] - u[0] * k, pole[1] - u[1] * k, pole[2] - u[2] * k];
  const ql = Math.hypot(...q) || 1; q = [q[0] / ql, q[1] / ql, q[2] / ql];
  return { mid: [a[0] + u[0] * x + q[0] * hgt, a[1] + u[1] * x + q[1] * hgt, a[2] + u[2] * x + q[2] * hgt], end: [a[0] + u[0] * D, a[1] + u[1] * D, a[2] + u[2] * D], ext: raw / (l1 + l2) };
}
/** semua sendi satu pose, dalam ruang dunia. Dipakai untuk memahat dan untuk memeriksa gerakan. */
export function rig(p: Pose, B = 1): { l: Joints; r: Joints } {
  const s = new Sculpt(), y = p.y * PX;
  s.push([0, p.jump * PX, 0]);
  const one = (sd: 1 | -1): Joints => {
    /* kaki: telapak berputar di bola kaki (jinjit) atau tumit (menapak), lutut selalu menekuk ke depan */
    const f = sd > 0 ? p.fl : p.fr, a = ((sd > 0 ? p.tl : p.tr) * Math.PI) / 180;
    const pz = a > 0 ? 0.12 : -0.05, dy = LIMB.ankle, dz = -pz;
    const target = s.w([f[0] * (0.6 + 0.4 * B), f[1] + dy * Math.cos(a) - dz * Math.sin(a), f[2] - 0.015 + pz + dy * Math.sin(a) + dz * Math.cos(a)]);
    const hip = s.w([sd * BONE.hipX * B, BONE.hipY + y, 0]);
    const leg = bend(hip, target, LIMB.thigh, LIMB.shin, [sd * 0.12, 0, 1]);
    /* lengan: arah siku tergantung posisi tangan (menggantung: ke belakang, ke depan: ke bawah, terangkat: ke samping) */
    s.push([0, y, 0]).pivot([0, BONE.waist, 0], euler(p.lean, p.twist, 0));
    const h = sd > 0 ? p.hl : p.hr, n = Math.hypot(...h) || 1, up = Math.max(0, h[1] / n), fw = Math.max(0, h[2] / n);
    const sh: V3 = [sd * (BONE.shX * B - up * 0.02), BONE.shY + up * 0.03, 0];
    const pole: V3 = [sd * (0.55 + 0.45 * up), -0.95 * fw, -1 + 0.75 * up];
    const arm = bend(sh, [sh[0] + h[0] * (0.7 + 0.3 * B), sh[1] + h[1], sh[2] + h[2]], LIMB.upper, LIMB.fore, pole);
    const out = { hip, knee: leg.mid, ankle: leg.end, sh: s.w(sh), elbow: s.w(arm.mid), hand: s.w(arm.end), arm: arm.ext, leg: leg.ext };
    s.pop().pop();
    return out;
  };
  return { l: one(1), r: one(-1) };
}

/* ---------- kostum ---------- */
export interface Look {
  name: string;
  mats: Record<string, Mat>;
  /** 1 = standar. Hanya melebarkan badan & lengan; kepala dan tinggi tetap. */
  bulk?: number;
  legs: { kind: "celana" | "pendek" | "rok"; mat: string; paint?: Paint; shin?: string };
  shoe: { mat: string; sole?: string; boot?: boolean; sandal?: boolean };
  top: { mat: string; inner?: string; open?: number; hem?: string; paint?: Paint; /** bahu & dada atas terbuka */ bare?: boolean };
  sleeve: { mat: string; len: 0 | 1 | 2; cuff?: string; paint?: Paint }; // 0 tanpa, 1 pendek, 2 panjang
  wrist?: string; // gelang
  brow?: string;
  iris?: string;
  body?: (s: Sculpt, p: Pose) => void; // ruang badan
  head: (s: Sculpt, p: Pose) => void; // ruang kepala, asal = tengah kepala
  hand?: (s: Sculpt, hl: V3, hr: V3, p: Pose) => void; // ruang dunia
  /** kecil-kecilan khas karakter; jumlah frame & tempo tetap baku. */
  tweak?: (clip: string, p: Pose, i: number) => Partial<Pose>;
}

/** helai kain/rambut yang tertiup: rantai kapsul pipih. */
export function strand(s: Sculpt, a: V3, dir: V3, length: number, r: number, mat: string, p: Pose, o: { phase?: number; sway?: number; droop?: number; seg?: number; paint?: Paint } = {}) {
  const n = o.seg ?? 6, pts: V3[] = [];
  const lift = Math.min(1, p.wind), droop = (o.droop ?? 1) * (1 - lift * 0.72);
  let q = a;
  pts.push(q);
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const w = Math.sin(p.ph * TAU - t * 4.4 - (o.phase ?? 0)) * (o.sway ?? 0.09) * t * (0.35 + p.wind * 0.8);
    const d: V3 = [dir[0] + w * 1.2, dir[1] - droop * (0.35 + t), dir[2] - w * 0.5];
    const l = Math.hypot(...d) || 1;
    q = [q[0] + (d[0] / l) * (length / n), q[1] + (d[1] / l) * (length / n) + w * 0.3, q[2] + (d[2] / l) * (length / n)];
    pts.push(q);
  }
  for (let i = 0; i < n; i++) {
    const f = (t: number) => r * (0.72 + 0.4 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.8)) * (t > 0.86 ? 0.62 : 1);
    s.cap(pts[i], pts[i + 1], f(i / n), f((i + 1) / n), mat, o.paint);
  }
  return pts;
}
/** pita kain pipih yang berkibar: lebar tegak, lipatan terang-gelap, ujung bercabang. */
export function ribbon(s: Sculpt, a: V3, dir: V3, length: number, width: number, mat: string, p: Pose, o: { phase?: number; sway?: number; droop?: number } = {}) {
  const n = 9, lift = Math.min(1, p.wind), droop = (o.droop ?? 1) * (1 - lift * 0.8), ph = p.ph * TAU - (o.phase ?? 0);
  const pts: V3[] = [a];
  let q = a;
  for (let i = 1; i <= n; i++) {
    const t = i / n, amp = (o.sway ?? 1) * (0.25 + t) * (0.45 + p.wind * 0.75);
    const d: V3 = [dir[0] + Math.sin(ph - t * 5.2) * 0.75 * amp, dir[1] - droop * (0.5 + t * 0.8) + Math.sin(ph - t * 5.2 + 0.9) * 0.62 * amp, dir[2]];
    const l = Math.hypot(...d) || 1;
    q = [q[0] + (d[0] / l) * (length / n), q[1] + (d[1] / l) * (length / n), q[2] + (d[2] / l) * (length / n)];
    pts.push(q);
  }
  for (let i = 0; i < n; i++) {
    const t = i / n, w = width * (0.62 + 0.5 * Math.min(1, t * 1.6));
    const fold = Math.cos(ph - t * 5.2);
    const tone: Paint = () => ({ bias: fold * 0.2 - 0.02 });
    const [u, v] = [pts[i], pts[i + 1]];
    if (i < n - 2) for (const k of [-0.5, 0, 0.5]) s.cap([u[0], u[1] + k * w, u[2]], [v[0], v[1] + k * w, v[2]], w * 0.36, w * 0.36, mat, tone);
    else for (const k of [-0.62, 0.62]) s.cap([u[0], u[1] + k * w, u[2]], [v[0], v[1] + k * w * 1.15, v[2]], w * 0.33, w * (i === n - 1 ? 0.16 : 0.3), mat, tone);
  }
}
/** kilau rambut standar: pita terang bergerigi setinggi ubun-ubun. */
export const shine = (): Paint => (_l, _q, n) => {
  const k = Math.sin(Math.atan2(n[0], n[2]) * 9) * 0.06;
  return { bias: Math.abs(n[1] - 0.6 + k) < 0.09 ? 0.2 : -0.14 };
};
/** helai runcing: lancip lurus dari pangkal ke ujung (rambut, poni). */
export function spike(s: Sculpt, a: V3, b: V3, c: V3, r: number, mat: string, paint?: Paint) {
  const at = (t: number): V3 => mix3(mix3(a, b, t), mix3(b, c, t), t);
  const n = 4;
  for (let i = 0; i < n; i++) s.cap(at(i / n), at((i + 1) / n), Math.max(0.016, r * (1 - i / n) ** 0.85), Math.max(0.012, r * (1 - (i + 1) / n) ** 0.85), mat, paint);
}

const EYES: Record<Eye, { r: string[]; thin: string[] }> = {
  // kolom kiri = sisi luar untuk mata kanan karakter; dicerminkan otomatis
  buka: { r: ["kk", "wk", "wi"], thin: ["k", "k", "i"] },
  tajam: { r: ["ss", "kk", "wi"], thin: ["s", "k", "i"] },
  tutup: { r: ["..", "ss", "kk"], thin: [".", "s", "k"] },
  senang: { r: ["..", "kk", "k."], thin: [".", "k", "."] },
  sedih: { r: ["..", "ks", "wk"], thin: [".", "k", "i"] },
};
const flip = (r: string[]) => r.map((x) => [...x].reverse().join(""));
const hexOf = (c: RGB) => "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");

export function buildTrainer(L: Look, p: Pose): Sculpt {
  const s = new Sculpt();
  const B = L.bulk ?? 1, y = p.y * PX, J = p.jump * PX, R0 = rig(p, B);
  /* kaki: paha - lutut - betis - telapak, mengikuti rangka */
  for (const sd of sides) {
    const a = sd > 0 ? p.tl : p.tr, { hip, knee, ankle } = sd > 0 ? R0.l : R0.r;
    const shin = L.legs.kind === "celana" ? L.legs.mat : L.legs.shin ?? "skin";
    s.begin(0.04);
    if (L.legs.kind !== "rok") s.cap(hip, knee, 0.098 * B, 0.086 * B, L.legs.mat, L.legs.paint);
    if (L.legs.kind === "rok") s.cap(mix3(knee, ankle, 0.5), mix3(knee, ankle, 0.86), 0.06, 0.056, shin);
    else s.cap(knee, mix3(knee, ankle, 0.86), L.legs.kind === "celana" ? 0.086 : 0.07, L.legs.kind === "celana" ? 0.078 : 0.06, shin, shin === L.legs.mat ? L.legs.paint : undefined);
    if (L.legs.kind === "pendek") s.begin(0).cap(mix3(hip, knee, 0.86), knee, 0.096 * B, 0.1 * B, L.legs.mat, L.legs.paint);
    // sepatu: bentuk tapak baku, tumit di belakang mata kaki
    s.push(ankle, euler(a, 0, 0));
    s.begin(0.03);
    if (L.shoe.boot) s.cap([0, 0.055, -0.004], [0, -0.03, -0.004], 0.092, 0.084, L.shoe.mat);
    s.ell([0, -0.052, 0.048], [0.082, 0.062, 0.132], L.shoe.sandal ? "skin" : L.shoe.mat);
    s.begin(0).box([0, -0.098, 0.044], [0.084, 0.018, 0.132], 0.016, L.shoe.sole ?? L.shoe.mat);
    if (L.shoe.sandal) s.begin(0).cap([-0.052, -0.026, 0.06], [0.052, -0.026, 0.06], 0.032, 0.032, L.shoe.mat);
    s.pop();
  }
  /* badan: bahu landai, dada ke pinggang mengecil sedikit, ujung baju melebar */
  s.push([0, J, 0]).push([0, y, 0]).pivot([0, BONE.waist, 0], euler(p.lean, p.twist, 0));
  const hipY = BONE.hipY;
  if (L.legs.kind === "rok") {
    // rok ikut lebar langkah
    const st = Math.min(0.09, Math.abs(p.fl[2] - p.fr[2]) * 0.22);
    s.begin(0.05);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU, w = 1 + Math.sin(p.ph * TAU + i * 1.9) * 0.05 * (0.4 + p.wind);
      s.cap([Math.sin(a) * 0.095 * B, hipY + 0.04, Math.cos(a) * 0.065], [Math.sin(a) * 0.15 * B * w, 0.25, Math.cos(a) * (0.12 + st) * w - p.wind * 0.02], 0.095, 0.082, L.legs.mat, L.legs.paint);
    }
    // kain jatuh di atas lutut
    s.pop().pop().pop();
    for (const { hip, knee, ankle } of [R0.l, R0.r]) s.cap(mix3(hip, knee, 0.4), mix3(knee, ankle, 0.12), 0.1, 0.098, L.legs.mat, L.legs.paint);
    s.push([0, J, 0]).push([0, y, 0]).pivot([0, BONE.waist, 0], euler(p.lean, p.twist, 0));
  } else s.begin(0.05).ell([0, hipY + 0.015, 0], [0.178 * B, 0.09, 0.132 * B], L.legs.mat, undefined, L.legs.paint);
  const open = L.top.open ?? 0, top = L.top.paint;
  const chest: Paint | undefined = L.top.bare ? (l, q, n) => (l[1] > 0.045 ? { mat: "skin" } : top?.(l, q, n)) : top;
  // kemeja dalam: badan utuh yang sedikit lebih kecil, terlihat lewat bukaan depan
  if (L.top.inner) s.begin(0.05).box([0, 0.8, 0], [0.15 * B, 0.235, 0.118 * B], 0.1, L.top.inner, undefined, () => ({ bias: 0.2 }));
  s.begin(0.07);
  s.box([0, 0.86, 0], [0.172 * B, 0.17, 0.128 * B], 0.11, L.top.mat, undefined, chest);
  s.box([0, 0.665, 0], [0.186 * B, 0.13, 0.138 * B], 0.09, L.top.mat, undefined, top);
  s.cap([-0.135 * B, 0.968, -0.005], [0.135 * B, 0.968, -0.005], 0.085, 0.085, L.top.bare ? "skin" : L.top.mat, L.top.bare ? undefined : top);
  if (open) s.box([0, 0.78, 0.17 * B], [open, 0.34, 0.1 * B], 0.01, L.top.mat, undefined, undefined, true);
  if (L.top.hem) {
    s.begin(0).box([0, 0.563, 0], [0.192 * B, 0.028, 0.144 * B], 0.026, L.top.hem);
    if (open) s.box([0, 0.563, 0.17 * B], [open, 0.1, 0.1 * B], 0.01, L.top.hem, undefined, undefined, true);
  }
  s.begin(0.03).cap([0, 1.0, -0.005], [0, 1.17, 0.012], 0.078, 0.074, "skin");
  L.body?.(s, p);

  /* kepala: bentuk & letak wajah baku */
  s.push([0, BONE.head + p.hy * PX, 0], euler(p.nod, p.look, p.tilt));
  s.begin(0.05);
  const face: Paint = () => ({ mat: "wajah" });
  s.ell([0, 0.04, -0.012], [0.25, 0.236, 0.24], "skin", undefined, face); // tempurung & dahi
  s.ell([0, -0.06, 0.04], [0.214, 0.13, 0.196], "skin", undefined, face); // pipi
  s.ell([0, -0.135, 0.078], [0.166, 0.092, 0.142], "skin", undefined, face); // rahang
  s.ell([0, -0.184, 0.118], [0.092, 0.05, 0.084], "skin", undefined, face); // dagu
  s.ell([0, -0.085, 0.218], [0.026, 0.04, 0.03], "skin", undefined, face); // hidung
  s.begin(0.02); for (const sd of sides) s.ell([sd * 0.236, -0.055, -0.03], [0.034, 0.058, 0.046], "skin");
  L.head(s, p);
  const skin = L.mats.skin.ramp, brow = L.brow ?? hexOf(L.mats.hair.ramp[0]);
  const pal = { k: "#1d1426", w: "#fdf6ec", i: L.iris ?? "#3a4a7a", s: hexOf(skin[1]), b: brow, m: "#7c2f3a", r: "#d06a60", c: hexOf(skin[1]) };
  const e = EYES[p.eye];
  for (const sd of sides) {
    s.stamp({ at: [sd * 0.103, -0.03, 0.212], dir: [sd * 0.42, 0, 1], rows: sd < 0 ? e.r : flip(e.r), thin: e.thin, pal, minFacing: 0.3, center: true });
    const by = p.eye === "tajam" ? 0.05 : p.eye === "sedih" ? 0.08 : 0.07;
    s.stamp({ at: [sd * 0.106, by, 0.212], dir: [sd * 0.42, 0, 1], rows: p.eye === "tajam" ? (sd < 0 ? ["b..", ".bb"] : ["..b", "bb."]) : p.eye === "sedih" ? (sd < 0 ? [".bb", "b.."] : ["bb.", "..b"]) : ["bbb"], thin: ["bb"], pal, minFacing: 0.3, center: true });
  }
  s.stamp({ at: [0, -0.158, 0.205], dir: [0, 0, 1], rows: p.mouth === 2 ? ["mm", "rr"] : p.mouth === 1 ? ["mm"] : ["cc"], thin: p.mouth ? ["m"] : ["c"], pal, minFacing: 0.42, center: true });
  s.pop().pop().pop().pop();

  /* lengan: lengan atas - siku - lengan bawah - telapak, mengikuti rangka */
  const { len, mat, paint, cuff } = L.sleeve, under: Paint = (l, q, n) => { const o = paint?.(l, q, n); return o ?? undefined; };
  for (const sd of sides) {
    const { sh, elbow: el, hand: h } = sd > 0 ? R0.l : R0.r;
    s.begin(0.03);
    s.cap(sh, el, 0.08 * B, 0.074 * B, len > 0 ? mat : "skin", len > 0 ? under : undefined);
    s.cap(el, mix3(el, h, 0.74), (len === 2 ? 0.074 : 0.06) * B, (len === 2 ? 0.07 : 0.05) * B, len === 2 ? mat : "skin", len === 2 ? under : undefined);
    if (len === 1) s.begin(0).cap(mix3(sh, el, 0.6), el, 0.084 * B, 0.086 * B, mat, under);
    if (cuff) {
      const c = len === 2 ? mix3(el, h, 0.62) : mix3(sh, el, 0.86), c2 = len === 2 ? mix3(el, h, 0.76) : el;
      s.begin(0).cap(c, c2, 0.078 * B, 0.078 * B, cuff);
    }
    if (L.wrist) s.begin(0).cap(mix3(el, h, 0.6), mix3(el, h, 0.76), 0.062 * B, 0.06 * B, L.wrist);
    // telapak searah lengan bawah + jempol di sisi depan
    const f = norm(sub(h, el)), tip: V3 = [h[0] + f[0] * 0.028, h[1] + f[1] * 0.028, h[2] + f[2] * 0.028];
    s.begin(0.025).cap(mix3(el, h, 0.7), h, 0.05, 0.056, "skin").cap(h, tip, 0.064, 0.056, "skin");
  }
  L.hand?.(s, R0.l.hand, R0.r.hand, p);
  return s;
}

/** jadikan `Look` sebuah model siap bake dengan animasi & ukuran baku. */
export const trainer = (L: Look): Model => ({
  name: L.name, ...FRAME, edge: 0.018, mats: { ...L.mats, ...Object.fromEntries([L.shoe.mat, L.shoe.sole, L.top.hem].filter((m) => m && m !== L.top.mat && m !== "skin").map((m) => [m!, { ...L.mats[m!], edge: 0.07 }])), hair: { ...L.mats.hair, edge: 0.05, tips: true }, wajah: { ...L.mats.skin, ramp: [L.mats.skin.ramp[1], ...L.mats.skin.ramp.slice(1)], bias: 0.3 } },
  anims: CLIPS.map((c) => ({ ...c, frames: c.frames.map((f, i) => ({ ...f, ...L.tweak?.(c.name === "blink" ? "idle" : c.name, f, i) })) })),
  build: (p: Pose) => buildTrainer(L, p),
});
