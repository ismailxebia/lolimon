/** Benda-benda jurus Merakara: kawanan lontar, genangan tinta, cahaya aksara, mata raksasa, dan kitab yang mengatup. Semua gambarnya dibuat dari kode, berpiksel senada dengan sprite. */
import * as THREE from "three";
import { GLIF } from "./aksara";
import type { Game } from "./game";

const V = THREE.Vector3;
type V3 = THREE.Vector3;
const TAU = Math.PI * 2;
export const acak = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

/** gambar w x h piksel dari fungsi warna. */
export function gambar(w: number, h: number, f: (x: number, y: number) => string | undefined) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const x = c.getContext("2d")!;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const q = f(i, j); if (q) { x.fillStyle = q; x.fillRect(i, j, 1, 1); } }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  return t;
}
export const simpan = <T,>(buat: () => T) => { let v: T | undefined; return () => (v ??= buat()); };

/** mata bergaya ujung ekor Merakara: r jarak 0..1 dari tengah, y ke atas. */
const mata = (x: number, y: number, buka: boolean) => {
  const r = Math.hypot(x, y);
  if (r > 0.88) return "#a87238";
  if (r > 0.7) return y > 0 ? "#ffd24a" : "#dc9a26";
  if (!buka) return Math.abs(y + 0.18 - x * x * 0.7) < 0.12 ? "#120818" : "#2c66cc";
  if (Math.hypot(x + 0.28, y - 0.28) < 0.17) return "#f4ecff";
  return r < 0.27 ? "#120818" : r < 0.5 ? "#a55cff" : "#7a2ff0";
};

/* ---------- lembar lontar ---------- */
const LW = 13, LH = 60;
export const lontar = simpan(() => gambar(LW * 2, LH, (X, y) => {
  const buka = X >= LW, x = X % LW, u = (x + 0.5) / LW * 2 - 1;
  if (y < 15) { const e = mata(u * 1.04, 1 - (y + 0.5) / 7.5, buka); if (Math.hypot(u * 1.04, 1 - (y + 0.5) / 7.5) < 1) return e; }
  const w = y > LH - 8 ? 0.25 + (LH - y) / 14 : y < 12 ? 0 : 0.72;
  if (Math.abs(u) > w) return undefined;
  if (Math.abs(u) > w - 0.16) return "#a87238";
  if (y === 34 || y === 35) return Math.abs(u) < 0.2 ? "#4a2a20" : "#f0d79a";
  const kol = Math.abs(Math.abs(u) - 0.32) < 0.16;
  if (kol && y > 17 && y < LH - 9 && acak(Math.floor(y / 2) * 3.1 + (u > 0 ? 40 : 0)) > 0.42 && y % 2) return "#472436";
  return acak(y * 1.7 + x) > 0.86 ? "#d8b06c" : "#f0d79a";
}));

