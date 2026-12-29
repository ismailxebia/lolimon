/** Kaca milik Walangkaca. Kepingnya hasil belahan Voronoi yang saling pas, tiap keping benda tegar sungguhan: punya momentum putar, hambatan udara seperti lempeng,
 *  tumbukan di tiap sudutnya dengan gesekan dan pantulan, dan pecah lagi kalau jatuhnya keras. Cahayanya dibiaskan tiga kali (merah, hijau, biru) lalu ditaruh di kisi piksel halus. */
import * as THREE from "three";
import { lari, PX } from "./embun";
import type { Game } from "./game";
import { gambarDulu } from "./hangat";

const V = THREE.Vector3, Q4 = THREE.Quaternion;
type V3 = THREE.Vector3;
export type T2 = [number, number];
const v = (x: number, y: number, z: number) => new V(x, y, z), rnd = (a: number, b: number) => a + Math.random() * (b - a), jepit = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));

/** jade, ungu, mawar, ambar, bening, biru langit. */
export const WARNA = ["#3fbfa2", "#8e74e0", "#f0708f", "#f7b64a", "#cdf5ea", "#5aa8e6"];
export const SERBUK = ["#ffffff", "#c9f7ea", "#fbb6c2", "#c3b0f5"];
/** tujuh warna pelangi untuk cahaya yang terurai. */
export const PELANGI = ["#ff4d63", "#ff8a3c", "#ffd34a", "#62e08a", "#43d3e6", "#5b86ff", "#b06bff"];

/* ---------- belahan ---------- */
const luas = (p: T2[]) => { let a = 0; for (let i = 0; i < p.length; i++) { const [x, y] = p[i], [z, w] = p[(i + 1) % p.length]; a += x * w - z * y; } return a / 2; };
const tengah = (p: T2[]): T2 => { const A = luas(p) * 6 || 1e-9; let x = 0, y = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], c = a[0] * b[1] - b[0] * a[1]; x += (a[0] + b[0]) * c; y += (a[1] + b[1]) * c; } return [x / A, y / A]; };
/** belah satu bidang cembung menjadi sel-sel Voronoi. */
export function belah(bidang: T2[], biji: T2[]): T2[][] {
  return biji.map((s, i) => { let p = bidang; for (let j = 0; j < biji.length && p.length; j++) { if (j === i) continue; const t = biji[j], nx = t[0] - s[0], ny = t[1] - s[1], c = (nx * (t[0] + s[0]) + ny * (t[1] + s[1])) / 2, d = (q: T2) => nx * q[0] + ny * q[1] - c, o: T2[] = []; for (let k = 0; k < p.length; k++) { const a = p[k], b = p[(k + 1) % p.length], da = d(a), db = d(b); if (da <= 0) o.push(a); if (da * db < 0) { const u = da / (da - db); o.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]); } } p = o; } return p; }).filter((p) => p.length > 2 && luas(p) > 1e-4);
}
/** satu keping: `p` berpusat di (0,0), `asal` = letak pusatnya di kaca yang utuh. */
export interface Keping { p: T2[]; asal: T2; warna: number; tebal: number; induk?: number }
const keping = (p: T2[], warna: number, tebal: number, induk?: number): Keping => { if (luas(p) < 0) p = [...p].reverse(); const c = tengah(p); return { p: p.map((q): T2 => [q[0] - c[0], q[1] - c[1]]), asal: c, warna, tebal, induk }; };
/** tepi kaca sedikit menyusut supaya garis pecahnya terlihat. */
const susut = (p: T2[], d: number): T2[] => { const c = tengah(p); return p.map((q) => { const x = q[0] - c[0], y = q[1] - c[1], l = Math.hypot(x, y) || 1, k = Math.max(0.3, (l - d) / l); return [c[0] + x * k, c[1] + y * k]; }); };
/** lembar kaca yang retaknya memusat di `titik` (atau di sepanjang garis `titik`-`ke`). */
export function lembarKaca(w: number, h: number, n: number, titik: T2, ke: T2 = titik, warna: (i: number, c: T2) => number = () => 4, tebal = 0.03): Keping[] {
  const B: T2[] = []; for (let i = 0; i < n; i++) { const u = Math.random(), a = rnd(0, 6.283), r = Math.random() ** 1.9 * Math.hypot(w, h) * 0.55 + 0.03, x = titik[0] + (ke[0] - titik[0]) * u + Math.cos(a) * r, y = titik[1] + (ke[1] - titik[1]) * u + Math.sin(a) * r; if (Math.abs(x) < w / 2 && Math.abs(y) < h / 2) B.push([x, y]); }
  // pinggirnya tidak persegi: kaca udara robek tak beraturan
  const m = 14, tepi: T2[] = Array.from({ length: m }, (_, i) => { const a = (i / m) * 6.283, k = 0.94 + 0.06 * Math.sin(i * 5.3); return [Math.cos(a) * w * 0.5 * k, Math.sin(a) * h * 0.5 * k]; });
  return belah(tepi, B).map((p, i) => keping(susut(p, 0.006), warna(i, tengah(p)), tebal));
}
/** jendela mawar: cincin-cincin petak kaca patri, kelopak teratai di luarnya. */
export function jendelaMawar(R: number): Keping[] {
  const K: Keping[] = [], cincin: [number, number, number, number, (i: number) => number][] = [[0.03, 0.2, 8, 0, () => 3], [0.21, 0.42, 12, 0.5, (i) => (i % 2 ? 2 : 1)], [0.43, 0.64, 18, 0, (i) => [0, 0, 5][i % 3]], [0.65, 0.84, 24, 0.5, (i) => (i % 2 ? 1 : 2)]];
  const t = (r: number, a: number): T2 => [Math.sin(a) * r * R, Math.cos(a) * r * R];
  for (const [a, b, n, geser, w] of cincin) for (let i = 0; i < n; i++) { const d = 6.2832 / n, x = (i + geser) * d + 0.012 / b, y = (i + 1 + geser) * d - 0.012 / b, z = (x + y) / 2; K.push(keping([t(a, x), t(b, x), t(b * 1.015, z), t(b, y), t(a, y)], w(i), 0.1)); }
  for (let i = 0; i < 24; i++) { const d = 6.2832 / 24, a = (i + 0.5) * d; K.push(keping([t(0.855, a - d * 0.44), t(0.94, a - d * 0.36), t(i % 2 ? 1.06 : 1.16, a), t(0.94, a + d * 0.36), t(0.855, a + d * 0.44)], i % 2 ? 0 : 3, 0.12)); }
  return K;
}
/** tiap keping besar diberi anak yang tersembunyi; dipakai saat keping itu pecah lagi di lantai. */
export function denganAnak(K: Keping[], min = 0.02): Keping[] { const o = [...K]; K.forEach((k, i) => { const L = luas(k.p); if (L < min) return; const r = Math.sqrt(L) * 0.5, n = L > min * 5 ? 4 : 3; for (const p of belah(k.p, Array.from({ length: n }, (_, j): T2 => { const a = (j / n) * 6.283 + Math.random(); return [Math.cos(a) * r * rnd(0.3, 0.9), Math.sin(a) * r * rnd(0.3, 0.9)]; }))) o.push(keping(p, k.warna, k.tebal * 0.8, i)); }); return o; }

