/** ALAT SEGEL: benda-benda adegan menangkap monster: mandala aksara, ekor cahaya, tangan bayangan, dan sinar. */
import * as THREE from "three";
import { GLIF } from "./aksara";
import type { Game } from "./game";
import { Kartu3 } from "./kartuSuci";
import { Fajar } from "./cahaya";
import { TanganBayangan } from "./tanganBayangan";
import { finish } from "./textures";

const V = THREE.Vector3, TAU = Math.PI * 2;
const H2 = "float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }";

/* ---------- mandala ---------- */
const BAYER = "float b2(vec2 a){ a = floor(a); return fract(a.x * 0.5 + a.y * a.y * 0.75); } float bayer(vec2 a){ return b2(a * 0.5) * 0.25 + b2(a); }";
const PX = 320;
let lukisan: THREE.Texture | undefined;
/** garis segel: bingkai bergerigi, pita 24 aksara, dua lapis kelopak, bintang delapan, dan inti kartu. R = terang garis. */
function mandala() {
  if (lukisan) return lukisan; const d = new Uint8Array(PX * PX * 4), c = PX / 2;
  for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) {
    const X = (x + 0.5 - c) / c, Y = (y + 0.5 - c) / c, r = Math.hypot(X, Y), a = Math.atan2(Y, X); let k = 0; if (r > 1) continue;
    const garis = (e: number, w: number, t: number) => { if (Math.abs(e) < w) k = Math.max(k, t); };
    garis(r - 0.985, 0.012, 1); garis(r - 0.945, 0.0045, 0.6); garis(r - 0.8, 0.0045, 0.6); garis(r - 0.775, 0.011, 1);
    if (r > 0.945 && r < 0.985 && ((a / TAU) * 72 + 72) % 1 < 0.42) k = Math.max(k, 0.75);
    if (r > 0.81 && r < 0.94) { const s = Math.floor((a / TAU + 1) * 24) % 24, t = ((a / TAU + 1) * 24) % 1 - 0.5, u = Math.floor((t * TAU * r) / 24 / 0.0132 + 4.5), v = Math.floor((0.94 - r) / 0.0142); if (u >= 0 && u < 9 && v >= 0 && v < 9 && GLIF[(s * 5 + (s >> 2)) % 4][v][u] === "#") k = 1; }
    const kel = (n: number, geser: number, dalam: number, tinggi: number, t: number) => { const q = Math.abs(Math.cos((a + geser) * n * 0.5)), R = dalam + tinggi * Math.pow(q, 0.55); garis(r - R, 0.0085, t); if (r < R - 0.02 && r > R - 0.05) k = Math.max(k, 0.28 * t); };
    if (r > 0.4 && r < 0.765) { kel(8, 0, 0.45, 0.3, 1); kel(8, TAU / 16, 0.43, 0.24, 0.55); }
    if (r > 0.71 && r < 0.75 && ((a / TAU) * 8 + 8.5) % 1 > 0.44 && ((a / TAU) * 8 + 8.5) % 1 < 0.56) k = 1;
    garis(r - 0.42, 0.01, 1);
    for (const g of [0, Math.PI / 4]) { const p = Math.abs(X * Math.cos(g) + Y * Math.sin(g)), q = Math.abs(Y * Math.cos(g) - X * Math.sin(g)); if (r < 0.41) garis(Math.max(p, q) - 0.285, 0.008, g ? 0.6 : 0.95); }
    garis(r - 0.2, 0.007, 0.8); if (r < 0.2) { garis(Math.abs(X) + Math.abs(Y) - 0.13, 0.009, 1); garis(r - 0.045, 0.045, 0.9); }
    d[(y * PX + x) * 4] = Math.round(k * 255); d[(y * PX + x) * 4 + 3] = 255;
  }
  return (lukisan = finish(PX, PX, d, false, false));
}
/** satu cakram segel. Tiga lingkarannya berputar berlawanan; `buka` menggambarnya menyapu melingkar, `hilang` melepasnya jadi butiran. */
export class Segel {
  m: THREE.Mesh; u = { map: { value: mandala() }, uK: { value: 0 }, uG: { value: 0 }, uPijar: { value: 1 }, uHilang: { value: 0 }, uIsi: { value: 0.05 }, uC: { value: new THREE.Color() }, uD: { value: new THREE.Color() } };
  laju = 0.35;
  constructor(garisTengah: number, terang = "#ffe08a", tepi = "#c8741e", px = 176) {
    this.u.uC.value.set(terang); this.u.uD.value.set(tepi);
    this.m = new THREE.Mesh(new THREE.PlaneGeometry(garisTengah, garisTengah), new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `varying vec2 u; uniform sampler2D map; uniform float uK, uG, uPijar, uHilang, uIsi; uniform vec3 uC, uD; ${H2}
        void main(){ vec2 g = floor(u * ${px.toFixed(1)}), q = (g + 0.5) / ${px.toFixed(1)} * 2.0 - 1.0; float r = length(q); if (r > 1.0) discard; float a = atan(q.y, q.x) / 6.2831853 + 0.5;
        float lapis = r > 0.79 ? 0.0 : r > 0.41 ? 1.0 : 2.0, arah = lapis < 0.5 ? 1.0 : lapis < 1.5 ? -1.5 : 2.6;
        float k = uK * 1.7 - lapis * 0.32, sapu = fract(a * (lapis > 0.5 && lapis < 1.5 ? -1.0 : 1.0) + lapis * 0.31); if (sapu > k) discard;
        float ujung = k < 1.0 ? smoothstep(0.10, 0.0, k - sapu) : 0.0, b = uG * arah, s = sin(b), c = cos(b); vec2 p = mat2(c, -s, s, c) * q * 0.5 + 0.5;
        float l = texture2D(map, p).r; if (h(g) < uHilang) discard; float sisa = step(h(g), uHilang + 0.12) * step(0.001, uHilang);
        vec3 w = mix(uD, uC, l) * l * uPijar * (0.86 + 0.14 * sin(uG * 9.0 + r * 22.0)); w += uC * ujung * (0.5 + l * 3.0) * uPijar + uC * sisa * 1.4 + mix(uD, uC, 0.3) * uIsi * uPijar * (1.0 - r * 0.6);
        gl_FragColor = vec4(w, 1.0); }` })); this.m.frustumCulled = false; this.m.renderOrder = 5;
  }
  lantai(p: THREE.Vector3) { this.m.position.copy(p); this.m.rotation.set(-Math.PI / 2, 0, 0); return this; }
  hadap(p: THREE.Vector3, ke: THREE.Vector3) { this.m.position.copy(p); this.m.lookAt(ke); return this; }
  update(dt: number) { this.u.uG.value += dt * this.laju; this.m.visible = this.u.uK.value > 0.001 && this.u.uHilang.value < 0.999; }
}

