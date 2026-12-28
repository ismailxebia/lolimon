/** CAHAYA HALUS untuk adegan menangkap. Tidak ada kisi piksel yang membesar di sini: garisnya setipis satu dua piksel layar, gradasinya mulus dengan butir film,
 *  jadi menyatu dengan cahaya dan kabut hutannya. */
import * as THREE from "three";
import type { Game } from "./game";
import { DERAU2 } from "./derau";

type V3 = THREE.Vector3; const V = THREE.Vector3;
const DATAR = "varying vec2 q; void main(){ q = (uv - 0.5) * 2.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
const MAJU = "uniform float uMaju; varying vec2 q; void main(){ q = (uv - 0.5) * 2.0; vec4 m = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * m; vec4 d = projectionMatrix * vec4(m.xy, min(m.z + uMaju, -0.2), 1.0); gl_Position.z = d.z / d.w * gl_Position.w; }";
const bidang = new THREE.PlaneGeometry(1, 1);
const tambah = (u: Record<string, { value: unknown }>, frag: string) => new THREE.Mesh(bidang, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: DATAR, fragmentShader: `varying vec2 q; ${DERAU2} ${frag}` }));

/* ---------- kilau ---------- */
/** satu letupan cahaya: inti lembut, jarum-jarum sinar halus, seberkas cahaya mendatar, dan gelombang tipis yang melebar. */
export function kilau(g: Game, di: V3 | (() => V3), besar: number, inti: string, panas: string, dur = 0.7, o: { jarum?: number; ombak?: number; garis?: number; pusat?: number; /** seberapa jauh kedalamannya dimajukan ke kamera; 0 = boleh tertutup benda di depannya */ maju?: number } = {}) {
  const u = { k: { value: 0 }, uB: { value: Math.random() * 40 }, uO: { value: new THREE.Vector4(o.pusat ?? 1, o.jarum ?? 1, o.garis ?? 0.7, o.ombak ?? 1) }, uI: { value: new THREE.Color(inti) }, uP: { value: new THREE.Color(panas) }, uMaju: { value: o.maju ?? besar } };
  const m = tambah(u, `uniform float k, uB; uniform vec4 uO; uniform vec3 uI, uP; void main(){ float r = length(q); if (r > 1.0) discard; vec2 a = q / max(r, 1e-4); float hidup = pw(1.0 - k, 1.8), buka = 1.0 - pw(1.0 - k, 4.0);
    float c = (exp(-r * r * 90.0 / (0.25 + buka)) * 1.5 + exp(-r * 8.0) * 0.4) * uO.x * hidup;
    float j = pw(n2(a * 7.0 + uB), 5.0) * 3.0 + pw(n2(a * 21.0 + uB * 2.0), 7.0) * 3.2; j *= exp(-r * (2.4 + 5.0 * (1.0 - buka))) * smoothstep(0.0, 0.06, r) * uO.y * hidup * smoothstep(1.0, 0.5, r);
    float s = exp(-abs(q.y) * 150.0) * exp(-abs(q.x) * (3.0 + 5.0 * k)) * uO.z * hidup;
    float R = buka * 0.86, w = 0.004 + fwidth(r), o = smoothstep(w * 1.6, 0.0, abs(r - R)) * 0.9 + exp(-abs(r - R) * 26.0) * step(r, R) * 0.2; o *= (0.55 + 0.45 * n2(a * 5.0 + uB)) * pw(1.0 - k, 1.4) * uO.w * smoothstep(0.0, 0.08, k);
    vec3 w3 = mix(uI, uP, clamp(c * 0.9 + j * 0.3, 0.0, 1.0)) * (c * 1.7 + j * 0.9) + uP * s * 1.6 + mix(uI, uP, 0.5) * o * 1.1; w3 += (butir() - 0.5) * 0.02 * step(0.01, dot(w3, vec3(1.0))); gl_FragColor = vec4(max(w3, 0.0), 1.0); }`);
  // letupannya bulat utuh: kedalamannya dimajukan, jadi bidang gerbang atau tanah di dekatnya tidak pernah memotongnya
  (m.material as THREE.ShaderMaterial).vertexShader = MAJU; m.scale.setScalar(besar * 2); m.renderOrder = 9; m.frustumCulled = false; const taruh = () => { m.position.copy(typeof di === "function" ? di() : di); m.quaternion.copy(g.camera.quaternion); }; taruh();
  return g.fx.run(dur, (k) => { u.k.value = k; taruh(); }, m, () => { m.removeFromParent(); (m.material as THREE.Material).dispose(); });
}
/** riak cahaya tipis di tanah. */
export function riak(g: Game, di: V3, jari: number, warna: string, dur = 0.8, terang = 1) {
  const u = { k: { value: 0 }, uC: { value: new THREE.Color(warna).multiplyScalar(terang) } };
  const m = tambah(u, "uniform float k; uniform vec3 uC; void main(){ float r = length(q), R = 1.0 - pw(1.0 - k, 3.0), w = 0.006 + fwidth(r); if (r > 1.0) discard; float a = atan(q.y, q.x), p = 0.5 + 0.5 * n2(q / max(r, 1e-3) * 6.0); float o = smoothstep(w * 1.6, 0.0, abs(r - R * 0.96)) + exp(-(R * 0.96 - r) * 11.0) * step(r, R * 0.96) * 0.3 + smoothstep(w, 0.0, abs(r - R * 0.8)) * 0.35; gl_FragColor = vec4(uC * o * p * pw(1.0 - k, 1.5), 1.0); }");
  m.rotation.x = -Math.PI / 2; m.position.copy(di); m.position.y += 0.07; m.scale.setScalar(jari * 2); m.renderOrder = 4; m.frustumCulled = false; return g.fx.run(dur, (k) => (u.k.value = k), m, () => { m.removeFromParent(); (m.material as THREE.Material).dispose(); });
}