/* ---------- shader kaca ---------- */
const vert = /* glsl */ `
attribute float aNo, aD; uniform sampler2D uData; varying vec3 vN, vW; varying vec4 vI; varying float vD;
vec3 putar(vec4 q, vec3 p){ return p + 2.0 * cross(q.xyz, cross(q.xyz, p) + q.w * p); }
void main(){ int i = int(aNo + 0.5); vec4 a = texelFetch(uData, ivec2(0, i), 0), q = texelFetch(uData, ivec2(1, i), 0); vI = texelFetch(uData, ivec2(2, i), 0); vN = putar(q, normal); vD = aD * a.w; vW = a.xyz + putar(q, position * a.w); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`;
const frag = /* glsl */ `
uniform vec3 uTint[6]; uniform float uT, uUdara, uSiang; varying vec3 vN, vW; varying vec4 vI; varying float vD;
// isi pantulan: tiga jendela tinggi di kiri, langit-langit redup, dua obor hangat, lantai gelap
float ruang(vec3 r){ float a = atan(r.z, -r.x), jendela = smoothstep(0.08, 0.14, r.y) * (1.0 - smoothstep(0.62, 0.7, r.y)) * step(-r.x, 9.0) * step(0.0, -r.x) * step(0.42, fract(a * 1.7 + 0.21));
  return jendela * 1.7 * uSiang + 0.16 + 0.34 * smoothstep(-0.2, 0.9, r.y) + 1.5 * smoothstep(0.965, 0.985, dot(r, vec3(0.62, 0.12, 0.775))) + 1.3 * smoothstep(0.965, 0.985, dot(r, vec3(0.62, 0.12, -0.775))); }
void main(){
  if (vI.z < 0.02) discard; vec3 g = floor(vW * ${PX + 6}.0), q = (g + 0.5) / ${PX + 6}.0, N = normalize(vN), E = normalize(cameraPosition - q); if (dot(N, E) < 0.0) N = -N;
  int w = int(vI.x + 0.5); vec3 warna = uTint[w]; float hadap = max(dot(N, E), 0.0), F = 0.05 + 0.95 * pow(1.0 - hadap, 4.0);
  vec3 bias = vec3(ruang(refract(-E, N, 0.71)), ruang(refract(-E, N, 0.665)), ruang(refract(-E, N, 0.62))); // kaca membelokkan biru lebih jauh daripada merah
  float pantul = ruang(reflect(-E, N)); vec3 c = warna * (0.16 + 0.95 * bias) + pantul * F * 1.5; float al = mix(0.5, 0.96, F);
  float serat = fract(dot(q, vec3(1.7, 2.9, -1.3)) + vI.w * 7.0); if (serat < 0.12) { c += warna * 0.25; al += 0.08; }
  if (uUdara > 0.0) { c = mix(c, vec3(0.5, 0.66, 0.72) * bias + pantul * F * 1.6, uUdara * 0.8); al = mix(al, 0.05 + 0.2 * F + 0.32 * smoothstep(0.5, 1.6, bias.g), uUdara); }
  float lebar = max(0.011, fwidth(vD) * 0.9); // rusuk kaca: putih, dengan pinggir pelangi
  if (vD < lebar) { float h = fract(dot(q, vec3(0.9, 1.3, 0.7)) + vI.w); vec3 p = clamp(abs(fract(h + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); c = mix(vec3(1.05, 1.15, 1.12), p * 1.5 + 0.2, 0.42) * (0.85 + 0.5 * bias.g); al = mix(0.95, 0.62 + 0.3 * pantul, uUdara); } else if (vD < lebar * 2.2) { c *= 0.7; }
  float kilap = fract(dot(q, vec3(0.32, 0.5, -0.24)) - uT * 0.45 + vI.w * 0.35); if (kilap < 0.03 && hadap > 0.2) { c += 0.9; al += 0.3; }
  c += (warna * 1.5 + 0.35) * vI.y; al = min(1.0, al + vI.y * 0.5) * min(1.0, vI.z);
  float papan = mod(g.x + g.y + g.z, 2.0) * 0.5 - 0.25; c = floor(c * 7.0 + 0.5 + papan) / 7.0; gl_FragColor = vec4(max(c, 0.0), al);
}`;
/** geseran gambar di belakang tiap keping: pembiasan yang sebenarnya, dibaca lensa layar. */
const fragWarp = /* glsl */ `
uniform float uKuat; varying vec3 vN, vW; varying vec4 vI; varying float vD;
void main(){ if (vI.z < 0.05) discard; vec3 n = normalize((viewMatrix * vec4(vN, 0.0)).xyz); if (n.z < 0.0) n = -n; float acak = fract(vI.w * 13.7) - 0.5; gl_FragColor = vec4((n.xy + vec2(acak, fract(vI.w * 7.1) - 0.5) * 0.35) * uKuat * min(1.0, vI.z) * smoothstep(0.0, 0.05, vD), 0.0, 1.0); }`;
const tint = () => WARNA.map((h) => { const c = new THREE.Color(h); return new V(c.r, c.g, c.b); });

