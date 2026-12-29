/**
 * Efek shader: tiap efek adalah gambar prosedural berpiksel (kisi 26 piksel per unit, senada dengan sprite),
 * bukan tumpukan partikel. Ada juga lapisan distorsi terpisah yang membengkokkan layar (udara panas, gelombang kejut).
 */
import * as THREE from "three";
import type { Fx } from "./fx";
import { HP } from "./mutu";
import { GLSL_PADAT, uPadat, type Actor } from "./sprite";

const V = THREE.Vector3;
type V3 = THREE.Vector3;
type At = V3 | (() => V3);
const at = (p: At) => (typeof p === "function" ? p() : p);

/** lima warna: inti, panas, sedang, dingin, asap. */
export type Pal = "api" | "surya" | "batu" | "emas" | "tinta" | "hitam" | "angin" | "magma" | "embun" | "kaca";
const PAL: Record<Pal, [string[], number]> = {
  api: [["#fff7d0", "#ffc83c", "#ff7a1c", "#c22a16", "#3a2228"], 2.1],
  surya: [["#fffbe8", "#ffe07a", "#ffa02c", "#e0481a", "#4a2a2c"], 2.6],
  batu: [["#f2fffb", "#8affea", "#2fd8bd", "#14786f", "#2a3038"], 1.9],
  magma: [["#fff2b8", "#ffb141", "#ff5519", "#a72b12", "#34232b"], 1.85],
  /** putih salju, es, lalu nila bulu burung hantu. */
  kaca: [["#ffffff", "#d2fbee", "#5fd0b6", "#8a6fd0", "#3a2464"], 1.55],
  embun: [["#ffffff", "#c4f6ff", "#58cdf0", "#4a56a8", "#28244e"], 1.65],
  angin: [["#ffffd9", "#afffbb", "#43e69b", "#0c937e", "#143648"], 1.7],
  /** cahaya aksara, dan tinta pekat bertepi menyala. */
  tinta: [["#efdcff", "#c084ff", "#8a44f0", "#4a22b0", "#1c1034"], 1.5],
  hitam: [["#d8aaff", "#7a3ce0", "#2a1658", "#150c2c", "#0c0818"], 1.5],
  emas: [["#ffffff", "#fff0a8", "#ffd040", "#d88a1c", "#6a3f1c"], 2.2],
};
const pal = (p: Pal) => { const [c, g] = PAL[p]; return c.map((h, i) => { const q = new THREE.Color(h); return new V(q.r, q.g, q.b).multiplyScalar(i < 3 ? g * (1 - i * 0.16) : i === 3 ? 1.15 : 0.55); }); };

const LIB = /* glsl */ `
float h1(float p){ return fract(sin(p * 127.1) * 43758.5453); }
float h3(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p){ return n3(p) * 0.53 + n3(p * 2.03 + 7.1) * 0.29 + n3(p * 4.1 + 3.7) * 0.18; }
`;
const RAMP = /* glsl */ `
uniform vec3 pal[5];
// t: 0 terpanas .. 1 terdingin, dengan dither papan catur di perbatasan supaya terasa digambar
vec3 ramp(float t, vec2 cell){ float d = mod(cell.x + cell.y, 2.0) * 0.056 - 0.028; float i = clamp(floor((t + d) * 5.0), 0.0, 4.0);
  return i < 0.5 ? pal[0] : i < 1.5 ? pal[1] : i < 2.5 ? pal[2] : i < 3.5 ? pal[3] : pal[4]; }
`;
/** bidang selalu menghadap kamera, ukuran dunia tetap, bisa diputar. */
const BILL = /* glsl */ `
varying vec2 vU; uniform float rot, near;
void main(){ vU = position.xy * 2.0; vec4 m = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); vec2 s = vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz));
  m.xy += mat2(cos(rot), sin(rot), -sin(rot), cos(rot)) * (position.xy * s); m.z += near; gl_Position = projectionMatrix * m; }`;

const quad = new THREE.PlaneGeometry(1, 1);
const PX = 26;
type U = Record<string, THREE.IUniform>;

export class Vfx {
  /** objek di sini tidak terlihat; keluarannya dipakai sebagai geseran layar. */
  warp = new THREE.Scene();
  warping = 0;
  private ball = new THREE.IcosahedronGeometry(1, 5);
  private strip = new THREE.PlaneGeometry(1, 2, 24, 1).translate(0.5, 0, 0);

