/**
 * MAKHLUK 3D PIKSEL: hewan kecil yang dibuat dengan aturan yang sama dengan tokoh (piksel.ts), tetapi badannya dipahat dari bentuk bulat yang saling menyatu.
 *  1. Badan 3D dihitung ulang tiap frame dan dirender 3x lebih rapat ke kisi yang dikunci ke tubuhnya, 46 piksel per satuan.
 *  2. Tiap piksel memilih bagian dan warna terbanyak dari 9 contoh; tiap bahan hanya punya empat tahap warna.
 *  3. Garis tepi 1 piksel di sisi dalam siluet, warnanya mengikuti bahan. Mata, hidung, dan pipi dicap pada piksel utuh.
 * Tidak ada gambar yang diganti-ganti: memutar badan = memutar bentuk 3D-nya, dan gerakannya sehalus layar.
 */
import * as THREE from "three";
import type { SheetMeta } from "../sprite";
import { mPilih } from "./piksel";

export type V3 = [number, number, number];
export type M3 = [number, number, number, number, number, number, number, number, number]; // per baris
const RAD = Math.PI / 180;
/** putaran X, Y, Z dalam derajat; urutannya sama dengan pemahat lembar sprite. */
export function euler(x = 0, y = 0, z = 0): M3 {
  const [cx, sx, cy, sy, cz, sz] = [Math.cos(x * RAD), Math.sin(x * RAD), Math.cos(y * RAD), Math.sin(y * RAD), Math.cos(z * RAD), Math.sin(z * RAD)];
  return [cy * cz + sy * sx * sz, -cy * sz + sy * sx * cz, sy * cx, cx * sz, cx * cz, -sx, -sy * cz + cy * sx * sz, sy * sz + cy * sx * cz, cy * cx];
}
const kali = (m: M3, v: V3): V3 => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
const lipat = (a: M3, b: M3) => { const o: number[] = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o.push(a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]); return o as M3; };
export const satuan = (v: V3): V3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
/** kerangka dengan sumbu Y searah helai dan Z sedekat mungkin ke `hadap`. */
export function bidang(y: V3, hadap: V3): M3 {
  const k = y[0] * hadap[0] + y[1] * hadap[1] + y[2] * hadap[2], z = satuan([hadap[0] - y[0] * k, hadap[1] - y[1] * k, hadap[2] - y[2] * k]);
  return [y[1] * z[2] - y[2] * z[1], y[0], z[0], y[2] * z[0] - y[0] * z[2], y[1], z[1], y[0] * z[1] - y[1] * z[0], y[2], z[2]];
}

/** empat tahap [gelap, teduh, dasar, terang], garis tepi, dan nyala (0 = hanya diterangi lampu). */
export interface Bahan { w: [string, string, string, string]; tepi: string; nyala?: number }
/** `cat` = GLSL yang boleh mengubah `m` (bahan, tulis @nama) dan `t` (tahap 0..3). Tersedia: l = letak di bentuk ini, n = arah permukaan di layar, P = titik di badan, uT = waktu. */
interface Bentuk { j: "bola" | "batang" | "papan"; g: number; mat: string; cat: string; ubah: string; A: number[]; B: number[]; R: M3 }
interface Bagian { nama: string; k: number; garis: number }
const I: M3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
export class Pahat {
  bentuk: Bentuk[] = []; bagian: Bagian[] = [];
  /** titik wajah di badan: letak dan arah hadapnya. */
  titik: Record<string, { p: V3; n: V3 }> = {};
  private tumpuk: { m: M3; t: V3 }[] = [{ m: I, t: [0, 0, 0] }];
  /** mulai bagian baru. `k` = kelembutan sambungan; `garis`: 0 tanpa garis terhadap bagian lain, 1 garis tepi, 2 garis teduh. */
  mulai(nama: string, k = 0.08, garis = 1) { this.bagian.push({ nama, k, garis }); return this; }
  masuk(t: V3, m: M3 = I) { const c = this.tumpuk[this.tumpuk.length - 1], q = kali(c.m, t); this.tumpuk.push({ m: lipat(c.m, m), t: [c.t[0] + q[0], c.t[1] + q[1], c.t[2] + q[2]] }); return this; }
  keluar() { this.tumpuk.pop(); return this; }
  w(p: V3): V3 { const c = this.tumpuk[this.tumpuk.length - 1], q = kali(c.m, p); return [c.t[0] + q[0], c.t[1] + q[1], c.t[2] + q[2]]; }
  private taruh(b: Omit<Bentuk, "g">) { this.bentuk.push({ ...b, g: this.bagian.length - 1 }); return this; }
  bola(c: V3, r: V3, mat: string, m: M3 = I, cat = "", ubah = "") { return this.taruh({ j: "bola", mat, cat, ubah, A: [...this.w(c), 0], B: [...r, 0], R: lipat(this.tumpuk[this.tumpuk.length - 1].m, m) }); }
  /** kapsul yang jari-jarinya berubah; `l.x` = 0..1 dari pangkal ke ujung. */
  batang(a: V3, b: V3, r1: number, r2: number, mat: string, cat = "") { return this.taruh({ j: "batang", mat, cat, ubah: "", A: [...this.w(a), r1], B: [...this.w(b), r2], R: I }); }
  /** balok bersudut bulat; `l` dalam satuan badan. */
  papan(c: V3, h: V3, rad: number, mat: string, m: M3 = I, cat = "") { return this.taruh({ j: "papan", mat, cat, ubah: "", A: [...this.w(c), rad], B: [...h, 0], R: lipat(this.tumpuk[this.tumpuk.length - 1].m, m) }); }
  tandai(nama: string, p: V3, n: V3) { this.titik[nama] = { p: this.w(p), n: satuan(kali(this.tumpuk[this.tumpuk.length - 1].m, n)) }; return this; }
}

