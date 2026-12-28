/**
 * CAHAYA GALIAN: cahaya toska yang keluar sedikit demi sedikit dari kotak galian.
 *  - `retak`  : celah menyala di permukaan tanah, merambat keluar dari batu yang terkubur
 *  - `berkas` : benang-benang cahaya yang lolos lewat celah itu
 *  - `tirai`  : cahaya yang merembes dari sela tutup peripih
 *  - `pilar`  : tiang cahaya setelah tutupnya terlempar
 * Semuanya dihitung di kisi piksel yang sama dengan tokohnya (46 per satuan), jadi tepinya tidak tampak licin.
 */
import * as THREE from "three";
import { rng } from "../textures";

const V = THREE.Vector3, KISI = "46.0";
const ALAT = /* glsl */ `
  float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  vec2 h2(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
  float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }`;

export class CahayaGali {
  grup = new THREE.Group();
  /** 0..1 seberapa jauh retakannya merambat, terang retakan, terang berkas, sela tutup, dan tiang cahaya. */
  u = { uT: { value: 0 }, uBuka: { value: 0 }, uRetak: { value: 0 }, uBerkas: { value: 0 }, uSela: { value: 0 }, uPilar: { value: 0 } };
  retak: THREE.Mesh; private semua: THREE.Mesh[] = [];
  /** `tanah` = permukaan yang retak (bentuknya disalin), `a`, `b` = setengah ukuran kotaknya, `tutup` = ukuran dan putaran tutup peripih. */
  constructor(tanah: THREE.BufferGeometry, a: number, b: number, tutup: { w: number; d: number; putar: number }) {
    const buat = (g: THREE.BufferGeometry, vertexShader: string, fragmentShader: string, defines = {}) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ defines, uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader, fragmentShader: ALAT + fragmentShader })); m.frustumCulled = false; m.renderOrder = 7; m.layers.set(1); m.visible = false; this.grup.add(m); this.semua.push(m); return m; };
    this.retak = buat(tanah.clone(), "varying vec2 p; void main(){ p = position.xz; vec4 q = modelViewMatrix * vec4(position + vec3(0.0, 0.014, 0.0), 1.0); q.z += 0.02; gl_Position = projectionMatrix * q; }", /* glsl */ `
      varying vec2 p; uniform float uT, uBuka, uRetak;
      float celah(vec2 x){ vec2 n = floor(x), f = fract(x), mg, mr; float md = 8.0;
        for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(i, j), r = g + h2(n + g) - f; float d = dot(r, r); if (d < md) { md = d; mr = r; mg = g; } }
        md = 8.0; for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { vec2 g = mg + vec2(i, j), r = g + h2(n + g) - f; if (dot(mr - r, mr - r) > 1e-5) md = min(md, dot(0.5 * (mr + r), normalize(r - mr))); } return md; }
      void main(){
        vec2 q = (floor(p * ${KISI}) + 0.5) / ${KISI}; float r = length(q / vec2(${a.toFixed(3)}, ${b.toFixed(3)})) + (n2(q * 5.0 + 3.0) - 0.5) * 0.34, sisa = uBuka * 1.35 - r; if (sisa < 0.0) discard;
        vec2 w = q + (vec2(n2(q * 6.0), n2(q * 6.0 + 9.0)) - 0.5) * 0.16; float c = celah(w * 2.7 + 4.0), muda = smoothstep(0.0, 0.3, sisa), tebal = (0.012 + 0.052 * muda * uRetak) * (1.15 - 0.6 * r), denyut = 0.74 + 0.26 * sin(uT * 4.2 - r * 7.0);
        vec3 k = vec3(0.0); if (c < tebal) k = mix(vec3(0.16, 1.5, 1.35), vec3(1.5, 2.9, 2.7), step(c, tebal * 0.5) * muda); else if (c < tebal + 0.05) k = vec3(0.03, 0.5, 0.5); else if (c < tebal + 0.13) k = vec3(0.01, 0.17, 0.19); else k = vec3(0.0, 0.035, 0.045) * muda;
        gl_FragColor = vec4(k * denyut * uRetak * (0.55 + 0.45 * muda), 1.0);
      }`);
    // berkas: bidang yang selalu berputar menghadap kamera pada sumbu tegaknya
    const BERKAS_V = /* glsl */ `attribute vec3 aAkar; attribute vec4 aUkur; varying vec2 k; varying float w, acak, jarak; void main(){ // aUkur: lebar, tinggi, condong x, condong z
      vec3 kanan = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0])); vec4 a = modelMatrix * vec4(aAkar, 1.0); float y = position.y; k = position.xy; w = aUkur.x; acak = fract(aAkar.x * 7.3 + aAkar.z * 3.1); jarak = length(aAkar.xz);
      vec3 q = a.xyz + kanan * position.x * aUkur.x * (1.0 + y * LEBAR) + vec3(aUkur.z * y, y * aUkur.y, aUkur.w * y); gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0); }`;
    const berkas = (isi: { akar: THREE.Vector3; w: number; h: number; cx: number; cz: number }[]) => { const p: number[] = [], A: number[] = [], U: number[] = [], id: number[] = []; isi.forEach((q, i) => { for (const [x, y] of [[-0.5, 0], [0.5, 0], [-0.5, 1], [0.5, 1]]) { p.push(x, y, 0); A.push(...q.akar.toArray()); U.push(q.w, q.h, q.cx, q.cz); } const o = i * 4; id.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); }); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("aAkar", new THREE.Float32BufferAttribute(A, 3)); g.setAttribute("aUkur", new THREE.Float32BufferAttribute(U, 4)); g.setIndex(id); return g; };
    const rd = rng(909), R = (x: number, y: number) => x + rd() * (y - x);
    buat(berkas(Array.from({ length: 15 }, (_, i) => { const s = i * 2.4, q = 0.12 + 0.84 * Math.sqrt(i / 15), x = Math.cos(s) * q * a * 0.86, z = Math.sin(s) * q * b * 0.86; return { akar: new V(x, 0, z), w: R(0.09, 0.2), h: R(1.0, 2.3) * (1.15 - q * 0.55), cx: x * R(0.3, 0.7), cz: z * R(0.3, 0.7) }; })), BERKAS_V, /* glsl */ `
      varying vec2 k; varying float w, acak, jarak; uniform float uT, uBuka, uBerkas;
      void main(){
        float ada = smoothstep(0.0, 0.3, uBuka * 1.15 - jarak); float x = (floor(k.x * w * ${KISI} * 2.0) + 0.5) / (w * ${KISI} * 2.0), e = 1.0 - smoothstep(0.1, 0.5, abs(x)), y = k.y;
        float napas = 0.55 + 0.45 * sin(uT * (1.1 + acak * 1.7) + acak * 40.0), g = 0.6 + 0.4 * n2(vec2(x * 7.0 + acak * 30.0, y * 3.0 - uT * 0.9));
        gl_FragColor = vec4(mix(vec3(0.5, 1.5, 1.4), vec3(0.06, 0.72, 0.8), min(1.0, y * 2.0)) * e * g * napas * pow(max(0.0, 1.0 - y), 1.7) * ada * uBerkas * 0.85, 1.0);
      }`, { LEBAR: "1.3" });
    // tirai: empat bidang dari keliling tutup, melebar ke luar
    { const p: number[] = [], uv: number[] = [], id: number[] = [], c = Math.cos(tutup.putar), s = Math.sin(tutup.putar), w = tutup.w / 2, d = tutup.d / 2, S = [[-w, d], [w, d], [w, -d], [-w, -d], [-w, d]], H = 0.95, f = 0.5; let u = 0;
      const titik = (x: number, z: number, y: number) => p.push(x * c + z * s, y, z * c - x * s); for (let i = 0; i < 4; i++) { const [x0, z0] = S[i], [x1, z1] = S[i + 1], L = Math.hypot(x1 - x0, z1 - z0), o = p.length / 3, e = 1 + f / w, q = 1 + f / d; titik(x0, z0, 0); titik(x1, z1, 0); titik(x0 * e, z0 * q, H); titik(x1 * e, z1 * q, H); uv.push(u, 0, u + L, 0, u, 1, u + L, 1); id.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); u += L; }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id);
      buat(g, "varying vec2 k; void main(){ k = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", /* glsl */ `
        varying vec2 k; uniform float uT, uSela;
        void main(){
          float x = (floor(k.x * ${KISI}) + 0.5) / ${KISI}, y = (floor(k.y * 44.0) + 0.5) / 44.0, jari = pow(n2(vec2(x * 9.0 + uT * 0.35, uT * 0.5)), 2.2) * 1.5 + 0.35 * n2(vec2(x * 24.0, uT * 1.4)), naik = pow(max(0.0, 1.0 - y / (0.25 + 0.75 * uSela)), 2.0);
          vec3 c = mix(vec3(0.06, 0.8, 0.82), vec3(1.3, 2.4, 2.2), (1.0 - smoothstep(0.0, 0.1, y))); gl_FragColor = vec4(c * naik * (0.25 + jari) * uSela * (0.88 + 0.12 * sin(uT * 9.0)), 1.0);
        }`); }
    buat(berkas([{ akar: new V(0, 0, 0), w: 1.25, h: 8.2, cx: 0, cz: 0 }]), BERKAS_V, /* glsl */ `
      varying vec2 k; varying float w, acak, jarak; uniform float uT, uPilar;
      void main(){
        float L = w * (1.0 + k.y * 0.9), x = (floor(k.x * L * ${KISI}) + 0.5) / ${KISI}, y = floor(k.y * 8.2 * ${KISI}) / ${KISI}, e = abs(x) / (L * 0.5), tepi = 1.0 - smoothstep(0.35, 1.0, e), alur = 0.45 + 0.75 * n2(vec2(x * 6.5 + 20.0, y * 0.3 - uT * 0.7)) * n2(vec2(x * 17.0, y * 0.16 - uT * 0.45) + 5.0) * 2.0;
        gl_FragColor = vec4(mix(vec3(0.42, 1.25, 1.2), vec3(0.03, 0.46, 0.6), clamp(k.y * 1.6 + e * 0.5, 0.0, 1.0)) * tepi * alur * pow(max(0.0, 1.0 - k.y), 1.35) * uPilar * 0.62, 1.0);
      }`, { LEBAR: "0.9" });
  }
  mati() { for (const k of ["uBuka", "uRetak", "uBerkas", "uSela", "uPilar"] as const) this.u[k].value = 0; }
  /** `y` = permukaan tanah sekarang, `yTutup` = alas tutup peripih. */
  update(t: number, y: number, yTutup: number) {
    const u = this.u, [retak, berkas, tirai, pilar] = this.semua; u.uT.value = t; retak.visible = u.uRetak.value > 0.01; berkas.visible = u.uBerkas.value > 0.01; tirai.visible = u.uSela.value > 0.01; pilar.visible = u.uPilar.value > 0.01; retak.position.y = berkas.position.y = y; tirai.position.y = yTutup; pilar.position.y = yTutup - 0.2;
  }
}
