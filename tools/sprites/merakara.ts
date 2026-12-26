/** MERAKARA: merak penjaga naskah. Ekornya lembar-lembar lontar bertali merah; di ujung tiap lembar ada mata yang terbuka saat ia membaca. */
import { Sculpt, euler, ramp, lerp, clamp, mix3, type Mat, type V3, type M3, type Paint, norm } from "./sdf";
import type { Model } from "./models";

const TAU = Math.PI * 2;
const sides = [-1, 1] as const;

export interface MerakPose {
  ph: number; by: number; bz: number; pitch: number; roll: number;
  /** leher: maju, naik, dan tunduk kepala. */
  nz: number; ny: number; hp: number; hy: number; jaw: number;
  /** ekor: 0 terlipat di belakang, 1 mekar penuh; goyang ke samping. */
  fan: number; sway: number;
  /** sayap: 0 terlipat, 1 terbentang; angkat ujungnya (-1..1). */
  wl: number; wr: number; ul: number; ur: number;
  /** kaki: [angkat, maju] kiri & kanan. */
  l: [number, number]; r: [number, number]; tuck: number;
  lift: number; glow: number; dead: number; lid: number;
}
const M0: MerakPose = { ph: 0, by: 0, bz: 0, pitch: 0, roll: 0, nz: 0, ny: 0, hp: 0, hy: 0, jaw: 0, fan: 0, sway: 0, wl: 0, wr: 0, ul: 0, ur: 0, l: [0, 0], r: [0, 0], tuck: 0, lift: 0, glow: 0.3, dead: 0, lid: 0 };
const K = (p: Partial<MerakPose>): MerakPose => ({ ...M0, ...p });

const mats: Record<string, Mat> = {
  badan: { ramp: ramp("#17113a", "#2c2068", "#4a37a2", "#7a62da", "#bda9ff") },
  leher: { ramp: ramp("#0e1c4c", "#1a3a8c", "#2c66cc", "#5aa2f0", "#b8e0ff"), spec: 0.4 },
  tulisgelap: { ramp: ramp("#120c2a", "#1f1546", "#33246c", "#4c3a94") },
  lontar: { ramp: ramp("#6e4628", "#a97a43", "#d8b06c", "#f0d79a", "#fff3cf") },
  aksara: { ramp: ramp("#2a1420", "#472436", "#5e3444") },
  tepi: { ramp: ramp("#4a2a20", "#7c4e2c", "#a87238", "#cf9c56") },
  topeng: { ramp: ramp("#7d5f78", "#bfa3a8", "#eedccb", "#fffaf0") },
  gold: { ramp: ramp("#5a2c12", "#9c5a18", "#dc9a26", "#ffd24a", "#fff3a8"), spec: 0.6 },
  tali: { ramp: ramp("#5c0f22", "#a81e30", "#e2433f", "#ff8a6a") },
  kaki: { ramp: ramp("#3a2436", "#6d4a4c", "#a97c5c", "#dcb27c") },
  cakar: { ramp: ramp("#120c1e", "#2a2044", "#54468a") },
  mata: { ramp: ramp("#6a1fe0", "#9a4dff", "#c98cff"), emissive: 0.95 },
  redup: { ramp: ramp("#3a1c78", "#5a32ac", "#7c52d6"), emissive: 0.25 },
  pupil: { ramp: ramp("#120818", "#120818") },
  putih: { ramp: ramp("#c9b6d8", "#f4ecff", "#ffffff"), bias: 0.3 },
  mulut: { ramp: ramp("#3a0a24", "#7a1a3c") },
  gem: { ramp: ramp("#6a1ed0", "#b96bff", "#f2d8ff"), emissive: 0.85, bias: 0.2 },
};

/** kerangka dengan sumbu Y = arah a->b dan Z sedekat mungkin ke `hadap`. */
const aim = (dir: V3, hadap: V3): M3 => {
  const y = norm(dir), k = y[0] * hadap[0] + y[1] * hadap[1] + y[2] * hadap[2];
  const z = norm([hadap[0] - y[0] * k, hadap[1] - y[1] * k, hadap[2] - y[2] * k]);
  const x: V3 = [y[1] * z[2] - y[2] * z[1], y[2] * z[0] - y[0] * z[2], y[0] * z[1] - y[1] * z[0]];
  return [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]];
};

