/**
 * SATWA 3D PIKSEL: monster duel yang badannya jaring 3D sungguhan, bukan lembar gambar.
 *  1. Badan bertulang (bulu tubuh, kepala, tanduk) dan lembaran lentur (bulu sayap, pita, asap) dihitung ulang tiap frame.
 *  2. Dirender 3x lebih rapat ke kisi yang dikunci ke tubuhnya; tiap piksel memilih warna terbanyak dari 9 contoh, jadi tidak ada warna campuran.
 *  3. Garis tepi satu piksel di sisi dalam siluet, warnanya mengikuti bahan.
 *  Bentuk dan warnanya milik tiap monster (lihat beluhima.ts); berkas ini hanya alat dan perendernya.
 */
import * as THREE from "three";
import type { Hidup, SheetMeta } from "../sprite";
import { mPilih } from "./piksel";

export type V3 = [number, number, number];
export const jumlah = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const satuan = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const silang = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const titik = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const antara = (a: number, b: number, k: number) => a + (b - a) * k;
export const jepit = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const acak = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

/** delapan tahap dari gelap ke terang, garis tepi, dan nyala (0 = hanya diterangi lampu). `garis`: 1 digaris, 2 hanya diteduhkan. */
export interface Bahan { w: string[]; tepi: string; nyala?: number }
export interface Info { bahan: number; bagian: number; geser?: number; pola?: number }

/** kumpulan segitiga; dipakai untuk badan bertulang maupun lembaran. */
export class Jaring {
  p: number[] = []; n: number[] = []; uv: number[] = []; info: number[] = []; tulang: number[] = []; idx: number[] = [];
  get banyak() { return this.p.length / 3; }
  titik(p: V3, n: V3, u: number, v: number, i: Info, tulang = 0) { this.p.push(...p); this.n.push(...n); this.uv.push(u, v); this.info.push(i.bahan, i.bagian, i.geser ?? 0, i.pola ?? 0); this.tulang.push(tulang); return this.banyak - 1; }
  /** elips; `u,v` tidak dipakai, warnanya dari letak dan arah permukaan. */
  elips(c: V3, r: V3, i: Info, tulang: number, a = 28, b = 18) {
    const o = this.banyak; for (let y = 0; y <= b; y++) for (let x = 0; x <= a; x++) { const t = (y / b) * Math.PI, f = (x / a) * Math.PI * 2, q: V3 = [Math.sin(t) * Math.sin(f), Math.cos(t), Math.sin(t) * Math.cos(f)]; this.titik([c[0] + q[0] * r[0], c[1] + q[1] * r[1], c[2] + q[2] * r[2]], satuan([q[0] / r[0], q[1] / r[1], q[2] / r[2]]), 0, 0, i, tulang); }
    for (let y = 0; y < b; y++) for (let x = 0; x < a; x++) { const k = o + y * (a + 1) + x; this.idx.push(k, k + a + 1, k + 1, k + 1, k + a + 1, k + a + 2); }
  }
  /** sejumput bulu: helai runcing dari permukaan. Arah cahayanya tetap milik permukaan itu, jadi seluruh badan satu bidang. */
  jumput(akar: V3, arah: V3, n: V3, panjang: number, lebar: number, i: Info, tulang: number, angkat = 0.2) {
    const d = satuan(jumlah(arah, n, angkat)), s = satuan(silang(d, n)), m = this.banyak;
    for (const [t, w] of [[0, 0.55], [0.4, 1], [0.75, 0.62]]) for (const q of [-1, 1]) this.titik(jumlah(jumlah(akar, d, t * panjang), s, q * w * lebar * 0.5), n, q * w, t, i, tulang);
    this.titik(jumlah(akar, d, panjang), n, 0, 1, i, tulang); this.idx.push(m, m + 1, m + 2, m + 1, m + 3, m + 2, m + 2, m + 3, m + 4, m + 3, m + 5, m + 4, m + 4, m + 5, m + 6);
  }
  /** batang kristal bersegi yang meruncing; tiap bidangnya datar. */
  kristal(P: V3[], R: number[], i: Info, tulang: number, segi = 5) {
    const cincin = P.map((p, k) => { const d = satuan(jumlah(P[Math.min(P.length - 1, k + 1)], P[Math.max(0, k - 1)], -1)), a = satuan(silang(d, Math.abs(d[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1])), b = silang(d, a); return Array.from({ length: segi }, (_, j) => { const f = (j / segi) * Math.PI * 2 + 0.4; return jumlah(jumlah(p, a, Math.cos(f) * R[k]), b, Math.sin(f) * R[k]); }); });
    for (let k = 0; k < P.length - 1; k++) for (let j = 0; j < segi; j++) {
      const a = cincin[k][j], b = cincin[k][(j + 1) % segi], c = cincin[k + 1][j], e = cincin[k + 1][(j + 1) % segi]; let n = satuan(silang(jumlah(b, a, -1), jumlah(R[k + 1] > 0.006 ? c : P[k + 1], a, -1))); if (titik(n, jumlah(a, P[k], -1)) < 0) n = [-n[0], -n[1], -n[2]];
      const o = this.banyak, u = (j % 2) * 2 - 1; this.titik(a, n, u, k / (P.length - 1), i, tulang); this.titik(b, n, u, k / (P.length - 1), i, tulang); this.titik(c, n, u, (k + 1) / (P.length - 1), i, tulang); this.titik(e, n, u, (k + 1) / (P.length - 1), i, tulang); this.idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
    }
  }
  geometri(lentur = false) {
    const g = new THREE.BufferGeometry(), at = (n: string, d: number[], k: number) => { const a = new THREE.BufferAttribute(new Float32Array(d), k); if (lentur) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); };
    at("position", this.p, 3); at("normal", this.n, 3); at("aUv", this.uv, 2); at("aInfo", this.info, 4); at("aTulang", this.tulang, 1); at("aPita", new Array(this.banyak * 4).fill(0), 4); g.setIndex(this.idx); return g;
  }
}

