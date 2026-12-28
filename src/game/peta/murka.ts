/**
 * MURKA GERBANG: semua yang hanya ada selama adegan Ki Arga di map.
 *  Rantai  = segel pintu; tali Verlet yang benar-benar menggantung, tersentak, dan putus.
 *  Retak   = celah yang menjalar di pelataran, dengan cahaya merembes dari dalamnya.
 *  Kala    = wajah raksasa dari batu lepas (puing.ts) yang merakit diri di sekeliling pintu; mulutnya adalah pintu itu sendiri.
 *  Kabut   = asap pekat berlapis di atas pelataran.   petir() = sambaran dari satu titik ke titik lain.   gelombang() = cincin cahaya yang turun mengikuti teras.
 */
import * as THREE from "three";
import type { Fx } from "../fx";
import { rng, sigilTex } from "../textures";
import { kini, L1, L2, tinggi } from "./denah";
import { Puing, type Batu, type Rupa } from "./puing";

type V3 = THREE.Vector3;
const V = THREE.Vector3, v = (x: number, y: number, z: number) => new V(x, y, z), acak = (a: number, b: number) => a + Math.random() * (b - a), RAD = Math.PI / 180;
/** poros pintu gerbang dan bidang depan wajahnya. */
export const GX = 7.6, GZ = -12.4, MUKA = -11.32;
const RISIK = /* glsl */ `float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
  float fb(vec2 p){ return n2(p) * 0.54 + n2(p * 2.1 + 3.7) * 0.29 + n2(p * 4.3 + 9.1) * 0.17; }`;