  constructor(private fx: Fx, private scene: THREE.Scene) {}

  private make(frag: string, u: U, o: Partial<THREE.ShaderMaterialParameters> = {}, geo: THREE.BufferGeometry = quad, order = 11) {
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: BILL, fragmentShader: LIB + frag,
      uniforms: { rot: { value: 0 }, near: { value: 0 }, k: { value: 0 }, t: { value: 0 }, ...u }, ...o,
    });
    const m = new THREE.Mesh(geo, mat);
    m.frustumCulled = false;
    m.renderOrder = order;
    return { m, mat, u: mat.uniforms };
  }
  /** jalankan sampai habis; hanya materialnya yang dibuang (geometri dipakai bersama). */
  private play(q: { m: THREE.Mesh; mat: THREE.ShaderMaterial }, dur: number, fn: (k: number, t: number) => void, warp = false) {
    const root = warp ? this.warp : this.scene;
    root.add(q.m);
    if (warp) this.warping++;
    return this.fx.run(dur, (k, _d, t) => { q.mat.uniforms.k.value = k; q.mat.uniforms.t.value = t; fn(k, t); }, undefined, () => { root.remove(q.m); q.mat.dispose(); if (warp) this.warping--; });
  }

  /* ---------- ledakan ---------- */
  /** gumpalan api: bola turbulen yang mengembang, memerah, lalu terkikis jadi asap. */
  blast(pos: At, size: number, p: Pal = "api", dur = 0.8, o: { rise?: number; near?: number } = {}) {
    const q = this.make(`${RAMP} varying vec2 vU; uniform float k, seed, px;
      void main(){
        vec2 g = floor(vU * px); vec2 u = (g + 0.5) / px;
        float e = 1.0 - pow(1.0 - k, 4.0), R = mix(0.22, 0.8, e), r = length(u) / R;
        if (r > 1.4) discard;
        float z = sqrt(max(0.0, 1.0 - min(r * r, 1.0))); vec3 q = vec3(u / R, z);
        float f = fbm(q * 2.1 + vec3(seed, seed * 1.7 - k * 2.2, k * 1.4)), f2 = fbm(q * 4.6 + vec3(-seed, -k * 3.6, seed));
        float d = 1.12 - r - (f - 0.32) * 0.95;
        if (d < smoothstep(0.42, 1.0, k) * (0.35 + f2 * 1.5)) discard;
        float heat = 1.16 - k * 1.5 + z * 0.34 + (f2 - 0.5) * 1.3 - r * 0.3;
        vec3 c = ramp(1.0 - heat, g);
        // asap diterangi dari kiri atas
        if (heat < 0.2) c *= 0.65 + 0.9 * max(0.0, dot(normalize(vec3(u / R, z + 0.2)), vec3(-0.45, 0.72, 0.5))) + (f - 0.5) * 0.6;
        gl_FragColor = vec4(c, 1.0);
      }`, { pal: { value: pal(p) }, seed: { value: Math.random() * 40 }, px: { value: Math.max(10, Math.min(46, size * PX * 0.5)) }, near: { value: o.near ?? 0.8 } }, { depthTest: true });
    const p0 = at(pos).clone();
    this.play(q, dur, (k) => { q.m.position.copy(p0); q.m.position.y += k * k * (o.rise ?? 0.5); q.m.scale.setScalar(size); });
  }
  /** bintang benturan: jarum-jarum tajam, berganti bentuk tiap beberapa frame seperti gambar tangan. */
  star(pos: V3, size: number, p: Pal = "api", dur = 0.24) {
    const q = this.make(`${RAMP} varying vec2 vU; uniform float k, seed, px;
      void main(){
        vec2 g = floor(vU * px); vec2 u = (g + 0.5) / px; float a = atan(u.y, u.x) / 6.2831853 + 0.5, r = length(u), fr = floor(k * 4.0);
        float n = 15.0, s = a * n + h1(fr + seed) * 3.0, i = floor(s), f = abs(fract(s) - 0.5) * 2.0;
        float L = (0.34 + 0.66 * h1(mod(i, n) * 7.3 + fr * 3.1 + seed)) * mix(0.72, 1.0, sqrt(k));
        float hole = smoothstep(0.25, 1.0, k) * 0.9, b = 1.0 - r / L - f * (0.42 + r * 0.6);
        if (b < 0.0 || r < hole * L) discard;
        gl_FragColor = vec4(ramp(0.42 - b * 0.9 + k * 0.25, g), 1.0);
      }`, { pal: { value: pal(p) }, seed: { value: Math.random() * 40 }, px: { value: Math.min(52, size * PX * 0.5) }, near: { value: 1.6 } }, { depthTest: false }, quad, 14);
    q.m.position.copy(pos);
    this.play(q, dur, () => q.m.scale.setScalar(size));
  }
  /** kubah kejut: cangkang tipis yang robek sambil membesar. */
  dome(pos: V3, r: number, p: Pal = "api", dur = 0.6) {
    const q = this.make(`${RAMP} varying vec3 vN, vP, vE; uniform float k;
      void main(){
        vec3 g = floor(vP * 15.0) / 15.0; float fr = max(0.0, 1.0 - abs(dot(normalize(vN), normalize(vE)))); // tanpa max(), pow() di bawah bisa NaN dan menghitamkan layar
        float f = fbm(g * 3.4 + vec3(0.0, -k * 3.0, k)); float a = pow(fr, 1.8) * 1.25 + (f - 0.5) * 0.7 - k * 0.55;
        if (a < 0.34 || f < k * 0.72) discard;
        gl_FragColor = vec4(ramp(0.75 - a * 0.55, vec2(0.0)) * (1.0 - k * 0.6), 1.0);
      }`, { pal: { value: pal(p) } }, {
      blending: THREE.AdditiveBlending, side: THREE.FrontSide,
      vertexShader: "varying vec3 vN, vP, vE; void main(){ vP = position; vN = normalMatrix * normal; vec4 m = modelViewMatrix * vec4(position, 1.0); vE = -m.xyz; gl_Position = projectionMatrix * m; }",
    }, this.ball, 9);
    q.m.position.copy(pos);
    this.play(q, dur, (k) => q.m.scale.setScalar(r * (0.15 + 0.85 * (1 - (1 - k) ** 3))));
  }
  /** paket lengkap: kilat, bintang, bola api utama, anak ledakan, kubah, dan gelombang di udara. */
  boom(pos: V3, size: number, p: Pal = "api") {
    this.star(pos, size * 1.55, p, 0.24);
    this.blast(pos, size * 1.7, p, 0.95, { near: 1 });
    const n = Math.min(9, 4 + Math.round(size));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + Math.random(), d = size * (0.35 + Math.random() * 0.45);
      const c = pos.clone().add(new V(Math.cos(a) * d, Math.random() * size * 0.55 - size * 0.08, Math.sin(a) * d));
      this.after(0.04 + Math.random() * 0.2, () => this.blast(c, size * (0.55 + Math.random() * 0.5), p, 0.6 + Math.random() * 0.45, { rise: 0.9 }));
    }
    this.dome(pos, size * 1.7, p);
    this.ripple(pos, size * 4.2, 0.075);
    this.haze(pos, size * 2.6, 1.3, 0.016);
  }
  after(sec: number, fn: () => void) { this.fx.run(sec, () => {}, undefined, fn); }

  /* ---------- semburan ---------- */
  /** sungai api dari a ke b. Mengembalikan pengendali: `power` (0..1.5) dan `stop`. */
  beam(a: () => V3, b: () => V3, w: [number, number], p: Pal = "api", max = 6) {
    const mk = (core: number) => this.make(`${RAMP} varying vec2 vB; varying float vL; uniform float t, head, tail, core, power;
      void main(){
        float L = vL * 22.0; vec2 g = vec2(floor(vB.x * L), floor(vB.y * 15.0)); float x = (g.x + 0.5) / L, y = (g.y + 0.5) / 15.0;
        float X = x * vL;
        float f = fbm(vec3(X * 1.25 - t * 8.5, y * 1.9, t * 1.7 + core * 9.0)), f2 = n3(vec3(X * 3.6 - t * 17.0, y * 4.6, t * 3.0));
        float lick = (f - 0.42) * (0.75 + x * 0.9) + (f2 - 0.5) * 0.42;
        float e = abs(y) * (1.18 - 0.2 * power) + lick;
        if (e > 0.86 || x > head - f2 * 0.14 || x < tail + f * 0.2) discard;
        float heat = 1.02 - e * mix(1.18, 0.7, core) - x * 0.1 - smoothstep(tail + 0.3, tail, x) * 0.5;
        gl_FragColor = vec4(ramp(1.0 - heat, g), 1.0);
      }`, { pal: { value: pal(p) }, A: { value: new V() }, B: { value: new V() }, w: { value: new THREE.Vector2(...w).multiplyScalar(core ? 0.5 : 1) }, head: { value: 0 }, tail: { value: -0.4 }, core: { value: core }, power: { value: 1 } }, {
      vertexShader: `varying vec2 vB; varying float vL; uniform vec3 A, B; uniform vec2 w; uniform float t, power, core;
        void main(){ vB = position.xy; vec4 a = viewMatrix * vec4(A, 1.0), b = viewMatrix * vec4(B, 1.0); vL = distance(A, B); vec2 d = b.xy - a.xy; float l = length(d); d = l > 1e-3 ? d / l : vec2(1.0, 0.0);
          float x = position.x, k = mix(w.x, w.y, pow(x, 0.7)) * (0.8 + 0.3 * power); vec4 m = mix(a, b, x); m.xy += vec2(-d.y, d.x) * (position.y * k + sin(x * 7.0 - t * 13.0) * 0.07 * x); m.z += 0.5 + core * 0.15; gl_Position = projectionMatrix * m; }`,
    }, this.strip, 10 + core);
    const parts = [mk(0), mk(1)];
    const h = { power: 1, stopAt: -1, stop() { if (this.stopAt < 0) this.stopAt = 1e9; } };
    let clock = 0;
    for (const q of parts) {
      const live = this.play(q, max, (_k, t) => {
        clock = t;
        const u = q.u;
        (u.A.value as V3).copy(a()); (u.B.value as V3).copy(b());
        u.head.value = Math.min(1.25, t * 3.4);
        u.power.value += (h.power - u.power.value) * 0.2;
        if (h.stopAt > 1e8) h.stopAt = clock;
        if (h.stopAt >= 0) { u.tail.value = (t - h.stopAt) * 3.6; if (t - h.stopAt > 0.4) live.t = live.dur; }
      });
    }
    return h;
  }

  /* ---------- sabetan ---------- */
  /** sabit tebasan: bilah putih panas, serat api yang tertinggal lalu terurai. */
  slash(pos: V3, size: number, angle: number, p: Pal = "api", dur = 0.42, flip = 1) {
    const q = this.make(`${RAMP} varying vec2 vU; uniform float k, flip, seed, px;
      void main(){
        vec2 g = floor(vU * px); vec2 u = (g + 0.5) / px; u.x *= flip;
        vec2 q = u - vec2(0.0, -0.92); float r = length(q), a = atan(q.x, q.y) / 0.98; if (abs(a) > 1.0) discard;
        float head = mix(-1.15, 1.15, 1.0 - pow(1.0 - min(1.0, k * 2.6), 3.0)), age = head - a; if (age < 0.0) discard;
        float w = 0.3 * pow(max(0.0, 1.0 - a * a), 0.8), y = (1.12 - r) / max(w, 1e-3); // 0 di tepi luar, 1 di dalam
        float s = n3(vec3(a * 3.2 - k * 2.0, r * 34.0, seed)), s2 = n3(vec3(a * 9.0, r * 60.0, seed + 5.0));
        if (y < 0.0 || y > 1.0) discard;
        float burn = smoothstep(0.18, 1.0, k) * 1.25 + age * 0.16;
        if (y * (0.55 + s * 0.9) + s2 * 0.25 > 1.12 - burn) discard;
        gl_FragColor = vec4(ramp(y * 0.95 + s * 0.28 - 0.14 + k * 0.28, g), 1.0);
      }`, { pal: { value: pal(p) }, flip: { value: flip }, seed: { value: Math.random() * 30 }, px: { value: Math.min(60, size * PX * 0.5) }, rot: { value: angle }, near: { value: 1.3 } }, { depthTest: false }, quad, 13);
    q.m.position.copy(pos);
    this.play(q, dur, (k) => q.m.scale.setScalar(size * (0.94 + 0.1 * k)));
    // udara ikut tersayat
    const d = this.make(`varying vec2 vU; uniform float k, flip; void main(){ vec2 u = vU; u.x *= flip; vec2 q = u - vec2(0.0, -0.92); float r = length(q), a = atan(q.x, q.y) / 0.98;
      float b = smoothstep(0.2, 0.0, abs(r - 1.0)) * (1.0 - min(1.0, a * a)) * (1.0 - k); gl_FragColor = vec4(normalize(q) * b * 0.03, 0.0, 1.0); }`, { flip: { value: flip }, rot: { value: angle } }, { blending: THREE.AdditiveBlending, depthTest: false });
    d.m.position.copy(pos);
    this.play(d, dur * 0.8, () => d.m.scale.setScalar(size), true);
  }

  /* ---------- perisai ---------- */
  /** dinding heksagon: menyala dari titik benturan, pecah kalau `broken`. */
  shield(pos: At, size: number, p: Pal = "batu", dur = 0.8, hit = new THREE.Vector2(0, 0)) {
    const q = this.make(`${RAMP} varying vec2 vU; uniform float k, px; uniform vec2 hit;
      vec2 hx(vec2 p){ vec2 s = vec2(1.0, 1.7320508), a = mod(p, s) - s * 0.5, b = mod(p - s * 0.5, s) - s * 0.5; return dot(a, a) < dot(b, b) ? a : b; }
      void main(){
        vec2 g = floor(vU * px); vec2 u = (g + 0.5) / px; float r = length(u); if (r > 0.97) discard;
        vec2 bulge = u * (1.0 + r * r * 0.35), c = hx(bulge * 4.6), id = bulge * 4.6 - c; vec2 q = abs(c); float e = max(dot(q, vec2(0.5, 0.8660254)), q.x);
        float cell = length(id / 4.6 - hit), wave = k * 2.6, on = smoothstep(wave, wave - 0.3, cell), ring = smoothstep(0.34, 0.0, abs(cell - wave));
        float gone = step(1.0 - k, h1(dot(floor(id * 3.0 + 0.5), vec2(3.1, 7.7))) * 0.62 + r * 0.12 - 0.16);
        float line = step(0.445, e), rim = step(0.925, r);
        if (gone > 0.5 && rim < 0.5) discard;
        float a = max(line * 0.75, max(ring * 0.8, rim * 0.8)) * on + 0.05 * on;
        if (a < 0.05) discard;
        gl_FragColor = vec4(ramp(0.55 - ring * 0.4 - rim * 0.1, vec2(0.0)) * a * (1.0 - k * 0.85), 1.0);
      }`, { pal: { value: pal(p) }, px: { value: Math.min(60, size * PX * 0.5) }, hit: { value: hit }, near: { value: 1.4 } }, { blending: THREE.AdditiveBlending, depthTest: false }, quad, 12);
    this.play(q, dur, (k) => { q.m.position.copy(at(pos)); q.m.scale.setScalar(size * (0.8 + 0.2 * Math.min(1, k * 9))); });
  }

  /* ---------- matahari ---------- */
  /** korona: lidah-lidah api di sekeliling bola. */
  corona(pos: () => V3, size: () => number, dur: number, p: Pal = "surya") {
    const q = this.make(`${RAMP} varying vec2 vU; uniform float t, px;
      void main(){
        vec2 g = floor(vU * px); vec2 u = (g + 0.5) / px; float r = length(u), a = atan(u.y, u.x); vec2 d = u / max(r, 1e-3);
        float f = fbm(vec3(d * 2.4, r * 3.0 - t * 2.4)), f2 = n3(vec3(d * 6.0, r * 7.0 - t * 5.0));
        float e = (r - 0.42) / 0.55; if (r < 0.36) discard;
        float v = 1.0 - e - (f - 0.3) * 1.25 - (f2 - 0.5) * 0.35 + sin(a * 6.0 + t * 1.3) * 0.05;
        if (v < 0.12) discard;
        gl_FragColor = vec4(ramp(0.86 - v * 0.8, g), 1.0);
      }`, { pal: { value: pal(p) }, px: { value: 46 }, near: { value: -0.2 } }, {}, quad, 5);
    const live = this.play(q, dur, () => { q.m.position.copy(pos()); q.m.scale.setScalar(Math.max(0.01, size() * 2.35)); });
    const h = this.haze(pos, () => size() * 3.4, dur, 0.02);
    return { stop: () => { live.t = live.dur; h.t = h.dur; } };
  }

  /* ---------- bayangan gerak ---------- */
  /** jejak siluet yang tertinggal dan terurai jadi titik-titik. */
  trail(a: Actor, dur: number, color: THREE.ColorRepresentation, gap = 0.045) {
    let next = 0;
    this.fx.run(dur, (_k, _d, t) => { if (t >= next) { next = t + gap; this.ghost(a, color); } });
  }
  ghost(a: Actor, color: THREE.ColorRepresentation, dur = 0.3) {
    const src = a.mat.u, m0 = a.mesh;
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: { map: { value: a.mat.map }, cell: { value: (src.uCell.value as THREE.Vector4).clone() }, sheet: { value: src.uSheet.value }, c: { value: new THREE.Color(color) }, k: { value: 0 }, t: { value: 0 }, ...(HP ? uPadat(a.lembar) : {}) },
      vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `${LIB} varying vec2 u; uniform sampler2D map; uniform vec4 cell; uniform vec2 sheet; uniform vec3 c; uniform float k;${HP ? GLSL_PADAT : ""}
        void main(){ vec2 p = floor((cell.xy + u * cell.zw) * sheet) + 0.5; vec4 q = ${HP ? "warnaPadat(map, p, sheet)" : "texture2D(map, p / sheet)"}; if (q.a < 0.5 || h3(vec3(floor(p / 2.0), 3.0)) < k * 1.15) discard;
          float l = dot(q.rgb, vec3(0.3, 0.6, 0.1)); gl_FragColor = vec4(c * (0.35 + l * 1.6) * (1.0 - k), 1.0); }`,
    });
    const m = new THREE.Mesh(m0.geometry, mat);
    m0.updateWorldMatrix(true, false);
    m0.matrixWorld.decompose(m.position, m.quaternion, m.scale);
    m.frustumCulled = false; m.renderOrder = 3;
    this.play({ m, mat }, dur, () => {});
  }

  /* ---------- distorsi ---------- */
  /** udara panas yang bergetar. */
  haze(pos: At, size: number | (() => number), dur: number, k = 0.012) {
    const d = this.make(`varying vec2 vU; uniform float k, t, amp; void main(){ float r = length(vU), m = smoothstep(1.0, 0.25, r) * min(1.0, (1.0 - k) * 4.0) * min(1.0, t * 6.0);
      vec2 o = vec2(n3(vec3(vU * 5.0 - vec2(0.0, t * 3.4), t)), n3(vec3(vU * 5.0 - vec2(7.0, t * 3.0), t + 9.0))) - 0.5; gl_FragColor = vec4(o * m * amp, 0.0, 1.0); }`, { amp: { value: k } }, { blending: THREE.AdditiveBlending, depthTest: false });
    return this.play(d, dur, () => { d.m.position.copy(at(pos)); d.m.scale.setScalar(typeof size === "function" ? Math.max(0.01, size()) : size); }, true);
  }
  /** cincin tekanan yang mendorong gambar keluar. */
  ripple(pos: V3, size: number, k = 0.06, dur = 0.55) {
    const d = this.make(`varying vec2 vU; uniform float k, amp; void main(){ float r = length(vU), e = 1.0 - pow(1.0 - k, 3.0), w = 0.2 * (1.0 - k) + 0.05, b = smoothstep(w, 0.0, abs(r - e * 0.85));
      gl_FragColor = vec4(vU / max(r, 1e-3) * b * amp * (1.0 - k), 0.0, 1.0); }`, { amp: { value: k } }, { blending: THREE.AdditiveBlending, depthTest: false });
    d.m.position.copy(pos);
    this.play(d, dur, () => d.m.scale.setScalar(size), true);
  }

  /** jalankan semua efek sekali jauh di bawah lantai supaya shader terkompilasi sebelum duel. */
  warm(a: Actor) {
    const p = new V(0, -40, 0);
    for (const q of ["api"] as Pal[]) { this.blast(p, 0.1, q, 0.02); this.star(p, 0.1, q, 0.02); this.dome(p, 0.1, q, 0.02); this.slash(p, 0.1, 0, q, 0.02); this.shield(p, 0.1, q, 0.02); }
    this.beam(() => p, () => p.clone().setX(0.1), [0.1, 0.1], "api", 0.02);
    this.corona(() => p, () => 0.05, 0.02);
    this.ghost(a, "#000", 0.02);
    this.ripple(p, 0.1, 0.01, 0.02);
  }
}
