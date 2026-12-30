/**
 * SINAR TIPIS: banyak berkas cahaya kecil dari sela tajuk pohon raksasa. Tiap berkas menempel di dunia, sejajar matahari, dan memeriksa sendiri lewat peta bayangan apakah
 * titik jatuhnya memang kena matahari: yang tertutup daun, atap, atau pohon padam, dan menyala lagi saat celahnya terbuka. Ikut redup saat awan lewat.
 * Semua berkas satu perintah gambar tanpa langkah raymarch, jadi jauh lebih murah daripada tiang cahaya di sinar.ts.
 */
import * as THREE from "three";
import { hemat } from "../mutu";
import { rng } from "../textures";
import { angin } from "./angin";

export interface Berkas { p: THREE.Vector3; /** setengah lebar */ w: number; /** panjang ke arah matahari */ l: number; k: number }
/** gerombol berkas: satu celah tajuk melahirkan beberapa berkas berdekatan dengan lebar yang berbeda. */
export function sebarBerkas(celah: [x: number, z: number][], tanah: (x: number, z: number) => number, hx: number, benih = 91): Berkas[] {
  const rd = rng(benih), R = (a: number, b: number) => a + rd() * (b - a), o: Berkas[] = [];
  for (const [x, z] of celah) { const n = 2 + Math.floor(rd() * hemat(2, 2.6)), terang = R(0.45, 1); for (let i = 0; i < n; i++) { const a = R(0, 6.28), r = i ? R(0.35, 1.25) : 0, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r * 0.8; o.push({ p: new THREE.Vector3(X + hx, tanah(X, Z), Z), w: i ? R(0.08, 0.2) : R(0.34, 0.62), l: R(7.5, 11.5), k: terang * (i ? R(0.3, 0.8) : 1) }); } }
  return o;
}
export class SinarTipis {
  jala: THREE.Mesh; uWarna = { value: new THREE.Color("#ffeeb8") }; uKuat = { value: 1 };
  private u: Record<string, THREE.IUniform>; private topeng: THREE.DataTexture;
  constructor(private berkas: Berkas[], matahari: THREE.Vector3, private surya: THREE.SpotLight, awan: THREE.Texture) {
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 1).translate(0, 0.5, 0), n = berkas.length, a = new Float32Array(n * 4), b = new Float32Array(n * 4), rd = rng(17); g.index = q.index; g.setAttribute("position", q.attributes.position);
    berkas.forEach((s, i) => { a.set([s.p.x, s.p.y, s.p.z, s.w], i * 4); b.set([s.l, rd() * 100, s.k, 0], i * 4); }); g.setAttribute("iA", new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute("iB", new THREE.InstancedBufferAttribute(b, 4)); g.instanceCount = n;
    this.u = { uT: angin.uT, uPemain: angin.uPemain, uArah: { value: matahari.clone().normalize() }, uWarna: this.uWarna, uKuat: this.uKuat, uMatahari: { value: new THREE.Matrix4() }, uBayang: { value: null }, uAwan: { value: awan } };
    const m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, toneMapped: false,
      vertexShader: `attribute vec4 iA, iB; uniform float uT; uniform vec3 uArah; uniform mat4 uMatahari; uniform highp sampler2DShadow uBayang; uniform sampler2D uAwan; varying vec2 vU; varying vec4 vS; varying vec3 vW;
        // terang di titik ini menurut peta bayangan matahari
        float kena(vec3 P){ vec4 q = uMatahari * vec4(P, 1.0); q.xyz /= q.w; if (any(greaterThan(abs(q.xy - 0.5), vec2(0.49)))) return 0.0; return textureLod(uBayang, vec3(q.xy, q.z - 0.0008), 0.0); }
        void main(){
          vec3 P = iA.xyz + vec3(sin(uT * 0.43 + iB.y), 0.0, cos(uT * 0.37 + iB.y * 1.7)) * 0.05, k = cameraPosition - P, sisi = normalize(cross(uArah, k)), dep = normalize(cross(sisi, uArah));
          float r = iA.w * 0.75, buka = 0.0; vec3 A = P + uArah * 0.5; buka += kena(A) + kena(A + sisi * r) + kena(A - sisi * r) + kena(A + dep * r) + kena(A - dep * r); buka = smoothstep(0.15, 0.8, buka / 5.0);
          vec4 q = uMatahari * vec4(P, 1.0); float awan = dot(textureLod(uAwan, q.xy / q.w, 0.0).rgb, vec3(0.333)), napas = 0.72 + 0.28 * sin(uT * (0.19 + 0.13 * fract(iB.y * 0.37)) + iB.y * 5.0) * sin(uT * 0.11 + iB.y * 2.3);
          vec3 w = P + uArah * position.y * iB.x + sisi * position.x * iA.w * (1.0 + 0.25 * position.y); float kuat = buka * napas * mix(0.4, 1.0, smoothstep(0.2, 0.85, awan)) * iB.z;
          vU = position.xy; vS = vec4(iA.w, iB.x, iB.y, kuat); vW = w; gl_Position = kuat < 0.02 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(w, 1.0);
        }`,
      fragmentShader: `uniform float uT, uKuat; uniform vec3 uWarna, uPemain; varying vec2 vU; varying vec4 vS; varying vec3 vW;
        float h(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13 + p.y); }
        void main(){
          float x = vU.x, y = vU.y, tepi = 1.0 - x * x; tepi *= tepi;
          // helai di dalam berkas: tidak pernah rata, bergeser sangat pelan
          float helai = 0.66 + 0.34 * sin(x * 7.0 + vS.z * 9.0 + uT * 0.10) * sin(x * 12.7 - vS.z * 4.0 - uT * 0.07), asap = 0.78 + 0.22 * sin(y * vS.y * 1.3 + vS.z + uT * 0.16) * sin(y * vS.y * 0.7 - x * 2.0 - uT * 0.11);
          float a = tepi * helai * asap * smoothstep(0.0, 0.09, y) * smoothstep(1.0, 0.42, y);
          // debu melayang turun pelan di dalam cahaya
          vec2 c = vec2(x * vS.x, y * vS.y + uT * 0.05) * 26.0, s = floor(c); float d = h(s + floor(vS.z)); d = step(0.9955, d) * (0.5 + 0.5 * sin(uT * 1.6 + d * 9000.0)) * tepi * smoothstep(0.9, 0.3, y) * smoothstep(0.02, 0.1, y);
          a *= mix(0.25, 1.0, smoothstep(0.6, 2.2, length(vW - uPemain - vec3(0.0, 0.9, 0.0))));
          gl_FragColor = vec4(uWarna * uKuat * vS.w * (a * 0.43 + d * 0.9), 0.0);
        }` });
    this.jala = new THREE.Mesh(g, m); this.jala.frustumCulled = false; this.jala.renderOrder = 6; this.jala.layers.set(1); this.jala.name = "sinarTipis";
    this.topeng = new THREE.DataTexture(new Uint8Array(SISI * SISI), SISI, SISI, THREE.RedFormat); this.topeng.magFilter = this.topeng.minFilter = THREE.LinearFilter;
  }
  /** petak terang di titik jatuhnya, dalam ruang matahari; dipakai lembar cahaya (Awan), jadi tanah, daun, dan tokohnya sungguh disinari. */
  petak() {
    const d = this.topeng.image.data as Uint8Array, m = this.surya.shadow.matrix, a = new THREE.Vector4(), uv = (x: number, y: number, z: number) => { a.set(x, y, z, 1).applyMatrix4(m); return [(a.x / a.w) * SISI, (a.y / a.w) * SISI]; }; d.fill(0);
    for (const { p, w, k } of this.berkas) { const [cx, cy] = uv(p.x, p.y, p.z), [ex, ey] = uv(p.x + 1, p.y, p.z), r = Math.max(1.2, Math.hypot(ex - cx, ey - cy) * w * 1.25), q = Math.ceil(r); for (let y = Math.floor(cy) - q; y <= cy + q; y++) for (let x = Math.floor(cx) - q; x <= cx + q; x++) { if (x < 0 || y < 0 || x >= SISI || y >= SISI) continue; const t = 1 - Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / r; if (t > 0) d[y * SISI + x] = Math.max(d[y * SISI + x], 255 * k * Math.min(1, t * 1.8)); } }
    this.topeng.needsUpdate = true; return this.topeng;
  }
  update() { const L = this.surya; (this.u.uMatahari.value as THREE.Matrix4).copy(L.shadow.matrix); this.u.uBayang.value = L.shadow.map?.depthTexture ?? null; this.jala.visible = !!this.u.uBayang.value; }
}
const SISI = 512;