/* ---------- lembaran lentur: bulu dan pita ---------- */
const BARIS = 8, KOLOM = 3;
/** bentuk bulu: lebar relatif di sepanjang helai. */
const profil = (t: number, runcing: number) => (t < 0.12 ? antara(0.42, 0.7, t / 0.12) : t < runcing ? antara(0.7, 1, Math.sin(((t - 0.12) / (runcing - 0.12)) * Math.PI * 0.5)) : Math.max(0.02, 1 - ((t - runcing) / (1 - runcing)) ** 1.25));
export interface Helai { akar: V3; arah: V3; muka: V3; panjang: number; lebar: number; /** lengkung ke samping dan ke muka, sebagai bagian dari panjangnya. */ lentik?: number; cekung?: number; runcing?: number }
export class Lembaran {
  private j = new Jaring(); private ke = 0; geo!: THREE.BufferGeometry; private daftar: { mulai: number; jenis: "bulu" | "pita"; n: number }[] = [];
  /** daftarkan dulu semua lembar; jumlah dan urutannya tetap. */
  bulu(i: Info) { const m = this.j.banyak; for (let y = 0; y < BARIS; y++) for (let x = 0; x < KOLOM; x++) this.j.titik([0, 0, 0], [0, 0, 1], x - 1, y / (BARIS - 1), i); for (let y = 0; y < BARIS - 1; y++) for (let x = 0; x < KOLOM - 1; x++) { const a = m + y * KOLOM + x; this.j.idx.push(a, a + 1, a + KOLOM, a + 1, a + KOLOM + 1, a + KOLOM); } this.daftar.push({ mulai: m, jenis: "bulu", n: BARIS }); return this.daftar.length - 1; }
  pita(i: Info, n: number) { const m = this.j.banyak; for (let y = 0; y < n; y++) for (const x of [-1, 1]) this.j.titik([0, 0, 0], [0, 0, 1], x, y / (n - 1), i); for (let y = 0; y < n - 1; y++) { const a = m + y * 2; this.j.idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } this.daftar.push({ mulai: m, jenis: "pita", n }); return this.daftar.length - 1; }
  jadi() { this.geo = this.j.geometri(true); return this.geo; }
  private tulis(k: number, p: V3, n: V3) { const P = this.geo.attributes.position.array as Float32Array, N = this.geo.attributes.normal.array as Float32Array; P[k * 3] = p[0]; P[k * 3 + 1] = p[1]; P[k * 3 + 2] = p[2]; N[k * 3] = n[0]; N[k * 3 + 1] = n[1]; N[k * 3 + 2] = n[2]; }
  aturBulu(id: number, h: Helai, M: (p: V3) => V3, R: (n: V3) => V3) {
    const { mulai } = this.daftar[id], s = satuan(silang(h.arah, h.muka)), l = h.lentik ?? 0, c = h.cekung ?? 0;
    for (let y = 0; y < BARIS; y++) {
      const t = y / (BARIS - 1), w = profil(t, h.runcing ?? 0.66) * h.lebar * 0.5, pusat = jumlah(jumlah(jumlah(h.akar, h.arah, t * h.panjang), s, l * h.panjang * t * t), h.muka, c * h.panjang * t * t);
      for (let x = 0; x < KOLOM; x++) this.tulis(mulai + y * KOLOM + x, M(jumlah(jumlah(pusat, s, (x - 1) * w), h.muka, x === 1 ? h.lebar * 0.07 : 0)), R(satuan(jumlah(h.muka, s, (x - 1) * 0.5))));
    }
  }
  /** pita selalu memperlihatkan lebarnya ke kamera. */
  aturPita(id: number, P: V3[], lebar: (t: number) => number) {
    const { mulai, n } = this.daftar[id], T = this.geo.attributes.aPita.array as Float32Array;
    for (let y = 0; y < n; y++) { const d = satuan(jumlah(P[Math.min(n - 1, y + 1)], P[Math.max(0, y - 1)], -1)), w = lebar(y / (n - 1)); for (const x of [0, 1]) { const k = mulai + y * 2 + x; this.tulis(k, P[y], [0, 0, 1]); T[k * 4] = d[0]; T[k * 4 + 1] = d[1]; T[k * 4 + 2] = d[2]; T[k * 4 + 3] = (x * 2 - 1) * w; } }
  }
  selesai() { for (const n of ["position", "normal", "aPita"]) this.geo.attributes[n].needsUpdate = true; }
}

