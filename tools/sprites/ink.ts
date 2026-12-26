/**
 * Pena piksel: bidang vektor (path SVG) -> piksel bersih.
 * Tiap bidang punya grup; garis tepi 1 piksel ditarik dari batas antar grup, bukan dari goresan,
 * jadi tidak pernah putus atau dobel. Mata & mulut ditaruh sebagai kisi piksel.
 */
import type { Mat, RGB } from "./sdf";

type Pt = [number, number];
const SS = 6; // contoh per piksel (per sumbu)

/** M L H V C Q Z absolut -> daftar poligon. */
export function flatten(d: string): Pt[][] {
  const tk = d.match(/[MLHVCQZ]|-?\d*\.?\d+/g) ?? [];
  const out: Pt[][] = [];
  let cur: Pt[] = [], i = 0, cmd = "M", p: Pt = [0, 0];
  const num = () => +tk[i++];
  const N = 14;
  while (i < tk.length) {
    if (/[A-Z]/.test(tk[i])) cmd = tk[i++];
    if (cmd === "Z") { out.push(cur); cur = []; continue; }
    if (cmd === "M") { if (cur.length) out.push(cur); p = [num(), num()]; cur = [p]; cmd = "L"; }
    else if (cmd === "L") cur.push((p = [num(), num()]));
    else if (cmd === "H") cur.push((p = [num(), p[1]]));
    else if (cmd === "V") cur.push((p = [p[0], num()]));
    else if (cmd === "Q" || cmd === "C") {
      const a = p, b: Pt = [num(), num()], c: Pt = [num(), num()], e: Pt | null = cmd === "C" ? [num(), num()] : null;
      for (let k = 1; k <= N; k++) {
        const t = k / N, u = 1 - t;
        cur.push(e
          ? [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * e[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * e[1]]
          : [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]);
      }
      p = e ?? c;
    }
  }
  if (cur.length) out.push(cur);
  return out;
}

interface Group { name: string; line: RGB | null; join: string[] }
export class Ink {
  private col: Int32Array;
  private grp: Int16Array;
  private groups: Group[] = [];
  private colors: RGB[] = [];
  private stamps: { rows: string[]; x: number; y: number; pal: Record<string, RGB>; on: string[] }[] = [];
  constructor(public w: number, public h: number, private mats: Record<string, Mat>, private top = 0) {
    this.col = new Int32Array(w * h * SS * SS).fill(-1);
    this.grp = new Int16Array(w * h * SS * SS).fill(-1);
  }
  private tint(mat: string, lv: number) {
    const m = this.mats[mat];
    if (!m) throw new Error("warna? " + mat);
    const c = lv < 0 ? (m.outline ?? m.ramp[0]) : m.ramp[Math.min(lv, m.ramp.length - 1)];
    let i = this.colors.findIndex((q) => q[0] === c[0] && q[1] === c[1] && q[2] === c[2]);
    if (i < 0) i = this.colors.push(c) - 1;
    return i;
  }
  /** pembengkok titik: dipakai untuk melebarkan atau merampingkan badan tanpa menggambar ulang bajunya. */
  bend?: (p: Pt) => Pt;
  private scan(d: string, put: (i: number) => void) {
    const polys = this.bend ? flatten(d).map((q) => q.map(this.bend!)) : flatten(d), W = this.w * SS, H = this.h * SS;
    for (let y = 0; y < H; y++) {
      const Y = (y + 0.5) / SS - this.top, xs: [number, number][] = [];
      for (const q of polys) for (let i = 0; i < q.length; i++) {
        const a = q[i], b = q[(i + 1) % q.length];
        if (a[1] <= Y === b[1] <= Y) continue;
        xs.push([a[0] + ((Y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]), b[1] > a[1] ? 1 : -1]);
      }
      xs.sort((a, b) => a[0] - b[0]);
      let wn = 0;
      for (let i = 0; i < xs.length - 1; i++) {
        wn += xs[i][1];
        if (!wn) continue;
        for (let x = Math.max(0, Math.ceil(xs[i][0] * SS - 0.5)); x < Math.min(W, xs[i + 1][0] * SS - 0.5); x++) put(y * W + x);
      }
    }
  }
  /** bidang baru di atas yang lama. line: warna garis (nama bahan), atau null tanpa garis. */
  base(name: string, mat: string, d: string, o: { lv?: number; line?: string | null; join?: string[] } = {}) {
    let g = this.groups.findIndex((q) => q.name === name);
    if (g < 0) g = this.groups.push({ name, join: o.join ?? [], line: o.line === null ? null : this.colors[this.tint(o.line ?? mat, -1)] }) - 1;
    const c = this.tint(mat, o.lv ?? 2);
    this.scan(d, (i) => { this.col[i] = c; this.grp[i] = g; });
    return this;
  }
  /** gelap-terang di dalam grup yang sudah ada (terpotong rapi oleh tepi grup). */
  tone(names: string | string[], mat: string, lv: number, ...ds: string[]) {
    const gs = [names].flat().map((n) => this.groups.findIndex((q) => q.name === n)), c = this.tint(mat, lv);
    for (const d of ds) this.scan(d, (i) => { if (gs.includes(this.grp[i])) this.col[i] = c; });
    return this;
  }
  /** kisi piksel; hanya menimpa grup `on`. */
  stamp(rows: string[], x: number, y: number, pal: Record<string, RGB>, on: string[]) { this.stamps.push({ rows, x, y: y + this.top, pal, on }); return this; }

  render(): Uint8Array {
    const { w, h } = this, N = w * h;
    const G = new Int16Array(N).fill(-1), C = new Int32Array(N).fill(-1);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const cg = new Map<number, number>(), cc = new Map<number, number>();
      const each = (f: (i: number) => void) => { for (let b = 0; b < SS; b++) for (let a = 0; a < SS; a++) f((y * SS + b) * w * SS + x * SS + a); };
      each((i) => cg.set(this.grp[i], (cg.get(this.grp[i]) ?? 0) + 1));
      const g = [...cg].sort((a, b) => b[1] - a[1])[0][0];
      if (g < 0) continue;
      each((i) => { if (this.grp[i] === g) cc.set(this.col[i], (cc.get(this.col[i]) ?? 0) + 1); });
      G[y * w + x] = g;
      C[y * w + x] = [...cc].sort((a, b) => b[1] - a[1])[0][0];
    }
    // piksel yatim di dalam bidang ikut tetangganya
    for (let pass = 0; pass < 2; pass++) {
      const s = C.slice();
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        if (G[i] < 0) continue;
        const nb = [i - 1, i + 1, i - w, i + w].filter((j) => G[j] === G[i]);
        if (nb.length < 3 || nb.some((j) => s[j] === s[i])) continue;
        C[i] = s[nb[0]];
      }
    }
    const out = new Uint8Array(N * 4);
    const set = (i: number, c: RGB) => out.set([c[0], c[1], c[2], 255], i * 4);
    for (let i = 0; i < N; i++) if (G[i] >= 0) set(i, this.colors[C[i]]);
    for (const st of this.stamps) st.rows.forEach((r, yy) => [...r].forEach((ch, xx) => {
      const X = st.x + xx, Y = st.y + yy, c = st.pal[ch];
      if (!c || X < 0 || Y < 0 || X >= w || Y >= h) return;
      const g = G[Y * w + X];
      if (g >= 0 && st.on.includes(this.groups[g].name)) set(Y * w + X, c);
    }));
    // garis: di piksel yang berada di belakang, warnanya milik bidang depan
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      let top = -1;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X = x + dx, Y = y + dy;
        if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
        const g = G[Y * w + X];
        if (g > G[i] && g > top && this.groups[g].line && !(G[i] >= 0 && this.groups[g].join.includes(this.groups[G[i]].name))) top = g;
      }
      if (top >= 0) set(i, this.groups[top].line!);
    }
    return out;
  }
}
