import { Sculpt, euler, ramp, hex, noise3, lerp, clamp, mix3, rng, type Mat, type V3, type Paint } from "./sdf";
import { TRAINERS } from "./trainers";
import { merakara } from "./merakara";
import { layangga } from "./layangga";
import { sarpana } from "./sarpana";

export interface Model {
  name: string;
  w: number;
  h: number;
  ox: number;
  oy: number;
  mats: Record<string, Mat>;
  anims: { name: string; fps: number; loop: boolean; frames: any[] }[];
  build: (pose: any) => Sculpt;
  dirs?: number;
  ppu?: number; // rapat piksel dalam satuan arena untuk detail tokoh kecil
  pitch?: number;
  edge?: number; // peka garis antar bagian
  besar?: number; // perbesaran tubuh; rapat pikselnya tetap sama
  lebar?: Record<string, { w: number; z: number }>; // baris tambahan untuk klip yang menjangkau jauh ke depan
}
const TAU = Math.PI * 2;
const sides = [-1, 1] as const;

/* ------------------------------------------------------------------ */
/* SINGABARA: anak singa bara bertopeng emas-merah, surai lidah api     */
/* ------------------------------------------------------------------ */
interface LionPose {
  ph: number; by: number; bz: number; pitch: number; hp: number; hy: number; jaw: number;
  fl: [number, number]; fr: [number, number]; bl: [number, number]; br: [number, number];
  tail: number; flame: number; lift: number; roll: number; dead: number;
}
const lion0: LionPose = { ph: 0, by: 0, bz: 0, pitch: 0, hp: 0, hy: 0, jaw: 0.12, fl: [0, 0], fr: [0, 0], bl: [0, 0], br: [0, 0], tail: 0, flame: 1, lift: 0, roll: 0, dead: 0 };
const L = (p: Partial<LionPose>): LionPose => ({ ...lion0, ...p });

const lionMats: Record<string, Mat> = {
  fur: { ramp: ramp("#5b3a4a", "#94686a", "#cfa88c", "#f0dcb8", "#fff7e0") },
  sock: { ramp: ramp("#3a0f22", "#6d1a2a", "#a62a2c", "#d84a33", "#f47a4a") },
  mask: { ramp: ramp("#4a0d20", "#87152a", "#c0262c", "#e8483a", "#ff8a5c"), spec: 0.35 },
  gold: { ramp: ramp("#5a2c12", "#9c5a18", "#dc9a26", "#ffd24a", "#fff3a8"), spec: 0.6 },
  ivory: { ramp: ramp("#6e5560", "#b79a8e", "#eadcc0", "#fffbea") },
  eye: { ramp: ramp("#ffb52e", "#ffd95a", "#fff6c0"), emissive: 0.9, bias: 0.4 },
  pupil: { ramp: ramp("#160a14", "#160a14") },
  mouth: { ramp: ramp("#2a0612", "#5a0f1c", "#ff7a2a"), emissive: 0.25 },
  gem: { ramp: ramp("#0c6a78", "#22c4c0", "#a8fff0"), emissive: 0.8, bias: 0.2 },
  flame: { ramp: ramp("#a81d1c", "#e2401c", "#ff7a1c", "#ffb42e", "#ffe46a", "#fffbd0"), emissive: 1, flame: true, outline: hex("#6e1220") },
  crack: { ramp: ramp("#ff6a1c", "#ffa030", "#ffd866"), emissive: 1, bias: 0.25 },
};

