/**
 * Pemahat sprite: karakter disusun dari primitif SDF, lalu dirender ortografik
 * di resolusi rendah dengan ramp warna terbatas + outline = pixel art.
 */
export type V3 = [number, number, number];
export type RGB = [number, number, number];

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a: V3): V3 => mul(a, 1 / (len(a) || 1));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const mix3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/** Rotasi euler (derajat), urutan Y * X * Z. */
export type M3 = [number, number, number, number, number, number, number, number, number];
export function euler(xd = 0, yd = 0, zd = 0): M3 {
  const k = Math.PI / 180;
  const [cx, sx, cy, sy, cz, sz] = [Math.cos(xd * k), Math.sin(xd * k), Math.cos(yd * k), Math.sin(yd * k), Math.cos(zd * k), Math.sin(zd * k)];
  return [cy * cz + sy * sx * sz, -cy * sz + sy * sx * cz, sy * cx, cx * sz, cx * cz, -sx, -sy * cz + cy * sx * sz, sy * sz + cy * sx * cz, cy * cx];
}
export const ap = (m: M3, v: V3): V3 => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
export const apT = (m: M3, v: V3): V3 => [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]];
export const mm = (a: M3, b: M3): M3 => {
  const o = [] as number[];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o.push(a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]);
  return o as M3;
};
const I: M3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];

export function rng(seed: number) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash3 = (x: number, y: number, z: number) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export function noise3(x: number, y: number, z: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const s = (t: number) => t * t * (3 - 2 * t);
  const u = s(x - xi), v = s(y - yi), w = s(z - zi);
  const h = (a: number, b: number, c: number) => hash3(xi + a, yi + b, zi + c);
  return lerp(
    lerp(lerp(h(0, 0, 0), h(1, 0, 0), u), lerp(h(0, 1, 0), h(1, 1, 0), u), v),
    lerp(lerp(h(0, 0, 1), h(1, 0, 1), u), lerp(h(0, 1, 1), h(1, 1, 1), u), v),
    w,
  );
}

export interface Mat {
  ramp: RGB[]; // gelap -> terang
  emissive?: number; // 0..1
  flame?: boolean; // warna dari parameter panjang lidah api, bukan cahaya
  spec?: number;
  outline?: RGB;
  bias?: number;
  edge?: number; // garis antar bagian sesama bahan ini (rambut: lebih jarang)
  tips?: boolean; // ujung 1 piksel dibiarkan (rambut, api)
}
export const hex = (s: string): RGB => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
export const ramp = (...c: string[]) => c.map(hex);

/** paint: koordinat lokal primitif + posisi model + normal -> material pengganti / geser terang.
 *  n: normal pengganti (rambut memakai normal tengkorak supaya terang-gelapnya satu bidang), flat: tanpa bayangan jatuh, max: batas terang. */
export type Paint = (l: V3, p: V3, n: V3) => { mat?: string; bias?: number; n?: V3; flat?: boolean; max?: number } | void;
export interface Prim {
  d: (x: number, y: number, z: number) => number;
  c: V3;
  r: number;
  mat: string;
  part: number;
  k: number;
  cut?: boolean;
  t?: (x: number, y: number, z: number) => number; // parameter sepanjang (api)
  local: (p: V3) => V3;
  paint?: Paint;
}
export interface Stamp {
  at: V3;
  dir: V3;
  rows: string[];
  thin?: string[]; // versi sempit saat dilihat menyamping
  center?: boolean; // ditaruh dari tengah: kiri & kanan jadi cermin persis
  pal: Record<string, string>;
  minFacing?: number;
  emissive?: number;
  dx?: number;
}

export class Sculpt {
  prims: Prim[] = [];
  stamps: Stamp[] = [];
  private part = 0;
  private k = 0;
  private xf: { m: M3; t: V3 }[] = [{ m: I, t: [0, 0, 0] }];

