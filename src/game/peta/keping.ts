/** KEPING: bangunan yang tersusun dari ratusan potong lepas, tiap potong punya letak SEKARANG (runtuh) dan letak DULU (utuh). Satu angka `uK` 0..1 menerbangkan semuanya
 *  dari sekarang ke dulu, dihitung di shader, jadi seluruh candi tetap hanya beberapa perintah gambar. Perabot situs memakai cara yang sama: letak dulunya lenyap di udara. */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export interface Pose { /** pusat potong sekarang dan dulu */ kini: THREE.Vector3; dulu: THREE.Vector3; /** putaran sekarang; dulu selalu tegak */ q: THREE.Quaternion; /** 0 = berangkat pertama, 1 = terakhir */ jeda: number; /** besar sekarang dan dulu; 0 = tidak ada */ sKini: number; sDulu: number }

const GLSL = `attribute vec3 aR, aP, aS; attribute vec4 aQ; uniform float uK, uGetar, uWkt; uniform vec2 uPoros; varying float vTerbang;
  vec3 putarQ(vec4 q, vec3 v){ return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
  vec4 kaliQ(vec4 a, vec4 b){ return vec4(a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz), a.w * b.w - dot(a.xyz, b.xyz)); }
  void keping(out vec3 c, out vec4 q, out float s){
    float k = clamp(uK * 2.3 - aS.x * 1.3, 0.0, 1.0), e = k * k * (3.0 - 2.0 * k), naik = sin(3.14159 * k), acak = fract(aS.x * 37.7), pergi = step(aS.y, 0.001), a = naik * (0.8 + acak * 0.9) * (1.0 - 0.75 * pergi), b = naik * 3.0 * (acak - 0.5);
    q = kaliQ(vec4(sin(b) * 0.6, sin(b) * 0.8, 0.0, cos(b)), normalize(mix(aQ, vec4(0.0, 0.0, 0.0, 1.0), e)));
    // melayang berputar mengelilingi poros candi sebelum masuk ke tempatnya
    vec2 d = (mix(aR.xz, aP.xz, e) - uPoros) * (1.0 + naik * 0.35 * (1.0 - pergi)); d = mat2(cos(a), sin(a), -sin(a), cos(a)) * d;
    c = vec3(uPoros.x + d.x, mix(aR.y, aP.y, e) + naik * (1.0 + acak), uPoros.y + d.y); if (k <= 0.0) c.y += uGetar * abs(sin(uWkt * 31.0 + acak * 90.0)) * 0.05;
    // barang masa kini tidak ikut terbang jauh: ia mengecil dan lenyap di dekat tempatnya
    s = mix(mix(aS.z, aS.y, e), aS.z * (1.0 - smoothstep(0.05, 0.6, k)), pergi); vTerbang = naik; }`;

export class Susunan {
  /** uK = 0 sekarang (runtuh), 1 = dulu (utuh). uGetar = batu bergetar di tanah. */
  u = { uK: { value: 0 }, uGetar: { value: 0 }, uWkt: { value: 0 }, uPoros: { value: new THREE.Vector2() } };
  private isi = new Map<string, { m: THREE.Material; g: THREE.BufferGeometry[]; bayang: boolean }>();
  constructor(x: number, z: number) { this.u.uPoros.value.set(x, z); }
  bahan<T extends THREE.Material>(kunci: string, m: T, bayang = true): T { this.isi.set(kunci, { m: this.pasang(m), g: [], bayang }); return m; }
  private pasang<T extends THREE.Material>(m: T): T {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n${GLSL}`)
        .replace("#include <beginnormal_vertex>", "vec3 kc_; vec4 kq_; float ks_; keping(kc_, kq_, ks_); vec3 objectNormal = putarQ(kq_, normal);")
        .replace("#include <begin_vertex>", "vec3 transformed; { vec3 c_; vec4 q_; float s_; keping(c_, q_, s_); transformed = c_ + putarQ(q_, position - aP) * s_; }");
      // batu yang sedang terbang menyala toska tipis dari dalam
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vTerbang;").replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(0.05, 0.62, 0.54) * vTerbang * 0.34;");
    };
    m.customProgramCacheKey = () => `keping${m.type}`; return m;
  }
  /** `g` digambar pada letak DULU-nya. */
  taruh(kunci: string, g0: THREE.BufferGeometry, p: Pose) {
    const g = g0.index ? g0.toNonIndexed() : g0, n = g.attributes.position.count, isi = (a: number[]) => { const o = new Float32Array(n * a.length); for (let i = 0; i < n; i++) o.set(a, i * a.length); return new THREE.BufferAttribute(o, a.length); }, q = p.q.w < 0 ? [-p.q.x, -p.q.y, -p.q.z, -p.q.w] : [p.q.x, p.q.y, p.q.z, p.q.w];
    g.setAttribute("aR", isi([p.kini.x, p.kini.y, p.kini.z])); g.setAttribute("aP", isi([p.dulu.x, p.dulu.y, p.dulu.z])); g.setAttribute("aQ", isi(q)); g.setAttribute("aS", isi([p.jeda, p.sDulu, p.sKini])); this.isi.get(kunci)!.g.push(g);
  }
  selesai(grup: THREE.Object3D) {
    const d = this.pasang(new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }));
    for (const { m, g, bayang } of this.isi.values()) { if (!g.length) continue; const q = new THREE.Mesh(mergeGeometries(g), m); q.frustumCulled = false; q.castShadow = bayang; q.receiveShadow = true; q.customDepthMaterial = d; q.name = "keping"; grup.add(q); }
  }
}