function buildLion(p: LionPose): Sculpt {
  const s = new Sculpt();
  const by = p.by - p.dead * 0.62 + p.lift;
  const body = euler(p.pitch, 0, p.roll);
  const piv: V3 = [0, 0.95, -0.35];
  const inBody = () => s.push([0, by, p.bz]).pivot(piv, body);
  const out = () => s.pop().pop();

  // corak bara di punggung & paha
  const stripes: Paint = (_l, q, n) => {
    const v = Math.sin(q[2] * 11 + noise3(q[0] * 5, q[1] * 5, q[2] * 5) * 4.2 + Math.abs(q[0]) * 3);
    if (n[1] > -0.1 && v > 0.93 && q[2] < 0.35) return { mat: "crack" };
    return { bias: (noise3(q[0] * 9, q[1] * 9, q[2] * 9) - 0.5) * 0.16 };
  };

  inBody();
  // badan
  s.begin(0.26);
  s.ell([0, 1.0, 0.4], [0.45, 0.47, 0.46], "fur", undefined, stripes);
  s.ell([0, 0.98, -0.08], [0.38, 0.38, 0.5], "fur", undefined, stripes);
  s.ell([0, 1.0, -0.55], [0.4, 0.41, 0.42], "fur", undefined, stripes);
  // jumbai bulu perut & dada
  s.begin(0.05);
  for (const sd of sides)
    for (let i = 0; i < 5; i++) {
      const z = 0.35 - i * 0.22;
      s.tongue([sd * 0.3, 0.82, z], [sd * 0.4, 0.66, z - 0.04], [sd * 0.33, 0.48, z - 0.14], 0.1, "fur", 3);
    }
  // ekor
  const tw = p.tail;
  const T0: V3 = [0, 1.12, -0.88], T1: V3 = [0.12 * tw, 1.0, -1.32], T2: V3 = [0.34 * tw, 1.55, -1.42];
  s.begin(0.08);
  s.tongue(T0, T1, T2, 0.12, "fur", 5, 0.085);
  s.begin(0);
  s.ell(T2, [0.13, 0.07, 0.13], "gold", euler(-12, 0, -10 * tw));
  s.begin(0.07);
  for (let i = 0; i < 7; i++) {
    const a = (i / 6) * TAU;
    const r = i === 6 ? 0 : 0.13;
    const fk = 0.8 + 0.25 * Math.sin(p.ph * TAU + i * 2.1);
    const b: V3 = [T2[0] + Math.cos(a) * r, T2[1] + 0.07, T2[2] + Math.sin(a) * r];
    const hgt = (i === 6 ? 0.78 : 0.5) * fk * p.flame;
    s.tongue(b, [b[0] + Math.cos(a) * r * 1.3, b[1] + hgt * 0.5, b[2] + Math.sin(a) * r * 1.3], [T2[0] + Math.sin(p.ph * TAU + i) * 0.09, b[1] + hgt, T2[2] - 0.08], i === 6 ? 0.15 : 0.1, "flame", 4);
  }
  out();

  // kaki: telapak di ruang dunia, bahu ikut badan
  const joint = (v: V3): V3 => {
    s.push([0, by, p.bz]).pivot(piv, body);
    const r = s.w(v);
    s.pop().pop();
    return r;
  };
  const leg = (sd: number, front: boolean, off: [number, number]) => {
    const hipP = joint(front ? [sd * 0.29, 0.98, 0.46] : [sd * 0.27, 0.98, -0.52]);
    const spread = p.dead * 0.25;
    const foot: V3 = front ? [sd * (0.33 + spread), 0.12 + off[0] + p.lift, 0.6 + off[1] + p.bz + p.dead * 0.3] : [sd * (0.34 + spread), 0.12 + off[0] + p.lift, -0.62 + off[1] + p.bz + p.dead * 0.15];
    const mid = mix3(hipP, foot, 0.52);
    const knee: V3 = front ? [mid[0] + sd * 0.03, mid[1], mid[2] - 0.07] : [mid[0] + sd * 0.05, mid[1] + 0.03, mid[2] + 0.2];
    s.begin(0.13);
    s.cap(hipP, knee, front ? 0.235 : 0.29, front ? 0.155 : 0.17, "fur", (l, q, n) => (l[0] > 0.72 ? { mat: "sock" } : stripes(l, q, n)));
    if (front) s.cap(knee, [foot[0], foot[1] + 0.1, foot[2]], 0.155, 0.13, "sock");
    else {
      const hock: V3 = [foot[0], foot[1] + 0.24, foot[2] - 0.14];
      s.cap(knee, hock, 0.16, 0.1, "sock");
      s.cap(hock, [foot[0], foot[1] + 0.06, foot[2]], 0.1, 0.12, "sock");
    }
    s.ell([foot[0], foot[1], foot[2] + 0.09], [0.185, 0.125, 0.24], "sock");
    s.begin(0);
    s.ell([foot[0], foot[1] + 0.17, foot[2] + (front ? 0 : -0.06)], [0.175, 0.055, 0.175], "gold");
    s.begin(0.02);
    for (const c of [-0.1, 0, 0.1]) s.cap([foot[0] + c, foot[1] - 0.03, foot[2] + 0.28], [foot[0] + c * 1.1, foot[1] - 0.09, foot[2] + 0.38], 0.042, 0.012, "ivory");
  };
  leg(-1, true, p.fr);
  leg(1, true, p.fl);
  leg(-1, false, p.br);
  leg(1, false, p.bl);

  // kepala
  inBody();
  s.pivot([0, 1.2, 0.55], euler(p.hp, p.hy, 0));
  const H: V3 = [0, 1.5, 0.92];
  // surai api (tiga lapis cincin)
  s.begin(0.09);
  const ring = (n: number, r0: number, ln: number, z: number, back: number, r: number, off: number) => {
    for (let i = 0; i < n; i++) {
      const a = ((i + off) / n) * TAU;
      const cx = Math.cos(a), sy = Math.sin(a);
      const fk = 1 + 0.24 * Math.sin(p.ph * TAU + i * 2.3 + off * 5) + 0.1 * Math.sin(p.ph * TAU * 2 + i * 1.1);
      const l = ln * fk * p.flame * (0.82 + 0.38 * Math.max(0, sy));
      const b: V3 = [cx * r0, H[1] - 0.06 + sy * r0, z];
      s.tongue(b, [b[0] + cx * l * 0.62, b[1] + sy * l * 0.55, z - back * 0.35], [b[0] + cx * l * 0.8, b[1] + sy * l * 0.72 + l * 0.42, z - back], r, "flame", 4);
    }
  };
  ring(11, 0.33, 0.6, 0.78, 0.22, 0.15, 0);
  ring(10, 0.3, 0.68, 0.62, 0.5, 0.17, 0.5);
  ring(8, 0.22, 0.62, 0.5, 0.72, 0.18, 0.25);
  s.ell([0, H[1] - 0.06, 0.62], [0.38, 0.38, 0.26], "flame");

  // topeng
  s.begin(0.1);
  s.ell(H, [0.35, 0.33, 0.33], "mask");
  s.ell([0, 1.42, 1.2], [0.22, 0.15, 0.2], "mask");
  s.ell([-0.2, 1.4, 1.1], [0.14, 0.12, 0.14], "mask");
  s.ell([0.2, 1.4, 1.1], [0.14, 0.12, 0.14], "mask");
  // rahang
  const jw = p.jaw;
  s.begin(0.05);
  s.pivot([0, 1.36, 0.98], euler(jw * 46, 0, 0));
  s.ell([0, 1.24, 1.13], [0.2, 0.09, 0.22], "mask");
  s.ell([0, 1.3, 1.12], [0.15, 0.05, 0.17], "mouth");
  s.begin(0);
  for (const sd of sides) s.cap([sd * 0.13, 1.28, 1.25], [sd * 0.15, 1.41, 1.29], 0.036, 0.01, "ivory");
  // jenggot
  s.begin(0.05);
  for (const x of [-0.09, 0, 0.09]) s.tongue([x, 1.19, 1.18], [x, 1.08, 1.24], [x * 0.6, 0.98 + Math.abs(x) * 0.6, 1.2], 0.07, "fur", 3);
  s.pop();
  // mulut dalam & taring
  s.begin(0);
  s.ell([0, 1.33, 1.1], [0.17, 0.06, 0.19], "mouth");
  for (const sd of sides) s.cap([sd * 0.15, 1.36, 1.3], [sd * 0.17, 1.2, 1.34], 0.045, 0.012, "ivory");
  // hidung
  s.begin(0.02);
  s.ell([0, 1.5, 1.38], [0.09, 0.06, 0.06], "gold");
  // mata melotot
  s.begin(0);
  for (const sd of sides) {
    s.ell([sd * 0.17, 1.585, 1.18], [0.125, 0.12, 0.11], "eye", euler(0, sd * 22, 0), (l) => (Math.hypot(l[0] + sd * 0.12, l[1] + 0.12) < 0.44 && l[2] > 0 ? { mat: "pupil" } : undefined));
  }
  // alis emas
  s.begin(0.02);
  for (const sd of sides) s.cap([sd * 0.05, 1.685, 1.27], [sd * 0.34, 1.82, 1.1], 0.05, 0.035, "gold");
  // telinga
  for (const sd of sides) {
    s.begin(0.02);
    s.ell([sd * 0.42, 1.66, 0.88], [0.17, 0.11, 0.05], "gold", euler(0, sd * -22, sd * 34));
    s.ell([sd * 0.41, 1.65, 0.92], [0.1, 0.06, 0.04], "mask", euler(0, sd * -22, sd * 34));
  }
  // mahkota
  s.begin(0.025);
  s.ell([0, 1.8, 0.98], [0.3, 0.065, 0.24], "gold", euler(-14, 0, 0));
  for (const i of [-1, 0, 1]) {
    const hgt = i ? 0.25 : 0.42;
    s.begin(0.02).cap([i * 0.19, 1.86, 1.1 - Math.abs(i) * 0.07], [i * 0.27, 1.9 + hgt, 1.0 - Math.abs(i) * 0.08], 0.105, 0.025, "gold");
  }
  s.begin(0);
  s.ell([0, 1.92, 1.2], [0.075, 0.09, 0.05], "gem");
  s.pop();
  out();
  return s;
}

