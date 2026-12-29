/** Tekstur pixel-art prosedural. Kerapatan 32 px per unit dunia, sama dengan sprite. */
import * as THREE from "three";

export type RGB = [number, number, number];
export const hx = (s: string): RGB => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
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
export const h2 = (x: number, y: number, s = 0) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul((s | 0) + 11, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export const mod = (a: number, n: number) => ((a % n) + n) % n;
/** value noise yang bisa disambung dengan periode p. */
export function vnoise(x: number, y: number, p: number, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), a = x - xi, b = y - yi, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
  const x0 = mod(xi, p), x1 = mod(xi + 1, p), y0 = mod(yi, p), y1 = mod(yi + 1, p);
  return (h2(x0, y0, s) * (1 - u) + h2(x1, y0, s) * u) * (1 - v) + (h2(x0, y1, s) * (1 - u) + h2(x1, y1, s) * u) * v;
}
export const fbm = (x: number, y: number, p: number, s = 0) => vnoise(x, y, p, s) * 0.55 + vnoise(x * 2, y * 2, p * 2, s + 1) * 0.3 + vnoise(x * 4, y * 4, p * 4, s + 2) * 0.15;

export interface Tex { map: THREE.DataTexture; normal: THREE.DataTexture; w: number; h: number }
type Px = { c: RGB; h: number; e?: number };

export function finish(w: number, h: number, data: Uint8Array, srgb: boolean, repeat: boolean) {
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}
export function paint(w: number, h: number, fn: (x: number, y: number) => Px, repeat = true, bump = 1.6): Tex {
  const col = new Uint8Array(w * h * 4), nrm = new Uint8Array(w * h * 4), hh = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const p = fn(x, y);
      const i = ((h - 1 - y) * w + x) * 4;
      col[i] = p.c[0]; col[i + 1] = p.c[1]; col[i + 2] = p.c[2]; col[i + 3] = 255;
      hh[y * w + x] = p.h;
    }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const g = (a: number, b: number) => hh[mod(y + b, h) * w + mod(x + a, w)];
      const dx = (g(-1, 0) - g(1, 0)) * bump, dy = (g(0, 1) - g(0, -1)) * bump;
      const l = Math.hypot(dx, dy, 1);
      const i = ((h - 1 - y) * w + x) * 4;
      nrm[i] = (dx / l) * 127 + 128; nrm[i + 1] = (dy / l) * 127 + 128; nrm[i + 2] = (1 / l) * 127 + 128; nrm[i + 3] = 255;
    }
  return { map: finish(w, h, col, true, repeat), normal: finish(w, h, nrm, false, repeat), w, h };
}
export const pick = (r: RGB[], t: number): RGB => r[Math.max(0, Math.min(r.length - 1, Math.floor(t * r.length)))];

const STONE = ["#241c26", "#3a2e35", "#54443f", "#705d4e", "#8c7660", "#a99275", "#c6b08c"].map(hx);
const SLAB = ["#2c2430", "#46393f", "#635149", "#806b5a", "#9c866c", "#b8a283", "#d2bf9b"].map(hx);
const MOSS = ["#1b2a24", "#2b442c", "#416236", "#5f8240", "#87a350"].map(hx);
const DIRT = ["#1f1820", "#33272a", "#4a3932", "#614d3e", "#7a624c", "#937a5c"].map(hx);

/** bata candi berselang, ukuran acak, retak dan berlumut. */
export function brickTex(seed: number, size = 128, rowH = 16, moss = 0.3, pal = STONE): Tex {
  const rd = rng(seed);
  const rows = size / rowH;
  const cuts: number[][] = [];
  for (let r = 0; r < rows; r++) {
    const c = [Math.floor(rd() * 12)];
    while (c[c.length - 1] < size + c[0] - 20) c.push(c[c.length - 1] + rowH + 6 + Math.floor(rd() * rowH * 1.4));
    c[c.length - 1] = size + c[0];
    cuts.push(c);
  }
  return paint(size, size, (x, y) => {
    const r = Math.floor(y / rowH), ly = y % rowH;
    const c = cuts[r];
    const xx = x < c[0] ? x + size : x;
    let k = 0;
    while (k < c.length - 2 && xx >= c[k + 1]) k++;
    const lx = xx - c[k], bw = c[k + 1] - c[k];
    const id = h2(r, k, seed);
    const n = fbm(x / 8, y / 8, size / 8, seed);
    const chip = h2(x >> 1, y >> 1, seed + 5) > 0.82 && (lx < 3 || bw - lx < 3 || ly < 2);
    const joint = lx < 1 || ly < 1 || chip && (lx < 2 || ly < 2);
    const crack = Math.abs(vnoise(x / 10, y / 10, Math.ceil(size / 10), seed + 9) - 0.5) < 0.018 && id > 0.5;
    const mv = fbm(x / 14, y / 14, Math.ceil(size / 14), seed + 20) + (ly < 4 ? 0.12 : 0) + (joint ? 0.1 : 0);
    if (mv > 0.86 - moss * 0.6) return { c: pick(MOSS, 0.2 + n * 0.7 + (ly < 3 ? 0.2 : 0)), h: 0.8 + n * 0.5 };
    if (joint) return { c: pick(pal, 0.05 + n * 0.12), h: 0 };
    let t = 0.32 + id * 0.24 + (n - 0.5) * 0.55;
    if (ly < 3 || lx < 2) t += 0.15;
    if (ly > rowH - 3 || bw - lx < 2) t -= 0.17;
    if (crack) t -= 0.26;
    return { c: pick(pal, t), h: crack ? 0.3 : 0.75 + id * 0.3 + n * 0.35 };
  });
}