function build(p: MerakPose): Sculpt {
  const s = new Sculpt();
  const by = p.by + p.lift - p.dead * 0.7;
  const piv: V3 = [0, 1.05, 0];
  const body = euler(p.pitch, 0, p.roll);
  const inBody = () => s.push([0, by, p.bz]).pivot(piv, body);
  const out = () => s.pop().pop();
  const joint = (v: V3): V3 => { inBody(); const r = s.w(v); out(); return r; };

  // sisik bulu: lengkung-lengkung kecil bersusun
  const sisik = (sk: number, gelap = "tulisgelap"): Paint => (_l, q) => {
    const a = Math.atan2(q[0], q[2] - p.bz + 0.2) * 2.5 * sk, b = (q[1] - by) * 6.2 * sk, row = Math.floor(b);
    const u = a + (row & 1) * 0.5, f = u - Math.floor(u) - 0.5, v = b - row;
    const e = v - (0.22 + f * f * 2.4);
    return e < 0 && e > -0.3 ? { mat: gelap } : { bias: (v - 0.5) * 0.12 };
  };

  /* ---------- ekor: lembar lontar ---------- */
  const eye = p.glow;
  inBody();
  const rump: V3 = [0, 1.16, -0.46];
  const f = p.fan, tilt = lerp(-129, -13, f);
  s.pivot(rump, euler(tilt, p.sway * lerp(9, 3, f), p.sway * 3 * f));
  const lembar = (deg: number, L: number, w: number, z: number, i: number) => {
    const a = (deg * Math.PI) / 180, d: V3 = [Math.sin(a), Math.cos(a), 0];
    const lent = 0.05 * Math.sin(p.ph * TAU + i * 0.9) * (1 - f * 0.5), sag = lerp(0.42, -0.1, f);
    const at = (t: number): V3 => [rump[0] + d[0] * L * t, rump[1] + d[1] * L * t, rump[2] + z + (sag * t * t + lent * t * t)];
    s.begin(0);
    s.cap(at(0.02), at(0.42), 0.035, 0.03, "tulisgelap");
    const seg = (t0: number, t1: number, wd: number) => {
      const A = at(t0), B = at(t1), c = mix3(A, B, 0.5), dir: V3 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], half = Math.hypot(...dir) / 2;
      // dua baris aksara di sepanjang daun; tepinya lebih gelap, satu lubang tali
      const tulis: Paint = (l) => {
        const t = lerp(t0, t1, clamp(l[1] / half / 2 + 0.5)), u = l[0] / wd;
        const dasar = l[2] < 0 ? 0.3 : 0;
        if (Math.abs(u) > 0.78) return { mat: "tepi", bias: dasar };
        const g = t * L * 15 + i * 3.7, h = Math.floor(g);
        const on = Math.sin(h * 12.9898 + i * 78.2) * 43758.5453, r = on - Math.floor(on);
        const k = g - h;
        if (Math.abs(Math.abs(u) - 0.4) < 0.2 && t > 0.36 && t < 0.8 && r > 0.3 && k > 0.2 && k < (r > 0.65 ? 0.95 : 0.7)) return { mat: "aksara" };
        return { bias: dasar + (Math.abs(u) < 0.08 ? -0.08 : 0.06) };
      };
      s.box(c, [wd, half + 0.012, 0.022], 0.02, "lontar", aim(dir, [0, 0, 1]), tulis);
    };
    seg(0.3, 0.58, w);
    seg(0.58, 0.86, w * 1.08);
    // mata di ujung: cincin emas, biru, lalu iris
    const e = at(0.93), r = w * 1.5, m = aim([at(1)[0] - at(0.86)[0], at(1)[1] - at(0.86)[1], at(1)[2] - at(0.86)[2]], [0, 0, 1]);
    s.begin(0.02);
    s.ell(e, [r, r * 1.18, 0.05], "lontar", m, (l) => {
      const q = Math.hypot(l[0], l[1] * 0.96 + 0.06);
      if (l[2] < 0) return q > 0.84 ? { mat: "tepi", bias: 0.3 } : q > 0.62 ? { mat: "gold", bias: 0.2 } : q > 0.3 ? { mat: "leher", bias: 0.25 } : { mat: "gold", bias: 0.2 };
      if (q > 0.88) return { mat: "tepi" };
      if (q > 0.72) return { mat: "gold" };
      const buka = Math.abs(l[1] + 0.06) < 0.12 + 0.62 * eye * (1 - Math.min(1, (l[0] / 0.72) ** 2));
      if (eye < 0.2 || !buka) return Math.abs(l[1] + 0.2 - l[0] * l[0] * 0.7) < 0.12 && eye < 0.2 ? { mat: "pupil" } : { mat: "leher", bias: 0.05, max: 0.75 };
      if (q < 0.27) return { mat: "pupil" };
      if (Math.hypot(l[0] + 0.3, l[1] - 0.26) < 0.17) return { mat: "putih" };
      return { mat: eye > 0.55 ? "mata" : "redup", bias: q > 0.5 ? -0.3 : -0.05 };
    });
    return at;
  };
  const N = 11, span = lerp(21, 86, f);
  const titik: V3[] = [];
  for (let i = 0; i < N; i++) {
    const u = (i / (N - 1)) * 2 - 1, L = 1.78 - Math.abs(u) * lerp(0.42, 0.1, f);
    const at = lembar(u * span, L, 0.105, -0.05 - (i & 1) * 0.05 - (1 - f) * Math.abs(u) * 0.1, i);
    titik.push(at(0.52));
  }
  for (let i = 0; i < N - 1; i++) {
    const u = ((i + 0.5) / (N - 1)) * 2 - 1, L = 1.24 - Math.abs(u) * lerp(0.3, 0.06, f);
    lembar(u * span * 0.93, L, 0.085, 0.07 + (i & 1) * 0.04, i + 20);
  }
  // tali merah menembus semua lembar
  s.begin(0.01);
  for (let i = 0; i < N - 1; i++) s.cap(titik[i], titik[i + 1], 0.024, 0.024, "tali");
  // bulu penutup pangkal ekor
  s.begin(0.05);
  for (let i = 0; i < 7; i++) {
    const u = (i / 6) * 2 - 1, a = (u * lerp(26, 74, f) * Math.PI) / 180, L = 0.6 - Math.abs(u) * 0.1;
    s.ell([rump[0] + Math.sin(a) * L * 0.55, rump[1] + Math.cos(a) * L * 0.55, rump[2] + 0.07], [0.13, L * 0.52, 0.09], "badan", aim([Math.sin(a), Math.cos(a), 0], [0, 0, 1]), (l) => (l[1] > 0.62 ? { mat: "leher" } : Math.abs(l[0]) < 0.12 ? { bias: -0.14 } : undefined));
  }
  s.pop();

  /* ---------- badan ---------- */
  s.begin(0.22);
  s.ell([0, 1.12, -0.12], [0.33, 0.33, 0.5], "badan", euler(-14, 0, 0), sisik(1));
  s.ell([0, 1.22, 0.24], [0.3, 0.33, 0.33], "badan", euler(-20, 0, 0), sisik(1));
  s.ell([0, 1.12, -0.44], [0.2, 0.2, 0.22], "badan");
  out();

  /* ---------- kaki: paha berbulu, betis kurus, tiga jari depan satu belakang ---------- */
  const leg = (sd: number, off: [number, number]) => {
    const hip = joint([sd * 0.17, 0.98, -0.04]);
    const foot: V3 = [sd * (0.19 + p.dead * 0.26), lerp(0.03, by + 0.42, p.tuck) + off[0] + (p.tuck ? 0 : p.lift), lerp(0.1, -0.42, p.tuck) + off[1] + p.bz + p.dead * 0.42];
    const mid = mix3(hip, foot, 0.42), knee: V3 = [mid[0] + sd * 0.02, mid[1] + 0.02, mid[2] + lerp(0.12, 0.2, p.tuck)];
    const heel: V3 = [foot[0], foot[1] + 0.3 * (1 - p.dead * 0.75), foot[2] - lerp(0.13, 0.05, p.tuck)];
    s.begin(0.1);
    s.cap(hip, knee, 0.2, 0.085, "badan", (l) => (l[0] > 0.8 ? { mat: "leher" } : undefined));
    s.begin(0.02);
    s.cap(knee, heel, 0.05, 0.036, "kaki");
    s.cap(heel, [foot[0], foot[1] + 0.02, foot[2]], 0.038, 0.034, "kaki", (l) => ((l[0] * 5) % 1 < 0.35 ? { bias: -0.22 } : undefined));
    s.begin(0);
    s.ell([lerp(heel[0], foot[0], 0.42), lerp(heel[1], foot[1], 0.42), lerp(heel[2], foot[2], 0.42)], [0.07, 0.036, 0.07], "gold");
    const dn = p.tuck ? -0.13 : 0, fz = lerp(1, 0.45, p.tuck);
    for (const a of [-0.62, 0, 0.62]) {
      const t: V3 = [foot[0] + Math.sin(a) * 0.2, Math.max(0.024, foot[1] - 0.012) + dn, foot[2] + Math.cos(a) * 0.23 * fz];
      s.begin(0.01);
      s.cap([foot[0], foot[1] + 0.018, foot[2]], t, 0.032, 0.024, "kaki");
      s.cap(t, [t[0] + Math.sin(a) * 0.08, t[1] - 0.008, t[2] + Math.cos(a) * 0.1], 0.024, 0.008, "cakar");
    }
    s.cap([foot[0], foot[1] + 0.02, foot[2]], [foot[0], foot[1] + 0.012 + dn * 0.5, foot[2] - 0.15], 0.026, 0.008, "cakar");
  };
  leg(-1, p.r);
  leg(1, p.l);

  /* ---------- sayap ---------- */
  inBody();
  const wing = (sd: number, w: number, u: number) => {
    const sh: V3 = [sd * 0.27, 1.32, 0.2];
    const nF = 8;
    for (let i = nF - 1; i >= 0; i--) {
      const t = i / (nF - 1);
      // terlipat: menempel di sisi badan mengarah ke belakang; terbentang: kipas ke samping
      const shut: V3 = norm([sd * 0.1, -0.3 - t * 0.12, -1]);
      const ang = lerp(-0.62, 1.1, t) - u * 0.75, wide: V3 = norm([sd * Math.cos(ang * 0.82), -Math.sin(ang) * 0.95 + 0.12, -0.28 - t * 0.55]);
      const d = norm(mix3(shut, wide, w)), L = lerp(0.62 + t * 0.16, 1.22 - t * 0.52, w);
      const b: V3 = [sh[0] + sd * (0.05 + (1 - w) * t * 0.012), sh[1] - lerp(0.05 + t * 0.14, 0.03, w), sh[2] - lerp(t * 0.1, t * 0.16, w)];
      const c: V3 = [b[0] + d[0] * L * 0.52, b[1] + d[1] * L * 0.52, b[2] + d[2] * L * 0.52];
      const hadap: V3 = norm(mix3([sd, 0.15, 0], [0, 0.35, 1], w));
      s.begin(0);
      s.ell(c, [lerp(0.105, 0.125, w), L * 0.52, 0.034], i % 2 ? "leher" : "badan", aim(d, hadap), (l) => {
        if (l[1] > 0.5) return { mat: l[1] > 0.74 ? "tulisgelap" : "lontar" };
        if (Math.abs(l[0]) < 0.13) return { bias: -0.18 };
        return undefined;
      });
    }
    // bulu bahu bersisik + tepi emas
    s.begin(0.06);
    const d2 = norm(mix3([sd * 0.12, -0.18, -1], norm([sd, 0.25 + u * 0.55, -0.25]), w));
    const c2: V3 = [sh[0] + d2[0] * 0.2 + sd * 0.05, sh[1] + d2[1] * 0.2 - 0.03, sh[2] + d2[2] * 0.2];
    s.ell(c2, [0.155, 0.32, 0.075], "leher", aim(d2, norm(mix3([sd, 0.2, 0], [0, 0.35, 1], w))), (l) => {
      const row = Math.floor(l[1] * 4.5), g = l[0] * 2.2 + (row & 1) * 0.5, v = l[1] * 4.5 - row, q = g - Math.floor(g) - 0.5;
      if (l[1] > 0.8) return { mat: "gold" };
      return v < 0.24 + q * q * 2 && v > q * q * 2 - 0.06 ? { mat: "badan", bias: -0.1 } : undefined;
    });
  };
  wing(-1, p.wr, p.ur);
  wing(1, p.wl, p.ul);

  /* ---------- leher & kepala ---------- */
  const n0: V3 = [0, 1.3, 0.36], n1: V3 = [0, 1.56 + p.ny * 0.5, 0.86 + p.nz * 0.55], n2: V3 = [0, 1.82 + p.ny, 0.12 + p.nz], H: V3 = [0, 2.14 + p.ny, 0.46 + p.nz];
  const B = (t: number): V3 => { const a = mix3(n0, n1, t), b = mix3(n1, n2, t), c = mix3(n2, H, t); return mix3(mix3(a, b, t), mix3(b, c, t), t); };
  s.begin(0.1);
  const NS = 7;
  for (let i = 0; i < NS; i++) {
    const t0 = i / NS, t1 = (i + 1) / NS, rr = (t: number) => lerp(0.225, 0.1, Math.pow(t, 0.75));
    s.cap(B(t0), B(t1), rr(t0), rr(t1), "leher", (l, q) => {
      const t = t0 + (t1 - t0) * l[0], b = t * 11, row = Math.floor(b), a = Math.atan2(q[0], q[2] - B(t)[2] - p.bz) * 1.9 + (row & 1) * 0.5, k = a - Math.floor(a) - 0.5, v = b - row;
      if (v > 0.62 - k * k * 2 && v < 0.94 - k * k * 2) return { mat: t < 0.42 ? "tulisgelap" : "badan", bias: -0.05 };
      return undefined;
    });
  }
  // kalung kace + liontin
  s.begin(0.02);
  const C = B(0.16), cd = norm([B(0.24)[0] - B(0.08)[0], B(0.24)[1] - B(0.08)[1], B(0.24)[2] - B(0.08)[2]]);
  s.ell(C, [0.285, 0.055, 0.265], "gold", aim(cd, [0, 0, 1]), (l) => (Math.sin(Math.atan2(l[0], l[2]) * 12) > 0.55 ? { mat: "tali" } : undefined));
  const cd2 = B(0.3);
  s.ell(cd2, [0.225, 0.034, 0.21], "gold", aim(cd, [0, 0, 1]));
  s.begin(0);
  s.ell([0, C[1] - 0.12, C[2] + 0.255], [0.075, 0.095, 0.05], "gem");

  s.pivot([0, H[1] - 0.12, H[2] - 0.04], euler(p.hp, p.hy, 0));
  s.begin(0.07);
  s.ell([0, H[1] + 0.03, H[2]], [0.225, 0.22, 0.25], "leher");
  // topeng gading: pipi & dahi, dibingkai garis merah
  s.begin(0.05);
  s.ell([0, H[1] + 0.02, H[2] + 0.11], [0.2, 0.185, 0.165], "topeng", undefined, (l) => (l[1] > 0.5 && Math.abs(l[0]) < 0.2 ? { mat: "gold" } : Math.abs(l[0]) > 0.9 || l[1] < -0.86 ? { mat: "tali" } : undefined));
  // paruh melengkung
  s.begin(0.03);
  s.cap([0, H[1] - 0.02, H[2] + 0.24], [0, H[1] - 0.06, H[2] + 0.42], 0.078, 0.048, "gold");
  s.cap([0, H[1] - 0.06, H[2] + 0.42], [0, H[1] - 0.15, H[2] + 0.47], 0.048, 0.012, "gold");
  s.pivot([0, H[1] - 0.07, H[2] + 0.16], euler(p.jaw * 34, 0, 0));
  s.begin(0.02);
  s.cap([0, H[1] - 0.1, H[2] + 0.2], [0, H[1] - 0.13, H[2] + 0.36], 0.056, 0.02, "gold");
  if (p.jaw > 0.25) s.begin(0).cap([0, H[1] - 0.07, H[2] + 0.2], [0, H[1] - 0.095, H[2] + 0.32], 0.038, 0.016, "mulut");
  s.pop();
  // mata besar: garis kelopak tinta, iris ungu, satu kilau
  for (const sd of sides) {
    s.begin(0);
    s.ell([sd * 0.138, H[1] + 0.045, H[2] + 0.185], [0.1, 0.112, 0.07], "putih", euler(0, sd * 36, 0), (l) => {
      if (p.lid > 0.7) return Math.abs(l[1] + 0.3 - l[0] * l[0] * 0.5) < 0.17 ? { mat: "pupil" } : { mat: "topeng", bias: -0.1 };
      if (l[1] > 0.7 - p.lid) return { mat: "pupil" };
      const x = l[0] + sd * 0.12, y = l[1] + 0.05;
      if (Math.hypot(l[0] + 0.22, l[1] - 0.24) < 0.2) return { mat: "putih" };
      const q = Math.hypot(x, y * 0.86);
      return q < 0.36 ? { mat: "pupil" } : q < 0.74 ? { mat: "mata", bias: -0.1 } : undefined;
    });
    // celak yang meruncing ke belakang
    s.begin(0.01);
    s.cap([sd * 0.2, H[1] + 0.09, H[2] + 0.13], [sd * 0.222, H[1] + 0.105, H[2] - 0.13], 0.03, 0.01, "tali");
  }
  // jambul: lima pena bulu, ujungnya tetes tinta menyala
  for (let i = 0; i < 5; i++) {
    const u = i - 2, sw = Math.sin(p.ph * TAU + i * 0.8) * 0.03;
    const b: V3 = [u * 0.034, H[1] + 0.2, H[2] - 0.03 - Math.abs(u) * 0.012], t: V3 = [u * 0.14 + sw, H[1] + 0.56 - Math.abs(u) * 0.06 - p.dead * 0.12, H[2] - 0.2 - Math.abs(u) * 0.02 + sw];
    const m: V3 = [mix3(b, t, 0.5)[0], mix3(b, t, 0.5)[1] + 0.03, mix3(b, t, 0.5)[2] + 0.05];
    s.begin(0.01);
    s.cap(b, m, 0.018, 0.016, "gold"); s.cap(m, t, 0.016, 0.014, "gold");
    s.begin(0);
    s.ell([t[0], t[1] + 0.03, t[2]], [0.052, 0.075, 0.04], "leher", euler(-10, 0, u * -14), (l) => (Math.hypot(l[0], l[1] + 0.15) < 0.52 ? { mat: "gem" } : undefined));
  }
  s.pop();
  out();
  return s;
}