const loop = <T,>(n: number, f: (t: number, i: number) => T) => Array.from({ length: n }, (_, i) => f(i / n, i));

const lionAnims = [
  {
    name: "idle", fps: 9, loop: true,
    frames: loop(8, (t) => L({ ph: t, by: Math.sin(t * TAU) * 0.028, hp: Math.sin(t * TAU + 0.7) * 2.5, tail: Math.sin(t * TAU), jaw: 0.12 + 0.05 * Math.sin(t * TAU) })),
  },
  {
    name: "run", fps: 16, loop: true,
    frames: loop(6, (t) => {
      const a = t * TAU;
      const st = Math.cos(a);
      const ft = (o: number): [number, number] => [Math.max(0, Math.sin(a + o)) * 0.34, Math.cos(a + o) * 0.42];
      return L({ ph: t, pitch: Math.sin(a) * 9 + 2, by: 0.06 + Math.sin(a * 1 + 1) * 0.09, fl: ft(0), fr: ft(0.5), bl: ft(Math.PI), br: ft(Math.PI + 0.5), hp: -Math.sin(a) * 6 + 4, tail: st * 0.4, flame: 1.15, jaw: 0.35 });
    }),
  },
  {
    name: "windup", fps: 10, loop: false,
    frames: [
      L({ ph: 0.1, by: -0.12, bz: -0.08, pitch: 8, hp: 4, jaw: 0.05, tail: -0.6 }),
      L({ ph: 0.35, by: -0.27, bz: -0.2, pitch: 13, hp: 2, jaw: 0.0, tail: -1.2, flame: 1.15, fl: [0, 0.1], fr: [0, 0.1] }),
      L({ ph: 0.6, by: -0.31, bz: -0.25, pitch: 14, hp: 0, jaw: 0.1, tail: -1.4, flame: 1.32, fl: [0, 0.12], fr: [0, 0.12] }),
    ],
  },
  {
    name: "strike", fps: 14, loop: false,
    frames: [
      L({ ph: 0.2, lift: 0.1, pitch: -34, hp: 12, jaw: 0.7, fr: [0.95, 0.25], fl: [0.6, 0.35], bl: [-0.1, 0.0], br: [-0.1, -0.1], flame: 1.25, tail: 0.8 }),
      L({ ph: 0.45, lift: 0.05, bz: 0.15, pitch: -14, hp: 4, jaw: 1, fr: [0.62, 0.75], fl: [0.35, 0.3], bl: [-0.05, -0.2], br: [-0.05, -0.28], flame: 1.45, tail: 1.2 }),
      L({ ph: 0.7, bz: 0.2, pitch: 14, by: -0.1, hp: -4, jaw: 0.75, fr: [0.02, 0.42], fl: [0, 0.2], bl: [0.05, -0.2], br: [0.1, -0.3], flame: 1.2, tail: 0.6 }),
    ],
  },
  {
    name: "roar", fps: 11, loop: true,
    frames: loop(4, (t) => L({ ph: t, by: 0.04 + Math.sin(t * TAU) * 0.015, pitch: -9, hp: -15 + Math.sin(t * TAU) * 2, jaw: 1.1, flame: 1.5 + Math.sin(t * TAU) * 0.08, tail: Math.sin(t * TAU) * 1.2, fl: [0, 0.08], fr: [0, 0.08] })),
  },
  {
    name: "breath", fps: 12, loop: true,
    frames: loop(4, (t) => L({ ph: t, by: -0.1, bz: 0.06, pitch: 5, hp: 0 + Math.sin(t * TAU) * 1.5, jaw: 1, flame: 1.35, tail: 0.5 + Math.sin(t * TAU) * 0.4, fl: [0, 0.16], fr: [0, 0.2] })),
  },
  {
    name: "leap", fps: 10, loop: true,
    frames: loop(3, (t) => L({ ph: t, lift: 0.1, pitch: -22, hp: -8, jaw: 0.9, fl: [0.2, 0.35], fr: [0.3, 0.45], bl: [-0.05, -0.35], br: [-0.1, -0.45], flame: 1.7, tail: 0.3 })),
  },
  {
    name: "hurt", fps: 10, loop: false,
    frames: [
      L({ ph: 0.2, by: -0.06, bz: -0.18, pitch: -11, hp: -18, hy: 22, jaw: 0.8, roll: 8, flame: 0.7, fr: [0.15, 0.0], tail: -1 }),
      L({ ph: 0.6, by: -0.14, bz: -0.14, pitch: 4, hp: 14, hy: 12, jaw: 0.35, roll: 4, flame: 0.62, tail: -0.6 }),
    ],
  },
  {
    name: "faint", fps: 5, loop: false,
    frames: [
      L({ ph: 0.1, by: -0.1, pitch: 9, hp: 22, jaw: 0.4, flame: 0.6, tail: -0.5, dead: 0.25 }),
      L({ ph: 0.4, pitch: 7, hp: 28, jaw: 0.2, flame: 0.42, tail: -0.9, dead: 0.7, roll: 5 }),
      L({ ph: 0.7, pitch: 5, hp: 30, jaw: 0.1, flame: 0.25, tail: -1.2, dead: 1, roll: 7 }),
    ],
  },
];

