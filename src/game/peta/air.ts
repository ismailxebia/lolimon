/** AIR: kolam dan kanal dengan pantulan sungguhan (dirender dari bawah permukaan), riak berpiksel, kilau matahari, buih di tepi, dan air terjun. */
import * as THREE from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { petaAir } from "./cat";
import { AIR, L2, LUAR, X0, X1, Z0, Z1 } from "./denah";
import { angin } from "./angin";

const DERAU = `float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }`;

export interface Air {
  grup: THREE.Group;
  uSurya: { value: THREE.Color };
  uDalam: { value: THREE.Color };
  /** riak melingkar: ikan meloncat, pelampung, getaran. */
  riak: (x: number, z: number, kuat?: number) => void;
  update: (dt: number) => void;
  reflektor: Reflector;
}
export function buatAir(kamera: THREE.PerspectiveCamera): Air {
  const cincin = Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 99, 0)), uSurya = { value: new THREE.Color("#ffd48a") }, uDalam = { value: new THREE.Color("#0d3d44") };
  const w = X1 - X0 + LUAR * 2, d = 17.5, g = new THREE.PlaneGeometry(w, d), r = new Reflector(g, {
    textureWidth: 640, textureHeight: 360, clipBias: 0.02, multisample: 0,
    shader: {
      name: "AirKampung",
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uT: angin.uT, uPeta: { value: petaAir() }, uCincin: { value: cincin }, uSurya, uDalam },
      vertexShader: "uniform mat4 textureMatrix; varying vec4 vR; varying vec3 vW; void main(){ vR = textureMatrix * vec4(position, 1.0); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `uniform sampler2D tDiffuse, uPeta; uniform float uT; uniform vec4 uCincin[6]; uniform vec3 uSurya, uDalam; varying vec4 vR; varying vec3 vW; ${DERAU}
        void main(){
          vec2 p = floor(vW.xz * 32.0) / 32.0; float d = texture2D(uPeta, vec2((p.x - (${X0.toFixed(1)})) / ${(X1 - X0).toFixed(1)}, 1.0 - (p.y - (${Z0.toFixed(1)})) / ${(Z1 - Z0).toFixed(1)})).r;
          float kanal = smoothstep(-7.0, -4.0, p.x); vec2 arus = mix(vec2(0.10, 0.16), vec2(0.62, 0.02), kanal) * uT;
          float a = n(p * vec2(1.3, 3.4) - arus * vec2(1.3, 3.4)), b = n(p * vec2(3.1, 7.7) - arus * vec2(2.2, 5.0) + 9.0);
          vec2 g = vec2(a - 0.5, b - 0.5) * 0.03; float gel = 0.0;
          for (int i = 0; i < 6; i++) { vec4 c = uCincin[i]; if (c.z > 3.0) continue; vec2 q = p - c.xy; float l = length(q), R = c.z * 1.15, k = smoothstep(0.16, 0.0, abs(l - R)) + 0.6 * smoothstep(0.12, 0.0, abs(l - R * 0.6)); k *= c.w * (1.0 - c.z / 3.0); g += normalize(q + 1e-4) * k * 0.03; gel += k; }
          vec3 pantul = texture2D(tDiffuse, vR.xy / vR.w + g).rgb;
          float dalam = smoothstep(0.1, 0.62, d); vec3 c = mix(vec3(0.30, 0.36, 0.20), uDalam, dalam);
          // jala cahaya di air dangkal
          float jala = pow(1.0 - abs(n(p * 2.6 + uT * 0.35) - n(p * 2.9 - uT * 0.3)), 9.0); c += uSurya * jala * 0.22 * (1.0 - dalam * 0.8);
          c = mix(c, pantul * vec3(0.82, 0.95, 0.94), 0.42 + 0.16 * dalam);
          // garis riak mendatar, dua nada
          float s = n(p * vec2(1.1, 8.5) - arus * vec2(1.1, 6.0)); c += uSurya * (smoothstep(0.74, 0.8, s) * 0.16 + smoothstep(0.86, 0.9, s) * 0.3) * (0.35 + 0.65 * dalam); c *= 1.0 - smoothstep(0.24, 0.18, s) * 0.22;
          // kilau matahari berkelip
          vec2 q = floor(vW.xz * vec2(16.0, 22.0)); float kl = h(q + floor(uT * 5.0 + h(q) * 7.0)); c += uSurya * step(0.9965, kl) * 3.2 * smoothstep(0.35, 0.6, a) * dalam;
          // buih bergerigi di tepi, maju mundur
          float buih = d - 0.115 - 0.02 * sin(uT * 1.3 + p.x * 1.7 + p.y) + (n(p * 5.0 + uT * 0.25) - 0.5) * 0.07; c = mix(c, vec3(0.92, 0.95, 0.84), smoothstep(0.035, 0.015, abs(buih)) * 0.62 + smoothstep(0.012, 0.0, abs(buih - 0.085)) * 0.3);
          c += uSurya * gel * 0.3; c = mix(c, vec3(0.9, 0.97, 0.95), smoothstep(1.6, 0.5, length((p - vec2(-10.4, -9.6)) * vec2(0.8, 1.0)) + n(p * 4.0 + uT * 1.4) * 0.7) * 0.9);
          gl_FragColor = vec4(c, 1.0);
        }`,
    },
  });
  r.rotation.x = -Math.PI / 2; r.position.set((X0 + X1) / 2, AIR, -4.0); r.renderOrder = -1;
  const pk = r.getReflectionCamera(kamera); pk.layers.set(0);
  const grup = new THREE.Group(); grup.add(r);

  // air terjun: bibir melengkung lalu jatuh
  const N = 14, H = L2 - AIR, terjun = new THREE.PlaneGeometry(2.3, 1, 6, N), p = terjun.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = 0.5 - p.getY(i), x = p.getX(i), L = 2.4 / (H + 2.4); if (t < L) p.setXYZ(i, x * 0.86, L2 + 0.05 - (t / L) ** 6 * 0.18, -12.3 + (t / L) * 2.4); else { const k = (t - L) / (1 - L); p.setXYZ(i, x * (0.86 + k * 0.24), L2 - 0.13 - k * (H - 0.1), -9.9 + Math.sqrt(k) * 0.42 + Math.cos(x * 3.0) * 0.1 * k); } }
  const mt = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uT: angin.uT, uSurya },
    vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec2 u; uniform float uT; uniform vec3 uSurya; ${DERAU} void main(){ vec2 p = floor(vec2(u.x * 74.0, u.y * 150.0)); p /= vec2(74.0, 150.0); float tepi = min(p.x, 1.0 - p.x) + (n(vec2(p.y * 9.0 + uT * 3.0, p.x * 3.0)) - 0.5) * 0.09; if (tepi < 0.03) discard;
      float a = n(vec2(p.x * 15.0, p.y * 5.0 + uT * 4.6)), b = n(vec2(p.x * 34.0, p.y * 9.0 + uT * 7.4)), k = a * 0.62 + b * 0.38, jatuh = smoothstep(0.66, 0.5, p.y); vec3 c = mix(vec3(0.10, 0.30, 0.33), vec3(0.42, 0.66, 0.66), smoothstep(0.32, 0.5, k)); c = mix(c, vec3(0.95, 1.0, 0.96), smoothstep(0.55, 0.62, k)); c = mix(c * 0.55, c, jatuh); c += uSurya * smoothstep(0.72, 0.8, k) * 0.7 * jatuh; c = mix(c, vec3(0.96, 1.0, 0.98), smoothstep(0.1, 0.0, p.y + (b - 0.5) * 0.12)); gl_FragColor = vec4(c, 1.0); }` });
  const mj = new THREE.Mesh(terjun, mt); mj.position.x = -10.4; grup.add(mj);
  let ke = 0;
  return { grup, uSurya, uDalam, reflektor: r, riak: (x, z, kuat = 1) => { cincin[ke].set(x, z, 0, kuat); ke = (ke + 1) % 6; }, update: (dt) => { for (const c of cincin) c.z += dt; } };
}