/* ---------- perender ---------- */
const S = 3, layarV = "void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }";
const lin = (s: string) => { const c = new THREE.Color(s); return [c.r, c.g, c.b]; };
export interface Ukuran { w: number; h: number; ox: number; oy: number; ppu: number; besar: number }
/** `cat` = GLSL yang mengisi `m` (bahan), `t` (tahap 0..7), dan boleh `discard`. Tersedia: pola, u (samping -1..1), v (pangkal ke ujung), L (letak asal), n (arah di layar), c (terang), uT, uA (angka bebas). */
function mBentuk(z: Ukuran, tulang: number, cat: string, bebas = false) {
  const f = (x: number) => x.toFixed(4), pm = bebas ? "uZ.z" : f(z.ppu * z.besar), letak = bebas ? "uZ.xy" : `vec2(${f(z.ox)}, ${f(z.h - z.oy)})`;
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, side: THREE.DoubleSide,
    uniforms: { uB: { value: Array.from({ length: tulang }, () => new THREE.Matrix4()) }, uKanan: { value: new THREE.Vector3() }, uAtas: { value: new THREE.Vector3() }, uKam: { value: new THREE.Vector3() }, uT: { value: 0 }, uA: { value: new THREE.Vector4() }, ...(bebas ? { uZ: { value: new THREE.Vector3() } } : {}) },
    vertexShader: /* glsl */ `
      in vec2 aUv; in vec4 aInfo, aPita; in float aTulang; uniform mat4 uB[${tulang}]; uniform vec3 uKanan, uAtas, uKam;${bebas ? " uniform vec3 uZ;" : ""}
      out vec2 vU; out vec3 vN, vL; out float vD; flat out vec4 vI;
      void main(){
        mat4 M = uB[int(aTulang)]; vec3 p = (M * vec4(position, 1.0)).xyz, n = normalize(mat3(M) * normal);
        if (aPita.w != 0.0) { vec3 s = cross(aPita.xyz, uKam); p += s / max(length(s), 0.05) * aPita.w; n = normalize(uKam + uAtas * 0.35 + s * sign(aPita.w) * 0.6); }
        vU = aUv; vI = aInfo; vL = position; vN = vec3(dot(n, uKanan), dot(n, uAtas), dot(n, uKam)); vD = dot(p, uKam) * ${pm};
        gl_Position = vec4((vec2(dot(p, uKanan), dot(p, uAtas)) * ${pm} + ${letak}) / vec2(${f(z.w)}, ${f(z.h)}) * 2.0 - 1.0, -vD / ${bebas ? "4000.0" : "500.0"}, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      precision highp float; uniform float uT; uniform vec4 uA; in vec2 vU; in vec3 vN, vL; in float vD; flat in vec4 vI;
      layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1;
      float hs(float x){ return fract(sin(x * 127.1) * 43758.5453); }
      float hs2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hs2(i), hs2(i + vec2(1, 0)), f.x), mix(hs2(i + vec2(0, 1)), hs2(i + vec2(1, 1)), f.x), f.y); }
      void main(){
        vec3 n = normalize(vN), L = vL; if (n.z < 0.0) n = -n; float u = vU.x, v = vU.y, c = dot(n, normalize(vec3(-0.5, 0.62, 0.6))), pudar = 0.0; int pola = int(vI.w + 0.5); float m = vI.x, t = 2.1 + c * 3.0 + vI.z, garis = 1.0;
        ${cat}
        o0 = vec4((m * 8.0 + clamp(floor(t + 0.5), 0.0, 7.0) + 1.0) / 255.0, vI.y / 255.0, (garis * 16.0 + floor(clamp(pudar, 0.0, 1.0) * 15.0)) / 255.0, 1.0);
        o1 = vec4(n.x, n.y, vD, 1.0);
      }`,
  });
}
function mTinta(bahan: Bahan[]) {
  const pal = [[0, 0, 0, 0], ...bahan.flatMap((b) => b.w.map((w) => [...lin(w), b.nyala ?? 0]))], tepi = bahan.map((b) => [...lin(b.tepi), (b.nyala ?? 0) * 0.5]), v4 = (q: number[]) => new THREE.Vector4(q[0], q[1], q[2], q[3]);
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, vertexShader: layarV, uniforms: { a: { value: null }, b: { value: null }, pal: { value: pal.map(v4) }, tepi: { value: tepi.map(v4) } },
    fragmentShader: /* glsl */ `
      precision highp float; uniform sampler2D a, b; uniform vec4 pal[${pal.length}], tepi[${tepi.length}]; layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1;
      int id(vec4 c){ return int(c.r * 255.0 + 0.5); } float papan(ivec2 p){ int x = p.x & 3, y = p.y & 3, q = x ^ y; return (float(((q & 1) << 3) | ((y & 1) << 2) | (q & 2) | ((y & 2) >> 1)) + 0.5) / 16.0; }
      vec4 ambil(ivec2 p){ ivec2 z = textureSize(a, 0); if (p.x < 0 || p.y < 0 || p.x >= z.x || p.y >= z.y) return vec4(0.0); vec4 c = texelFetch(a, p, 0); float f = mod(floor(c.b * 255.0 + 0.5), 16.0) / 15.0; return f > papan(p) ? vec4(0.0) : c; }
      int teman(ivec2 p){ int n = 0; for (int i = 0; i < 4; i++) n += ambil(p + ivec2(i == 0 ? -1 : i == 1 ? 1 : 0, i == 2 ? -1 : i == 3 ? 1 : 0)).a > 0.5 ? 1 : 0; return n; }
      void main(){
        ivec2 p = ivec2(gl_FragCoord.xy); vec4 A = ambil(p), B = texelFetch(b, p, 0); o0 = vec4(0.0); o1 = vec4(0.5, 0.5, 0.0, 1.0); if (A.a < 0.5) return;
        float g0 = floor(A.b * 255.0 / 16.0 + 0.001); if (g0 > 0.5 && teman(p) < 2) return; // piksel yatim = sisa pembulatan
        int h = id(A), bh = (h - 1) / 8, th = (h - 1) - bh * 8; vec4 w = pal[h]; float garis = 0.0, dalam = 0.0;
        for (int i = 0; i < 4; i++) {
          ivec2 q = p + ivec2(i == 0 ? -1 : i == 1 ? 1 : 0, i == 2 ? -1 : i == 3 ? 1 : 0); vec4 N = ambil(q); if (N.a < 0.5) { if (g0 > 0.5) garis = 1.0; continue; }
          if (abs(N.g - A.g) < 0.002) continue; float dz = B.z - texelFetch(b, q, 0).z; if (dz < 0.25) continue; if (g0 > 0.5 && g0 < 1.5) garis = 1.0; else if (g0 > 1.5) dalam = 1.0;
        }
        if (garis > 0.5) w = tepi[bh]; else if (dalam > 0.5) w = pal[1 + bh * 8 + max(0, th - 2)];
        o0 = vec4(w.rgb, 1.0); o1 = vec4(B.xy * 0.24 + 0.5, w.a, 1.0);
      }`,
  });
}