export const singabara: Model = { name: "singabara", w: 176, h: 160, ox: 88, oy: 124, mats: lionMats, anims: lionAnims, build: buildLion };

/* ------------------------------------------------------------------ */
/* BADAWATU: badak batu penjaga candi, stupa retak tumbuh di punggung   */
/* ------------------------------------------------------------------ */
interface RhinoPose {
  ph: number; by: number; bz: number; pitch: number; yaw: number; hp: number; hy: number; jaw: number;
  al: V3; ar: V3; ll: [number, number]; lr: [number, number]; glow: number; dead: number; lift: number;
}
const rhino0: RhinoPose = { ph: 0, by: 0, bz: 0, pitch: 0, yaw: 0, hp: 0, hy: 0, jaw: 0, al: [0, 0, 0], ar: [0, 0, 0], ll: [0, 0], lr: [0, 0], glow: 0, dead: 0, lift: 0 };
const R = (p: Partial<RhinoPose>): RhinoPose => ({ ...rhino0, ...p });

const rhinoMats: Record<string, Mat> = {
  stone: { ramp: ramp("#262534", "#454a5c", "#6f7a88", "#9fa9ae", "#d3d8cf") },
  dark: { ramp: ramp("#1c1a28", "#33354a", "#535c70", "#7c8894", "#a7b2b4") },
  candi: { ramp: ramp("#33241f", "#5e463a", "#8d705a", "#bd9e7c", "#e6cfa4") },
  moss: { ramp: ramp("#1b2f28", "#2c4a30", "#476b38", "#6d8f42", "#9fb45a") },
  horn: { ramp: ramp("#4c4250", "#8c7f7c", "#c9bd9f", "#f3ecd0", "#fffdf0"), spec: 0.3 },
  glyph: { ramp: ramp("#0fae9e", "#2ff0cf", "#b6fff0"), emissive: 1, bias: 0.3 },
  eye: { ramp: ramp("#2ff0cf", "#c8fff2", "#ffffff"), emissive: 1, bias: 0.4 },
  mouth: { ramp: ramp("#0c0c18", "#123a40", "#1fa090"), emissive: 0.3 },
};

const mossy = (amt: number, base = 0): Paint => (_l, q, n) => {
  const v = noise3(q[0] * 3.1 + 7, q[1] * 3.1, q[2] * 3.1 + 3) + n[1] * 0.42;
  if (v > 1.13 - amt) return { mat: "moss", bias: (noise3(q[0] * 13, q[1] * 13, q[2] * 13) - 0.5) * 0.3 };
  return { bias: base + (noise3(q[0] * 11, q[1] * 11, q[2] * 11) - 0.5) * 0.13 };
};