/* ---------- pita ---------- */
/** ekor cahaya di belakang kartu: pita berpiksel yang mengikuti lintasannya, emas lalu toska, habis berbutir. */
export class Pita {
  m: THREE.Mesh; aktif = false; lebar = 0.1; umur = 0.3; private n = 40; private t: { p: THREE.Vector3; s: number }[] = [];
  constructor() {
    const g = new THREE.BufferGeometry(), n = this.n; g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(n * 4), 2)); g.setIndex(Array.from({ length: n - 1 }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]).flat());
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `varying vec2 u; ${BAYER} void main(){ float b = bayer(floor(gl_FragCoord.xy / 4.0)), x = abs(u.y - 0.5) * 2.0, k = (1.0 - u.x) * (1.0 - x); if (k < b * 0.85 + 0.06) discard; vec3 c = u.x + b * 0.12 < 0.2 ? vec3(1.5, 1.2, 0.7) : u.x + b * 0.12 < 0.55 ? vec3(0.95, 0.55, 0.13) : vec3(0.12, 0.42, 0.35); gl_FragColor = vec4(c, 1.0); }` })); this.m.frustumCulled = false; this.m.renderOrder = 4; this.m.visible = false;
  }
  update(dt: number, p: THREE.Vector3, cam: THREE.Camera) {
    this.t.forEach((q) => (q.s += dt)); this.t = this.t.filter((q) => q.s < this.umur); if (this.aktif && (!this.t.length || this.t[0].p.distanceTo(p) > 0.05)) this.t.unshift({ p: p.clone(), s: 0 }); this.t.length = Math.min(this.t.length, this.n); const N = this.t.length; this.m.visible = N > 2; if (N < 3) return;
    const a = this.m.geometry.getAttribute("position") as THREE.BufferAttribute, b = this.m.geometry.getAttribute("uv") as THREE.BufferAttribute, d = new V(), c = new V(); for (let i = 0; i < this.n; i++) { const j = Math.min(i, N - 1), q = this.t[j], x = this.t[Math.max(0, j - 1)].p, y = this.t[Math.min(N - 1, j + 1)].p, e = Math.max(q.s / this.umur, j / (N - 1)); d.subVectors(x, y); c.subVectors(cam.position, q.p).cross(d).normalize().multiplyScalar(this.lebar * (1 - e * 0.75)); a.setXYZ(i * 2, q.p.x + c.x, q.p.y + c.y, q.p.z + c.z); a.setXYZ(i * 2 + 1, q.p.x - c.x, q.p.y - c.y, q.p.z - c.z); b.setXY(i * 2, e, 0); b.setXY(i * 2 + 1, e, 1); } a.needsUpdate = b.needsUpdate = true;
  }
}