  /** mulai bagian baru: antar bagian dapat garis tepi, dalam bagian menyatu halus. */
  begin(k = 0.08) {
    this.part++;
    this.k = k;
    return this;
  }
  push(t: V3, m: M3 = I) {
    const cur = this.xf[this.xf.length - 1];
    this.xf.push({ m: mm(cur.m, m), t: add(cur.t, ap(cur.m, t)) });
    return this;
  }
  /** putar di sekitar pivot dalam ruang saat ini. */
  pivot(p: V3, m: M3) {
    return this.push(sub(p, ap(m, p)), m);
  }
  pop() {
    this.xf.pop();
    return this;
  }
  w(p: V3): V3 {
    const x = this.xf[this.xf.length - 1];
    return add(x.t, ap(x.m, p));
  }
  get rot() {
    return this.xf[this.xf.length - 1].m;
  }
  private put(p: Omit<Prim, "part" | "k">) {
    this.prims.push({ ...p, part: this.part, k: this.k });
    return this;
  }

  ell(c: V3, r: V3, mat: string, m: M3 = I, paint?: Paint, cut = false) {
    const wc = this.w(c);
    const R = mm(this.rot, m);
    const [rx, ry, rz] = r;
    const d = (x: number, y: number, z: number) => {
      const X = x - wc[0], Y = y - wc[1], Z = z - wc[2];
      const a = R[0] * X + R[3] * Y + R[6] * Z, b = R[1] * X + R[4] * Y + R[7] * Z, e = R[2] * X + R[5] * Y + R[8] * Z;
      const k0 = Math.sqrt((a / rx) ** 2 + (b / ry) ** 2 + (e / rz) ** 2);
      if (k0 < 1e-5) return -Math.min(rx, ry, rz);
      const k1 = Math.sqrt((a / (rx * rx)) ** 2 + (b / (ry * ry)) ** 2 + (e / (rz * rz)) ** 2);
      return (k0 * (k0 - 1)) / k1;
    };
    return this.put({ d, c: wc, r: Math.max(rx, ry, rz), mat, cut, paint, local: (p) => { const q = apT(R, sub(p, wc)); return [q[0] / rx, q[1] / ry, q[2] / rz]; } });
  }
  /** kapsul dengan radius berubah a->b. */
  cap(a: V3, b: V3, r1: number, r2: number, mat: string, paint?: Paint, cut = false) {
    const A = this.w(a), B = this.w(b);
    const ba = sub(B, A), bb = dot(ba, ba) || 1e-6;
    const tt = (x: number, y: number, z: number) => clamp(((x - A[0]) * ba[0] + (y - A[1]) * ba[1] + (z - A[2]) * ba[2]) / bb);
    const d = (x: number, y: number, z: number) => {
      const h = tt(x, y, z);
      const X = x - A[0] - ba[0] * h, Y = y - A[1] - ba[1] * h, Z = z - A[2] - ba[2] * h;
      return Math.sqrt(X * X + Y * Y + Z * Z) - (r1 + (r2 - r1) * h);
    };
    return this.put({ d, c: mix3(A, B, 0.5), r: len(ba) / 2 + Math.max(r1, r2), mat, cut, paint, t: tt, local: (p) => { const h = tt(...p); return [h, d(...p), Math.atan2(p[0] - A[0], p[2] - A[2])]; } });
  }
  box(c: V3, h: V3, rad: number, mat: string, m: M3 = I, paint?: Paint, cut = false) {
    const wc = this.w(c);
    const R = mm(this.rot, m);
    const loc = (p: V3) => apT(R, sub(p, wc));
    const d = (x: number, y: number, z: number) => {
      const X = x - wc[0], Y = y - wc[1], Z = z - wc[2];
      const a = Math.abs(R[0] * X + R[3] * Y + R[6] * Z) - h[0] + rad, b = Math.abs(R[1] * X + R[4] * Y + R[7] * Z) - h[1] + rad, e = Math.abs(R[2] * X + R[5] * Y + R[8] * Z) - h[2] + rad;
      return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(e, 0)) + Math.min(Math.max(a, b, e), 0) - rad;
    };
    return this.put({ d, c: wc, r: len(h), mat, cut, paint, local: loc });
  }
  /** batu bersegi: irisan bidang-bidang acak = faset datar. */
  rock(c: V3, r: V3, seed: number, mat: string, planes = 18, m: M3 = I, paint?: Paint) {
    const wc = this.w(c);
    const R = mm(this.rot, m);
    const rd = rng(seed);
    const N: number[] = [];
    for (let i = 0; i < planes; i++) {
      const y = 1 - (2 * (i + 0.5)) / planes;
      const q = Math.sqrt(1 - y * y), ph = i * 2.39996 + rd() * 0.9;
      const n = norm([Math.cos(ph) * q + (rd() - 0.5) * 0.35, y + (rd() - 0.5) * 0.35, Math.sin(ph) * q + (rd() - 0.5) * 0.35]);
      const h = 0.8 + rd() * 0.17;
      const g: V3 = [n[0] / r[0], n[1] / r[1], n[2] / r[2]];
      const gl = len(g);
      const w = ap(R, mul(g, 1 / gl));
      N.push(w[0], w[1], w[2], h / gl);
    }
    const d = (x: number, y: number, z: number) => {
      const X = x - wc[0], Y = y - wc[1], Z = z - wc[2];
      let m2 = -1e9;
      for (let i = 0; i < N.length; i += 4) {
        const v = N[i] * X + N[i + 1] * Y + N[i + 2] * Z - N[i + 3];
        if (v > m2) m2 = v;
      }
      return m2;
    };
    return this.put({ d, c: wc, r: Math.max(...r) * 1.25, mat, paint, local: (p) => { const q = apT(R, sub(p, wc)); return [q[0] / r[0], q[1] / r[1], q[2] / r[2]]; } });
  }
  /** lidah api / bulu melengkung: kurva bezier dari kapsul mengecil. */
  tongue(a: V3, b: V3, c: V3, r: number, mat: string, seg = 4, tip = 0.012, paint?: Paint) {
    const P = (t: number): V3 => mix3(mix3(a, b, t), mix3(b, c, t), t);
    for (let i = 0; i < seg; i++) {
      const t0 = i / seg, t1 = (i + 1) / seg;
      const f = (t: number) => Math.max(tip, r * Math.pow(1 - t, 0.75) * (1 + 0.35 * Math.sin(t * Math.PI)));
      this.cap(P(t0), P(t1), f(t0), f(t1), mat, paint);
      const last = this.prims[this.prims.length - 1];
      const inner = last.t!;
      last.t = (x, y, z) => t0 + (t1 - t0) * inner(x, y, z);
    }
    return this;
  }
  stamp(s: Stamp) {
    this.stamps.push({ ...s, at: this.w(s.at), dir: ap(this.rot, s.dir) });
    return this;
  }
}