function buildRhino(p: RhinoPose): Sculpt {
  const s = new Sculpt();
  const by = p.by - p.dead * 0.5 + p.lift;
  const body = euler(p.pitch, p.yaw, 0);
  const piv: V3 = [0, 1.0, -0.25];
  const enter = () => s.push([0, by, p.bz]).pivot(piv, body);
  const leave = () => s.pop().pop();
  const joint = (v: V3): V3 => {
    enter();
    const r = s.w(v);
    leave();
    return r;
  };

  enter();
  // batang tubuh
  s.begin(0).rock([0, 1.18, -0.2], [0.72, 0.62, 0.62], 3, "dark", 16, undefined, mossy(0.05));
  s.begin(0).rock([0, 1.72, 0.12], [0.98, 0.74, 0.74], 11, "stone", 22, undefined, (l, q, n) => {
    // retakan bercahaya di dada
    if (l[2] > 0.35 && l[1] < 0.35) {
      const v = Math.abs(l[0] - 0.22 * Math.sin(l[1] * 6)) ;
      if (v < 0.045 || Math.abs(Math.abs(l[0]) - 0.3 - l[1] * 0.35) < 0.035) return { mat: "glyph" };
    }
    return mossy(0.16)(l, q, n);
  });
  // pelat punggung
  s.begin(0).rock([0.5, 2.18, -0.2], [0.42, 0.34, 0.46], 21, "stone", 14, undefined, mossy(0.34));
  s.begin(0).rock([-0.52, 2.16, -0.18], [0.44, 0.36, 0.46], 22, "stone", 14, undefined, mossy(0.3));
  // pinggul & ekor
  s.begin(0).rock([0, 1.05, -0.72], [0.52, 0.46, 0.4], 25, "stone", 14, undefined, mossy(0.18));
  s.begin(0.02).tongue([0, 1.0, -1.02], [0.05, 0.8, -1.32], [0.12 * Math.sin(p.ph * TAU), 0.55, -1.34], 0.13, "dark", 4, 0.05);

  // stupa di punggung
  s.push([0, 2.28, -0.36], euler(-10, 0, 4));
  s.begin(0).box([0, 0.0, 0], [0.4, 0.09, 0.4], 0.02, "candi", undefined, mossy(0.2));
  s.begin(0).box([0, 0.15, 0], [0.32, 0.07, 0.32], 0.02, "candi");
  s.begin(0.02).ell([0, 0.24, 0], [0.27, 0.36, 0.27], "candi", undefined, (l) => {
    // lubang belah ketupat khas stupa
    const a = Math.atan2(l[0], l[2]);
    const cell = Math.abs((((a / TAU) * 8 + 8.5) % 1) - 0.5) * 2;
    const row = Math.abs(((l[1] * 2.6 + 10) % 1) - 0.5) * 2;
    if (l[1] > 0.12 && l[1] < 0.8 && cell + row < 0.62) return { mat: "glyph" };
    return undefined;
  });
  s.begin(0).box([0, 0.62, 0], [0.11, 0.05, 0.11], 0.01, "candi");
  s.begin(0.02).cap([0, 0.64, 0], [0, 1.0, 0], 0.08, 0.025, "candi");
  s.pop();

  // kepala
  s.pivot([0, 1.75, 0.55], euler(p.hp, p.hy, 0));
  s.begin(0).rock([0, 1.78, 0.98], [0.46, 0.4, 0.5], 31, "stone", 18, undefined, mossy(0.12));
  s.begin(0).rock([0, 1.62, 1.42], [0.32, 0.27, 0.34], 32, "stone", 14, undefined, mossy(-0.1, 0.05));
  // rahang
  s.pivot([0, 1.52, 1.0], euler(p.jaw * 34, 0, 0));
  s.begin(0).box([0, 1.4, 1.28], [0.24, 0.09, 0.32], 0.05, "dark");
  s.begin(0).box([0, 1.47, 1.3], [0.19, 0.05, 0.27], 0.02, "mouth");
  for (const sd of sides) s.begin(0).cap([sd * 0.19, 1.45, 1.52], [sd * 0.23, 1.64, 1.6], 0.055, 0.015, "horn");
  s.pop();
  // alis berat + mata
  for (const sd of sides) {
    s.begin(0).ell([sd * 0.3, 1.8, 1.32], [0.095, 0.07, 0.08], "eye");
    s.begin(0).box([sd * 0.3, 1.93, 1.3], [0.2, 0.075, 0.16], 0.03, "dark", euler(14, sd * 12, sd * 20));
    s.begin(0.02).cap([sd * 0.42, 2.02, 0.8], [sd * 0.62, 2.26, 0.7], 0.12, 0.05, "stone");
  }
  // cula besar melengkung, guratan bercahaya
  const hornPaint: Paint = (l) => (l[0] < 0.92 && Math.sin(l[0] * 9 + l[2] * 1.2) > 0.965 ? { mat: "glyph" } : undefined);
  s.begin(0.03).tongue([0, 1.76, 1.6], [0, 2.02, 2.18], [0, 2.76, 2.12], 0.185, "horn", 6, 0.02, hornPaint);
  s.begin(0.03).tongue([0, 2.06, 1.2], [0, 2.26, 1.4], [0, 2.5, 1.32], 0.12, "horn", 3, 0.02);
  s.pop();
  leave();

  // kaki belakang
  for (const sd of sides) {
    const off = sd > 0 ? p.ll : p.lr;
    const hip = joint([sd * 0.42, 0.95, -0.35]);
    const foot: V3 = [sd * (0.5 + p.dead * 0.2), 0.2 + off[0] + p.lift, -0.3 + off[1] + p.bz];
    s.begin(0).rock(mix3(hip, foot, 0.4), [0.36, 0.42, 0.38], 41 + sd, "dark", 14, undefined, mossy(0.05));
    s.begin(0).rock([foot[0], foot[1] + 0.02, foot[2] + 0.08], [0.36, 0.25, 0.42], 45 + sd, "stone", 14);
    for (const c of [-0.17, 0, 0.17]) s.begin(0).ell([foot[0] + c, foot[1] - 0.1, foot[2] + 0.46], [0.08, 0.08, 0.08], "horn");
  }
  // lengan raksasa
  for (const sd of sides) {
    const off = sd > 0 ? p.al : p.ar;
    const sh = joint([sd * 0.98, 1.95, 0.14]);
    const fist: V3 = [sd * 1.18 + off[0], 0.36 + off[1] + p.lift, 0.68 + off[2] + p.bz];
    const dir: V3 = [fist[0] - sh[0], fist[1] - sh[1], fist[2] - sh[2]];
    const l = Math.hypot(...dir);
    const pitchA = (Math.atan2(dir[2], -dir[1]) * 180) / Math.PI;
    const M = euler(-pitchA, 0, 0);
    const elbow: V3 = [lerp(sh[0], fist[0], 0.42) + sd * 0.14, lerp(sh[1], fist[1], 0.42), lerp(sh[2], fist[2], 0.42) - 0.12];
    s.begin(0).rock(sh, [0.5, 0.46, 0.48], 51 + sd, "stone", 16, undefined, mossy(0.3));
    s.begin(0).rock(elbow, [0.3, 0.36, 0.3], 55 + sd, "dark", 12);
    const fore = mix3(elbow, fist, 0.52);
    s.begin(0).rock(fore, [0.4, 0.46 + Math.max(0, l - 1.7) * 0.2, 0.4], 61 + sd, "stone", 16, M, (lc, q, n) => {
      // pita aksara bercahaya melingkari lengan
      if (Math.abs(lc[1] - 0.12) < 0.15) {
        const a = Math.atan2(lc[0], lc[2]);
        const u = ((a / TAU) * 12 + 24) % 1;
        const v = (lc[1] + 0.03) / 0.3;
        if (Math.abs(Math.abs(lc[1] - 0.12) - 0.13) < 0.03) return { bias: -0.3 };
        if (u > 0.3 && u < 0.72 && !(v > 0.35 && v < 0.6 && u > 0.45)) return { mat: "glyph" };
        return { bias: -0.14 };
      }
      return mossy(0.06)(lc, q, n);
    });
    s.begin(0).rock(fist, [0.44, 0.38, 0.44], 65 + sd, "stone", 16, undefined, mossy(-0.05, 0.03));
    for (let i = 0; i < 3; i++) s.begin(0).box([fist[0] + (i - 1) * 0.24, fist[1] - 0.06, fist[2] + 0.38], [0.115, 0.17, 0.13], 0.05, "dark");
  }
  return s;
}