/** lantai pelataran sekeliling: ubin besar pecah + tanah. */
export function groundTex(seed: number, size = 256): Tex {
  return paint(size, size, (x, y) => {
    const T = 32;
    const row = Math.floor(y / T);
    const xx = mod(x + (row % 2) * 16, size);
    const lx = xx % T, ly = y % T;
    const id = h2(Math.floor(xx / T), row, seed);
    const n = fbm(x / 10, y / 10, Math.ceil(size / 10), seed);
    const big = fbm(x / 42, y / 42, Math.ceil(size / 42), seed + 3);
    if (big > 0.55 + id * 0.14 || id > 0.93) {
      const peb = h2(x >> 1, y >> 1, seed + 1);
      return { c: pick(DIRT, 0.18 + n * 0.62 + (peb > 0.92 ? 0.22 : 0)), h: 0.2 + n * 0.5 + (peb > 0.92 ? 0.5 : 0) };
    }
    const joint = lx < 1 || ly < 1;
    if (joint) return { c: pick(STONE, 0.06), h: 0 };
    let t = 0.26 + id * 0.2 + (n - 0.5) * 0.5;
    if (lx < 3 || ly < 3) t += 0.12;
    if (lx > T - 3 || ly > T - 3) t -= 0.12;
    return { c: pick(STONE, t), h: 0.8 + n * 0.3 };
  });
}