/** `foto`: bidik titik milik satu tulang dari sudut mana pun; `rapat` = piksel per satuan badan. */
export interface Cuplik { warna: THREE.Texture; arah: THREE.Texture; /** g = nomor bagian badan. */ bagian: THREE.Texture; foto(yaw: number, pitch: number, tulang: number, titik: V3, rapat: number, geser?: [number, number]): void; buang(): void }
export interface Rangka { /** satu matriks tiap tulang; tulang 0 = badan model apa adanya. */ tulang: THREE.Matrix4[]; angka: THREE.Vector4 }
export interface KlipSatwa { count: number; fps: number; loop: boolean }
/** satu satwa: jaring bertulang + lembaran + perendernya. Dipakai Actor lewat antarmuka `Hidup`. */
export abstract class Satwa implements Hidup {
  readonly meta: SheetMeta; protected R: Rangka; protected T = 0;
  private g: THREE.WebGLRenderTarget; private p: THREE.WebGLRenderTarget; private out: THREE.WebGLRenderTarget; private bay: THREE.WebGLRenderTarget;
  private jaring = new THREE.Scene(); private layar = new THREE.Scene(); private bidang: THREE.Mesh; private kam = new THREE.Camera(); private bentuk: THREE.ShaderMaterial; private pilih = mPilih(); private tinta: THREE.ShaderMaterial; private geo: THREE.BufferGeometry[];
  constructor(private r: THREE.WebGLRenderer, private z: Ukuran, bahan: Bahan[], tulang: number, private cat: string, geo: THREE.BufferGeometry[], klip: Record<string, KlipSatwa>) {
    this.R = { tulang: Array.from({ length: tulang }, () => new THREE.Matrix4()), angka: new THREE.Vector4() }; this.geo = geo;
    this.bentuk = mBentuk(z, tulang, cat); this.tinta = mTinta(bahan); this.bentuk.uniforms.uB.value = this.R.tulang; this.bentuk.uniforms.uA.value = this.R.angka;
    for (const q of geo) { const m = new THREE.Mesh(q, this.bentuk); m.frustumCulled = false; this.jaring.add(m); } this.jaring.matrixWorldAutoUpdate = false;
    const buat = (w: number, h: number, dalam: boolean) => { const t = new THREE.WebGLRenderTarget(w, h, { count: 2, depthBuffer: dalam, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, generateMipmaps: false }); t.textures[1].type = THREE.HalfFloatType; return t; };
    const akhir = () => { const t = new THREE.WebGLRenderTarget(z.w, z.h, { count: 2, depthBuffer: false, generateMipmaps: false }); t.textures[0].colorSpace = THREE.SRGBColorSpace; t.textures[0].magFilter = t.textures[0].minFilter = THREE.LinearFilter; t.textures[1].magFilter = t.textures[1].minFilter = THREE.NearestFilter; return t; };
    this.g = buat(z.w * S, z.h * S, true); this.p = buat(z.w, z.h, false); this.out = akhir(); this.bay = akhir();
    this.bidang = new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), this.pilih); this.bidang.frustumCulled = false; this.layar.add(this.bidang);
    this.pilih.uniforms.a.value = this.g.textures[0]; this.pilih.uniforms.b.value = this.g.textures[1]; this.tinta.uniforms.a.value = this.p.textures[0]; this.tinta.uniforms.b.value = this.p.textures[1];
    this.meta = { w: z.w, h: z.h, ox: z.ox, oy: z.oy, cols: 1, dirs: 1, ppu: z.ppu, anims: Object.fromEntries(Object.entries(klip).map(([n, k]) => [n, { start: 0, ...k }])) };
  }
  get color() { return this.out.textures[0]; }
  get aux() { return this.out.textures[1]; }
  get bayangan() { return this.bay.textures[0]; }
  abstract pose(klip: string, t: number, dt: number, kedip?: boolean, pos?: THREE.Vector3, hadap?: number): void;
  render(yaw: number, pitch: number, cahaya?: number) {
    const r = this.r, rt = r.getRenderTarget(), auto = r.autoClear, bay = r.shadowMap.autoUpdate, c = new THREE.Color(), al = r.getClearAlpha(); r.getClearColor(c); r.setClearColor(0, 0); r.autoClear = true; r.shadowMap.autoUpdate = false;
    this.bentuk.uniforms.uT.value = this.T; this.gambar(yaw, 0.04 + pitch * 1.15, this.out); if (cahaya !== undefined) this.gambar(cahaya, 0, this.bay);
    r.setRenderTarget(rt); r.setClearColor(c, al); r.autoClear = auto; r.shadowMap.autoUpdate = bay;
  }
  private gambar(a: number, pitch: number, ke: THREE.WebGLRenderTarget) {
    const c = Math.cos(a), s = Math.sin(a), cp = Math.cos(pitch), sp = Math.sin(pitch), u = this.bentuk.uniforms, R = this.r; u.uKanan.value.set(c, 0, s); u.uKam.value.set(-s * cp, sp, c * cp); u.uAtas.value.set(s * sp, cp, -c * sp);
    R.setRenderTarget(this.g); R.render(this.jaring, this.kam); for (const [m, t] of [[this.pilih, this.p], [this.tinta, ke]] as const) { this.bidang.material = m; R.setRenderTarget(t); R.render(this.layar, this.kam); }
  }
  /** bidikan dekat: badan yang sama difoto ulang dengan kisi piksel sendiri, jadi sebesar apa pun di layar pikselnya tetap halus. */
  cuplik(w: number, h: number): Cuplik {
    const r = this.r, m = mBentuk({ ...this.z, w, h }, this.R.tulang.length, this.cat, true), u = m.uniforms, buat = (x: number, y: number, dalam: boolean) => { const t = new THREE.WebGLRenderTarget(x, y, { count: 2, depthBuffer: dalam, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, generateMipmaps: false }); t.textures[1].type = THREE.HalfFloatType; return t; };
    const g = buat(w * S, h * S, true), p = buat(w, h, false), out = new THREE.WebGLRenderTarget(w, h, { count: 2, depthBuffer: false, generateMipmaps: false, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter }); out.textures[0].colorSpace = THREE.SRGBColorSpace;
    u.uB.value = this.R.tulang; u.uA.value = this.R.angka; const K = u.uKanan.value as THREE.Vector3, A = u.uAtas.value as THREE.Vector3, D = u.uKam.value as THREE.Vector3, q = new THREE.Vector3();
    return {
      warna: out.textures[0], arah: out.textures[1], bagian: p.textures[0],
      foto: (yaw, pitch, tulang, titik, rapat, geser = [0, 0]) => {
        const c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), pm = rapat * this.z.besar; K.set(c, 0, s); D.set(-s * cp, sp, c * cp); A.set(s * sp, cp, -c * sp); q.set(...titik).applyMatrix4(this.R.tulang[tulang]);
        u.uT.value = this.T; u.uZ.value.set(Math.round(w / 2 + geser[0] * w - q.dot(K) * pm), Math.round(h / 2 + geser[1] * h - q.dot(A) * pm), pm);
        const rt = r.getRenderTarget(), auto = r.autoClear, bay = r.shadowMap.autoUpdate, warna = new THREE.Color(), al = r.getClearAlpha(); r.getClearColor(warna); r.setClearColor(0, 0); r.autoClear = true; r.shadowMap.autoUpdate = false;
        const J = this.jaring.children as THREE.Mesh[], a0 = this.pilih.uniforms.a.value, b0 = this.pilih.uniforms.b.value, a1 = this.tinta.uniforms.a.value, b1 = this.tinta.uniforms.b.value; for (const o of J) o.material = m; r.setRenderTarget(g); r.render(this.jaring, this.kam); for (const o of J) o.material = this.bentuk;
        this.pilih.uniforms.a.value = g.textures[0]; this.pilih.uniforms.b.value = g.textures[1]; this.tinta.uniforms.a.value = p.textures[0]; this.tinta.uniforms.b.value = p.textures[1];
        for (const [x, t] of [[this.pilih, p], [this.tinta, out]] as const) { this.bidang.material = x; r.setRenderTarget(t); r.render(this.layar, this.kam); }
        this.pilih.uniforms.a.value = a0; this.pilih.uniforms.b.value = b0; this.tinta.uniforms.a.value = a1; this.tinta.uniforms.b.value = b1; r.setRenderTarget(rt); r.setClearColor(warna, al); r.autoClear = auto; r.shadowMap.autoUpdate = bay;
      },
      buang: () => { for (const t of [g, p, out]) t.dispose(); m.dispose(); },
    };
  }
  /** potret rapat untuk pahatan Kartu Suci (tools/kartu): arah permukaan, dalamnya (piksel), bagian, dan warna. Baris atas dulu. */
  cetakan(yaw: number, pitch: number, kali: number, bahan: Bahan[], cat: string) {
    const z = Object.fromEntries(Object.entries(this.z).map(([n, x]) => [n, n === "besar" ? x : x * kali])) as unknown as Ukuran, r = this.r, m = mBentuk(z, this.R.tulang.length, cat), u = m.uniforms, t = new THREE.WebGLRenderTarget(z.w, z.h, { count: 2, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter }); t.textures[1].type = THREE.FloatType;
    u.uB.value = this.R.tulang; u.uA.value = this.R.angka; u.uT.value = this.T; const c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch); u.uKanan.value.set(c, 0, s); u.uKam.value.set(-s * cp, sp, c * cp); u.uAtas.value.set(s * sp, cp, -c * sp);
    for (const q of this.jaring.children) (q as THREE.Mesh).material = m; r.setClearColor(0, 0); r.setRenderTarget(t); r.clear(); r.render(this.jaring, this.kam); const a = new Uint8Array(z.w * z.h * 4), b = new Float32Array(z.w * z.h * 4); r.readRenderTargetPixels(t, 0, 0, z.w, z.h, a, undefined, 0); r.readRenderTargetPixels(t, 0, 0, z.w, z.h, b, undefined, 1); r.setRenderTarget(null);
    for (const q of this.jaring.children) (q as THREE.Mesh).material = this.bentuk; t.dispose(); m.dispose();
    const N = z.w * z.h, o = new Uint8Array(N * 8), hex = bahan.map((q) => q.w.map((w) => parseInt(w.slice(1), 16)));
    for (let y = 0, i = 0; y < z.h; y++) for (let x = 0; x < z.w; x++, i++) { const j = ((z.h - 1 - y) * z.w + x) * 4; if (!a[j + 3]) continue; const h = a[j] - 1, w = hex[h >> 3][h & 7], d = Math.round(b[j + 2] / kali * 40 + 32768); o.set([b[j] * 127 + 128, b[j + 1] * 127 + 128, d >> 8, d & 255, w >> 16, (w >> 8) & 255, w & 255, a[j + 1]], i * 8); }
    return { w: z.w, h: z.h, isi: o };
  }
  /** hanya untuk uji: isi piksel hasil render (baris atas dulu). */
  baca() { const { w, h } = this.z, d = new Uint8Array(w * h * 4), o = new Uint8Array(d.length); this.r.readRenderTargetPixels(this.out, 0, 0, w, h, d); for (let y = 0; y < h; y++) o.set(d.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); return o; }
  buang() { for (const t of [this.g, this.p, this.out, this.bay]) t.dispose(); for (const q of this.geo) q.dispose(); this.bidang.geometry.dispose(); this.bentuk.dispose(); this.pilih.dispose(); this.tinta.dispose(); }
}
