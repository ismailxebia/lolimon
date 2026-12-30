/** IKAN dan KABUT telaga. Ikan digambar sebagai lembar tipis tepat di permukaan air: badannya gelap dan samar, bayangannya jatuh di dasar menjauhi matahari, dan keduanya
 *  dibiaskan gelombang yang sama dengan airnya. Teratai, perahu, dan dermaga menutupinya seperti sungguhan. Ikan satu perintah gambar, kabut satu lagi. */
import * as THREE from "three";
import { hemat } from "../mutu";
import { rng } from "../textures";
import type { Air } from "./air";
import { angin } from "./angin";
import { AIR } from "./denah";
import * as T from "./denahTelaga";
import { KawananIkan } from "./kawananIkan";

const f1 = (n: number) => n.toFixed(3);
export class IkanTelaga {
  grup = new THREE.Group(); kawanan: KawananIkan; private a: THREE.InstancedBufferAttribute; private b: THREE.InstancedBufferAttribute;
  constructor(air: Pick<Air, "uGel" | "uDalam" | "uSurya">, matahari: THREE.Vector3) {
    this.kawanan = new KawananIkan(T.tepiAir, hemat<[number, number, number][]>([[4.5, 12, 5], [-1.5, 6, 3], [-3, 14, 3]], [[4.5, 12, 6], [-1.5, 6, 4], [-3, 14, 4], [9, 8, 3]]));
    const n = this.kawanan.ikan.length, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2.2, 1.7).rotateX(-Math.PI / 2); g.index = q.index; g.setAttribute("position", q.attributes.position); this.a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.a.setUsage(THREE.DynamicDrawUsage); this.b.setUsage(THREE.DynamicDrawUsage); g.setAttribute("iA", this.a); g.setAttribute("iB", this.b); g.instanceCount = n;
    const s = matahari, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, toneMapped: false,
      uniforms: { uT: angin.uT, uGel: air.uGel, uDalam: air.uDalam, uSurya: air.uSurya },
      vertexShader: `attribute vec4 iA, iB; varying vec3 vW; varying vec4 vA, vB; void main(){ float p = abs(iB.w); vec2 q = position.xz * p, a = vec2(cos(iA.z), sin(iA.z)); vec3 w = vec3(iA.x + q.x * a.x - q.y * a.y, ${f1(AIR + 0.004)}, iA.y + q.x * a.y + q.y * a.x); vW = w; vA = iA; vB = iB; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
      fragmentShader: `uniform sampler2D uGel; uniform float uT; uniform vec3 uDalam, uSurya; varying vec3 vW; varying vec4 vA, vB;
        // badan ikan dilihat dari atas; satuannya panjang badan: kepala di x = 0,5 dan ujung ekor di x = -0,5
        float badan(vec2 q, float e){
          float t = 0.5 - q.x, y = q.y - vB.y * 0.30 * t * t - vB.x * (0.012 + 0.115 * t * t) * sin(vA.w - t * 5.2), f = clamp((q.x + 0.30) / 0.80, 0.0, 1.0), w = 0.017 + 0.355 * f * pow(1.0 - f, 0.55), a = smoothstep(e, -e, abs(y) - w) * smoothstep(-0.32 - e, -0.30, q.x) * smoothstep(0.5 + e, 0.5 - e, q.x);
          float k = clamp((-0.25 - q.x) / 0.25, 0.0, 1.0), ekor = smoothstep(e, -e, abs(y) - (0.018 + 0.125 * k)) * smoothstep(-0.5 - e, -0.5 + e, q.x + 0.12 * (1.0 - smoothstep(0.0, 0.09, abs(y)))) * step(q.x, -0.25);
          // sirip dada membuka saat meluncur
          float buka = 0.055 + 0.05 * (1.0 - vB.x), sx = q.x - 0.17 + (abs(y) - 0.10) * 0.9; float sirip = smoothstep(e, -e, abs(sx) - 0.045) * smoothstep(e, -e, abs(y) - 0.115 - buka) * 0.55;
          return max(a, max(ekor * 0.8, sirip)); }
        void main(){
          vec2 p = (floor(vW.xz * 32.0) + 0.5) / 32.0; float p0 = abs(vB.w), dal = vB.z;
          // gelombang yang sama dengan airnya membengkokkan bentuk ikan
          vec2 g = (texture2D(uGel, p * 0.105 + uT * vec2(0.004, 0.010)).xy - 0.5) * 0.62 + (texture2D(uGel, p * 0.31 + uT * vec2(-0.014, 0.019)).xy - 0.5) * 0.46 + (texture2D(uGel, p * 0.74 + uT * vec2(0.031, -0.022)).xy - 0.5) * 0.2;
          vec2 d = p + g * (0.08 + 0.17 * dal) - vA.xy, r = vec2(cos(vA.z), sin(vA.z)), q = vec2(dot(d, r), dot(d, vec2(-r.y, r.x))) / p0;
          vec2 j = vec2(${f1(-s.x / s.y)}, ${f1(-s.z / s.y)}) * (0.16 + 0.30 * (1.0 - dal)); vec2 qj = vec2(dot(d - j, r), dot(d - j, vec2(-r.y, r.x))) / p0;
          float a = badan(q, 0.016 + 0.034 * dal), b = badan(qj, 0.09 + 0.05 * (1.0 - dal));
          vec3 V = normalize(cameraPosition - vW); float lihat = smoothstep(0.10, 0.42, V.y);
          // punggung lebih gelap daripada sisinya; ikan mas menyala tipis dari dalam air
          float st = dot(uSurya, vec3(0.3, 0.5, 0.2)), emas = step(0.0, vB.w), pung = smoothstep(0.09, 0.0, abs(q.y)); vec3 c = mix(uDalam * 0.09 + vec3(0.002, 0.008, 0.010), uDalam * 0.20, 1.0 - pung), e = mix(vec3(0.62, 0.20, 0.055), vec3(0.86, 0.46, 0.17), pung) * st * 0.95; c = mix(c, mix(e, uDalam * 0.6, 0.10 + 0.35 * dal), emas);
          // sisik memantul sekejap saat badannya miring
          c += uSurya * pow(max(0.0, sin(vA.w * 0.5 + q.x * 3.0)), 24.0) * vB.x * smoothstep(0.05, 0.02, abs(q.y - 0.05)) * (1.0 - dal) * 0.35;
          float A = a * mix(0.94, 0.70, dal) * lihat, B = b * mix(0.44, 0.34, dal) * lihat * (1.0 - A); gl_FragColor = vec4(c * A + uDalam * 0.10 * B, A + B);
        }` });
    const ikan = new THREE.Mesh(g, m); ikan.frustumCulled = false; ikan.renderOrder = -0.5; ikan.layers.set(1); ikan.name = "ikan"; this.grup.add(ikan, this.kabut());
  }
  /** kabut tipis: beberapa lembar lebar yang melayang pelan di atas air dan larut di tepinya. */
  private kabut() {
    const n = hemat(5, 8), g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1), a = new Float32Array(n * 4), rd = rng(733); g.index = q.index; g.setAttribute("position", q.attributes.position); let i = 0; for (let k = 0; k < 400 && i < n; k++) { const x = -13 + rd() * 28, z = 6 + rd() * 14; if (T.tepiAir(x, z) > -2.4) continue; a.set([T.HX + x, z, 5 + rd() * 4, rd() * 50], i++ * 4); } g.setAttribute("iA", new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = i;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { uT: angin.uT, uPemain: angin.uPemain },
      vertexShader: `attribute vec4 iA; uniform float uT; varying vec2 vU; varying float vN; varying vec3 vW; void main(){ vec3 kn = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]); vec3 w = vec3(iA.x + sin(uT * 0.045 + iA.w) * 2.2, ${f1(AIR + 0.02)} + (position.y + 0.5) * 1.5, iA.y + cos(uT * 0.036 + iA.w * 1.3) * 0.9) + kn * position.x * iA.z; vU = position.xy * 2.0; vN = iA.w; vW = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
      fragmentShader: `uniform float uT; uniform vec3 uPemain; varying vec2 vU; varying float vN; varying vec3 vW; float h(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13 + p.y); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
        void main(){ float e = max(0.0, 1.0 - dot(vU, vU)), k = n(vU * vec2(2.4, 1.3) + vec2(vN - uT * 0.05, vN * 0.7 + uT * 0.02)) * 0.65 + n(vU * vec2(5.0, 2.6) + vec2(vN * 2.0 - uT * 0.08, uT * 0.03)) * 0.35; gl_FragColor = vec4(0.80, 0.94, 0.90, e * e * smoothstep(0.25, 0.8, k) * smoothstep(-1.0, -0.5, vU.y) * 0.17 * smoothstep(0.8, 2.4, length(vW - uPemain - vec3(0.0, 0.9, 0.0)))); }` });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 5; o.layers.set(1); o.name = "kabut"; return o;
  }
  /** letak dalam koordinat setempat. Mengembalikan ikan yang baru memecah permukaan. */
  update(dt: number, dekat: { x: number; z: number }, kaki?: { x: number; z: number; lari: number }) {
    const K = this.kawanan; K.update(dt, dekat, kaki); K.ikan.forEach((q, i) => { this.a.setXYZW(i, q.x + T.HX, q.z, q.h, q.fase); this.b.setXYZW(i, q.kibas, q.lengkung, q.dalam, q.emas ? q.panjang : -q.panjang); }); this.a.needsUpdate = this.b.needsUpdate = true; return K.riak;
  }
}