/** cap wajah: baris-baris huruf, dari lebar ke sempit mengikuti seberapa jauh wajah menoleh. Titik = kosong. */
export type Cap = string[];
export interface Klip<P> { count: number; fps: number; loop: boolean; f: (u: number) => Partial<P> }
/** dorongan dari luar klip: menoleh, miring saat berbelok, dan ayunan ekor serta telinga yang tertinggal. */
export interface Gaya { toleh: number; tunduk: number; miring: number; seret: number; angin: number; naik: number }
export interface PoseDasar { mata: number; mulut: number }
export interface Jenis<P extends PoseDasar> {
  nama: string; bahan: Record<string, Bahan>; dasar: P; klip: Record<string, Klip<P>>;
  bangun: (p: P, g: Gaya, T: number) => Pahat;
  /** warna huruf cap. */
  tinta: Record<string, string>;
  /** mata: [buka, kedip, senang, tidur], masing-masing dari lebar ke sempit. Muka: tertutup dan terbuka. */
  mata: [Cap[], Cap[], Cap[], Cap[]]; mulut: [Cap[], Cap[]]; pipi: Cap[];
  /** pengali langkah penelusuran; lebih kecil untuk permukaan bergerigi. */
  hati?: number;
}

const W = 80, H = 76, OX = 40, OY = 60, S = 3, PPU = 46, BESAR = 0.5, PM = PPU * BESAR;
const lin = (s: string) => { const c = new THREE.Color(s); return [c.r, c.g, c.b] as const; };
const layarV = "void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }";