/** keping cembung menjadi lempeng bertepi serong, seperti kaca potong. */
function bangun(K: Keping[]) {
  const P: number[] = [], N: number[] = [], D: number[] = [], I: number[] = [];
  K.forEach((k, no) => {
    const n = k.p.length, jarak = k.p.map((a, i) => { const b = k.p[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return Math.abs(a[0] * b[1] - b[0] * a[1]) / l; }), dalam = Math.min(...jarak), s = 0.7, t = k.tebal, tip = t * 0.35;
    const tri = (a: number[], b: number[], c: number[], m: number[], d: number[]) => { P.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) N.push(...m); D.push(...d); I.push(no, no, no); };
    for (let i = 0; i < n; i++) { const a = k.p[i], b = k.p[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l, serong = jarak[i] * (1 - s), m = Math.hypot(serong, t - tip) || 1, sr = [(nx * (t - tip)) / m, (ny * (t - tip)) / m, serong / m];
      for (const z of [1, -1]) { const A = [a[0], a[1], tip * z], B = [b[0], b[1], tip * z], a1 = [a[0] * s, a[1] * s, t * z], b1 = [b[0] * s, b[1] * s, t * z], mm = [sr[0] * 1.6, sr[1] * 1.6, sr[2] * z], dl = dalam * (1 - s); tri(A, B, b1, mm, [0, 0, dl]); tri(A, b1, a1, mm, [0, dl, dl]); tri(a1, b1, [0, 0, t * z], [0, 0, z], [dl, dl, dalam]); }
      tri([a[0], a[1], tip], [b[0], b[1], tip], [b[0], b[1], -tip], [nx, ny, 0], [0, 0, 0]); tri([a[0], a[1], tip], [b[0], b[1], -tip], [a[0], a[1], -tip], [nx, ny, 0], [0, 0, 0]); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("aD", new THREE.Float32BufferAttribute(D, 1)); g.setAttribute("aNo", new THREE.Float32BufferAttribute(I, 1)); return g;
}
const bahanKaca = (data: THREE.Texture) => new THREE.ShaderMaterial({ transparent: true, depthWrite: true, side: THREE.DoubleSide, vertexShader: vert, fragmentShader: frag, uniforms: { uData: { value: data }, uTint: { value: tint() }, uT: { value: 0 }, uUdara: { value: 0 }, uSiang: { value: 1 } } });
const bahanWarp = (data: THREE.Texture) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: THREE.FrontSide, blending: THREE.AdditiveBlending, vertexShader: vert, fragmentShader: fragWarp, uniforms: { uData: { value: data }, uKuat: { value: 0.03 } } });

export interface Benda { p: V3; v: V3; q: THREE.Quaternion; w: V3; /** skala sekarang. */ s: number; nyala: number; ada: number; /** ikut hukum fisika. */ lepas: boolean; tidur: number; r: number; umur: number }
interface Atur { dur: number; tiap?: (b: Beling, t: number, dt: number) => void; /** 1 = kaca tak berwarna, hanya rusuknya yang tampak. */ udara?: number; /** kuat pembiasan latar. */ bias?: number; gravitasi?: number; /** kaca melengkung seperti mangkuk: z = -lengkung * r * r. */ lengkung?: number; /** bentuk khusus pengganti lempeng. */ geo?: THREE.BufferGeometry; /** bunyi denting saat jatuh. */ bunyi?: boolean; habis?: () => void }
const DEPAN = v(0, 0, 1), X = v(0, 0, 0), Y = v(0, 0, 0), dq = new Q4();
/** pelataran batu di tengah, lantai candi lebih rendah di luarnya. Dunia cermin rata tanpa tepi. */
export const medan = { rata: false };
export const lantaiDi = (x: number, z: number) => (medan.rata || (Math.abs(x) < 5.5 && Math.abs(z) < 6.5) ? 0 : -0.95);
let dentingLalu = 0;
/** sekumpulan keping kaca: satu gambar, banyak benda tegar. */
export class Beling {
  B: Benda[]; mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; /** kecepatan waktu khusus kepingnya: 0 = membeku di udara. */ laju = 1; /** titik yang menarik semua keping lepas. */ tarik?: { ke: V3; kuat: number; pusar: number }; private data: THREE.DataTexture; private anak = new Map<number, number[]>(); private live: ReturnType<typeof lari>; private rekaman: Float32Array[] = []; private bayang: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; private sisa = 0;
  constructor(private g: Game, public K: Keping[], private o: Atur) {
    const n = K.length, geo = o.geo ?? bangun(K); this.data = new THREE.DataTexture(new Float32Array(n * 12), 3, n, THREE.RGBAFormat, THREE.FloatType); this.data.magFilter = this.data.minFilter = THREE.NearestFilter;
    this.B = K.map((k) => ({ p: v(k.asal[0], k.asal[1], 0), v: v(0, 0, 0), q: new Q4(), w: v(0, 0, 0), s: 1, nyala: 0, ada: k.induk === undefined ? 1 : 0, lepas: false, tidur: 0, r: Math.max(...k.p.map((a) => Math.hypot(a[0], a[1]))), umur: 1e9 })); K.forEach((k, i) => { if (k.induk !== undefined) this.anak.set(k.induk, [...(this.anak.get(k.induk) ?? []), i]); });
    const m = bahanKaca(this.data), mw = bahanWarp(this.data); m.uniforms.uUdara.value = o.udara ?? 0; mw.uniforms.uKuat.value = o.bias ?? 0.018; this.mesh = new THREE.Mesh(geo, m); this.bayang = new THREE.Mesh(geo, mw); this.mesh.frustumCulled = this.bayang.frustumCulled = false; this.mesh.renderOrder = 6; g.vfx.warp.add(this.bayang); g.vfx.warping++;
    this.live = lari(g, o.dur, (_k, dt, t) => { m.uniforms.uT.value = g.time; m.uniforms.uSiang.value = 1 - 0.75 * g.arena.gloom; o.tiap?.(this, t, dt); this.langkah(dt * this.laju); this.tulis(); }, this.mesh, () => { g.vfx.warp.remove(this.bayang); g.vfx.warping--; geo.dispose(); m.dispose(); mw.dispose(); this.data.dispose(); o.habis?.(); });
  }
  get udara() { return this.mesh.material.uniforms.uUdara.value; } set udara(x: number) { this.mesh.material.uniforms.uUdara.value = x; }
  set bias(x: number) { this.bayang.material.uniforms.uKuat.value = x; }
  selesai() { this.g.fx.stop(this.live); }
  /** letak keping ke-i pada kaca yang utuh. */
  rumah(i: number, pusat: V3, putar: THREE.Quaternion, skala = 1, ke = v(0, 0, 0)) { const a = this.K[i].asal; return ke.set(a[0] * skala, a[1] * skala, -(this.o.lengkung ?? 0) * (a[0] * a[0] + a[1] * a[1]) * skala).applyQuaternion(putar).add(pusat); }
  /** hadap keping ke-i pada kaca yang utuh: mengikuti lengkung mangkuknya. */
  sikap(i: number, putar: THREE.Quaternion, ke = new Q4()) { const a = this.K[i].asal, c = 2 * (this.o.lengkung ?? 0); return ke.setFromUnitVectors(DEPAN, X.set(a[0] * c, a[1] * c, 1).normalize()).premultiply(putar); }
  /** susun jadi kaca utuh. */
  utuh(pusat: V3, putar: THREE.Quaternion, skala = 1) { this.B.forEach((b, i) => { this.rumah(i, pusat, putar, skala, b.p); b.q.copy(putar); b.s = skala; b.v.set(0, 0, 0); b.w.set(0, 0, 0); b.lepas = false; b.tidur = 0; }); }
  /** hantaman di `c`: dorongannya melemah menurut jarak dan memutar keping dari tepinya. `arah` = dorongan searah. */
  ledak(c: V3, kuat: number, arah: V3 = v(0, 0, 0), o: { luas?: number; hidup?: [number, number]; putar?: number; naik?: number } = {}) {
    this.B.forEach((b, i) => { if (this.K[i].induk !== undefined || b.ada < 0.02) return; X.copy(b.p).sub(c); const d = X.length() + 0.12, k = (kuat * rnd(0.55, 1.15)) / (0.55 + d / (o.luas ?? 1.6)); b.lepas = true; b.tidur = 0; b.umur = rnd(...(o.hidup ?? [2.2, 3.4])); X.normalize(); b.v.copy(X).multiplyScalar(k).addScaledVector(arah, rnd(0.45, 1.2)); b.v.y += (o.naik ?? 1.2) * Math.random();
      const n = Y.set(0, 0, 1).applyQuaternion(b.q); b.w.crossVectors(n, b.v).multiplyScalar(0.5 / (b.r * b.s + 0.12)).add(X.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar((o.putar ?? 6) * (0.4 + 0.12 / (b.r * b.s + 0.05)))); const l = b.w.length(); if (l > 22) b.w.multiplyScalar(22 / l); });
  }
  /** keping ke-i pecah lagi: anak-anaknya mewarisi letak, kecepatan, dan putarannya. */
  private pecah(i: number) {
    const A = this.anak.get(i), b = this.B[i]; if (!A || b.s < 0.05) return false; b.ada = 0; b.lepas = false;
    for (const j of A) { const c = this.B[j], a = this.K[j].asal; X.set(a[0] * b.s, a[1] * b.s, 0).applyQuaternion(b.q); c.p.copy(b.p).add(X); c.q.copy(b.q); c.s = b.s; c.v.copy(b.v).add(Y.crossVectors(b.w, X)).addScaledVector(X.normalize(), rnd(0.8, 2.4)); c.v.y = Math.abs(c.v.y) * 0.35 + rnd(0.4, 1.8); c.w.copy(b.w).multiplyScalar(0.6).add(Y.set(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9))); c.nyala = b.nyala; c.ada = 1; c.lepas = true; c.tidur = 0; c.umur = b.umur * rnd(0.75, 1.1); } return true;
  }
  private langkah(dt: number) {
    if (dt <= 0) return; const h0 = 1 / 90, n = Math.min(5, Math.max(1, Math.ceil((dt + this.sisa) / h0))), h = dt / n, G = this.o.gravitasi ?? 13;
    for (let i = 0; i < this.B.length; i++) {
      const b = this.B[i]; if (!b.lepas || b.ada <= 0) continue; b.umur -= dt; if (b.umur < 0.4) { b.ada = Math.max(0, b.umur / 0.4); if (b.ada <= 0) { b.lepas = false; continue; } } if (b.tidur > 0.3) continue;
      const poly = this.K[i].p, R = Math.max(0.03, b.r * b.s), invI = 4 / (R * R); let kena = 0;
      for (let z = 0; z < n; z++) {
        const { p, v: u, q, w } = b; u.y -= G * h;
        if (this.tarik) { X.subVectors(this.tarik.ke, p); const d = X.length() + 0.05; X.multiplyScalar(1 / d); u.addScaledVector(X, this.tarik.kuat * h); u.x += -X.z * this.tarik.pusar * h; u.z += X.x * this.tarik.pusar * h; u.multiplyScalar(Math.exp(-1.4 * h)); }
        // lempeng tipis: udara menahannya jauh lebih kuat saat jatuh rata daripada saat menyayat
        Y.set(0, 0, 1).applyQuaternion(q); const vn = u.dot(Y), laju = u.length(); u.addScaledVector(Y, -vn * (1 - Math.exp(-(0.5 + 0.16 * laju) * h))); u.multiplyScalar(Math.exp(-0.1 * h)); w.addScaledVector(X.crossVectors(Y, u), -vn * 0.35 * h).multiplyScalar(Math.exp(-0.45 * h));
        p.addScaledVector(u, h); dq.set(w.x * h * 0.5, w.y * h * 0.5, w.z * h * 0.5, 0).multiply(q); q.set(q.x + dq.x, q.y + dq.y, q.z + dq.z, q.w + dq.w).normalize();
        const L = lantaiDi(p.x, p.z) + 0.015; if (p.y - R > L) continue; let dalam = 0, keras = 0;
        for (let k = 0; k < poly.length; k++) {
          X.set(poly[k][0] * b.s, poly[k][1] * b.s, 0).applyQuaternion(q); const y = p.y + X.y; if (y > L) continue; dalam = Math.max(dalam, L - y); const vy = u.y + w.z * X.x - w.x * X.z; if (vy >= 0) continue;
          const K = 1 + invI * (X.x * X.x + X.z * X.z), j = (-(1 + (vy < -0.9 ? 0.34 : 0)) * vy) / K; keras = Math.max(keras, -vy); u.y += j; w.x -= invI * j * X.z; w.z += invI * j * X.x;
          const tx = u.x + w.y * X.z - w.z * X.y, tz = u.z + w.x * X.y - w.y * X.x, tm = Math.hypot(tx, tz); if (tm > 1e-4) { const f = Math.min(0.42 * j, tm / (1 + invI * X.lengthSq())), fx = (-tx / tm) * f, fz = (-tz / tm) * f; u.x += fx; u.z += fz; w.x += invI * X.y * fz; w.y += invI * (X.z * fx - X.x * fz); w.z -= invI * X.y * fx; }
        }
        if (dalam > 0) { kena++; p.y += dalam * 0.7; w.multiplyScalar(Math.exp(-3 * h)); const l = w.length(); if (l > 24) w.multiplyScalar(24 / l); }
        if (keras > 2.2) { this.denting(b, keras); if (keras > 3.6 && this.pecah(i)) break; }
      }
      if (kena && b.v.lengthSq() + b.w.lengthSq() * R * R < 0.12) b.tidur += dt; else b.tidur = 0;
    }
  }
  private denting(b: Benda, keras: number) { const t = this.g.time; if (this.o.bunyi === false || (t - dentingLalu < 0.045 && t >= dentingLalu)) return; dentingLalu = t; this.g.sound.play("denting", jepit(keras / 9) * (0.4 + Math.min(1, b.r * b.s * 2))); if (keras > 4) this.g.fx.emit({ n: 3, pos: b.p, spread: 0.05, dir: v(0, 1, 0), cone: 0.8, speed: [1, 3.4], gravity: 9, life: [0.2, 0.5], size: [0.05, 0.02], colors: SERBUK, gain: 1.6, kind: "spark", stretch: 0.4 }); }
  /** simpan letak semua keping sekarang; dipakai untuk memutar waktunya mundur. */
  rekam() { const f = new Float32Array(this.B.length * 9); this.B.forEach((b, i) => f.set([b.p.x, b.p.y, b.p.z, b.q.x, b.q.y, b.q.z, b.q.w, b.s, b.ada], i * 9)); this.rekaman.push(f); }
  /** 0 = saat terakhir direkam, 1 = awal rekaman. */
  mundur(k: number) { const R = this.rekaman, x = (1 - jepit(k)) * (R.length - 1), i = Math.min(R.length - 2, Math.floor(x)), f = x - i, a = R[i], c = R[i + 1]; if (!a || !c) return; this.B.forEach((b, n) => { const o = n * 9, l = (m: number) => a[o + m] + (c[o + m] - a[o + m]) * f; b.p.set(l(0), l(1), l(2)); b.q.set(a[o + 3], a[o + 4], a[o + 5], a[o + 6]).slerp(dq.set(c[o + 3], c[o + 4], c[o + 5], c[o + 6]), f); b.s = l(7); b.ada = f < 0.5 ? a[o + 8] : c[o + 8]; b.lepas = false; }); }
  private tulis() { const d = this.data.image.data as unknown as Float32Array; this.B.forEach((b, i) => { const o = i * 12; d[o] = b.p.x; d[o + 1] = b.p.y; d[o + 2] = b.p.z; d[o + 3] = b.ada > 0 ? b.s : 0; d[o + 4] = b.q.x; d[o + 5] = b.q.y; d[o + 6] = b.q.z; d[o + 7] = b.q.w; d[o + 8] = this.K[i].warna; d[o + 9] = b.nyala; d[o + 10] = b.ada; d[o + 11] = (i * 0.6180339) % 1; }); this.data.needsUpdate = true; }
}
/** bilah sabit kaca bervolume: penampangnya belah ketupat, tajam di sisi luar, meruncing di kedua ujung. Pusat putarnya di (0,0). */
function bilahSabit(R = 1, buka = 1.15, n = 22) {
  const P: number[] = [], N: number[] = [], D: number[] = [], I: number[] = [], A = v(0, 0, 0), B = v(0, 0, 0), titik = (i: number) => { const u = i / n, a = (u - 0.5) * 2 * buka, w = Math.sin(Math.PI * u) ** 0.75 * 0.3, t = w * 0.34, at = (r: number, z: number) => v(Math.cos(a) * r, Math.sin(a) * r, z); return [at(R, 0), at(R - w * 0.42, t), at(R - w, 0), at(R - w * 0.42, -t)]; };
  const tri = (a: V3, b: V3, c: V3, d: number[]) => { A.subVectors(b, a); B.subVectors(c, a); A.cross(B); if (A.lengthSq() < 1e-12) return; A.normalize(); for (const p of [a, b, c]) { P.push(p.x, p.y, p.z); N.push(A.x, A.y, A.z); I.push(0); } D.push(...d); };
  for (let i = 0; i < n; i++) { const p = titik(i), q = titik(i + 1); for (let k = 0; k < 4; k++) { const m = (k + 1) % 4, dk = k % 2 ? 0.07 : 0, dm = m % 2 ? 0.07 : 0; tri(p[k], q[k], q[m], [dk, dk, dm]); tri(p[k], q[m], p[m], [dk, dm, dm]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("aD", new THREE.Float32BufferAttribute(D, 1)); g.setAttribute("aNo", new THREE.Float32BufferAttribute(I, 1)); return g;
}
/** tebasan 3D: bilah sabit kaca berayun, melaju ke arah `arah`, lalu pecah jadi keping-keping di sepanjang lengkungnya. */
export function tebasSabit(g: Game, pos: V3, besar: number, putar: THREE.Quaternion, arah: V3, o: { warna?: number; balik?: number; dur?: number; ayun?: number } = {}) {
  const { warna = 0, balik = 1, dur = 0.42, ayun = 1.9 } = o, R = besar * 0.5, bilah: Keping = { p: [[R, 0], [R * 0.7, R * 0.6], [R * 0.7, -R * 0.6]], asal: [0, 0], warna, tebal: 0.1 }, z = new Q4(), c = v(0, 0, 0); let sudah = false;
  return new Beling(g, [bilah], { dur: dur + 0.05, bias: 0.03, geo: bilahSabit(), bunyi: false, tiap: (b, t) => { const k = Math.min(1, t / dur), e = 1 - (1 - Math.min(1, k / 0.45)) ** 3, x = b.B[0]; z.setFromAxisAngle(DEPAN, balik * ayun * (e - 1) + (balik < 0 ? Math.PI : 0)); x.q.copy(putar).multiply(z); x.s = R * (0.55 + 0.45 * e + 0.12 * k); x.p.copy(pos).addScaledVector(arah, k * k); x.nyala = 0.55 * (1 - k) + 0.12;
    if (k >= 1 && !sudah) { sudah = true; x.ada = 0; for (let i = 0; i < 5; i++) { const a = (i / 4 - 0.5) * 1.9; c.set(Math.cos(a) * x.s * 0.88, Math.sin(a) * x.s * 0.88, 0).applyQuaternion(x.q).add(x.p); if (c.y < 0.05) c.y = 0.05; pecahan(g, c, 5, { laju: 3.4, arah: arah.clone().normalize(), besar: [0.06, 0.24], hidup: 1.7, sebar: v(0.12, 0.12, 0.12), warna: (j) => [warna, 4, 1][j % 3] }); } } } });
}
/** semburan pecahan lepas dari satu titik. */
export function pecahan(g: Game, pos: V3, n: number, o: { laju?: number; arah?: V3; sebar?: V3; besar?: [number, number]; hidup?: number; warna?: (i: number) => number; naik?: number } = {}) {
  const { laju = 6, sebar = v(0.3, 0.4, 0.3), besar = [0.07, 0.3], hidup = 2.6 } = o, K = Array.from({ length: n }, (_, i): Keping => { const s = besar[0] + (besar[1] - besar[0]) * Math.random() ** 2, m = 3 + Math.floor(Math.random() * 3), a0 = rnd(0, 6); return keping(Array.from({ length: m }, (_, k): T2 => { const a = a0 + ((k + rnd(-0.22, 0.22)) / m) * 6.283, r = s * rnd(0.55, 1.05); return [Math.cos(a) * r, Math.sin(a) * r * 0.8]; }), o.warna ? o.warna(i) : i % 6, Math.max(0.012, s * 0.1)); });
  const B = new Beling(g, K, { dur: hidup, bias: 0.014 }); for (const b of B.B) { b.p.set(pos.x + rnd(-1, 1) * sebar.x, Math.max(0.05, pos.y + rnd(-1, 1) * sebar.y), pos.z + rnd(-1, 1) * sebar.z); b.q.setFromEuler(new THREE.Euler(rnd(0, 6), rnd(0, 6), rnd(0, 6))); }
  B.ledak(pos, laju, (o.arah ?? v(0, 0, 0)).clone().multiplyScalar(laju), { hidup: [hidup * 0.6, hidup * 0.95], naik: o.naik ?? laju * 0.45, luas: 2.4 }); return B;
}

/* ---------- cahaya ---------- */
export interface Ruas { a: V3; b: V3; lebar: number; warna: THREE.Color; /** 0..1 sudah sejauh mana berkasnya sampai. */ maju: number; terang: number; ekor?: number }
/** berkas cahaya: pita menghadap kamera, berinti terang, berdebu di dalamnya. */
export class Berkas {
  R: Ruas[]; private live: ReturnType<typeof lari>;
  constructor(g: Game, n: number, dur: number, tiap: (R: Ruas[], t: number, dt: number) => void, o: { kabut?: number } = {}) {
    this.R = Array.from({ length: n }, () => ({ a: v(0, 0, 0), b: v(0, 0, 0), lebar: 0.1, warna: new THREE.Color("#fff"), maju: 0, terang: 0 }));
    const geo = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); geo.index = q.index; geo.setAttribute("position", q.attributes.position); const at = ["aA", "aB", "aC"].map((x) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(x, a); return a; }); geo.instanceCount = n;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uKabut: { value: o.kabut ?? 0 } },
      vertexShader: "attribute vec4 aA, aB, aC; varying vec2 vU; varying vec4 vC; varying float vP, vM, vL; void main(){ vec3 d = aB.xyz - aA.xyz; vP = length(d); d /= max(vP, 1e-4); float u = position.x + 0.5; vec3 p = aA.xyz + d * vP * u, s = normalize(cross(d, cameraPosition - p)); p += s * position.y * 2.0 * aA.w; vU = vec2(u * vP, position.y * 2.0); vC = aC; vM = aB.w * vP; vL = aA.w; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }",
      fragmentShader: /* glsl */ `uniform float uT, uKabut; varying vec2 vU; varying vec4 vC; varying float vP, vM, vL;
        float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
        void main(){ if (vU.x > vM || vC.a < 0.01) discard; vec2 q = vec2(floor(vU.x * ${PX}.0) / ${PX}.0, (floor(vU.y * vL * ${PX}.0) + 0.5) / (${PX}.0 * vL)); float a = min(1.0, abs(q.y)), debu = n2(vec2(q.x * 2.2 - uT * 1.1, q.y * 1.6)) * 0.6 + n2(vec2(q.x * 7.0 + uT * 0.7, q.y * 4.0)) * 0.4;
          float inti = step(a, 0.34), badan = pow(1.0 - a, 1.4); float t = mix(inti * 1.1 + badan * 0.75, badan * (0.3 + debu * 0.9), uKabut); t = floor(t * 6.0 + 0.5) / 6.0; float muka = smoothstep(0.5, 0.0, vM - vU.x) * (1.0 - uKabut);
          vec3 c = mix(vC.rgb, vec3(1.0), inti * 0.5 * (1.0 - uKabut) + muka * 0.4); gl_FragColor = vec4(c * t * vC.a * (1.0 + muka), 1.0); }` });
    const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; mesh.renderOrder = 7;
    this.live = lari(g, dur, (_k, dt, t) => { m.uniforms.uT.value = g.time; tiap(this.R, t, dt); this.R.forEach((r, i) => { at[0].setXYZW(i, r.a.x, r.a.y, r.a.z, r.lebar); at[1].setXYZW(i, r.b.x, r.b.y, r.b.z, r.maju); at[2].setXYZW(i, r.warna.r, r.warna.g, r.warna.b, r.terang); }); for (const a of at) a.needsUpdate = true; }, mesh, () => { geo.dispose(); m.dispose(); q.dispose(); });
    this.g = g;
  }
  private g: Game; selesai() { this.g.fx.stop(this.live); }
}
/** bayangan berwarna jendela mawar di lantai: cahaya yang lewat kaca patri. `kaustik` = garis-garis terang yang bergerak seperti pantulan air. */
export function cahayaPatri(g: Game, pos: V3, r: number, dur: number, o: { ada: () => number; putar?: () => number; pecah?: () => number; gepeng?: number }) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uAda: { value: 0 }, uPutar: { value: 0 }, uPecah: { value: 0 }, uTint: { value: tint() } }, vertexShader: "varying vec2 p; void main(){ p = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: /* glsl */ `uniform float uT, uAda, uPutar, uPecah; uniform vec3 uTint[6]; varying vec2 p;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){ vec2 q = (floor(p * ${Math.round(r * PX)}.0) + 0.5) / ${Math.round(r * PX)}.0; vec2 i = floor(q * 7.0); q += (vec2(h2(i), h2(i + 3.7)) - 0.5) * 0.7 * uPecah; float l = length(q) * 1.2, a = atan(q.x, q.y) + uPutar; if (l > 1.16) discard;
        float n = l < 0.2 ? 8.0 : l < 0.42 ? 12.0 : l < 0.64 ? 18.0 : 24.0, ge = (l < 0.2 || (l >= 0.42 && l < 0.64)) ? 0.0 : 0.5, s = a / 6.2831853 * n - ge, k = mod(floor(s), n), f = abs(fract(s) - 0.5) * 2.0; float w = l < 0.2 ? 3.0 : l < 0.42 ? (mod(k, 2.0) > 0.5 ? 2.0 : 1.0) : l < 0.64 ? (mod(k, 3.0) > 1.5 ? 5.0 : 0.0) : l < 0.85 ? (mod(k, 2.0) > 0.5 ? 1.0 : 2.0) : (mod(k, 2.0) > 0.5 ? 0.0 : 3.0);
        float timah = min(min(abs(l - 0.2), abs(l - 0.42)), min(abs(l - 0.64), abs(l - 0.85))); if (l > 0.85) { float tajuk = (mod(k, 2.0) > 0.5 ? 1.03 : 1.15) - (l - 0.85) * 0.2; if (l > mix(tajuk, 0.9, f)) discard; } if (timah < 0.014 || f > 0.95) discard;
        vec2 z = q * 5.0; float ks = 0.0; for (int j = 0; j < 3; j++) { z += vec2(sin(z.y * 1.3 + uT * 0.9 + float(j)), cos(z.x * 1.1 - uT * 0.7)) * 0.6; ks += pow(1.0 - abs(sin(z.x + z.y * 0.6)), 7.0); }
        float t = floor((0.34 + ks * 0.5) * 6.0 + 0.5) / 6.0; gl_FragColor = vec4(uTint[int(w + 0.5)] * t * uAda, 1.0); }` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2 * (o.gepeng ?? 1)).rotateX(-Math.PI / 2), m); q.position.copy(pos).setY(pos.y + 0.05); q.renderOrder = 2; return lari(g, dur, () => { m.uniforms.uT.value = g.time; m.uniforms.uAda.value = o.ada(); m.uniforms.uPutar.value = o.putar?.() ?? 0; m.uniforms.uPecah.value = o.pecah?.() ?? 0; }, q, () => { q.geometry.dispose(); m.dispose(); });
}

/** gambar tiap shader sekali di balik layar muat supaya kemunculan pertamanya tidak tersendat. */
export function panaskanPecahan(g: Game) {
  gambarDulu(g.renderer, g.scene, g.camera, g.post.composer.inputBuffer, () => { const T = 0.02, p = v(0, 0.5, 0); const B = new Beling(g, lembarKaca(0.1, 0.1, 3, [0, 0]), { dur: T, bunyi: false }); B.utuh(p, new Q4()); new Berkas(g, 1, T, () => {}); cahayaPatri(g, p, 0.1, T, { ada: () => 0.01 }); return () => { for (let i = 0; i < 3; i++) g.fx.update(T); }; });
}