/** permukaan arena: lempeng batu + garis lapangan emas usang + mandala tengah. */
export function arenaTex(wu: number, hu: number, ppu = 32): Tex & { glow: THREE.DataTexture } {
  const w = wu * ppu, h = hu * ppu;
  const glow = new Uint8Array(w * h * 4);
  const cx = w / 2, cy = h / 2;
  const LINE = ["#6e4a22", "#a5742c", "#d6a544", "#f0cf78"].map(hx);
  const RED = ["#3a1a22", "#5a2628", "#7c3830", "#9c5240"].map(hx);
  const tex = paint(w, h, (x, y) => {
    const T = 40;
    const row = Math.floor(y / T);
    const off = (row % 2) * 20;
    const lx = (x + off) % T, ly = y % T;
    const id = h2(Math.floor((x + off) / T), row, 77);
    const n = fbm(x / 9, y / 9, 512, 5);
    const big = fbm(x / 60, y / 60, 512, 8);
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
    const rad = Math.hypot(dx, dy) / ppu, ang = Math.atan2(dy, dx);
    const ex = (w / 2 - Math.abs(dx)) / ppu, ey = (h / 2 - Math.abs(dy)) / ppu;
    // garis lapangan
    let line = false, red = false;
    const L = (v: number, at: number, t = 0.075) => Math.abs(v - at) < t;
    const inX = ex > 0.55, inY = ey > 0.55;
    if ((L(ex, 0.62) && inY) || (L(ey, 0.62) && inX)) line = true;
    if (L(Math.abs(dy) / ppu, 0, 0.05) && rad > 2.0 && inX) line = true;
    if (L(rad, 2.0) || L(rad, 1.72, 0.04)) line = true;
    // mandala: kelopak + aksara
    if (rad < 1.72) {
      const pet = 0.95 + 0.42 * Math.abs(Math.cos(ang * 4));
      if (L(rad, pet, 0.045)) line = true;
      if (L(rad, 0.42, 0.045)) line = true;
      red = rad < pet - 0.05 && rad > 0.46;
      if (rad > 1.45 && rad < 1.64) {
        const u = mod((ang / Math.PI) * 24, 1);
        if (u > 0.25 && u < 0.7) line = h2(Math.floor((ang / Math.PI) * 24), 3, 2) > 0.25;
      }
    }
    // kotak petarung di kedua ujung
    const bx = Math.abs(dx) / ppu, by = Math.abs(dy) / ppu - 3.4;
    if (Math.abs(by) < 1.62 && bx < 2.3) {
      if (L(Math.abs(by), 1.55) || L(bx, 2.22)) line = true;
      else if (Math.abs(by) < 1.38 && bx < 2.05) red = true;
    }
    const joint = lx < 1 || ly < 1;
    const crack = Math.abs(vnoise(x / 17, y / 17, 512, 31) - 0.5) < 0.012 && big > 0.42;
    let t = 0.4 + id * 0.16 + (n - 0.5) * 0.42 + (big - 0.5) * 0.35;
    if (lx < 3 || ly < 3) t += 0.09;
    if (lx > T - 3 || ly > T - 3) t -= 0.11;
    const edge = Math.min(ex, ey);
    if (edge < 0.25) t -= 0.08;
    const wear = fbm(x / 13, y / 13, 512, 44) * 0.6 + h2(x, y, 9) * 0.28 + big * 0.2;
    const gi = ((h - 1 - y) * w + x) * 4;
    glow[gi + 3] = 255;
    if (joint) t = 0.1;
    if (crack) t = 0.08;
    const hgt = joint || crack ? 0 : 0.7 + id * 0.15 + n * 0.3;
    if (big + (edge < 0.8 ? 0.13 : 0) > 0.74 && n > 0.42 && !joint) return { c: pick(MOSS, 0.15 + n * 0.75), h: hgt + 0.2 };
    if (line && !joint && !crack && wear < 0.66) {
      glow[gi] = 255; glow[gi + 1] = 255; glow[gi + 2] = 255;
      return { c: pick(LINE, 0.25 + n * 0.75), h: hgt - 0.25 };
    }
    if (red && wear < 0.6) return { c: joint ? hx("#25141c") : pick(RED, 0.15 + t * 0.85), h: hgt };
    return { c: pick(SLAB, t), h: hgt };
  }, false, 1.5);
  return { ...tex, glow: finish(w, h, glow, false, false) };
}

/** pita ukir sulur untuk pilar dan tepi arena (32 px tinggi). */
export function friezeTex(seed: number): Tex {
  const P = ["#2a1f28", "#4a3837", "#6f574a", "#97795c", "#bf9f74", "#e0c795"].map(hx);
  return paint(128, 32, (x, y) => {
    const n = fbm(x / 7, y / 7, 19, seed);
    if (y < 4 || y > 27) return { c: pick(P, 0.5 + (y === 0 || y === 28 ? 0.2 : 0) - (y === 3 || y === 31 ? 0.3 : 0) + (n - 0.5) * 0.4), h: y === 3 || y === 28 ? 0 : 1 };
    const u = ((x % 32) - 16) / 11, v = (y - 15.5) / 11;
    const flip = Math.floor(x / 32) % 2 ? -1 : 1;
    const r = Math.hypot(u, v), a = Math.atan2(v * flip, u);
    const sp = Math.abs(mod(r * 2.1 - a / (Math.PI * 2), 1) - 0.5);
    const on = (r < 1.05 && sp > 0.27) || Math.abs(v - Math.sin((x / 32) * Math.PI) * 0.9 * flip) < 0.14;
    return on ? { c: pick(P, 0.62 + (n - 0.5) * 0.5 - v * 0.14), h: 1 } : { c: pick(P, 0.14 + n * 0.16), h: 0.1 };
  });
}