/* ---------- semuanya ---------- */
export class AlatSegel {
  grup = new THREE.Group(); kartu = new Kartu3(0.62); segel: Segel[] = []; tangan: TanganBayangan; fajar: Fajar; pita = new Pita(); tiap?: (dt: number, T: number) => void;
  /** yang diikuti ekor cahaya; kosong = kartunya. */
  jejak?: () => THREE.Vector3; private jalan; T = 0;
  constructor(private g: Game, inti: string, panas = "#ffedc4") {
    this.tangan = new TanganBayangan(new THREE.Color(inti).lerp(new THREE.Color("#5b41d6"), 0.62), panas); this.fajar = new Fajar(inti, panas); this.kartu.siapPecah(); this.kartu.d.uInti.value.set(inti); this.kartu.d.uPanas.value.set(panas); this.grup.add(this.kartu.grup, this.tangan.grup, this.fajar.m, this.pita.m); g.scene.add(this.grup);
    this.jalan = g.fx.run(1e6, (_k, dt) => { this.T += dt; this.tiap?.(dt, this.T); this.kartu.update(dt); this.pita.update(dt, this.jejak?.() ?? this.kartu.grup.position, g.camera); this.segel.forEach((s) => s.update(dt)); this.tangan.update(dt); this.fajar.update(dt, g.camera); });
  }
  tambahSegel(s: Segel) { this.segel.push(s); this.grup.add(s.m); return s; }
  /** adegannya selesai, tetapi puing kartunya masih tergeletak: yang lain disembunyikan dan kartunya tetap dihitung. */
  sisakanKartu() { this.tiap = undefined; this.tangan.grup.visible = this.fajar.m.visible = this.pita.m.visible = false; this.pita.aktif = false; this.segel.forEach((s) => (s.m.visible = false)); this.grup.children.forEach((o) => { if (o !== this.kartu.grup) o.visible = false; }); }
  diam() { this.g.fx.stop(this.jalan); }
  /** geometri tangan dan bidang cahaya dipakai bersama, jadi tidak ikut dibuang. */
  buang() { this.g.fx.stop(this.jalan); this.grup.removeFromParent(); const milik = new Set<THREE.Object3D>([this.pita.m, ...this.segel.map((s) => s.m), ...this.kartu.badan.children]); this.grup.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; if (milik.has(o)) m.geometry.dispose(); (Array.isArray(m.material) ? m.material : [m.material]).forEach((q) => q.dispose()); }); }
}