/** banyak lembar sekaligus. Tiap frame: `taruh(i, ...)` lalu `kirim()`. */
export class Kawanan {
  mesh: THREE.InstancedMesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private buka: THREE.InstancedBufferAttribute;
  private m = new THREE.Matrix4(); private x = new V(); private y = new V(); private z = new V();
  constructor(private g: Game, public n: number, besar = 1) {
    const geo = new THREE.PlaneGeometry(0.3 * besar, 1.38 * besar);
    this.buka = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
    geo.setAttribute("aBuka", this.buka);
    const mat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: { map: { value: lontar() }, terang: { value: 0.8 }, nyala: { value: 2.4 }, urai: { value: 0 } },
      vertexShader: "attribute float aBuka; varying vec2 u; varying float b; varying vec3 n; void main(){ u = uv; b = aBuka; mat4 w = modelMatrix * instanceMatrix; n = mat3(w) * vec3(0.0, 0.0, 1.0); gl_Position = projectionMatrix * viewMatrix * w * vec4(position, 1.0); }",
      fragmentShader: `uniform sampler2D map; uniform float terang, nyala, urai; varying vec2 u; varying float b; varying vec3 n;
        void main(){ vec4 c = texture2D(map, vec2((u.x + step(0.5, b)) * 0.5, u.y)); if (c.a < 0.5) discard;
          vec2 q = floor(u * vec2(${LW}.0, ${LH}.0)); if (fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453) < urai) discard;
          float iris = step(0.1, c.r) * step(0.3, c.b - c.g);
          gl_FragColor = vec4(c.rgb * (0.5 + 0.5 * abs(dot(normalize(n), normalize(vec3(-0.5, 0.7, 0.5))))) * terang + c.rgb * iris * b * nyala, 1.0); }`,
    });
    this.mesh = new THREE.InstancedMesh(geo, mat, n);
    this.mesh.frustumCulled = false;
    for (let i = 0; i < n; i++) this.sembunyi(i);
    g.scene.add(this.mesh);
  }
  /** ujung bermata mengarah ke `arah`, muka lembarnya ke `hadap`. */
  taruh(i: number, p: V3, arah: V3, hadap: V3, s = 1) {
    const { x, y, z } = this;
    y.copy(arah).normalize(); z.copy(hadap).addScaledVector(y, -hadap.dot(y)).normalize(); x.crossVectors(y, z);
    this.m.makeBasis(x.multiplyScalar(s), y.multiplyScalar(s), z.multiplyScalar(s)).setPosition(p);
    this.mesh.setMatrixAt(i, this.m);
  }
  sembunyi(i: number) { this.mesh.setMatrixAt(i, this.m.makeScale(0, 0, 0)); }
  mata(i: number, k: number) { this.buka.setX(i, k); }
  kirim() { this.mesh.instanceMatrix.needsUpdate = true; this.buka.needsUpdate = true; }
  buang() { this.g.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh.dispose(); }
}
/** lembar berputar naik mengelilingi satu titik: dipakai saat Merakara muncul. */
export function pusaran(g: Game, pos: V3, dur: number, n = 26, r = 1.7) {
  const k = new Kawanan(g, n, 0.62), p = new V(), a = new V(), c = pos.clone();
  g.fx.run(dur, (q, _d, t) => {
    for (let i = 0; i < n; i++) {
      const w = (i / n) * TAU * 3 + t * 5.5, naik = (i / n + t * 0.5) % 1, R = r * (0.55 + 0.6 * Math.sin(naik * Math.PI)) * (1 - q * q * 0.75);
      p.set(c.x + Math.cos(w) * R, c.y + 0.2 + naik * 3, c.z + Math.sin(w) * R);
      k.taruh(i, p, a.set(-Math.sin(w), 0.55, Math.cos(w)), new V(Math.cos(w), 0.2, Math.sin(w)), Math.min(1, t * 4) * Math.min(1, (1 - q) * 5));
      k.mata(i, q > 0.6 ? 1 : 0);
    }
    k.kirim();
  }, undefined, () => k.buang());
}