/* ---------- rantai segel ---------- */
const MATA = 0.21, BIDANG = -11.86;
interface Tali { a: V3; b: V3; p: V3[]; q: V3[]; putus: number; panas: number; L: number }
export class Rantai {
  grup = new THREE.Group(); tali: Tali[] = [];
  /** titik yang menyedot ujung-ujung yang sudah putus. */
  hisap = 0; private im: THREE.InstancedMesh; private isi: THREE.InstancedBufferAttribute; private segel: THREE.Mesh; private simbol: THREE.MeshBasicMaterial;
  /** nyala segel 0..1. */ nyala = 0.18; utuh = true;
  constructor() {
    const T: [number, number, number, number][] = [[-1.32, 2.38, 1.32, 0.5], [-1.32, 0.5, 1.32, 2.38], [-1.36, 1.72, 1.36, 1.72], [-1.36, 1.06, 1.36, 1.06]]; let n = 0;
    for (const [x0, y0, x1, y1] of T) { const a = v(GX + x0, L2 + y0, BIDANG + 0.1), b = v(GX + x1, L2 + y1, BIDANG + 0.1), k = Math.round((a.distanceTo(b) * 1.035) / MATA); n += k; this.tali.push({ a, b, p: [], q: [], putus: -1, panas: 0, L: (a.distanceTo(b) * 1.035) / k }); this.tali[this.tali.length - 1].p.length = k + 1; }
    const g = new THREE.TorusGeometry(0.078, 0.029, 5, 10).scale(1, 1.62, 1), m = new THREE.MeshStandardMaterial({ color: "#8d7447", roughness: 0.42, metalness: 0.55 }); this.isi = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); g.setAttribute("aPanas", this.isi);
    m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float aPanas; varying float vP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvP = aPanas;"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vP;").replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += vec3(0.16, 1.5, 1.25) * vP * 1.9;"); };
    this.im = new THREE.InstancedMesh(g, m, n); this.im.castShadow = true; this.im.frustumCulled = false; this.grup.add(this.im);
    // cakram segel di persilangan rantai
    const c = new THREE.CylinderGeometry(0.44, 0.48, 0.14, 14).rotateX(Math.PI / 2), batu = new THREE.MeshStandardMaterial({ color: "#8d7f6b", roughness: 0.9, flatShading: true }); this.segel = new THREE.Mesh(c, batu); this.segel.castShadow = true;
    this.simbol = new THREE.MeshBasicMaterial({ map: sigilTex(), color: "#2ff0cf", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); const s = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.84), this.simbol); s.position.z = 0.08; this.segel.add(s); this.grup.add(this.segel);
    this.pasang();
  }
  pasang() { this.hisap = 0; this.utuh = this.segel.visible = true; this.nyala = 0.18; for (const t of this.tali) { t.putus = -1; t.panas = 0; const n = t.p.length - 1; for (let i = 0; i <= n; i++) { t.p[i] = t.a.clone().lerp(t.b, i / n); t.p[i].y -= Math.sin((i / n) * Math.PI) * 0.12; t.q[i] = t.p[i].clone(); } } for (let i = 0; i < 40; i++) this.langkah(1 / 60); }
  /** segel pecah dan semua rantai putus di sekitar tengahnya; `diam` = sudah lama putus (pulang dari duel). */
  putus(diam = false) { this.utuh = this.segel.visible = false; for (const t of this.tali) { const n = t.p.length - 1; t.putus = Math.round(n * acak(0.36, 0.64)); if (diam) continue; t.panas = 1; for (let i = 1; i < n; i++) { const k = 1 - Math.abs(i - t.putus) / n; t.q[i].x -= acak(-0.1, 0.1) * k; t.q[i].y -= acak(0.02, 0.16) * k; t.q[i].z -= acak(0.08, 0.2) * k; } } if (diam) for (let i = 0; i < 160; i++) this.langkah(1 / 60); }
  sentak(k: number) { for (const t of this.tali) { t.panas = Math.max(t.panas, 0.35 + k * 0.4); for (let i = 1; i < t.p.length - 1; i++) { t.q[i].z -= acak(0.02, 0.07) * k; t.q[i].y -= acak(-0.03, 0.03) * k; t.q[i].x -= acak(-0.015, 0.015) * k; } } }
  private langkah(dt: number) {
    const d = new V();
    for (const t of this.tali) {
      const n = t.p.length - 1;
      for (let i = 1; i < n; i++) { const p = t.p[i], q = t.q[i], x = p.x, y = p.y, z = p.z; p.x += (x - q.x) * 0.988; p.y += (y - q.y) * 0.988 - 11 * dt * dt; p.z += (z - q.z) * 0.988; q.set(x, y, z); if (this.hisap) { d.set(GX - x, L2 + 1.4 - y, GZ - z).normalize(); p.addScaledVector(d, this.hisap * 34 * dt * dt); } }
      for (let k = 0; k < 14; k++) for (let i = 0; i < n; i++) { if (i === t.putus) continue; const a = t.p[i], b = t.p[i + 1]; d.subVectors(b, a); const L = d.length() || 1e-5, wa = i === 0 ? 0 : 1, wb = i + 1 === n ? 0 : 1, s = (L - t.L) / L / Math.max(1, wa + wb); if (L < t.L && t.putus < 0) continue; a.addScaledVector(d, s * wa); b.addScaledVector(d, -s * wb); }
      t.p[0].copy(t.a); t.p[n].copy(t.b);
      for (let i = 1; i < n; i++) { const p = t.p[i]; if (!this.hisap && p.z < BIDANG) { p.z = BIDANG; t.q[i].z = p.z; } if (p.y < L2 + 0.2 && p.z < -11.2) { p.y = L2 + 0.2; t.q[i].x = p.x - (p.x - t.q[i].x) * 0.6; } }
    }
  }
  private sisa = 0; private o = new THREE.Object3D();
  update(dt: number, T: number, badai: number) {
    this.sisa = Math.min(0.1, this.sisa + dt); while (this.sisa > 1 / 60) { this.sisa -= 1 / 60; if (badai > 0.02) for (const t of this.tali) if (t.putus >= 0) for (const p of t.p) p.z += Math.sin(T * 5 + p.x * 3) * 0.0012 * badai; this.langkah(1 / 60); }
    let n = 0; const Y = v(0, 1, 0), d = new V(), o = this.o;
    for (const t of this.tali) { t.panas = Math.max(this.utuh ? this.nyala * this.nyala * 0.9 : 0, t.panas - dt * 0.8); for (let i = 0; i < t.p.length - 1; i++) { const a = t.p[i], b = t.p[i + 1]; if (i === t.putus) { o.scale.setScalar(0); } else { d.subVectors(b, a); o.position.copy(a).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(Y, d.normalize()); o.rotateY(i % 2 ? Math.PI / 2 : 0.25); o.scale.setScalar(1); } o.updateMatrix(); this.im.setMatrixAt(n, o.matrix); this.isi.setX(n, t.panas); n++; } }
    this.im.instanceMatrix.needsUpdate = this.isi.needsUpdate = true;
    if (this.utuh) { const m = (t: Tali) => t.p[t.p.length >> 1], c = m(this.tali[0]).clone().add(m(this.tali[1])).add(m(this.tali[2])).add(m(this.tali[3])).multiplyScalar(0.25); this.segel.position.set(c.x, c.y, Math.max(c.z, BIDANG) + 0.1); this.segel.rotation.z = (c.x - GX) * 0.8; this.simbol.color.set("#2ff0cf").multiplyScalar(0.25 + this.nyala * 2.6 * (0.8 + 0.2 * Math.sin(T * 7))); }
  }
}