function mPahat(s: Pahat, bahan: string[], hati: number) {
  const N = s.bentuk.length, G = s.bagian.length, no = (q: string) => q.replace(/@(\w+)/g, (_, b) => { const i = bahan.indexOf(b); if (i < 0) throw new Error(`bahan ${b} tidak ada`); return `${i}`; });
  const jarak = (b: Bentuk, i: number) => (b.j === "bola" ? (b.ubah ? `ellU${i}(p)` : `ell(p, uA[${i}].xyz, uB[${i}].xyz, uR[${i}])`) : b.j === "batang" ? `bat(p, uA[${i}], uB[${i}])` : `pap(p, uA[${i}], uB[${i}].xyz, uR[${i}])`);
  const f = (x: number) => x.toFixed(4), per = s.bagian.map((g, k) => ({ g, k, isi: s.bentuk.map((b, i) => [b, i] as const).filter(([b]) => b.g === k) })).filter((q) => q.isi.length);
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, vertexShader: layarV,
    uniforms: { uA: { value: s.bentuk.map(() => new THREE.Vector4()) }, uB: { value: s.bentuk.map(() => new THREE.Vector4()) }, uR: { value: s.bentuk.map(() => new THREE.Matrix3()) }, uG: { value: s.bagian.map(() => new THREE.Vector4()) }, uKanan: { value: new THREE.Vector3() }, uAtas: { value: new THREE.Vector3() }, uKam: { value: new THREE.Vector3() }, uT: { value: 0 } },
    fragmentShader: /* glsl */ `
      precision highp float; precision highp int;
      uniform vec4 uA[${N}], uB[${N}], uG[${G}]; uniform mat3 uR[${N}]; uniform vec3 uKanan, uAtas, uKam; uniform float uT;
      layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1;
      int aktif = 0;
      float hs(float x){ return fract(sin(x * 127.1) * 43758.5453); }
      float ell(vec3 p, vec3 c, vec3 r, mat3 R){ vec3 l = ((p - c) * R) / r; float a = length(l); return a * (a - 1.0) / max(length(l / r), 1e-4); }
      float bat(vec3 p, vec4 a, vec4 b){ vec3 q = p - a.xyz, d = b.xyz - a.xyz; float h = clamp(dot(q, d) / max(dot(d, d), 1e-6), 0.0, 1.0); return length(q - d * h) - mix(a.w, b.w, h); }
      float pap(vec3 p, vec4 c, vec3 h, mat3 R){ vec3 q = abs((p - c.xyz) * R) - h + c.w; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - c.w; }
      float sm(float a, float b, float k){ float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
      ${s.bentuk.map((b, i) => (b.ubah ? `float ellU${i}(vec3 p){ vec3 r = uB[${i}].xyz, l = ((p - uA[${i}].xyz) * uR[${i}]) / r; float a = length(l), d = a * (a - 1.0) / max(length(l / r), 1e-4); if (d < 0.4) { ${b.ubah} } return d; }` : "")).join("\n")}
      float map(vec3 p){ float b = 1e3, a;
        ${per.map(({ g, k, isi }) => `if ((aktif & ${1 << k}) != 0) { ${isi.map(([b, i], q) => (q ? `a = ${g.k > 0 ? `sm(a, ${jarak(b, i)}, ${f(g.k)})` : `min(a, ${jarak(b, i)})`};` : `a = ${jarak(b, i)};`)).join(" ")} b = min(b, a); }`).join("\n")}
        return b; }
      /** bentuk terdekat di bagian terdepan. */
      ivec2 siapa(vec3 p){ float b = 1e3, a, v, d; int id = 0, bg = 0, i;
        ${per.map(({ g, k, isi }) => `if ((aktif & ${1 << k}) != 0) { a = 1e3; d = 1e3; ${isi.map(([b, i], q) => `v = ${jarak(b, i)}; if (v < d) { d = v; i = ${i}; } a = ${q && g.k > 0 ? `sm(a, v, ${f(g.k)})` : "min(a, v)"};`).join(" ")} if (a < b) { b = a; id = i; bg = ${k}; } }`).join("\n")}
        return ivec2(id, bg); }
      vec3 lokal(vec3 p, int i, int j){ if (j == 1) { vec3 q = p - uA[i].xyz, d = uB[i].xyz - uA[i].xyz; return vec3(clamp(dot(q, d) / max(dot(d, d), 1e-6), 0.0, 1.0), 0.0, 0.0); } vec3 l = (p - uA[i].xyz) * uR[i]; return j == 0 ? l / uB[i].xyz : l; }
      void main(){
        o0 = o1 = vec4(0.0);
        vec2 u = (gl_FragCoord.xy / ${f(S)} - vec2(${f(OX)}, ${f(H - OY)})) / ${f(PM)};
        vec3 o = uKanan * u.x + uAtas * u.y; float t0 = 9.0, t1 = -9.0; // t = letak sepanjang arah kamera, dari depan ke belakang
        for (int i = 0; i < ${G}; i++) { vec3 q = uG[i].xyz - o; float s = dot(q, uKam); if (length(q - uKam * s) < uG[i].w) { aktif |= 1 << i; t0 = min(t0, -s - uG[i].w); t1 = max(t1, -s + uG[i].w); } }
        if (aktif == 0) return;
        float t = t0, d = 1.0; vec3 p; for (int i = 0; i < 40; i++) { p = o - uKam * t; d = map(p); if (d < 0.006) break; t += d * ${f(hati)}; if (t > t1) return; }
        if (d > 0.03) return;
        vec2 e = vec2(0.018, -0.018); vec3 nn = normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
        vec3 n = vec3(dot(nn, uKanan), dot(nn, uAtas), dot(nn, uKam)), P = p; ivec2 w = siapa(p); int m = 0;
        float c = dot(n, normalize(vec3(-0.5, 0.62, 0.6))), sempit = map(p + nn * 0.13) / 0.13; // sempit: celah di bawah dagu dan di pangkal kaki teduh sendiri
        c -= smoothstep(0.75, 0.15, sempit) * 0.75;
        float t_ = c > 0.86 ? 3.0 : c > 0.16 ? 2.0 : c > -0.38 ? 1.0 : 0.0;
        ${s.bentuk.map((b, i) => `${i ? "else " : ""}if (w.x == ${i}) { m = ${bahan.indexOf(b.mat)}; ${b.cat ? `vec3 l = lokal(p, ${i}, ${b.j === "bola" ? 0 : b.j === "batang" ? 1 : 2}); float t = t_; ${no(b.cat)} t_ = t;` : ""} }`).join("\n")}
        o0 = vec4((float(m) * 4.0 + clamp(floor(t_ + 0.5), 0.0, 3.0) + 1.0) / 255.0, float(w.y + 1) / 255.0, 0.0, 1.0);
        o1 = vec4(n.x, n.y, dot(p, uKam) * ${f(PM)}, 1.0);
      }`,
  });
}
const mTinta = (bahan: Bahan[], cap: string[], s: Pahat) => {
  const pal = [[0, 0, 0, 0], ...bahan.flatMap((b) => b.w.map((w) => [...lin(w), b.nyala ?? 0]))], tepi = bahan.map((b) => [...lin(b.tepi), (b.nyala ?? 0) * 0.5]), kepala = s.bagian.findIndex((b) => b.nama === "kepala");
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, vertexShader: layarV,
    uniforms: { a: { value: null }, b: { value: null }, cap: { value: null }, pal: { value: pal.map((q) => new THREE.Vector4(...(q as [number, number, number, number]))) }, tepi: { value: tepi.map((q) => new THREE.Vector4(...(q as [number, number, number, number]))) }, uCap: { value: ["#000000", ...cap].map((q) => new THREE.Vector3(...lin(q))) }, uGaris: { value: s.bagian.map((q) => q.garis) } },
    fragmentShader: /* glsl */ `
      precision highp float; uniform sampler2D a, b, cap; uniform vec4 pal[${pal.length}], tepi[${tepi.length}]; uniform vec3 uCap[${cap.length + 1}]; uniform float uGaris[${s.bagian.length}];
      layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1;
      int id(vec4 c){ return int(c.r * 255.0 + 0.5); } int bg(vec4 c){ return int(c.g * 255.0 + 0.5) - 1; }
      int teman(ivec2 p){ int n = 0; for (int i = 0; i < 4; i++) n += texelFetch(a, p + ivec2(i == 0 ? -1 : i == 1 ? 1 : 0, i == 2 ? -1 : i == 3 ? 1 : 0), 0).a > 0.5 ? 1 : 0; return n; }
      void main(){
        ivec2 p = ivec2(gl_FragCoord.xy), sz = textureSize(a, 0); vec4 A = texelFetch(a, p, 0), B = texelFetch(b, p, 0); o0 = vec4(0.0); o1 = vec4(0.5, 0.5, 0.0, 1.0);
        if (A.a < 0.5 || teman(p) < 2) return; // piksel yang menempel di satu sisi saja = sisa pembulatan
        int h = id(A), l = bg(A), c = int(texelFetch(cap, ivec2(p.x, sz.y - 1 - p.y), 0).r * 255.0 + 0.5); float garis = 0.0; bool dalam = false;
        for (int i = 0; i < 4; i++) {
          ivec2 q = p + ivec2(i == 0 ? -1 : i == 1 ? 1 : 0, i == 2 ? -1 : i == 3 ? 1 : 0); vec4 N = q.x < 0 || q.y < 0 || q.x >= sz.x || q.y >= sz.y ? vec4(0.0) : texelFetch(a, q, 0);
          if (N.a < 0.5 || teman(q) < 2) { garis = 1.0; continue; }
          int m = bg(N); float dz = B.z - texelFetch(b, q, 0).z;
          if (m == l) { if (dz < -3.2) dalam = true; continue; }
          float g = min(uGaris[l], uGaris[m]) < 0.5 ? 0.0 : max(uGaris[l], uGaris[m]); if (g < 0.5) continue;
          if (dz > 0.9) { if (g > 1.5) dalam = true; else garis = 1.0; }
        }
        int bh = (h - 1) / 4, th = (h - 1) - bh * 4; vec4 w = pal[h];
        if (garis > 0.5) w = tepi[bh]; else if (c > 0 && l == ${kepala}) w = vec4(uCap[c], 0.0); else if (dalam) w = pal[1 + bh * 4 + max(0, th - 2)];
        o0 = vec4(w.rgb, 1.0); o1 = vec4(B.xy * 0.22 + 0.5, w.a, 1.0);
      }`,
  });
};