/** kain batik kawung merah-emas untuk panji. */
export function bannerTex(): THREE.DataTexture {
  const w = 40, h = 128;
  const d = new Uint8Array(w * h * 4);
  const R = ["#3c0f20", "#64172a", "#8c2430", "#b03a38"].map(hx), G = ["#8a5a22", "#c98f34", "#f0c860"].map(hx);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = ((h - 1 - y) * w + x) * 4;
      const cut = h - 14 + Math.abs(x - w / 2 + 0.5) * 0.65 + (h2(x >> 1, 4) > 0.7 ? -5 : 0) + (h2(x >> 2, 9) > 0.8 ? -9 : 0);
      if (y > cut) continue;
      const n = h2(x >> 1, y >> 2, 3) * 0.3 + fbm(x / 6, y / 6, 30, 3) * 0.6;
      let c = pick(R, n + 0.18);
      const border = x < 4 || x >= w - 4 || y < 5;
      if (x === 3 || x === w - 4 || y === 4) c = hx("#2a0a18");
      else if (border) c = pick(G, n);
      else {
        const u = mod(x - 20, 16) - 8, v = mod(y, 16) - 8;
        const k = Math.hypot(Math.abs(u) - 4, Math.abs(v) - 4);
        const el = Math.abs(Math.abs(u) - Math.abs(v)) < 1.1 && k < 4.2;
        if (k < 4.3 && k > 3.0) c = pick(G, n);
        if (el) c = pick(G, n + 0.2);
      }
      if (Math.abs(y - 62) < 17 && Math.hypot(x - w / 2 + 0.5, y - 62) < 15) {
        const r = Math.hypot(x - w / 2 + 0.5, y - 62), a = Math.atan2(y - 62, x - w / 2 + 0.5);
        c = r > 13 ? hx("#2a0a18") : r < 5 + 5 * Math.abs(Math.cos(a * 4)) ? pick(G, 0.4 + n) : pick(R, 0.1);
      }
      d.set([...c, 255], i);
    }
  const t = finish(w, h, d, true, false);
  t.minFilter = THREE.NearestMipmapLinearFilter;
  return t;
}

/** gumpalan daun / sulur untuk billboard. */
export function foliageTex(kind: "vine" | "fern" | "grass", seed: number): THREE.DataTexture {
  const w = kind === "vine" ? 32 : 40, h = kind === "vine" ? 128 : 32;
  const d = new Uint8Array(w * h * 4);
  const rd = rng(seed);
  const G = ["#14231f", "#223c2a", "#365a30", "#547c3a", "#7fa548", "#b3c868"].map(hx);
  const put = (x: number, y: number, t: number) => {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    d.set([...pick(G, t), 255], ((h - 1 - y) * w + x) * 4);
  };
  if (kind === "vine") {
    for (let s = 0; s < 5; s++) {
      let x = 5 + rd() * (w - 10);
      const L = 50 + rd() * 76;
      const ph = rd() * 9;
      for (let y = 0; y < L; y++) {
        const X = x + Math.sin(y / 11 + ph) * 2.2;
        put(X, y, 0.12);
        if (y % 4 === 0) {
          const sd = rd() > 0.5 ? 1 : -1;
          const t = 0.3 + rd() * 0.5;
          for (const [a, b, q] of [[1, 0, 0], [2, 0, 0.12], [2, 1, 0], [3, 1, 0.12], [1, 1, -0.15], [2, 2, -0.18]]) put(X + sd * a, y + b, t + q);
        }
      }
    }
  } else {
    const blades = kind === "fern" ? 11 : 18;
    for (let b = 0; b < blades; b++) {
      const a = ((b + 0.5) / blades - 0.5) * (kind === "fern" ? 2.5 : 1.7);
      const L = (kind === "fern" ? 17 : 10) + rd() * 9;
      for (let i = 0; i < L; i++) {
        const t = i / L;
        const X = w / 2 + Math.sin(a) * i * 1.05 + (kind === "grass" ? (b / blades - 0.5) * 22 : 0), Y = h - 1 - Math.cos(a) * i + t * t * Math.abs(a) * 8;
        put(X, Y, 0.18 + t * 0.6 + rd() * 0.1);
        if (kind === "fern" && i % 2 === 0) for (const s of [-1, 1]) { put(X + s, Y + 1, 0.35 + t * 0.35); if (t < 0.75) put(X + s * 2, Y + 2, 0.22 + t * 0.3); }
      }
    }
  }
  return finish(w, h, d, true, false);
}

/** gobo jendela: pola cahaya yang diproyeksikan lampu utama. */
export function goboTex(): THREE.CanvasTexture {
  const S = 1024;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  g.fillStyle = "#6e6a78";
  g.fillRect(0, 0, S, S);
  g.filter = "blur(5px)";
  const rd = rng(5);
  const win = (cx: number, cy: number, w: number, h: number, cols: number, rows: number) => {
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        const pw = w / cols, ph = h / rows;
        const k = 226 + rd() * 29;
        g.fillStyle = `rgb(${k},${k * 0.96},${k * 0.88})`;
        g.fillRect(cx - w / 2 + i * pw + pw * 0.06, cy - h / 2 + j * ph + ph * 0.05, pw * 0.88, ph * 0.9);
      }
  };
  win(116, 540, 226, 520, 3, 4);
  win(384, 540, 236, 500, 3, 4);
  win(657, 555, 236, 520, 3, 4);
  win(930, 540, 226, 520, 3, 4);
  // bayangan daun beringin
  g.filter = "blur(4px)";
  g.fillStyle = "rgba(100,96,110,.85)";
  for (let i = 0; i < 95; i++) {
    const t = rd();
    const x = 30 + t * 270 + rd() * 90, y = 300 + rd() * 210 * (1 - t * 0.5);
    g.save();
    g.translate(x, y);
    g.rotate(rd() * 6.28);
    g.beginPath();
    g.ellipse(0, 0, 16 + rd() * 14, 6 + rd() * 5, 0, 0, 6.3);
    g.fill();
    g.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  return t;
}