/* ---------- retakan menjalar ---------- */
export class Retak {
  grup = new THREE.Group();
  u = { uMaju: { value: 0 }, uPanas: { value: 0 }, uT: { value: 0 }, uWarna: { value: new THREE.Color("#2ff0cf") }, uAda: { value: 1 } };
  /** titik-titik sepanjang jalur utama: tempat batu tercabut saat retakan lewat (s = jarak dari pangkal). */
  titik: { p: V3; s: number }[] = [];
  private lantai: THREE.Mesh; private tirai: THREE.Mesh;
  constructor() {
    const { u } = this;
    const ml = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
      vertexShader: "attribute vec3 aR; varying vec3 r; varying vec3 w; void main(){ r = aR; w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `varying vec3 r; varying vec3 w; uniform float uMaju, uPanas, uT, uAda; uniform vec3 uWarna; ${RISIK}
        void main(){ vec2 g = (floor(w.xz * 34.0) + 0.5) / 34.0; float ujung = uMaju - r.x; if (ujung < 0.0) discard; float buka = smoothstep(0.0, 0.7, ujung), l = r.z * buka; float a = abs(r.y) * r.z, tepi = l * (0.62 + 0.5 * n2(g * 9.0)); if (a > tepi) discard;
          float inti = 1.0 - a / max(tepi, 1e-3), alir = 0.7 + 0.5 * n2(vec2(r.x * 1.6 - uT * 2.6, 3.0)) + exp(-ujung * 1.6) * 2.2;
          vec3 c = inti > 0.62 ? uWarna * 3.4 + vec3(0.5) : inti > 0.3 ? uWarna * 1.5 : inti > 0.14 ? uWarna * 0.3 : vec3(0.012, 0.012, 0.016); c = mix(vec3(0.016, 0.013, 0.014), c * alir, clamp(uPanas, 0.0, 1.0)); gl_FragColor = vec4(c, uAda); }` });
    const mt = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: "attribute vec3 aR; varying vec3 r; void main(){ r = aR; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `varying vec3 r; uniform float uMaju, uPanas, uT, uAda; uniform vec3 uWarna; ${RISIK}
        void main(){ float ujung = uMaju - r.x; if (ujung < 0.0) discard; float x = floor(r.x * 30.0) / 30.0, y = floor(r.y * 26.0) / 26.0, s = n2(vec2(x * 5.0, uT * 0.7)) * 0.6 + n2(vec2(x * 13.0 + 4.0, uT * 1.3)) * 0.4;
          float a = pow(max(0.0, 1.0 - y), 2.0) * smoothstep(0.34, 0.86, s + exp(-ujung * 1.3) * 0.5) * r.z * smoothstep(0.0, 0.5, ujung); gl_FragColor = vec4(uWarna * (0.75 + exp(-ujung * 2.0) * 1.8), a * uPanas * uAda * 0.62); }` });
    this.lantai = new THREE.Mesh(new THREE.BufferGeometry(), ml); this.tirai = new THREE.Mesh(new THREE.BufferGeometry(), mt); this.lantai.renderOrder = 2; this.tirai.renderOrder = 5; for (const m of [this.lantai, this.tirai]) { m.frustumCulled = false; m.visible = false; this.grup.add(m); }
  }
  /** susun jalur baru yang berpangkal di `c`: satu menuju pintu, sisanya menyebar ke seluruh pelataran. */
  buat(c: V3, benih = 7) {
    const rd = rng(benih), P: number[] = [], A: number[] = [], Q: number[] = [], B: number[] = []; this.titik = [];
    const bisa = (x: number, z: number) => Math.abs(tinggi(x, z) - L2) < 0.02 && z > -12.1;
    const cabang = (x: number, z: number, arah: number, panjang: number, lebar: number, s: number, tingkat: number, tarik?: [number, number]) => {
      let s0 = s, ar = arah; const akhir = s + panjang;
      while (s0 < akhir) {
        const L = 0.12 + rd() * 0.2; ar += (rd() - 0.5) * 1.15; ar += Math.atan2(Math.sin(arah - ar), Math.cos(arah - ar)) * 0.35; if (tarik) { const w = Math.atan2(tarik[0] - x, tarik[1] - z); ar += Math.atan2(Math.sin(w - ar), Math.cos(w - ar)) * 0.5; }
        const x1 = x + Math.sin(ar) * L, z1 = z + Math.cos(ar) * L; if (!bisa(x1, z1)) return;
        const k0 = 1 - (s0 - s) / panjang, k1 = Math.max(0, 1 - (s0 + L - s) / panjang), w0 = lebar * (0.25 + 0.75 * k0), w1 = lebar * (0.25 + 0.75 * k1) * (k1 > 0 ? 1 : 0), nx = Math.cos(ar), nz = -Math.sin(ar), y = L2 + 0.03;
        const pts: [number, number, number, number, number][] = [[x - nx * w0, z - nz * w0, s0, -1, w0], [x + nx * w0, z + nz * w0, s0, 1, w0], [x1 + nx * w1, z1 + nz * w1, s0 + L, 1, w1], [x1 - nx * w1, z1 - nz * w1, s0 + L, -1, w1]];
        for (const i of [0, 1, 2, 0, 2, 3]) { const q = pts[i]; P.push(q[0], y, q[1]); A.push(q[2], q[3], q[4]); }
        if (tingkat < 2) { const t = (0.5 + lebar * 5) * (0.5 + 0.5 * k0); for (const [px, pz, ps, v0] of [[x, z, s0, 0], [x1, z1, s0 + L, 0], [x1, z1, s0 + L, 1], [x, z, s0, 0], [x1, z1, s0 + L, 1], [x, z, s0, 1]] as const) { Q.push(px, y + v0 * t, pz); B.push(ps, v0, Math.min(1, lebar * 7)); } this.titik.push({ p: v((x + x1) / 2, L2, (z + z1) / 2), s: s0 }); }
        x = x1; z = z1; s0 += L; if (tingkat < 2 && rd() < 0.3) cabang(x, z, ar + (rd() < 0.5 ? -1 : 1) * (0.6 + rd() * 0.7), (akhir - s0) * (0.35 + rd() * 0.35), lebar * 0.55, s0, tingkat + 1);
      }
    };
    cabang(c.x, c.z, Math.PI, 3.2, 0.17, 0, 0, [GX, -12.2]); for (let i = 0; i < 7; i++) cabang(c.x, c.z, -1.9 + i * 0.64 + (rd() - 0.5) * 0.3, 3.2 + rd() * 2.8, 0.1 + rd() * 0.06, 0, 0);
    const g = (m: THREE.Mesh, p: number[], a: number[]) => { m.geometry.dispose(); m.geometry = new THREE.BufferGeometry(); m.geometry.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); m.geometry.setAttribute("aR", new THREE.Float32BufferAttribute(a, 3)); m.visible = true; }; g(this.lantai, P, A); g(this.tirai, Q, B);
    this.u.uMaju.value = 0; this.u.uPanas.value = 1; this.u.uAda.value = 1; this.u.uWarna.value.set("#2ff0cf");
  }
  bersih() { this.lantai.visible = this.tirai.visible = false; this.titik = []; }
}

/* ---------- kabut pekat ---------- */
export class Kabut {
  mesh: THREE.Mesh; u = { uK: { value: 0 }, uT: { value: 0 }, uWarna: { value: new THREE.Color("#2ff0cf") }, uNyala: { value: 1 }, uSebar: { value: 1 } };
  constructor() {
    const P: number[] = [], A: number[] = [], N = 7; for (let i = 0; i < N; i++) { const t = i / (N - 1), y = L2 + 0.07 + t * t * 0.95; for (const [x, z] of [[-1, -1], [1, 1], [1, -1], [-1, -1], [-1, 1], [1, 1]]) { P.push(GX + x * 8.5, y, -9.3 + z * 3.1); A.push(t); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("aL", new THREE.Float32BufferAttribute(A, 1));
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: "attribute float aL; varying float l; varying vec3 w; void main(){ l = aL; w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `varying float l; varying vec3 w; uniform float uK, uT, uNyala, uSebar; uniform vec3 uWarna; ${RISIK}
        void main(){ vec2 p = (floor(w.xz * 20.0) + 0.5) / 20.0, d = p - vec2(${GX.toFixed(2)}, -11.6); float r = length(d * vec2(0.62, 1.0)); if (p.y > -6.75 || (p.x < 2.4 && p.y > -8.3)) discard;
          vec2 q = p * 0.75 + vec2(d.x * -0.05, -uT * 0.42) + vec2(sin(uT * 0.3 + p.y) * 0.2, 0.0); float f = fb(q + fb(q * 1.7 + uT * 0.2) * 0.9), luas = smoothstep(uSebar * 6.0, uSebar * 1.2, r), a = f * (0.55 + 0.75 * luas) * uK; float batas = 0.3 + l * 0.3; if (a < batas) discard;
          float tebal = min(1.0, (a - batas) * 4.0); vec3 c = mix(vec3(0.012, 0.02, 0.028), vec3(0.035, 0.075, 0.085), step(0.45, tebal)); c += uWarna * uNyala * (0.2 * exp(-r * 0.75) + 0.035 * step(0.7, tebal)); gl_FragColor = vec4(c, (0.2 + tebal * 0.34) * min(1.0, uK)); }` })); this.mesh.renderOrder = 6; this.mesh.frustumCulled = false; this.mesh.visible = false;
  }
}

/* ---------- wajah Kala ---------- */
/** satu batu wajah: letak dan setengah ukuran relatif ke ambang pintu (x ke kanan, y dari lantai, z ke depan), miring z dan x (derajat). */
interface Potong { x: number; y: number; z: number; h: [number, number, number]; r?: number; rx?: number; j?: Rupa; bawah?: boolean; urut: number }
const WAJAH: Potong[] = (() => {
  const o: Potong[] = [], dua = (x: number, y: number, z: number, h: [number, number, number], urut: number, e: Partial<Potong> = {}) => { for (const s of [-1, 1]) o.push({ ...e, x: x * s, y, z, h, r: (e.r ?? 0) * s, urut }); }, satu = (x: number, y: number, z: number, h: [number, number, number], urut: number, e: Partial<Potong> = {}) => o.push({ x, y, z, h, urut, ...e });
  // rahang bawah: menyembul dari lantai di depan ambang
  satu(0, 0.16, 0.36, [0.36, 0.2, 0.3], 0, { bawah: true }); dua(0.68, 0.18, 0.34, [0.34, 0.22, 0.3], 0, { bawah: true, r: 4 }); dua(1.28, 0.3, 0.26, [0.34, 0.34, 0.34], 0, { bawah: true, r: 14 });
  dua(0.36, 0.6, 0.42, [0.13, 0.28, 0.12], 1, { bawah: true, j: "taring" }); dua(0.98, 0.86, 0.46, [0.2, 0.52, 0.2], 1, { bawah: true, j: "taring", r: -6 });
  // sudut mulut dan pipi
  dua(1.86, 0.95, 0.05, [0.32, 0.5, 0.34], 1, { r: 3 }); dua(1.96, 1.9, 0.06, [0.36, 0.5, 0.38], 2, { r: -4 }); dua(1.92, 2.86, 0.16, [0.46, 0.46, 0.42], 3, { j: "pecahan" }); dua(2.42, 3.6, -0.06, [0.42, 0.58, 0.38], 3, { r: -10 });
  // rahang atas, gigi, dan taring besar
  satu(0, 2.92, 0.36, [0.36, 0.26, 0.34], 2); dua(0.66, 2.9, 0.34, [0.34, 0.26, 0.34], 2, { r: -3 }); dua(1.26, 2.82, 0.28, [0.32, 0.28, 0.36], 2, { r: -8 });
  dua(0.3, 2.46, 0.44, [0.14, 0.26, 0.13], 4, { j: "taring", r: 180 }); dua(0.76, 2.42, 0.42, [0.15, 0.3, 0.14], 4, { j: "taring", r: 180 }); dua(1.28, 2.02, 0.5, [0.27, 0.86, 0.25], 4, { j: "taring", r: 172 });
  // hidung pesek dan tulang pipi
  satu(0, 3.5, 0.62, [0.5, 0.34, 0.46], 3, { j: "pecahan" }); dua(0.56, 3.36, 0.54, [0.3, 0.24, 0.32], 3, { j: "pecahan" }); satu(0, 4.08, 0.46, [0.26, 0.4, 0.3], 4); dua(1.24, 3.5, 0.34, [0.5, 0.24, 0.36], 3, { r: 10 }); dua(1.14, 3.84, 0.42, [0.5, 0.11, 0.26], 5, { r: 6 });
  // alis marah: turun ke tengah
  dua(0.68, 4.62, 0.66, [0.52, 0.2, 0.36], 5, { r: 26 }); dua(1.52, 5.02, 0.5, [0.56, 0.21, 0.34], 5, { r: 21 }); dua(2.22, 4.7, 0.12, [0.32, 0.5, 0.34], 4, { r: -8 });
  // dahi dan jamang
  satu(0, 5.02, 0.34, [0.4, 0.4, 0.34], 5); dua(0.86, 5.5, 0.24, [0.46, 0.34, 0.34], 6, { r: 6 }); satu(0, 5.74, 0.22, [0.42, 0.3, 0.32], 6); dua(1.7, 5.7, 0.06, [0.44, 0.32, 0.3], 6, { r: -14 });
  dua(2.98, 4.1, -0.2, [0.26, 0.86, 0.24], 6, { j: "taring", r: -30 });
  // mahkota api: dua lapis lidah batu
  for (let i = -4; i <= 4; i++) { const a = i * 17 * RAD; o.push({ x: Math.sin(a) * 2.5, y: 4.55 + Math.cos(a) * 1.95, z: -0.12, h: [0.32, 0.72 + 0.44 * Math.cos(a), 0.22], r: -i * 15, j: "taring", urut: 7 }); }
  for (let i = -4.5; i <= 4.5; i++) { const a = i * 18 * RAD; o.push({ x: Math.sin(a) * 3.25, y: 4.5 + Math.cos(a) * 2.75, z: -0.5, h: [0.36, 0.86 + 0.6 * Math.cos(a), 0.22], r: -i * 16, j: "taring", urut: 8 }); }
  return o;
})();

export class Kala {
  grup = new THREE.Group();
  /** 0 terkatup, 1 menganga. */ buka = 0; /** condong menerkam ke depan (satuan). */ maju = 0; /** nyala mata 0..1. */ mata = 0; /** badan asap 0..1. */ asap = 0; /** getar badan. */ getar = 0; /** kelopak 0..1. */ kelopak = 0;
  incar?: V3; private batu: { b: Batu; k: Potong }[] = []; private bola: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>[] = []; private jiwa: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; private permata: THREE.Mesh;
  warna = { value: new THREE.Color("#2ff0cf") };
  constructor(private puing: Puing) {
    for (const s of [-1, 1]) {
      const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uK: { value: 0 }, uT: { value: 0 }, uS: { value: s }, uL: { value: new THREE.Vector2() }, uBuka: { value: 0 }, uWarna: this.warna },
        vertexShader: "varying vec2 u; void main(){ u = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        // mata: celah miring yang marah, iris menyala, biji mata tegak yang mengikuti mangsanya
        fragmentShader: `varying vec2 u; uniform float uK, uT, uS, uBuka; uniform vec2 uL; uniform vec3 uWarna; ${RISIK}
          void main(){ vec2 p = (floor(u * vec2(27.0, 20.0)) + 0.5) / vec2(27.0, 20.0); p.x *= uS; float atas = (0.2 + p.x * 0.42) * uBuka + 0.02 + 0.2 * uBuka * (1.0 - p.x * p.x), bawah = -(0.62 - p.x * 0.08) * uBuka * sqrt(max(0.0, 1.0 - p.x * p.x * 1.05));
            if (abs(p.x) > 0.93 || p.y > atas || p.y < bawah) discard; vec2 q = p - vec2(uL.x * uS, uL.y) * 0.24 + vec2(0.0, 0.14); float r = length(q * vec2(1.0, 0.82)), bj = abs(q.x) * (1.0 + abs(q.y) * 1.5);
            vec3 c = uWarna * 0.16 + vec3(0.01, 0.02, 0.025); if (r < 0.5) c = uWarna * (1.5 + 0.7 * n2(vec2(atan(q.y, q.x) * 5.0, uT * 2.0))); if (r < 0.37) c = uWarna * 2.4 + vec3(1.3); if (bj < 0.085 && abs(q.y) < 0.42) c = vec3(0.004, 0.012, 0.014); if (r > 0.5 && r < 0.58) c = vec3(0.004, 0.014, 0.018);
            c *= 0.82 + 0.18 * sin(uT * 31.0) * sin(uT * 13.7); gl_FragColor = vec4(c * uK, min(1.0, uK * 2.0)); }` });
      const q = new THREE.Mesh(new THREE.PlaneGeometry(1.34, 0.98), m); q.renderOrder = 3; this.bola.push(q); this.grup.add(q);
    }
    // tubuh asap di belakang batu-batunya: gelap pekat, tepinya berjilatan
    this.jiwa = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 11), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uK: { value: 0 }, uT: { value: 0 }, uWarna: this.warna },
      vertexShader: "varying vec2 u; void main(){ u = (uv - 0.5) * vec2(11.5, 11.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `varying vec2 u; uniform float uK, uT; uniform vec3 uWarna; ${RISIK}
        void main(){ vec2 p = (floor(u * 26.0) + 0.5) / 26.0; if (abs(p.x) < 1.3 && p.y < -1.55) discard; vec2 q = p - vec2(0.0, 0.1); float a = atan(q.x, q.y), r = length(q * vec2(1.0, q.y > 0.0 ? 0.94 : 0.8)); float lidah = fb(vec2(a * 3.2, r * 0.8 - uT * 1.1)) * 1.5 + fb(p * 1.3 - vec2(0.0, uT * 1.5)) * 1.1;
          float t = 4.55 * uK - r + (lidah - 1.35) * (0.5 + 0.35 * max(0.0, q.y)); if (t < 0.0) discard; float g = fb(p * 0.8 + vec2(uT * 0.12, -uT * 0.55)); vec3 c = mix(vec3(0.004, 0.008, 0.012), vec3(0.014, 0.034, 0.042), step(0.52, g)); if (t < 0.09) c = uWarna * 0.4; else if (t < 0.3) c = uWarna * 0.09;
          gl_FragColor = vec4(c, t < 0.09 ? 0.7 : 0.94); }` })); this.jiwa.position.set(GX, L2 + 3.6, MUKA - 0.26); this.jiwa.renderOrder = 2; this.grup.add(this.jiwa);
    this.permata = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), new THREE.MeshBasicMaterial({ color: "#ffffff" })); this.permata.visible = false; this.grup.add(this.permata); this.grup.visible = false;
  }
  /** ukuran batu yang dibutuhkan, supaya yang tercabut dari tanah memang batu yang nanti menyusun wajahnya. */
  static get potong() { return WAJAH; }
  /** ikat batu ke tempatnya di wajah; `langsung` = sudah terpasang sejak awal. */
  ikat(b: Batu, k: Potong, langsung = false) { b.mode = "pasang"; b.kena = false; b.tidur = false; b.tuju.k = langsung ? 1 : 0; this.batu.push({ b, k }); this.letak(b, k, 0); if (langsung) { b.p.copy(b.tuju.p); b.q.copy(b.tuju.q); b.v.set(0, 0, 0); b.w.set(0, 0, 0); b.kena = true; } }
  private e = new THREE.Euler(); private qa = new THREE.Quaternion();
  private letak(b: Batu, k: Potong, T: number) {
    const f = k.bawah ? 0 : 1, g = this.getar, x = k.x * (1 + this.buka * 0.05 * f), a = -this.buka * 0.13 * f, y0 = k.y - 2.8, z0 = k.z + 0.3, c = Math.cos(a), s = Math.sin(a), napas = Math.sin(T * 1.6) * 0.045 * f;
    b.tuju.p.set(GX + x + (g ? acak(-g, g) : 0), L2 + (f ? 2.8 + y0 * c - z0 * s + this.buka * 0.62 + napas : k.y - this.buka * 0.05) + (g ? acak(-g, g) : 0), MUKA + (f ? y0 * s + z0 * c - 0.3 + this.maju * (0.5 + 0.12 * k.y) : k.z + this.buka * 0.12 + this.maju * 0.5));
    b.tuju.q.setFromEuler(this.e.set(a + (k.rx ?? 0) * RAD, 0, (k.r ?? 0) * RAD));
  }
  get jumlah() { return this.batu.length; }
  /** lepaskan semua batunya jadi puing bebas. */
  lepas(fn: (b: Batu, k: Potong) => void) { for (const { b, k } of this.batu) { b.mode = "bebas"; b.tidur = false; fn(b, k); } this.batu = []; }
  semua() { return this.batu.map((q) => q.b); }
  bersih() { this.batu = []; this.buka = this.maju = this.mata = this.asap = this.getar = this.kelopak = 0; this.incar = undefined; this.warna.value.set("#2ff0cf"); this.grup.visible = false; }
  update(T: number) {
    for (const { b, k } of this.batu) this.letak(b, k, T); this.grup.visible = this.asap > 0.01 || this.mata > 0.01; if (!this.grup.visible) return;
    const naik = this.buka * 0.62, a = -this.buka * 0.13; this.bola.forEach((q, i) => {
      const s = i ? 1 : -1, U = q.material.uniforms; q.position.set(GX + s * 1.14, L2 + 4.22 + naik + Math.sin(T * 1.6) * 0.045, MUKA + 0.36 + this.maju * 1.0 + a * 1.4); q.rotation.set(a, kini.az * 0.3, 0); U.uK.value = this.mata; U.uT.value = T; U.uBuka.value = this.kelopak;
      if (this.incar) { const d = this.incar.clone().sub(q.position), L = d.length() || 1; U.uL.value.lerp(new THREE.Vector2(Math.max(-1, Math.min(1, (d.x / L) * 1.8)), Math.max(-1, Math.min(0.5, (d.y / L) * 1.1))), 0.12); }
    });
    const J = this.jiwa.material.uniforms; J.uK.value = this.asap; J.uT.value = T; this.jiwa.visible = this.asap > 0.01; this.jiwa.position.z = MUKA - 0.26 + this.maju * 0.3; this.jiwa.position.y = L2 + 3.6 + naik * 0.6;
    this.permata.visible = this.mata > 0.05 && this.batu.length > 0; this.permata.position.set(GX, L2 + 4.98 + naik, MUKA + 0.78 + this.maju + a * 2); this.permata.rotation.y = T * 1.3; (this.permata.material as THREE.MeshBasicMaterial).color.copy(this.warna.value).multiplyScalar(this.mata * 3.2);
  }
}

/* ---------- petir ---------- */
/** sambaran bercabang dari `a` ke `b`: garis patah yang menghadap kamera, bentuknya berganti dua kali sebelum padam. */
export function petir(F: Fx, a: V3, b: V3, warna: THREE.ColorRepresentation = "#7affea", tebal = 0.075, dur = 0.34) {
  const K = v(kini.kanan.x, 0, kini.kanan.z), c = new THREE.Color(warna);
  const jejak = (p: V3, q: V3, t: number, dalam: number, P: number[], C: number[]) => {
    const T: V3[] = [p, q]; for (let i = 0, s = p.distanceTo(q) * 0.2; i < 5; i++, s *= 0.52) for (let j = T.length - 1; j > 0; j--) T.splice(j, 0, T[j].clone().lerp(T[j - 1], acak(0.36, 0.64)).addScaledVector(K, acak(-s, s)).add(v(0, acak(-s, s) * 0.4, 0)));
    for (let i = 0; i < T.length - 1; i++) { const k0 = 1 - (dalam * i) / T.length, d = T[i + 1].clone().sub(T[i]), n = v(-d.y * K.x, d.dot(K), -d.y * K.z).normalize(); for (const [w, g] of [[t * 3.4, 0.16], [t, 1]] as const) { const x = T[i], y = T[i + 1], q = n.clone().multiplyScalar(w * k0); for (const r of [x.clone().sub(q), x.clone().add(q), y.clone().add(q), x.clone().sub(q), y.clone().add(q), y.clone().sub(q)]) { P.push(r.x, r.y, r.z); C.push(c.r * g * 2.4 + (g === 1 ? 1.6 : 0), c.g * g * 2.4 + (g === 1 ? 1.6 : 0), c.b * g * 2.4 + (g === 1 ? 1.6 : 0)); } } if (dalam < 0.6 && Math.random() < 0.1) jejak(T[i], T[i].clone().add(v(0, -1, 0).multiplyScalar(acak(0.6, 1.6))).addScaledVector(K, acak(-1.6, 1.6)), t * 0.5, 0.9, P, C); }
  };
  const susun = () => { const P: number[] = [], C: number[] = []; jejak(a, b, tebal, 0.2, P, C); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); return g; };
  const m = new THREE.Mesh(susun(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })); m.userData.own = true; m.frustumCulled = false; m.renderOrder = 9; let ke = 0;
  F.run(dur, (k) => { const n = Math.floor(k * 3); if (n !== ke && n < 3) { ke = n; m.geometry.dispose(); m.geometry = susun(); } (m.material as THREE.MeshBasicMaterial).opacity = k < 0.08 ? 1 : (k * 9) % 1 < 0.28 ? 0.25 : 1 - k * 0.8; }, m);
}

/* ---------- gelombang cahaya ---------- */
/** cincin cahaya yang menyapu dari `c` sejauh `r` satuan; tiap teras punya bidangnya sendiri, jadi cahayanya turun ke kampung dan tidak melayang di tepi. */
export function gelombang(F: Fx, c: V3, warna: THREE.ColorRepresentation, r: number, dur: number, terang = 1.4, tebal = 1.5) {
  const P: number[] = [], bidang = (x0: number, x1: number, z0: number, z1: number, y: number) => { for (const [x, z] of [[x0, z0], [x1, z1], [x1, z0], [x0, z0], [x0, z1], [x1, z1]]) P.push(x, y + 0.05, z); };
  bidang(-18, 30, -13, -6.8, L2); bidang(-5.6, 30, -6.8, 0.6, L1); bidang(-18, 30, 0.6, 16, 0.02); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, uniforms: { uC: { value: new THREE.Vector2(c.x, c.z) }, uR: { value: 0 }, uA: { value: 1 }, uB: { value: tebal }, uW: { value: new THREE.Color(warna).multiplyScalar(terang) } },
    vertexShader: "varying vec3 w; void main(){ w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec3 w; uniform vec2 uC; uniform float uR, uA, uB; uniform vec3 uW; ${RISIK}
      void main(){ vec2 p = (floor(w.xz * 24.0) + 0.5) / 24.0, d = p - uC; float r = length(d) + (n2(p * 1.7) - 0.5) * 0.5, k = uR - r; if (k < 0.0 || k > uB) discard; float a = 1.0 - k / uB; a = a * a * (0.5 + 0.5 * n2(p * 5.0)) + step(k, 0.09) * 0.8; gl_FragColor = vec4(uW, a * uA); }` })); m.userData.own = true; m.frustumCulled = false; m.renderOrder = 4;
  F.run(dur, (k) => { const U = (m.material as THREE.ShaderMaterial).uniforms; U.uR.value = r * (1 - (1 - k) ** 2.4); U.uA.value = (1 - k) ** 1.2; }, m);
}