/* ---------- serbuk ---------- */
/** bara dan debu cahaya: titik kecil lembut ditambah goresan setipis rambut yang memanjang menurut lajunya. */
export function serbuk(g: Game, p: V3, n: number, warna: string[], cepat = 4, o: { naik?: number; sebar?: number | [number, number, number]; arah?: V3; kerucut?: number; ke?: V3; tarik?: number; pusar?: number; umur?: [number, number]; besar?: number; gores?: number; seret?: number } = {}) {
  const dasar = { pos: p, spread: o.sebar ?? 0.12, dir: o.arah, cone: o.kerucut ?? 1, drag: o.seret ?? 2, gravity: -(o.naik ?? 0), attract: o.ke, pull: o.tarik, swirl: o.pusar, colors: warna }, b = o.besar ?? 1, gores = Math.round(n * (o.gores ?? 0.4));
  if (n - gores > 0) g.fx.emit({ ...dasar, n: n - gores, speed: [cepat * 0.12, cepat * 0.8], life: o.umur ?? [0.6, 1.7], size: [0.085 * b, 0.02 * b], gain: 2.6, kind: "glow" });
  if (gores > 0) g.fx.emit({ ...dasar, n: gores, speed: [cepat * 0.4, cepat * 1.15], life: (o.umur ?? [0.6, 1.7]).map((x) => x * 0.55) as [number, number], size: [0.034 * b, 0.01 * b], gain: 2.4, kind: "spark", stretch: 1.5 });
}
/** debu tanah yang lembut, bukan gumpalan bersudut. */
export function debu(g: Game, p: V3, n: number, jari = 1.2, kuat = 1) {
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, d = new V(Math.cos(a), 0.22, Math.sin(a)); g.fx.emit({ n: 1, pos: p.clone().addScaledVector(d, jari * (0.5 + Math.random() * 0.5)).setY(p.y + 0.12), spread: 0.12, dir: d, cone: 0.25, speed: [0.8 * kuat, 2.6 * kuat], drag: 2.4, gravity: -0.12, life: [0.7, 1.7], size: [0.5, 1.5], colors: ["#7d705c", "#4a463e"], alpha: 0.2, kind: "glow", add: false }); }
}

