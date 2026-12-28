/** Benda-benda es dan salju milik Beluhima: kristal berfaset, serpihannya, embun yang merambat di lantai, kabut dingin, salju angin, jejak cahaya, bongkah es, bulan, dan roh raksasa.
 *  Semuanya digambar shader di kisi piksel halus yang senada dengan tokohnya, dengan lima warna es yang sama. */
import * as THREE from "three";
import type { Game } from "./game";
import { gambarDulu } from "./hangat";
import type { Actor } from "./sprite";

const V = THREE.Vector3;
type V3 = THREE.Vector3;
type Di = V3 | (() => V3);
type Angka = number | (() => number);
/** titik tetap disalin, supaya tidak ikut bergerak kalau yang dikirim posisi tokoh. */
const tetap = (p: Di): Di => (typeof p === "function" ? p : p.clone());
const di = (p: Di) => (typeof p === "function" ? p() : p), nilai = (x: Angka) => (typeof x === "function" ? x() : x);
const v = (x: number, y: number, z: number) => new V(x, y, z), rnd = (a: number, b: number) => a + Math.random() * (b - a), jepit = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const membal = (k: number) => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2;
type Lari = ReturnType<Game["fx"]["run"]>;
const berjalan = new Set<Lari>();
/** semua benda di berkas ini didaftarkan, supaya bisa disapu kalau duelnya ditinggalkan di tengah adegan. */
export function lari(g: Game, dur: number, fn: Parameters<Game["fx"]["run"]>[1], o?: THREE.Object3D, end?: () => void): Lari { const l: Lari = g.fx.run(dur, fn, o, () => { berjalan.delete(l); end?.(); }); berjalan.add(l); return l; }
export function sapuEmbun(g: Game) { for (const l of berjalan) g.fx.stop(l); }
/** nila tua, biru, es, es muda, putih. */
export const ES = ["#232c6b", "#3f6cb6", "#63c3ea", "#b9eefa", "#ffffff"];
export const SALJU = ["#ffffff", "#c4f6ff", "#6fd0ee"];
const warna = () => ES.map((h) => { const c = new THREE.Color(h); return new V(c.r, c.g, c.b); });
const LIB = /* glsl */ `
uniform vec3 W[5]; uniform float uT;
vec3 es(float t){ int i = int(clamp(floor(t + 0.5), 0.0, 4.0)); return i == 0 ? W[0] : i == 1 ? W[1] : i == 2 ? W[2] : i == 3 ? W[3] : W[4]; }
float h1(float p){ return fract(sin(p * 127.1) * 43758.5453); }
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float h3(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
`;
export const PX = 30; // piksel per satuan dunia
export const bahan = (o: { u?: Record<string, THREE.IUniform>; vs: string; fs: string } & Partial<THREE.ShaderMaterialParameters>) => {
  const { u, vs, fs, ...sisa } = o;
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, ...sisa, uniforms: { W: { value: warna() }, uT: { value: 0 }, ...u }, vertexShader: vs, fragmentShader: LIB + fs });
};
const acak = (n: number, k: number, f: (i: number) => number) => new THREE.InstancedBufferAttribute(Float32Array.from({ length: n * k }, (_, i) => f(i)), k);

/* ---------- kristal berfaset ---------- */
/** segitiga datar dengan jarak ke rusuknya (`aRusuk`); rusuk semu di tengah bidang segi empat tidak digambar. */
class Faset {
  p: number[] = []; n: number[] = []; r: number[] = [];
  tiga(a: V3, b: V3, c: V3, semu = [0, 0, 0]) { const m = b.clone().sub(a).cross(c.clone().sub(a)).normalize(); if (m.dot(a.clone().add(b).add(c).setY(0)) < 0) m.negate(); [a, b, c].forEach((q, i) => { this.p.push(q.x, q.y, q.z); this.n.push(m.x, m.y, m.z); this.r.push(...[0, 1, 2].map((j) => (i === j || semu[j] ? 1 : 0))); }); }
  empat(a: V3, b: V3, c: V3, d: V3) { this.tiga(a, b, c, [0, 1, 0]); this.tiga(a, c, d, [0, 0, 1]); }
  jadi() { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute("aRusuk", new THREE.Float32BufferAttribute(this.r, 3)); return g; }
}
const cincin = (n: number, r: number, y: number, putar = 0, gepeng = 1) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.2832 + putar; return v(Math.sin(a) * r * (0.86 + 0.28 * ((i * 7) % 3) / 2), y, Math.cos(a) * r * gepeng); });
/** tegak dari lantai: pangkal lebar, ujung serong. Tinggi 1, jari-jari pangkal 1. */
const tegak = () => { const f = new Faset(), a = cincin(6, 0.8, -0.04), b = cincin(6, 1, 0.3, 0.06), c = cincin(6, 0.74, 0.74, 0.1), u = v(0.22, 1, -0.08); for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; f.empat(a[i], a[j], b[j], b[i]); f.empat(b[i], b[j], c[j], c[i]); f.tiga(c[i], c[j], u); } return f.jadi(); };
/** tombak bermata dua: runcing di kedua ujung. */
const tombak = () => { const f = new Faset(), a = v(0, 0, 0), b = cincin(5, 0.55, 0.3), c = cincin(5, 1, 0.7, 0.1), u = v(0, 1, 0); for (let i = 0; i < 5; i++) { const j = (i + 1) % 5; f.tiga(a, b[i], b[j]); f.empat(b[i], b[j], c[j], c[i]); f.tiga(c[i], c[j], u); } return f.jadi(); };
/** serpih gepeng tak beraturan, berpusat di tengah. */
const serpih = () => { const f = new Faset(), b = [v(-0.42, -0.2, 0.05), v(0.3, -0.42, -0.04), v(0.46, 0.18, 0.05), v(-0.1, 0.52, 0)], d = v(0.04, 0.02, 0.17), l = v(0, 0, -0.14); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; f.tiga(b[i], b[j], d); f.tiga(b[i], b[j], l); } return f.jadi(); };
const kristalV = /* glsl */ `
attribute vec3 aRusuk; attribute vec2 aIsi; varying vec3 vN, vW, vR; varying vec2 vI; varying float vY;
void main(){ mat4 I = modelMatrix * instanceMatrix; mat3 m = mat3(I); vec4 w = I * vec4(position, 1.0); vec3 s = vec3(dot(m[0], m[0]), dot(m[1], m[1]), dot(m[2], m[2]));
  vN = m * (normal / max(s, vec3(1e-6))); vW = w.xyz; vR = aRusuk; vI = aIsi; vY = position.y; gl_Position = projectionMatrix * viewMatrix * w; }`;