const loop = <T,>(n: number, f: (t: number, i: number) => T) => Array.from({ length: n }, (_, i) => f(i / n, i));
const S = Math.sin, Cc = Math.cos;

const anims = [
  { name: "idle", fps: 8, loop: true, frames: loop(8, (t) => K({ ph: t, by: S(t * TAU) * 0.022, nz: S(t * TAU + 0.9) * 0.03, ny: S(t * TAU + 0.5) * 0.018, hp: S(t * TAU + 1.3) * 3, sway: S(t * TAU), fan: 0.03 + 0.02 * S(t * TAU), wl: 0.03, wr: 0.03, glow: 0.1 })) },
  { name: "run", fps: 14, loop: true, frames: loop(5, (t) => { const a = t * TAU; return K({ ph: t, by: 0.12 + S(a) * 0.09, pitch: 16, nz: 0.22, ny: -0.16, hp: 4, jaw: 0.3, fan: 0.1, sway: Cc(a) * 0.5, wl: 0.92, wr: 0.92, ul: S(a) * 1.05, ur: S(a) * 1.05, tuck: 0.85, glow: 0.7 }); }) },
  {
    name: "windup", fps: 9, loop: false, frames: [
      K({ ph: 0.1, by: -0.07, pitch: -4, nz: -0.08, ny: -0.03, hp: 8, fan: 0.12, wl: 0.3, wr: 0.3, glow: 0.45 }),
      K({ ph: 0.35, by: -0.15, bz: -0.06, pitch: -8, nz: -0.15, ny: -0.07, hp: 14, fan: 0.18, wl: 0.56, wr: 0.56, ul: 0.3, ur: 0.3, glow: 0.6 }),
      K({ ph: 0.6, by: -0.18, bz: -0.1, pitch: -9, nz: -0.18, ny: -0.08, hp: 16, fan: 0.2, wl: 0.68, wr: 0.68, ul: 0.45, ur: 0.45, glow: 0.75 }),
    ],
  },
  {
    name: "strike", fps: 14, loop: false, frames: [
      K({ ph: 0.1, by: 0.08, pitch: 4, nz: 0.1, ny: 0.02, jaw: 0.4, fan: 0.3, wl: 0.9, wr: 0.7, ul: 1, ur: 0.4, l: [0.12, 0.2], r: [0, -0.1], glow: 0.9 }),
      K({ ph: 0.3, by: 0.02, bz: 0.14, pitch: 18, nz: 0.36, ny: -0.24, hp: -6, jaw: 0.8, fan: 0.16, wl: 1, wr: 0.85, ul: 0.1, ur: 0.6, l: [0, 0.34], r: [0.03, -0.28], glow: 1 }),
      K({ ph: 0.5, by: -0.06, bz: 0.2, pitch: 24, nz: 0.42, ny: -0.36, hp: -4, jaw: 0.6, fan: 0.12, wl: 0.95, wr: 0.9, ul: -0.9, ur: -0.2, l: [0, 0.38], r: [0.02, -0.32], glow: 1 }),
      K({ ph: 0.7, by: -0.05, bz: 0.16, pitch: 16, nz: 0.28, ny: -0.24, jaw: 0.2, fan: 0.14, wl: 0.6, wr: 0.6, ul: -0.7, ur: -0.5, l: [0, 0.3], r: [0, -0.24], glow: 0.8 }),
    ],
  },
  { name: "roar", fps: 9, loop: true, frames: loop(4, (t) => K({ ph: t, by: 0.03, pitch: -10, ny: 0.07 + S(t * TAU) * 0.015, nz: 0.02, hp: -14 + S(t * TAU) * 3, jaw: 0.95, fan: 0.98 + S(t * TAU) * 0.02, sway: S(t * TAU) * 0.6, wl: 0.52, wr: 0.52, ul: -0.35, ur: -0.35, glow: 1 })) },
  { name: "mekar", fps: 9, loop: false, frames: [K({ ph: 0.1, by: -0.05, nz: -0.05, hp: 6, fan: 0.3, wl: 0.15, wr: 0.15, glow: 0.1 }), K({ ph: 0.3, by: -0.02, nz: -0.03, hp: 4, fan: 0.62, wl: 0.2, wr: 0.2, glow: 0.3 }), K({ ph: 0.5, by: 0.02, hp: -2, ny: 0.03, fan: 0.94, wl: 0.22, wr: 0.22, glow: 0.65 }), K({ ph: 0.7, by: 0.02, hp: -4, ny: 0.04, fan: 1, wl: 0.22, wr: 0.22, glow: 1 })] },
  { name: "tulis", fps: 9, loop: true, frames: loop(4, (t) => K({ ph: t, by: S(t * TAU) * 0.02, hp: 2 + S(t * TAU) * 4, hy: Cc(t * TAU) * 7, ny: 0.03, fan: 1, wl: 0.95, wr: 0.3, ul: S(t * TAU) * 0.8, ur: -0.3, sway: Cc(t * TAU) * 0.6, jaw: 0.15, glow: 1 })) },
  { name: "leap", fps: 11, loop: true, frames: loop(5, (t) => { const a = t * TAU; return K({ ph: t, lift: 0.06 + S(a + 2.6) * 0.05, pitch: -8, ny: 0.03, hp: 8, jaw: 0.35, fan: 0.9, sway: S(a) * 0.4, wl: 1, wr: 1, ul: S(a) * 1.1, ur: S(a) * 1.1, tuck: 1, glow: 1 }); }) },
  { name: "hurt", fps: 10, loop: false, frames: [K({ ph: 0.2, by: -0.05, bz: -0.16, pitch: -14, roll: 9, nz: -0.14, ny: -0.02, hp: -26, hy: 24, jaw: 0.8, fan: 0.24, sway: 1.4, wl: 0.7, wr: 0.4, ul: 0.9, ur: 0.2, r: [0.1, 0.1], glow: 0.05, lid: 0.5 }), K({ ph: 0.6, by: -0.1, bz: -0.1, pitch: 4, roll: 5, nz: 0.06, ny: -0.12, hp: 20, hy: 12, jaw: 0.3, fan: 0.16, sway: 0.7, wl: 0.4, wr: 0.25, glow: 0.05, lid: 0.8 })] },
  { name: "faint", fps: 5, loop: false, frames: [K({ ph: 0.1, by: -0.06, pitch: 8, nz: 0.1, ny: -0.2, hp: 24, jaw: 0.3, fan: 0.1, wl: 0.3, wr: 0.2, glow: 0.05, lid: 0.8, dead: 0.25 }), K({ ph: 0.4, by: -0.05, pitch: 7, roll: 5, nz: 0.24, ny: -0.5, hp: 34, jaw: 0.15, wl: 0.45, wr: 0.3, ul: -0.6, ur: -0.6, glow: 0, lid: 1, dead: 0.7 }), K({ ph: 0.7, by: -0.05, pitch: 5, roll: 7, nz: 0.36, ny: -0.62, hp: 40, wl: 0.55, wr: 0.4, ul: -0.8, ur: -0.8, glow: 0, lid: 1, dead: 1 })] },
];
export const merakara: Model = { name: "merakara", w: 184, h: 184, ox: 92, oy: 138, besar: 1.14, mats, anims, build };