/* ---------- genangan tinta ---------- */
export const DERAU = "float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }";
/** tinta merembes di lantai sampai jari-jari `r`; memudar di akhir. */
export function kolam(g: Game, pos: V3, r: number, dur: number, rembes = 0.6) {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { R: { value: 0 }, t: { value: 0 }, pudar: { value: 0 }, benih: { value: Math.random() * 40 } },
    vertexShader: "varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `${DERAU} varying vec2 p; uniform float R, t, pudar, benih;
      void main(){ vec2 q = (floor(p * 14.0) + 0.5) / 14.0; float r = length(q), a = atan(q.y, q.x);
        float e = R * (0.8 + 0.3 * n2(vec2(cos(a), sin(a)) * 2.6 + benih)) + (n2(q * 3.0 + benih) - 0.5) * min(R, 1.6) * 0.45;
        if (r > e || n2(q * 2.2 - benih) < pudar) discard;
        float w = sin(r * 4.2 - t * 3.0 + n2(q * 1.2 + t * 0.4) * 5.0), tepi = smoothstep(0.22, 0.0, e - r);
        vec3 c = mix(vec3(0.012, 0.006, 0.035), vec3(0.09, 0.035, 0.24), step(0.86, w) * 0.8) + vec3(0.42, 0.16, 1.1) * step(0.55, tepi) * (1.0 - pudar);
        gl_FragColor = vec4(c, 0.93); }`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2.7, r * 2.7), mat);
  m.rotation.x = -Math.PI / 2; m.position.set(pos.x, 0.034 + Math.random() * 0.006, pos.z); m.renderOrder = 1;
  return g.fx.run(dur, (k, _d, t) => { mat.uniforms.R.value = r * (1 - (1 - Math.min(1, t / rembes)) ** 3); mat.uniforms.t.value = t; mat.uniforms.pudar.value = Math.max(0, (k - 0.8) / 0.2); }, m, () => { m.geometry.dispose(); mat.dispose(); });
}
/** tetes tinta yang memercik dan jatuh. */
export function percik(g: Game, pos: V3, n: number, speed = 6, arah?: V3) {
  g.fx.emit({ n, pos, spread: 0.15, dir: arah ?? new V(0, 1, 0), cone: arah ? 0.35 : 0.9, speed: [speed * 0.3, speed], drag: 0.9, gravity: 12, life: [0.4, 1], size: [0.2, 0.07], colors: ["#3a1c78", "#1c0f3a", "#120a26"], kind: "square", add: false, floor: 0.04 });
  g.fx.emit({ n: Math.ceil(n * 0.4), pos, spread: 0.12, dir: arah, cone: 1, speed: [speed * 0.3, speed], drag: 1.6, gravity: 9, life: [0.25, 0.7], size: [0.08, 0.03], colors: ["#ffffff", "#d8a8ff", "#8a4cff"], gain: 3, kind: "spark", stretch: 0.5, floor: 0.03 });
}
/** serpih lontar beterbangan. */
export function serpih(g: Game, pos: V3, n: number, speed = 4) {
  g.fx.emit({ n, pos, spread: 0.6, dir: new V(0, 1, 0), cone: 0.9, speed: [speed * 0.3, speed], drag: 1.3, gravity: 1.6, swirl: 1, life: [1.2, 2.8], size: [0.17, 0.12], colors: ["#fff3cf", "#f0d79a", "#d8b06c"], kind: "leaf", add: false, floor: 0.04 });
}

/* ---------- cahaya aksara ---------- */
const glif = simpan(() => GLIF.map((q) => gambar(9, 9, (x, y) => (q[y][x] === "#" ? "#ffffff" : undefined))));
/** aksara melayang yang selalu menghadap kamera. */
export function aksara(g: Game, i: number, pos: V3 | (() => V3), size: number, dur: number, warna = "#a55cff", gain = 2.4) {
  const mat = new THREE.MeshBasicMaterial({ map: glif()[i], alphaTest: 0.5, transparent: true, depthWrite: false, side: THREE.DoubleSide, color: new THREE.Color(warna).multiplyScalar(gain), fog: false });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat), dasar = mat.color.clone();
  m.renderOrder = 12;
  return g.fx.run(dur, (k, _d, t) => {
    m.position.copy(typeof pos === "function" ? pos() : pos); m.quaternion.copy(g.camera.quaternion);
    m.scale.setScalar(size * (t < 0.12 ? 1.7 - (t / 0.12) * 0.7 : 1)); mat.color.copy(dasar).multiplyScalar(k > 0.7 ? 1 - ((k - 0.7) / 0.3) * 0.85 : 1); mat.opacity = k > 0.85 ? (1 - k) / 0.15 : 1;
  }, m, () => { m.geometry.dispose(); mat.dispose(); });
}
/** garis goresan bercahaya dari a ke b, tetap di tempatnya sampai dihentikan. */
export function garis(g: Game, a: V3, b: V3, tebal: number, dur: number) {
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color("#8a3cff").multiplyScalar(1.5), transparent: true, depthWrite: false, fog: false });
  const L = a.distanceTo(b), m = new THREE.Mesh(new THREE.BoxGeometry(1, tebal, tebal * 0.4), mat), d = b.clone().sub(a).normalize();
  m.quaternion.setFromUnitVectors(new V(1, 0, 0), d); m.renderOrder = 10;
  const live = g.fx.run(dur, (_k, _d, t) => { const q = Math.min(1, t / 0.12); m.scale.set(L * q, 1, 1); m.position.copy(a).addScaledVector(d, (L * q) / 2); }, m, () => { m.geometry.dispose(); mat.dispose(); });
  return { mat, stop: () => g.fx.stop(live) };
}

/* ---------- sampul dan segel kitab ---------- */
const TW = 3.7; // lebar satu sampul
export const sampul = simpan(() => gambar(74, 98, (x, y) => {
  const tepi = Math.min(x, y, 73 - x, 97 - y), a = Math.min(x, 73 - x), b = Math.min(y, 97 - y);
  if (tepi < 1) return "#2a0a18";
  if (tepi === 4 || tepi === 5 || a + b < 17 && a + b > 14) return "#dc9a26";
  if (a + b < 15) return "#9c5a18";
  const cx = (x - 36.5) / 19, cy = (y - 48.5) / 19, r = Math.hypot(cx, cy);
  if (r < 1) return mata(cx, -cy, false);
  if (r < 1.5 && r > 1.15 && Math.floor((Math.atan2(cy, cx) / TAU + 0.5) * 24) % 2) return "#ffd24a";
  return acak(x * 3 + y * 171) > 0.9 ? "#7c1c34" : (x + y) % 9 === 0 ? "#5a1228" : "#681630";
}));
const cap = simpan(() => gambar(24, 24, (x, y) => {
  const u = (x - 11.5) / 11.5, w = (y - 11.5) / 11.5, r = Math.hypot(u, w) + (acak(Math.floor(Math.atan2(w, u) * 5)) - 0.5) * 0.1;
  if (r > 0.95) return undefined;
  const gx = Math.floor((x - 5.5) / 1.5), gy = Math.floor((y - 5.5) / 1.5);
  if (gx >= 0 && gy >= 0 && gx < 9 && gy < 9 && GLIF[0][gy][gx] === "#") return "#ffd9a0";
  return r > 0.78 ? "#8c1626" : u + w < -0.3 ? "#f0584a" : "#c62a34";
}));
/** segel lilin merah yang dihentakkan ke sampul. */
export function segel(g: Game, induk: THREE.Object3D, size: number, dur: number) {
  const mat = new THREE.MeshBasicMaterial({ map: cap(), alphaTest: 0.5, side: THREE.DoubleSide, color: new THREE.Color(1.15, 1.15, 1.15) }), m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  m.position.set(TW / 2, 0, -0.19); m.rotation.y = Math.PI; induk.add(m);
  g.fx.run(dur, (_k, _d, t) => m.scale.setScalar(size * (t < 0.1 ? 2.6 - t * 16 : 1)), undefined, () => { induk.remove(m); m.geometry.dispose(); mat.dispose(); });
}

/** kompilasi shader di muka supaya jurus pertama tidak tersendat. */
export function panaskan(g: Game) {
  const p = new V(0, -40, 0), k = new Kawanan(g, 1, 0.1);
  k.taruh(0, p, new V(0, 1, 0), new V(0, 0, 1)); k.kirim();
  kolam(g, p, 0.1, 0.02); aksara(g, 0, p, 0.1, 0.02); garis(g, p, p.clone().setX(0.1), 0.01, 0.02);
  void g.wait(0.05).then(() => k.buang());
}