const kristalF = /* glsl */ `
varying vec3 vN, vW, vR; varying vec2 vI; varying float vY; uniform float uRedup;
void main(){
  vec3 N = normalize(vN), E = normalize(cameraPosition - vW), q = (floor(vW * ${PX}.0) + 0.5) / ${PX}.0; if (dot(N, E) < 0.0) N = -N;
  float l = dot(N, normalize(vec3(-0.5, 0.72, 0.48))) * 0.5 + 0.5, t = l * 3.1 - 0.35;
  t += (n3(vec3(q.xz * 5.5, q.y * 2.2) + vI.x * 23.0 - E * 1.4) - 0.5) * 1.7; // urat dan gelembung di dalam es, bergeser saat dilihat dari sudut lain
  t += smoothstep(0.35, 1.0, vY) * 0.9 - smoothstep(0.22, 0.0, vY) * 0.7 + pow(1.0 - abs(dot(N, E)), 3.0) * 1.3;
  vec3 lebar = vR / max(fwidth(vR), vec3(1e-5)) * length(fwidth(vW)) * 0.75; float tepi = min(lebar.x, min(lebar.y, lebar.z)); if (tepi < 0.036) t = max(t + 1.0, l > 0.42 ? 4.0 : 3.0); // rusuknya menangkap cahaya
  float kilap = fract(dot(q, vec3(0.35, 0.55, -0.2)) - uT * 0.55 + vI.x); if (kilap < 0.035) t += 1.6; t += vI.y;
  vec3 c = es(t); c *= t > 3.5 ? 1.25 + vI.y * 0.8 : 1.0; gl_FragColor = vec4(c * uRedup, 1.0);
}`;
export type Bentuk = "tegak" | "tombak" | "serpih";
const GEO: Partial<Record<Bentuk, THREE.BufferGeometry>> = {};
/** banyak kristal sekaligus. Tiap frame panggil `taruh`; gambarnya dikirim sendiri. */
export class Kristal {
  mesh: THREE.InstancedMesh<THREE.BufferGeometry, THREE.ShaderMaterial>; private isi: THREE.InstancedBufferAttribute; private o = new THREE.Object3D(); private atas = v(0, 1, 0); private live: Lari;
  constructor(private g: Game, public n: number, bentuk: Bentuk, dur: number, tiap: (k: Kristal, t: number, dt: number) => void, bayang = true, habis?: () => void) {
    const dasar = (GEO[bentuk] ??= bentuk === "tegak" ? tegak() : bentuk === "tombak" ? tombak() : serpih()), geo = dasar.clone(); this.isi = acak(n, 2, (i) => (i % 2 ? 0 : Math.random())); geo.setAttribute("aIsi", this.isi);
    const m = bahan({ u: { uRedup: { value: 1 } }, vs: kristalV, fs: kristalF, transparent: false, depthWrite: true }); this.mesh = new THREE.InstancedMesh(geo, m, n); this.mesh.frustumCulled = false; this.mesh.castShadow = bayang; for (let i = 0; i < n; i++) this.kosong(i);
    this.live = lari(g, dur, (_k, dt, t) => { m.uniforms.uT.value = g.time; tiap(this, t, dt); this.mesh.instanceMatrix.needsUpdate = true; this.isi.needsUpdate = true; }, this.mesh, () => { geo.dispose(); m.dispose(); this.mesh.dispose(); habis?.(); });
  }
  /** `arah` = sumbu tegaknya; `tinggi` dan `r` dalam satuan dunia; `nyala` 0..1 memutihkan. */
  taruh(i: number, p: V3, arah: V3, tinggi: number, r: number, putar = 0, nyala = 0) { const { o } = this; if (tinggi < 0.004) return this.kosong(i); o.position.copy(p); o.quaternion.setFromUnitVectors(this.atas, arah); o.rotateY(putar); o.scale.set(r, tinggi, r); o.updateMatrix(); this.mesh.setMatrixAt(i, o.matrix); this.isi.setY(i, nyala * 2); }
  /** serpih yang berputar bebas. */
  bebas(i: number, p: V3, e: THREE.Euler, x: number, y: number, z: number) { const { o } = this; o.position.copy(p); o.rotation.copy(e); o.scale.set(x, y, z); o.updateMatrix(); this.mesh.setMatrixAt(i, o.matrix); }
  kosong(i: number) { this.o.scale.setScalar(0); this.o.updateMatrix(); this.mesh.setMatrixAt(i, this.o.matrix); }
  selesai() { this.g.fx.stop(this.live); }
}
/** pecahan es yang terlempar, memantul di lantai, lalu mencair. */
export function serpihan(g: Game, pos: V3, n: number, o: { laju?: number; naik?: number; arah?: V3; sebar?: V3; besar?: [number, number]; hidup?: number; lantai?: number } = {}) {
  const { laju = 6, naik = 0.6, sebar = v(0.4, 0.5, 0.4), besar = [0.08, 0.34], hidup = 2.4, lantai = 0.02 } = o, V0 = Array.from({ length: n }, () => { const a = rnd(0, 6.283), s = besar[0] + (besar[1] - besar[0]) * Math.random() ** 2, d = v(Math.cos(a), rnd(-0.1, 1) * naik * 1.8, Math.sin(a)).multiplyScalar(laju * rnd(0.3, 1)); if (o.arah) d.addScaledVector(o.arah, laju * rnd(0.2, 0.9)); return { p: pos.clone().add(v(rnd(-1, 1) * sebar.x, rnd(-1, 1) * sebar.y, rnd(-1, 1) * sebar.z)), v: d, r: new THREE.Euler(rnd(0, 6), rnd(0, 6), rnd(0, 6)), w: v(rnd(-11, 11), rnd(-11, 11), rnd(-11, 11)), s, x: rnd(0.6, 1.1), y: rnd(0.8, 1.7), mati: hidup * rnd(0.55, 1) }; });
  return new Kristal(g, n, "serpih", hidup, (K, t, dt) => V0.forEach((q, i) => {
    q.v.y -= 15 * dt; q.v.multiplyScalar(Math.exp(-0.5 * dt)); q.p.addScaledVector(q.v, dt); if (q.p.y < lantai + q.s * 0.2) { q.p.y = lantai + q.s * 0.2; q.v.y = Math.abs(q.v.y) > 1.1 ? Math.abs(q.v.y) * 0.36 : 0; q.v.x *= 0.6; q.v.z *= 0.6; q.w.multiplyScalar(0.5); }
    q.r.x += q.w.x * dt; q.r.y += q.w.y * dt; q.r.z += q.w.z * dt; const s = q.s * jepit((q.mati - t) / 0.45); if (s <= 0) K.kosong(i); else K.bebas(i, q.p, q.r, s * q.x, s * q.y, s);
  }), true);
}
export interface Batang { p: V3; arah: V3; tinggi: number; r: number; mulai: number; putar: number }
/** rumpun kristal yang tumbuh dari lantai satu demi satu; `pecahkan()` mengubah semuanya jadi serpihan. */
export function rumpun(g: Game, B: Batang[], dur: number, o: { tumbuh?: number; tahan?: () => number } = {}) {
  let retak = 0, jam = 0; const T = o.tumbuh ?? 0.26, K = new Kristal(g, B.length, "tegak", dur, (k, t) => { jam = t; B.forEach((b, i) => { const u = o.tahan ? jepit(o.tahan() * B.length - i) : jepit((t - b.mulai) / T), h = b.tinggi * membal(u) * (dur - t < 0.5 ? (dur - t) / 0.5 : 1); k.taruh(i, b.p, b.arah, u <= 0 ? 0 : h, b.r * (0.35 + 0.65 * u), b.putar, (1 - u) * 0.7 + retak); }); });
  return { K, B, nyala: (x: number) => (retak = x), pecahkan: (laju = 6, banyak = 3) => { K.selesai(); B.forEach((b, i) => { if (!o.tahan && jam < b.mulai) return; if (i % 2 === 0 || B.length < 14) serpihan(g, b.p.clone().addScaledVector(b.arah, b.tinggi * 0.45), banyak, { laju, sebar: v(b.r, b.tinggi * 0.35, b.r), besar: [b.r * 0.35, b.r * 1.5], hidup: 1.7 }); }); } };
}
/** letak batang melingkar, condong ke luar. */
export const lingkaran = (c: V3, n: number, r: number, tinggi: number, o: { condong?: number; acak?: number; sela?: number; gemuk?: number } = {}): Batang[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283 + rnd(-0.16, 0.16), q = r * (1 + rnd(-1, 1) * (o.acak ?? 0.14)), h = tinggi * rnd(0.55, 1.1); return { p: v(c.x + Math.sin(a) * q, c.y - 0.03, c.z + Math.cos(a) * q), arah: v(Math.sin(a) * (o.condong ?? 0.4), 1, Math.cos(a) * (o.condong ?? 0.4)).normalize(), tinggi: h, r: h * (o.gemuk ?? 0.15) * rnd(0.8, 1.25), mulai: rnd(0, 1) * (o.sela ?? 0.18), putar: rnd(0, 6) }; });
/** letak batang berderet dari a ke b, seperti punggung es yang menjalar. */
export const deretan = (a: V3, b: V3, n: number, tinggi: number, lama: number, lebar = 0.35): Batang[] => { const d = b.clone().sub(a).setY(0).normalize(), s = v(-d.z, 0, d.x); return Array.from({ length: n }, (_, i) => { const u = i / (n - 1), x = (i % 2 ? 1 : -1) * lebar * rnd(0.2, 1), h = tinggi * (0.45 + 0.55 * u) * rnd(0.6, 1.15); return { p: a.clone().lerp(b, u).addScaledVector(s, x).setY(a.y - 0.03), arah: v(d.x * 0.45 + s.x * x * 0.8, 1, d.z * 0.45 + s.z * x * 0.8).normalize(), tinggi: h, r: h * rnd(0.13, 0.19), mulai: u * lama, putar: rnd(0, 6) }; }); };