const rhinoAnims = [
  {
    name: "idle", fps: 7, loop: true,
    frames: loop(8, (t) => R({ ph: t, by: Math.sin(t * TAU) * 0.035, hp: Math.sin(t * TAU + 0.8) * 3, al: [0, 0, 0], ar: [0, 0, 0] })),
  },
  {
    name: "run", fps: 11, loop: true,
    frames: loop(6, (t) => {
      const a = t * TAU;
      return R({ ph: t, by: Math.abs(Math.sin(a)) * 0.13, pitch: 13, hp: -6, al: [0, Math.max(0, Math.sin(a)) * 0.55, Math.cos(a) * 0.5], ar: [0, Math.max(0, Math.sin(a + Math.PI)) * 0.55, Math.cos(a + Math.PI) * 0.5], ll: [Math.max(0, Math.sin(a + Math.PI)) * 0.25, Math.cos(a + Math.PI) * 0.3], lr: [Math.max(0, Math.sin(a)) * 0.25, Math.cos(a) * 0.3] });
    }),
  },
  {
    name: "windup", fps: 8, loop: false,
    frames: [
      R({ ph: 0.1, by: -0.06, pitch: -7, hp: 5, al: [0.05, 0.5, -0.15], ar: [-0.05, 0.4, -0.1] }),
      R({ ph: 0.3, by: 0.05, pitch: -17, hp: 8, jaw: 0.4, al: [-0.1, 1.55, 0.0], ar: [0.1, 1.5, 0.05] }),
      R({ ph: 0.5, by: 0.14, pitch: -25, hp: 12, jaw: 0.8, al: [-0.35, 2.35, -0.1], ar: [0.35, 2.3, -0.05] }),
    ],
  },
  {
    name: "strike", fps: 14, loop: false,
    frames: [
      R({ ph: 0.2, by: 0.08, pitch: -4, hp: -6, jaw: 1, al: [-0.35, 1.5, 0.75], ar: [0.35, 1.5, 0.75] }),
      R({ ph: 0.4, by: -0.2, bz: 0.12, pitch: 20, hp: -16, jaw: 1, al: [-0.32, -0.08, 0.62], ar: [0.32, -0.08, 0.62] }),
      R({ ph: 0.6, by: -0.16, bz: 0.1, pitch: 16, hp: -12, jaw: 0.6, al: [-0.28, -0.06, 0.56], ar: [0.28, -0.06, 0.56] }),
    ],
  },
  {
    name: "roar", fps: 10, loop: true,
    frames: loop(4, (t) => R({ ph: t, by: 0.05 + Math.sin(t * TAU) * 0.02, pitch: -14, hp: -14 + Math.sin(t * TAU) * 2, jaw: 1.15, al: [0.3, 0.72, 0.05], ar: [-0.3, 0.72, 0.05] })),
  },
  {
    name: "charge", fps: 9, loop: true,
    frames: loop(4, (t) => R({ ph: t, by: -0.13 + Math.sin(t * TAU) * 0.012, pitch: 11, hp: 13, al: [-0.12, 0, 0.12], ar: [0.12, 0, 0.12] })),
  },
  {
    name: "guard", fps: 6, loop: true,
    frames: loop(2, (t) => R({ ph: t, by: -0.1 - t * 0.02, pitch: 6, hp: 10, al: [-0.62, 0.95, 0.72], ar: [0.62, 0.8, 0.8] })),
  },
  {
    name: "hurt", fps: 10, loop: false,
    frames: [
      R({ ph: 0.2, by: 0.02, bz: -0.2, pitch: -17, yaw: 9, hp: -16, hy: -20, jaw: 0.9, al: [0.25, 0.7, -0.25], ar: [-0.15, 0.35, -0.2] }),
      R({ ph: 0.6, by: -0.1, bz: -0.16, pitch: -3, yaw: 5, hp: 10, hy: -12, jaw: 0.4, al: [0.1, 0.1, -0.1], ar: [-0.05, 0, -0.1] }),
    ],
  },
  {
    name: "faint", fps: 5, loop: false,
    frames: [
      R({ ph: 0.1, by: -0.1, pitch: 10, hp: 16, jaw: 0.3, al: [0.1, -0.02, 0.1], ar: [-0.1, -0.02, 0.1], dead: 0.3 }),
      R({ ph: 0.4, pitch: 19, hp: 20, jaw: 0.15, al: [0.25, -0.05, 0.2], ar: [-0.25, -0.05, 0.2], dead: 0.75 }),
      R({ ph: 0.7, pitch: 25, hp: 22, jaw: 0.05, al: [0.35, -0.08, 0.25], ar: [-0.35, -0.08, 0.25], dead: 1.05 }),
    ],
  },
];
export const badawatu: Model = { name: "badawatu", w: 176, h: 168, ox: 88, oy: 130, mats: rhinoMats, anims: rhinoAnims, build: buildRhino };

