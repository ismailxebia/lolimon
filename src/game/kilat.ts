/** Kilat hitam, darah, dan garis tebasan: semuanya badan 3D dari kapsul (dua ujung berjari-jari sendiri) bergaris tepi tebal seperti tinta anime.
 *  Darahnya cairan sungguhan, ada di cairan.ts. */
import * as THREE from "three";
import { lari, PX } from "./embun";
import type { Game } from "./game";

type V3 = THREE.Vector3;
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), rnd = (a: number, b: number) => a + Math.random() * (b - a), batas = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const DARAH = ["#4a0514", "#8e0c20", "#d01c34", "#ff5262", "#ffe2da"], HITAM = ["#050208", "#0b0412", "#1a0a24", "#3a1240", "#ff5a78"], PUTIH = ["#ffd6dc", "#fff2f0", "#ffffff", "#ffffff", "#ffffff"];
export type Tinta = "darah" | "kapur" | "kertas" | "hitam" | "putih" | "toska";
const TINTA: Record<Tinta, { w: string[]; tepi: string; kuat: number; inti: number }> = {
  darah: { w: DARAH, tepi: "#160107", kuat: 1, inti: 1 }, hitam: { w: HITAM, tepi: "#ff1f45", kuat: 3.4, inti: 1 }, kapur: { w: ["#000000", "#000000", "#000000", "#000000", "#101014"], tepi: "#ffffff", kuat: 1.6, inti: 1 }, kertas: { w: ["#ffffff", "#ffffff", "#ffffff", "#ffffff", "#ffffff"], tepi: "#ffffff", kuat: 1, inti: 1 }, putih: { w: PUTIH, tepi: "#ff2f52", kuat: 2.6, inti: 2.6 }, toska: { w: ["#c9fff0", "#e8fffa", "#ffffff", "#ffffff", "#ffffff"], tepi: "#2fd6b0", kuat: 2.4, inti: 2.2 },
};
let bola: THREE.BufferGeometry | undefined;
/** kumpulan kapsul dalam dua gambar: badan dan garis tepinya. */
export class Kapsul {
  readonly grup = new THREE.Group(); private a: THREE.InstancedBufferAttribute; private b: THREE.InstancedBufferAttribute; private geo: THREE.InstancedBufferGeometry; private m: THREE.ShaderMaterial[]; n = 0;
  constructor(readonly maks: number, tinta: Tinta, tepi: number) {
    bola ??= new THREE.SphereGeometry(1, 7, 6); const T = TINTA[tinta], g = (this.geo = new THREE.InstancedBufferGeometry()); g.index = bola.index; g.setAttribute("position", bola.attributes.position);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(maks * 4), 4).setUsage(THREE.DynamicDrawUsage); this.b = new THREE.InstancedBufferAttribute(new Float32Array(maks * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute("aA", this.a); g.setAttribute("aB", this.b); g.instanceCount = 0;
    const c3 = (h: string, k = 1) => { const c = new THREE.Color(h); return v(c.r * k, c.g * k, c.b * k); };
    this.m = [0, 1].map((hull) => new THREE.ShaderMaterial({ side: hull ? THREE.BackSide : THREE.FrontSide, uniforms: { W: { value: T.w.map((h) => c3(h, T.inti)) }, uTepi: { value: c3(T.tepi, T.kuat) }, uLebar: { value: hull ? tepi : 0 } },
      vertexShader: /* glsl */ `attribute vec4 aA, aB; uniform float uLebar; varying vec3 vN, vW;
        void main(){ vec3 d = aB.xyz - aA.xyz; float l = length(d); vec3 y = l > 1e-4 ? d / l : vec3(0, 1, 0), x = normalize(abs(y.y) > 0.9 ? cross(y, vec3(1, 0, 0)) : cross(y, vec3(0, 1, 0))), z = cross(x, y); vec4 e = position.y >= 0.0 ? aB : aA;
          vec3 n = x * position.x + y * position.y + z * position.z; float r = e.w > 0.0005 ? e.w + uLebar * min(1.0, e.w * 30.0) : 0.0; vN = n; vW = e.xyz + n * r; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`,
      fragmentShader: hull ? "uniform vec3 uTepi; void main(){ gl_FragColor = vec4(uTepi, 1.0); }" : /* glsl */ `uniform vec3 W[5]; varying vec3 vN, vW;
        void main(){ vec3 q = (floor(vW * ${PX + 6}.0) + 0.5) / ${PX + 6}.0, N = normalize(vN), E = normalize(cameraPosition - q), L = normalize(vec3(-0.5, 0.75, 0.35)); float t = 0.7 + dot(N, L) * 1.6 + pow(1.0 - max(dot(N, E), 0.0), 2.0) * 0.8; if (dot(N, normalize(L + E)) > 0.93) t = 4.0; int i = int(clamp(floor(t + 0.5), 0.0, 4.0)); gl_FragColor = vec4(i == 0 ? W[0] : i == 1 ? W[1] : i == 2 ? W[2] : i == 3 ? W[3] : W[4], 1.0); }` }));
    for (const m of this.m) { const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = 7; this.grup.add(q); }
  }
  isi(a: V3, ra: number, b: V3, rb: number) { if (this.n >= this.maks) return; const i = this.n++ * 4, A = this.a.array as Float32Array, B = this.b.array as Float32Array; A[i] = a.x; A[i + 1] = a.y; A[i + 2] = a.z; A[i + 3] = ra; B[i] = b.x; B[i + 1] = b.y; B[i + 2] = b.z; B[i + 3] = rb; }
  kirim() { this.geo.instanceCount = this.n; this.a.needsUpdate = this.b.needsUpdate = true; }
  buang() { this.geo.dispose(); for (const m of this.m) m.dispose(); }
}

/* ---------- kilat hitam ---------- */
interface Cabang { p: V3[]; r: number }
/** garis patah-patah dari a ke b, dibelah dua berulang kali. */
function patah(a: V3, b: V3, kacau: number, n: number) { let P = [a, b], k = kacau; for (let z = 0; z < n; z++) { const Q: V3[] = [P[0]]; for (let i = 0; i < P.length - 1; i++) { const c = P[i].clone().lerp(P[i + 1], rnd(0.36, 0.64)); c.x += rnd(-k, k); c.y += rnd(-k, k); c.z += rnd(-k, k); Q.push(c, P[i + 1]); } P = Q; k *= 0.54; } return P; }
export interface AturKilat { tebal?: number; cabang?: number; dur?: number; kacau?: number; tepi?: number; tinta?: Tinta; /** jeda sebelum bentuknya berganti. */ kedip?: number }
/** petir hitam di antara pasangan titik; `titik()` dipanggil tiap kali bentuknya berganti. */
export function kilat(g: Game, titik: () => [V3, V3][], o: AturKilat = {}) {
  const { tebal = 0.05, cabang = 3, dur = 0.4, kacau = 0.4, tepi = 0.035, kedip = 0.05 } = o, K = new Kapsul(420, o.tinta ?? "hitam", tepi); let lagi = -1, C: Cabang[] = [];
  return lari(g, dur, (k, _dt, t) => {
    if (t > lagi) { lagi = t + kedip; C = []; for (const [a, b] of titik()) { const L = a.distanceTo(b), P = patah(a, b, kacau * Math.min(1, L * 0.35), L > 2.5 ? 4 : 3); C.push({ p: P, r: tebal }); for (let i = 0; i < cabang; i++) { const j = 1 + Math.floor(Math.random() * (P.length - 3)), d = P[j + 1].clone().sub(P[j]).normalize().add(v(rnd(-1, 1), rnd(-0.8, 1), rnd(-1, 1))).normalize(); C.push({ p: patah(P[j], P[j].clone().addScaledVector(d, L * rnd(0.14, 0.34)), kacau * 0.3, 2), r: tebal * 0.55 }); } } }
    K.n = 0; const tipis = k < 0.55 ? 1 : 1 - (k - 0.55) / 0.45; for (const c of C) for (let i = 0; i < c.p.length - 1; i++) { const m = c.p.length - 1, w = (x: number) => c.r * tipis * (c.r < tebal ? 1 - x / m : 0.45 + 0.55 * Math.sin((x / m) * Math.PI)); K.isi(c.p[i], w(i), c.p[i + 1], w(i + 1)); } K.kirim();
  }, K.grup, () => K.buang());
}
/** kilat hitam merambat di seluruh badan seseorang. */
export const kilatBadan = (g: Game, c: () => V3, jari: number, dur: number, n = 5, o: AturKilat = {}) => kilat(g, () => Array.from({ length: n }, () => { const p = () => { const a = rnd(0, 6.283), y = rnd(-0.9, 0.9), s = Math.sqrt(1 - y * y); return c().add(v(Math.cos(a) * s, y, Math.sin(a) * s).multiplyScalar(jari * rnd(0.85, 1.25))); }; return [p(), p()] as [V3, V3]; }), { dur, tebal: 0.032, cabang: 1, kacau: 0.5, ...o });
/** garis lurus tajam yang membelah ruang: muncul seketika, lalu menipis. */
export function garisTebas(g: Game, pusat: V3, arah: V3, panjang: number, dur: number, o: { tebal?: number; tinta?: Tinta; tahan?: number; tepi?: number } = {}) {
  const K = new Kapsul(2, o.tinta ?? "putih", o.tepi ?? 0.03), d = arah.clone().normalize(), a = pusat.clone(), b = pusat.clone(), tebal = o.tebal ?? 0.05, th = o.tahan ?? 0.3;
  return lari(g, dur, (k) => { const u = 1 - (1 - batas(k / 0.12)) ** 3, r = tebal * (k < th ? 1 : 1 - (k - th) / (1 - th)); a.copy(pusat).addScaledVector(d, -panjang * 0.5 * u); b.copy(pusat).addScaledVector(d, panjang * 0.5 * u); K.n = 0; K.isi(pusat, r, a, 0.002); K.isi(pusat, r, b, 0.002); K.kirim(); }, K.grup, () => K.buang());
}

/** bekas tebasan melengkung: bilah cahaya berbentuk bulan sabit bervolume, tebal di tengah dan setajam jarum di kedua ujung. `a`, `b` = arah mata tebasan di bidangnya. */
export function sabitTebas(g: Game, pusat: V3, a: V3, b: V3, R: number, dur: number, o: { dari?: number; ke?: number; tebal?: number; tinta?: Tinta; gerak?: V3 } = {}) {
  const N = 26, K = new Kapsul(N * 2, o.tinta ?? "kapur", 0.05), { dari = -1.9, ke = 1.5, tebal = 0.3 } = o, p = v(0, 0, 0), q = v(0, 0, 0), c = pusat.clone();
  return lari(g, dur, (k) => { const u = 1 - (1 - batas(k / 0.3)) ** 4, w = batas((k - 0.35) / 0.65) ** 1.6, t = (i: number, l: number, ke2: V3) => { const x = i / N, s = dari + (ke - dari) * (w + (u - w) * x), r = R * (l ? 0.9 : 1); return ke2.copy(c).addScaledVector(a, Math.cos(s) * r).addScaledVector(b, Math.sin(s) * r); }, g1 = (i: number, l: number) => Math.sin((i / N) * Math.PI) ** 0.8 * tebal * (l ? 0.55 : 1) * (1 - k * 0.5); if (o.gerak) c.copy(pusat).addScaledVector(o.gerak, k); K.n = 0; for (const l of [0, 1]) for (let i = 0; i < N; i++) K.isi(t(i, l, p), g1(i, l) * 0.5, t(i + 1, l, q), g1(i + 1, l) * 0.5); K.kirim(); }, K.grup, () => K.buang());
}
/** garis-garis laju tipis yang menyusul arah gerak, tersebar di sekeliling lintasannya. */
export function garisLaju(g: Game, dari: V3, ke: V3, n: number, dur: number, sebar = 1.4, tinta: Tinta = "toska") {
  const K = new Kapsul(n, tinta, 0), d = ke.clone().sub(dari), L = d.length(); d.normalize(); const G = Array.from({ length: n }, () => ({ o: v(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(sebar), t: rnd(0, 0.5), l: rnd(0.12, 0.42) * L, r: rnd(0.006, 0.02) })), p = v(0, 0, 0), q = v(0, 0, 0);
  return lari(g, dur, (k) => { K.n = 0; for (const x of G) { const u = batas((k - x.t) / 0.5); if (u <= 0 || u >= 1) continue; p.copy(dari).add(x.o).addScaledVector(d, u * L * 1.25 - x.l); q.copy(p).addScaledVector(d, x.l); K.isi(p, 0.001, q, x.r * Math.sin(u * Math.PI)); } K.kirim(); }, K.grup, () => K.buang());
}