export interface Frame {
  w: number;
  h: number;
  color: Uint8Array; // rgba
  aux: Uint8Array; // normal.xy, emissive, 255
}

export interface ViewOpts {
  w: number;
  h: number;
  ox: number; // piksel titik pijak
  oy: number;
  ppu: number;
  pitch: number;
  yaw: number; // derajat posisi kamera relatif arah hadap
  edge?: number; // beda kedalaman minimum untuk garis antar bagian
}

const OUT: RGB = [20, 14, 26];

export function render(s: Sculpt, mats: Record<string, Mat>, o: ViewOpts): Frame {
  const { w, h, ox, oy, ppu } = o;
  const yr = (o.yaw * Math.PI) / 180, pr = (o.pitch * Math.PI) / 180;
  // vektor ke arah kamera
  const toCam: V3 = [Math.sin(yr) * Math.cos(pr), Math.sin(pr), Math.cos(yr) * Math.cos(pr)];
  const right: V3 = [Math.cos(yr), 0, -Math.sin(yr)];
  const up: V3 = [toCam[1] * right[2] - toCam[2] * right[1], toCam[2] * right[0] - toCam[0] * right[2], toCam[0] * right[1] - toCam[1] * right[0]];
  const FAR = 6;
  const key = norm([-0.5, 0.78, 0.55]);
  const Lw: V3 = add(add(mul(right, key[0]), mul(up, key[1])), mul(toCam, key[2]));

  const names = Object.keys(mats);
  const N = w * h;
  const idx = new Int16Array(N).fill(-1); // material
  const part = new Int16Array(N).fill(-1);
  const depth = new Float32Array(N).fill(99);
  const tone = new Float32Array(N);
  const nrm = new Float32Array(N * 3);
  const rgb = new Int16Array(N * 3);
  const emi = new Float32Array(N);
  const locked = new Uint8Array(N);

  const TILE = 8;
  const proj = s.prims.map((p) => ({ u: dot(p.c, right) * ppu + ox, v: oy - dot(p.c, up) * ppu, r: (p.r + 0.14) * ppu }));

  type Hit = { d: number; prim: Prim | null };
  const hit: Hit = { d: 0, prim: null };
  const map = (list: Prim[], x: number, y: number, z: number, track: boolean) => {
    let best = 1e9;
    let bp: Prim | null = null;
    let i = 0;
    while (i < list.length) {
      const pt = list[i].part, k = list[i].k;
      let acc = 1e9, cut = -1e9, near = 1e9;
      let np: Prim | null = null;
      for (; i < list.length && list[i].part === pt; i++) {
        const v = list[i].d(x, y, z);
        if (list[i].cut) {
          if (-v > cut) cut = -v;
          continue;
        }
        if (v < near) {
          near = v;
          np = list[i];
        }
        if (acc > 1e8) acc = v;
        else if (k > 0) {
          const hh = Math.max(k - Math.abs(acc - v), 0) / k;
          acc = Math.min(acc, v) - hh * hh * k * 0.25;
        } else acc = Math.min(acc, v);
      }
      if (cut > acc) acc = cut;
      if (acc < best) {
        best = acc;
        bp = np;
      }
    }
    if (track) hit.prim = bp;
    return best;
  };

  for (let ty = 0; ty < h; ty += TILE)
    for (let tx = 0; tx < w; tx += TILE) {
      const list = s.prims.filter((_, i) => {
        const p = proj[i];
        const cx = clamp(p.u, tx, tx + TILE), cy = clamp(p.v, ty, ty + TILE);
        return Math.hypot(p.u - cx, p.v - cy) < p.r;
      });
      if (!list.some((p) => !p.cut)) continue;
      for (let py = ty; py < Math.min(h, ty + TILE); py++)
        for (let px = tx; px < Math.min(w, tx + TILE); px++) {
          const u = (px + 0.5 - ox) / ppu, v = (oy - py - 0.5) / ppu;
          const o0: V3 = add(add(mul(right, u), mul(up, v)), mul(toCam, FAR));
          let t = 0;
          let ok = false;
          for (let i = 0; i < 90; i++) {
            const d = map(list, o0[0] - toCam[0] * t, o0[1] - toCam[1] * t, o0[2] - toCam[2] * t, false);
            if (d < 0.004) {
              ok = true;
              break;
            }
            t += d * 0.85;
            if (t > FAR * 2) break;
          }
          if (!ok) continue;
          const p: V3 = [o0[0] - toCam[0] * t, o0[1] - toCam[1] * t, o0[2] - toCam[2] * t];
          map(list, p[0], p[1], p[2], true);
          const prim = hit.prim!;
          const e = 0.012;
          let n = norm([
            map(list, p[0] + e, p[1], p[2], false) - map(list, p[0] - e, p[1], p[2], false),
            map(list, p[0], p[1] + e, p[2], false) - map(list, p[0], p[1] - e, p[2], false),
            map(list, p[0], p[1], p[2] + e, false) - map(list, p[0], p[1], p[2] - e, false),
          ]);
          const i = py * w + px;
          let mat = prim.mat;
          let bias = 0, flat = false, max = 0.999;
          if (prim.paint) {
            const r = prim.paint(prim.local(p), p, n);
            if (r) {
              if (r.mat) mat = r.mat;
              if (r.bias) bias = r.bias;
              if (r.n) n = r.n;
              if (r.flat) flat = true;
              if (r.max !== undefined) max = r.max;
            }
          }
          const M = mats[mat];
          if (!M) throw new Error("material? " + mat);
          let sh: number;
          if (M.flame) {
            const tt = prim.t ? prim.t(...p) : 0.4;
            const facing = Math.max(0, dot(n, toCam));
            sh = clamp(0.92 - tt * 0.9 * (1 - facing * 0.62) - (1 - facing) * 0.42 + (noise3(p[0] * 7, p[1] * 7, p[2] * 7) - 0.5) * 0.18);
          } else {
            const nl = Math.max(0, dot(n, Lw));
            let shadow = 1;
            if (nl > 0 && !flat) {
              let st = 0.05;
              for (let q = 0; q < 14; q++) {
                const d = map(s.prims, p[0] + Lw[0] * st, p[1] + Lw[1] * st, p[2] + Lw[2] * st, false);
                if (d < 0.004) {
                  shadow = 0;
                  break;
                }
                shadow = Math.min(shadow, (7 * d) / st);
                st += Math.max(0.03, d);
                if (st > 1.6) break;
              }
            }
            let ao = 0;
            if (!flat) for (let q = 1; q <= 3; q++) {
              const dd = 0.07 * q;
              ao += (dd - map(s.prims, p[0] + n[0] * dd, p[1] + n[1] * dd, p[2] + n[2] * dd, false)) / q;
            }
            ao = clamp(1 - ao * 2.4, 0.25, 1);
            sh = (0.3 + 0.16 * n[1]) * ao + nl * 0.68 * (0.12 + 0.88 * clamp(shadow));
            if (M.spec) {
              const H = norm(add(Lw, toCam));
              sh += Math.pow(Math.max(0, dot(n, H)), 18) * M.spec * shadow;
            }
            sh += bias + (M.bias ?? 0);
          }
          idx[i] = names.indexOf(mat);
          part[i] = prim.part;
          depth[i] = t;
          tone[i] = clamp(sh, 0, max);
          nrm[i * 3] = dot(n, right);
          nrm[i * 3 + 1] = dot(n, up);
          nrm[i * 3 + 2] = dot(n, toCam);
          emi[i] = M.emissive ?? 0;
        }
    }

  // buang tonjolan 1 piksel di siluet (kecuali bahan berujung lancip)
  if (o.edge !== undefined) {
    const src = idx.slice();
    for (let y = 1; y < h - 1; y++)
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        if (src[i] < 0 || mats[names[src[i]]].tips) continue;
        if (+(src[i - 1] >= 0) + +(src[i + 1] >= 0) + +(src[i - w] >= 0) + +(src[i + w] >= 0) === 1) idx[i] = -1;
      }
  }

  // kuantisasi ke ramp
  const level = new Int8Array(N);
  for (let i = 0; i < N; i++) if (idx[i] >= 0) level[i] = Math.floor(tone[i] * mats[names[idx[i]]].ramp.length);
  // bersihkan piksel yatim
  for (let pass = 0; pass < 2; pass++) {
    const src = level.slice(), srcM = idx.slice();
    for (let y = 1; y < h - 1; y++)
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        if (srcM[i] < 0) continue;
        const nb = [i - 1, i + 1, i - w, i + w];
        if (nb.some((j) => srcM[j] === srcM[i] && src[j] === src[i])) continue;
        const cand = nb.filter((j) => srcM[j] >= 0 && part[j] === part[i]);
        if (cand.length < 2) continue;
        level[i] = src[cand[0]];
        idx[i] = srcM[cand[0]];
      }
  }
  for (let i = 0; i < N; i++) {
    if (idx[i] < 0) continue;
    const M = mats[names[idx[i]]];
    const c = M.ramp[Math.min(M.ramp.length - 1, level[i])];
    rgb.set(c, i * 3);
    emi[i] = M.emissive ?? 0;
  }
  // garis antar bagian
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (idx[i] < 0 || mats[names[idx[i]]].flame) continue;
      let line = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X = x + dx, Y = y + dy;
        if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
        const j = Y * w + X;
        if (idx[j] < 0) continue;
        const gap = depth[i] - depth[j];
        if (part[j] !== part[i] && gap > (Math.max(mats[names[idx[i]]].edge ?? 0, idx[j] === idx[i] || !mats[names[idx[j]]].tips ? mats[names[idx[j]]].edge ?? 0 : 0) * +(idx[j] === idx[i] || !mats[names[idx[i]]].tips) || (o.edge ?? 0.05))) line = Math.max(line, gap > 0.3 ? 2 : 1);
        else if (part[j] === part[i] && gap > 0.26) line = Math.max(line, 1);
      }
      if (line) {
        const M = mats[names[idx[i]]];
        const c = line === 2 ? OUT : M.ramp[0].map((v) => Math.round(v * 0.62)) as RGB;
        rgb.set(c, i * 3);
        emi[i] = 0;
        locked[i] = 1;
      }
    }

  const alpha = new Uint8Array(N);
  for (let i = 0; i < N; i++) alpha[i] = idx[i] >= 0 ? 255 : 0;

  // stempel piksel (mata, mulut, dsb.)
  for (const st of s.stamps) {
    const f = dot(norm(st.dir), toCam);
    if (f < (st.minFacing ?? 0.25)) continue;
    const u = dot(st.at, right) * ppu + ox + (st.dx ?? 0), v = oy - dot(st.at, up) * ppu;
    const dep = FAR - dot(st.at, toCam);
    const cx = Math.floor(u), cy = Math.floor(v);
    if (cx < 0 || cy < 0 || cx >= w || cy >= h) continue;
    if (depth[cy * w + cx] < dep - 0.16) continue;
    const rows = st.thin && f < 0.62 ? st.thin : st.rows;
    const H = rows.length, W = rows[0].length;
    const X0 = st.center ? Math.round(u - W / 2) : cx - (W >> 1), Y0 = st.center ? Math.round(v - H / 2) : cy - (H >> 1);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const ch = rows[y][x];
        if (ch === "." || ch === " ") continue;
        const X = X0 + x, Y = Y0 + y;
        if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
        const j = Y * w + X;
        if (idx[j] < 0 || depth[j] < dep - 0.2) continue;
        rgb.set(hex(st.pal[ch]), j * 3);
        emi[j] = st.emissive ?? 0;
      }
  }

  const color = new Uint8Array(N * 4), aux = new Uint8Array(N * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (alpha[i]) {
        color.set([rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2], 255], i * 4);
        aux.set([Math.round((nrm[i * 3] * 0.5 + 0.5) * 255), Math.round((nrm[i * 3 + 1] * 0.5 + 0.5) * 255), Math.round(emi[i] * 255), 255], i * 4);
        continue;
      }
      // outline luar
      let src = -1;
      for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
        const X = x + dx, Y = y + dy;
        if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
        const j = Y * w + X;
        if (!alpha[j]) continue;
        if (src < 0 || !mats[names[idx[j]]].flame) src = j;
      }
      if (src >= 0) {
        const M = mats[names[idx[src]]];
        const c = M.outline ?? OUT;
        color.set([c[0], c[1], c[2], 255], i * 4);
        aux.set([Math.round((nrm[src * 3] * 0.5 + 0.5) * 255), Math.round((nrm[src * 3 + 1] * 0.5 + 0.5) * 255), M.flame ? 150 : 0, 255], i * 4);
      } else aux.set([128, 128, 0, 0], i * 4);
    }
  return { w, h, color, aux };
}