/* ---------- embun di lantai ---------- */
/** bunga es bercabang pakis yang merambat di lantai lalu mencair. Ujung yang sedang merambat menyala, sisanya redup.
 *  `isi` (0..1) mengatur luasnya dari luar, `sisa` (1..0) mencairkannya dari luar. */
export function embunLantai(g: Game, pos: V3, r: number, dur: number, o: { tumbuh?: number; cair?: number; isi?: () => number; sisa?: () => number } = {}) {
  const m = bahan({ u: { R: { value: 0 }, cair: { value: 0 }, maju: { value: 1 }, benih: { value: rnd(0, 40) } }, vs: "varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fs: /* glsl */ `varying vec2 p; uniform float R, cair, maju, benih;
      void main(){
        vec2 q = (floor(p * ${PX}.0) + 0.5) / ${PX}.0; float r = length(q), a = atan(q.y, q.x), tepi = R * (0.62 + 0.42 * n2(vec2(cos(a), sin(a)) * 2.3 + benih)); if (r > R * 1.12 || R < 0.02) discard;
        float gelombang = (n2(q * 2.0 / (0.6 + R * 0.4) + benih) - 0.5) * 1.1, t = -1.0, al = 0.0, muka = smoothstep(0.7, 0.05, tepi * 1.05 - r) * maju;
        for (int i = 0; i < 3; i++) { float f = float(i), K = 7.0 + f * 8.0, s = (a / 6.2831853 + 0.5) * K + gelombang * (0.7 + f * 0.6) + f * 0.4, id = mod(floor(s), K), jarak = abs(fract(s) - 0.5) * r * 6.2831853 / K, acak = h2(vec2(id, f + floor(benih)));
          float ujung = R * (0.42 + 0.66 * acak); if (r > ujung || r < f * 0.24 * R) continue; float runcing = min(1.0, (ujung - r) / (0.3 * R)), ranting = fract(r * (6.5 - f) - jarak * 7.0 + acak * 3.0);
          if (jarak < 0.019 + 0.013 * runcing) { t = max(t, 3.2 - f * 0.6); al = max(al, 0.8 - f * 0.1); } else if (ranting < 0.2 && jarak < 0.22 * runcing * (0.5 + acak)) { t = max(t, 2.5 - f * 0.4); al = max(al, 0.6 - f * 0.08); } }
        float selaput = n2(q * 3.1 - benih) * 0.7 + n2(q * 8.0 + benih) * 0.3, dalam = (tepi - r) / (0.24 * R + 0.12); // selaput es menipis dan robek-robek ke arah tepi
        if (t < 0.0) { if (dalam < 0.0 || selaput > dalam * 0.9 + 0.12) discard; t = selaput > 0.56 ? 2.2 : 1.2; al = selaput > 0.56 ? 0.26 : 0.17; }
        t += muka * 1.5; al = min(1.0, al + muka * 0.3); float hc = h2(floor(q * ${PX}.0)); if (hc > 0.991 && al > 0.2 && sin(uT * 4.0 + hc * 900.0) > 0.6) { t = 4.0; al = 1.0; }
        if (n2(q * 4.2 + benih) * 0.75 + n2(q * 11.0) * 0.25 < cair * 1.1) discard; gl_FragColor = vec4(es(t) * (1.0 + muka * 0.35), al);
      }` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(r * 2.3, r * 2.3), m), T = o.tumbuh ?? 0.7, C = o.cair ?? 0.9; let lama = 0; q.rotation.x = -Math.PI / 2; q.position.set(pos.x, pos.y + 0.036 + Math.random() * 0.006, pos.z); q.renderOrder = 1;
  return lari(g, dur, (_k, dt, t) => { const u = m.uniforms, R = r * (o.isi ? o.isi() : 1 - (1 - jepit(t / T)) ** 3); u.maju.value += ((R > lama + 1e-4 ? 1 : 0) - u.maju.value) * Math.min(1, dt * 6); lama = R; u.R.value = R; u.cair.value = Math.max(jepit((t - (dur - C)) / C), o.sisa ? 1 - o.sisa() : 0); u.uT.value = g.time; }, q, () => { q.geometry.dispose(); m.dispose(); });
}

/* ---------- kabut dan salju ---------- */
const papan = () => { const q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.attributes = { ...q.attributes }; return g; };
/** kabut dingin yang menjalar rendah di lantai dari satu titik ke luar. */
export function kabut(g: Game, asal: Di, r: number, dur: number, o: { n?: number; tinggi?: number; tebal?: number; dalam?: boolean } = {}) {
  const pos = tetap(asal);
  const n = o.n ?? 18, geo = papan(); geo.instanceCount = n; geo.setAttribute("aA", acak(n, 4, (i) => Math.random()));
  const m = bahan({ u: { uP: { value: v(0, 0, 0) }, uR: { value: r }, uD: { value: dur }, uH: { value: o.tinggi ?? 0.34 }, uK: { value: o.tebal ?? 1 }, uM: { value: o.dalam ? 1 : 0 }, uS: { value: 0 } }, vs: /* glsl */ `
      attribute vec4 aA; uniform vec3 uP; uniform float uS, uR, uD, uH, uM; varying vec2 vU; varying float vK, vB, vZ;
      void main(){ float mulai = aA.y * 0.3 * uD * (1.0 - 0.4 * uM), k = clamp((uS - mulai) / (uD - 0.3 * uD), 0.0, 1.0), a = aA.x * 6.2832, e = 1.0 - exp(-3.2 * k), d = uM > 0.5 ? uR * (1.0 - k * k) : uR * e * (0.45 + 0.55 * aA.z); vZ = uR * (0.42 + 0.34 * aA.w) * (0.55 + 0.6 * e);
        vec3 p = uP + vec3(sin(a) * d, uH * (0.35 + 0.65 * aA.w) + 0.22 * k, cos(a) * d); vec4 q = viewMatrix * vec4(p, 1.0); q.xy += position.xy * vec2(vZ * 1.8, vZ * 0.72); vU = position.xy * vec2(1.8, 0.72); vK = k; vB = aA.z * 40.0; gl_Position = projectionMatrix * q; }`,
    fs: /* glsl */ `varying vec2 vU; varying float vK, vB, vZ; uniform float uK;
      void main(){ vec2 q = (floor(vU * vZ * 22.0) + 0.5) / 22.0; float r = length(vU / vec2(0.9, 0.36)), f = n2(q * vec2(1.3, 2.3) + vec2(vB - uT * 0.3, vB)) * 0.6 + n2(q * vec2(3.2, 5.2) - vec2(uT * 0.42, vB)) * 0.4, d = (1.0 - r) * 0.95 + (f - 0.5) * 1.2 * smoothstep(1.0, 0.62, r) - vK * 0.58;
        if (d < 0.05 || r > 1.0) discard; float t = d > 0.56 ? 3.0 : d > 0.3 ? 2.2 : 1.4; gl_FragColor = vec4(mix(es(t), vec3(0.5, 0.68, 0.9), 0.4) * 0.9, (d > 0.56 ? 0.24 : d > 0.3 ? 0.16 : 0.085) * uK * min(1.0, vK * 9.0) * min(1.0, (1.0 - vK) * 3.0)); }` });
  const q = new THREE.Mesh(geo, m); q.frustumCulled = false; q.renderOrder = 6;
  return lari(g, dur, (_k, _d, t) => { m.uniforms.uS.value = t; m.uniforms.uT.value = g.time; (m.uniforms.uP.value as V3).copy(di(pos)); }, q, () => { geo.dispose(); m.dispose(); });
}
/** salju dalam sebuah kotak: melayang pelan, atau jadi garis-garis badai kalau `laju` besar. Seluruhnya dihitung kartu grafis. */
export function salju(g: Game, pusat: Di, kotak: V3, n: number, dur: number, o: { arah?: V3; laju?: Angka; ada?: Angka; besar?: number } = {}) {
  const geo = papan(), arah = (o.arah ?? v(0.25, -1, 0.1)).clone().normalize(), geser = v(0, 0, 0); geo.instanceCount = n; geo.setAttribute("aA", acak(n, 4, () => Math.random()));
  const m = bahan({ u: { uP: { value: v(0, 0, 0) }, uB: { value: kotak }, uG: { value: geser }, uV: { value: v(0, 0, 0) }, uAda: { value: 0 }, uS: { value: o.besar ?? 1 } }, vs: /* glsl */ `
      attribute vec4 aA; uniform vec3 uP, uB, uG, uV; uniform float uT, uAda, uS; varying vec2 vU; varying float vA, vL;
      void main(){ vec3 f = fract(aA.xyz + uG * (0.75 + 0.5 * aA.w) / uB) - 0.5, p = uP + f * uB; float laju = length(uV); p += vec3(sin(uT * 1.3 + aA.x * 40.0), 0.0, cos(uT * 1.1 + aA.y * 40.0)) * 0.12 / (1.0 + laju * 0.4);
        vec4 q = viewMatrix * vec4(p, 1.0); vec2 d = (viewMatrix * vec4(uV, 0.0)).xy; float l = length(d); d = l > 1e-3 ? d / l : vec2(0.0, 1.0); float s = (0.017 + 0.036 * aA.w * aA.w * aA.w) * uS; vL = clamp(l * 0.042, 0.0, 1.3); vU = position.xy * 2.0;
        q.xy += d * position.y * (s + vL) + vec2(-d.y, d.x) * position.x * s * (1.0 - 0.6 * min(1.0, vL * 3.0)); vec3 e = 1.0 - smoothstep(0.36, 0.5, abs(f)); vA = (0.45 + 0.55 * aA.w) * e.x * e.y * e.z * step(aA.z, uAda) * smoothstep(2.0, 4.6, -q.z); gl_Position = projectionMatrix * q; }`,
    fs: `varying vec2 vU; varying float vA, vL; void main(){ if (vA < 0.02) discard; vec2 a = abs(vU); if (vL < 0.09 && a.x + a.y > 1.15) discard; float t = vL < 0.09 ? 4.0 : vU.y > 0.0 ? 4.0 : 3.0; gl_FragColor = vec4(es(t), vA * (vL < 0.09 ? 0.92 : 0.12 + 0.5 * (vU.y * 0.5 + 0.5) * (vU.y * 0.5 + 0.5))); }` });
  const q = new THREE.Mesh(geo, m); q.frustumCulled = false; q.renderOrder = 7;
  return lari(g, dur, (_k, dt, t) => { const L = nilai(o.laju ?? 0.7); geser.addScaledVector(arah, L * dt); (m.uniforms.uV.value as V3).copy(arah).multiplyScalar(L); (m.uniforms.uP.value as V3).copy(di(pusat)); m.uniforms.uAda.value = nilai(o.ada ?? 1) * jepit(t / 0.5) * jepit((dur - t) / 0.7); m.uniforms.uT.value = g.time; }, q, () => { geo.dispose(); m.dispose(); });
}

/* ---------- jejak ---------- */
/** pita cahaya yang membuntuti satu titik: sorot mata di kegelapan, atau udara yang tersayat ujung sayap. */
export function jejak(g: Game, titik: () => V3 | undefined, dur: number, o: { lebar?: number; umur?: number; terang?: number; dingin?: boolean } = {}) {
  const N = 40, umur = o.umur ?? 0.42, lebar = o.lebar ?? 0.1, geo = new THREE.BufferGeometry(), at = (n: string, k: number) => { const a = new THREE.BufferAttribute(new Float32Array(N * 2 * k), k).setUsage(THREE.DynamicDrawUsage); geo.setAttribute(n, a); return a; }, P = at("position", 3), D = at("aD", 3), U = at("aU", 3), idx: number[] = []; for (let i = 0; i < N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } geo.setIndex(idx);
  const m = bahan({ u: { G: { value: o.terang ?? 1.5 }, uDingin: { value: o.dingin ? 1 : 0 } }, blending: THREE.AdditiveBlending, vs: `attribute vec3 aD, aU; varying vec3 vU; void main(){ vec4 q = viewMatrix * vec4(position, 1.0); vec2 d = (viewMatrix * vec4(aD, 0.0)).xy; float l = length(d); d = l > 1e-4 ? d / l : vec2(1.0, 0.0); q.xy += vec2(-d.y, d.x) * aU.y; q.z += 0.15; vU = aU; gl_Position = projectionMatrix * q; }`,
    fs: `varying vec3 vU; uniform float G, uDingin; void main(){ float y = abs(vU.y) / max(1e-4, vU.z), f = n2(vec2(vU.x * 9.0 - uT * 3.0, vU.y * 26.0)); float d = 1.0 - y - vU.x * 0.5 - (f - 0.3) * vU.x * 1.1; if (d < 0.0) discard; float t = d > 0.55 ? 4.0 : d > 0.28 ? 3.0 : 2.0; t -= uDingin; gl_FragColor = vec4(es(t) * G * (1.0 - vU.x * 0.7), 1.0); }` });
  const L: { p: V3; t: number }[] = [], q = new THREE.Mesh(geo, m), d = v(0, 0, 0); q.frustumCulled = false; q.renderOrder = 10;
  return lari(g, dur, (_k, _dt, t) => {
    const p = t < dur - umur ? titik() : undefined; if (p && L.length && L[0].p.distanceToSquared(p) > 1.4) L.length = 0; if (p) { if (!L.length || L[0].p.distanceToSquared(p) > 9e-4) L.unshift({ p: p.clone(), t }); else L[0].t = t; } while (L.length > N || (L.length && t - L[L.length - 1].t > umur)) L.pop();
    for (let i = 0; i < N; i++) { const a = L[Math.min(i, L.length - 1)], b = L[Math.min(i + 1, L.length - 1)], c = L[Math.max(0, Math.min(i, L.length - 1) - 1)], u = a ? jepit((t - a.t) / umur) : 1, w = a && L.length > 1 ? lebar * (1 - u) ** 0.7 * (i ? 1 : 0.45) : 0; if (a) d.copy(c.p).sub(b.p); for (const s of [0, 1]) { const k = i * 2 + s; if (a) P.setXYZ(k, a.p.x, a.p.y, a.p.z); D.setXYZ(k, d.x, d.y, d.z); U.setXYZ(k, u, (s * 2 - 1) * w, w); } }
    P.needsUpdate = D.needsUpdate = U.needsUpdate = true; m.uniforms.uT.value = g.time;
  }, q, () => { geo.dispose(); m.dispose(); });
}
/** satu cincin udara beku yang membesar sambil melaju, bergerigi seperti lingkar bulu. */
function cincinGema(g: Game, dari: V3, ke: V3, besar: number, dur: number) {
  const putar = new THREE.Quaternion().setFromUnitVectors(v(0, 0, 1), ke.clone().sub(dari).normalize()), m = bahan({ u: { k: { value: 0 }, s: { value: rnd(0, 20) }, z: { value: 1 } }, vs: "varying vec2 p; void main(){ p = position.xy * 2.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fs: /* glsl */ `varying vec2 p; uniform float k, s, z;
        void main(){ float G = max(8.0, z * ${PX / 2}.0); vec2 q = (floor(p * G) + 0.5) / G; float r = length(q), a = atan(q.y, q.x), gigi = abs(fract(a * 3.8197 + s) - 0.5) * 2.0, tepi = 0.96 - gigi * 0.02, w = (0.26 - 0.12 * k) * (0.7 + 0.3 * sin(a * 2.0 + s)) + 0.05, f = n2(vec2(a * 4.0 + s, r * 9.0 - uT * 6.0)), d = (tepi - r) / w; // 0 tepi depan, 1 buntut
          float serat = n2(vec2(a * 26.0 + s, d * 1.5 - uT * 3.0)); if (d < 0.0 || d > 1.05 - serat * 0.95 || f < k * k * 0.9 - 0.1) discard; gl_FragColor = vec4(es(4.2 - d * 3.2) * (d < 0.12 ? 1.3 : 1.0), (d < 0.16 ? 0.85 : d < 0.45 ? 0.34 : 0.16) * (1.0 - 0.6 * k)); }` }), q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); q.quaternion.copy(putar); q.frustumCulled = false; q.renderOrder = 9;
  lari(g, dur, (k, _d, t) => { const e = 1 - (1 - k) ** 1.6, z = besar * (0.22 + 0.78 * e); q.position.lerpVectors(dari, ke, e); q.scale.setScalar(z); m.uniforms.k.value = k; m.uniforms.z.value = z; m.uniforms.uT.value = t; }, q, () => { q.geometry.dispose(); m.dispose(); });
}
/** bekas tiga cakar: menyayat dari satu ujung ke ujung lain, lalu buyar jadi serpih embun. */
export function cakar(g: Game, pos: V3, besar: number, sudut: number, dur = 0.55, balik = 1) {
  const m = bahan({ u: { k: { value: 0 }, z: { value: besar }, s: { value: rnd(0, 20) } }, depthTest: false, vs: "varying vec2 p; void main(){ p = position.xy * 2.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fs: /* glsl */ `varying vec2 p; uniform float k, z, s;
      void main(){ float G = z * ${PX / 2}.0, sapu = min(1.0, k * 5.5), pudar = clamp((k - 0.26) / 0.74, 0.0, 1.0); vec2 q = (floor(p * G) + 0.5) / G; float t = -1.0;
        for (int i = 0; i < 3; i++) { float f = float(i) - 1.0, L = 0.95 - abs(f) * 0.17, x = q.x - f * 0.07, u = (x + L) / (2.0 * L), y = q.y - (sqrt(max(0.0, 3.24 - x * x)) - 1.62 + f * 0.24); if (u < 0.0 || u > sapu * 1.05) continue; // bilah melengkung, paling tebal sesudah tengah
          float w = 0.085 * pow(sin(3.1416 * pow(u, 1.35)), 0.8) * (1.0 - abs(f) * 0.2) * (1.0 - pudar * 0.8), d = abs(y) / max(w, 1e-3), buyar = n2(vec2(x * 7.0 + s, y * 24.0 - pudar * 2.0)); if (d > 1.0 || buyar < pudar * 1.15 - 0.1) continue;
          t = max(t, 4.2 - d * 1.9 - pudar * 2.0 + (u > sapu - 0.18 && sapu < 1.0 ? 1.0 : 0.0)); }
        if (t < 0.0) discard; gl_FragColor = vec4(es(t) * (t > 3.0 ? 1.45 : 1.05), 1.0); }` }), q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m), T = pos.clone(); q.scale.set(besar * balik, besar, 1); q.frustumCulled = false; q.renderOrder = 11;
  return lari(g, dur, (k) => { q.position.copy(T); q.quaternion.copy(g.camera.quaternion); q.rotateZ(sudut); m.uniforms.k.value = k; m.uniforms.uT.value = g.time; }, q, () => { q.geometry.dispose(); m.dispose(); });
}
/** gelombang dekut: beberapa cincin beruntun. */
export function gema(g: Game, dari: V3, ke: V3, besar: number, dur: number, n = 3) { for (let i = 0; i < n; i++) g.vfx.after(i * dur * 0.2 + 1e-3, () => cincinGema(g, dari, ke, besar * (1 - i * 0.14), dur)); }

/* ---------- bongkah es yang mengurung ---------- */
/** rumpun prisma es bening mengurung lawan. `tumbuh()` 0..1 naik dari kaki, `retak()` 0..1 urat retakan bercahaya. */
export function bongkah(g: Game, d: Actor, lebar: number, tinggi: number, dur: number, tumbuh: () => number, retak: () => number) {
  const dasar = (GEO.tegak ??= tegak()), geo = new THREE.BufferGeometry(), isi: Record<string, number[]> = { position: [], normal: [], aRusuk: [] }, o = new THREE.Object3D();
  // x, z, tinggi, jari-jari, condong: satu tiang induk, tiang-tiang penopang, lalu tunas di kaki
  for (const [x, z, h, r, c] of [[0, 0.05, 1, 0.5, 0.02], [0.34, 0.3, 0.8, 0.36, 0.2], [-0.38, 0.22, 0.72, 0.38, 0.22], [0.3, -0.42, 0.78, 0.4, 0.24], [-0.32, -0.46, 0.86, 0.36, 0.2], [0.02, 0.72, 0.52, 0.32, 0.34], [0.05, -0.86, 0.56, 0.36, 0.32], [0.72, 0.02, 0.44, 0.26, 0.42], [-0.74, -0.08, 0.4, 0.28, 0.44], [0.62, 0.62, 0.28, 0.18, 0.5], [-0.62, 0.64, 0.32, 0.2, 0.5], [0.6, -0.8, 0.34, 0.2, 0.46], [-0.6, -0.86, 0.3, 0.19, 0.5]]) {
    const w = Math.atan2(x, z); o.position.set(x, -0.02, z); o.quaternion.setFromUnitVectors(v(0, 1, 0), v(Math.sin(w) * c, 1, Math.cos(w) * c).normalize()); o.rotateY(w * 3 + h * 9); o.scale.set(r, h, r); o.updateMatrix(); const q = dasar.clone().applyMatrix4(o.matrix); for (const n in isi) isi[n].push(...(q.getAttribute(n).array as Float32Array)); q.dispose();
  }
  for (const n in isi) geo.setAttribute(n, new THREE.Float32BufferAttribute(isi[n], 3));
  const buat = (sisi: THREE.Side, order: number) => { const m = bahan({ u: { naik: { value: 0 }, retak: { value: 0 }, uB: { value: sisi === THREE.BackSide ? 1 : 0 } }, side: sisi, vs: "attribute vec3 aRusuk; varying vec3 vN, vW, vR, vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vW = w.xyz; vR = aRusuk; vP = position; gl_Position = projectionMatrix * viewMatrix * w; }", fs: /* glsl */ `varying vec3 vN, vW, vR, vP; uniform float naik, retak, uB;
      void main(){ vec3 E = normalize(cameraPosition - vW), N = normalize(vN), q = (floor(vW * ${PX}.0) + 0.5) / ${PX}.0; float f = n3(q * 4.0), batas = naik * 1.25 + (f - 0.5) * 0.16; if (vP.y > batas) discard;
        float l = abs(dot(N, normalize(vec3(-0.5, 0.72, 0.48)))), fr = pow(1.0 - abs(dot(N, E)), 2.0), t = 1.0 + l * 1.6 + fr * 1.7 + (n3(vec3(q.xz * 6.0, q.y * 2.5) - E * 1.6) - 0.5) * 1.6, al = 0.13 + fr * 0.34 + step(0.62, l) * 0.13;
        vec3 lebar = vR / max(fwidth(vR), vec3(1e-5)) * length(fwidth(vW)) * 0.75; if (min(lebar.x, min(lebar.y, lebar.z)) < 0.034) { t = l > 0.4 ? 4.0 : 3.0; al = 0.72; } float kilap = fract(dot(q, vec3(0.3, 0.45, -0.2)) - uT * 0.5); if (kilap < 0.05) { t += 1.0; al += 0.22; }
        if (batas - vP.y < 0.05) { t = 4.0; al = 0.95; } if (vP.y < 0.14 + f * 0.1) { t = 3.4; al = max(al, 0.72); }
        float u1 = abs(n3(q * 2.4 + 5.0) - 0.5), u2 = abs(n3(q * 5.2 + 11.0) - 0.5), jarak = length(vP.xz) * 0.2 + abs(vP.y - 0.55); float luas = retak * 1.25 - jarak; vec3 c; if (luas > 0.0 && (u1 < 0.026 + 0.02 * retak || (u2 < 0.022 && luas > 0.25))) { c = W[4] * (1.2 + retak * 1.6); al = 1.0; } else c = es(t); if (uB > 0.5) { c *= 0.55; al *= 0.7; }
        gl_FragColor = vec4(c, al); }` }); const q = new THREE.Mesh(geo, m); q.frustumCulled = false; q.renderOrder = order; return { m, q }; }, A = [buat(THREE.BackSide, 2), buat(THREE.FrontSide, 8)], grup = new THREE.Group(); grup.add(A[0].q, A[1].q); grup.scale.set(lebar, tinggi, lebar * 1.3); grup.rotation.y = d.facing;
  return lari(g, dur, () => { grup.position.set(d.pos.x + d.shakeX * 0.6, d.pos.y - 0.02, d.pos.z); for (const { m } of A) { m.uniforms.naik.value = tumbuh(); m.uniforms.retak.value = retak(); m.uniforms.uT.value = g.time; } }, grup, () => { geo.dispose(); for (const { m } of A) m.dispose(); });
}
type Warnai = Actor["mat"] & { asal?: THREE.Color; terang?: [THREE.Color, number] };
/** warna, sinar, dan laju tokoh kembali seperti semula, juga kalau adegannya terputus di tengah. */
export function pulihkan(a: Actor, tint: number) { const m = a.mat as Warnai; if (!m.asal && !m.terang) return; m.u.uTint.value.setScalar(tint); if (m.terang) m.u.uGlow.value = m.terang[1]; m.asal = m.terang = undefined; a.speed = 1; a.guling = 0; }
/** badannya menghitam sampai tinggal mata dan tanduknya yang menyala; 0 = pulih. */
export function siluet(a: Actor, k: number) { const m = a.mat as Warnai, c = m.u.uTint.value as THREE.Color; m.terang ??= [c.clone(), m.u.uGlow.value as number]; const [w, n] = m.terang; c.copy(w).multiplyScalar(1 - 0.9 * k); m.u.uGlow.value = n * (1 + 7.5 * k * k); if (k <= 0) m.terang = undefined; }
/** badan lawan membiru dan melambat; 0 = pulih. Warna asalnya dikembalikan sendiri. */
export function bekukan(d: Actor, k: number) {
  const m = d.mat as Warnai, c = m.u.uTint.value as THREE.Color; m.asal ??= c.clone(); const o = m.asal; c.setRGB(o.r * (1 - 0.52 * k), o.g * (1 - 0.2 * k), o.b * (1 + 0.28 * k)); d.rim(0.62, 0.95, 1.1, k * 1.5); d.speed = 1 - k * 0.97; if (k <= 0) { m.asal = undefined; d.speed = 1; }
}

/* ---------- langit ---------- */
/** bidang besar yang selalu menghadap kamera, digambar di belakang segalanya. */
function langit(g: Game, pos: Di, w: number, h: number, dur: number, u: Record<string, THREE.IUniform>, fs: string, tiap: (u: Record<string, THREE.IUniform>, q: THREE.Mesh) => void, order = -1) {
  const m = bahan({ u: { uR: { value: new THREE.Vector2(w, h) }, ...u }, vs: "varying vec2 vU; void main(){ vU = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fs: `varying vec2 vU; uniform vec2 uR; ${fs}` }), q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); q.scale.set(w, h, 1); q.frustumCulled = false; q.renderOrder = order;
  return { q, m, live: lari(g, dur, () => { q.position.copy(di(pos)); q.quaternion.copy(g.camera.quaternion); m.uniforms.uT.value = g.time; tiap(m.uniforms, q); }, q, () => { q.geometry.dispose(); m.dispose(); }) };
}
/** tirai cahaya utara yang mengelilingi gelanggang, di belakang pohon atau pilarnya; `denyut()` menerangkannya mengikuti dekut. */
export function aurora(g: Game, dur: number, tampak: () => number, denyut: () => number) {
  const luar = !!g.gelanggang?.hidup, r = luar ? 24 : 11.2, h = luar ? 15 : 7.4, m = bahan({ u: { a: { value: 0 }, d: { value: 0 }, uR: { value: r }, uH: { value: h } }, side: THREE.BackSide, blending: THREE.AdditiveBlending, vs: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fs: /* glsl */ `varying vec3 vP; uniform float a, d, uR, uH;
      void main(){ float G = 220.0 / uR, w = floor(atan(vP.x, vP.z) * uR * G) / (uR * G), y0 = (floor(vP.y * G) + 0.5) / G / uH + 0.5; vec2 c = vec2(cos(w), sin(w)); vec3 k = vec3(0.0);
        for (int i = 0; i < 3; i++) { float f = float(i); vec2 cc = c * (2.2 + f * 0.8) + f * 7.3 + vec2(uT * 0.05, -uT * 0.04 * (1.0 + f)); float dasar = 0.04 + f * 0.13 + (n2(cc) - 0.5) * 0.36 + (n2(cc * 3.1) - 0.5) * 0.12, y = (y0 - dasar) / (0.34 + 0.3 * n2(cc * 2.3 + 9.0)); if (y < 0.0 || y > 1.0) continue;
          float sinar = 0.25 + 0.75 * n2(c * (34.0 + f * 9.0) + f * 5.0 + uT * 0.35), e = pow(1.0 - y, 2.0) * sinar * smoothstep(0.0, 0.05, y) * smoothstep(0.25, 0.62, n2(cc * 0.9 + 3.0)) * (0.55 + d); e = floor(e * 9.0 + 0.5) / 9.0; k += (y < 0.12 ? vec3(0.5, 1.0, 0.86) : y < 0.45 ? vec3(0.12, 0.66, 0.74) : vec3(0.2, 0.2, 0.7)) * e; }
        k *= a * 0.75; if (k.g + k.b < 0.01) discard; gl_FragColor = vec4(k, 1.0); }` });
  const q = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 48, 1, true), m); q.position.y = luar ? 9.4 : 5.8; q.frustumCulled = false; q.renderOrder = -2;
  return lari(g, dur, () => { m.uniforms.a.value = tampak(); m.uniforms.d.value = denyut(); m.uniforms.uT.value = g.time; }, q, () => { q.geometry.dispose(); m.dispose(); });
}

/** sepasang-sepasang mata burung hantu yang membuka di kegelapan. */
export function mataGelap(g: Game, L: { p: V3; besar: number }[], dur: number, buka: (i: number, t: number) => number, silau: () => number = () => 0) {
  const n = L.length, geo = papan(); geo.instanceCount = n; geo.setAttribute("aP", acak(n, 4, (i) => { const q = L[i >> 2]; return [q.p.x, q.p.y, q.p.z, q.besar][i & 3]; })); const B = acak(n, 2, (i) => (i & 1 ? Math.random() : 0)); geo.setAttribute("aB", B);
  const m = bahan({ u: { uS: { value: 0 } }, vs: "attribute vec4 aP; attribute vec2 aB; varying vec2 vU, vB; varying float vZ; void main(){ vec4 q = viewMatrix * vec4(aP.xyz, 1.0); q.xy += position.xy * vec2(aP.w * 2.2, aP.w) * step(6.0, -q.z); vU = position.xy * vec2(2.2, 1.0); vB = aB; vZ = aP.w; gl_Position = projectionMatrix * q; }", fs: /* glsl */ `varying vec2 vU, vB; varying float vZ; uniform float uS;
      void main(){ float G = max(14.0, vZ * ${PX}.0); vec2 q = (floor(vU * G) + 0.5) / G, s = vec2(abs(q.x) - 0.42, q.y); float b = clamp(vB.x, 0.0, 1.2), atas = b * 0.31 - 0.15 + s.x * 0.62 - s.x * s.x * 0.9 - s.y, bawah = s.y + b * 0.27 + 0.015 - s.x * s.x * 0.6, r = length(s) / 0.31, w = atan(s.y, s.x);
        if (r < 1.0 && atas > 0.0 && bawah > 0.0) { float pupil = 0.42 - 0.24 * uS, serat = n2(vec2(w * 5.0 + vB.y * 9.0, r * 3.0)), t = 1.2 + smoothstep(0.98, pupil, r) * 2.1 + (serat - 0.5) * 1.3 + uS * 0.7; vec3 c = es(t) * (0.95 + 0.35 * uS);
          if (r > 0.9) c = W[0]; if (r < pupil) c = W[0] * 0.18; if (length(s - vec2(-0.075, 0.075)) < 0.045) c = W[4] * 1.3; if (atas < 0.035) c = W[3] * 1.1; gl_FragColor = vec4(c, 1.0); return; }
        float hal = (1.0 - length(s / vec2(0.5, 0.42))) * b * (0.35 + uS * 0.6); if (hal < 0.1) discard; gl_FragColor = vec4(W[1], hal > 0.36 ? 0.3 : hal > 0.22 ? 0.17 : 0.08); }` }), q = new THREE.Mesh(geo, m); q.frustumCulled = false; q.renderOrder = 5;
  return lari(g, dur, (_k, _d, t) => { for (let i = 0; i < n; i++) B.setX(i, buka(i, t)); B.needsUpdate = true; m.uniforms.uS.value = silau(); m.uniforms.uT.value = g.time; }, q, () => { geo.dispose(); m.dispose(); });
}
/** roh burung hantu raksasa yang terbentuk dari badai salju: kepala bertanduk, muka hati, dan dua sayap kipas. */
export const roh = (g: Game, pos: Di, tinggi: number, dur: number, u0: { ada: () => number; buka: () => number; sayap: () => number; besar?: () => number }) =>
  langit(g, pos, tinggi * 1.5, tinggi, dur, { ada: { value: 0 }, buka: { value: 0 }, sayap: { value: 0 } }, /* glsl */ `
  uniform float ada, buka, sayap;
  float ruas(vec2 p, vec2 a, vec2 b, float ra, float rb){ vec2 d = b - a; float h = clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0); return length(p - a - d * h) - mix(ra, rb, h); }
  // satu kipas bulu; mengembalikan tahap warna, atau -1
  float kipas(vec2 b, float A0, float A1, float n, float L0, float L1, float seed){ float r = length(b), f = (atan(b.y, b.x) - A0) / (A1 - A0); if (f < 0.0 || f > 1.0) return -1.0; float i = floor(f * n), x = fract(f * n) - 0.5, L = mix(L0, L1, sin(min(1.0, (i + 0.8) / n * 1.05) * 1.75)) * (0.95 + 0.1 * h1(i + seed)), v = r / L; if (v > 1.0 || v < 0.1) return -1.0; float w = 0.5 * (v < 0.74 ? 1.0 : 1.0 - pow((v - 0.74) / 0.26, 1.7)); if (abs(x) > w) return -1.0;
    float t = 0.7 + v * 1.9 + (n2(vec2(x * 7.0 + i * 3.0, v * 22.0)) - 0.5) * 1.1, e = length(vec2(x * 1.7, (v - 0.77) * 6.5)); if (e < 0.26) t = 4.0; else if (e < 0.46) t = 1.0; else if (e < 0.6) t = 3.0; if (abs(x) > w - 0.07) t = v > 0.6 ? 3.6 : 0.0; if (v > 0.93) t = 4.0; return t; }
  void main(){
    vec2 p = (floor(vU * uR * ${PX - 6}.0) + 0.5) / ${PX - 6}.0 / uR.y * 2.7, s = vec2(abs(p.x), p.y); float t = -1.0, mata = 0.0;
    float k = kipas(s - vec2(0.2, -0.1), -1.25 + sayap * 0.45, 0.62 + sayap * 0.62, 12.0, 0.72, 1.62, 1.0); if (k >= 0.0) t = k; k = kipas(s - vec2(0.2, -0.04), -1.1 + sayap * 0.45, 0.66 + sayap * 0.62, 9.0, 0.4, 0.9, 7.0); if (k >= 0.0) t = k - 0.8;
    vec2 bd = p - vec2(0.0, -0.34); float rb = length(bd / vec2(0.36, 0.56)); if (rb < 1.0) t = 0.6 + (1.0 - rb) * 1.1 + step(0.5, fract(bd.y * 9.0 + abs(fract(bd.x * 9.0) - 0.5) * 1.4)) * 0.8;
    if (p.y < -0.62) { float x = p.x + sin(p.y * 7.0 + uT * 1.5) * 0.08; float bl = n2(vec2(x * 11.0, p.y * 6.0 + uT * 2.2)); if (abs(x) < 0.34 * (1.0 + (p.y + 0.62) * 1.7) && bl > 0.2 + (-0.62 - p.y) * 1.1) t = 0.9 + bl * 2.0 + (-0.62 - p.y) * 1.6; }
    vec2 h = p - vec2(0.0, 0.26); float rh = length(h / vec2(0.44, 0.4)), ah = atan(h.x, h.y); if (rh < 1.0 + 0.05 * abs(sin(ah * 17.0))) { t = 0.8 + n2(vec2(ah * 9.0, rh * 5.0)) * 1.5; vec2 m = vec2(abs(h.x) - 0.17, h.y + 0.02); float muka = length(m / vec2(0.23, 0.27)); if (muka < 1.0 + 0.06 * sin(atan(m.y, m.x) * 19.0) && h.y < 0.06 + abs(h.x) * 0.9) t = 2.7 + n2(vec2(atan(m.y, m.x) * 6.0, muka * 4.0)) * 0.8;
      float r = length(m / 0.125), kel = m.y - m.x * 0.42; if (r < 1.28 && kel < buka * 0.17 - 0.03 && m.y > -buka * 0.14) { t = r < 0.42 ? 4.0 : r < 0.68 ? 3.0 : r < 1.0 ? 2.0 : 0.0; mata = r < 1.0 ? 1.0 : 0.0; } else if (r < 1.28) t = 0.0; if (abs(h.x) < 0.045 * (1.0 - abs(h.y + 0.14) / 0.12) && h.y < -0.04) t = 0.0; }
    float tn = min(ruas(s, vec2(0.04, 0.4), vec2(0.24, 0.56), 0.028, 0.03), ruas(s, vec2(0.24, 0.56), vec2(0.42, 0.7), 0.03, 0.026)); tn = min(tn, ruas(s, vec2(0.42, 0.7), vec2(0.4, 0.96), 0.026, 0.002)); tn = min(tn, ruas(s, vec2(0.3, 0.61), vec2(0.5, 0.63), 0.024, 0.002)); tn = min(tn, ruas(s, vec2(0.42, 0.72), vec2(0.57, 0.82), 0.022, 0.002)); tn = min(tn, ruas(s, vec2(0.22, 0.55), vec2(0.24, 0.72), 0.022, 0.002)); if (tn < 0.0) t = tn > -0.008 ? 2.0 : 4.0;
    if (t < 0.0) discard; float angin = n2(vec2(p.x * 3.0 + uT * 1.7, p.y * 4.0 + uT * 0.4)) * 0.6 + n2(vec2(p.x * 9.0 + uT * 3.4, p.y * 15.0)) * 0.4, jauh = length(p * vec2(0.55, 0.8)); if (mata < 0.5 && angin > ada * 1.5 - jauh * 0.42 - 0.12) discard; if (mata < 0.5 && ada > 0.4 && angin > ada * 1.5 - jauh * 0.42 - 0.17) t = 4.0; if (mata > 0.5 && buka < 0.05) discard;
    float al = mata > 0.5 ? 1.0 : (0.26 + 0.15 * t) * min(1.0, ada * 1.3); gl_FragColor = vec4(es(t) * (mata > 0.5 && t > 2.5 ? 2.0 : 1.0), al); }`, (u, q) => { u.ada.value = u0.ada(); u.buka.value = u0.buka(); u.sayap.value = u0.sayap(); const b = u0.besar?.() ?? 1; q.scale.set(tinggi * 1.5 * b, tinggi * b, 1); }, 4);

/** merakit semua shader di atas di balik layar muat, supaya tidak ada yang tersendat di tengah adegan. */
export function panaskanEmbun(g: Game) {
  gambarDulu(g.renderer, g.scene, g.camera, g.post.composer.inputBuffer, () => {
    const p = v(0, 0.5, 0), T = 0.02, satu = () => 1; for (const b of ["tegak", "tombak", "serpih"] as Bentuk[]) new Kristal(g, 1, b, T, (K) => K.taruh(0, p, v(0, 1, 0), 0.1, 0.1)); embunLantai(g, p, 0.2, T); kabut(g, p, 0.2, T, { n: 1 }); salju(g, p, v(1, 1, 1), 1, T); jejak(g, () => p, T); cincinGema(g, p, v(0, 0.5, 1), 0.1, T); cakar(g, p, 0.1, 0, T);
    bongkah(g, g.rhino, 0.1, 0.1, T, satu, () => 0); aurora(g, T, satu, satu); mataGelap(g, [{ p, besar: 0.1 }], T, satu); roh(g, p, 0.1, T, { ada: satu, buka: satu, sayap: () => 0 });
    return () => { for (let i = 0; i < 3; i++) g.fx.update(T); };
  });
}