/** retakan / hangus untuk decal tanah. r = bentuk gelap, g = bara menyala. */
export function crackTex(seed: number): THREE.DataTexture {
  const S = 160;
  const d = new Uint8Array(S * S * 4);
  const rd = rng(seed);
  const dark = new Float32Array(S * S), hot = new Float32Array(S * S);
  const plot = (x: number, y: number, r: number, v: number) => {
    for (let a = -3; a <= 3; a++)
      for (let b = -3; b <= 3; b++) {
        const X = Math.round(x + a), Y = Math.round(y + b);
        if (X < 0 || Y < 0 || X >= S || Y >= S) continue;
        const k = Math.hypot(a, b);
        if (k <= r) { dark[Y * S + X] = 1; if (k <= r - 0.7) hot[Y * S + X] = Math.max(hot[Y * S + X], v); }
      }
  };
  const branch = (x: number, y: number, a: number, L: number, r: number) => {
    for (let i = 0; i < L; i++) {
      a += (rd() - 0.5) * 0.75;
      x += Math.cos(a);
      y += Math.sin(a);
      const t = i / L;
      plot(x, y, r * (1 - t) + 0.5, 1 - t * 0.55);
      if (rd() < 0.055 && r > 0.9) branch(x, y, a + (rd() > 0.5 ? 0.9 : -0.9), L * 0.42 * (1 - t), r * 0.65);
    }
  };
  for (let i = 0; i < 9; i++) branch(S / 2, S / 2, (i / 9) * 6.283 + rd() * 0.4, 48 + rd() * 26, 2.3);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const i = y * S + x;
      const r = Math.hypot(x - S / 2, y - S / 2) / (S / 2);
      const n = fbm(x / 9, y / 9, 40, seed);
      const burn = Math.max(0, 1 - r * 1.55 + (n - 0.5) * 0.9);
      d.set([Math.min(1, dark[i] + 0) * 255, hot[i] * 255, Math.min(1, Math.floor(burn * 5) / 4) * 255, 255], i * 4);
    }
  const t = finish(S, S, d, false, false);
  return t;
}

/** cincin mantra untuk pemanggilan dan pengisian tenaga. */
export function sigilTex(): THREE.DataTexture {
  const S = 160;
  const d = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const dx = x + 0.5 - S / 2, dy = y + 0.5 - S / 2;
      const r = Math.hypot(dx, dy) / (S / 2), a = Math.atan2(dy, dx) / (Math.PI * 2) + 0.5;
      let v = 0;
      const L = (q: number, t = 0.011) => Math.abs(r - q) < t;
      if (L(0.96) || L(0.76) || L(0.72, 0.007) || L(0.3)) v = 1;
      if (r > 0.79 && r < 0.93) {
        const k = Math.floor(a * 28), u = mod(a * 28, 1), q = (r - 0.79) / 0.14;
        const b = Math.floor(h2(k, 1, 4) * 6);
        const pat = [u > 0.2 && u < 0.36, q > 0.4 && q < 0.56 && u > 0.15 && u < 0.8, u > 0.62 && u < 0.78 && q > 0.2, q > 0.78 && u > 0.2 && u < 0.8, Math.hypot(u - 0.5, q - 0.5) < 0.2, q < 0.2 && u > 0.2 && u < 0.75];
        if (pat[b] || pat[(b + 2) % 6]) v = 0.95;
      }
      const pet = 0.45 + 0.25 * Math.abs(Math.cos(a * Math.PI * 8));
      if (L(pet, 0.012)) v = 0.9;
      const pet2 = 0.32 + 0.14 * Math.abs(Math.sin(a * Math.PI * 8));
      if (L(pet2, 0.01)) v = 0.7;
      if (r < 0.28) v = Math.max(v, Math.abs(Math.cos(a * Math.PI * 8)) * 0.5 * (r > 0.1 ? 1 : 0) > 0.42 ? 0.7 : 0);
      d.set([v * 255, v * 255, v * 255, v * 255], (y * S + x) * 4);
    }
  return finish(S, S, d, false, false);
}