/** pegas satu angka: menyusul tujuannya dengan sedikit lewat. */
class Pegas1 { x = 0; private v = 0; constructor(private f: number, private c: number) {} ke(t: number, dt: number) { if (dt >= 0.5) { this.x = t; this.v = 0; return t; } const w = 6.283 * this.f, n = Math.max(1, Math.ceil(dt * 200)), h = dt / n; for (let i = 0; i < n; i++) { this.v += ((t - this.x) * w * w - 2 * this.c * w * this.v) * h; this.x += this.v * h; } return this.x; } }
type Angka = number | Angka[];
const lebur = (a: Angka, b: Angka, k: number): Angka => (typeof a === "number" ? a + ((b as number) - a) * k : a.map((q, i) => lebur(q, (b as Angka[])[i], k)));

/** satu makhluk hidup; dipakai Actor persis seperti `Tokoh`. */
export class Makhluk<P extends PoseDasar = PoseDasar> {
  readonly meta: SheetMeta;
  /** arah pandang (derajat terhadap badan) dan gerak badan; diisi pengendalinya tiap frame. */
  lihat = { toleh: 0, tunduk: 0 }; belok = 0; laju = 0; naik = 0;
  private g: THREE.WebGLRenderTarget; private p: THREE.WebGLRenderTarget; private out: THREE.WebGLRenderTarget; private bay: THREE.WebGLRenderTarget;
  private adegan = new THREE.Scene(); private bidang: THREE.Mesh; private kam = new THREE.Camera(); private pahat: THREE.ShaderMaterial; private pilih = mPilih(); private tinta: THREE.ShaderMaterial;
  private cap = new Uint8Array(W * H); private capT: THREE.DataTexture; private huruf: string[];
  private kini: P; private lama?: P; private klip = ""; private pudar = 1; private T = 0; private badan!: Pahat; private raut = { mata: 0, mulut: 0 };
  private peg = { toleh: new Pegas1(1.9, 0.8), tunduk: new Pegas1(2.1, 0.85), miring: new Pegas1(2.2, 0.7), seret: new Pegas1(1.7, 0.34), angin: new Pegas1(2.0, 0.6), naik: new Pegas1(3.2, 0.36) };
  constructor(private r: THREE.WebGLRenderer, private jenis: Jenis<P>) {
    this.kini = { ...jenis.dasar }; const s = jenis.bangun(this.kini, { toleh: 0, tunduk: 0, miring: 0, seret: 0, angin: 0, naik: 0 }, 0), nama = Object.keys(jenis.bahan); this.badan = s;
    if (nama.length > 60 || s.bagian.length > 30) throw new Error(`${jenis.nama}: terlalu banyak bahan atau bagian`);
    this.huruf = Object.keys(jenis.tinta); this.pahat = mPahat(s, nama, jenis.hati ?? 0.92); this.tinta = mTinta(Object.values(jenis.bahan), Object.values(jenis.tinta), s);
    const buat = (w: number, h: number) => { const t = new THREE.WebGLRenderTarget(w, h, { count: 2, depthBuffer: false, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, generateMipmaps: false }); t.textures[1].type = THREE.HalfFloatType; return t; };
    const akhir = () => { const t = new THREE.WebGLRenderTarget(W, H, { count: 2, depthBuffer: false, generateMipmaps: false }); t.textures[0].colorSpace = THREE.SRGBColorSpace; t.textures[0].magFilter = t.textures[0].minFilter = THREE.LinearFilter; t.textures[1].magFilter = t.textures[1].minFilter = THREE.NearestFilter; return t; };
    this.g = buat(W * S, H * S); this.p = buat(W, H); this.out = akhir(); this.bay = akhir();
    this.bidang = new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), this.pahat); this.bidang.frustumCulled = false; this.adegan.add(this.bidang);
    this.capT = new THREE.DataTexture(this.cap, W, H, THREE.RedFormat); this.capT.magFilter = this.capT.minFilter = THREE.NearestFilter; this.capT.unpackAlignment = 1; this.capT.needsUpdate = true;
    this.pilih.uniforms.a.value = this.g.textures[0]; this.pilih.uniforms.b.value = this.g.textures[1]; this.tinta.uniforms.a.value = this.p.textures[0]; this.tinta.uniforms.b.value = this.p.textures[1]; this.tinta.uniforms.cap.value = this.capT;
    this.meta = { w: W, h: H, ox: OX, oy: OY, cols: 1, dirs: 1, ppu: PPU, anims: Object.fromEntries(Object.entries(jenis.klip).map(([n, k]) => [n, { start: 0, count: k.count, fps: k.fps, loop: k.loop }])) };
  }
  get color() { return this.out.textures[0]; }
  get aux() { return this.out.textures[1]; }
  get bayangan() { return this.bay.textures[0]; }
  /** ganti klip = pose lama melebur ke pose baru, jadi tidak pernah meloncat. */
  pose(klip: string, t: number, dt: number, kedip = false) {
    const K = this.jenis.klip[klip]; if (klip !== this.klip) { this.lama = this.klip ? this.kini : undefined; this.klip = klip; this.pudar = this.lama ? 0 : 1; }
    this.pudar = Math.min(1, this.pudar + dt / 0.26); this.T += dt;
    const q = { ...this.jenis.dasar, ...K.f(t) } as P, k = this.pudar * this.pudar * (3 - 2 * this.pudar);
    this.kini = this.lama && this.pudar < 1 ? (Object.fromEntries(Object.keys(q).map((n) => [n, lebur((this.lama as Record<string, unknown>)[n] as Angka, (q as Record<string, unknown>)[n] as Angka, k)])) as unknown as P) : q;
    this.raut = { mata: kedip && !q.mata ? 1 : q.mata, mulut: q.mulut > 0.5 ? 1 : 0 };
    const G = this.peg, g: Gaya = { toleh: G.toleh.ke(this.lihat.toleh, dt), tunduk: G.tunduk.ke(this.lihat.tunduk, dt), miring: G.miring.ke(Math.max(-1, Math.min(1, this.belok * 0.16)) * Math.min(1, this.laju / 3), dt), seret: G.seret.ke(Math.max(-1.6, Math.min(1.6, this.belok * 0.24)), dt), angin: G.angin.ke(Math.min(1.2, this.laju / 4), dt), naik: G.naik.ke(Math.max(-1.5, Math.min(1.5, this.naik * 0.4)), dt) };
    this.badan = this.jenis.bangun(this.kini, g, this.T);
  }
  render(yaw: number, pitch: number, cahaya?: number) {
    const r = this.r, rt = r.getRenderTarget(), auto = r.autoClear, bay = r.shadowMap.autoUpdate, c = new THREE.Color(), al = r.getClearAlpha(); r.getClearColor(c); r.setClearColor(0, 0); r.autoClear = true; r.shadowMap.autoUpdate = false;
    this.isi(); this.gambar(yaw, 0.04 + pitch * 1.15, this.out); if (cahaya !== undefined) this.gambar(cahaya, 0, this.bay);
    r.setRenderTarget(rt); r.setClearColor(c, al); r.autoClear = auto; r.shadowMap.autoUpdate = bay;
  }
  /** kirim letak semua bentuk; bola pembungkus tiap bagian membuat piksel di luarnya tidak ikut dihitung. */
  private isi() {
    const u = this.pahat.uniforms, { bentuk, bagian } = this.badan; u.uT.value = this.T;
    bentuk.forEach((b, i) => { (u.uA.value[i] as THREE.Vector4).set(b.A[0], b.A[1], b.A[2], b.A[3]); (u.uB.value[i] as THREE.Vector4).set(b.B[0], b.B[1], b.B[2], b.B[3]); (u.uR.value[i] as THREE.Matrix3).set(...b.R); });
    bagian.forEach((_, k) => {
      const isi = bentuk.filter((b) => b.g === k), pusat = (b: Bentuk): [V3, number] => (b.j === "batang" ? [[(b.A[0] + b.B[0]) / 2, (b.A[1] + b.B[1]) / 2, (b.A[2] + b.B[2]) / 2], Math.hypot(b.B[0] - b.A[0], b.B[1] - b.A[1], b.B[2] - b.A[2]) / 2 + Math.max(b.A[3], b.B[3])] : [[b.A[0], b.A[1], b.A[2]], b.j === "bola" ? Math.max(b.B[0], b.B[1], b.B[2]) + (b.ubah ? 0.2 : 0) : Math.hypot(b.B[0], b.B[1], b.B[2])]);
      const v = u.uG.value[k] as THREE.Vector4; if (!isi.length) { v.set(0, 0, 0, -1); return; }
      const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const b of isi) { const [c, r] = pusat(b); for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], c[i] - r); hi[i] = Math.max(hi[i], c[i] + r); } }
      const t: V3 = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2]; v.set(...t, Math.max(...isi.map((b) => { const [c, r] = pusat(b); return Math.hypot(c[0] - t[0], c[1] - t[1], c[2] - t[2]) + r; })) + 0.06);
    });
  }
  private gambar(a: number, pitch: number, ke: THREE.WebGLRenderTarget) {
    const c = Math.cos(a), s = Math.sin(a), cp = Math.cos(pitch), sp = Math.sin(pitch), u = this.pahat.uniforms; u.uKanan.value.set(c, 0, s); u.uKam.value.set(-s * cp, sp, c * cp); u.uAtas.value.set(s * sp, cp, -c * sp);
    this.muka(u.uKanan.value, u.uAtas.value, u.uKam.value);
    const R = this.r; for (const [m, t] of [[this.pahat, this.g], [this.pilih, this.p], [this.tinta, ke]] as const) { this.bidang.material = m; R.setRenderTarget(t); R.render(this.adegan, this.kam); }
  }
  /** mata, hidung, mulut, dan pipi: dicap pada piksel utuh, jaraknya terhadap pusat muka dibulatkan sendiri supaya tidak bergetar. */
  private muka(kn: THREE.Vector3, at: THREE.Vector3, km: THREE.Vector3) {
    this.cap.fill(0); const J = this.jenis, { titik } = this.badan, L = (v: V3, q: THREE.Vector3) => v[0] * q.x + v[1] * q.y + v[2] * q.z, o = titik.muka; if (!o) return;
    const ox = Math.round(L(o.p, kn) * PM), oy = Math.round(L(o.p, at) * PM);
    const cap = (nama: string, isi: Cap[], batas: number[], balikKiri: boolean) => {
      const q = titik[nama]; if (!q) return; const h = L(q.n, km), k = batas.findIndex((b) => h > b); if (k < 0 || k >= isi.length) return; const C = isi[k], w = Math.max(...C.map((b) => b.length)), balik = balikKiri && L(q.n, kn) < 0;
      const x = ox + Math.round((L(q.p, kn) - L(o.p, kn)) * PM - w / 2) + OX, y = OY - (oy + Math.round((L(q.p, at) - L(o.p, at)) * PM + C.length / 2));
      C.forEach((b, j) => [...b.padEnd(w, ".")].forEach((t, i) => { if (t === ".") return; const X = x + (balik ? w - 1 - i : i), Y = y + j; if (X >= 0 && Y >= 0 && X < W && Y < H) this.cap[Y * W + X] = this.huruf.indexOf(t) + 1; }));
    };
    for (const d of ["R", "L"]) cap("pipi" + d, J.pipi, [0.62, 0.3], true);
    cap("mulut", J.mulut[this.raut.mulut], [0.72, 0.2, -0.12], true);
    for (const d of ["R", "L"]) cap("mata" + d, J.mata[this.raut.mata], [0.7, 0.48, 0.26, 0.1], false);
    this.capT.needsUpdate = true;
  }
  /** hanya untuk uji: isi piksel hasil render (baris atas dulu). */
  baca() { const d = new Uint8Array(W * H * 4); this.r.readRenderTargetPixels(this.out, 0, 0, W, H, d); const o = new Uint8Array(d.length); for (let y = 0; y < H; y++) o.set(d.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); return o; }
  buang() { for (const t of [this.g, this.p, this.out, this.bay]) t.dispose(); this.capT.dispose(); this.pahat.dispose(); this.pilih.dispose(); this.tinta.dispose(); }
}