/* ---------- fajar ---------- */
/** cahaya di belakang kartu yang terbuka: ribuan helai sinar halus yang bernapas, bukan bilah-bilah tebal. */
export class Fajar {
  u = { uA: { value: 0 }, uT: { value: Math.random() * 20 }, uI: { value: new THREE.Color() }, uP: { value: new THREE.Color() } }; m: THREE.Mesh;
  constructor(inti: string, panas: string, besar = 8.5) {
    this.u.uI.value.set(inti); this.u.uP.value.set(panas); this.m = tambah(this.u, `uniform float uA, uT; uniform vec3 uI, uP; void main(){ float r = length(q); if (r > 1.0) discard; vec2 a = q / max(r, 1e-4); float c = cos(uT * 0.05), s = sin(uT * 0.05); vec2 b = mat2(c, -s, s, c) * a, d = mat2(c, s, -s, c) * a;
      float j = pw(n2(b * 5.0 + uT * 0.05), 2.4) * 0.85 + pw(n2(d * 15.0 - uT * 0.07), 3.2) * 0.8 + pw(n2(b * 41.0 + 3.0), 4.0) * 0.7; j *= smoothstep(1.0, 0.12, r) * exp(-r * 1.7); float inti = exp(-r * r * 26.0) * 0.55 + exp(-r * 5.0) * 0.38, debu = pw(n2(q * 60.0 - a * uT * 1.6), 14.0) * 2.0 * exp(-r * 2.0);
      vec3 w = mix(uI, uP, clamp(inti + j * 0.35, 0.0, 1.0)) * (j * 0.95 + inti) + uP * debu; w += (butir() - 0.5) * 0.018; gl_FragColor = vec4(max(w, 0.0) * uA * smoothstep(1.0, 0.7, r), 1.0); }`); this.m.scale.setScalar(besar * 2); this.m.frustumCulled = false; this.m.renderOrder = 2; this.m.visible = false;
  }
  update(dt: number, cam: THREE.Camera) { this.u.uT.value += dt; this.m.visible = this.u.uA.value > 0.004; this.m.quaternion.copy(cam.quaternion); }
}

/* ---------- goresan ---------- */
/** alur cakar di tanah: memanjang mengikuti kaki yang terseret, membara di ujungnya lalu mendingin jadi parit gelap. */
export class Goresan {
  u = { uK: { value: 0 }, uA: { value: 0 }, uT: { value: 0 }, uP: { value: 1 }, uC: { value: new THREE.Color() } }; m: THREE.Mesh; private awal = new V();
  constructor(warna: string, readonly lebar = 1.5) {
    this.u.uC.value.set(warna); this.m = new THREE.Mesh(bidang, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, vertexShader: DATAR, fragmentShader: `varying vec2 q; uniform float uA, uT, uP; uniform vec3 uC; ${DERAU2} void main(){ float y = (q.y * 0.5 + 0.5) * uP, g = 0.0, api = 0.0; for (int i = 0; i < 6; i++) { float f = float(i), x0 = (f < 2.5 ? -0.62 + f * 0.15 : 0.32 + (f - 3.0) * 0.15) + (n2(vec2(y * 2.6, f * 7.0)) - 0.5) * 0.07, w = (0.016 + 0.014 * n2(vec2(y * 7.0, f * 3.0))) * smoothstep(0.0, 0.18, y - 0.06 * n2(vec2(f, 1.0))) * smoothstep(uP, uP - 0.05, y), d = abs(q.x - x0); g = max(g, smoothstep(w + 0.012, w * 0.4, d) * step(0.001, w)); api = max(api, exp(-d * 26.0) * step(0.001, w)); }
      float panas = exp(-y * 1.6), b = butir(); vec3 c = mix(vec3(0.02, 0.012, 0.012), uC * (0.7 + 0.5 * n2(vec2(y * 9.0, uT * 3.0))), panas * g); gl_FragColor = vec4(c + uC * api * panas * 0.25, clamp(max(g * 0.85, api * panas * 0.35) + (b - 0.5) * 0.02, 0.0, 1.0) * uA); }` })); this.m.rotation.x = -Math.PI / 2; this.m.renderOrder = 3; this.m.frustumCulled = false; this.m.visible = false;
  }
  mulai(p: V3) { this.awal.copy(p); this.m.visible = true; this.u.uA.value = 1; }
  /** kakinya sekarang di `p`; alurnya terbentang dari titik mulai sampai ke sana. */
  sampai(p: V3, dt = 0) { const a = p.z, b = this.awal.z, l = Math.max(0.02, b - a); this.u.uT.value += dt; this.u.uP.value = l; this.m.scale.set(this.lebar, l, 1); this.m.position.set((p.x + this.awal.x) / 2, 0.083, (a + b) / 2); this.m.rotation.z = Math.PI; }
}