/* ------------------------------------------------------------------ */
/* Properti candi: relief Kala dan arca penjaga                         */
/* ------------------------------------------------------------------ */
const propMats: Record<string, Mat> = {
  s: { ramp: ramp("#2a2230", "#473a42", "#6d5c58", "#968272", "#bfa98a", "#dcc9a2") },
  d: { ramp: ramp("#1d1824", "#352c38", "#54484c", "#786a62", "#9c8b78") },
  moss: rhinoMats.moss,
  g: rhinoMats.glyph,
  hole: { ramp: ramp("#0a0a14", "#10121e", "#1a2230") },
};
const worn = (amt: number): Paint => (_l, q, n) => {
  const v = noise3(q[0] * 2.3 + 4, q[1] * 2.3, q[2] * 2.3) + n[1] * 0.4;
  if (v > 1.12 - amt) return { mat: "moss" };
  return { bias: (noise3(q[0] * 10, q[1] * 10, q[2] * 10) - 0.5) * 0.17 };
};
function buildKala(): Sculpt {
  const s = new Sculpt();
  const w = worn(0.12);
  // sulur api di belakang kepala
  for (let i = 0; i < 15; i++) {
    const a = (i / 14) * Math.PI;
    const l = 1.05 + 0.35 * Math.sin(a) + (i % 2) * 0.22;
    const c = Math.cos(a), y = Math.sin(a);
    s.begin(0.04).tongue([c * 1.5, 1.7 + y * 1.0, -0.2], [c * (1.6 + l * 0.6), 1.9 + y * (1 + l * 0.5), 0], [c * (1.5 + l * 0.55) + (c > 0 ? -0.22 : 0.22), 2.0 + y * (1.05 + l * 0.85), 0.1], 0.3, "d", 4, 0.05, w);
  }
  s.begin(0.25);
  s.ell([0, 1.75, 0], [1.65, 1.15, 0.75], "s", undefined, w);
  s.ell([0, 1.15, 0.45], [1.15, 0.5, 0.6], "s", undefined, w);
  for (const sd of sides) s.ell([sd * 0.95, 1.15, 0.35], [0.6, 0.45, 0.5], "s", undefined, w);
  // mulut + gigi
  s.begin(0).ell([0, 0.72, 0.6], [1.15, 0.3, 0.45], "hole");
  for (let i = -3; i <= 3; i++) s.begin(0).box([i * 0.27, 0.78, 0.98 - Math.abs(i) * 0.05], [0.12, 0.17, 0.08], 0.05, "s");
  for (const sd of sides) s.begin(0.02).tongue([sd * 1.1, 0.95, 0.75], [sd * 1.25, 0.55, 0.95], [sd * 1.05, 0.2, 1.0], 0.17, "s", 4, 0.03);
  // hidung
  s.begin(0.12).ell([0, 1.55, 0.95], [0.32, 0.3, 0.3], "s", undefined, w);
  for (const sd of sides) {
    s.ell([sd * 0.3, 1.42, 0.92], [0.22, 0.18, 0.22], "s");
    s.begin(0).ell([sd * 0.3, 1.38, 1.1], [0.09, 0.08, 0.08], "hole");
    // mata
    s.begin(0).ell([sd * 0.72, 1.98, 0.6], [0.44, 0.38, 0.3], "d");
    s.begin(0).ell([sd * 0.72, 1.98, 0.75], [0.31, 0.29, 0.26], "s", undefined, (l) => (Math.hypot(l[0], l[1]) < 0.42 ? { mat: "g" } : undefined));
    s.begin(0.05).tongue([sd * 0.2, 2.18, 0.95], [sd * 0.75, 2.62, 0.95], [sd * 1.4, 2.3, 0.6], 0.17, "s", 5, 0.05, w);
    s.begin(0.05).ell([sd * 1.75, 1.75, 0.1], [0.28, 0.5, 0.2], "s", undefined, w);
    s.begin(0).ell([sd * 1.78, 1.2, 0.2], [0.17, 0.24, 0.17], "d");
  }
  // mahkota
  s.begin(0.03);
  for (let i = -2; i <= 2; i++) s.cap([i * 0.4, 2.65 - Math.abs(i) * 0.08, 0.6], [i * 0.5, 3.35 - Math.abs(i) * 0.22, 0.35], 0.24, 0.05, "s", w);
  s.begin(0).ell([0, 2.72, 0.85], [0.2, 0.24, 0.15], "g");
  return s;
}
function buildArca(): Sculpt {
  const s = new Sculpt();
  const w = worn(0.16);
  s.begin(0).box([0, 0.2, 0], [0.75, 0.2, 0.7], 0.03, "d", undefined, w);
  s.begin(0).box([0, 0.48, 0], [0.62, 0.1, 0.58], 0.03, "s", undefined, w);
  s.begin(0.12);
  s.ell([0, 1.18, 0], [0.5, 0.5, 0.4], "s", undefined, w);
  s.ell([0, 1.55, -0.02], [0.52, 0.3, 0.32], "s", undefined, w);
  s.begin(0.1).cap([0.25, 0.85, 0.1], [0.55, 0.72, 0.45], 0.24, 0.2, "s", w);
  s.cap([0.55, 0.72, 0.45], [0.35, 0.62, 0.5], 0.2, 0.14, "s", w);
  s.begin(0.1).cap([-0.25, 0.85, 0.1], [-0.5, 1.0, 0.5], 0.24, 0.2, "s", w);
  s.cap([-0.5, 1.0, 0.5], [-0.42, 0.6, 0.45], 0.19, 0.16, "s", w);
  s.begin(0.02).ell([0, 1.33, 0.05], [0.47, 0.06, 0.4], "d", euler(0, 0, 24));
  s.begin(0.07).ell([0, 2.0, 0.08], [0.33, 0.32, 0.31], "s", undefined, w);
  s.ell([0, 1.88, 0.3], [0.2, 0.12, 0.13], "s");
  s.begin(0.04).cap([0, 2.2, 0.05], [0, 2.62, -0.02], 0.3, 0.07, "d", w);
  s.begin(0).ell([0, 2.2, 0.06], [0.35, 0.07, 0.33], "s");
  for (const sd of sides) {
    s.begin(0).ell([sd * 0.13, 2.05, 0.34], [0.075, 0.06, 0.06], "g");
    s.begin(0.02).cap([sd * 0.36, 2.05, 0], [sd * 0.38, 1.75, 0.02], 0.08, 0.1, "s");
    s.begin(0.02).cap([sd * 0.1, 1.86, 0.4], [sd * 0.13, 1.72, 0.42], 0.035, 0.012, "s");
  }
  s.begin(0.08).cap([0.52, 1.58, 0], [0.68, 1.2, 0.2], 0.17, 0.14, "s", w).cap([0.68, 1.2, 0.2], [0.55, 0.95, 0.5], 0.14, 0.12, "s", w);
  s.begin(0.08).cap([-0.52, 1.58, 0], [-0.74, 1.3, 0.25], 0.17, 0.14, "s", w).cap([-0.74, 1.3, 0.25], [-0.62, 1.55, 0.5], 0.14, 0.12, "s", w);
  s.begin(0.03).cap([-0.62, 1.2, 0.55], [-0.62, 2.35, 0.5], 0.09, 0.17, "d", w);
  return s;
}
const still = [{ name: "idle", fps: 1, loop: true, frames: [0] }];
export const kala: Model = { name: "kala", w: 200, h: 152, ox: 100, oy: 142, mats: propMats, anims: still, build: buildKala, dirs: 1, pitch: 8 };
export const arca: Model = { name: "arca", w: 80, h: 112, ox: 40, oy: 92, mats: propMats, anims: still, build: buildArca };

export const MODELS: Record<string, Model> = { singabara, badawatu, merakara, layangga, sarpana, ...TRAINERS, kala, arca };
export const PPU = 32;
export const PITCH = 22;
export const DIRS = 8;
void clamp; void rng;
